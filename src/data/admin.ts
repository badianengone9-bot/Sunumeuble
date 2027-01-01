import type { FurnitureCategory } from '../types'
import salonSurMesure from '../assets/images/salon-sur-mesure.png'
import prod01 from '../assets/images/prod-01-lit-gris.webp'
import prod02 from '../assets/images/prod-02-armoire-blanche.png'
import prod03 from '../assets/images/prod-03-table-verre.webp'
import prod04 from '../assets/images/prod-04-salon-bois.webp'
import prod05 from '../assets/images/prod-05-cuisine-moderne.webp'
import prod06 from '../assets/images/prod-06-porte-sculptee.webp'
import prod07 from '../assets/images/prod-07-lit-moderne.webp'
import prod08 from '../assets/images/prod-08-table-ronde.webp'
import prod09 from '../assets/images/prod-09-lit-blanc.webp'
import prod10 from '../assets/images/prod-10-table-salle-manger.png'
import prod11 from '../assets/images/prod-11-lit-bois.webp'
import prod12 from '../assets/images/prod-12-armoire-bois.webp'

/* ---------- Types ---------- */

export type PayMethod = 'Wave' | 'Orange Money'
export type FurnitureType = 'sur-commande' | 'deja-fabrique'

export type AdminOrderStatus =
  | 'payee'
  | 'en-fabrication'
  | 'en-livraison'
  | 'livree'
  | 'probleme'
  | 'remboursee'

export interface AdminSms {
  text: string
  at: string
}

export interface AdminOrder {
  id: string
  furniture: string
  image: string
  artisanId: string
  client: string
  clientPhone: string
  address: string
  type: FurnitureType
  price: number
  /** Deposit asked at order time (sur commande). Absent = paid in full. */
  deposit?: number
  /** Money received from the client so far. */
  paid: number
  method: PayMethod
  paidAt: string
  status: AdminOrderStatus
  readyBy?: string
  deliveredAt?: string
  payoutAt?: string
  refundedAt?: string
  /** Last activity, used to sort the lists. */
  updatedAt: string
  sms: AdminSms[]
  /** Sur commande: the furniture is ready, the rest is asked to the client. */
  ready?: boolean
  /** 'client': an order placed on the public site (Mes commandes). */
  source?: 'client' | 'demo'
}

export type CarpenterStatus = 'verifie' | 'a-verifier' | 'complement'

export interface AdminCarpenter {
  id: string
  name: string
  area: string
  phone: string
  payoutMethod: PayMethod
  publications: number
  sales: number
  status: CarpenterStatus
  phoneVerified: boolean
  specialty?: string
  experienceYears?: number
  /** Message sent with « Demander un complément ». */
  request?: string
}

export type ReportStatus = 'ouvert' | 'en-cours' | 'resolu'
export type ReportDecision = 'reparation' | 'echange' | 'remboursement'

export interface AdminReport {
  id: string
  orderId: string
  /** « Le meuble est abîmé » */
  problem: string
  /** « Lit abîmé », used on the dashboard. */
  short: string
  message: string
  photo?: string
  createdAt: string
  status: ReportStatus
  decision?: ReportDecision
  decisionMessage?: string
  resolvedAt?: string
  /** 'client': reported from the public site (Mes commandes). */
  source?: 'client' | 'demo'
}

export type PubStatus = 'a-examiner' | 'signalee' | 'en-ligne' | 'masquee'

export interface AdminPub {
  id: string
  /** Category name shown on cards: « Buffet » */
  title: string
  /** Full name: « Buffet Sine » */
  name: string
  image: string
  category: FurnitureCategory
  artisanId: string
  artisanName: string
  type: FurnitureType
  leadDays?: number
  price: number | null
  photos: number
  submittedAt: string
  status: PubStatus
  reportReason?: string
  /** 'site': a listing of the public catalogue (moderated, not stored here). */
  source?: 'site' | 'demo'
}

/* ---------- Helpers ---------- */

export const COMMISSION_RATE = 0.1

export function formatF(amount: number): string {
  return `${Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} F`
}

export function commissionOf(order: AdminOrder): number {
  return Math.round(order.price * COMMISSION_RATE)
}

export function payoutOf(order: AdminOrder): number {
  return order.price - commissionOf(order)
}

/** Money held by the platform until delivery (or a decision). */
export function blockedOf(order: AdminOrder): number {
  if (order.status === 'remboursee' || order.status === 'livree') return 0
  return order.paid
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '').slice(-9)
  return `${digits.slice(0, 2)} ••• ${digits.slice(-2)}`
}

/* ---------- Seed ---------- */

