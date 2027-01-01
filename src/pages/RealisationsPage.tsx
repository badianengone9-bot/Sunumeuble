import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ChevronRight, Search } from 'lucide-react'
import { useCatalog } from '../context/PublicationsContext'
import { CATEGORIES } from '../data/catalog'
import { CategoryPills } from '../components/CategoryPills'
import { ProductCard } from '../components/ProductCard'
import { ProductDetailModal } from '../components/ProductDetailModal'
import type { AvailabilityType, CategoryId, Product } from '../types'

type FilterMode = 'tous' | AvailabilityType

export function RealisationsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { productId } = useParams()
  const navigate = useNavigate()
  const products = useCatalog()
  const initialQuery = searchParams.get('q') ?? ''
  const initialType = searchParams.get('type')
  const normalizedType: FilterMode =
    initialType === 'disponible' || initialType === 'sur-commande'
      ? initialType
      : 'tous'

  const [query, setQuery] = useState(initialQuery)
  const [availabilityFilter, setAvailabilityFilter] =
    useState<FilterMode>(normalizedType)
  const categorieDemandee = searchParams.get('categorie')
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>(
    CATEGORIES.includes(categorieDemandee as CategoryId) ? (categorieDemandee as CategoryId) : 'Tout',
  )
  // The open product lives in the URL (/realisations/:productId) so it can be shared.
  const selectedProduct = productId
    ? (products.find((p) => p.id === productId) ?? null)
    : null

  function openProduct(product: Product) {
    const qs = searchParams.toString()
    navigate(`/realisations/${product.id}${qs ? `?${qs}` : ''}`)
  }

  function closeProduct() {
    const qs = searchParams.toString()
    navigate(`/realisations${qs ? `?${qs}` : ''}`)
  }

  useEffect(() => {
    const paramQ = searchParams.get('q') ?? ''
    const paramType = searchParams.get('type')
    setQuery(paramQ)
    const paramCategorie = searchParams.get('categorie')
    if (CATEGORIES.includes(paramCategorie as CategoryId)) setSelectedCategory(paramCategorie as CategoryId)
    setAvailabilityFilter(
      paramType === 'disponible' || paramType === 'sur-commande'
        ? paramType
        : 'tous',
    )
  }, [searchParams])

  function handleAvailabilityChange(mode: FilterMode) {
    setAvailabilityFilter(mode)
    const next = new URLSearchParams(searchParams)
    if (mode === 'tous') {
      next.delete('type')
    } else {
      next.set('type', mode)
    }
    setSearchParams(next, { replace: true })
  }

  function handleQueryChange(val: string) {
    setQuery(val)
    const next = new URLSearchParams(searchParams)
    if (val.trim()) {
      next.set('q', val)
    } else {
      next.delete('q')
    }
    setSearchParams(next, { replace: true })
  }

  const filteredProducts = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return products.filter((item) => {
      if (
        availabilityFilter !== 'tous' &&
        item.availability !== availabilityFilter
      ) {
        return false
      }
      if (selectedCategory !== 'Tout' && item.category !== selectedCategory) {
        return false
      }
      if (normalized) {
        const haystack =
          `${item.title} ${item.category} ${item.artisanName} ${item.city} ${item.material}`.toLowerCase()
        return haystack.includes(normalized)
      }
      return true
    })
  }, [products, query, availabilityFilter, selectedCategory])

  function resetFilters() {
    setQuery('')
    setSelectedCategory('Tout')
    setAvailabilityFilter('tous')
    setSearchParams({}, { replace: true })
  }

  return (
    <>
      {/* Page Header */}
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
            <span className="font-medium text-[#4B2F13]">Réalisations</span>
          </nav>

          <h1 className="mt-3 font-display text-[40px] font-bold leading-tight text-[#4B2F13] sm:text-[48px]">
            Les réalisations
          </h1>
          <p className="mt-2.5 text-[15.5px] text-[#6B543E]">
            Meubles déjà fabriqués et modèles sur commande, par les menuisiers
            de Dakar.
          </p>
        </div>
      </section>

      {/* Filters & Catalog Grid */}
      <section className="mx-auto max-w-[1160px] px-5 pb-20 pt-9 sm:px-8">
        {/* Search + Availability toggle */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1 lg:max-w-[430px]">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#7A6650]" />
            <input
              type="search"
              autoFocus={searchParams.get('recherche') === '1'}
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              placeholder="Rechercher un meuble ou un menuisier"
              aria-label="Rechercher un meuble ou un menuisier"
              className="h-[46px] w-full rounded-[12px] border border-[#E6DCCB] bg-white pl-11 pr-4 text-[14px] text-[#4B2F13] placeholder:text-[#8E7A63] focus:border-[#A5601A] focus:outline-none"
            />
          </div>

          <div
            className="grid grid-cols-3 gap-2.5 sm:flex sm:items-center"
            role="group"
            aria-label="Filtrer par disponibilité"
          >
            {(
              [
                { id: 'tous', label: 'Tous' },
                { id: 'disponible', label: 'Déjà fabriqué' },
                { id: 'sur-commande', label: 'Sur commande' },
              ] as const
            ).map((btn) => {
              const active = availabilityFilter === btn.id
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => handleAvailabilityChange(btn.id)}
                  className={`h-[46px] cursor-pointer rounded-[10px] px-4 text-[13.5px] font-semibold transition-colors sm:min-w-[162px] sm:px-6 ${
                    active
                      ? 'bg-[#4B2F13] text-white'
                      : 'border border-[#4B2F13] bg-white text-[#4B2F13] hover:bg-[#F3E9DC]'
                  }`}
                >
                  {btn.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Category Pills */}
        <CategoryPills
          selected={selectedCategory}
          onSelect={setSelectedCategory}
          className="mt-5"
        />

        {/* Result count */}
        <p className="mt-4 text-[13.5px] font-semibold text-[#4B2F13]">
          {filteredProducts.length}{' '}
          {filteredProducts.length <= 1 ? 'réalisation' : 'réalisations'}
        </p>

        {/* Product Grid */}
        {filteredProducts.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onSelect={openProduct}
              />
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-[18px] border border-[#E6DCCB] bg-white p-12 text-center">
            <h2 className="font-display text-[24px] font-bold text-[#4B2F13]">
              Aucune réalisation trouvée
            </h2>
            <p className="mt-2 text-[14.5px] text-[#7A6650]">
              Essayez un autre mot-clé ou réinitialisez vos filtres.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 inline-flex h-11 cursor-pointer items-center justify-center rounded-[10px] bg-[#A5601A] px-6 text-[14px] font-semibold text-white transition-colors hover:bg-[#8E5013]"
            >
              Réinitialiser les filtres
            </button>
          </div>
        )}
      </section>

      <ProductDetailModal
        product={selectedProduct}
        onClose={closeProduct}
      />
    </>
  )
}
