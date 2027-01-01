import { useNavigate } from 'react-router-dom'
import { Heart, ShoppingBag } from 'lucide-react'
import { usePanier } from '../context/CartContext'
import { formatProductPrice } from '../data/catalog'
import type { Product } from '../types'

/** Carte d'un meuble (maquette « Carte meuble V2 ») : photo, disponibilité, favori, prix, panier. */
export function CarteMeuble({
  produit,
  auCentre = true,
  favori,
  basculerFavori,
  ouvrir,
  className = '',
}: {
  produit: Product
  /** Faux pour une carte du carrousel qui n'est pas au centre (pas accessible au clavier). */
  auCentre?: boolean
  className?: string
  favori: boolean
  basculerFavori: () => void
  ouvrir: () => void
}) {
  const navigate = useNavigate()
  const { ajouter } = usePanier()
  const dispo = produit.availability === 'disponible'
  return (
    <article
      className={`group relative overflow-hidden rounded-[18px] border border-[#EFE3D2] bg-white ${className}`}
    >
      <div className="relative aspect-[276/220] overflow-hidden bg-[#EFE3D2]">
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
