import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react'
import logoSunuMeuble from '../assets/images/logo-sunu-meuble.png'
import { useClient } from '../context/ClientContext'
import { useMyOrders } from '../context/useMyOrders'
import { usePanier } from '../context/CartContext'

/** Liens de l'en-tête, d'après la maquette V2. */
const NAV_LINKS = [
  { to: '/', label: 'Accueil', end: true },
  { to: '/realisations', label: 'Boutique' },
  { to: '/creer-mon-meuble', label: 'Créer en 3D' },
  { to: '/demande-sur-mesure', label: 'Sur mesure' },
]

const icone =
  'relative flex h-11 w-11 items-center justify-center rounded-full text-espresso transition-colors hover:bg-[#F6EEE3] hover:text-ochre'

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { client } = useClient()
  const commandes = useMyOrders()
  const { nombre } = usePanier()
  const { pathname } = useLocation()
  // « Mes commandes » n'apparaît que quand le client a déjà une commande.
  const aDesCommandes = !!client && commandes.length > 0

  useEffect(() => setMobileOpen(false), [pathname])

  return (
    <header className="sticky top-0 z-40 border-b border-[#EFE3D2] bg-white/95 shadow-[0_2px_12px_rgba(74,46,18,0.08)] backdrop-blur">
      <div className="mx-auto flex h-[76px] max-w-[1280px] items-center justify-between gap-4 px-5 sm:px-8 lg:h-[85px] lg:px-16">
        <Link to="/" className="shrink-0 transition-opacity hover:opacity-90" aria-label="SUNU MEUBLE — Accueil">
          <img src={logoSunuMeuble} alt="SUNU MEUBLE" width={433} height={144} className="h-9 w-auto" />
        </Link>

        <nav aria-label="Navigation principale" className="hidden items-center gap-9 lg:flex">
          {/* « Mes commandes » n'apparaît que si le client a déjà commandé (maquette V2). */}
          {[...NAV_LINKS, ...(aDesCommandes ? [{ to: '/mes-commandes', label: 'Mes commandes', end: false }] : [])].map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              // Sur petit ordinateur, « Mes commandes » reste accessible par l'icône du compte.
              className={`group flex-col items-center gap-1.5 whitespace-nowrap ${link.to === '/mes-commandes' ? 'hidden xl:flex' : 'flex'}`}
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`text-[15px] transition-colors ${
                      isActive ? 'font-semibold text-ochre' : 'font-medium text-espresso group-hover:text-ochre'
                    }`}
                  >
                    {link.label}
                  </span>
                  <span className={`h-0.5 rounded-sm bg-ochre transition-all ${isActive ? 'w-5' : 'w-0'}`} />
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-0.5 sm:gap-2">
          <Link to="/realisations?recherche=1" className={`${icone} hidden sm:flex`} aria-label="Rechercher un meuble">
            <Search className="h-[22px] w-[22px]" strokeWidth={1.8} />
          </Link>
          <NavLink to="/mes-favoris" className={icone} aria-label="Mes favoris">
            <Heart className="h-[22px] w-[22px]" strokeWidth={1.8} />
          </NavLink>
          <NavLink to="/panier" className={icone} aria-label={nombre ? `Mon panier, ${nombre} meuble${nombre > 1 ? 's' : ''}` : 'Mon panier'}>
            <ShoppingBag className="h-[22px] w-[22px]" strokeWidth={1.8} />
            {nombre > 0 && (
              <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-ochre px-1 text-[10px] font-semibold text-white">
                {nombre}
              </span>
            )}
          </NavLink>
          <Link
            to={client ? '/mon-compte' : '/connexion'}
            className={icone}
            aria-label={client ? `Mon compte (${client.name})` : 'Me connecter'}
          >
            <User className="h-[22px] w-[22px]" strokeWidth={1.8} />
          </Link>
          <span aria-hidden className="mx-1 hidden h-6 w-px bg-[#EFE3D2] lg:block" />
          <Link
            to="/espace-menuisier"
            className="hidden pl-3 text-[14px] font-medium text-muted transition-colors hover:text-ochre lg:block"
          >
            Espace menuisier
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="ml-1 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E6DCCB] text-espresso lg:hidden"
            aria-label={mobileOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#EFE6D8] bg-white px-5 py-4 lg:hidden">
          <nav className="flex flex-col gap-1" aria-label="Menu">
            {[
              ...NAV_LINKS,
              { to: '/realisations?recherche=1', label: 'Rechercher', end: false },
              { to: '/mes-favoris', label: 'Mes favoris', end: false },
              ...(aDesCommandes ? [{ to: '/mes-commandes', label: 'Mes commandes', end: false }] : []),
              ...(client ? [{ to: '/mon-compte', label: 'Mon compte', end: false }] : [{ to: '/connexion', label: 'Me connecter', end: false }]),
            ].map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2.5 text-[15px] font-medium transition-colors ${
                    isActive ? 'bg-[#F6E7D1] font-semibold text-ochre' : 'text-espresso hover:bg-[#FBF8F3]'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
            <Link
              to="/espace-menuisier"
              className="mt-3 inline-flex h-[46px] items-center justify-center rounded-[10px] bg-espresso px-6 text-[14.5px] font-semibold text-white transition-colors hover:bg-espresso-dark"
            >
              Espace menuisier
            </Link>
          </nav>
        </div>
      )}
    </header>
  )
}
