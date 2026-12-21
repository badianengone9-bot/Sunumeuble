import { useMemo } from 'react'
import salonSurMesure from '../assets/images/salon-sur-mesure.png'
import type {
  AdminCarpenter,
  AdminOrder,
  AdminOrderStatus,
  AdminPub,
  AdminReport,
  PubStatus,
  ReportDecision,
} from '../data/admin'
import type { Artisan, OrderItem } from '../types'
import { useAdmin, type OrderMeta } from './AdminContext'
import { useOrders } from './OrdersContext'
import { usePublications } from './PublicationsContext'

/*
 * The back office's view of the platform: the public site's orders, reports,
 * listings and carpenters, merged with the demo data of other clients and
 * workshops. Actions are sent to the store that owns each item, so a decision
 * taken here shows on the public site.
 */

const MONTHS = ['janv', 'févr', 'mars', 'avr', 'mai', 'juin', 'juil', 'août', 'sept', 'oct', 'nov', 'déc']

/** « Lundi 14 déc. · 10:12 », « 10 déc. 2026 » → ISO (older orders had no ISO date). */
function parseFrDate(text: string): string | undefined {
  const m = text.toLowerCase().match(/(\d{1,2})\s+([a-zéû]+)\.?(?:\s+(\d{4}))?/)
  if (!m) return undefined
  const month = MONTHS.findIndex((name) => m[2].startsWith(name))
  if (month < 0) return undefined
  const time = text.match(/(\d{1,2}):(\d{2})/)
  const d = new Date(
    m[3] ? Number(m[3]) : new Date().getFullYear(),
    month,
    Number(m[1]),
    time ? Number(time[1]) : 10,
    time ? Number(time[2]) : 0,
  )
  return d.toISOString()
}

const STATUS: Partial<Record<OrderItem['status'], AdminOrderStatus>> = {
  'en-fabrication': 'en-fabrication',
  'prete-payer-reste': 'en-fabrication',
  'en-livraison': 'en-livraison',
  livree: 'livree',
  'probleme-signale': 'probleme',
  remboursee: 'remboursee',
}

const latest = (...dates: (string | undefined)[]) =>
  dates.filter((d): d is string => !!d).sort().pop() ?? new Date().toISOString()

function fromClientOrder(o: OrderItem, meta: OrderMeta, artisans: Artisan[]): AdminOrder | null {
  const status = STATUS[o.status]
  if (!status || o.paidAmountFcfa <= 0) return null
  const price = o.totalPriceFcfa ?? o.paidAmountFcfa
  const paidAt = o.paidAt ?? parseFrDate(o.date) ?? new Date().toISOString()
  const madeToOrder = o.type !== 'disponible'
  const readyBy =
    madeToOrder && o.leadTimeDays && status === 'en-fabrication'
      ? new Date(new Date(paidAt).getTime() + o.leadTimeDays * 86400000).toISOString()
      : undefined
  return {
    id: o.id,
    furniture: o.title.split(' · ')[0],
    image: o.image || salonSurMesure,
    artisanId: o.artisanId ?? artisans.find((a) => a.name === o.artisanName)?.id ?? o.artisanName,
    client: o.deliveryAddress.fullName || 'Client',
    clientPhone: o.deliveryAddress.phone,
    address: [o.deliveryAddress.neighborhood, o.deliveryAddress.landmark].filter(Boolean).join(' · '),
    type: madeToOrder ? 'sur-commande' : 'deja-fabrique',
    price,
    deposit: madeToOrder ? Math.round(price / 2) : undefined,
    paid: o.paidAmountFcfa,
    method: o.paymentMethod === 'Orange Money' ? 'Orange Money' : 'Wave',
    paidAt,
    status,
    ready: o.status === 'prete-payer-reste',
    readyBy,
    deliveredAt: o.deliveredAt,
    payoutAt: meta.payoutAt,
    refundedAt: o.refundedAt,
    updatedAt: latest(meta.updatedAt, o.problemAt, o.refundedAt, o.deliveredAt, paidAt),
    sms: meta.sms ?? [],
    source: 'client',
  }
}

function reportFromClientOrder(o: OrderItem, paidAt: string): AdminReport | null {
  if (!o.problemSummary || (o.status !== 'probleme-signale' && !o.problemDecision)) return null
  const [problem, details] = o.problemSummary.split(' — ')
  return {
    id: `SG-${o.id.replace(/\D/g, '')}`,
    orderId: o.id,
    problem,
    short: problem,
    message: details || problem,
    photo: o.problemPhoto,
    createdAt: o.problemAt ?? paidAt,
    status: o.problemDecision ? 'resolu' : 'ouvert',
    decision: o.problemDecision?.decision,
    decisionMessage: o.problemDecision?.message,
    resolvedAt: o.problemDecision?.date,
    source: 'client',
  }
}

