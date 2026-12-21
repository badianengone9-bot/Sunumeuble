import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import {
  ADMIN_CARPENTERS,
  ADMIN_ORDERS,
  ADMIN_PUBS,
  ADMIN_REPORTS,
  SEED_IMAGES,
  type AdminCarpenter,
  type AdminOrder,
  type AdminPub,
  type AdminReport,
  type AdminSms,
  type PubStatus,
  type ReportDecision,
} from '../data/admin'

/*
 * Back-office state. It sits above the public site's providers: the catalogue
 * reads the moderation and the verified carpenters from here. Orders and
 * listings of the public site stay in their own contexts; `useAdminData`
 * merges them with the demo data kept here (other clients and workshops).
 */

/* ---------- Session (simulated until Supabase Auth) ---------- */

const SESSION_KEY = 'sunu-meuble:admin-session'
const DATA_KEY = 'sunu-meuble:admin:v2'
/** The session closes after 30 minutes without activity. */
export const ADMIN_IDLE_MS = 30 * 60 * 1000

export interface AdminUser {
  email: string
  name: string
  initials: string
}

interface StoredSession extends AdminUser {
  lastActive: number
}

function nameFromEmail(email: string): string {
  const local = email.split('@')[0] ?? ''
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(' ')
}

function readSession(): StoredSession | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const session = JSON.parse(raw) as StoredSession
    if (Date.now() - session.lastActive > ADMIN_IDLE_MS) {
      window.sessionStorage.removeItem(SESSION_KEY)
      return null
    }
    return session
  } catch {
    return null
  }
}

/* ---------- Data ---------- */

/** Back-office notes on any order (public site or demo). */
export interface OrderMeta {
  payoutAt?: string
  sms?: AdminSms[]
  updatedAt?: string
}

interface AdminData {
  /** Demo orders from other clients. */
  orders: AdminOrder[]
  /** Demo reports on those orders. */
  reports: AdminReport[]
  carpenters: AdminCarpenter[]
  /** Demo listings from other workshops. */
  pubs: AdminPub[]
  orderMeta: Record<string, OrderMeta>
  /** Moderation of the public catalogue's listings, by product id. */
  moderation: Record<string, PubStatus>
}

const SEED: AdminData = {
  orders: ADMIN_ORDERS,
  reports: ADMIN_REPORTS,
  carpenters: ADMIN_CARPENTERS,
  pubs: ADMIN_PUBS,
  orderMeta: {},
  moderation: {},
}

function loadData(): AdminData {
  try {
    const raw = window.localStorage.getItem(DATA_KEY)
    if (!raw) return SEED
    const data = { ...SEED, ...(JSON.parse(raw) as Partial<AdminData>) }
    const fix = (id: string, url: string) => SEED_IMAGES[id] ?? url
    return {
      ...data,
      orders: data.orders.map((o) => ({ ...o, image: fix(o.id, o.image) })),
      reports: data.reports.map((r) => (r.photo ? { ...r, photo: fix(r.id, r.photo) } : r)),
      pubs: data.pubs.map((p) => ({ ...p, image: fix(p.id, p.image) })),
    }
  } catch {
    return SEED
  }
}

const now = () => new Date().toISOString()

/* ---------- Context ---------- */

interface AdminContextValue extends AdminData {
  user: AdminUser | null
  /** Set when the last session closed for inactivity. */
  expired: boolean
  login: (email: string) => void
  logout: () => void

  patchDemoOrder: (orderId: string, changes: Partial<AdminOrder>) => void
  addSms: (orderId: string, text: string) => void
  setPayout: (orderId: string) => void
  touchOrder: (orderId: string) => void
  decideDemoReport: (reportId: string, decision: ReportDecision, message: string) => void
  validateCarpenter: (id: string) => void
  requestCarpenterInfo: (id: string, message: string) => void
  setDemoPubStatus: (id: string, status: PubStatus) => void
  setModeration: (productId: string, status: PubStatus) => void
}

const AdminContext = createContext<AdminContextValue | null>(null)

