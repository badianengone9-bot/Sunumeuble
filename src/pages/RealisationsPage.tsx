import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Check, ChevronDown, ChevronRight, Hammer, Search, SlidersHorizontal, X } from 'lucide-react'
import { useCatalog } from '../context/PublicationsContext'
import { CATEGORIES } from '../data/catalog'
import { CarteMeuble } from '../components/CarteMeuble'
import { ProductDetailModal } from '../components/ProductDetailModal'
import { useFavoris } from '../components/accueil/outils'
import type { AvailabilityType, CategoryId, CouleurBois, Product } from '../types'

/** Tranches de prix de la maquette (« Prix (FCFA) »). */
const PRIX = [
  { id: 'moins-100', libelle: 'Moins de 100 000', min: 0, max: 99_999 },
  { id: '100-200', libelle: '100 000 à 200 000', min: 100_000, max: 200_000 },
  { id: '200-400', libelle: '200 000 à 400 000', min: 200_001, max: 400_000 },
  { id: 'plus-400', libelle: 'Plus de 400 000', min: 400_001, max: Infinity },
] as const
type PrixId = (typeof PRIX)[number]['id']

const COULEURS: { id: CouleurBois; libelle: string; teinte: string }[] = [
  { id: 'bois-clair', libelle: 'Bois clair', teinte: '#D9B88C' },
  { id: 'bois-moyen', libelle: 'Bois moyen', teinte: '#B0773C' },
  { id: 'bois-fonce', libelle: 'Bois foncé', teinte: '#5B3A1F' },
  { id: 'blanc', libelle: 'Blanc', teinte: '#F4F1EC' },
  { id: 'noir', libelle: 'Noir', teinte: '#2B2622' },
]

const TRIS = [
  { id: 'recents', libelle: 'Les plus récents' },
  { id: 'prix-croissant', libelle: 'Prix croissant' },
  { id: 'prix-decroissant', libelle: 'Prix décroissant' },
] as const
type TriId = (typeof TRIS)[number]['id']

/** Titre de la page selon la catégorie choisie. */
const TITRES: Partial<Record<CategoryId, [string, string, string, 'f' | 'm']>> = {
  Lits: ['Les lits', 'Lits et têtes de lit fabriqués par nos menuisiers.', 'lit', 'm'],
  Armoires: ['Les armoires', 'Armoires et dressings fabriqués par nos menuisiers.', 'armoire', 'f'],
  Salons: ['Les salons', 'Salons, canapés et fauteuils fabriqués par nos menuisiers.', 'salon', 'm'],
  Tables: ['Les tables', 'Tables à manger, tables basses, tables d’appoint et bureaux de nos menuisiers.', 'table', 'f'],
  Cuisines: ['Les cuisines', 'Cuisines fabriquées sur mesure par nos menuisiers.', 'cuisine', 'f'],
  Portes: ['Les portes', 'Portes en bois fabriquées par nos menuisiers.', 'porte', 'f'],
}

/** Nombre de meubles montrés avant « Voir plus de meubles ». */
const PAR_PAGE = 12

const titreSection = 'text-[12px] font-semibold tracking-[0.08em] text-espresso'

