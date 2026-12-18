export type CategoryId =
  | 'Tout'
  | 'Lits'
  | 'Armoires'
  | 'Tables'
  | 'Salons'
  | 'Cuisines'
  | 'Portes'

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
}

export interface Product {
  id: string
  title: string
  category: Exclude<CategoryId, 'Tout'>
  availability: AvailabilityType
  leadTimeDays?: number
  priceFcfa: number
  artisanId: string
  artisanName: string
  city: string
  image: string
  material: string
  dimensions: string
  description: string
}

export type OrderStatus =
  | 'devis-en-attente'
  | 'devis-recu'
  | 'en-fabrication'
  | 'prete-payer-reste'
  | 'en-livraison'
  | 'livree'
  | 'probleme-signale'

export interface DeliveryAddress {
  fullName: string
  phone: string
  neighborhood: string
  landmark: string
}

export interface OrderItem {
  id: string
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
}
