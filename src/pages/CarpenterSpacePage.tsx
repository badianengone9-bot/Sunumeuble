import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import {
  ARTISANS,
  CARPENTER_HERO_IMAGE,
  CARPENTER_SALES,
  PRODUCTS,
  SALON_SUR_MESURE_IMAGE,
  formatFcfa,
} from '../data/catalog'

type ScreenMode = 'landing' | 'login' | 'register' | 'dashboard'
type DashboardTab =
  | 'overview'
  | 'publications'
  | 'add'
  | 'orders'
  | 'profile'
  | 'sales'

interface WorkshopPub {
  id: string
  title: string
  availability: 'disponible' | 'sur-commande'
  priceFcfa: number
  image: string
  visible: boolean
}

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

const INITIAL_PUBS: WorkshopPub[] = [
  {
    id: PRODUCTS[0].id,
    title: PRODUCTS[0].title,
    availability: 'disponible',
    priceFcfa: 185000,
    image: PRODUCTS[0].image,
    visible: true,
  },
  {
    id: PRODUCTS[1].id,
    title: PRODUCTS[1].title,
    availability: 'sur-commande',
    priceFcfa: 240000,
    image: PRODUCTS[1].image,
    visible: true,
  },
]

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

export function CarpenterSpacePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const artisan = ARTISANS[0]

  const modeParam = searchParams.get('mode')
  const [screen, setScreen] = useState<ScreenMode>(
    modeParam === 'login'
      ? 'login'
      : modeParam === 'register'
        ? 'register'
        : modeParam === 'dashboard'
          ? 'dashboard'
          : 'landing',
  )
  const [tab, setTab] = useState<DashboardTab>('orders')
  const [selectedRequest, setSelectedRequest] = useState<ReceivedItem | null>(
    null,
  )
  const [quoteSent, setQuoteSent] = useState(false)
  const [quotePrice, setQuotePrice] = useState('350000')
  const [quoteDays, setQuoteDays] = useState('21')

  const [pubs, setPubs] = useState<WorkshopPub[]>(INITIAL_PUBS)
  const [newTitle, setNewTitle] = useState('')
  const [newPrice, setNewPrice] = useState('')
  const [newType, setNewType] = useState<'disponible' | 'sur-commande'>('disponible')
  const [pubSaved, setPubSaved] = useState(false)

  const [profileName, setProfileName] = useState(artisan.name)
  const [profileWorkshop, setProfileWorkshop] = useState(artisan.shortLocation)
  const [profilePhone, setProfilePhone] = useState(artisan.phone)
  const [profileSaved, setProfileSaved] = useState(false)

  useEffect(() => {
    const p = searchParams.get('mode')
    if (p === 'login') setScreen('login')
    else if (p === 'register') setScreen('register')
    else if (p === 'dashboard') setScreen('dashboard')
    else setScreen('landing')
  }, [searchParams])

  function goToScreen(next: ScreenMode) {
    setScreen(next)
    if (next === 'landing') {
      setSearchParams({}, { replace: true })
    } else {
      setSearchParams({ mode: next }, { replace: true })
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }

  function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault()
    setTab('orders')
    goToScreen('dashboard')
  }

  function toggleVisibility(id: string) {
    setPubs((prev) =>
      prev.map((p) => (p.id === id ? { ...p, visible: !p.visible } : p)),
    )
  }

  function removePub(id: string) {
    setPubs((prev) => prev.filter((p) => p.id !== id))
  }

  function handleAddPub(e: React.FormEvent) {
    e.preventDefault()
    const created: WorkshopPub = {
      id: `pub-${Date.now()}`,
      title: newTitle.trim() || 'Nouveau meuble',
      availability: newType,
      priceFcfa: Number(newPrice.replace(/\D/g, '')) || 190000,
      image: PRODUCTS[2].image,
      visible: true,
    }
    setPubs((prev) => [created, ...prev])
    setNewTitle('')
    setNewPrice('')
    setPubSaved(true)
    setTimeout(() => {
      setPubSaved(false)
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
            <div className="group overflow-hidden rounded-[22px] shadow-[0_14px_38px_rgba(75,47,19,0.12)]">
              <img
                src={CARPENTER_HERO_IMAGE}
                alt="Menuisier sénégalais dans son atelier à Dakar"
                className="card-hover-zoom-img aspect-[507/448] w-full object-cover"
              />
            </div>
          </div>
        </div>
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
                  placeholder="Ex. Cheikh Ibra Seye"
                  className="h-11 w-full rounded-[10px] border border-[#E6DCCB] px-3.5 text-[14px] focus:border-[#A5601A] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="reg-atelier"
                  className="mb-1.5 block text-[13.5px] font-semibold text-[#4B2F13]"
                >
                  Quartier de l’atelier
                </label>
                <input
                  id="reg-atelier"
                  type="text"
                  required
                  placeholder="Ex. Parc de Lambaye, Dakar"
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
              Numéro de téléphone (+221)
            </label>
            <input
              id="auth-phone"
              type="tel"
              required
              placeholder="77 000 00 00"
              className="h-11 w-full rounded-[10px] border border-[#E6DCCB] px-3.5 text-[14px] focus:border-[#A5601A] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="auth-pass"
              className="mb-1.5 block text-[13.5px] font-semibold text-[#4B2F13]"
            >
              Mot de passe
            </label>
            <input
              id="auth-pass"
              type="password"
              required
              placeholder="••••••••"
              className="h-11 w-full rounded-[10px] border border-[#E6DCCB] px-3.5 text-[14px] focus:border-[#A5601A] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="mt-2 inline-flex h-12 w-full cursor-pointer items-center justify-center rounded-[10px] bg-[#A5601A] text-[15px] font-semibold text-white hover:bg-[#8E5013]"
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
              <span className="cursor-pointer hover:underline">
                Mot de passe oublié ?
              </span>
            )}
          </div>
        </form>

        <div className="mt-5 rounded-[12px] bg-[#F3E9DC] px-4 py-3 text-[13px] text-[#5B452F]">
          Ne partagez jamais votre mot de passe, même avec l’équipe SUNU MEUBLE.
        </div>
      </section>
    )
  }

  /* ── 3. Atelier Dashboard (b7_10, b8_01, b8_02, b8_08) ─────────────────── */
  const visiblePubsCount = pubs.filter((p) => p.visible).length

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
              const active = tab === item.id && !selectedRequest
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedRequest(null)
                    setQuoteSent(false)
                    setTab(item.id)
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
              onClick={() => goToScreen('landing')}
              className="flex w-full cursor-pointer items-center rounded-[10px] px-3 py-2 text-left text-[14px] font-medium text-[#7A6650] hover:bg-[#FBF8F3] hover:text-[#4B2F13]"
            >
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
                onClick={() => {
                  setSelectedRequest(null)
                  setQuoteSent(false)
                }}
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

                  {quoteSent ? (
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
                      <button
                        type="button"
                        className="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-[10px] bg-[#4B2F13] text-[14px] font-semibold text-white hover:bg-[#3B240E]"
                      >
                        Écrire au client
                      </button>
                    </form>
                  ) : (
                    <div className="mt-3 space-y-3">
                      <p className="text-[13.5px] text-[#6B543E]">
                        {selectedRequest.detail}
                      </p>
                      <button
                        type="button"
                        onClick={() => setQuoteSent(true)}
                        className="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-[10px] bg-[#A5601A] text-[14px] font-semibold text-white hover:bg-[#8E5013]"
                      >
                        Marquer prête / livrée
                      </button>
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
                Résumé de votre atelier {profileWorkshop}.
              </p>

              <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="card-hover-zoom-subtle rounded-[18px] border border-[#E6DCCB] bg-white p-5 hover:border-[#D4C2A8]">
                  <p className="text-[13px] text-[#7A6650]">Publications actives</p>
                  <p className="mt-1.5 text-[28px] font-extrabold text-[#4B2F13]">
                    {visiblePubsCount}
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-[#7A6650]">
                    Visibles dans le catalogue
                  </p>
                </div>
                <div className="card-hover-zoom-subtle rounded-[18px] border border-[#E6DCCB] bg-white p-5 hover:border-[#D4C2A8]">
                  <p className="text-[13px] text-[#7A6650]">Argent reçu</p>
                  <p className="mt-1.5 text-[26px] font-extrabold text-[#3F7D43] tabular-nums">
                    297 000 FCFA
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-[#7A6650]">
                    Commission 10 % déduite
                  </p>
                </div>
                <div className="card-hover-zoom-subtle rounded-[18px] border border-[#E6DCCB] bg-white p-5 hover:border-[#D4C2A8]">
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
                  onClick={() => setTab('add')}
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
                    className={`group card-hover-zoom-subtle flex flex-col justify-between gap-4 rounded-[18px] border border-[#E6DCCB] bg-white p-4 hover:border-[#D4C2A8] sm:flex-row sm:items-center ${
                      pub.visible ? '' : 'opacity-65'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="h-24 w-32 shrink-0 overflow-hidden rounded-[12px] bg-[#F3E9DC]">
                        <img
                          src={pub.image}
                          alt={pub.title}
                          className="card-hover-zoom-img h-full w-full object-cover"
                        />
                      </div>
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
                          {formatFcfa(pub.priceFcfa)}
                        </p>
                        <p
                          className={`mt-0.5 text-[12.5px] font-medium ${
                            pub.visible ? 'text-[#3F7D43]' : 'text-[#7A6650]'
                          }`}
                        >
                          ● {pub.visible ? 'En ligne' : 'Masquée'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3 sm:flex-col sm:items-end sm:gap-2">
                      <button
                        type="button"
                        onClick={() => setTab('add')}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-[13.5px] font-semibold text-[#4B2F13] hover:text-[#A5601A]"
                      >
                        <Pencil className="h-4 w-4" />
                        Modifier
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleVisibility(pub.id)}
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
                Ajouter une réalisation
              </h1>
              <form
                onSubmit={handleAddPub}
                className="mt-6 space-y-4 rounded-[20px] border border-[#E6DCCB] bg-white p-6 sm:p-8"
              >
                <div>
                  <label
                    htmlFor="pub-title"
                    className="mb-1.5 block text-[13.5px] font-semibold text-[#4B2F13]"
                  >
                    Titre du meuble
                  </label>
                  <input
                    id="pub-title"
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Ex. Table basse en bois massif"
                    className="h-11 w-full rounded-[10px] border border-[#E6DCCB] px-3.5 text-[14px]"
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="pub-price"
                      className="mb-1.5 block text-[13.5px] font-semibold text-[#4B2F13]"
                    >
                      Prix (FCFA)
                    </label>
                    <input
                      id="pub-price"
                      type="number"
                      required
                      value={newPrice}
                      onChange={(e) => setNewPrice(e.target.value)}
                      placeholder="185000"
                      className="h-11 w-full rounded-[10px] border border-[#E6DCCB] px-3.5 text-[14px]"
                    />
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
                    Réalisation publiée avec succès !
                  </div>
                ) : (
                  <button
                    type="submit"
                    className="inline-flex h-12 cursor-pointer items-center justify-center rounded-[10px] bg-[#A5601A] px-8 text-[14.5px] font-semibold text-white hover:bg-[#8E5013]"
                  >
                    Publier gratuitement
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
                {RECEIVED_ORDERS.map((rec) => (
                  <div
                    key={rec.id}
                    className="group card-hover-zoom-subtle flex flex-col justify-between gap-4 rounded-[18px] border border-[#E6DCCB] bg-white p-5 hover:border-[#D4C2A8] sm:flex-row sm:items-center"
                  >
                    <div className="flex items-center gap-4">
                      <div className="h-20 w-24 shrink-0 overflow-hidden rounded-[12px] bg-[#F3E9DC]">
                        <img
                          src={rec.image}
                          alt={rec.item}
                          className="card-hover-zoom-img h-full w-full object-cover"
                        />
                      </div>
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
                        setSelectedRequest(rec)
                        setQuoteSent(false)
                      }}
                      className="inline-flex h-11 min-w-[175px] shrink-0 cursor-pointer items-center justify-center rounded-[10px] bg-[#A5601A] px-5 text-[14px] font-semibold text-white hover:bg-[#8E5013]"
                    >
                      {rec.action}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : tab === 'profile' ? (
            <div>
              <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#A5601A]">
                Mon atelier
              </p>
              <h1 className="mt-1 font-display text-[38px] font-bold text-[#4B2F13]">
                Mon profil
              </h1>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  setProfileSaved(true)
                  setTimeout(() => setProfileSaved(false), 2000)
                }}
                className="mt-6 space-y-4 rounded-[20px] border border-[#E6DCCB] bg-white p-6 sm:p-8"
              >
                <div className="flex items-center gap-4 pb-3">
                  <img
                    src={artisan.avatar}
                    alt={profileName}
                    className="h-16 w-16 rounded-full object-cover"
                  />
                  <div>
                    <p className="font-bold text-[#4B2F13]">{profileName}</p>
                    <p className="text-[13px] text-[#3F7D43]">
                      Atelier vérifié · ★ {artisan.rating}
                    </p>
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-[13.5px] font-semibold text-[#4B2F13]">
                    Nom affiché
                  </label>
                  <input
                    type="text"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    className="h-11 w-full rounded-[10px] border border-[#E6DCCB] px-3.5 text-[14px]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[13.5px] font-semibold text-[#4B2F13]">
                    Quartier / Atelier
                  </label>
                  <input
                    type="text"
                    value={profileWorkshop}
                    onChange={(e) => setProfileWorkshop(e.target.value)}
                    className="h-11 w-full rounded-[10px] border border-[#E6DCCB] px-3.5 text-[14px]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[13.5px] font-semibold text-[#4B2F13]">
                    Téléphone
                  </label>
                  <input
                    type="tel"
                    value={profilePhone}
                    onChange={(e) => setProfilePhone(e.target.value)}
                    className="h-11 w-full rounded-[10px] border border-[#E6DCCB] px-3.5 text-[14px]"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex h-11 cursor-pointer items-center justify-center rounded-[10px] bg-[#A5601A] px-7 text-[14px] font-semibold text-white hover:bg-[#8E5013]"
                >
                  {profileSaved ? 'Profil enregistré ✓' : 'Enregistrer'}
                </button>
              </form>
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
                <div className="card-hover-zoom-subtle rounded-[18px] border border-[#E6DCCB] bg-white p-5 hover:border-[#D4C2A8]">
                  <p className="text-[13px] text-[#7A6650]">Ventes ce mois-ci</p>
                  <p className="mt-1.5 text-[30px] font-extrabold text-[#4B2F13]">
                    3
                  </p>
                  <p className="mt-1 text-[12.5px] text-[#7A6650]">
                    2 livrées · 1 en fabrication
                  </p>
                </div>
                <div className="card-hover-zoom-subtle rounded-[18px] border border-[#E6DCCB] bg-white p-5 hover:border-[#D4C2A8]">
                  <p className="text-[13px] text-[#7A6650]">Argent reçu</p>
                  <p className="mt-1.5 text-[26px] font-extrabold text-[#3F7D43] tabular-nums">
                    297 000 FCFA
                  </p>
                  <p className="mt-1 text-[12.5px] text-[#7A6650]">
                    Commission de 10 % déjà déduite
                  </p>
                </div>
                <div className="card-hover-zoom-subtle rounded-[18px] border border-[#E6DCCB] bg-white p-5 hover:border-[#D4C2A8]">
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
    </section>
  )
}
