import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { ArrowUpRight, Diamond, Flag, Grid3x3, House, LogOut, Rows3, SquareDot } from 'lucide-react'
import { Logo } from '../Logo'
import { type AdminUser } from '../../context/AdminContext'
import { useAdminData } from '../../context/useAdminData'

export function AdminTopBar({ user }: { user?: AdminUser | null }) {
  return (
    <header className="border-b border-[#EFE6D8] bg-white">
      <div className="mx-auto flex h-[84px] max-w-[1180px] items-center justify-between gap-4 px-5 sm:px-8">
        <div className="flex items-center gap-5">
          <Link to={user ? '/admin' : '/admin/connexion'} aria-label="SUNU MEUBLE — Administration">
            <Logo variant="light" />
          </Link>
          <span className="hidden h-8 w-px bg-[#E6DCCB] sm:block" aria-hidden="true" />
          <span className="hidden text-[19px] font-semibold text-[#4B2F13] sm:block">
            Administration
          </span>
        </div>
        <div className="flex items-center gap-7">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[15px] font-semibold text-[#A5601A] hover:text-[#8E5013]"
          >
            Voir le site
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>
          {user && (
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#4B2F13] text-[15px] font-bold text-white">
                {user.initials}
              </span>
              <span className="hidden leading-tight md:block">
                <span className="block text-[15px] font-semibold text-[#2A1A0B]">{user.name}</span>
                <span className="block text-[13.5px] text-[#7A6650]">Équipe SUNU MEUBLE</span>
              </span>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

const NAV = [
  { to: '/admin', label: 'Tableau de bord', icon: Grid3x3, end: true },
  { to: '/admin/commandes', label: 'Commandes', icon: Rows3 },
  { to: '/admin/paiements', label: 'Paiements', icon: Diamond },
  { to: '/admin/signalements', label: 'Signalements', icon: Flag, badge: true },
  { to: '/admin/menuisiers', label: 'Menuisiers', icon: House },
  { to: '/admin/publications', label: 'Publications', icon: SquareDot },
]

export function AdminLayout() {
  const { user, reports, logout } = useAdminData()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const openReports = reports.filter((r) => r.status === 'ouvert').length

  useEffect(() => {
    if (!confirmOpen) return
    cancelRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setConfirmOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [confirmOpen])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [pathname])

  if (!user) return <Navigate to="/admin/connexion" replace />

  function handleLogout() {
    setConfirmOpen(false)
    logout()
    navigate('/admin/connexion', { replace: true })
  }

  return (
    <div className="min-h-screen bg-[#FBF8F3] text-[#4B2F13]">
      <AdminTopBar user={user} />
      <div className="mx-auto flex max-w-[1180px] flex-col gap-8 px-5 py-8 sm:px-8 lg:flex-row lg:py-11">
        <aside className="shrink-0 lg:w-[240px]">
          <nav
            aria-label="Administration"
            className="rounded-[24px] bg-[#F4ECE2] p-3 lg:sticky lg:top-8 lg:p-4"
          >
            <p className="hidden px-3 pb-3 pt-2 text-[13px] font-semibold uppercase tracking-[0.12em] text-[#A5601A] lg:block">
              Administration
            </p>
            <ul className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
              {NAV.map(({ to, label, icon: Icon, end, badge }) => (
                <li key={to} className="shrink-0">
                  <NavLink
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                      `flex h-12 items-center gap-3 rounded-[12px] border-[1.5px] px-3.5 text-[15.5px] transition-colors ${
                        isActive
                          ? 'border-[#A5601A] bg-white font-semibold text-[#A5601A]'
                          : 'border-transparent text-[#4B2F13] hover:bg-white/60'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#A5601A]' : 'text-[#7A6650]'}`}
                          fill={isActive && Icon === Flag ? 'currentColor' : 'none'}
                          aria-hidden="true"
                        />
                        <span className="flex-1 whitespace-nowrap">{label}</span>
                        {badge && openReports > 0 && (
                          <span
                            className="flex h-6 min-w-6 items-center justify-center rounded-full bg-[#B23A2B] px-1.5 text-[12.5px] font-bold text-white"
                            aria-label={`${openReports} à traiter`}
                          >
                            {openReports}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
              <li className="shrink-0 lg:mt-2 lg:border-t lg:border-[#E6DCCB] lg:pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmOpen(true)}
                  className="flex h-12 w-full cursor-pointer items-center rounded-[12px] px-3.5 text-[15.5px] text-[#7A6650] transition-colors hover:bg-white/60 hover:text-[#4B2F13]"
                >
                  Déconnexion
                </button>
              </li>
            </ul>
          </nav>
        </aside>

        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>

      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2C1A09]/50 p-4 backdrop-blur-[2px]"
          onClick={() => setConfirmOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-logout-title"
            className="w-full max-w-[420px] rounded-[20px] border border-[#E6DCCB] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F6E7D1] text-[#A5601A]">
              <LogOut className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 id="admin-logout-title" className="mt-4 font-display text-[24px] font-bold text-[#4B2F13]">
              Se déconnecter ?
            </h2>
            <p className="mt-2 text-[14px] leading-relaxed text-[#6B543E]">
              Vous devrez saisir à nouveau votre e-mail et votre mot de passe pour accéder à
              l’administration.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
              <button
                ref={cancelRef}
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center rounded-[10px] border border-[#4B2F13] bg-white text-[14px] font-semibold text-[#4B2F13] hover:bg-[#F3E9DC]"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center rounded-[10px] bg-[#9B2C24] text-[14px] font-semibold text-white hover:bg-[#82241D]"
              >
                Se déconnecter
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
