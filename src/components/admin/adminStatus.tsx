import {
  formatF,
  type AdminCarpenter,
  type AdminOrder,
  type AdminPub,
  type AdminReport,
  type ReportDecision,
} from '../../data/admin'
import { formatDayShort } from '../../utils/dates'
import { Pill, type PillTone } from './AdminUI'

export const ORDER_STATUS: Record<AdminOrder['status'], { label: string; tone: PillTone }> = {
  payee: { label: 'Payée', tone: 'beige' },
  'en-fabrication': { label: 'En fabrication', tone: 'orange' },
  'en-livraison': { label: 'En livraison', tone: 'beige' },
  livree: { label: 'Livrée', tone: 'green' },
  probleme: { label: 'Problème', tone: 'red' },
  remboursee: { label: 'Remboursée', tone: 'grey' },
}

export function OrderPill({ order, long = false }: { order: AdminOrder; long?: boolean }) {
  const s = ORDER_STATUS[order.status]
  return <Pill tone={s.tone}>{long && order.status === 'probleme' ? 'Problème signalé' : s.label}</Pill>
}

export type PayoutState = 'a-verser' | 'verse' | 'bloque' | 'attente' | 'rembourse'

export function payoutState(order: AdminOrder): PayoutState {
  if (order.status === 'remboursee') return 'rembourse'
  if (order.status === 'probleme') return 'bloque'
  if (order.status === 'livree') return order.payoutAt ? 'verse' : 'a-verser'
  return 'attente'
}

export function PayoutPill({ order }: { order: AdminOrder }) {
  switch (payoutState(order)) {
    case 'a-verser':
      return <Pill tone="orange">À verser</Pill>
    case 'verse':
      return <Pill tone="green">Versé · {formatDayShort(order.payoutAt as string)}</Pill>
    case 'bloque':
      return <Pill tone="red">Bloqué · signalement</Pill>
    case 'rembourse':
      return <Pill tone="grey">Remboursé au client</Pill>
    default:
      return <Pill tone="grey">En attente de livraison</Pill>
  }
}

/** « payé en entier » or « acompte 50 % · reste 120 000 » */
export function paymentSummary(order: AdminOrder): string {
  if (order.paid >= order.price) return 'payé en entier'
  const pct = Math.round((order.paid / order.price) * 100)
  return `acompte ${pct} % · reste ${formatF(order.price - order.paid).replace(' F', '')}`
}

export const DECISION_LABEL: Record<ReportDecision, string> = {
  reparation: 'Réparation par le menuisier',
  echange: 'Échange du meuble',
  remboursement: 'Remboursement du client',
}

const DECISION_DONE: Record<ReportDecision, string> = {
  reparation: 'Réparé',
  echange: 'Échangé',
  remboursement: 'Remboursé',
}

export function ReportPill({ report }: { report: AdminReport }) {
  if (report.status === 'ouvert') return <Pill tone="red">Ouvert</Pill>
  if (report.status === 'en-cours') return <Pill tone="orange">En cours</Pill>
  return <Pill tone="green">{report.decision ? DECISION_DONE[report.decision] : 'Résolu'}</Pill>
}

export function CarpenterPill({ carpenter }: { carpenter: AdminCarpenter }) {
  if (carpenter.status === 'verifie') return <Pill tone="green">Vérifié</Pill>
  if (carpenter.status === 'complement') return <Pill tone="beige">Complément demandé</Pill>
  return <Pill tone="orange">À vérifier</Pill>
}

export function PubPill({ pub }: { pub: AdminPub }) {
  switch (pub.status) {
    case 'a-examiner':
      return <Pill tone="orange">À examiner</Pill>
    case 'signalee':
      return <Pill tone="red">Signalée</Pill>
    case 'en-ligne':
      return <Pill tone="green">En ligne</Pill>
    default:
      return <Pill tone="grey">Masquée</Pill>
  }
}

export function pubTypeLabel(pub: AdminPub): string {
  return pub.type === 'sur-commande'
    ? `Sur commande${pub.leadDays ? ` · ${pub.leadDays} j` : ''}`
    : 'Déjà fabriqué'
}

/** « aujourd’hui », « hier » or « le 12 déc. » */
export function relativeDay(iso: string): string {
  const day = new Date(iso)
  const today = new Date()
  const start = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const diff = Math.round((start(today) - start(day)) / 86400000)
  if (diff === 0) return 'aujourd’hui'
  if (diff === 1) return 'hier'
  return `le ${formatDayShort(iso)}`
}

export function isThisMonth(iso: string | undefined): boolean {
  if (!iso) return false
  const d = new Date(iso)
  const n = new Date()
  return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth()
}

const FEMININE = new Set(['table', 'table basse', 'porte', 'cuisine', 'commode', 'armoire'])

/** « Le lit », « La table », « L’armoire » and whether adjectives take an « e ». */
export function furnitureNoun(furniture: string): { the: string; e: string } {
  const name = furniture.toLowerCase()
  const fem = FEMININE.has(name)
  const the = /^[aeiouyéèh]/.test(name) ? `L’${name}` : `${fem ? 'La' : 'Le'} ${name}`
  return { the, e: fem ? 'e' : '' }
}

/** « Prix de l’armoire », « Prix du lit » */
export function priceLabel(furniture: string): string {
  const name = furniture.toLowerCase()
  if (/^[aeiouyéèh]/.test(name)) return `Prix de l’${name}`
  return FEMININE.has(name) ? `Prix de la ${name}` : `Prix du ${name}`
}
