import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePanier } from '../../context/CartContext'
import { ChevronLeft, ChevronRight, Heart, Pause, Play, ShoppingBag } from 'lucide-react'
import { useCatalog } from '../../context/PublicationsContext'
import { formatProductPrice } from '../../data/catalog'
import { COUPS_DE_COEUR, COUP_DE_COEUR_DEPART } from '../../data/accueil'
import type { Product } from '../../types'
import { useFavoris, useLargeur } from './outils'

/** Position des cartes selon leur distance au centre (maquette « Carrousel en arc »). */
const ARC = {
  x: [0, 274, 514, 738],
  y: [0, 28, 93, 192],
  rotation: [0, 6, 12, 18],
  echelle: [1.08, 0.9, 0.8, 0.7],
  opacite: [1, 0.85, 0.55, 0],
}
const CARTE_L = 276
/** Valeur de l'arc pour une distance au centre qui peut être décimale (pendant le glisser). */
function arc(tableau: number[], distance: number) {
  const a = Math.min(Math.abs(distance), 3)
  const i = Math.floor(a)
  const f = a - i
  return tableau[i] + (tableau[Math.min(i + 1, 3)] - tableau[i]) * f
}
const DEFILEMENT = 4000

function Carte({
  produit,
  auCentre,
  favori,
  basculerFavori,
  ouvrir,
}: {
  produit: Product
  auCentre: boolean
  favori: boolean
  basculerFavori: () => void
  ouvrir: () => void
}) {
  const navigate = useNavigate()
  const { ajouter } = usePanier()
  const dispo = produit.availability === 'disponible'
  return (
    <article
      className="group relative w-[276px] overflow-hidden rounded-[18px] border border-[#EFE3D2] bg-white shadow-[0_26px_46px_rgba(74,46,18,0.18)]"
    >
      <div className="relative h-[220px] overflow-hidden bg-[#EFE3D2]">
        <img
          src={produit.image}
          alt={`${produit.title} réalisé par ${produit.artisanName}`}
          draggable={false}
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.06]"
        />
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[12px] font-semibold text-espresso">
          <span className={`h-[7px] w-[7px] rounded-full ${dispo ? 'bg-available-dot' : 'bg-amber-brand'}`} />
          {dispo ? 'Disponible' : 'Sur commande'}
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            basculerFavori()
          }}
          aria-pressed={favori}
          aria-label={favori ? `Retirer ${produit.title} des favoris` : `Ajouter ${produit.title} aux favoris`}
          tabIndex={auCentre ? 0 : -1}
          className="absolute right-3 top-3 z-10 flex h-[38px] w-[38px] items-center justify-center rounded-full bg-white/95 text-espresso transition-colors hover:text-ochre"
        >
          <Heart className={`h-[18px] w-[18px] ${favori ? 'fill-ochre text-ochre' : ''}`} />
        </button>
        {auCentre && (
          <span className="absolute bottom-3 left-3 rounded-full bg-white/95 px-3 py-1.5 text-[12px] font-semibold text-espresso opacity-0 transition-opacity group-hover:opacity-100">
            Cliquez pour voir la fiche
          </span>
        )}
      </div>
      <div className="flex flex-col gap-1 px-4 pb-4 pt-3.5">
        <button
          type="button"
          onClick={ouvrir}
          tabIndex={auCentre ? 0 : -1}
          className="text-left text-[17px] font-semibold text-espresso after:absolute after:inset-0 after:content-['']"
        >
          {produit.title}
        </button>
        <p className="text-[13px] text-muted">{dispo ? 'Prêt à être livré' : 'Acompte de 50 % à la commande'}</p>
        <div className="flex items-center justify-between pt-2">
          <p className="text-[18px] font-bold text-espresso tabular-nums">{formatProductPrice(produit)}</p>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              if (produit.priceOnQuote) navigate(`/demande-sur-mesure?artisan=${produit.artisanId}`)
              else ajouter(produit.id)
            }}
            tabIndex={auCentre ? 0 : -1}
            aria-label={`Ajouter ${produit.title} au panier`}
            className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full bg-ochre text-white transition-colors hover:bg-ochre-hover"
          >
            <ShoppingBag className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>
    </article>
  )
}