export const ADMIN_CARPENTERS: AdminCarpenter[] = [
  {
    id: 'cheikh-ibra-seye',
    name: 'Cheikh Ibra Seye',
    area: 'Parc de Lambaye',
    phone: '77 412 38 12',
    payoutMethod: 'Wave',
    publications: 24,
    sales: 6,
    status: 'verifie',
    phoneVerified: true,
  },
  {
    id: 'moussa-fall',
    name: 'Moussa Fall',
    area: 'Pikine',
    phone: '78 524 19 40',
    payoutMethod: 'Orange Money',
    publications: 12,
    sales: 4,
    status: 'verifie',
    phoneVerified: true,
  },
  {
    id: 'ibrahima-sarr',
    name: 'Ibrahima Sarr',
    area: 'Rufisque',
    phone: '76 690 54 88',
    payoutMethod: 'Wave',
    publications: 9,
    sales: 3,
    status: 'verifie',
    phoneVerified: true,
  },
  {
    id: 'fatou-diouf',
    name: 'Fatou Diouf',
    area: 'Guédiawaye',
    phone: '77 318 42 63',
    payoutMethod: 'Wave',
    publications: 2,
    sales: 0,
    status: 'a-verifier',
    phoneVerified: true,
    specialty: 'Buffets et rangements',
    experienceYears: 6,
  },
]

type OrderSeed = Omit<AdminOrder, 'sms'> & { sms?: AdminSms[] }

