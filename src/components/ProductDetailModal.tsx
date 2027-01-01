import { Link } from 'react-router-dom'
import { MapPin, Ruler, ShieldCheck, Sparkles, X } from 'lucide-react'
import { formatFcfa, formatProductPrice } from '../data/catalog'
import { useArtisans } from '../context/PublicationsContext'
import { usePanier } from '../context/CartContext'
import type { Product } from '../types'

interface ProductDetailModalProps {
  product: Product | null
  onClose: () => void
}

export function ProductDetailModal({ product, onClose }: ProductDetailModalProps) {
  const artisans = useArtisans()
  const { ajouter } = usePanier()
  if (!product) return null

  const artisan = artisans.find((a) => a.id === product.artisanId)
  const isAvailable = product.availability === 'disponible'
  const deposit = Math.round(product.priceFcfa / 2)
  const ctaClass =
    'inline-flex h-12 w-full items-center justify-center rounded-[10px] bg-[#A5601A] text-[15px] font-semibold text-white transition-colors hover:bg-[#8E5013]'
  const cta = product.priceOnQuote ? (
    // No fixed price: no direct purchase, the client asks this carpenter for a quote.
    <Link to={`/demande-sur-mesure?artisan=${product.artisanId}`} onClick={onClose} className={ctaClass}>
      Demander un devis
    </Link>
  ) : (
    <div className="flex flex-col gap-2.5">
      <button
        type="button"
        onClick={() => {
          ajouter(product.id)
          onClose()
        }}
        className={ctaClass}
      >
        Ajouter au panier
      </button>
      <Link
        to={`/commander/${product.id}`}
        onClick={onClose}
        className="inline-flex h-12 w-full items-center justify-center rounded-[10px] border border-[#4B2F13] bg-white text-[15px] font-semibold text-[#4B2F13] transition-colors hover:bg-[#F3E9DC]"
      >
        {isAvailable
          ? `Acheter maintenant · ${formatFcfa(product.priceFcfa)}`
          : `Commander maintenant (acompte ${formatFcfa(deposit)})`}
      </Link>
    </div>
  )

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2C1A09]/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Détails de ${product.title}`}
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-[820px] overflow-y-auto rounded-[22px] border border-[#E6DCCB] bg-[#FBF8F3] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/90 text-[#4B2F13] shadow-sm transition-colors hover:bg-white"
          aria-label="Fermer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Image panel */}
          <div className="bg-[#F3E9DC] p-5 md:p-6">
            <div className="aspect-[236/183] w-full overflow-hidden rounded-[16px] bg-white shadow-xs md:aspect-[4/4]">
              <img
                src={product.image}
                alt={product.title}
                className="h-full w-full scale-[1.02] object-cover"
              />
            </div>

            {artisan && (
              <div className="mt-4 flex items-center gap-3 rounded-[14px] border border-[#E6DCCB] bg-white p-3.5">
                <img
                  src={artisan.avatar}
                  alt={artisan.name}
                  className="h-12 w-12 shrink-0 rounded-full object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[11.5px] font-semibold uppercase tracking-wide text-[#A5601A]">
                    Artisan vérifié
                  </p>
                  <p className="truncate text-[14.5px] font-bold text-[#4B2F13]">
                    {artisan.name}
                  </p>
                  <p className="flex items-center gap-1 truncate text-[12.5px] text-[#7A6650]">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    {artisan.shortLocation}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-[#F6E7D1] px-2.5 py-0.5 text-[12px] font-semibold text-[#4B2F13]">
                  {artisan.reviewCount > 0
                    ? `★ ${artisan.rating} · ${artisan.reviewCount} avis`
                    : 'Nouveau'}
                </span>
              </div>
            )}
          </div>

          {/* Info & CTA panel */}
          <div className="flex flex-col p-6 md:p-7">
            <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#A5601A]">
              {product.category}
            </span>
            <h2 className="mt-1 font-display text-[30px] font-bold leading-tight text-[#4B2F13]">
              {product.title}
            </h2>

            <div className="mt-3">
              {isAvailable ? (
                <span className="inline-flex items-center gap-2 rounded-full bg-[#F6E7D1] px-3 py-1 text-[13px] font-semibold text-[#3F7D43]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#4C8C4A]" />
                  Disponible immédiatement
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full bg-[#F6E7D1] px-3 py-1 text-[13px] font-semibold text-[#9E5C16]">
                  Sur commande · {product.leadTimeDays ?? 15} jours
                </span>
              )}
            </div>

            <p className="mt-4 text-[26px] font-extrabold text-[#4B2F13] tabular-nums">
              {formatProductPrice(product)}
            </p>
            {!isAvailable && !product.priceOnQuote && (
              <p className="mt-0.5 text-[13.5px] font-medium text-[#A5601A]">
                Acompte de 50 % aujourd’hui ({formatFcfa(deposit)}), le reste à la fabrication terminée.
              </p>
            )}

            <p className="mt-3 text-[14px] leading-relaxed text-[#5E4A36]">
              {product.description}
            </p>

            <div className="mt-4 space-y-2 rounded-[14px] border border-[#E6DCCB] bg-white p-3.5 text-[13.5px]">
              <div className="flex items-center gap-2.5 text-[#4B2F13]">
                <Ruler className="h-4 w-4 shrink-0 text-[#A5601A]" />
                <span>
                  <strong>Dimensions :</strong> {product.dimensions}
                </span>
              </div>
              <div className="flex items-center gap-2.5 text-[#4B2F13]">
                <Sparkles className="h-4 w-4 shrink-0 text-[#A5601A]" />
                <span>
                  <strong>Matériaux :</strong> {product.material}
                </span>
              </div>
            </div>

            <div className="mt-auto space-y-3 pt-6">
              {/* On mobile the button lives in the bar fixed at the bottom (below). */}
              <div className="hidden md:block">{cta}</div>

              <p className="flex items-center justify-center gap-1.5 text-[12px] text-[#7A6650]">
                <ShieldCheck className="h-4 w-4 text-[#A5601A]" />
                Fonds sécurisés avec Wave ou Orange Money jusqu’à la livraison
              </p>
            </div>
          </div>
        </div>

        {/* Mobile: the main button stays visible at the bottom while scrolling. */}
        <div className="sticky bottom-0 z-10 border-t border-[#E6DCCB] bg-[#FBF8F3]/95 px-4 py-3 backdrop-blur md:hidden">
          {cta}
        </div>
      </div>
    </div>
  )
}
