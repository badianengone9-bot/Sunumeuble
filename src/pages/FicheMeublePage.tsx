import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowRight,
  ChevronRight,
  Droplets,
  Expand,
  Hammer,
  Heart,
  Layers,
  Play,
  MoveDiagonal,
  Sparkles,
  Truck,
  X,
} from 'lucide-react'
import { CarteMeuble } from '../components/CarteMeuble'
import { ouvrirAssistant } from '../components/AssistantIA'
import { useFavoris } from '../components/accueil/outils'
import { usePanier } from '../context/CartContext'
import { useArtisans, useCatalog } from '../context/PublicationsContext'
import { formatProductPrice } from '../data/catalog'
import { FICHES, type Ligne } from '../data/fichesMeubles'
import { NotFoundPage } from './NotFoundPage'

/** Trois cadrages de la même photo, comme les vignettes de la maquette. */
const VUES = [
  { position: '50% 50%', zoom: 1 },
  { position: '78% 35%', zoom: 1.45 },
  { position: '22% 60%', zoom: 1.4 },
]

function Photo({ src, alt, vue, className = '' }: { src: string; alt: string; vue: number; className?: string }) {
  const v = VUES[vue]
  return (
    <img
      src={src}
      alt={alt}
      decoding="async"
      className={`h-full w-full object-cover transition-transform duration-500 ${className}`}
      style={{ objectPosition: v.position, transform: `scale(${v.zoom})`, transformOrigin: v.position }}
    />
  )
}

