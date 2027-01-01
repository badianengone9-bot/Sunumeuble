import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import logoSunuMeuble from '../assets/images/logo-sunu-meuble.png'

const NAV_LINKS = [
  { to: '/', label: 'Accueil', end: true },
  { to: '/realisations', label: 'Réalisations' },
  { to: '/menuisiers', label: 'Menuisiers' },
  { to: '/demande-sur-mesure', label: 'Demande sur mesure' },
  { to: '/creer-mon-meuble', label: 'Créer en 3D' },
  { to: '/mes-commandes', label: 'Mes commandes' },
]

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 border-b border-[#EFE6D8] bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-[80px] max-w-[1160px] items-center justify-between px-5 sm:px-8">
        <Link
          to="/"
          className="shrink-0 transition-opacity hover:opacity-90"
          aria-label="SUNU MEUBLE — Accueil"
        >
          <img
            src={logoSunuMeuble}
            alt="SUNU MEUBLE"
            width={433}
            height={144}
            className="h-11 w-auto"
          />
        </Link>

        {/* Desktop navigation */}
        <nav
          aria-label="Navigation principale"
          className="hidden items-center gap-7 xl:flex"
        >
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `text-[14.5px] font-medium transition-colors ${
                  isActive
                    ? 'font-semibold text-[#A5601A]'
                    : 'text-[#4B2F13] hover:text-[#A5601A]'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden xl:block">
          <Link
            to="/espace-menuisier"
            className="inline-flex h-[46px] items-center justify-center rounded-[10px] bg-[#4B2F13] px-7 text-[14px] font-semibold text-white transition-colors hover:bg-[#3B240E]"
          >
            Espace menuisier
          </Link>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E6DCCB] text-[#4B2F13] xl:hidden"
          aria-label={mobileOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="border-t border-[#EFE6D8] bg-white px-5 py-4 xl:hidden">
          <nav className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2.5 text-[15px] font-medium transition-colors ${
                    isActive
                      ? 'bg-[#F6E7D1] font-semibold text-[#A5601A]'
                      : 'text-[#4B2F13] hover:bg-[#FBF8F3]'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
            <Link
              to="/espace-menuisier"
              onClick={() => setMobileOpen(false)}
              className="mt-3 inline-flex h-[46px] items-center justify-center rounded-[10px] bg-[#4B2F13] px-6 text-[14.5px] font-semibold text-white transition-colors hover:bg-[#3B240E]"
            >
              Espace menuisier
            </Link>
          </nav>
        </div>
      )}
    </header>
  )
}