export function useAdminData() {
  const admin = useAdmin()
  const site = useOrders()
  const { siteListings, moderationOf, pubs: workshopPubs, catalog, artisans } = usePublications()

  const orders = useMemo(() => {
    const fromSite = site.orders.flatMap((o) => {
      const mapped = fromClientOrder(o, admin.orderMeta[o.id] ?? {}, artisans)
      return mapped ? [mapped] : []
    })
    const taken = new Set(fromSite.map((o) => o.id))
    const demo = admin.orders
      .filter((o) => !taken.has(o.id))
      .map((o) => {
        const meta = admin.orderMeta[o.id] ?? {}
        return {
          ...o,
          payoutAt: meta.payoutAt ?? o.payoutAt,
          sms: [...o.sms, ...(meta.sms ?? [])],
          updatedAt: latest(o.updatedAt, meta.updatedAt),
          source: 'demo' as const,
        }
      })
    return [...fromSite, ...demo]
  }, [site.orders, admin.orders, admin.orderMeta, artisans])

  const reports = useMemo(() => {
    const fromSite = site.orders.flatMap((o) => {
      const order = orders.find((x) => x.id === o.id)
      const report = order ? reportFromClientOrder(o, order.paidAt) : null
      return report ? [report] : []
    })
    const taken = new Set(fromSite.map((r) => r.orderId))
    return [
      ...fromSite,
      ...admin.reports.filter((r) => !taken.has(r.orderId)).map((r) => ({ ...r, source: 'demo' as const })),
    ]
  }, [site.orders, orders, admin.reports])

  const pubs = useMemo((): AdminPub[] => {
    const fromSite = siteListings.map((p): AdminPub => {
      const own = workshopPubs.find((w) => w.id === p.id)
      const created = /^pub-\d+$/.test(p.id) ? new Date(Number(p.id.slice(4))).toISOString() : undefined
      return {
        id: p.id,
        title: p.title,
        name: p.title,
        image: p.image,
        category: p.category,
        artisanId: p.artisanId,
        artisanName: p.artisanName,
        type: p.availability === 'sur-commande' ? 'sur-commande' : 'deja-fabrique',
        leadDays: p.leadTimeDays,
        price: p.priceOnQuote ? null : p.priceFcfa,
        photos: own?.images.length ?? 1,
        submittedAt: created ?? '2026-11-20T10:00:00',
        status: moderationOf(p.id),
        source: 'site',
      }
    })
    return [...fromSite, ...admin.pubs.map((p) => ({ ...p, source: 'demo' as const }))]
    // moderationOf reads admin.moderation
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [siteListings, workshopPubs, admin.moderation, admin.pubs])

  // Live figures: listings online and deliveries per workshop.
  const carpenters = useMemo(
    (): AdminCarpenter[] =>
      admin.carpenters.map((c) => ({
        ...c,
        publications: catalog.filter((p) => p.artisanId === c.id).length,
        sales: orders.filter((o) => o.artisanId === c.id && o.status === 'livree').length,
      })),
    [admin.carpenters, catalog, orders],
  )

  function isSiteOrder(orderId: string) {
    return orders.find((o) => o.id === orderId)?.source === 'client'
  }

  function sendSms(orderId: string, text: string) {
    admin.addSms(orderId, text)
  }

  function confirmPayout(orderId: string) {
    admin.setPayout(orderId)
  }

  function refundOrder(orderId: string) {
    if (isSiteOrder(orderId)) {
      site.refundOrder(orderId)
      admin.touchOrder(orderId)
    } else {
      admin.patchDemoOrder(orderId, { status: 'remboursee', refundedAt: new Date().toISOString() })
    }
  }

  function decideReport(reportId: string, decision: ReportDecision, message: string) {
    const report = reports.find((r) => r.id === reportId)
    if (!report) return
    if (report.source === 'client') {
      site.resolveProblem(report.orderId, { decision, message, date: new Date().toISOString() })
      admin.touchOrder(report.orderId)
    } else {
      admin.decideDemoReport(reportId, decision, message)
    }
  }

  function setPubStatus(id: string, status: PubStatus) {
    if (admin.pubs.some((p) => p.id === id)) admin.setDemoPubStatus(id, status)
    else admin.setModeration(id, status)
  }

  return {
    ...admin,
    orders,
    reports,
    pubs,
    carpenters,
    sendSms,
    confirmPayout,
    refundOrder,
    decideReport,
    setPubStatus,
  }
}