function Tableau({ lignes, grand = false }: { lignes: Ligne[]; grand?: boolean }) {
  return (
    <dl className={grand ? 'space-y-3' : 'mt-3 space-y-2.5'}>
      {lignes.map(([k, v]) => (
        <div key={k} className={`grid gap-4 leading-[1.35] ${grand ? 'grid-cols-[auto_minmax(0,1fr)] text-[15px]' : 'grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] text-[13.5px]'}`}>
          <dt className="text-muted">{k}</dt>
          <dd className="text-right font-medium text-espresso">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

function Bloc({ icone, titre, lignes }: { icone: React.ReactNode; titre: string; lignes: Ligne[] }) {
  return (
    <section className="rounded-[16px] border border-[#EADFCF] bg-white px-[22px] py-[18px]">
      <h3 className="flex items-center gap-2 font-sans text-[15px] font-semibold text-espresso">
        <span className="text-ochre">{icone}</span>
        {titre}
      </h3>
      <Tableau lignes={lignes} />
    </section>
  )
}

export function FicheMeublePage() {
  const { productId } = useParams()
  const navigate = useNavigate()
  const catalogue = useCatalog()
  const artisans = useArtisans()
  const { ajouter } = usePanier()
  const { favoris, basculer } = useFavoris()
  const [vue, setVue] = useState(0)
  const [agrandi, setAgrandi] = useState(false)
  const [video, setVideo] = useState(false)

  const produit = catalogue.find((p) => p.id === productId)

  useEffect(() => {
    setVue(0)
    window.scrollTo({ top: 0 })
  }, [productId])

  useEffect(() => {
    if (!agrandi) return
    const touche = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAgrandi(false)
      if (e.key === 'ArrowRight') setVue((v) => (v + 1) % VUES.length)
      if (e.key === 'ArrowLeft') setVue((v) => (v + VUES.length - 1) % VUES.length)
    }
    document.addEventListener('keydown', touche)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', touche)
      document.body.style.overflow = ''
    }
  }, [agrandi])

  if (!produit) return <NotFoundPage />

  const fiche = FICHES[produit.id]
  const artisan = artisans.find((a) => a.id === produit.artisanId)
  const dispo = produit.availability === 'disponible'
  const delai = produit.leadTimeDays ?? 15
  const favori = favoris.includes(produit.id)
  const encombrement = fiche ? `${fiche.l} × ${fiche.p} × ${fiche.h} cm` : produit.dimensions

  const resume: Ligne[] = [
    ['Catégorie', produit.category],
    ['Type', dispo ? 'Déjà fabriqué' : `Sur commande · ${delai} jours de fabrication`],
    ['Matière', fiche?.matiere ?? produit.material],
    ['Dimensions', fiche?.dimensions ?? produit.dimensions],
    ['Livraison', 'Incluse dans le prix'],
  ]
  const fabrication: Ligne[] = dispo
    ? [['Type', 'Déjà fabriqué'], ['Disponibilité', 'Prêt à livrer sous 2 à 3 jours']]
    : [
        ['Type', 'Sur commande'],
        ['Délai', `${delai} jours de fabrication`],
        ...(fiche?.modifiable ? ([['Modifiable', fiche.modifiable]] as Ligne[]) : []),
      ]
  const livraison: Ligne[] = [
    ['Livraison', 'Par le menuisier, incluse dans le prix'],
    ['Montage', fiche?.montage ?? 'Compris chez vous'],
  ]

  // Même catégorie d'abord, puis le reste de la boutique.
  const suggestions = [
    ...catalogue.filter((p) => p.id !== produit.id && p.category === produit.category),
    ...catalogue.filter((p) => p.id !== produit.id && p.category !== produit.category),
  ].slice(0, 4)

  const alt = `${produit.title} réalisé par ${produit.artisanName}`
  const btnPrincipal =
    'flex h-[52px] w-full items-center rounded-[12px] bg-ochre px-8 text-[15px] font-semibold text-white transition-colors hover:bg-ochre-hover'
  const btnSecondaire =
    'flex h-[52px] w-full items-center rounded-[12px] border-[1.5px] border-espresso bg-white px-8 text-[15px] font-semibold text-espresso transition-colors hover:bg-sand'
  const libelleCommande = dispo ? 'Acheter maintenant' : 'Commander · acompte 50 %'

  return (
    <div className="bg-[#FAF6F0] pb-24 lg:pb-0">
      <div className="mx-auto max-w-[1280px] px-5 pt-8 sm:px-8 lg:px-20 lg:pt-10">
        <nav aria-label="Fil d’Ariane" className="flex flex-wrap items-center gap-1.5 text-[13.5px] text-muted">
          <Link to="/" className="hover:text-ochre">Accueil</Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden />
          <Link to="/realisations" className="hover:text-ochre">Boutique</Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden />
          <Link to={`/realisations?categorie=${encodeURIComponent(produit.category)}`} className="hover:text-ochre">
            {produit.category}
          </Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden />
          <span className="text-espresso">{produit.title}</span>
        </nav>

        <div className="mt-5 grid gap-8 lg:grid-cols-[minmax(0,1fr)_404px] lg:gap-14">
          {/* Galerie */}
          <div>
            <div className="relative aspect-[660/500] overflow-hidden rounded-[16px] bg-[#EFE3D2]">
              <button type="button" onClick={() => setAgrandi(true)} className="block h-full w-full cursor-zoom-in" aria-label="Agrandir la photo">
                <Photo src={produit.image} alt={alt} vue={vue} />
              </button>
              <button
                type="button"
                onClick={() => basculer(produit.id)}
                aria-pressed={favori}
                aria-label={favori ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                className="absolute left-3.5 top-3.5 flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-espresso shadow-sm hover:text-ochre"
              >
                <Heart className={`h-[19px] w-[19px] ${favori ? 'fill-ochre text-ochre' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => setAgrandi(true)}
                className="absolute right-3.5 top-3.5 hidden items-center gap-2 rounded-full bg-white/95 px-3.5 py-2 text-[13px] font-medium text-espresso shadow-sm hover:text-ochre sm:inline-flex"
              >
                <Expand className="h-4 w-4" />
                Cliquez pour agrandir
              </button>
              {produit.video && (
                <button
                  type="button"
                  onClick={() => setVideo(true)}
                  className="absolute bottom-3.5 left-3.5 inline-flex items-center gap-2 rounded-full bg-white/95 py-1.5 pl-1.5 pr-4 text-[13.5px] font-semibold text-espresso shadow-sm hover:text-ochre"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ochre text-white">
                    <Play className="h-3.5 w-3.5 fill-white" />
                  </span>
                  Voir la vidéo · {produit.video.duree}
                </button>
              )}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-3">
              {VUES.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setVue(i)}
                  aria-label={`Vue ${i + 1}`}
                  aria-pressed={vue === i}
                  className={`aspect-[212/140] overflow-hidden rounded-[10px] border-2 bg-[#EFE3D2] ${
                    vue === i ? 'border-ochre' : 'border-transparent hover:border-[#DCC8AE]'
                  }`}
                >
                  <Photo src={produit.image} alt="" vue={i} />
                </button>
              ))}
            </div>
          </div>

          {/* Résumé et achat */}
          <div>
            <span className="inline-flex items-center gap-2.5 rounded-full bg-[#F1E4CF] px-4 py-1.5 text-[14px] font-semibold text-espresso">
              <span className={`h-2.5 w-2.5 rounded-full ${dispo ? 'bg-available-dot' : 'bg-amber-brand'}`} />
              <span className={dispo ? 'text-available' : 'text-order-text'}>{dispo ? 'Disponible' : 'Sur commande'}</span>
            </span>
            <h1 className="mt-5 font-display text-[38px] font-bold leading-[1.1] text-espresso sm:text-[44px]">{produit.title}</h1>
            <p className="mt-3 text-[26px] font-bold text-espresso tabular-nums sm:text-[28px]">{formatProductPrice(produit)}</p>

            <div className="mt-5 border-y border-[#E8DCCB] py-5">
              <Tableau lignes={resume} grand />
            </div>

            {artisan && (
              <div className="mt-5 rounded-[16px] border border-[#EADFCF] bg-white p-6">
                <div className="flex items-center gap-4">
                  <img src={artisan.avatar} alt="" className="h-20 w-20 shrink-0 rounded-full object-cover" />
                  <div className="min-w-0">
                    <p className="text-[18px] font-semibold text-espresso">{artisan.name}</p>
                    <p className="mt-1 text-[14px] text-muted">Atelier · {artisan.shortLocation}</p>
                  </div>
                </div>
                <Link
                  to={`/menuisiers/${artisan.id}`}
                  className="mt-4 inline-flex items-center gap-1 text-[14px] font-semibold text-ochre hover:text-ochre-hover"
                >
                  Voir le profil <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}

            <div className="mt-5 hidden flex-col gap-3 lg:flex">
              {produit.priceOnQuote ? (
                <Link to={`/demande-sur-mesure?artisan=${produit.artisanId}`} className={btnPrincipal}>
                  Demander un devis
                </Link>
              ) : (
                <>
                  <button type="button" onClick={() => ajouter(produit.id)} className={btnPrincipal}>
                    Ajouter au panier
                  </button>
                  <Link to={`/commander/panier?produit=${produit.id}`} className={btnSecondaire}>
                    {libelleCommande}
                  </Link>
                </>
              )}
            </div>

            <p className="mt-5 text-[13.5px] text-muted">
              Besoin d’autres dimensions ?{' '}
              <Link to={`/demande-sur-mesure?artisan=${produit.artisanId}`} className="font-semibold text-ochre hover:text-ochre-hover">
                Faire une demande sur mesure
              </Link>
            </p>

            <p className="mt-5 rounded-[12px] bg-[#F1E4CF] px-4 py-4 text-[14px] text-espresso">
              Votre argent est protégé jusqu’à la livraison.
            </p>

            <button
              type="button"
              onClick={() => ouvrirAssistant(`À propos du meuble « ${produit.title} » de ${produit.artisanName} : `)}
              className="mt-5 flex w-full items-center gap-3 rounded-[12px] border border-[#EADFCF] bg-white px-4 py-3 text-left hover:border-ochre"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ochre text-white">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              <span>
                <span className="block text-[14px] font-semibold text-espresso">Une question sur ce meuble ?</span>
                <span className="block text-[13px] text-muted">Demandez à l’assistant : dimensions, bois, délai…</span>
              </span>
            </button>
          </div>
        </div>

        {/* Caractéristiques */}
        <section className="mt-14">
          <h2 className="font-display text-[28px] font-bold text-espresso sm:text-[32px]">Caractéristiques du meuble</h2>
          <div className="mt-6 grid gap-6 lg:grid-cols-[440px_minmax(0,1fr)]">
            {fiche && (
              <figure className="self-start rounded-[16px] border border-[#EADFCF] bg-white px-6 py-5">
                <div className="flex items-baseline justify-between gap-3">
                  <figcaption className="text-[16px] font-semibold text-espresso">Dimensions</figcaption>
                  <span className="text-[13px] font-semibold text-ochre">Profondeur {fiche.p} cm</span>
                </div>
                <div className="mx-auto mt-5 grid w-fit grid-cols-[200px_auto] gap-x-4">
                  <div className="aspect-square overflow-hidden">
                    <img src={produit.image} alt="" className="h-full w-full object-cover" />
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="relative h-[200px] w-px bg-ochre before:absolute before:-left-[3px] before:top-0 before:h-[7px] before:w-[7px] before:rounded-full before:bg-ochre after:absolute after:-left-[3px] after:bottom-0 after:h-[7px] after:w-[7px] after:rounded-full after:bg-ochre" />
                    <span className="text-[13px] font-semibold leading-tight text-ochre">
                      Hauteur
                      <br />
                      {fiche.h} cm
                    </span>
                  </div>
                  <div className="col-span-2 -mx-12 mt-5 max-sm:mx-0">
                    <span className="relative block h-px bg-ochre before:absolute before:-top-[3px] before:left-0 before:h-[7px] before:w-[7px] before:rounded-full before:bg-ochre after:absolute after:-top-[3px] after:right-0 after:h-[7px] after:w-[7px] after:rounded-full after:bg-ochre" />
                    <p className="mt-3 text-center text-[13px] font-semibold text-ochre">Largeur {fiche.l} cm</p>
                  </div>
                </div>
                <p className="mt-4 text-[13.5px] text-muted">
                  {encombrement}&nbsp; (L × P × H)
                </p>
              </figure>
            )}

            <div className={`grid content-start gap-4 sm:grid-cols-2 ${fiche ? '' : 'lg:col-span-2'}`}>
              <Bloc
                icone={<MoveDiagonal className="h-[18px] w-[18px]" />}
                titre="Mesures"
                lignes={[['Dimensions (L × P × H)', encombrement], ...(fiche?.mesures ?? [])]}
              />
              <Bloc
                icone={<Layers className="h-[18px] w-[18px]" />}
                titre="Matériaux et finition"
                lignes={fiche?.materiaux ?? [['Matière', produit.material]]}
              />
              <Bloc icone={<Hammer className="h-[18px] w-[18px]" />} titre="Fabrication" lignes={fabrication} />
              <Bloc icone={<Truck className="h-[18px] w-[18px]" />} titre="Livraison et montage" lignes={livraison} />
              {fiche && (
                <p className="flex items-start gap-3 rounded-[16px] bg-[#F3E9DC] px-6 py-4 text-[14px] leading-[1.45] text-espresso sm:col-span-2">
                  <Droplets className="mt-0.5 h-[18px] w-[18px] shrink-0 text-ochre" />
                  <span>Entretien : {fiche.entretien}</span>
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Suggestions */}
        <section className="mt-14 pb-16 lg:pb-20">
          <h2 className="font-display text-[28px] font-bold text-espresso sm:text-[32px]">Ces meubles pourraient vous plaire</h2>
          <div className="-mx-5 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4 lg:gap-2">
            {suggestions.map((p) => (
              <CarteMeuble
                key={p.id}
                produit={p}
                favori={favoris.includes(p.id)}
                basculerFavori={() => basculer(p.id)}
                ouvrir={() => navigate(`/realisations/${p.id}`)}
                className="w-[260px] shrink-0 snap-start sm:w-auto"
              />
            ))}
          </div>
        </section>
      </div>

      {/* Téléphone et tablette : les boutons d'achat restent visibles. */}
      {!produit.priceOnQuote && (
        <div className="fixed inset-x-0 bottom-0 z-40 flex gap-2.5 border-t border-[#E8DCCB] bg-[#FAF6F0]/95 px-4 py-3 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => ajouter(produit.id)}
            className="h-12 flex-1 rounded-[12px] bg-ochre text-[15px] font-semibold text-white"
          >
            Ajouter au panier
          </button>
          <Link
            to={`/commander/panier?produit=${produit.id}`}
            className="flex h-12 flex-1 items-center justify-center rounded-[12px] border-[1.5px] border-espresso bg-white text-center text-[14px] font-semibold leading-tight text-espresso"
          >
            {dispo ? 'Acheter maintenant' : 'Commander'}
          </Link>
        </div>
      )}
      {produit.priceOnQuote && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E8DCCB] bg-[#FAF6F0]/95 px-4 py-3 backdrop-blur lg:hidden">
          <Link to={`/demande-sur-mesure?artisan=${produit.artisanId}`} className="flex h-12 items-center justify-center rounded-[12px] bg-ochre text-[15px] font-semibold text-white">
            Demander un devis
          </Link>
        </div>
      )}

      {video && produit.video && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Vidéo : ${produit.title}`}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#1E1207]/90 p-4"
          onClick={() => setVideo(false)}
          onKeyDown={(e) => e.key === 'Escape' && setVideo(false)}
        >
          <button
            type="button"
            onClick={() => setVideo(false)}
            aria-label="Fermer la vidéo"
            autoFocus
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="flex max-h-full flex-col items-center gap-3" onClick={(e) => e.stopPropagation()}>
            <video
              src={produit.video.src}
              poster={produit.video.poster}
              controls
              autoPlay
              playsInline
              className="max-h-[80vh] w-auto max-w-full rounded-[14px] bg-black"
            />
            <p className="text-[14px] text-white/85">
              {produit.title} · {produit.artisanName}
            </p>
          </div>
        </div>
      )}

      {agrandi && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Photo agrandie : ${produit.title}`}
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-4 bg-[#1E1207]/90 p-4"
          onClick={() => setAgrandi(false)}
        >
          <button
            type="button"
            onClick={() => setAgrandi(false)}
            aria-label="Fermer"
            autoFocus
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="aspect-[660/500] w-full max-w-[1000px] overflow-hidden rounded-[14px]" onClick={(e) => e.stopPropagation()}>
            <Photo src={produit.image} alt={alt} vue={vue} />
          </div>
          <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
            {VUES.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setVue(i)}
                aria-label={`Vue ${i + 1}`}
                className={`h-16 w-24 overflow-hidden rounded-[8px] border-2 ${vue === i ? 'border-ochre' : 'border-transparent opacity-70'}`}
              >
                <Photo src={produit.image} alt="" vue={i} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
