import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart } from 'lucide-react'
import { useCatalog } from '../context/PublicationsContext'
import { ProductCard } from '../components/ProductCard'
import { ProductDetailModal } from '../components/ProductDetailModal'
import { useFavoris } from '../components/accueil/outils'
import type { Product } from '../types'

/** Les meubles que le client a mis en favoris (gardés sur cet appareil). */
export function FavoritesPage() {
  const catalogue = useCatalog()
  const { favoris, basculer } = useFavoris()
  const [ouvert, setOuvert] = useState<Product | null>(null)
  const meubles = useMemo(() => catalogue.filter((p) => favoris.includes(p.id)), [catalogue, favoris])

  return (
    <section className="mx-auto max-w-[1160px] px-5 py-12 sm:px-8 md:py-16">
      <p className="text-[13px] font-semibold tracking-[0.12em] text-ochre">MES FAVORIS</p>
      <h1 className="mt-2 font-display text-[32px] font-bold text-espresso md:text-[40px]">Les meubles que vous aimez</h1>

      {meubles.length === 0 ? (
        <div className="mt-10 flex flex-col items-center rounded-[20px] border border-[#E8DCCB] bg-white px-6 py-14 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F6E7D1] text-ochre">
            <Heart className="h-6 w-6" />
          </span>
          <p className="mt-4 text-[17px] font-semibold text-espresso">Aucun favori pour l’instant</p>
          <p className="mt-1.5 max-w-[380px] text-[15px] text-muted">
            Touchez le cœur d’un meuble pour le retrouver ici.
          </p>
          <Link
            to="/realisations"
            className="mt-6 inline-flex h-12 items-center rounded-[12px] bg-ochre px-6 text-[15px] font-semibold text-white hover:bg-ochre-hover"
          >
            Découvrir la boutique
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {meubles.map((p) => (
            <div key={p.id} className="relative">
              <ProductCard product={p} onSelect={setOuvert} animated />
              <button
                type="button"
                onClick={() => basculer(p.id)}
                aria-label={`Retirer ${p.title} des favoris`}
                className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-ochre shadow-sm"
              >
                <Heart className="h-[18px] w-[18px] fill-ochre" />
              </button>
            </div>
          ))}
        </div>
      )}
      <ProductDetailModal product={ouvert} onClose={() => setOuvert(null)} />
    </section>
  )
}
