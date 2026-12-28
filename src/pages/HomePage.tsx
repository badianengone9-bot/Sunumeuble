import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Camera, KeyRound, Rotate3d, Search, ShieldCheck, Smartphone } from 'lucide-react'
import { HERO_IMAGE, PRODUCTS, SALON_SUR_MESURE_IMAGE, formatProductPrice } from '../data/catalog'
import studio3d from '../assets/images/studio-3d.webp'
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

/** Fait apparaître doucement chaque élément marqué `.reveal` quand il entre dans l'écran. */
function useApparition() {
  const racine = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const elements = racine.current?.querySelectorAll('.reveal, .reveal-zoom') ?? []
    if (!('IntersectionObserver' in window)) {
      elements.forEach((el) => el.classList.add('is-visible'))
      return
    }
    const obs = new IntersectionObserver(
      (entrees) => {
        for (const e of entrees) {
          if (e.isIntersecting) {
            e.target.classList.add('is-visible')
            obs.unobserve(e.target)
          }
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' },
    )
    elements.forEach((el) => obs.observe(el))
    return () => obs.disconnect()
  }, [])
  return racine
}

export function HomePage() {
  const navigate = useNavigate()
  const products = useCatalog()
  const racine = useApparition()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('Tout')
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)

  const featuredProducts = useMemo(() => {
    if (selectedCategory !== 'Tout') {
      return products.filter((p) => p.category === selectedCategory).slice(0, 4)
    }
    const picked = FEATURED_ORDER.flatMap((category) => {
      const inCategory = products
        .filter((p) => p.category === category)
        .sort((a, b) => catalogueRank(a) - catalogueRank(b))
      return inCategory.length ? [inCategory[0]] : []
    })
    const rest = products.filter((p) => !picked.includes(p))
    return [...picked, ...rest].slice(0, 4)
  }, [products, selectedCategory])

  // Bandeau qui défile : chaque photo n'apparaît qu'une fois, la liste est doublée pour boucler.
  const bandeau = useMemo(() => {
    const vues = new Set<string>()
    return products.filter((p) => (vues.has(p.image) ? false : (vues.add(p.image), true))).slice(0, 10)
  }, [products])

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault()
    const q = searchQuery.trim()
    navigate(q ? `/realisations?q=${encodeURIComponent(q)}` : '/realisations')
  }

  return (
    <div ref={racine}>
      {/* Accueil : grand titre centré */}
      <section className="overflow-hidden bg-[#F3E9DC] pb-14 pt-16 sm:pt-24">
        <div className="mx-auto max-w-[980px] px-5 text-center sm:px-8">
          <p className="reveal text-[13px] font-semibold uppercase tracking-[0.18em] text-[#A5601A]">SUNU MEUBLE</p>
          <h1 className="reveal mt-4 font-display text-[42px] font-bold leading-[1.04] tracking-[-0.025em] text-[#4B2F13] sm:text-[64px] lg:text-[80px]">
            Derrière chaque meuble,
            <br />
            <em className="font-display italic text-[#A5601A]">un savoir-faire</em> à découvrir.
          </h1>
          <p className="reveal mx-auto mt-6 max-w-[560px] text-[17px] leading-relaxed text-[#6B543E] sm:text-[19px]">
            Des meubles prêts ou fabriqués pour vous par des menuisiers vérifiés.
          </p>
          <div className="reveal mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="/realisations"
              className="inline-flex h-12 items-center justify-center rounded-full bg-[#4B2F13] px-8 text-[15px] font-semibold text-white transition-colors hover:bg-[#3B240E]"
            >
              Voir les réalisations
            </Link>
            <Link
              to="/creer-mon-meuble"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-[#4B2F13]/25 bg-white/60 px-7 text-[15px] font-semibold text-[#4B2F13] backdrop-blur transition-colors hover:bg-white"
            >
              <Rotate3d className="h-4 w-4 text-[#A5601A]" />
              Créer en 3D
            </Link>
          </div>
          <form onSubmit={handleSearchSubmit} className="reveal relative mx-auto mt-8 max-w-[520px]">
            <Search className="pointer-events-none absolute left-5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#7A6650]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher un meuble ou un menuisier"
              aria-label="Rechercher un meuble ou un menuisier"
              className="h-[52px] w-full rounded-full border border-[#E6DCCB] bg-white pl-12 pr-5 text-[15px] text-[#4B2F13] shadow-[0_6px_24px_rgba(75,47,19,0.06)] placeholder:text-[#8E7A63] focus:border-[#A5601A] focus:outline-none"
            />
          </form>
          <div className="reveal mt-6 flex flex-wrap items-center justify-center gap-x-7 gap-y-2 text-[13.5px] font-medium text-[#5B452F]">
            <span className="inline-flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-[#A5601A]" />
              Paiement Wave ou Orange Money
            </span>
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#A5601A]" />
              Ateliers vérifiés
            </span>
          </div>
        </div>

        {/* Réalisations qui défilent */}
        <div className="reveal relative mt-14">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#F3E9DC] to-transparent sm:w-32" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#F3E9DC] to-transparent sm:w-32" />
          <div className="overflow-x-auto [scrollbar-width:none] motion-safe:overflow-hidden">
            <ul className="defilement flex w-max gap-4 px-4">
              {[...bandeau, ...bandeau].map((p, i) => (
                <li key={`${p.id}-${i}`} aria-hidden={i >= bandeau.length}>
                  <button
                    type="button"
                    tabIndex={i >= bandeau.length ? -1 : 0}
                    onClick={() => setSelectedProduct(p)}
                    className="group block w-[236px] overflow-hidden rounded-[18px] bg-white text-left shadow-[0_8px_24px_rgba(75,47,19,0.08)]"
                  >
                    <img src={p.image} alt={p.title} loading="lazy" className="h-[183px] w-[236px] object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
                    <span className="block px-4 py-3">
                      <span className="block text-[14px] font-semibold text-[#4B2F13]">{p.title}</span>
                      <span className="block text-[13px] text-[#7A6650]">
                        {formatProductPrice(p)} · {p.artisanName}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Trois façons d'avoir son meuble, en tuiles */}
      <section className="mx-auto max-w-[1160px] px-5 py-20 sm:px-8 sm:py-28">
        <h2 className="reveal max-w-[720px] font-display text-[34px] font-bold leading-[1.08] tracking-[-0.02em] text-[#4B2F13] sm:text-[52px]">
          Trois façons d’avoir <em className="italic text-[#A5601A]">votre meuble.</em>
        </h2>
        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-6">
          <Link
            to="/realisations?type=disponible"
            className="reveal group relative flex min-h-[420px] flex-col overflow-hidden rounded-[28px] bg-white p-8 shadow-[0_10px_34px_rgba(75,47,19,0.07)] md:col-span-4 md:row-span-2"
          >
            <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[#3F7D43]">Déjà fabriqué</p>
            <h3 className="mt-2 font-display text-[30px] font-bold leading-tight text-[#4B2F13] sm:text-[38px]">Prêt à livrer.</h3>
            <p className="mt-2 max-w-[340px] text-[16px] text-[#6B543E]">Des meubles terminés, à acheter tout de suite.</p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#A5601A]">
              Voir les meubles
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
            <img
              src={HERO_IMAGE}
              alt="Lit moderne capitonné"
              className="mt-6 w-full max-w-[600px] self-center rounded-[20px] object-cover transition-transform duration-700 group-hover:scale-[1.02] md:mt-auto"
            />
          </Link>

          <Link
            to="/realisations?type=sur-commande"
            className="reveal group flex min-h-[260px] flex-col justify-between overflow-hidden rounded-[28px] bg-[#4B2F13] p-8 text-white md:col-span-2"
          >
            <div>
              <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[#F0C58A]">Sur commande</p>
              <p className="mt-3 font-display text-[64px] font-bold leading-none">50 %</p>
              <p className="mt-3 text-[15.5px] leading-relaxed text-white/80">
                pour lancer la fabrication. Le reste quand le meuble est prêt.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#F0C58A]">
              Voir les modèles
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
          </Link>

          <Link
            to="/demande-sur-mesure"
            className="reveal group flex min-h-[260px] flex-col overflow-hidden rounded-[28px] bg-[#F3E9DC] p-8 md:col-span-2"
          >
            <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[#A5601A]">Sur mesure</p>
            <h3 className="mt-2 font-display text-[26px] font-bold leading-tight text-[#4B2F13]">Montrez une photo.</h3>
            <p className="mt-1.5 text-[15px] text-[#6B543E]">Le menuisier vous répond avec un devis.</p>
            <span className="mt-auto inline-flex items-center gap-2 pt-5 text-[15px] font-semibold text-[#A5601A]">
              <Camera className="h-4 w-4" />
              Faire ma demande
            </span>
            <img
              src={SALON_SUR_MESURE_IMAGE}
              alt="Exemple de salon demandé sur mesure"
              className="mt-4 h-[120px] w-full rounded-[16px] object-cover"
            />
          </Link>
        </div>
      </section>

      {/* Studio 3D, en grand */}
      <section className="overflow-hidden bg-[#2E1C0B] py-20 text-white sm:py-28">
        <div className="mx-auto max-w-[1160px] px-5 text-center sm:px-8">
          <p className="reveal text-[13px] font-semibold uppercase tracking-[0.18em] text-[#F0C58A]">Nouveau · Studio 3D</p>
          <h2 className="reveal mx-auto mt-4 max-w-[820px] font-display text-[36px] font-bold leading-[1.06] tracking-[-0.02em] sm:text-[60px]">
            Votre intérieur en 3D, avant même qu’il existe.
          </h2>
          <p className="reveal mx-auto mt-5 max-w-[560px] text-[17px] leading-relaxed text-white/75">
            Ajoutez vos meubles, choisissez le bois et la couleur, puis envoyez tout à un menuisier.
          </p>
          <Link
            to="/creer-mon-meuble"
            className="reveal mt-8 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#C9822A] px-8 text-[15px] font-semibold text-white transition-colors hover:bg-[#A5601A]"
          >
            Essayer le studio 3D
            <ArrowRight className="h-4 w-4" />
          </Link>
          <figure className="reveal-zoom mx-auto mt-14 max-w-[1040px]">
            <Link to="/creer-mon-meuble" className="block overflow-hidden rounded-[28px] shadow-[0_30px_80px_rgba(0,0,0,0.45)]">
              <img src={studio3d} alt="Aperçu du studio 3D : salon, lit, armoire et table dans un studio ouvert" loading="lazy" className="w-full" />
            </Link>
            <figcaption className="mt-3 text-[12.5px] text-white/50">Image 3D indicative, créée dans le studio SUNU MEUBLE.</figcaption>
          </figure>
        </div>
      </section>

      {/* Réalisations du moment */}
      <section className="mx-auto max-w-[1160px] px-5 py-20 sm:px-8 sm:py-28">
        <div className="reveal flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="font-display text-[34px] font-bold leading-[1.08] tracking-[-0.02em] text-[#4B2F13] sm:text-[48px]">
            À découvrir en ce moment.
          </h2>
          <Link
            to="/realisations"
            className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#A5601A] transition-colors hover:text-[#8E5013]"
          >
            Tout le catalogue
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <CategoryPills selected={selectedCategory} onSelect={setSelectedCategory} className="reveal mt-7" />
        <div className="reveal mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {featuredProducts.map((product) => (
            <ProductCard key={product.id} product={product} onSelect={setSelectedProduct} animated />
          ))}
        </div>
      </section>

      {/* Comment ça marche */}
      <section className="bg-[#F3E9DC] py-20 sm:py-28">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
          <h2 className="reveal text-center font-display text-[34px] font-bold leading-[1.08] tracking-[-0.02em] text-[#4B2F13] sm:text-[52px]">
            Simple, du début à la fin.
          </h2>
          <ol className="mt-14 grid gap-10 md:grid-cols-3">
            {[
              { titre: 'Je découvre', texte: 'Je parcours les réalisations ou je fais une recherche.' },
              { titre: 'Je choisis', texte: 'Je regarde les photos, le prix et le menuisier.' },
              { titre: 'Je commande', texte: 'Je paie avec Wave ou Orange Money et je suis ma commande jusqu’à la livraison.' },
            ].map((etape, i) => (
              <li key={etape.titre} className="reveal" style={{ transitionDelay: `${i * 120}ms` }}>
                <span className="font-display text-[72px] font-bold leading-none text-[#C9822A]/40">0{i + 1}</span>
                <h3 className="mt-2 font-display text-[26px] font-bold text-[#4B2F13]">{etape.titre}</h3>
                <p className="mt-2 max-w-[320px] text-[16px] leading-relaxed text-[#6B543E]">{etape.texte}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Confiance */}
      <section className="mx-auto max-w-[1160px] px-5 py-20 sm:px-8 sm:py-28">
        <h2 className="reveal max-w-[760px] font-display text-[34px] font-bold leading-[1.08] tracking-[-0.02em] text-[#4B2F13] sm:text-[52px]">
          Votre argent est protégé.
        </h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {[
            { Icone: Smartphone, titre: 'Wave ou Orange Money', texte: 'Vous payez comme vous en avez l’habitude.' },
            { Icone: KeyRound, titre: 'Payé après la livraison', texte: 'Le menuisier reçoit l’argent quand vous lui donnez votre code.' },
            { Icone: ShieldCheck, titre: 'Ateliers vérifiés', texte: 'Notre équipe vérifie chaque atelier avant de le publier.' },
          ].map(({ Icone, titre, texte }, i) => (
            <div key={titre} className="reveal rounded-[28px] bg-white p-8 shadow-[0_10px_34px_rgba(75,47,19,0.06)]" style={{ transitionDelay: `${i * 120}ms` }}>
              <Icone className="h-9 w-9 text-[#A5601A]" strokeWidth={1.6} />
              <h3 className="mt-5 font-display text-[24px] font-bold text-[#4B2F13]">{titre}</h3>
              <p className="mt-2 text-[16px] leading-relaxed text-[#6B543E]">{texte}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Menuisiers */}
      <section className="px-5 pb-24 sm:px-8">
        <div className="reveal mx-auto flex max-w-[1160px] flex-col items-start justify-between gap-8 rounded-[32px] bg-[#4B2F13] px-8 py-14 text-white md:flex-row md:items-center md:px-16 md:py-20">
          <div className="max-w-[620px]">
            <h2 className="font-display text-[36px] font-bold leading-[1.06] tracking-[-0.02em] sm:text-[52px]">
              Vous êtes <em className="italic text-[#F0C58A]">menuisier</em> ?
            </h2>
            <p className="mt-4 text-[17px] leading-relaxed text-white/80">
              Publiez gratuitement vos réalisations. Vous payez seulement 10 % quand vous vendez.
            </p>
          </div>
          <Link
            to="/espace-menuisier?mode=register"
            className="inline-flex h-[52px] shrink-0 items-center justify-center rounded-full bg-[#C9822A] px-10 text-[15px] font-semibold text-white transition-colors hover:bg-[#A5601A]"
          >
            Créer mon espace
          </Link>
        </div>
      </section>

      <ProductDetailModal product={selectedProduct} onClose={() => setSelectedProduct(null)} />
    </div>
  )
}
