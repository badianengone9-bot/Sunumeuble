import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, MapPin, Phone, ShieldCheck, Star } from 'lucide-react'
import { ARTISANS, PRODUCTS } from '../data/catalog'
import { ProductCard } from '../components/ProductCard'
import { ProductDetailModal } from '../components/ProductDetailModal'
import type { Product } from '../types'

export function MenuisiersPage() {
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)

  return (
    <>
      <section className="bg-[#F3E9DC] pb-10 pt-10 md:pb-12 md:pt-12">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
          <nav
            aria-label="Fil d'Ariane"
            className="flex items-center gap-1.5 text-[13px] text-[#7A6650]"
          >
            <Link to="/" className="transition-colors hover:text-[#A5601A]">
              Accueil
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-medium text-[#4B2F13]">Menuisiers</span>
          </nav>

          <h1 className="mt-3 font-display text-[40px] font-bold leading-tight text-[#4B2F13] sm:text-[48px]">
            Nos menuisiers vérifiés
          </h1>
          <p className="mt-2.5 max-w-[600px] text-[15.5px] text-[#6B543E]">
            Des ateliers sélectionnés à Dakar, Pikine et Rufisque pour leur
            savoir-faire et la qualité de leurs finitions.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1160px] space-y-12 px-5 pb-20 pt-12 sm:px-8">
        {ARTISANS.map((artisan) => {
          const artisanProducts = PRODUCTS.filter(
            (p) => p.artisanId === artisan.id,
          )
          return (
            <div
              key={artisan.id}
              className="rounded-[22px] border border-[#E6DCCB] bg-white p-6 sm:p-8"
            >
              <div className="flex flex-col justify-between gap-4 border-b border-[#EFE6D8] pb-6 md:flex-row md:items-start">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <img
                    src={artisan.avatar}
                    alt={artisan.name}
                    className="h-20 w-20 shrink-0 rounded-full border-2 border-[#F3E9DC] object-cover"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="font-display text-[28px] font-bold text-[#4B2F13]">
                        {artisan.name}
                      </h2>
                      {artisan.verified && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#F6E7D1] px-3 py-1 text-[12px] font-semibold text-[#3F7D43]">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Atelier vérifié
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-[14px] font-semibold text-[#A5601A]">
                      {artisan.specialty}
                    </p>
                    <p className="mt-2 max-w-[640px] text-[14.5px] leading-relaxed text-[#6B543E]">
                      {artisan.bio}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-5 text-[13.5px] text-[#7A6650]">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-[#A5601A]" />
                        {artisan.workshop}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Phone className="h-4 w-4 text-[#A5601A]" />
                        {artisan.phone}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <div className="rounded-[14px] bg-[#FBF8F3] px-4 py-2.5 text-center border border-[#E6DCCB]">
                    <p className="flex items-center justify-center gap-1 text-[18px] font-bold text-[#4B2F13]">
                      <Star className="h-4 w-4 fill-[#C9822A] text-[#C9822A]" />
                      {artisan.rating}
                    </p>
                    <p className="text-[12px] text-[#7A6650]">
                      {artisan.experienceYears} ans d’exp.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <p className="mb-4 text-[13.5px] font-semibold text-[#4B2F13]">
                  {artisanProducts.length} réalisations publiées
                </p>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {artisanProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onSelect={setSelectedProduct}
                    />
                  ))}
                </div>
              </div>
            </div>
          )
        })}
      </section>

      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />
    </>
  )
}