const ORDER_SEED: OrderSeed[] = [
  {
    id: 'SM-2421',
    furniture: 'Lit',
    image: prod01,
    artisanId: 'ibrahima-sarr',
    client: 'Awa Sy',
    clientPhone: '77 000 00 08',
    address: 'Sacré-Cœur 3 · Villa 41',
    type: 'deja-fabrique',
    price: 200000,
    paid: 200000,
    method: 'Wave',
    paidAt: '2026-12-13T10:15:00',
    deliveredAt: '2026-12-16T11:00:00',
    status: 'probleme',
    updatedAt: '2026-12-16T18:40:00',
  },
  {
    id: 'SM-2420',
    furniture: 'Table',
    image: prod03,
    artisanId: 'moussa-fall',
    client: 'Moustapha Ndiaye',
    clientPhone: '77 000 00 07',
    address: 'Grand Yoff · Rue GY-112',
    type: 'deja-fabrique',
    price: 145000,
    paid: 145000,
    method: 'Orange Money',
    paidAt: '2026-12-15T09:20:00',
    status: 'en-livraison',
    updatedAt: '2026-12-15T16:00:00',
  },
  {
    id: 'SM-2418',
    furniture: 'Salon sur mesure',
    image: salonSurMesure,
    artisanId: 'cheikh-ibra-seye',
    client: 'Dior Ndiaye',
    clientPhone: '77 000 00 06',
    address: 'Point E · Rue 4',
    type: 'sur-commande',
    price: 350000,
    deposit: 175000,
    paid: 175000,
    method: 'Wave',
    paidAt: '2026-12-13T15:30:00',
    readyBy: '2027-01-08T12:00:00',
    status: 'en-fabrication',
    updatedAt: '2026-12-13T15:30:00',
  },
  {
    id: 'SM-2409',
    furniture: 'Table basse',
    image: prod08,
    artisanId: 'moussa-fall',
    client: 'Khady Ba',
    clientPhone: '77 000 00 03',
    address: 'Liberté 6 · Villa 210',
    type: 'deja-fabrique',
    price: 85000,
    paid: 85000,
    method: 'Orange Money',
    paidAt: '2026-12-06T14:00:00',
    deliveredAt: '2026-12-11T10:00:00',
    payoutAt: '2026-12-12T09:00:00',
    status: 'livree',
    updatedAt: '2026-12-12T09:00:00',
  },
  // Paid, waiting for the carpenter to start.
  {
    id: 'SM-2414',
    furniture: 'Porte',
    image: prod06,
    artisanId: 'cheikh-ibra-seye',
    client: 'Babacar Ndoye',
    clientPhone: '77 000 00 11',
    address: 'Ouakam · Cité Avion',
    type: 'deja-fabrique',
    price: 150000,
    paid: 150000,
    method: 'Wave',
    paidAt: '2026-12-11T18:00:00',
    status: 'payee',
    updatedAt: '2026-12-11T18:00:00',
  },
  {
    id: 'SM-2413',
    furniture: 'Cuisine',
    image: prod05,
    artisanId: 'moussa-fall',
    client: 'Ndeye Fall',
    clientPhone: '77 000 00 12',
    address: 'Pikine · Tally Boumack',
    type: 'sur-commande',
    price: 650000,
    deposit: 325000,
    paid: 325000,
    method: 'Orange Money',
    paidAt: '2026-12-10T12:30:00',
    status: 'payee',
    updatedAt: '2026-12-10T12:30:00',
  },
  {
    id: 'SM-2411',
    furniture: 'Table',
    image: prod10,
    artisanId: 'ibrahima-sarr',
    client: 'Pape Sow',
    clientPhone: '77 000 00 13',
    address: 'Rufisque · Keury Kao',
    type: 'deja-fabrique',
    price: 160000,
    paid: 160000,
    method: 'Wave',
    paidAt: '2026-12-10T09:45:00',
    status: 'payee',
    updatedAt: '2026-12-10T09:45:00',
  },
  // In production.
  {
    id: 'SM-2416',
    furniture: 'Lit',
    image: prod11,
    artisanId: 'ibrahima-sarr',
    client: 'Coumba Gueye',
    clientPhone: '77 000 00 14',
    address: 'Bargny · Quartier Ndiobène',
    type: 'sur-commande',
    price: 210000,
    deposit: 105000,
    paid: 105000,
    method: 'Wave',
    paidAt: '2026-12-09T16:10:00',
    readyBy: '2026-12-24T12:00:00',
    status: 'en-fabrication',
    updatedAt: '2026-12-09T16:10:00',
  },
  {
    id: 'SM-2410',
    furniture: 'Armoire',
    image: prod12,
    artisanId: 'moussa-fall',
    client: 'Seynabou Diagne',
    clientPhone: '77 000 00 15',
    address: 'Thiaroye · Rue 10',
    type: 'sur-commande',
    price: 230000,
    deposit: 115000,
    paid: 115000,
    method: 'Orange Money',
    paidAt: '2026-12-07T10:00:00',
    readyBy: '2026-12-26T12:00:00',
    status: 'en-fabrication',
    updatedAt: '2026-12-07T10:00:00',
  },
  {
    id: 'SM-2398',
    furniture: 'Table',
    image: prod03,
    artisanId: 'moussa-fall',
    client: 'Ousmane Diop',
    clientPhone: '77 000 00 16',
    address: 'Guédiawaye · Golf Sud',
    type: 'deja-fabrique',
    price: 130000,
    paid: 130000,
    method: 'Orange Money',
    paidAt: '2026-12-04T11:00:00',
    status: 'en-livraison',
    updatedAt: '2026-12-12T10:30:00',
  },
  // Delivered and paid out.
  ...(
    [
      ['SM-2408', 'Lit', prod09, 'cheikh-ibra-seye', 'Mamadou Ba', 175000, '2026-12-03', '2026-12-08', '2026-12-09'],
      ['SM-2407', 'Salon', prod04, 'ibrahima-sarr', 'Astou Mbaye', 420000, '2026-12-02', '2026-12-07', '2026-12-08'],
      ['SM-2406', 'Table', prod10, 'cheikh-ibra-seye', 'Ousseynou Faye', 140000, '2026-12-02', '2026-12-05', '2026-12-06'],
      ['SM-2405', 'Lit', prod07, 'moussa-fall', 'Rokhaya Diop', 190000, '2026-12-01', '2026-12-04', '2026-12-05'],
      ['SM-2404', 'Porte', prod06, 'ibrahima-sarr', 'Malick Sy', 95000, '2026-12-01', '2026-12-03', '2026-12-04'],
      ['SM-2403', 'Armoire', prod12, 'cheikh-ibra-seye', 'Bineta Sall', 220000, '2026-12-01', '2026-12-02', '2026-12-03'],
    ] as const
  ).map(
    ([id, furniture, image, artisanId, client, price, paid, delivered, payout], i): OrderSeed => ({
      id,
      furniture,
      image,
      artisanId,
      client,
      clientPhone: `77 000 00 ${20 + i}`,
      address: 'Dakar',
      type: 'deja-fabrique',
      price,
      paid: price,
      method: i % 2 === 0 ? 'Wave' : 'Orange Money',
      paidAt: `${paid}T10:00:00`,
      deliveredAt: `${delivered}T15:00:00`,
      payoutAt: `${payout}T09:00:00`,
      status: 'livree',
      updatedAt: `${payout}T09:00:00`,
    }),
  ),
  {
    id: 'SM-2377',
    furniture: 'Commode',
    image: prod09,
    artisanId: 'ibrahima-sarr',
    client: 'Mariama Kane',
    clientPhone: '77 000 00 09',
    address: 'Rufisque · Colobane',
    type: 'deja-fabrique',
    price: 110000,
    paid: 110000,
    method: 'Wave',
    paidAt: '2026-11-26T10:00:00',
    deliveredAt: '2026-12-01T16:00:00',
    refundedAt: '2026-12-03T10:00:00',
    status: 'remboursee',
    updatedAt: '2026-12-03T10:00:00',
  },
]