function Filtres({
  produits,
  categorie,
  setCategorie,
  prix,
  basculerPrix,
  couleur,
  setCouleur,
  dispos,
  basculerDispo,
  effacer,
}: {
  produits: Product[]
  categorie: CategoryId
  setCategorie: (c: CategoryId) => void
  prix: PrixId[]
  basculerPrix: (p: PrixId) => void
  couleur: CouleurBois | null
  setCouleur: (c: CouleurBois | null) => void
  dispos: AvailabilityType[]
  basculerDispo: (d: AvailabilityType) => void
  effacer: () => void
}) {
  const compte = (f: (p: Product) => boolean) => produits.filter(f).length
  // Prix et disponibilité : on compte dans la catégorie choisie.
  const dansCat = produits.filter((p) => categorie === 'Tout' || p.category === categorie)
  const compteCat = (f: (p: Product) => boolean) => dansCat.filter(f).length
  const categories = CATEGORIES.filter((c) => c === 'Tout' || produits.some((p) => p.category === c))
  return (
    <div className="flex flex-col gap-7">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-[22px] font-bold text-espresso">Filtrer</h2>
        <button type="button" onClick={effacer} className="text-[13px] font-semibold text-ochre hover:text-ochre-hover">
          Effacer
        </button>
      </div>

      <div role="group" className="flex flex-col gap-3 border-t border-espresso/12 pt-5">
        <p className={titreSection}>CATÉGORIE</p>
        {categories.map((c) => {
          const actif = categorie === c
          return (
            <label key={c} className="flex cursor-pointer items-center gap-2.5 text-[14px] text-espresso">
              <input type="radio" name="categorie" checked={actif} onChange={() => setCategorie(c)} className="peer sr-only" />
              <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full border-[1.5px] border-[#C9B9A3] bg-white peer-checked:border-ochre peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ochre">
                {actif && <span className="h-2 w-2 rounded-full bg-ochre" />}
              </span>
              <span className={actif ? 'font-semibold' : ''}>{c === 'Tout' ? 'Tous les meubles' : c}</span>
              <span className="text-[13px] text-muted">({c === 'Tout' ? produits.length : compte((p) => p.category === c)})</span>
            </label>
          )
        })}
      </div>

      <div role="group" className="flex flex-col gap-3 border-t border-espresso/12 pt-5">
        <p className={titreSection}>PRIX (FCFA)</p>
        {PRIX.map((t) => {
          const actif = prix.includes(t.id)
          return (
            <label key={t.id} className="flex cursor-pointer items-center gap-2.5 text-[14px] text-espresso">
              <input type="checkbox" checked={actif} onChange={() => basculerPrix(t.id)} className="peer sr-only" />
              <span className="flex h-[18px] w-[18px] items-center justify-center rounded-[5px] border-[1.5px] border-[#C9B9A3] bg-white text-white peer-checked:border-ochre peer-checked:bg-ochre peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ochre">
                {actif && <Check className="h-3 w-3" strokeWidth={3} />}
              </span>
              {t.libelle}
              <span className="text-[13px] text-muted">
                ({compteCat((p) => !p.priceOnQuote && p.priceFcfa >= t.min && p.priceFcfa <= t.max)})
              </span>
            </label>
          )
        })}
      </div>

      <div role="group" className="border-t border-espresso/12 pt-5">
        <p className={titreSection}>COULEUR DU BOIS</p>
        <div className="mt-3 grid grid-cols-3 gap-x-2 gap-y-3">
          {COULEURS.map((c) => {
            const actif = couleur === c.id
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setCouleur(actif ? null : c.id)}
                aria-pressed={actif}
                className="flex flex-col items-center gap-1.5"
              >
                <span
                  className={`h-[30px] w-[30px] rounded-full border ${actif ? 'ring-2 ring-ochre ring-offset-2' : ''} ${
                    c.id === 'blanc' ? 'border-[#D9CDBD]' : 'border-transparent'
                  }`}
                  style={{ background: c.teinte }}
                />
                <span className={`text-[11px] ${actif ? 'font-semibold text-espresso' : 'text-muted'}`}>{c.libelle}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div role="group" className="flex flex-col gap-3 border-t border-espresso/12 pt-5">
        <p className={titreSection}>DISPONIBILITÉ</p>
        {(
          [
            ['disponible', 'Déjà fabriqué'],
            ['sur-commande', 'Sur commande'],
          ] as const
        ).map(([id, libelle]) => {
          const actif = dispos.includes(id)
          return (
            <label key={id} className="flex cursor-pointer items-center gap-2.5 text-[14px] text-espresso">
              <input type="checkbox" checked={actif} onChange={() => basculerDispo(id)} className="peer sr-only" />
              <span className="flex h-[18px] w-[18px] items-center justify-center rounded-[5px] border-[1.5px] border-[#C9B9A3] bg-white text-white peer-checked:border-ochre peer-checked:bg-ochre peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ochre">
                {actif && <Check className="h-3 w-3" strokeWidth={3} />}
              </span>
              {libelle}
              <span className="text-[13px] text-muted">({compteCat((p) => p.availability === id)})</span>
            </label>
          )
        })}
      </div>
    </div>
  )
}

export function RealisationsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { productId } = useParams()
  const navigate = useNavigate()
  const produits = useCatalog()
  const { favoris, basculer } = useFavoris()

  const lireCategorie = (): CategoryId => {
    const c = searchParams.get('categorie')
    return CATEGORIES.includes(c as CategoryId) ? (c as CategoryId) : 'Tout'
  }
  const lireDispos = (): AvailabilityType[] => {
    const t = searchParams.get('type')
    return t === 'disponible' || t === 'sur-commande' ? [t] : []
  }

  const [recherche, setRecherche] = useState(searchParams.get('q') ?? '')
  const [categorie, setCategorie] = useState<CategoryId>(lireCategorie)
  const [prix, setPrix] = useState<PrixId[]>([])
  const [couleur, setCouleur] = useState<CouleurBois | null>(null)
  const [dispos, setDispos] = useState<AvailabilityType[]>(lireDispos)
  const [tri, setTri] = useState<TriId>('recents')
  const [menuTri, setMenuTri] = useState(false)
  const [montres, setMontres] = useState(PAR_PAGE)
  const [filtresMobile, setFiltresMobile] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  // Arrivée depuis l'accueil (tuile, bandeau) ou la loupe : on suit l'adresse.
  useEffect(() => {
    setRecherche(searchParams.get('q') ?? '')
    setCategorie(lireCategorie())
    setDispos(lireDispos())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  useEffect(() => setMontres(PAR_PAGE), [categorie, prix, couleur, dispos, recherche, tri])

  useEffect(() => {
    if (!menuTri) return
    const fermer = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuTri(false)
    }
    document.addEventListener('mousedown', fermer)
    return () => document.removeEventListener('mousedown', fermer)
  }, [menuTri])

  const produitOuvert = productId ? (produits.find((p) => p.id === productId) ?? null) : null
  const ouvrir = (p: Product) => {
    const qs = searchParams.toString()
    navigate(`/realisations/${p.id}${qs ? `?${qs}` : ''}`)
  }
  const fermer = () => {
    const qs = searchParams.toString()
    navigate(`/realisations${qs ? `?${qs}` : ''}`)
  }

  function changerRecherche(v: string) {
    setRecherche(v)
    const next = new URLSearchParams(searchParams)
    if (v.trim()) next.set('q', v)
    else next.delete('q')
    next.delete('recherche')
    setSearchParams(next, { replace: true })
  }
  function changerCategorie(c: CategoryId) {
    setCategorie(c)
    const next = new URLSearchParams(searchParams)
    if (c === 'Tout') next.delete('categorie')
    else next.set('categorie', c)
    setSearchParams(next, { replace: true })
  }
  function effacer() {
    setRecherche('')
    setCategorie('Tout')
    setPrix([])
    setCouleur(null)
    setDispos([])
    setSearchParams({}, { replace: true })
  }
  const basculerDans = <T,>(liste: T[], v: T) => (liste.includes(v) ? liste.filter((x) => x !== v) : [...liste, v])

  const resultats = useMemo(() => {
    const q = recherche.trim().toLowerCase()
    const liste = produits.filter((p) => {
      if (categorie !== 'Tout' && p.category !== categorie) return false
      if (dispos.length && !dispos.includes(p.availability)) return false
      if (couleur && p.couleurBois !== couleur) return false
      if (prix.length) {
        if (p.priceOnQuote) return false
        if (!PRIX.some((t) => prix.includes(t.id) && p.priceFcfa >= t.min && p.priceFcfa <= t.max)) return false
      }
      if (q) {
        const texte = `${p.title} ${p.category} ${p.artisanName} ${p.city} ${p.material}`.toLowerCase()
        if (!texte.includes(q)) return false
      }
      return true
    })
    if (tri === 'prix-croissant') return [...liste].sort((a, b) => a.priceFcfa - b.priceFcfa)
    if (tri === 'prix-decroissant') return [...liste].sort((a, b) => b.priceFcfa - a.priceFcfa)
    return liste
  }, [produits, categorie, dispos, couleur, prix, recherche, tri])

  const titre = categorie !== 'Tout' ? TITRES[categorie] : undefined

  // Aucun résultat : un message qui dit quoi faire, comme dans la maquette.
  const vide = (() => {
    const mot = titre ? titre[2] : 'meuble'
    const une = titre?.[3] === 'f' ? 'Aucune' : 'Aucun'
    const trancheActive = prix.length === 1 ? PRIX.find((t) => t.id === prix[0])!.libelle.toLowerCase() : null
    const dansCategorie = produits.filter((p) => categorie === 'Tout' || p.category === categorie).filter((p) => !p.priceOnQuote)
    const moinsCher = dansCategorie.length ? Math.min(...dansCategorie.map((p) => p.priceFcfa)) : null
    if (prix.length && moinsCher !== null) {
      return {
        titre: `${une} ${mot} ${trancheActive ? `${trancheActive.replace('plus de', 'à plus de').replace('moins de', 'à moins de').replace(/^(\d)/, 'entre $1')} FCFA` : 'dans ce budget'} pour le moment`,
        texte: `Bonne nouvelle : un menuisier peut ${titre?.[3] === 'f' ? 'la' : 'le'} fabriquer pour vous, à vos dimensions et selon votre budget. Les ${titre ? titre[0].replace('Les ', '') : 'meubles'} de la boutique commencent à ${moinsCher.toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' ')} FCFA.`,
        libelleAction: 'Retirer le filtre de prix',
        action: () => setPrix([]),
      }
    }
    return {
      titre: `${une} ${mot} ne correspond à votre recherche`,
      texte: 'Bonne nouvelle : un menuisier peut le fabriquer pour vous, à vos dimensions et selon votre budget.',
      libelleAction: 'Effacer les filtres',
      action: effacer,
    }
  })()
  const nbFiltres = (categorie !== 'Tout' ? 1 : 0) + prix.length + (couleur ? 1 : 0) + dispos.length
  const filtres = (
    <Filtres
      produits={produits}
      categorie={categorie}
      setCategorie={changerCategorie}
      prix={prix}
      basculerPrix={(p) => setPrix((l) => basculerDans(l, p))}
      couleur={couleur}
      setCouleur={setCouleur}
      dispos={dispos}
      basculerDispo={(d) => setDispos((l) => basculerDans(l, d))}
      effacer={effacer}
    />
  )

  return (
    <>
      <section className="bg-sand">
        <div className="mx-auto max-w-[1280px] px-5 py-8 sm:px-8 md:py-9 lg:px-20">
          <nav aria-label="Fil d’Ariane" className="flex items-center gap-1.5 text-[13px] text-muted">
            <Link to="/" className="hover:text-ochre">
              Accueil
            </Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden />
            {titre ? (
              <>
                <button type="button" onClick={() => changerCategorie('Tout')} className="hover:text-ochre">
                  Boutique
                </button>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden />
                <span className="text-espresso">{categorie}</span>
              </>
            ) : (
              <span className="text-espresso">Boutique</span>
            )}
          </nav>
          <h1 className="mt-3 font-display text-[36px] font-bold leading-tight text-espresso sm:text-[44px]">
            {titre ? titre[0] : 'La boutique'}
          </h1>
          <p className="mt-2.5 text-[15px] text-muted sm:text-[16px]">
            {titre ? titre[1] : 'Tous les meubles de nos menuisiers : prêts à livrer ou fabriqués sur commande.'}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-5 pb-20 pt-8 sm:px-8 md:pt-10 lg:px-20">
        <div className="flex gap-8">
          <aside className="hidden w-[220px] shrink-0 lg:block">{filtres}</aside>

          <div className="min-w-0 flex-1">
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted" />
                <input
                  type="search"
                  autoFocus={searchParams.get('recherche') === '1'}
                  value={recherche}
                  onChange={(e) => changerRecherche(e.target.value)}
                  placeholder="Rechercher un meuble"
                  aria-label="Rechercher un meuble"
                  className="h-11 w-full rounded-[12px] border border-[#E6DCCB] bg-white pl-11 pr-4 text-[14px] text-espresso placeholder:text-muted focus:border-ochre focus:outline-none"
                />
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setFiltresMobile(true)}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-[12px] border border-[#E6DCCB] bg-white px-4 text-[14px] font-semibold text-espresso lg:hidden"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  Filtrer{nbFiltres ? ` (${nbFiltres})` : ''}
                </button>
                <div ref={menuRef} className="relative flex-1 sm:flex-none">
                  <button
                    type="button"
                    onClick={() => setMenuTri((v) => !v)}
                    aria-haspopup="listbox"
                    aria-expanded={menuTri}
                    className="inline-flex h-11 w-full items-center justify-between gap-2 rounded-[12px] border border-[#E6DCCB] bg-white px-4 text-[14px] text-espresso sm:w-auto"
                  >
                    <span className="truncate">
                      Trier : <span className="lowercase">{TRIS.find((t) => t.id === tri)!.libelle}</span>
                    </span>
                    <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${menuTri ? 'rotate-180' : ''}`} />
                  </button>
                  {menuTri && (
                    <ul
                      role="listbox"
                      className="absolute right-0 z-20 mt-2 w-[234px] overflow-hidden rounded-[14px] border border-[#E6DCCB] bg-white py-1.5 shadow-[0_14px_30px_rgba(74,46,18,0.14)]"
                    >
                      {TRIS.map((t) => (
                        <li key={t.id}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={tri === t.id}
                            onClick={() => {
                              setTri(t.id)
                              setMenuTri(false)
                            }}
                            className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-[14px] hover:bg-[#FBF7F1] ${
                              tri === t.id ? 'font-semibold text-ochre' : 'text-espresso'
                            }`}
                          >
                            {t.libelle}
                            {tri === t.id && <Check className="h-4 w-4" />}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>

            {nbFiltres > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {[
                  ...(categorie !== 'Tout' ? [{ cle: 'cat', libelle: categorie as string, retirer: () => changerCategorie('Tout') }] : []),
                  ...prix.map((id) => ({
                    cle: id,
                    libelle: `${PRIX.find((t) => t.id === id)!.libelle} FCFA`,
                    retirer: () => setPrix((l) => l.filter((x) => x !== id)),
                  })),
                  ...(couleur ? [{ cle: 'couleur', libelle: COULEURS.find((c) => c.id === couleur)!.libelle, retirer: () => setCouleur(null) }] : []),
                  ...dispos.map((d) => ({
                    cle: d,
                    libelle: d === 'disponible' ? 'Déjà fabriqué' : 'Sur commande',
                    retirer: () => setDispos((l) => l.filter((x) => x !== d)),
                  })),
                ].map((f) => (
                  <span key={f.cle} className="inline-flex items-center gap-1.5 rounded-full bg-[#EFE3D2] py-1.5 pl-3 pr-2 text-[13px] font-medium text-espresso">
                    {f.libelle}
                    <button type="button" onClick={f.retirer} aria-label={`Retirer le filtre ${f.libelle}`} className="rounded-full p-0.5 hover:bg-white">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
                <button type="button" onClick={effacer} className="text-[13px] font-semibold text-ochre hover:text-ochre-hover">
                  Tout effacer
                </button>
              </div>
            )}

            <p className="mt-5 text-[13px] font-semibold text-muted" aria-live="polite">
              {resultats.length} {resultats.length > 1 ? 'meubles' : 'meuble'}
            </p>

            {resultats.length > 0 ? (
              <>
                <div className="mt-4 grid grid-cols-1 gap-5 min-[480px]:grid-cols-2 xl:grid-cols-3">
                  {resultats.slice(0, montres).map((p) => (
                    <CarteMeuble
                      key={p.id}
                      produit={p}
                      favori={favoris.includes(p.id)}
                      basculerFavori={() => basculer(p.id)}
                      ouvrir={() => ouvrir(p)}
                      className="transition-shadow hover:shadow-[0_18px_36px_rgba(74,46,18,0.12)]"
                    />
                  ))}
                </div>
                {montres < resultats.length && (
                  <div className="mt-10 flex justify-center">
                    <button
                      type="button"
                      onClick={() => setMontres((n) => n + PAR_PAGE)}
                      className="inline-flex h-12 items-center rounded-[12px] border-[1.5px] border-espresso bg-white px-7 text-[15px] font-semibold text-espresso hover:bg-espresso hover:text-white"
                    >
                      Voir plus de meubles
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="mt-6 flex flex-col items-center rounded-[20px] border border-[#E8DCCB] bg-white px-6 py-12 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F6E7D1] text-ochre">
                  <Hammer className="h-6 w-6" />
                </span>
                <h2 className="mt-5 max-w-[460px] font-display text-[22px] font-bold leading-snug text-espresso sm:text-[24px]">
                  {vide.titre}
                </h2>
                <p className="mt-2.5 max-w-[460px] text-[14.5px] leading-[1.55] text-muted">{vide.texte}</p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <Link
                    to="/demande-sur-mesure"
                    className="inline-flex h-11 items-center rounded-[12px] bg-ochre px-6 text-[14px] font-semibold text-white hover:bg-ochre-hover"
                  >
                    Faire une demande sur mesure
                  </Link>
                  <button
                    type="button"
                    onClick={vide.action}
                    className="inline-flex h-11 items-center rounded-[12px] border-[1.5px] border-espresso bg-white px-6 text-[14px] font-semibold text-espresso hover:bg-sand"
                  >
                    {vide.libelleAction}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {filtresMobile && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Filtres">
          <button type="button" aria-label="Fermer les filtres" className="absolute inset-0 bg-[#2C1A09]/45" onClick={() => setFiltresMobile(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[min(340px,88vw)] flex-col bg-[#FBF8F3] shadow-2xl">
            <div className="flex items-center justify-end px-5 pt-4">
              <button
                type="button"
                onClick={() => setFiltresMobile(false)}
                aria-label="Fermer"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-espresso"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 pb-6">{filtres}</div>
            <div className="border-t border-[#E6DCCB] bg-white p-4">
              <button
                type="button"
                onClick={() => setFiltresMobile(false)}
                className="inline-flex h-12 w-full items-center justify-center rounded-[12px] bg-ochre text-[15px] font-semibold text-white"
              >
                Voir {resultats.length} {resultats.length > 1 ? 'meubles' : 'meuble'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ProductDetailModal product={produitOuvert} onClose={fermer} />
    </>
  )
}
