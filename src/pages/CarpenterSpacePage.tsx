import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  LogOut,
  Mail,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Trash2,
} from 'lucide-react'
import {
  ARTISANS,
  CARPENTER_HERO_IMAGE,
  CARPENTER_SALES,
  PRODUCTS,
  SALON_SUR_MESURE_IMAGE,
  CATEGORY_SINGULAR,
  FURNITURE_CATEGORIES,
  formatFcfa,
  formatProductPrice,
} from '../data/catalog'
import { usePublications, type WorkshopPub } from '../context/PublicationsContext'
import { useOrders } from '../context/OrdersContext'
import type { FurnitureCategory } from '../types'
import { SenegalPhoneInput } from '../components/SenegalPhoneInput'
import { PhotoUploader } from '../components/PhotoUploader'
import {
  CarpenterProfileEdit,
  type CarpenterProfile,
} from '../components/CarpenterProfileEdit'
import {
  DEMO_PHONE,
  PASSWORD_MIN_LENGTH,
  checkLogin,
  getAccount,
  initialsAvatar,
  registerAccount,
  saveProfile,
} from '../lib/carpenterAccounts'

type ScreenMode = 'landing' | 'login' | 'register' | 'forgot' | 'dashboard'
type DashboardTab =
  | 'overview'
  | 'publications'
  | 'add'
  | 'orders'
  | 'profile'
  | 'profile-edit'
  | 'sales'

interface ReceivedItem {
  id: string
  client: string
  item: string
  badge: string
  badgeTone: 'green' | 'amber'
  detail: string
  action: 'Voir la commande' | 'Voir la demande'
  image: string
  customerMessage?: string
  location: string
}

const RECEIVED_ORDERS: ReceivedItem[] = [
  {
    id: 'rec-1',
    client: 'Aïssatou Diallo',
    item: 'Lit',
    badge: 'Payée · à livrer',
    badgeTone: 'green',
    detail: 'Mermoz, Dakar · Vous recevrez 166 500 FCFA',
    action: 'Voir la commande',
    image: PRODUCTS[0].image,
    location: 'Mermoz, Dakar · Payée',
  },
  {
    id: 'rec-2',
    client: 'Fatou Sarr',
    item: 'Armoire',
    badge: 'En fabrication',
    badgeTone: 'amber',
    detail: 'Parc des HLM · À terminer avant le 29 déc.',
    action: 'Voir la commande',
    image: PRODUCTS[1].image,
    location: 'Parc des HLM, Dakar',
  },
  {
    id: 'rec-3',
    client: 'Dior Ndiaye',
    item: 'Salon sur mesure',
    badge: 'Demande de devis',
    badgeTone: 'amber',
    detail: 'Mermoz, Dakar · Aujourd’hui · Photo de référence jointe',
    action: 'Voir la demande',
    image: SALON_SUR_MESURE_IMAGE,
    location: 'Mermoz, Dakar · Aujourd’hui',
    customerMessage:
      'Pouvez-vous fabriquer un salon comme celui-ci, avec un canapé et deux fauteuils en bois ?',
  },
]

const SIDEBAR_ITEMS: { id: DashboardTab; label: string }[] = [
  { id: 'overview', label: 'Tableau de bord' },
  { id: 'publications', label: 'Mes publications' },
  { id: 'add', label: 'Ajouter une réalisation' },
  { id: 'orders', label: 'Commandes reçues' },
  { id: 'profile', label: 'Mon profil' },
  { id: 'sales', label: 'Mes ventes et revenus' },
]

const AUTH_KEY = 'sunu-meuble:carpenter-session'
/** "Se souvenir de moi": keeps the session and the phone number across visits. */
const REMEMBER_KEY = 'sunu-meuble:carpenter-remember'

/** The URL decides the screen; the dashboard is only reachable once signed in. */
function resolveScreen(mode: string | null, loggedIn: boolean): ScreenMode {
  if (loggedIn) return 'dashboard'
  if (mode === 'login' || mode === 'register' || mode === 'forgot') return mode
  if (mode === 'dashboard') return 'login'
  return 'landing'
}

function parseTab(value: string | null): DashboardTab {
  if (value === 'profile-edit') return value
  return SIDEBAR_ITEMS.some((item) => item.id === value)
    ? (value as DashboardTab)
    : 'overview'
}

/** The phone number of the signed-in carpenter, or null. */
function readSession(): string | null {
  try {
    const value =
      window.sessionStorage.getItem(AUTH_KEY) ?? window.localStorage.getItem(AUTH_KEY)
    if (!value) return null
    // Older sessions only stored '1': they belong to the demo account.
    return value === '1' ? DEMO_PHONE : value
  } catch {
    return null
  }
}

function readRememberedPhone(): string {
  try {
    return window.localStorage.getItem(REMEMBER_KEY) ?? ''
  } catch {
    return ''
  }
}

