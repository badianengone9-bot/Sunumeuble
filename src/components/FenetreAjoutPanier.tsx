import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Check, X } from 'lucide-react'
import { useCatalog } from '../context/PublicationsContext'
import { formatFcfa } from '../data/catalog'

/** Maquette « Fenêtre · Ajouté au panier » : s'affiche après chaque ajout, se ferme seule. */
export function FenetreAjoutPanier({ productId, fermer }: { productId: string; fermer: () => void }) {
  const produit = useCatalog().find((p) => p.id === productId)
  const fermerRef = useRef(fermer)
  fermerRef.current = fermer

  useEffect(() => {
    const t = window.setTimeout(() => fermerRef.current(), 6000)
    const touche = (e: KeyboardEvent) => e.key === 'Escape' && fermerRef.current()
    document.addEventListener('keydown', touche)
    return () => {
      window.clearTimeout(t)
      document.removeEventListener('keydown', touche)
    }
  }, [productId])

  if (!produit) return null
  const dispo = produit.availability === 'disponible'

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-3 bottom-3 z-[55] rounded-[20px] bg-white p-5 shadow-[0_20px_50px_rgba(46,28,11,0.22)] sm:inset-x-auto sm:bottom-auto sm:right-6 sm:top-[96px] sm:w-[460px] sm:p-7"
    >
      <button
        type="button"
        onClick={fermer}
        aria-label="Fermer"
        className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-sand hover:text-espresso"
      >
        <X className="h-4 w-4" />
      </button>
      <p className="flex items-center gap-2.5 font-display text-[22px] font-bold text-espresso">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#3F7D43] text-white">
          <Check className="h-4 w-4" strokeWidth={3} />
        </span>
        Ajouté à votre panier
      </p>
      <div className="mt-4 flex items-center gap-3.5">
        <img src={produit.image} alt="" className="h-[68px] w-[84px] shrink-0 rounded-[10px] object-cover" />
        <div className="min-w-0">
          <p className="truncate text-[16px] font-semibold text-espresso">{produit.title}</p>
          <p className={`text-[13px] ${dispo ? 'text-available' : 'text-order-text'}`}>
            {dispo ? 'Disponible · prêt à livrer' : 'Sur commande · acompte de 50 %'}
          </p>
          <p className="text-[15px] font-bold text-espresso tabular-nums">{formatFcfa(produit.priceFcfa)}</p>
        </div>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={fermer}
          className="h-[46px] rounded-[12px] border-[1.5px] border-espresso bg-white text-[14px] font-semibold text-espresso hover:bg-sand"
        >
          Continuer mes achats
        </button>
        <Link
          to="/panier"
          onClick={fermer}
          className="flex h-[46px] items-center justify-center rounded-[12px] bg-ochre text-[14px] font-semibold text-white hover:bg-ochre-hover"
        >
          Voir mon panier
        </Link>
      </div>
    </div>
  )
}
