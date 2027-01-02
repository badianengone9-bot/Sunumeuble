import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ChevronRight, Play, ShieldCheck, Star, X } from 'lucide-react'
import { useArtisans, useCatalog, usePublications } from '../context/PublicationsContext'
import { CarteMeuble } from '../components/CarteMeuble'
import { useFavoris } from '../components/accueil/outils'
import { NotFoundPage } from './NotFoundPage'
import type { Product } from '../types'

const note = (n: number) => n.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

function Etoiles({ n }: { n: number }) {
  return (
    <span className="text-[16px] tracking-[0.12em] text-ochre" aria-label={`${n} sur 5`}>
      {'★'.repeat(n)}
      <span className="text-[#E3D3BE]">{'★'.repeat(5 - n)}</span>
    </span>
  )
}

/** Profil du menuisier (maquette V2 · C13). */
export function MenuisiersPage() {
  const { artisanId } = useParams()
  const navigate = useNavigate()
  const catalogue = useCatalog()
  const artisans = useArtisans()
  const { reviews } = usePublications()
  const { favoris, basculer } = useFavoris()
  const [video, setVideo] = useState<Product | null>(null)

  useEffect(() => {
    if (!video) return
    const touche = (e: KeyboardEvent) => e.key === 'Escape' && setVideo(null)
    document.addEventListener('keydown', touche)
    return () => document.removeEventListener('keydown', touche)
  }, [video])

  const artisan = artisans.find((a) => a.id === artisanId)
  if (!artisan) return <NotFoundPage />

  const realisations = catalogue.filter((p) => p.artisanId === artisan.id)
  const videos = realisations.filter((p) => p.video)
  const avis = reviews.filter((r) => r.artisanId === artisan.id)
  const lieu = `${artisan.shortLocation.split(',')[0]} · Dakar`
  // Sans grande photo de l'atelier : la première réalisation, avec le portrait du menuisier.
  const photo = artisan.portrait ?? realisations[0]?.image

  return (
    <div className="bg-[#FAF6F0]">
      <div className="mx-auto max-w-[1280px] px-5 pb-20 pt-8 sm:px-8 lg:px-20">
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/realisations'))}
          className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-ochre hover:text-ochre-hover"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour
        </button>
        <nav aria-label="Fil d’Ariane" className="mt-6 flex flex-wrap items-center gap-1.5 text-[14px] text-muted">
          <Link to="/" className="hover:text-ochre">Accueil</Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden />
          <Link to="/realisations" className="hover:text-ochre">Boutique</Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden />
          <span className="text-espresso">{artisan.name}</span>
        </nav>

        <section className="mt-8 grid items-center gap-8 lg:grid-cols-[560px_minmax(0,1fr)] lg:gap-14">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[16px] bg-[#EFE3D2]">
            {photo && <img src={photo} alt={artisan.portrait ? `${artisan.name} dans son atelier` : ''} className="h-full w-full object-cover" />}
            {!artisan.portrait && (
              <img
                src={artisan.avatar}
                alt={artisan.name}
                className="absolute bottom-4 left-4 h-20 w-20 rounded-full border-4 border-white object-cover shadow-md"
              />
            )}
          </div>

          <div>
            {artisan.verified && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF1E7] px-3 py-1 text-[13px] font-semibold text-[#3F7D43]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Atelier vérifié
              </span>
            )}
            <p className="mt-4 text-[13px] font-semibold uppercase tracking-[0.04em] text-ochre">{lieu}</p>
            <h1 className="mt-2 font-display text-[38px] font-bold leading-tight text-espresso sm:text-[44px]">{artisan.name}</h1>
            <p className="mt-3 text-[18px] font-semibold text-espresso">{artisan.specialty}</p>
            <p className="mt-3 text-[15px] text-muted">
              {artisan.experienceYears} ans d’expérience · {realisations.length} réalisation{realisations.length > 1 ? 's' : ''}
              {artisan.tiktok ? ` · TikTok ${artisan.tiktok}` : ''}
            </p>
            {avis.length > 0 && (
              <p className="mt-2 flex items-center gap-1.5 text-[15px] font-semibold text-ochre">
                <Star className="h-4 w-4 fill-ochre" />
                {note(artisan.rating)} · {avis.length} avis vérifié{avis.length > 1 ? 's' : ''}
              </p>
            )}
            {artisan.slogan && (
              <p className="mt-4 font-display text-[22px] italic text-ochre">« {artisan.slogan} »</p>
            )}
            <p className="mt-3 max-w-[520px] text-[16px] leading-[1.55] text-muted">{artisan.bio}</p>
            <Link
              to={`/demande-sur-mesure?artisan=${artisan.id}`}
              className="mt-6 inline-flex h-[52px] items-center rounded-[12px] bg-ochre px-8 text-[15px] font-semibold text-white hover:bg-ochre-hover"
            >
              Faire une demande sur mesure
            </Link>
          </div>
        </section>

        <section className="mt-16">
          <h2 className="font-display text-[30px] font-bold text-espresso sm:text-[32px]">Ses réalisations</h2>
          {realisations.length ? (
            <div className="-mx-5 mt-6 flex snap-x gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4 lg:gap-2">
              {realisations.map((p) => (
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
          ) : (
            <p className="mt-4 text-[15px] text-muted">Ce menuisier n’a pas encore publié de réalisation.</p>
          )}
        </section>

        {videos.length > 0 && (
          <section className="mt-16">
            <h2 className="font-display text-[30px] font-bold text-espresso sm:text-[32px]">Ses vidéos</h2>
            <p className="mt-2 text-[14px] text-muted">Des vidéos courtes filmées dans l’atelier.</p>
            <div className="mt-6 flex gap-4 overflow-x-auto pb-2">
              {videos.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setVideo(p)}
                  className="group relative aspect-[200/355] w-[200px] shrink-0 overflow-hidden rounded-[14px] bg-black text-left"
                  aria-label={`Voir la vidéo : ${p.title}`}
                >
                  <img src={p.video!.poster} alt="" className="h-full w-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-105" />
                  <span className="absolute left-3 top-3 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-semibold text-white">
                    {p.video!.duree}
                  </span>
                  <span className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-espresso">
                    <Play className="h-5 w-5 fill-espresso" />
                  </span>
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-3 pb-3 pt-10 font-display text-[19px] font-bold text-white">
                    {p.title.replace('Chambre à coucher', 'Chambre')}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        <section className="mt-16">
          <h2 className="font-display text-[30px] font-bold text-espresso sm:text-[32px]">Avis des clients</h2>
          {avis.length ? (
            <>
              <p className="mt-2 flex items-center gap-1.5 text-[15px] text-muted">
                <Star className="h-4 w-4 fill-ochre text-ochre" />
                {note(artisan.rating)} · {avis.length} avis de clients
              </p>
              <ul className="mt-6 grid gap-4 md:grid-cols-3">
                {avis.map((r) => (
                  <li key={r.id} className="rounded-[14px] border border-[#EADFCF] bg-white px-6 py-5">
                    <p className="flex flex-wrap items-center gap-2">
                      <span className="text-[15px] font-semibold text-espresso">{r.clientName}</span>
                      <span className="rounded-full bg-[#EAF1E7] px-2 py-0.5 text-[11px] font-semibold text-[#3F7D43]">Achat vérifié</span>
                    </p>
                    <p className="mt-1.5">
                      <Etoiles n={r.rating} />
                    </p>
                    <p className="mt-2 text-[14px] leading-[1.45] text-espresso">{r.comment}</p>
                    <p className="mt-2 text-[12px] text-muted">
                      {r.furniture} · {r.date}
                    </p>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-3 text-[15px] text-muted">Pas encore d’avis pour ce menuisier.</p>
          )}
        </section>
      </div>

      {video?.video && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Vidéo : ${video.title}`}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#1E1207]/90 p-4"
          onClick={() => setVideo(null)}
        >
          <button
            type="button"
            onClick={() => setVideo(null)}
            aria-label="Fermer la vidéo"
            autoFocus
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="flex max-h-full flex-col items-center gap-3" onClick={(e) => e.stopPropagation()}>
            <video
              src={video.video.src}
              poster={video.video.poster}
              controls
              autoPlay
              playsInline
              className="max-h-[80vh] w-auto max-w-full rounded-[14px] bg-black"
            />
            <Link to={`/realisations/${video.id}`} className="text-[14px] font-semibold text-white/90 underline underline-offset-2">
              Voir le meuble : {video.title}
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
