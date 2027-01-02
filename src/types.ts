export type CategoryId =
  | 'Tout'
  | 'Lits'
  | 'Armoires'
  | 'Tables'
  | 'Salons'
  | 'Cuisines'
  | 'Portes'
  | 'Chambres'

export type FurnitureCategory = Exclude<CategoryId, 'Tout'>

export type AvailabilityType = 'disponible' | 'sur-commande'

export interface Artisan {
  id: string
  name: string
  city: string
  workshop: string
  shortLocation: string
  specialty: string
  experienceYears: number
  rating: number
  reviewCount: number
  verified: boolean
  bio: string
  phone: string
  avatar: string
  /** Phrase d'accroche du profil (maquette V2). */
  slogan?: string
  /** Compte TikTok de l'atelier, affiché sans lien. */
  tiktok?: string
  /** Grande photo de l'atelier pour le profil. */
  portrait?: string
}

/** A client's review, shown on the carpenter's profile. */
export interface ArtisanReview {
  id: string
  artisanId: string
  /** 1 to 5. */
  rating: number
  comment: string
  /** Client's first name. */
  clientName: string
  /** Furniture bought: « Lit », « Armoire »… */
  furniture: string
  /** « 12 déc. 2026 » */
  date: string
}

export interface Product {
  id: string
  title: string
  category: FurnitureCategory
  availability: AvailabilityType
  leadTimeDays?: number
  /** Ignored when `priceOnQuote` is true. */
  priceFcfa: number
  /** "Prix sur devis": no fixed price, the client asks for a quote. */
  priceOnQuote?: boolean
  artisanId: string
  artisanName: string
  city: string
  image: string
  material: string
  dimensions: string
  description: string
  /** Teinte dominante, pour le filtre « Couleur du bois » de la boutique. */
  couleurBois?: CouleurBois
  /** Vidéo du meuble filmée par le menuisier (dans /public/videos). */
  video?: { src: string; poster: string; duree: string }
}

export type CouleurBois = 'bois-clair' | 'bois-moyen' | 'bois-fonce' | 'blanc' | 'noir'

export type OrderStatus =
  | 'devis-en-attente'
  | 'devis-recu'
  | 'en-fabrication'
  | 'prete-payer-reste'
  | 'en-livraison'
  | 'livree'
  | 'probleme-signale'
  | 'remboursee'

export interface DeliveryAddress {
  fullName: string
  phone: string
  neighborhood: string
  landmark: string
}

export interface OrderReview {
  /** Overall rating, 1 to 5. */
  rating: number
  comment: string
  date: string
}

/** Decision of the SUNU MEUBLE team on a reported problem. */
export interface ProblemDecision {
  decision: 'reparation' | 'echange' | 'remboursement'
  message: string
  /** ISO date-time. */
  date: string
}

export interface OrderItem {
  id: string
  /** Numéro de la commande (un paiement) qui regroupe plusieurs meubles. */
  commandeId?: string
  /** Owner (client account). No owner: the demonstration client's order. */
  clientId?: string
  date: string
  title: string
  artisanId?: string
  artisanName: string
  artisanLocation?: string
  artisanRating?: number
  artisanReviews?: number
  artisanAvatar?: string
  city: string
  totalPriceFcfa: number | null
  paidAmountFcfa: number
  leadTimeDays?: number
  paymentMethod: 'Wave' | 'Orange Money' | 'Sur devis'
  status: OrderStatus
  type: 'disponible' | 'sur-commande' | 'sur-mesure'
  image?: string
  deliveryCode?: string
  isNew?: boolean
  artisanMessage?: string
  customerMessage?: string
  deliveryAddress: DeliveryAddress
  problemSummary?: string
  /** ISO date-time at which the client confirmed receiving the furniture. */
  deliveredAt?: string
  /** ISO date-time of the first payment. */
  paidAt?: string
  /** ISO date-time and photo of the problem report. */
  problemAt?: string
  problemPhoto?: string
  problemDecision?: ProblemDecision
  refundedAt?: string
  review?: OrderReview
}
