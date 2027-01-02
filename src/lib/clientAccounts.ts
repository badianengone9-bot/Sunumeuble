/**
 * Client accounts, kept in localStorage for now (no real database yet), like
 * the orders. Only a hash of the password is stored. This is still a
 * prototype: anyone with access to the browser can read this storage.
 */
const ACCOUNTS_KEY = 'sunu-meuble:client-accounts:v1'
/** Id of the signed-in client (localStorage: stays signed in between visits). */
const SESSION_KEY = 'sunu-meuble:client-session'
/** Registration waiting for the SMS code (sessionStorage: lasts for the visit). */
const PENDING_KEY = 'sunu-meuble:client-pending'
/** Phone number of a password reset waiting for the SMS code. */
const RESET_KEY = 'sunu-meuble:client-reset'

export const CLIENT_PASSWORD_MIN = 8
/** Simulated SMS: the right code is always this one. */
export const SMS_CODE = '4827'

export const DEMO_CLIENT_ID = 'client-demo'
export const DEMO_CLIENT_PHONE = '770000001'
export const DEMO_CLIENT_PASSWORD = 'sunumeuble'

export interface ClientAccount {
  id: string
  name: string
  /** The 9 local digits, used as the login identifier. */
  phone: string
  email: string
  passwordHash: string
  /** Numéro utilisé pour le mot de passe chiffré, s'il a changé depuis (voir « Modifier mes informations »). */
  hashPhone?: string
  /** Adresse de livraison habituelle (facultative). */
  address?: string
  createdAt: string
}

/** What the signed-in session needs: never the password hash. */
export type ClientProfile = Omit<ClientAccount, 'passwordHash' | 'hashPhone'>

export type AuthResult<T = ClientProfile> = { ok: true; value: T } | { ok: false; error: string }

const DEMO_PROFILE: ClientProfile = {
  id: DEMO_CLIENT_ID,
  name: 'Dior Ndiaye',
  phone: DEMO_CLIENT_PHONE,
  email: '',
  createdAt: '2026-01-01T00:00:00.000Z',
}

function toProfile(a: ClientAccount): ClientProfile {
  const { passwordHash: _hash, hashPhone: _hp, ...profile } = a
  void _hash
  void _hp
  return profile
}

export async function hashPassword(phone: string, password: string): Promise<string> {
  const text = `sunu-meuble:client:${phone}:${password}`
  if (window.crypto?.subtle) {
    const bytes = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
    return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('')
  }
  // No Web Crypto (non-secure context): a simple FNV-1a hash.
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return `fnv-${(h >>> 0).toString(16)}`
}

function readAccounts(): ClientAccount[] {
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_KEY)
    const list = raw ? (JSON.parse(raw) as ClientAccount[]) : []
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

function writeAccounts(list: ClientAccount[]) {
  try {
    window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list))
  } catch {
    // Storage full or unavailable: the account lasts for this page only.
  }
}

/** Accounts, with the demonstration account added the first time. */
async function loadAccounts(): Promise<ClientAccount[]> {
  const list = readAccounts()
  if (!list.some((a) => a.id === DEMO_CLIENT_ID)) {
    list.push({
      ...DEMO_PROFILE,
      passwordHash: await hashPassword(DEMO_CLIENT_PHONE, DEMO_CLIENT_PASSWORD),
    })
    writeAccounts(list)
  }
  return list
}

/* ── Session ───────────────────────────────────────────────────────────── */

export function readSessionClient(): ClientProfile | null {
  try {
    // « Se souvenir de moi » : localStorage ; sinon la session dure le temps de la visite.
    const id = window.localStorage.getItem(SESSION_KEY) ?? window.sessionStorage.getItem(SESSION_KEY)
    if (!id) return null
    if (id === DEMO_CLIENT_ID) {
      const saved = readAccounts().find((a) => a.id === id)
      return saved ? toProfile(saved) : DEMO_PROFILE
    }
    const found = readAccounts().find((a) => a.id === id)
    return found ? toProfile(found) : null
  } catch {
    return null
  }
}

export function writeSession(id: string | null, remember = true) {
  try {
    window.localStorage.removeItem(SESSION_KEY)
    window.sessionStorage.removeItem(SESSION_KEY)
    if (id) (remember ? window.localStorage : window.sessionStorage).setItem(SESSION_KEY, id)
  } catch {
    // ignore
  }
}

export const CLIENT_SESSION_KEY = SESSION_KEY

export function demoClient(): ClientProfile {
  return readAccountProfile(DEMO_CLIENT_ID) ?? DEMO_PROFILE
}

function readAccountProfile(id: string): ClientProfile | null {
  const found = readAccounts().find((a) => a.id === id)
  return found ? toProfile(found) : null
}

/* ── Login ─────────────────────────────────────────────────────────────── */

export async function checkClientLogin(
  phone: string,
  password: string,
): Promise<AuthResult> {
  const list = await loadAccounts()
  const account = list.find((a) => a.phone === phone)
  if (!account || account.passwordHash !== (await hashPassword(account.hashPhone ?? phone, password))) {
    return { ok: false, error: 'Numéro ou mot de passe incorrect.' }
  }
  return { ok: true, value: toProfile(account) }
}