export const ADMIN_ORDERS: AdminOrder[] = ORDER_SEED.map((o) => ({ ...o, sms: o.sms ?? [] }))

export const ADMIN_REPORTS: AdminReport[] = [
  {
    id: 'SG-0318',
    orderId: 'SM-2421',
    problem: 'Le meuble est abîmé',
    short: 'Lit abîmé',
    message: 'Un pied du lit est fissuré et le bois est rayé sur le côté.',
    photo: prod01,
    createdAt: '2026-12-16T18:40:00',
    status: 'ouvert',
  },
  {
    id: 'SG-0312',
    orderId: 'SM-2398',
    problem: 'Pas reçu le meuble',
    short: 'Table non reçue',
    message: 'La livraison était prévue le 10 déc., je n’ai toujours rien reçu.',
    createdAt: '2026-12-12T10:30:00',
    status: 'en-cours',
  },
  {
    id: 'SG-0301',
    orderId: 'SM-2377',
    problem: 'Ne ressemble pas à la photo',
    short: 'Commode différente',
    message: 'La couleur et les poignées ne sont pas celles de la photo.',
    createdAt: '2026-12-02T09:15:00',
    status: 'resolu',
    decision: 'remboursement',
    decisionMessage: 'La commode sera remboursée sur Wave sous 24 heures.',
    resolvedAt: '2026-12-03T10:00:00',
  },
]

export const ADMIN_PUBS: AdminPub[] = [
  {
    id: 'pub-buffet-sine',
    title: 'Buffet',
    name: 'Buffet Sine',
    image: prod12,
    category: 'Armoires',
    artisanId: 'fatou-diouf',
    artisanName: 'Fatou Diouf',
    type: 'deja-fabrique',
    price: 160000,
    photos: 3,
    submittedAt: '2026-12-21T08:40:00',
    status: 'a-examiner',
  },
  {
    id: 'pub-table-basse-ndar',
    title: 'Table basse',
    name: 'Table basse Ndar',
    image: prod08,
    category: 'Tables',
    artisanId: 'moussa-fall',
    artisanName: 'Moussa Fall',
    type: 'deja-fabrique',
    price: 85000,
    photos: 2,
    submittedAt: '2026-12-20T17:10:00',
    status: 'a-examiner',
  },
  {
    id: 'pub-armoire-saloum',
    title: 'Armoire',
    name: 'Armoire Saloum',
    image: prod02,
    category: 'Armoires',
    artisanId: 'ibrahima-sarr',
    artisanName: 'Ibrahima Sarr',
    type: 'sur-commande',
    leadDays: 15,
    price: 230000,
    photos: 4,
    submittedAt: '2026-12-05T10:00:00',
    status: 'signalee',
    reportReason: 'Un client indique que les photos ne correspondent pas au meuble livré.',
  },
  {
    id: 'pub-lit-teranga',
    title: 'Lit',
    name: 'Lit Teranga',
    image: prod09,
    category: 'Lits',
    artisanId: 'cheikh-ibra-seye',
    artisanName: 'Cheikh Ibra Seye',
    type: 'deja-fabrique',
    price: 175000,
    photos: 1,
    submittedAt: '2026-11-12T10:00:00',
    status: 'masquee',
  },
  {
    id: 'pub-porte-casamance',
    title: 'Porte',
    name: 'Porte Casamance',
    image: prod06,
    category: 'Portes',
    artisanId: 'moussa-fall',
    artisanName: 'Moussa Fall',
    type: 'sur-commande',
    leadDays: 10,
    price: 120000,
    photos: 2,
    submittedAt: '2026-11-08T10:00:00',
    status: 'masquee',
  },
  {
    id: 'pub-table-joal',
    title: 'Table',
    name: 'Table Joal',
    image: prod10,
    category: 'Tables',
    artisanId: 'ibrahima-sarr',
    artisanName: 'Ibrahima Sarr',
    type: 'deja-fabrique',
    price: 150000,
    photos: 1,
    submittedAt: '2026-11-03T10:00:00',
    status: 'masquee',
  },
]

/** Seeded and bundled images change between builds: point them back at the current asset. */
export const SEED_IMAGES: Record<string, string> = Object.fromEntries([
  ...ADMIN_ORDERS.map((o) => [o.id, o.image]),
  ...ADMIN_PUBS.map((p) => [p.id, p.image]),
  ...ADMIN_REPORTS.filter((r) => r.photo).map((r) => [r.id, r.photo as string]),
])
