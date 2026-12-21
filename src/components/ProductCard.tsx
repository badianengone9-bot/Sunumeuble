import { formatProductPrice } from '../data/catalog'
import type { Product } from '../types'

interface ProductCardProps {
  product: Product
  onSelect: (product: Product) => void
  animated?: boolean
}

export function ProductCard({
  product,
  onSelect,
  animated = false,
}: ProductCardProps) {
  const isAvailable = product.availability === 'disponible'

  return (
    <article
      onClick={() => onSelect(product)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onSelect(product)
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`Voir ${product.title} · ${formatProductPrice(product)} · par ${product.artisanName}`}
      className={`flex h-full cursor-pointer flex-col rounded-[18px] border border-[#E6DCCB] bg-white p-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A5601A] ${
        animated ? 'card-discover-hover hover:border-[#D4C2A8]' : ''
      }`}
    >
      <div className="aspect-[236/183] w-full overflow-hidden rounded-[14px] bg-[#F3E9DC]">
        <img
          src={product.image}
          alt={`${product.title} réalisé par ${product.artisanName}`}
          className="h-full w-full scale-[1.02] object-cover"
          loading="lazy"
        />
      </div>

      <div className="flex flex-1 flex-col px-1.5 pb-1.5 pt-4">
        <h3 className="font-sans text-[17.5px] font-bold leading-snug text-[#4B2F13]">
          {product.title}
        </h3>

        <div className="mt-2.5">
          {isAvailable ? (
            <span className="inline-flex min-w-[132px] items-center gap-2 rounded-full bg-[#F6E7D1] px-3 py-1 text-[13px] font-semibold text-[#3F7D43]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#4C8C4A]" />
              Disponible
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-[#F6E7D1] px-3 py-1 text-[13px] font-semibold text-[#9E5C16]">
              Sur commande · {product.leadTimeDays ?? 15} jours
            </span>
          )}
        </div>

        <p className="mt-auto pt-6 text-[21px] font-extrabold tracking-tight text-[#4B2F13] tabular-nums">
          {formatProductPrice(product)}
        </p>

        <p className="mt-1 text-[13.5px] text-[#7A6650]">
          {product.artisanName} · {product.city}
        </p>
      </div>
    </article>
  )
}