export function CarpenterSpacePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const artisan = ARTISANS[0]

  const [sessionPhone, setSessionPhone] = useState(readSession)
  const loggedIn = sessionPhone !== null
  const screen = resolveScreen(searchParams.get('mode'), loggedIn)
  const tab = parseTab(searchParams.get('tab'))
  const [selectedRequest, setSelectedRequest] = useState<ReceivedItem | null>(
    null,
  )
  const [quoteSent, setQuoteSent] = useState(false)
  const [quotePrice, setQuotePrice] = useState('350000')
  const [quoteDays, setQuoteDays] = useState('21')

  // Shared with the catalogue: what is published here shows to clients.
  const { pubs, addPub, updatePub, removePub, moderationOf } = usePublications()
  const [newCategory, setNewCategory] = useState<FurnitureCategory | ''>('')
  const [priceMode, setPriceMode] = useState<'fixe' | 'devis'>('fixe')
  const [newPrice, setNewPrice] = useState('')
  const [newType, setNewType] = useState<'disponible' | 'sur-commande'>('disponible')
  const [pubSaved, setPubSaved] = useState(false)
  const [editingPubId, setEditingPubId] = useState<string | null>(null)
  const [newPhotos, setNewPhotos] = useState<string[]>([])
  const [photosError, setPhotosError] = useState<string | null>(null)

  const [readyMarked, setReadyMarked] = useState<Record<string, boolean>>({})
  const [messageOpen, setMessageOpen] = useState(false)
  const [messageText, setMessageText] = useState('')
  const [messageSent, setMessageSent] = useState(false)
  const [resetSent, setResetSent] = useState(false)
  const [authPhone, setAuthPhone] = useState(readRememberedPhone)
  const [regName, setRegName] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [authConfirm, setAuthConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)
  const [authBusy, setAuthBusy] = useState(false)
  const [rememberMe, setRememberMe] = useState(() => readRememberedPhone() !== '')
  const [forgotPhone, setForgotPhone] = useState('')
  const [logoutOpen, setLogoutOpen] = useState(false)
  const logoutCancelRef = useRef<HTMLButtonElement>(null)

  // Confirmation pop-up: focus "Annuler" and close with the Escape key.
  useEffect(() => {
    if (!logoutOpen) return
    logoutCancelRef.current?.focus()
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setLogoutOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [logoutOpen])

  // The profile of the signed-in account (its name shows on the dashboard).
  const [profile, setProfile] = useState<CarpenterProfile>(
    () => getAccount(sessionPhone ?? DEMO_PHONE)!.profile,
  )
  const [profileSaved, setProfileSaved] = useState(false)
  const profileName = profile.name
  const isDemoAccount = sessionPhone === DEMO_PHONE
  // Vraies commandes passées par les clients sur la boutique (atelier de démonstration : Cheikh Ibra Seye).
  const { allOrders, updateOrderStatus, envoyerDevis } = useOrders()
  const ventesBoutique = isDemoAccount
    ? allOrders.filter((o) => o.artisanId === ARTISANS[0].id)
    : []
  // Réponse à une demande sur mesure : formulaire de devis ouvert pour cette demande.
  const [devisOuvert, setDevisOuvert] = useState<string | null>(null)
  const [devisPrix, setDevisPrix] = useState('')
  const [devisDelai, setDevisDelai] = useState('')
  const [devisMessage, setDevisMessage] = useState('')
  const [devisErreur, setDevisErreur] = useState<string | null>(null)
  const profileWorkshop = profile.neighborhood

  function goToScreen(next: Exclude<ScreenMode, 'dashboard'>) {
    setAuthError(null)
    setAuthPassword('')
    setAuthConfirm('')
    setShowPassword(false)
    setSearchParams(next === 'landing' ? {} : { mode: next })
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }

  /** Each dashboard tab has its own URL, so refresh and the back button work. */
  function setTab(next: DashboardTab) {
    setSearchParams({ mode: 'dashboard', tab: next })
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (authBusy) return
    const isRegister = screen === 'register'
    if (isRegister && authPassword !== authConfirm) {
      setAuthError('Les deux mots de passe ne sont pas identiques.')
      return
    }
    setAuthError(null)
    setAuthBusy(true)
    const result = isRegister
      ? await registerAccount(regName, authPhone, authPassword)
      : await checkLogin(authPhone, authPassword)
    setAuthBusy(false)
    if (!result.ok) {
      setAuthError(result.error)
      return
    }
    const remember = screen === 'login' && rememberMe
    try {
      if (remember) {
        // Stays signed in after the browser is closed, and pre-fills the number.
        window.localStorage.setItem(AUTH_KEY, authPhone)
        window.localStorage.setItem(REMEMBER_KEY, authPhone)
      } else {
        window.sessionStorage.setItem(AUTH_KEY, authPhone)
        if (screen === 'login') window.localStorage.removeItem(REMEMBER_KEY)
      }
    } catch {
      // Storage unavailable: stay signed in for this page only.
    }
    setProfile(result.account.profile)
    setAuthPassword('')
    setAuthConfirm('')
    setRegName('')
    setShowPassword(false)
    setSessionPhone(authPhone)
    setSearchParams({ mode: 'dashboard', tab: 'overview' }, { replace: true })
  }

  function handleLogout() {
    try {
      window.sessionStorage.removeItem(AUTH_KEY)
      // The remembered number is kept to pre-fill the next login.
      window.localStorage.removeItem(AUTH_KEY)
    } catch {
      // ignore
    }
    setSessionPhone(null)
    setLogoutOpen(false)
    closeRequest()
    // replace: the back button must not reopen the dashboard after logging out.
    setSearchParams({}, { replace: true })
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }

  function toggleVisibility(pub: WorkshopPub) {
    updatePub(pub.id, { visible: !pub.visible })
  }

  function startAddPub() {
    setEditingPubId(null)
    setNewCategory('')
    setPriceMode('fixe')
    setNewPrice('')
    setNewType('disponible')
    setNewPhotos([])
    setPhotosError(null)
    setTab('add')
  }

  function startEditPub(pub: WorkshopPub) {
    setEditingPubId(pub.id)
    setNewCategory(pub.category)
    setPriceMode(pub.priceFcfa === null ? 'devis' : 'fixe')
    setNewPrice(pub.priceFcfa === null ? '' : String(pub.priceFcfa))
    setNewType(pub.availability)
    setNewPhotos(pub.images.length ? pub.images : [pub.image])
    setPhotosError(null)
    setTab('add')
  }

  function closeRequest() {
    setSelectedRequest(null)
    setQuoteSent(false)
    setMessageOpen(false)
    setMessageText('')
    setMessageSent(false)
  }

  function handleAddPub(e: React.FormEvent) {
    e.preventDefault()
    if (newPhotos.length === 0) {
      setPhotosError('Ajoutez au moins une photo de votre meuble.')
      document.getElementById('pub-photos')?.closest('div')?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      })
      return
    }
    if (!newCategory) return // the select is required: the browser asks for it
    const data = {
      // The name shown on the card comes from the category ("Lits" -> "Lit").
      title: CATEGORY_SINGULAR[newCategory],
      category: newCategory,
      availability: newType,
      priceFcfa: priceMode === 'devis' ? null : Number(newPrice),
      image: newPhotos[0],
      images: newPhotos,
    }
    if (editingPubId) updatePub(editingPubId, data)
    else addPub(data)
    setPubSaved(true)
    setTimeout(() => {
      setPubSaved(false)
      setEditingPubId(null)
      setNewCategory('')
      setPriceMode('fixe')
      setNewPrice('')
      setNewPhotos([])
      setTab('publications')
    }, 800)
  }

  /* ── 1. Landing Screen (b7_01) ─────────────────────────────────────────── */
  if (screen === 'landing') {
    return (
      <section className="mx-auto max-w-[1160px] px-5 pb-24 pt-14 sm:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="text-[12px] font-bold uppercase tracking-[0.09em] text-[#A5601A]">
              Espace menuisier
            </p>
            <h1 className="mt-3 font-display text-[42px] font-bold leading-[1.08] text-[#4B2F13] sm:text-[52px]">
              Votre savoir-faire
              <br />
              mérite d’être vu.
            </h1>
            <p className="mt-4 max-w-[460px] text-[15.5px] leading-relaxed text-[#6B543E]">
              Rejoignez les menuisiers de SUNU MEUBLE. Présentez vos
              réalisations et recevez des demandes de clients.
            </p>

            <ol className="mt-7 space-y-4 text-[15px] font-semibold text-[#4B2F13]">
              {[
                'Créez votre profil d’atelier',
                'Publiez vos réalisations',
                'Recevez vos commandes et vos paiements',
              ].map((step, i) => (
                <li key={step} className="flex items-center gap-3.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F6E7D1] font-display text-[14px] font-bold text-[#A5601A]">
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>

            <div className="mt-7 max-w-[490px] rounded-[12px] bg-[#F3E9DC] px-4 py-3.5 text-[13px] leading-relaxed text-[#5B452F]">
              Publiez gratuitement toutes vos réalisations. Les clients paient
              en ligne et vous êtes payé après la livraison. SUNU MEUBLE prend
              10 % sur chaque vente.
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => goToScreen('register')}
                className="inline-flex h-12 min-w-[210px] cursor-pointer items-center justify-center rounded-[10px] bg-[#A5601A] px-7 text-[14.5px] font-semibold text-white transition-colors hover:bg-[#8E5013]"
              >
                Créer mon compte
              </button>
              <button
                type="button"
                onClick={() => goToScreen('login')}
                className="inline-flex h-12 min-w-[210px] cursor-pointer items-center justify-center rounded-[10px] border border-[#4B2F13] bg-white px-7 text-[14.5px] font-semibold text-[#4B2F13] transition-colors hover:bg-[#F3E9DC]"
              >
                J’ai déjà un compte
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-[22px] shadow-[0_14px_38px_rgba(75,47,19,0.12)]">
              <img
                src={CARPENTER_HERO_IMAGE}
                alt="Menuisier sénégalais dans son atelier à Dakar"
                className="aspect-[507/448] w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>
    )
  }

  /* ── 2a. Mot de passe oublié ──────────────────────────────────────────── */
  if (screen === 'forgot') {
    return (
      <section className="mx-auto max-w-[540px] px-5 pb-24 pt-10 sm:px-8">
        <button
          type="button"
          onClick={() => goToScreen('login')}
          className="inline-flex cursor-pointer items-center gap-1.5 text-[13.5px] font-semibold text-[#A5601A] hover:text-[#8E5013]"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour à la connexion
        </button>

        <p className="mt-5 text-[12px] font-bold uppercase tracking-[0.08em] text-[#A5601A]">
          Accès à votre atelier
        </p>
        <h1 className="mt-1.5 font-display text-[38px] font-bold leading-tight text-[#4B2F13]">
          Mot de passe oublié
        </h1>
        <p className="mt-2 text-[15px] text-[#6B543E]">
          Entrez votre numéro : nous vous envoyons un code par SMS pour
          choisir un nouveau mot de passe.
        </p>

        {resetSent ? (
          <div className="mt-7 rounded-[20px] border border-[#E6DCCB] bg-white p-6 sm:p-8">
            <p className="flex items-center gap-2 text-[15px] font-bold text-[#3F7D43]">
              <CheckCircle2 className="h-5 w-5" />
              Code envoyé par SMS
            </p>
            <p className="mt-2 text-[14px] text-[#6B543E]">
              Suivez le lien reçu pour choisir un nouveau mot de passe, puis
              reconnectez-vous.
            </p>
            <button
              type="button"
              onClick={() => goToScreen('login')}
              className="mt-5 inline-flex h-12 w-full cursor-pointer items-center justify-center rounded-[10px] bg-[#A5601A] text-[15px] font-semibold text-white hover:bg-[#8E5013]"
            >
              Retour à la connexion
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              setResetSent(true)
            }}
            className="mt-7 space-y-4 rounded-[20px] border border-[#E6DCCB] bg-white p-6 sm:p-8"
          >
            <div>
              <label
                htmlFor="forgot-phone"
                className="mb-1.5 block text-[13.5px] font-semibold text-[#4B2F13]"
              >
                Numéro de téléphone
              </label>
              <SenegalPhoneInput
                id="forgot-phone"
                required
                digits={forgotPhone}
                onChange={setForgotPhone}
              />
            </div>
            <button
              type="submit"
              className="inline-flex h-12 w-full cursor-pointer items-center justify-center rounded-[10px] bg-[#A5601A] text-[15px] font-semibold text-white hover:bg-[#8E5013]"
            >
              Recevoir un code
            </button>
          </form>
        )}
      </section>
    )
  }

  /* ── 2. Auth Screen (b7_08 Login / Register) ───────────────────────────── */
  if (screen === 'login' || screen === 'register') {
    const isLogin = screen === 'login'
    return (
      <section className="mx-auto max-w-[540px] px-5 pb-24 pt-10 sm:px-8">
        <button
          type="button"
          onClick={() => goToScreen('landing')}
          className="inline-flex cursor-pointer items-center gap-1.5 text-[13.5px] font-semibold text-[#A5601A] hover:text-[#8E5013]"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour
        </button>

        <p className="mt-5 text-[12px] font-bold uppercase tracking-[0.08em] text-[#A5601A]">
          {isLogin ? 'Heureux de vous revoir' : 'Inscription atelier'}
        </p>
        <h1 className="mt-1.5 font-display text-[38px] font-bold leading-tight text-[#4B2F13]">
          {isLogin ? 'Connexion' : 'Créer mon compte'}
        </h1>
        <p className="mt-2 text-[15px] text-[#6B543E]">
          {isLogin
            ? 'Entrez votre numéro de téléphone et votre mot de passe.'
            : 'Rejoignez SUNU MEUBLE gratuitement et commencez à vendre.'}
        </p>

        <form
          onSubmit={handleAuthSubmit}
          className="mt-7 space-y-4 rounded-[20px] border border-[#E6DCCB] bg-white p-6 sm:p-8"
        >
          {!isLogin && (
            <>
              <div>
                <label
                  htmlFor="reg-name"
                  className="mb-1.5 block text-[13.5px] font-semibold text-[#4B2F13]"
                >
                  Nom complet
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  autoComplete="name"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Ex. Cheikh Ibra Seye"
                  className="h-11 w-full rounded-[10px] border border-[#E6DCCB] px-3.5 text-[14px] focus:border-[#A5601A] focus:outline-none"
                />
              </div>
            </>
          )}

          <div>
            <label
              htmlFor="auth-phone"
              className="mb-1.5 block text-[13.5px] font-semibold text-[#4B2F13]"
            >
              Numéro de téléphone
            </label>
            <SenegalPhoneInput
              id="auth-phone"
              required
              digits={authPhone}
              onChange={setAuthPhone}
            />
          </div>

          <div>
            <label
              htmlFor="auth-pass"
              className="mb-1.5 block text-[13.5px] font-semibold text-[#4B2F13]"
            >
              Mot de passe
            </label>
            <div className="flex h-11 w-full overflow-hidden rounded-[10px] border border-[#E6DCCB] bg-white focus-within:border-[#A5601A]">
              <input
                id="auth-pass"
                type={showPassword ? 'text' : 'password'}
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                required
                minLength={isLogin ? undefined : PASSWORD_MIN_LENGTH}
                value={authPassword}
                onChange={(e) => {
                  setAuthPassword(e.target.value)
                  setAuthError(null)
                }}
                placeholder={isLogin ? 'Votre mot de passe' : `Au moins ${PASSWORD_MIN_LENGTH} caractères`}
                className="min-w-0 flex-1 px-3.5 text-[14px] text-[#4B2F13] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                aria-pressed={showPassword}
                className="flex w-11 shrink-0 cursor-pointer items-center justify-center text-[#7A6650] hover:text-[#4B2F13]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {!isLogin && (
              <p className="mt-1.5 text-[12.5px] text-[#7A6650]">
                Au moins {PASSWORD_MIN_LENGTH} caractères.
              </p>
            )}
          </div>

          {!isLogin && (
            <div>
              <label
                htmlFor="auth-pass-confirm"
                className="mb-1.5 block text-[13.5px] font-semibold text-[#4B2F13]"
              >
                Confirmer le mot de passe
              </label>
              <input
                id="auth-pass-confirm"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                value={authConfirm}
                onChange={(e) => {
                  setAuthConfirm(e.target.value)
                  setAuthError(null)
                }}
                placeholder="Saisissez-le à nouveau"
                aria-invalid={authConfirm !== '' && authConfirm !== authPassword}
                className={`h-11 w-full rounded-[10px] border px-3.5 text-[14px] text-[#4B2F13] focus:outline-none ${
                  authConfirm !== '' && authConfirm !== authPassword
                    ? 'border-[#B23A2B] focus:border-[#B23A2B]'
                    : 'border-[#E6DCCB] focus:border-[#A5601A]'
                }`}
              />
              {authConfirm !== '' && (
                <p
                  className={`mt-1.5 text-[12.5px] font-semibold ${
                    authConfirm === authPassword ? 'text-[#3F7D43]' : 'text-[#B23A2B]'
                  }`}
                >
                  {authConfirm === authPassword
                    ? '✓ Les mots de passe correspondent.'
                    : 'Les mots de passe ne correspondent pas.'}
                </p>
              )}
            </div>
          )}

          {authError && (
            <p
              role="alert"
              className="rounded-[10px] bg-[#FBEDEB] px-3.5 py-2.5 text-[13.5px] font-semibold text-[#9B2C24]"
            >
              {authError}
            </p>
          )}

          {isLogin && (
            <label className="flex cursor-pointer items-center gap-2.5 text-[14px] text-[#4B2F13] select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-[18px] w-[18px] cursor-pointer rounded border-[#CFC1AE] accent-[#A5601A]"
              />
              Se souvenir de moi
            </label>
          )}

          <button
            type="submit"
            disabled={authBusy}
            className="mt-2 inline-flex h-12 w-full cursor-pointer items-center justify-center rounded-[10px] bg-[#A5601A] text-[15px] font-semibold text-white hover:bg-[#8E5013] disabled:cursor-wait disabled:opacity-70"
          >
            {isLogin ? 'Se connecter' : 'Ouvrir mon espace atelier'}
          </button>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-[13px] font-semibold text-[#A5601A]">
            <button
              type="button"
              onClick={() => goToScreen(isLogin ? 'register' : 'login')}
              className="cursor-pointer hover:underline"
            >
              {isLogin
                ? 'Pas encore de compte ? Créer un compte'
                : 'Déjà un compte ? Se connecter'}
            </button>
            {isLogin && (
              <button
                type="button"
                onClick={() => {
                  setResetSent(false)
                  goToScreen('forgot')
                }}
                className="cursor-pointer hover:underline"
              >
                Mot de passe oublié ?
              </button>
            )}
          </div>
        </form>

        <div className="mt-5 rounded-[12px] bg-[#F3E9DC] px-4 py-3 text-[13px] text-[#5B452F]">
          Ne partagez jamais votre mot de passe, même avec l’équipe SUNU MEUBLE.
          {' '}N’activez « Se souvenir de moi » que sur votre propre téléphone.
        </div>
      </section>
    )
  }

  /* ── 3. Atelier Dashboard (b7_10, b8_01, b8_02, b8_08) ─────────────────── */
  // Online = shown by the carpenter and approved by the SUNU MEUBLE team.
  const isOnline = (id: string) => ['en-ligne', 'signalee'].includes(moderationOf(id))
  const visiblePubsCount = pubs.filter((p) => p.visible && isOnline(p.id)).length
  const pubState = (pub: { id: string; visible: boolean }) => {
    if (!pub.visible) return { label: 'Masquée', color: 'text-[#7A6650]' }
    const mod = moderationOf(pub.id)
    if (mod === 'a-examiner') return { label: 'En attente de validation', color: 'text-[#A5601A]' }
    if (mod === 'masquee') return { label: 'Masquée par l’équipe SUNU MEUBLE', color: 'text-[#B23A2B]' }
    return { label: 'En ligne', color: 'text-[#3F7D43]' }
  }

  return (
    <section className="mx-auto max-w-[1160px] px-5 pb-20 pt-10 sm:px-8">
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Left sidebar MON ATELIER */}
        <aside className="rounded-[20px] border border-[#E6DCCB] bg-white p-4 lg:col-span-3">
          <p className="px-3 pb-2 pt-1 text-[11.5px] font-bold uppercase tracking-[0.09em] text-[#A5601A]">
            Mon atelier
          </p>
          <nav className="space-y-1">
            {SIDEBAR_ITEMS.map((item) => {
              const active =
                (tab === item.id ||
                  (item.id === 'profile' && tab === 'profile-edit')) &&
                !selectedRequest
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    closeRequest()
                    setProfileSaved(false)
                    if (item.id === 'add') startAddPub()
                    else setTab(item.id)
                  }}
                  className={`flex w-full cursor-pointer items-center rounded-[10px] px-3 py-2.5 text-left text-[14px] transition-colors ${
                    active
                      ? 'bg-[#F3E9DC] font-bold text-[#A5601A]'
                      : 'font-medium text-[#4B2F13] hover:bg-[#FBF8F3]'
                  }`}
                >
                  {item.label}
                </button>
              )
            })}
          </nav>

          <div className="mt-4 border-t border-[#EFE6D8] pt-3">
            <button
              type="button"
              onClick={() => setLogoutOpen(true)}
              className="flex w-full cursor-pointer items-center gap-2 rounded-[10px] px-3 py-2 text-left text-[14px] font-medium text-[#7A6650] hover:bg-[#FBF8F3] hover:text-[#4B2F13]"
            >
              <LogOut className="h-4 w-4" />
              Déconnexion
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <div className="lg:col-span-9">
          {/* Request detail view (b8_02) */}
          {selectedRequest ? (
            <div>
              <button
                type="button"
                onClick={closeRequest}
                className="inline-flex cursor-pointer items-center gap-1.5 text-[13.5px] font-semibold text-[#A5601A] hover:text-[#8E5013]"
              >
                <ArrowLeft className="h-4 w-4" />
                Commandes reçues
              </button>

              <p className="mt-4 text-[12px] font-bold uppercase tracking-[0.08em] text-[#A5601A]">
                {selectedRequest.badge}
              </p>
              <h1 className="mt-1 font-display text-[38px] font-bold text-[#4B2F13]">
                {selectedRequest.client}
              </h1>
              <p className="mt-1 text-[14.5px] text-[#7A6650]">
                {selectedRequest.location}
              </p>

              <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-12">
                <div className="md:col-span-7">
                  <img
                    src={selectedRequest.image}
                    alt={selectedRequest.item}
                    className="aspect-[4/3] w-full rounded-[18px] object-cover shadow-xs"
                  />
                  <p className="mt-2 text-[12.5px] text-[#7A6650]">
                    {selectedRequest.action === 'Voir la demande'
                      ? 'Photo envoyée par le client'
                      : `Modèle : ${selectedRequest.item}`}
                  </p>
                </div>

                <div className="rounded-[18px] border border-[#E6DCCB] bg-white p-6 md:col-span-5">
                  {selectedRequest.customerMessage && (
                    <>
                      <h2 className="font-sans text-[15px] font-bold text-[#4B2F13]">
                        Son message
                      </h2>
                      <p className="mt-2 text-[14px] leading-relaxed text-[#5E4A36]">
                        {selectedRequest.customerMessage}
                      </p>
                      <hr className="my-5 border-[#EFE6D8]" />
                    </>
                  )}

                  <h2 className="font-sans text-[15px] font-bold text-[#4B2F13]">
                    Répondre au client
                  </h2>

                  {quoteSent && selectedRequest.action === 'Voir la demande' ? (
                    <div className="mt-4 rounded-[12px] bg-[#EAF3EA] p-4 text-[13.5px] text-[#2F6133]">
                      <p className="flex items-center gap-1.5 font-bold">
                        <CheckCircle2 className="h-4 w-4" />
                        Devis envoyé !
                      </p>
                      <p className="mt-1">
                        {formatFcfa(Number(quotePrice) || 350000)} · {quoteDays}{' '}
                        jours transmis à {selectedRequest.client}.
                      </p>
                    </div>
                  ) : selectedRequest.action === 'Voir la demande' ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault()
                        setQuoteSent(true)
                      }}
                      className="mt-3 space-y-3"
                    >
                      <div className="rounded-[10px] bg-[#F3E9DC] p-3 text-[12.5px] leading-relaxed text-[#5B452F]">
                        Proposez votre prix et votre délai. Si le client accepte,
                        il paie un acompte de 50 % sur SUNU MEUBLE.
                      </div>
                      <input
                        type="number"
                        value={quotePrice}
                        onChange={(e) => setQuotePrice(e.target.value)}
                        placeholder="Prix en FCFA"
                        className="h-10 w-full rounded-[9px] border border-[#E6DCCB] px-3 text-[13.5px]"
                      />
                      <input
                        type="number"
                        value={quoteDays}
                        onChange={(e) => setQuoteDays(e.target.value)}
                        placeholder="Délai (jours)"
                        className="h-10 w-full rounded-[9px] border border-[#E6DCCB] px-3 text-[13.5px]"
                      />
                      <button
                        type="submit"
                        className="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-[10px] bg-[#A5601A] text-[14px] font-semibold text-white hover:bg-[#8E5013]"
                      >
                        Envoyer un devis
                      </button>
                      {messageSent ? (
                        <div className="rounded-[10px] bg-[#EAF3EA] px-3.5 py-3 text-[13.5px] font-semibold text-[#2F6133]">
                          Message envoyé à {selectedRequest.client} par SMS.
                        </div>
                      ) : messageOpen ? (
                        <div className="space-y-2">
                          <textarea
                            value={messageText}
                            onChange={(e) => setMessageText(e.target.value)}
                            rows={3}
                            placeholder={`Votre message à ${selectedRequest.client}`}
                            className="w-full rounded-[9px] border border-[#E6DCCB] px-3 py-2 text-[13.5px]"
                          />
                          <button
                            type="button"
                            disabled={!messageText.trim()}
                            onClick={() => setMessageSent(true)}
                            className="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-[10px] bg-[#4B2F13] text-[14px] font-semibold text-white hover:bg-[#3B240E] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            Envoyer le message
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setMessageOpen(true)}
                          className="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-[10px] bg-[#4B2F13] text-[14px] font-semibold text-white hover:bg-[#3B240E]"
                        >
                          Écrire au client
                        </button>
                      )}
                    </form>
                  ) : (
                    <div className="mt-3 space-y-3">
                      <p className="text-[13.5px] text-[#6B543E]">
                        {selectedRequest.detail}
                      </p>
                      {readyMarked[selectedRequest.id] ? (
                        <div className="rounded-[12px] bg-[#EAF3EA] p-4 text-[13.5px] text-[#2F6133]">
                          <p className="flex items-center gap-1.5 font-bold">
                            <CheckCircle2 className="h-4 w-4" />
                            Commande marquée prête
                          </p>
                          <p className="mt-1">
                            Le client a été prévenu par SMS pour payer le reste
                            et organiser la livraison.
                          </p>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setReadyMarked((prev) => ({
                              ...prev,
                              [selectedRequest.id]: true,
                            }))
                          }
                          className="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-[10px] bg-[#A5601A] text-[14px] font-semibold text-white hover:bg-[#8E5013]"
                        >
                          Marquer prête / livrée
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : tab === 'overview' ? (
            <div>
              <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#A5601A]">
                Tableau de bord
              </p>
              <h1 className="mt-1 font-display text-[38px] font-bold text-[#4B2F13]">
                Bonjour, {profileName.split(' ')[0]}
              </h1>
              <p className="mt-1.5 text-[15px] text-[#6B543E]">
                {profileWorkshop
                  ? `Résumé de votre atelier ${profileWorkshop}.`
                  : `Bienvenue dans votre espace atelier, ${profile.workshopName}.`}
              </p>

              <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-[18px] border border-[#E6DCCB] bg-white p-5">
                  <p className="text-[13px] text-[#7A6650]">Publications actives</p>
                  <p className="mt-1.5 text-[28px] font-extrabold text-[#4B2F13]">
                    {visiblePubsCount}
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-[#7A6650]">
                    Visibles dans le catalogue
                  </p>
                </div>
                <div className="rounded-[18px] border border-[#E6DCCB] bg-white p-5">
                  <p className="text-[13px] text-[#7A6650]">Argent reçu</p>
                  <p className="mt-1.5 text-[26px] font-extrabold text-[#3F7D43] tabular-nums">
                    297 000 FCFA
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-[#7A6650]">
                    Commission 10 % déduite
                  </p>
                </div>
                <div className="rounded-[18px] border border-[#E6DCCB] bg-white p-5">
                  <p className="text-[13px] text-[#7A6650]">Commandes reçues</p>
                  <p className="mt-1.5 text-[28px] font-extrabold text-[#A5601A]">
                    {RECEIVED_ORDERS.length}
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-[#7A6650]">
                    1 devis à envoyer
                  </p>
                </div>
              </div>
            </div>
          ) : tab === 'publications' ? (
            /* Mes publications (b7_10) */
            <div>
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#A5601A]">
                    Ma vitrine
                  </p>
                  <h1 className="mt-1 font-display text-[38px] font-bold text-[#4B2F13]">
                    Mes publications
                  </h1>
                  <p className="mt-1 text-[14.5px] text-[#7A6650]">
                    {visiblePubsCount}{' '}
                    {visiblePubsCount > 1
                      ? 'réalisations en ligne'
                      : 'réalisation en ligne'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={startAddPub}
                  className="inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-[10px] bg-[#A5601A] px-6 text-[14px] font-semibold text-white hover:bg-[#8E5013]"
                >
                  <Plus className="h-4 w-4" />
                  Ajouter une réalisation
                </button>
              </div>

              <div className="mt-6 space-y-4">
                {pubs.map((pub) => (
                  <div
                    key={pub.id}
                    className={`flex flex-col justify-between gap-4 rounded-[18px] border border-[#E6DCCB] bg-white p-4 sm:flex-row sm:items-center ${
                      pub.visible ? '' : 'opacity-65'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <img
                        src={pub.image}
                        alt={pub.title}
                        className="h-24 w-32 shrink-0 rounded-[12px] object-cover"
                      />
                      <div>
                        <h2 className="font-sans text-[17px] font-bold text-[#4B2F13]">
                          {pub.title}
                        </h2>
                        <div className="mt-1">
                          {pub.availability === 'disponible' ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F6E7D1] px-2.5 py-0.5 text-[12px] font-semibold text-[#3F7D43]">
                              <span className="h-2 w-2 rounded-full bg-[#4C8C4A]" />
                              Disponible
                            </span>
                          ) : (
                            <span className="inline-flex rounded-full bg-[#F6E7D1] px-2.5 py-0.5 text-[12px] font-semibold text-[#9E5C16]">
                              Sur commande
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 text-[16px] font-extrabold text-[#4B2F13] tabular-nums">
                          {formatProductPrice({
                            priceFcfa: pub.priceFcfa ?? 0,
                            priceOnQuote: pub.priceFcfa === null,
                          })}
                        </p>
                        <p className={`mt-0.5 text-[12.5px] font-medium ${pubState(pub).color}`}>
                          ● {pubState(pub).label}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3 sm:flex-col sm:items-end sm:gap-2">
                      <button
                        type="button"
                        onClick={() => startEditPub(pub)}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-[13.5px] font-semibold text-[#4B2F13] hover:text-[#A5601A]"
                      >
                        <Pencil className="h-4 w-4" />
                        Modifier
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleVisibility(pub)}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-[13.5px] font-semibold text-[#4B2F13] hover:text-[#A5601A]"
                      >
                        {pub.visible ? (
                          <>
                            <EyeOff className="h-4 w-4" />
                            Masquer
                          </>
                        ) : (
                          <>
                            <Eye className="h-4 w-4" />
                            Afficher
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => removePub(pub.id)}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-[13.5px] font-semibold text-[#9B2C24] hover:text-[#7A201A]"
                      >
                        <Trash2 className="h-4 w-4" />
                        Supprimer
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 rounded-[12px] bg-[#F3E9DC] px-4 py-3 text-[13px] text-[#5B452F]">
                Une réalisation masquée n’est plus visible par les clients, mais
                vous pouvez la remettre en ligne à tout moment.
              </div>
            </div>
          ) : tab === 'add' ? (
            <div>
              <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#A5601A]">
                Ma vitrine
              </p>
              <h1 className="mt-1 font-display text-[38px] font-bold text-[#4B2F13]">
                {editingPubId ? 'Modifier la réalisation' : 'Ajouter une réalisation'}
              </h1>
              <form
                onSubmit={handleAddPub}
                className="mt-6 space-y-4 rounded-[20px] border border-[#E6DCCB] bg-white p-6 sm:p-8"
              >
                <PhotoUploader
                  id="pub-photos"
                  photos={newPhotos}
                  onChange={(next) => {
                    setNewPhotos(next)
                    if (next.length) setPhotosError(null)
                  }}
                  error={photosError}
                />
                <div>
                  <label
                    htmlFor="pub-category"
                    className="mb-1.5 block text-[13.5px] font-semibold text-[#4B2F13]"
                  >
                    Catégorie
                  </label>
                  <select
                    id="pub-category"
                    required
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as FurnitureCategory)}
                    className="h-11 w-full rounded-[10px] border border-[#E6DCCB] bg-white px-3.5 text-[14px]"
                  >
                    <option value="" disabled>
                      Choisissez une catégorie
                    </option>
                    {FURNITURE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <p
                      id="pub-price-mode"
                      className="mb-1.5 block text-[13.5px] font-semibold text-[#4B2F13]"
                    >
                      Prix
                    </p>
                    <div
                      role="radiogroup"
                      aria-labelledby="pub-price-mode"
                      className="grid grid-cols-2 gap-2.5"
                    >
                      {(
                        [
                          { id: 'fixe', label: 'Prix fixe' },
                          { id: 'devis', label: 'Prix sur devis' },
                        ] as const
                      ).map((opt) => {
                        const active = priceMode === opt.id
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => setPriceMode(opt.id)}
                            className={`h-11 cursor-pointer rounded-[10px] px-4 text-[13.5px] font-semibold transition-colors ${
                              active
                                ? 'bg-[#4B2F13] text-white'
                                : 'border border-[#4B2F13] bg-white text-[#4B2F13] hover:bg-[#F3E9DC]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        )
                      })}
                    </div>
                    {priceMode === 'fixe' && (
                      <div className="mt-3">
                        <label
                          htmlFor="pub-price"
                          className="mb-1.5 block text-[13.5px] font-semibold text-[#4B2F13]"
                        >
                          Prix en FCFA
                        </label>
                        <input
                          id="pub-price"
                          type="text"
                          inputMode="numeric"
                          required
                          pattern="[1-9][0-9]*"
                          title="Indiquez le prix en chiffres, sans espaces."
                          maxLength={9}
                          value={newPrice}
                          onChange={(e) => setNewPrice(e.target.value.replace(/\D/g, ''))}
                          placeholder="185000"
                          className="h-11 w-full rounded-[10px] border border-[#E6DCCB] px-3.5 text-[14px]"
                        />
                      </div>
                    )}
                  </div>
                  <div>
                    <label
                      htmlFor="pub-type"
                      className="mb-1.5 block text-[13.5px] font-semibold text-[#4B2F13]"
                    >
                      Disponibilité
                    </label>
                    <select
                      id="pub-type"
                      value={newType}
                      onChange={(e) =>
                        setNewType(e.target.value as 'disponible' | 'sur-commande')
                      }
                      className="h-11 w-full rounded-[10px] border border-[#E6DCCB] bg-white px-3.5 text-[14px]"
                    >
                      <option value="disponible">Déjà fabriqué</option>
                      <option value="sur-commande">Sur commande (15 jours)</option>
                    </select>
                  </div>
                </div>

                {pubSaved ? (
                  <div className="rounded-[10px] bg-[#EAF3EA] px-4 py-3 text-[14px] font-semibold text-[#3F7D43]">
                    {editingPubId
                      ? 'Modifications enregistrées !'
                      : 'Réalisation envoyée ! L’équipe SUNU MEUBLE la vérifie avant sa mise en ligne.'}
                  </div>
                ) : (
                  <button
                    type="submit"
                    className="inline-flex h-12 cursor-pointer items-center justify-center rounded-[10px] bg-[#A5601A] px-8 text-[14.5px] font-semibold text-white hover:bg-[#8E5013]"
                  >
                    {editingPubId ? 'Enregistrer les modifications' : 'Publier gratuitement'}
                  </button>
                )}
              </form>
            </div>
          ) : tab === 'orders' ? (
            /* Commandes reçues (b8_01) */
            <div>
              <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#A5601A]">
                Vos clients
              </p>
              <h1 className="mt-1 font-display text-[38px] font-bold text-[#4B2F13]">
                Commandes reçues
              </h1>
              <p className="mt-1.5 text-[15px] text-[#6B543E]">
                Vos commandes et les demandes de devis de vos clients.
              </p>

              <div className="mt-6 space-y-4">
                {ventesBoutique.map((o) => {
                  const surCommande = o.type === 'sur-commande'
                  const reste = (o.totalPriceFcfa ?? 0) - o.paidAmountFcfa
                  return (
                    <div
                      key={o.id}
                      className="flex flex-col justify-between gap-4 rounded-[18px] border border-[#E6DCCB] bg-white p-5 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-center gap-4">
                        {o.image && <img src={o.image} alt="" className="h-20 w-24 shrink-0 rounded-[12px] object-cover" />}
                        <div>
                          <span
                            className={`inline-flex rounded-full px-3 py-0.5 text-[12px] font-semibold ${
                              o.status === 'en-fabrication' || o.status === 'devis-en-attente' || o.status === 'devis-recu'
                                ? 'bg-[#F6E7D1] text-[#9E5C16]'
                                : 'bg-[#EAF3EA] text-[#3F7D43]'
                            }`}
                          >
                            {o.status === 'devis-en-attente'
                              ? 'Demande de devis'
                              : o.status === 'devis-recu'
                              ? `Devis envoyé · ${formatFcfa(o.totalPriceFcfa ?? 0)}`
                              : o.status === 'en-fabrication'
                              ? 'En fabrication'
                              : o.status === 'prete-payer-reste'
                                ? 'Prête · le client paie le reste'
                                : o.status === 'livree'
                                  ? 'Livrée'
                                  : 'Payée · à livrer'}
                          </span>
                          <h2 className="mt-1.5 font-sans text-[17px] font-bold text-[#4B2F13]">
                            {o.deliveryAddress.fullName} · {o.title.replace(' · sur commande', '')}
                          </h2>
                          {o.status === 'devis-en-attente' && o.customerMessage && (
                            <p className="mt-0.5 text-[13.5px] italic text-[#5E4A36]">« {o.customerMessage} »</p>
                          )}
                          <p className="mt-0.5 text-[13.5px] text-[#7A6650]">
                            {o.status === 'devis-en-attente' || o.status === 'devis-recu'
                              ? `${o.deliveryAddress.phone} · Demande ${o.id}`
                              : `${o.deliveryAddress.neighborhood} · Commande ${o.commandeId ?? o.id}`}
                            {surCommande && reste > 0 ? ` · reste ${formatFcfa(reste)} à payer par le client` : ''}
                          </p>
                        </div>
                      </div>
                      {o.status === 'devis-en-attente' && devisOuvert !== o.id && (
                        <button
                          type="button"
                          onClick={() => {
                            setDevisOuvert(o.id)
                            setDevisPrix('')
                            setDevisDelai('')
                            setDevisMessage('')
                            setDevisErreur(null)
                          }}
                          className="inline-flex h-11 min-w-[175px] shrink-0 cursor-pointer items-center justify-center rounded-[10px] bg-[#A5601A] px-5 text-[14px] font-semibold text-white hover:bg-[#8E5013]"
                        >
                          Envoyer un devis
                        </button>
                      )}
                      {o.status === 'devis-en-attente' && devisOuvert === o.id && (
                        <form
                          className="w-full space-y-3 sm:max-w-[300px]"
                          onSubmit={(e) => {
                            e.preventDefault()
                            const prix = Number(devisPrix.replace(/\D/g, ''))
                            const delai = Number(devisDelai.replace(/\D/g, ''))
                            if (!prix || prix < 1000) return setDevisErreur('Indiquez le prix en FCFA.')
                            if (!delai) return setDevisErreur('Indiquez le délai en jours.')
                            envoyerDevis(o.id, prix, delai, devisMessage)
                            setDevisOuvert(null)
                          }}
                        >
                          <label className="block text-[13px] font-semibold text-[#4B2F13]">
                            Prix total (FCFA)
                            <input
                              inputMode="numeric"
                              value={devisPrix}
                              onChange={(e) => setDevisPrix(e.target.value)}
                              placeholder="Ex. : 350 000"
                              className="mt-1 h-10 w-full rounded-[9px] border border-[#E6DCCB] px-3 text-[14px] font-normal"
                            />
                          </label>
                          <label className="block text-[13px] font-semibold text-[#4B2F13]">
                            Délai de fabrication (jours)
                            <input
                              inputMode="numeric"
                              value={devisDelai}
                              onChange={(e) => setDevisDelai(e.target.value)}
                              placeholder="Ex. : 21"
                              className="mt-1 h-10 w-full rounded-[9px] border border-[#E6DCCB] px-3 text-[14px] font-normal"
                            />
                          </label>
                          <label className="block text-[13px] font-semibold text-[#4B2F13]">
                            Message au client (facultatif)
                            <textarea
                              rows={2}
                              value={devisMessage}
                              onChange={(e) => setDevisMessage(e.target.value)}
                              placeholder="Ex. : Je peux le fabriquer en bois de vène."
                              className="mt-1 w-full rounded-[9px] border border-[#E6DCCB] px-3 py-2 text-[14px] font-normal"
                            />
                          </label>
                          {devisErreur && <p className="text-[13px] font-semibold text-[#B3261E]">{devisErreur}</p>}
                          <div className="flex gap-2">
                            <button type="button" onClick={() => setDevisOuvert(null)} className="h-10 flex-1 rounded-[9px] border border-[#E6DCCB] text-[13px] font-semibold text-[#4B2F13]">
                              Annuler
                            </button>
                            <button type="submit" className="h-10 flex-1 rounded-[9px] bg-[#A5601A] text-[13px] font-semibold text-white hover:bg-[#8E5013]">
                              Envoyer le devis
                            </button>
                          </div>
                        </form>
                      )}
                      {o.status === 'en-fabrication' && (
                        <button
                          type="button"
                          onClick={() => updateOrderStatus(o.id, 'prete-payer-reste')}
                          className="inline-flex h-11 min-w-[175px] shrink-0 cursor-pointer items-center justify-center rounded-[10px] bg-[#A5601A] px-5 text-[14px] font-semibold text-white hover:bg-[#8E5013]"
                        >
                          Mon meuble est prêt
                        </button>
                      )}
                      {o.status === 'prete-payer-reste' && (
                        <p className="max-w-[220px] text-[13px] text-[#3F7D43]">Le client a été prévenu par SMS pour payer le reste.</p>
                      )}
                    </div>
                  )
                })}
                {RECEIVED_ORDERS.map((rec) => (
                  <div
                    key={rec.id}
                    className="flex flex-col justify-between gap-4 rounded-[18px] border border-[#E6DCCB] bg-white p-5 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-center gap-4">
                      <img
                        src={rec.image}
                        alt={rec.item}
                        className="h-20 w-24 shrink-0 rounded-[12px] object-cover"
                      />
                      <div>
                        <span
                          className={`inline-flex rounded-full px-3 py-0.5 text-[12px] font-semibold ${
                            rec.badgeTone === 'green'
                              ? 'bg-[#EAF3EA] text-[#3F7D43]'
                              : 'bg-[#F6E7D1] text-[#9E5C16]'
                          }`}
                        >
                          {rec.badge}
                        </span>
                        <h2 className="mt-1.5 font-sans text-[17px] font-bold text-[#4B2F13]">
                          {rec.client} · {rec.item}
                        </h2>
                        <p className="mt-0.5 text-[13.5px] text-[#7A6650]">
                          {rec.detail}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        closeRequest()
                        setSelectedRequest(rec)
                      }}
                      className="inline-flex h-11 min-w-[175px] shrink-0 cursor-pointer items-center justify-center rounded-[10px] bg-[#A5601A] px-5 text-[14px] font-semibold text-white hover:bg-[#8E5013]"
                    >
                      {rec.action}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : tab === 'profile-edit' ? (
            <CarpenterProfileEdit
              profile={profile}
              defaultAvatar={isDemoAccount ? artisan.avatar : initialsAvatar(profile.name)}
              onCancel={() => setTab('profile')}
              onSave={(next) => {
                setProfile(next)
                if (sessionPhone) saveProfile(sessionPhone, next)
                setProfileSaved(true)
                setTab('profile')
              }}
            />
          ) : tab === 'profile' ? (
            <div>
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#A5601A]">
                    Mon atelier
                  </p>
                  <h1 className="mt-1 font-display text-[38px] font-bold text-[#4B2F13]">
                    Mon profil
                  </h1>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setProfileSaved(false)
                    setTab('profile-edit')
                  }}
                  className="inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-[10px] bg-[#A5601A] px-6 text-[14px] font-semibold text-white hover:bg-[#8E5013]"
                >
                  <Pencil className="h-4 w-4" />
                  Modifier le profil
                </button>
              </div>

              {profileSaved && (
                <div
                  role="status"
                  className="mt-5 flex items-center gap-2 rounded-[12px] bg-[#EAF3EA] px-4 py-3 text-[14px] font-semibold text-[#3F7D43]"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Profil mis à jour.
                </div>
              )}

              <div className="mt-6 rounded-[20px] border border-[#E6DCCB] bg-white p-6 sm:p-8">
                <div className="flex flex-col gap-5 border-b border-[#EFE6D8] pb-6 sm:flex-row sm:items-center">
                  <img
                    src={profile.avatar}
                    alt={profile.name}
                    className="h-24 w-24 shrink-0 rounded-full border-2 border-[#F3E9DC] object-cover"
                  />
                  <div>
                    <p className="font-display text-[26px] font-bold text-[#4B2F13]">
                      {profile.name}
                    </p>
                    <p className="text-[14px] font-semibold text-[#A5601A]">
                      {profile.workshopName}
                    </p>
                    <p className="mt-1 text-[13px] text-[#3F7D43]">
                      {isDemoAccount ? `Atelier vérifié · ★ ${artisan.rating}` : 'Nouvel atelier'} ·{' '}
                      {profile.experienceYears} ans d’expérience
                    </p>
                  </div>
                </div>

                <dl className="mt-6 grid grid-cols-1 gap-5 text-[14px] sm:grid-cols-2">
                  <div>
                    <dt className="text-[12.5px] font-semibold uppercase tracking-[0.06em] text-[#7A6650]">
                      Spécialité
                    </dt>
                    <dd className="mt-1 text-[#4B2F13]">{profile.specialty || 'Non renseignée'}</dd>
                  </div>
                  <div>
                    <dt className="text-[12.5px] font-semibold uppercase tracking-[0.06em] text-[#7A6650]">
                      Atelier
                    </dt>
                    <dd className="mt-1 flex items-start gap-1.5 text-[#4B2F13]">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#A5601A]" />
                      {[profile.address, profile.neighborhood].filter(Boolean).join(', ') ||
                        'Non renseigné'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[12.5px] font-semibold uppercase tracking-[0.06em] text-[#7A6650]">
                      Téléphone
                    </dt>
                    <dd className="mt-1 flex items-center gap-1.5 text-[#4B2F13]">
                      <Phone className="h-4 w-4 text-[#A5601A]" />
                      {profile.phone}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[12.5px] font-semibold uppercase tracking-[0.06em] text-[#7A6650]">
                      WhatsApp
                    </dt>
                    <dd className="mt-1 flex items-center gap-1.5 text-[#4B2F13]">
                      <MessageCircle className="h-4 w-4 text-[#A5601A]" />
                      {profile.whatsapp || 'Non renseigné'}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-[12.5px] font-semibold uppercase tracking-[0.06em] text-[#7A6650]">
                      E-mail
                    </dt>
                    <dd className="mt-1 flex items-center gap-1.5 text-[#4B2F13]">
                      <Mail className="h-4 w-4 text-[#A5601A]" />
                      {profile.email || 'Non renseigné'}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-[12.5px] font-semibold uppercase tracking-[0.06em] text-[#7A6650]">
                      Présentation
                    </dt>
                    <dd className="mt-1 leading-relaxed text-[#5E4A36]">
                      {profile.bio || 'Aucune présentation pour le moment.'}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          ) : (
            /* Mes ventes et revenus (b8_08) */
            <div>
              <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#A5601A]">
                Mes ventes
              </p>
              <h1 className="mt-1 font-display text-[38px] font-bold text-[#4B2F13]">
                Mes ventes et revenus
              </h1>
              <p className="mt-1.5 text-[15px] text-[#6B543E]">
                SUNU MEUBLE prend 10 % sur chaque vente, seulement après la
                livraison confirmée.
              </p>

              {/* 3 KPI cards */}
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-[18px] border border-[#E6DCCB] bg-white p-5">
                  <p className="text-[13px] text-[#7A6650]">Ventes ce mois-ci</p>
                  <p className="mt-1.5 text-[30px] font-extrabold text-[#4B2F13]">
                    3
                  </p>
                  <p className="mt-1 text-[12.5px] text-[#7A6650]">
                    2 livrées · 1 en fabrication
                  </p>
                </div>
                <div className="rounded-[18px] border border-[#E6DCCB] bg-white p-5">
                  <p className="text-[13px] text-[#7A6650]">Argent reçu</p>
                  <p className="mt-1.5 text-[26px] font-extrabold text-[#3F7D43] tabular-nums">
                    297 000 FCFA
                  </p>
                  <p className="mt-1 text-[12.5px] text-[#7A6650]">
                    Commission de 10 % déjà déduite
                  </p>
                </div>
                <div className="rounded-[18px] border border-[#E6DCCB] bg-white p-5">
                  <p className="text-[13px] text-[#7A6650]">En attente</p>
                  <p className="mt-1.5 text-[26px] font-extrabold text-[#A5601A] tabular-nums">
                    216 000 FCFA
                  </p>
                  <p className="mt-1 text-[12.5px] text-[#7A6650]">
                    Versé après la livraison de l’armoire
                  </p>
                </div>
              </div>

              {/* Dernières ventes table */}
              <div className="mt-6 overflow-x-auto rounded-[18px] border border-[#E6DCCB] bg-white p-5 sm:p-6">
                <h2 className="font-sans text-[17px] font-bold text-[#4B2F13]">
                  Dernières ventes
                </h2>
                <table className="mt-4 w-full min-w-[600px] text-left text-[14px]">
                  <thead>
                    <tr className="border-b border-[#EFE6D8] text-[12.5px] font-medium text-[#7A6650]">
                      <th className="pb-3 pr-4">Meuble</th>
                      <th className="pb-3 pr-4">Client</th>
                      <th className="pb-3 pr-4">Prix</th>
                      <th className="pb-3 pr-4">Commission 10 %</th>
                      <th className="pb-3 pr-4">Vous recevez</th>
                      <th className="pb-3">Statut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3ECE1]">
                    {CARPENTER_SALES.map((sale) => (
                      <tr key={sale.id}>
                        <td className="py-4 pr-4 font-bold text-[#4B2F13]">
                          {sale.item}
                        </td>
                        <td className="py-4 pr-4 text-[#5E4A36]">
                          {sale.client}
                        </td>
                        <td className="py-4 pr-4 text-[#4B2F13] tabular-nums">
                          {sale.priceFcfa.toLocaleString('fr-FR')} F
                        </td>
                        <td className="py-4 pr-4 text-[#7A6650] tabular-nums">
                          – {sale.commissionFcfa.toLocaleString('fr-FR')} F
                        </td>
                        <td className="py-4 pr-4 font-bold text-[#3F7D43] tabular-nums">
                          {sale.netFcfa.toLocaleString('fr-FR')} F
                        </td>
                        <td className="py-4">
                          <span
                            className={`inline-flex rounded-full px-3 py-0.5 text-[12px] font-semibold ${
                              sale.status === 'Livré · payé'
                                ? 'bg-[#EAF3EA] text-[#3F7D43]'
                                : 'bg-[#F6E7D1] text-[#9E5C16]'
                            }`}
                          >
                            {sale.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-5 rounded-[12px] bg-[#F3E9DC] px-4 py-3 text-[13px] text-[#5B452F]">
                L’argent est versé sur votre compte Wave ou Orange Money dès que
                le client confirme la livraison avec son code.
              </div>
            </div>
          )}
        </div>
      </div>

      {logoutOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2C1A09]/50 p-4 backdrop-blur-[2px]"
          onClick={() => setLogoutOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-title"
            aria-describedby="logout-desc"
            className="w-full max-w-[420px] rounded-[20px] border border-[#E6DCCB] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F6E7D1] text-[#A5601A]">
              <LogOut className="h-5 w-5" />
            </span>
            <h2
              id="logout-title"
              className="mt-4 font-display text-[24px] font-bold text-[#4B2F13]"
            >
              Se déconnecter ?
            </h2>
            <p id="logout-desc" className="mt-2 text-[14px] leading-relaxed text-[#6B543E]">
              Vous devrez saisir à nouveau votre numéro et votre mot de passe
              pour accéder à votre atelier.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
              <button
                ref={logoutCancelRef}
                type="button"
                onClick={() => setLogoutOpen(false)}
                className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center rounded-[10px] border border-[#4B2F13] bg-white text-[14px] font-semibold text-[#4B2F13] hover:bg-[#F3E9DC]"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center rounded-[10px] bg-[#9B2C24] text-[14px] font-semibold text-white hover:bg-[#7A201A]"
              >
                Se déconnecter
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
