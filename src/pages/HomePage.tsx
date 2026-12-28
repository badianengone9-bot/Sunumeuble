import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Camera,
  Columns2,
  Pencil,
  Rotate3d,
  Search,
  ShieldCheck,
  Smartphone,
} from 'lucide-react'
import { HERO_IMAGE, PRODUCTS } from '../data/catalog'
import { useCatalog } from '../context/PublicationsContext'
import { CategoryPills } from '../components/CategoryPills'
import { ProductCard } from '../components/ProductCard'
import { ProductDetailModal } from '../components/ProductDetailModal'
import type { CategoryId, FurnitureCategory, Product } from '../types'

/** "Tout" on the home page: one card per category, in the order of the mock-up. */
const FEATURED_ORDER: FurnitureCategory[] = ['Lits', 'Armoires', 'Tables', 'Salons']
/** Position in the original catalogue (newer listings come after). */
const catalogueRank = (p: Product) => {
  const i = PRODUCTS.findIndex((x) => x.id === p.id)
  return i === -1 ? PRODUCTS.length : i
}

export function HomePage() {
  const navigate = useNavigate()
  const products = useCatalog()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('Tout')
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)

  const featuredProducts = useMemo(() => {
    if (selectedCategory !== 'Tout') {
      return products.filter((p) => p.category === selectedCategory).slice(0, 4)
    }
    // Lit, Armoire, Table, Salon: the first online piece of each category.
    const picked = FEATURED_ORDER.flatMap((category) => {
      const inCategory = products
        .filter((p) => p.category === category)
        .sort((a, b) => catalogueRank(a) - catalogueRank(b))
      return inCategory.length ? [inCategory[0]] : []
    })
    // A category with nothing online: fill with other pieces.
    const rest = products.filter((p) => !picked.includes(p))
    return [...picked, ...rest].slice(0, 4)
  }, [products, selectedCategory])

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault()
    const q = searchQuery.trim()
    navigate(q ? `/realisations?q=${encodeURIComponent(q)}` : '/realisations')
  }

  return (
    <>
      {/* Hero section */}
      <section className="bg-[#F3E9DC] pb-24 pt-12 md:pb-28 md:pt-14">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Hero Left */}
            <div className="lg:col-span-5">
              <p className="font-display text-[17.5px] font-medium italic text-[#A5601A]">
                Les menuisiers de Dakar, en ligne
              </p>

              <h1 className="mt-4 font-display text-[44px] font-bold leading-[1.08] tracking-[-0.02em] text-[#4B2F13] sm:text-[54px]">
                Trouvez le
                <br />
                menuisier{' '}
                <em className="font-display font-bold italic text-[#A5601A]">
                  qu’il
                  <br />
                  vous faut
                </em>
              </h1>

              <p className="mt-5 max-w-[390px] text-[15.5px] leading-[1.6] text-[#6B543E]">
                Des meubles déjà fabriqués ou sur commande, à acheter en toute
                sécurité auprès des artisans de Dakar.
              </p>

              <form
                onSubmit={handleSearchSubmit}
                className="relative mt-7 max-w-[420px]"
              >
                <Search className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#7A6650]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rechercher un meuble ou un menuisier"
                  aria-label="Rechercher un meuble ou un menuisier"
                  className="h-[48px] w-full rounded-[12px] border border-[#E6DCCB] bg-white pl-11 pr-4 text-[14px] text-[#4B2F13] shadow-[0_2px_10px_rgba(75,47,19,0.04)] placeholder:text-[#8E7A63] focus:border-[#A5601A] focus:outline-none"
                />
              </form>

              <div className="mt-6 flex flex-wrap items-center gap-6 text-[13.5px] font-medium text-[#5B452F]">
                <span className="inline-flex items-center gap-2">
                  <Smartphone className="h-4 w-4 text-[#A5601A]" />
                  Paiement sécurisé
                </span>
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#A5601A]" />
                  Ateliers vérifiés
                </span>
              </div>
            </div>

            {/* Hero Right Image */}
            <div className="lg:col-span-7">
              <div className="overflow-hidden rounded-[20px] shadow-[0_14px_40px_rgba(75,47,19,0.12)]">
                <img
                  src={HERO_IMAGE}
                  alt="Lit moderne capitonné avec finitions dorées réalisé par un menuisier de Dakar"
                  className="aspect-[600/480] w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Overlapping 3 feature cards */}
      <section className="relative z-10 -mt-14 px-5 sm:px-8">
        <div className="mx-auto max-w-[1160px] rounded-[20px] border border-[#EAE0D1] bg-white shadow-[0_10px_30px_rgba(75,47,19,0.06)]">
          <div className="grid grid-cols-1 divide-y divide-[#EFE6D8] md:grid-cols-3 md:divide-x md:divide-y-0">
            <Link
              to="/realisations?type=disponible"
              className="group flex items-start gap-4 p-7 transition-colors first:rounded-t-[20px] hover:bg-[#FCF9F4] md:first:rounded-l-[20px] md:first:rounded-tr-none"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-[#F6E7D1] text-[#C9822A]">
                <Columns2 className="h-6 w-6" strokeWidth={1.7} />
              </div>
              <div>
                <h2 className="font-display text-[20px] font-bold text-[#4B2F13]">
                  Déjà fabriqué
                </h2>
                <p className="mt-1 text-[13.5px] leading-relaxed text-[#7A6650]">
                  Des meubles prêts, à acheter tout de suite.
                </p>
                <span className="mt-3 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#A5601A]">
                  Voir les meubles
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>

            <Link
              to="/realisations?type=sur-commande"
              className="group flex items-start gap-4 p-7 transition-colors hover:bg-[#FCF9F4]"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-[#F6E7D1] text-[#C9822A]">
                <Pencil className="h-6 w-6" strokeWidth={1.7} />
              </div>
              <div>
                <h2 className="font-display text-[20px] font-bold text-[#4B2F13]">
                  Sur commande
                </h2>
                <p className="mt-1 text-[13.5px] leading-relaxed text-[#7A6650]">
                  Des modèles fabriqués selon vos mesures.
                </p>
                <span className="mt-3 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#A5601A]">
                  Voir les modèles
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>

            <Link
              to="/demande-sur-mesure"
              className="group flex items-start gap-4 p-7 transition-colors last:rounded-b-[20px] hover:bg-[#FCF9F4] md:last:rounded-r-[20px] md:last:rounded-bl-none"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-[#F6E7D1] text-[#C9822A]">
                <Camera className="h-6 w-6" strokeWidth={1.7} />
              </div>
              <div>
                <h2 className="font-display text-[20px] font-bold text-[#4B2F13]">
                  Demande sur mesure
                </h2>
                <p className="mt-1 text-[13.5px] leading-relaxed text-[#7A6650]">
                  Envoyez la photo du meuble que vous voulez.
                </p>
                <span className="mt-3 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#A5601A]">
                  Faire ma demande
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Featured products section */}
      <section className="mx-auto max-w-[1160px] px-5 pb-20 pt-20 sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[12px] font-bold uppercase tracking-[0.09em] text-[#A5601A]">
              Réalisations
            </p>
            <h2 className="mt-1.5 font-display text-[34px] font-bold leading-tight text-[#4B2F13] sm:text-[38px]">
              À découvrir en ce moment
            </h2>
          </div>

          <Link
            to="/realisations"
            className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#4B2F13] transition-colors hover:text-[#A5601A]"
          >
            Voir tout le catalogue
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <CategoryPills
          selected={selectedCategory}
          onSelect={setSelectedCategory}
          className="mt-7"
        />

        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {featuredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onSelect={setSelectedProduct}
              animated
            />
          ))}
        </div>
      </section>

      {/* Studio 3D */}
      <section className="mx-auto max-w-[1160px] px-5 pb-20 sm:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-[24px] bg-[#4B2F13] p-8 text-white sm:flex-row sm:items-center sm:p-10">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-white/10">
              <Rotate3d className="h-6 w-6 text-[#F0C58A]" strokeWidth={1.7} />
            </span>
            <div>
              <h2 className="font-display text-[26px] font-bold leading-tight sm:text-[30px]">
                Créez votre meuble en 3D
              </h2>
              <p className="mt-1.5 max-w-[520px] text-[15px] text-white/80">
                Choisissez le bois et la couleur, voyez-le dans un salon, puis envoyez-le à un menuisier.
              </p>
            </div>
          </div>
          <Link
            to="/creer-mon-meuble"
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-[12px] bg-[#C9822A] px-7 text-[15px] font-semibold text-white transition-colors hover:bg-[#A5601A]"
          >
            Essayer le studio 3D
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* How it works section */}
      <section className="bg-[#F3E9DC] py-20">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
          <h2 className="text-center font-display text-[32px] font-bold text-[#4B2F13] sm:text-[36px]">
            Comment ça marche ?
          </h2>

          <div className="mt-12 grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8">
            <div className="flex items-start gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#DECBB3] bg-white font-display text-[17px] font-bold text-[#A5601A]">
                1
              </span>
              <div>
                <h3 className="font-display text-[20px] font-bold text-[#4B2F13]">
                  Je découvre
                </h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-[#6B543E]">
                  Je parcours les réalisations ou je fais une recherche.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#DECBB3] bg-white font-display text-[17px] font-bold text-[#A5601A]">
                2
              </span>
              <div>
                <h3 className="font-display text-[20px] font-bold text-[#4B2F13]">
                  Je choisis
                </h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-[#6B543E]">
                  Je regarde les photos, le prix et le menuisier.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#DECBB3] bg-white font-display text-[17px] font-bold text-[#A5601A]">
                3
              </span>
              <div>
                <h3 className="font-display text-[20px] font-bold text-[#4B2F13]">
                  Je commande
                </h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-[#6B543E]">
                  Je paie en ligne avec Wave ou Orange Money et je suis ma
                  commande jusqu’à la livraison.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Carpenter CTA banner */}
      <section className="mx-auto max-w-[1160px] px-5 py-20 sm:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-[22px] border border-[#E6DCCB] bg-white px-8 py-12 shadow-[0_6px_22px_rgba(75,47,19,0.03)] md:flex-row md:items-center md:px-14 md:py-14">
          <div className="max-w-[560px]">
            <h2 className="font-display text-[32px] font-bold leading-tight text-[#4B2F13] sm:text-[36px]">
              Vous êtes{' '}
              <em className="font-display font-bold italic text-[#A5601A]">
                menuisier
              </em>{' '}
              ?
            </h2>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[#6B543E]">
              Publiez gratuitement vos réalisations. Vous payez seulement 10 %
              quand vous vendez.
            </p>
          </div>

          <Link
            to="/espace-menuisier?mode=register"
            className="inline-flex h-[50px] shrink-0 items-center justify-center rounded-[10px] bg-[#A5601A] px-10 text-[14.5px] font-semibold text-white transition-colors hover:bg-[#8E5013]"
          >
            Créer mon espace
          </Link>
        </div>
      </section>

      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />
    </>
  )
}