/* ── Registration (account created once the number is verified) ───────── */

export interface PendingRegistration {
  name: string
  phone: string
  email: string
  passwordHash: string
}

export async function startRegistration(
  name: string,
  phone: string,
  email: string,
  password: string,
): Promise<AuthResult<PendingRegistration>> {
  const list = await loadAccounts()
  if (list.some((a) => a.phone === phone)) {
    return {
      ok: false,
      error: 'Un compte existe déjà avec ce numéro. Connectez-vous à la place.',
    }
  }
  const pending: PendingRegistration = {
    name: name.trim(),
    phone,
    email: email.trim(),
    passwordHash: await hashPassword(phone, password),
  }
  try {
    window.sessionStorage.setItem(PENDING_KEY, JSON.stringify(pending))
  } catch {
    // ignore
  }
  return { ok: true, value: pending }
}

export function readPendingRegistration(): PendingRegistration | null {
  try {
    const raw = window.sessionStorage.getItem(PENDING_KEY)
    return raw ? (JSON.parse(raw) as PendingRegistration) : null
  } catch {
    return null
  }
}

/** The number was verified: the account now exists. */
export async function completeRegistration(): Promise<AuthResult> {
  const pending = readPendingRegistration()
  if (!pending) return { ok: false, error: 'Votre inscription a expiré. Recommencez.' }
  const list = await loadAccounts()
  if (list.some((a) => a.phone === pending.phone)) {
    return { ok: false, error: 'Un compte existe déjà avec ce numéro. Connectez-vous à la place.' }
  }
  const account: ClientAccount = {
    id: `client-${Date.now().toString(36)}`,
    name: pending.name,
    phone: pending.phone,
    email: pending.email,
    passwordHash: pending.passwordHash,
    createdAt: new Date().toISOString(),
  }
  writeAccounts([...list, account])
  try {
    window.sessionStorage.removeItem(PENDING_KEY)
  } catch {
    // ignore
  }
  return { ok: true, value: toProfile(account) }
}

/* ── Forgotten password ────────────────────────────────────────────────── */

export async function startPasswordReset(phone: string): Promise<AuthResult<string>> {
  const list = await loadAccounts()
  if (!list.some((a) => a.phone === phone)) {
    return { ok: false, error: 'Aucun compte avec ce numéro. Créez votre compte.' }
  }
  try {
    window.sessionStorage.setItem(RESET_KEY, phone)
  } catch {
    // ignore
  }
  return { ok: true, value: phone }
}

export function readPasswordReset(): string | null {
  try {
    return window.sessionStorage.getItem(RESET_KEY)
  } catch {
    return null
  }
}

export async function finishPasswordReset(password: string): Promise<AuthResult<string>> {
  const phone = readPasswordReset()
  if (!phone) return { ok: false, error: 'Votre demande a expiré. Recommencez.' }
  const list = await loadAccounts()
  const i = list.findIndex((a) => a.phone === phone)
  if (i === -1) return { ok: false, error: 'Aucun compte avec ce numéro.' }
  list[i] = { ...list[i], passwordHash: await hashPassword(phone, password), hashPhone: undefined }
  writeAccounts(list)
  try {
    window.sessionStorage.removeItem(RESET_KEY)
  } catch {
    // ignore
  }
  return { ok: true, value: phone }
}

/* ── Mon compte ────────────────────────────────────────────────────────── */

/** « Modifier mes informations » : nom, numéro, adresse de livraison. */
export async function updateClientInfo(
  id: string,
  info: { name: string; phone: string; address: string },
): Promise<AuthResult> {
  const list = await loadAccounts()
  const i = list.findIndex((a) => a.id === id)
  if (i === -1) return { ok: false, error: 'Compte introuvable. Reconnectez-vous.' }
  if (list.some((a, j) => j !== i && a.phone === info.phone)) {
    return { ok: false, error: 'Ce numéro est déjà utilisé par un autre compte.' }
  }
  const avant = list[i]
  list[i] = {
    ...avant,
    name: info.name.trim(),
    phone: info.phone,
    address: info.address.trim() || undefined,
    // Le mot de passe reste valable : il est chiffré avec l'ancien numéro.
    hashPhone: avant.hashPhone ?? (avant.phone !== info.phone ? avant.phone : undefined),
  }
  writeAccounts(list)
  return { ok: true, value: toProfile(list[i]) }
}

/** « Changer le mot de passe » : vérifie l'ancien avant d'enregistrer le nouveau. */
export async function changeClientPassword(id: string, actuel: string, nouveau: string): Promise<AuthResult> {
  const list = await loadAccounts()
  const i = list.findIndex((a) => a.id === id)
  if (i === -1) return { ok: false, error: 'Compte introuvable. Reconnectez-vous.' }
  const a = list[i]
  if (a.passwordHash !== (await hashPassword(a.hashPhone ?? a.phone, actuel))) {
    return { ok: false, error: 'Le mot de passe actuel est incorrect.' }
  }
  list[i] = { ...a, passwordHash: await hashPassword(a.phone, nouveau), hashPhone: undefined }
  writeAccounts(list)
  return { ok: true, value: toProfile(list[i]) }
}