export function AdminProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<StoredSession | null>(readSession)
  const [expired, setExpired] = useState(false)
  const [data, setData] = useState<AdminData>(loadData)

  useEffect(() => {
    try {
      window.localStorage.setItem(DATA_KEY, JSON.stringify(data))
    } catch {
      // Storage unavailable: keep working in memory.
    }
  }, [data])

  // Another tab (the public site) may change the moderation or the accounts.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === DATA_KEY) setData(loadData())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const logout = useCallback(() => {
    window.sessionStorage.removeItem(SESSION_KEY)
    setSession(null)
  }, [])

  // Inactivity: every interaction refreshes the session, a timer closes it.
  useEffect(() => {
    if (!session) return
    let last = session.lastActive
    const touch = () => {
      const t = Date.now()
      if (t - last < 15000) return
      last = t
      try {
        window.sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...session, lastActive: t }))
      } catch {
        // ignore
      }
    }
    const events = ['pointerdown', 'keydown', 'scroll', 'mousemove'] as const
    events.forEach((e) => window.addEventListener(e, touch, { passive: true }))
    const timer = window.setInterval(() => {
      if (Date.now() - last > ADMIN_IDLE_MS) {
        setExpired(true)
        logout()
      }
    }, 20000)
    return () => {
      events.forEach((e) => window.removeEventListener(e, touch))
      window.clearInterval(timer)
    }
  }, [session, logout])

  function login(email: string) {
    const name = nameFromEmail(email) || 'Équipe'
    const initials = name
      .split(' ')
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase()
    const next: StoredSession = { email, name, initials, lastActive: Date.now() }
    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(next))
    setExpired(false)
    setSession(next)
  }

  function patchMeta(orderId: string, change: (meta: OrderMeta) => OrderMeta) {
    setData((d) => ({
      ...d,
      orderMeta: { ...d.orderMeta, [orderId]: { ...change(d.orderMeta[orderId] ?? {}), updatedAt: now() } },
    }))
  }

  function patchDemoOrder(orderId: string, changes: Partial<AdminOrder>) {
    setData((d) => ({
      ...d,
      orders: d.orders.map((o) => (o.id === orderId ? { ...o, ...changes, updatedAt: now() } : o)),
    }))
  }

  function addSms(orderId: string, text: string) {
    patchMeta(orderId, (m) => ({ ...m, sms: [...(m.sms ?? []), { text, at: now() }] }))
  }

  function setPayout(orderId: string) {
    patchMeta(orderId, (m) => ({ ...m, payoutAt: now() }))
  }

  function touchOrder(orderId: string) {
    patchMeta(orderId, (m) => m)
  }

  function decideDemoReport(reportId: string, decision: ReportDecision, message: string) {
    const report = data.reports.find((r) => r.id === reportId)
    if (!report) return
    setData((d) => ({
      ...d,
      reports: d.reports.map((r) =>
        r.id === reportId
          ? { ...r, status: 'resolu', decision, decisionMessage: message, resolvedAt: now() }
          : r,
      ),
    }))
    patchDemoOrder(
      report.orderId,
      decision === 'remboursement'
        ? { status: 'remboursee', refundedAt: now() }
        : { status: 'en-livraison', deliveredAt: undefined },
    )
  }

  function patchCarpenter(id: string, changes: Partial<AdminCarpenter>) {
    setData((d) => ({
      ...d,
      carpenters: d.carpenters.map((c) => (c.id === id ? { ...c, ...changes } : c)),
    }))
  }

  function validateCarpenter(id: string) {
    patchCarpenter(id, { status: 'verifie', request: undefined })
  }

  function requestCarpenterInfo(id: string, message: string) {
    patchCarpenter(id, { status: 'complement', request: message })
  }

  function setDemoPubStatus(id: string, status: PubStatus) {
    setData((d) => ({
      ...d,
      pubs: d.pubs.map((p) =>
        p.id === id
          ? { ...p, status, reportReason: status === 'signalee' ? p.reportReason : undefined }
          : p,
      ),
    }))
  }

  function setModeration(productId: string, status: PubStatus) {
    setData((d) => ({ ...d, moderation: { ...d.moderation, [productId]: status } }))
  }

  const user: AdminUser | null = session
    ? { email: session.email, name: session.name, initials: session.initials }
    : null

  return (
    <AdminContext.Provider
      value={{
        ...data,
        user,
        expired,
        login,
        logout,
        patchDemoOrder,
        addSms,
        setPayout,
        touchOrder,
        decideDemoReport,
        validateCarpenter,
        requestCarpenterInfo,
        setDemoPubStatus,
        setModeration,
      }}
    >
      {children}
    </AdminContext.Provider>
  )
}

export function useAdmin() {
  const ctx = useContext(AdminContext)
  if (!ctx) throw new Error('useAdmin must be used within AdminProvider')
  return ctx
}