/** « Nos coups de cœur » : rotation automatique, glisser, flèches, points et pause. */
export function CarrouselCoupsDeCoeur({ ouvrirProduit }: { ouvrirProduit: (p: Product) => void }) {
  const catalogue = useCatalog()
  const produits = useMemo(
    () => COUPS_DE_COEUR.map((id) => catalogue.find((p) => p.id === id)).filter((p): p is Product => !!p),
    [catalogue],
  )
  const n = produits.length
  const [centre, setCentre] = useState(Math.min(COUP_DE_COEUR_DEPART, Math.max(0, n - 1)))
  const [enPause, setEnPause] = useState(false)
  const { favoris, basculer } = useFavoris()
  const [zone, largeur] = useLargeur<HTMLDivElement>()
  const glisse = useRef<{ x: number; bouge: boolean } | null>(null)
  // Décalage du doigt ou de la souris pendant le glisser : les cartes le suivent.
  const [decalage, setDecalage] = useState(0)
  const [glisseEnCours, setGlisseEnCours] = useState(false)

  useEffect(() => {
    if (enPause || glisseEnCours || n < 2) return
    const t = window.setTimeout(() => setCentre((c) => (c + 1) % n), DEFILEMENT)
    return () => window.clearTimeout(t)
  }, [centre, enPause, glisseEnCours, n])

  if (n === 0) return null

  const aller = (i: number) => setCentre(((i % n) + n) % n)
  // Sur petit écran, l'arc se resserre et les cartes rapetissent.
  const f = largeur ? Math.min(1, largeur / 1280) : 1
  const petit = largeur > 0 && largeur < 640
  const ecart = petit ? Math.max(f * 1.35, 0.52) : Math.max(f, 0.62)
  const taille = petit ? 0.82 : Math.max(Math.min(1, f * 1.15), 0.86)

  return (
    <section className="overflow-hidden bg-[#FBF7F1] py-16 md:py-24" aria-roledescription="carrousel" aria-label="Nos coups de cœur">
      <div className="mx-auto max-w-[760px] px-5 text-center">
        <p className="text-[13px] font-semibold tracking-[0.12em] text-ochre">NOS COUPS DE CŒUR</p>
        <h2 className="mt-3 font-display text-[32px] font-bold leading-[1.2] text-espresso md:text-[40px] md:leading-[48px]">
          Le meuble qui vous attend.
        </h2>
        <p className="mt-3 text-[15px] text-muted md:text-[16px]">
          Faites glisser ou utilisez les flèches pour découvrir nos meubles.
        </p>
      </div>

      <div
        ref={zone}
        className="relative mx-auto mt-10 h-[390px] max-w-[1280px] sm:h-[460px] touch-pan-y select-none md:mt-14 md:h-[500px]"
        onPointerDown={(e) => {
          glisse.current = { x: e.clientX, bouge: false }
        }}
        onPointerMove={(e) => {
          const g = glisse.current
          if (!g) return
          const dx = e.clientX - g.x
          if (!g.bouge && Math.abs(dx) > 6) {
            g.bouge = true
            setGlisseEnCours(true)
            e.currentTarget.setPointerCapture(e.pointerId)
          }
          if (g.bouge) setDecalage(dx)
        }}
        onPointerUp={() => {
          const g = glisse.current
          if (g?.bouge) {
            // On s'arrête sur la carte la plus proche (un petit geste suffit).
            const pas = ARC.x[1] * ecart
            const brut = -decalage / pas
            const sauts = Math.abs(brut) < 0.15 ? 0 : Math.sign(brut) * Math.max(1, Math.round(Math.abs(brut)))
            if (sauts) aller(centre + sauts)
          }
          setDecalage(0)
          setGlisseEnCours(false)
          // Laisse passer le clic qui suit le relâchement, puis oublie le geste.
          window.setTimeout(() => (glisse.current = null), 0)
        }}
        onPointerCancel={() => {
          glisse.current = null
          setDecalage(0)
          setGlisseEnCours(false)
        }}
      >
        {produits.map((p, i) => {
          let d = i - centre
          if (d > n / 2) d -= n
          if (d < -n / 2) d += n
          // Position continue : la carte suit le doigt pendant le glisser.
          const pos = d + decalage / (ARC.x[1] * ecart)
          const a = Math.min(Math.abs(pos), 3)
          const s = Math.sign(pos)
          const visible = Math.abs(d) <= 2
          return (
            <div
              key={p.id}
              className="absolute left-1/2 top-0 will-change-transform"
              style={{
                width: CARTE_L,
                marginLeft: -CARTE_L / 2,
                transform: `translate3d(${s * arc(ARC.x, a) * ecart}px, ${arc(ARC.y, a) * ecart}px, 0) rotate(${s * arc(ARC.rotation, a)}deg) scale(${arc(ARC.echelle, a) * taille})`,
                transformOrigin: 'center top',
                opacity: arc(ARC.opacite, a),
                zIndex: 10 - Math.round(a),
                pointerEvents: visible ? 'auto' : 'none',
                transition: glisseEnCours ? 'none' : 'transform 700ms cubic-bezier(0.22, 0.61, 0.36, 1), opacity 700ms ease',
                backfaceVisibility: 'hidden',
              }}
              aria-hidden={d !== 0}
              onClickCapture={(e) => {
                if (glisse.current?.bouge) {
                  e.stopPropagation()
                  e.preventDefault()
                  return
                }
                if (d !== 0) {
                  e.stopPropagation()
                  e.preventDefault()
                  aller(i)
                }
              }}
            >
              <div className="relative">
                <Carte
                  produit={p}
                  auCentre={d === 0}
                  favori={favoris.includes(p.id)}
                  basculerFavori={() => basculer(p.id)}
                  ouvrir={() => ouvrirProduit(p)}
                />
              </div>
            </div>
          )
        })}

        {/* Flèches posées sur les bords de la carte centrale. */}
        <button
          type="button"
          onClick={() => aller(centre - 1)}
          aria-label="Meuble précédent"
          className="absolute top-[150px] z-20 flex h-12 w-12 items-center justify-center rounded-full bg-white text-espresso shadow-[0_10px_24px_rgba(74,46,18,0.25)] transition-transform hover:scale-105 md:top-[158px] md:h-14 md:w-14"
          style={{ left: `calc(50% - ${(CARTE_L * ARC.echelle[0] * taille) / 2}px - 24px)` }}
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
        <button
          type="button"
          onClick={() => aller(centre + 1)}
          aria-label="Meuble suivant"
          className="absolute top-[150px] z-20 flex h-12 w-12 items-center justify-center rounded-full bg-espresso text-white shadow-[0_10px_24px_rgba(74,46,18,0.25)] transition-transform hover:scale-105 md:top-[158px] md:h-14 md:w-14"
          style={{ left: `calc(50% + ${(CARTE_L * ARC.echelle[0] * taille) / 2}px - 24px)` }}
        >
          <ChevronRight className="h-6 w-6" />
        </button>
      </div>

      <div className="mt-2 flex items-center justify-center gap-5">
        <div className="flex items-center gap-1.5">
          {produits.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => aller(i)}
              aria-label={`Aller au meuble ${i + 1} : ${p.title}`}
              aria-current={i === centre}
              className={`h-2 rounded-full transition-all duration-300 ${i === centre ? 'w-7 bg-ochre' : 'w-2 bg-[#D9C7AE] hover:bg-[#C9B394]'}`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => setEnPause((v) => !v)}
          aria-label={enPause ? 'Relancer le défilement' : 'Mettre le défilement en pause'}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D9C7AE] bg-white text-espresso"
        >
          {enPause ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
        </button>
      </div>
    </section>
  )
}
