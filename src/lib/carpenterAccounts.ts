import type { CarpenterProfile } from '../components/CarpenterProfileEdit'
import { ARTISANS } from '../data/catalog'
import { formatSenegalPhone, toLocalDigits } from '../components/SenegalPhoneInput'

/**
 * Carpenter accounts, kept in localStorage for now (no real database yet).
 * Only a hash of the password is stored, never the password itself. This is
 * still a prototype: anyone with access to the browser can read this storage.
 */
const ACCOUNTS_KEY = 'sunu-meuble:carpenter-accounts:v1'

export const PASSWORD_MIN_LENGTH = 8

export interface CarpenterAccount {
  /** The 9 local digits, used as the login identifier. */
  phone: string
  name: string
  passwordHash: string
  createdAt: string
  profile: CarpenterProfile
}

/** A coloured circle with the initials, used until the carpenter adds a photo. */
export function initialsAvatar(name: string): string {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><rect width="160" height="160" fill="#F3E9DC"/><text x="80" y="80" dy=".35em" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="58" font-weight="700" fill="#A5601A">${initials}</text></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

export async function hashPassword(phone: string, password: string): Promise<string> {
  const text = `sunu-meuble:${phone}:${password}`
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

/** The demo carpenter: Cheikh Ibra Seye, so the existing data stays reachable. */
const DEMO_ARTISAN = ARTISANS[0]
export const DEMO_PHONE = toLocalDigits(DEMO_ARTISAN.phone)
export const DEMO_PASSWORD = 'sunumeuble2026'

function demoProfile(): CarpenterProfile {
  return {
    avatar: DEMO_ARTISAN.avatar,
    name: DEMO_ARTISAN.name,
    workshopName: `Atelier ${DEMO_ARTISAN.name.split(' ').slice(-1)[0]}`,
    specialty: DEMO_ARTISAN.specialty,
    neighborhood: `${DEMO_ARTISAN.shortLocation}, ${DEMO_ARTISAN.city}`,
    address: '',
    phone: DEMO_ARTISAN.phone,
    whatsapp: DEMO_ARTISAN.phone,
    email: '',
    experienceYears: DEMO_ARTISAN.experienceYears,
    bio: DEMO_ARTISAN.bio,
  }
}

/** The profile of a new account: only what the form asked for. */
function newProfile(name: string, phone: string): CarpenterProfile {
  const lastName = name.trim().split(/\s+/).slice(-1)[0] ?? ''
  return {
    avatar: initialsAvatar(name),
    name: name.trim(),
    workshopName: `Atelier ${lastName}`,
    specialty: '',
    neighborhood: '',
    address: '',
    phone: formatSenegalPhone(phone),
    whatsapp: formatSenegalPhone(phone),
    email: '',
    experienceYears: 0,
    bio: '',
  }
}

function readAccounts(): CarpenterAccount[] {
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_KEY)
    const list = raw ? (JSON.parse(raw) as CarpenterAccount[]) : []
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

function writeAccounts(list: CarpenterAccount[]) {
  try {
    window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list))
  } catch {
    // Storage full or unavailable: the account lasts for this page only.
  }
}

/** Accounts, with the demo account added the first time. */
async function loadAccounts(): Promise<CarpenterAccount[]> {
  const list = readAccounts()
  if (!list.some((a) => a.phone === DEMO_PHONE)) {
    list.push({
      phone: DEMO_PHONE,
      name: DEMO_ARTISAN.name,
      passwordHash: await hashPassword(DEMO_PHONE, DEMO_PASSWORD),
      createdAt: '2026-01-01T00:00:00.000Z',
      profile: demoProfile(),
    })
    writeAccounts(list)
  }
  return list
}

/** Synchronous read for the first render; the demo profile when nothing is saved. */
export function getAccount(phone: string): CarpenterAccount | null {
  const found = readAccounts().find((a) => a.phone === phone)
  if (found) return found
  if (phone === DEMO_PHONE) {
    return {
      phone,
      name: DEMO_ARTISAN.name,
      passwordHash: '',
      createdAt: '',
      profile: demoProfile(),
    }
  }
  return null
}

export type RegisterResult = { ok: true; account: CarpenterAccount } | { ok: false; error: string }

export async function registerAccount(
  name: string,
  phone: string,
  password: string,
): Promise<RegisterResult> {
  const list = await loadAccounts()
  if (list.some((a) => a.phone === phone)) {
    return {
      ok: false,
      error: 'Un compte existe déjà avec ce numéro. Connectez-vous à la place.',
    }
  }
  const account: CarpenterAccount = {
    phone,
    name: name.trim(),
    passwordHash: await hashPassword(phone, password),
    createdAt: new Date().toISOString(),
    profile: newProfile(name, phone),
  }
  writeAccounts([...list, account])
  return { ok: true, account }
}

export async function checkLogin(
  phone: string,
  password: string,
): Promise<RegisterResult> {
  const list = await loadAccounts()
  const account = list.find((a) => a.phone === phone)
  if (!account) {
    return { ok: false, error: 'Aucun compte avec ce numéro. Créez votre compte.' }
  }
  if (account.passwordHash !== (await hashPassword(phone, password))) {
    return { ok: false, error: 'Mot de passe incorrect.' }
  }
  return { ok: true, account }
}

export function saveProfile(phone: string, profile: CarpenterProfile) {
  const list = readAccounts()
  const i = list.findIndex((a) => a.phone === phone)
  if (i === -1) return
  list[i] = { ...list[i], name: profile.name, profile }
  writeAccounts(list)
}
