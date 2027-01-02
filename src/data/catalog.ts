import heroBed from '../assets/images/hero-bed.png'
import carpenterHero from '../assets/images/carpenter-hero.png'
import salonSurMesure from '../assets/images/salon-sur-mesure.png'
import avatarCheikh from '../assets/images/avatar-cheikh.png'
import avatarMoussa from '../assets/images/avatar-moussa.png'
import avatarIbrahima from '../assets/images/avatar-ibrahima.png'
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
import prod13 from '../assets/images/prod-13-chambre-doree.webp'
import prod14 from '../assets/images/prod-14-chambre-blanche.webp'

import type {
  Artisan,
  ArtisanReview,
  CategoryId,
  FurnitureCategory,
  OrderItem,
  Product,
} from '../types'

export const HERO_IMAGE = heroBed
export const CARPENTER_HERO_IMAGE = carpenterHero
export const SALON_SUR_MESURE_IMAGE = salonSurMesure

export const CATEGORIES: CategoryId[] = [
  'Tout',
  'Lits',
  'Armoires',
  'Tables',
  'Salons',
  'Cuisines',
  'Portes',
  'Chambres',
]

/** Furniture categories a carpenter can publish in (the catalogue filters). */
export const FURNITURE_CATEGORIES: FurnitureCategory[] = [
  'Lits',
  'Armoires',
  'Tables',
  'Salons',
  'Cuisines',
  'Portes',
  'Chambres',
]

/** Name shown on a furniture card, from its category. */
export const CATEGORY_SINGULAR: Record<FurnitureCategory, string> = {
  Lits: 'Lit',
  Armoires: 'Armoire',
  Tables: 'Table',
  Salons: 'Salon',
  Cuisines: 'Cuisine',
  Portes: 'Porte',
  Chambres: 'Chambre',
}

export const DAKAR_NEIGHBORHOODS = [
  'Mermoz, Dakar',
  'Parc des HLM, Dakar',
  'Sacré-Cœur, Dakar',
  'Almadies, Dakar',
  'Liberté 6, Dakar',
  'Plateau, Dakar',
  'Yoff, Dakar',
  'Pikine, Dakar',
  'Rufisque, Dakar',
  'Guédiawaye, Dakar',
]

export const ARTISANS: Artisan[] = [
  {
    id: 'cheikh-ibra-seye',
    name: 'Cheikh Ibra Seye',
    city: 'Dakar',
    workshop: 'Atelier · Parc de Lambaye, Dakar',
    shortLocation: 'Parc de Lambaye',
    specialty: 'Menuiserie et mobilier sur mesure',
    experienceYears: 12,
    rating: 4.8,
    reviewCount: 12,
    verified: true,
    bio: 'Lits, armoires et tables en bois massif. Un atelier de proximité pour concevoir des meubles qui durent, selon votre espace et vos envies.',
    phone: '+221 77 412 38 90',
    avatar: avatarCheikh,
    slogan: 'Le bois et le geste juste.',
    tiktok: '@atelier.cheikhibra',
  },
  {
    id: 'moussa-fall',
    name: 'Moussa Fall',
    city: 'Pikine',
    workshop: 'Atelier · Pikine, Dakar',
    shortLocation: 'Pikine, Dakar',
    specialty: 'Tables, lits et mobilier de salon',
    experienceYears: 8,
    rating: 4.8,
    reviewCount: 19,
    verified: true,
    bio: 'Tables, tables basses et lits en bois massif. Un atelier à Pikine qui fabrique des meubles solides, livrés partout dans Dakar.',
    phone: '+221 78 524 19 40',
    avatar: avatarMoussa,
    slogan: 'Du bois solide pour toute la famille.',
    tiktok: '@atelier.moussafall',
  },
  {
    id: 'ibrahima-sarr',
    name: 'Ibrahima Sarr',
    city: 'Rufisque',
    workshop: 'Atelier · Rufisque, Dakar',
    shortLocation: 'Rufisque, Dakar',
    specialty: 'Salons, cuisines et lits sur mesure',
    experienceYears: 10,
    rating: 4.9,
    reviewCount: 24,
    verified: true,
    bio: 'Salons, cuisines et lits modernes fabriqués sur mesure à Rufisque. Un travail soigné, du premier croquis à la livraison.',
    phone: '+221 77 690 54 12',
    avatar: avatarIbrahima,
    slogan: 'Chaque pièce faite pour votre maison.',
    tiktok: '@atelier.ibrahimasarr',
  },
]

export const PRODUCTS: Product[] = [
  {
    id: 'chambre-bois-dore',
    couleurBois: 'bois-moyen',
    title: 'Chambre à coucher bois doré',
    category: 'Chambres',
    availability: 'sur-commande',
    leadTimeDays: 21,
    priceFcfa: 950000,
    artisanId: 'ibrahima-sarr',
    artisanName: 'Ibrahima Sarr',
    city: 'Rufisque',
    image: prod13,
    material: 'Bois massif verni',
    dimensions: 'Lit 160 × 200 cm + armoire 3 portes',
    description:
      'Chambre complète en bois verni et moulures dorées : lit à tête capitonnée, armoire 3 portes avec miroir, 2 chevets et banc.',
  },
  {
    id: 'chambre-blanche',
    couleurBois: 'blanc',
    title: 'Chambre à coucher blanche',
    category: 'Chambres',
    availability: 'sur-commande',
    leadTimeDays: 21,
    priceFcfa: 850000,
    artisanId: 'ibrahima-sarr',
    artisanName: 'Ibrahima Sarr',
    city: 'Rufisque',
    image: prod14,
    material: 'Bois laqué blanc',
    dimensions: 'Lit 160 × 200 cm + armoire 3 portes',
    description:
      'Chambre complète laquée blanche : lit à tête capitonnée, armoire 3 portes avec miroir et éclairage LED, coiffeuse et 2 chevets.',
    video: { src: '/videos/chambre-blanche.mp4', poster: '/videos/chambre-blanche.jpg', duree: '0:22' },
  },
  {
    id: 'lit-capitonne-gris',
    couleurBois: 'noir',
    title: 'Lit',
    category: 'Lits',
    availability: 'disponible',
    priceFcfa: 185000,
    artisanId: 'cheikh-ibra-seye',
    artisanName: 'Cheikh Ibra Seye',
    city: 'Dakar',
    image: prod01,
    material: 'Iroko massif',
    dimensions: '160 × 200 cm',
    description:
      'Lit deux places élégant à tête capitonnée et boutons décoratifs. Structure robuste livrée et montée à Dakar sous 48 h.',
  },
  {
    id: 'armoire-blanche-miroir',
    couleurBois: 'blanc',
    title: 'Armoire',
    category: 'Armoires',
    availability: 'sur-commande',
    leadTimeDays: 15,
    priceFcfa: 240000,
    artisanId: 'cheikh-ibra-seye',
    artisanName: 'Cheikh Ibra Seye',
    city: 'Dakar',
    image: prod02,
    material: 'Bois rouge massif',
    dimensions: '200 × 60 × 220 cm',
    description:
      'Grande armoire à 4 portes rainurées avec miroir central et aménagement intérieur modulable (penderie, étagères et tiroirs).',
  },
  {
    id: 'table-basse-verre',
    couleurBois: 'bois-fonce',
    title: 'Table',
    category: 'Tables',
    availability: 'disponible',
    priceFcfa: 145000,
    artisanId: 'moussa-fall',
    artisanName: 'Moussa Fall',
    city: 'Pikine',
    image: prod03,
    material: 'Verre trempé',
    dimensions: '120 × 65 × 45 cm',
    description:
      'Table basse sculpturale associant des pieds courbés finition noyer foncé et un double plateau en verre trempé.',
  },
  {
    id: 'salon-bois-beige',
    couleurBois: 'bois-moyen',
    title: 'Salon',
    category: 'Salons',
    availability: 'sur-commande',
    leadTimeDays: 15,
    priceFcfa: 350000,
    artisanId: 'ibrahima-sarr',
    artisanName: 'Ibrahima Sarr',
    city: 'Rufisque',
    image: prod04,
    material: 'Acajou',
    dimensions: 'Canapé 3 places + 2 fauteuils',
    description:
      'Salon complet chaleureux en bois massif avec coussins haute densité. Couleur de tissu personnalisable à la commande.',
  },
  {
    id: 'cuisine-moderne',
    couleurBois: 'noir',
    title: 'Cuisine',
    category: 'Cuisines',
    availability: 'sur-commande',
    leadTimeDays: 15,
    priceFcfa: 450000,
    artisanId: 'ibrahima-sarr',
    artisanName: 'Ibrahima Sarr',
    city: 'Rufisque',
    image: prod05,
    material: 'Bois massif',
    dimensions: '3 m de plan de travail',
    description:
      'Cuisine moderne aux lignes sobres avec niche lumineuse en bois, plan de travail résistant à la chaleur et quincaillerie douce.',
  },
  {
    id: 'porte-bois-sculptee',
    couleurBois: 'bois-fonce',
    title: 'Porte',
    category: 'Portes',
    availability: 'sur-commande',
    leadTimeDays: 15,
    priceFcfa: 120000,
    artisanId: 'cheikh-ibra-seye',
    artisanName: 'Cheikh Ibra Seye',
    city: 'Dakar',
    image: prod06,
    material: 'Bois rouge massif',
    dimensions: '90 × 210 cm',
    description:
      'Porte d’entrée sculptée à motifs géométriques en relief, conçue pour résister à l’humidité côtière. Serrure sécurité incluse.',
  },
  {
    id: 'lit-moderne-noir',
    couleurBois: 'noir',
    title: 'Lit moderne',
    category: 'Lits',
    availability: 'disponible',
    priceFcfa: 210000,
    artisanId: 'ibrahima-sarr',
    artisanName: 'Ibrahima Sarr',
    city: 'Rufisque',
    image: prod07,
    material: 'Bois massif',
    dimensions: '160 × 200 cm',
    description:
      'Lit contemporain king size à tête structurée avec finitions dorées discrètes. Grand confort et look hôtelier immédiat.',
  },
  {
    id: 'table-basse-ronde',
    couleurBois: 'bois-fonce',
    title: 'Table basse',
    category: 'Tables',
    availability: 'disponible',
    priceFcfa: 85000,
    artisanId: 'moussa-fall',
    artisanName: 'Moussa Fall',
    city: 'Pikine',
    image: prod08,
    material: 'Verre trempé',
    dimensions: '110 × 60 × 45 cm',
    description:
      'Table basse ronde compacte et lumineuse, idéale pour les petits salons, dotée d’une étagère inférieure pratique.',
  },
  {
    id: 'lit-blanc-design',
    couleurBois: 'blanc',
    title: 'Lit',
    category: 'Lits',
    availability: 'disponible',
    priceFcfa: 200000,
    artisanId: 'moussa-fall',
    artisanName: 'Moussa Fall',
    city: 'Pikine',
    image: prod09,
    material: 'Bois massif',
    dimensions: '140 × 190 cm',
    description:
      'Lit au design géométrique lumineux avec miroirs hexagonaux intégrés et sommier lattes en bois massif renforcé.',
  },
  {
    id: 'table-salle-manger',
    couleurBois: 'bois-clair',
    title: 'Table',
    category: 'Tables',
    availability: 'disponible',
    priceFcfa: 150000,
    artisanId: 'ibrahima-sarr',
    artisanName: 'Ibrahima Sarr',
    city: 'Rufisque',
    image: prod10,
    material: 'Iroko massif',
    dimensions: '160 × 90 × 75 cm',
    description:
      'Table de salle à manger ovale aux angles adoucis et pieds fuselés, parfaite pour accueillir famille et invités.',
  },
  {
    id: 'lit-bois-chevet',
    couleurBois: 'bois-moyen',
    title: 'Lit',
    category: 'Lits',
    availability: 'sur-commande',
    leadTimeDays: 15,
    priceFcfa: 240000,
    artisanId: 'cheikh-ibra-seye',
    artisanName: 'Cheikh Ibra Seye',
    city: 'Dakar',
    image: prod11,
    material: 'Iroko massif',
    dimensions: '180 × 200 cm',
    description:
      'Ensemble lit en bois chaleureux avec bandeau lumineux indirect intégré à la tête de lit et deux tables de chevet assorties.',
  },
  {
    id: 'armoire-bois-moderne',
    couleurBois: 'bois-moyen',
    title: 'Armoire',
    category: 'Armoires',
    availability: 'sur-commande',
    leadTimeDays: 15,
    priceFcfa: 240000,
    artisanId: 'moussa-fall',
    artisanName: 'Moussa Fall',
    city: 'Pikine',
    image: prod12,
    material: 'Bois massif',
    dimensions: '200 × 60 × 220 cm',
    description:
      'Armoire toute hauteur avec tiroirs inférieurs, colonnes fermées et niches ouvertes pour un rangement quotidien organisé.',
  },
]

/** Avis d'exemple de la maquette V2 (achats vérifiés), pour que les profils ne soient pas vides. */
export const ARTISAN_REVIEWS: ArtisanReview[] = [
  {
    id: 'rev-demo-1',
    artisanId: 'cheikh-ibra-seye',
    rating: 5,
    comment: 'Lit livré à la date prévue, finition très propre. Je recommande.',
    clientName: 'Aïssatou D.',
    furniture: 'Lit',
    date: '19 déc. 2026',
  },
  {
    id: 'rev-demo-2',
    artisanId: 'cheikh-ibra-seye',
    rating: 4,
    comment: 'Belle armoire, conforme à la photo. Livraison avec un jour de retard.',
    clientName: 'Moustapha N.',
    furniture: 'Armoire',
    date: '2 déc. 2026',
  },
  {
    id: 'rev-demo-3',
    artisanId: 'cheikh-ibra-seye',
    rating: 5,
    comment: 'Le paiement sécurisé m’a rassurée, et la table est solide.',
    clientName: 'Fatou S.',
    furniture: 'Table',
    date: '2 nov. 2026',
  },
  {
    id: 'rev-demo-4',
    artisanId: 'moussa-fall',
    rating: 5,
    comment: 'Table très solide, livrée à la date prévue.',
    clientName: 'Aïssatou D.',
    furniture: 'Table',
    date: '19 déc. 2026',
  },
  {
    id: 'rev-demo-5',
    artisanId: 'moussa-fall',
    rating: 4,
    comment: 'Beau lit, bien fini. Livraison rapide.',
    clientName: 'Moustapha N.',
    furniture: 'Lit',
    date: '2 déc. 2026',
  },
  {
    id: 'rev-demo-6',
    artisanId: 'moussa-fall',
    rating: 5,
    comment: 'La table basse est exactement comme sur la photo.',
    clientName: 'Fatou S.',
    furniture: 'Table basse',
    date: '2 nov. 2026',
  },
  {
    id: 'rev-demo-7',
    artisanId: 'ibrahima-sarr',
    rating: 5,
    comment: 'Mon salon est magnifique, très bonnes finitions.',
    clientName: 'Aïssatou D.',
    furniture: 'Salon',
    date: '19 déc. 2026',
  },
  {
    id: 'rev-demo-8',
    artisanId: 'ibrahima-sarr',
    rating: 4,
    comment: 'Cuisine livrée avec quelques jours de retard, mais très belle.',
    clientName: 'Moustapha N.',
    furniture: 'Cuisine',
    date: '2 déc. 2026',
  },
  {
    id: 'rev-demo-9',
    artisanId: 'ibrahima-sarr',
    rating: 5,
    comment: 'Lit moderne confortable, je recommande.',
    clientName: 'Fatou S.',
    furniture: 'Lit moderne',
    date: '2 nov. 2026',
  },
]

export const INITIAL_ORDERS: OrderItem[] = [
  {
    id: 'SM-2419',
    date: '16 déc. 2026',
    title: 'Salon sur mesure',
    artisanId: 'cheikh-ibra-seye',
    artisanName: 'Cheikh Ibra Seye',
    artisanLocation: 'Parc de Lambaye',
    artisanRating: 4.8,
    artisanReviews: 12,
    artisanAvatar: avatarCheikh,
    city: 'Dakar',
    totalPriceFcfa: 350000,
    paidAmountFcfa: 0,
    leadTimeDays: 21,
    paymentMethod: 'Sur devis',
    status: 'devis-recu',
    type: 'sur-mesure',
    image: salonSurMesure,
    isNew: true,
    customerMessage: 'Pouvez-vous fabriquer un salon comme celui-ci ?',
    artisanMessage:
      'Bonjour Dior, je peux fabriquer ce salon en bois de vène, avec un canapé 3 places, deux fauteuils et une table basse. Tissu beige au choix.',
    deliveryAddress: {
      fullName: 'Dior Ndiaye',
      phone: '77 000 00 01',
      neighborhood: 'Mermoz, Dakar',
      landmark: 'Près de la pharmacie, 2e rue à gauche',
    },
  },
  {
    id: 'SM-2415',
    date: 'Lundi 14 déc.',
    title: 'Armoire · sur commande',
    artisanId: 'cheikh-ibra-seye',
    artisanName: 'Cheikh Ibra Seye',
    artisanLocation: 'Parc de Lambaye',
    artisanRating: 4.8,
    artisanReviews: 12,
    artisanAvatar: avatarCheikh,
    city: 'Dakar',
    totalPriceFcfa: 240000,
    paidAmountFcfa: 120000,
    leadTimeDays: 15,
    paymentMethod: 'Wave',
    status: 'prete-payer-reste',
    type: 'sur-commande',
    image: prod02,
    deliveryCode: '4827',
    deliveryAddress: {
      fullName: 'Fatou Sarr',
      phone: '77 000 00 05',
      neighborhood: 'Parc des HLM, Dakar',
      landmark: 'Immeuble B, 2e étage',
    },
  },
  {
    id: 'SM-2412',
    date: '10 déc. 2026',
    title: 'Lit',
    artisanId: 'cheikh-ibra-seye',
    artisanName: 'Cheikh Ibra Seye',
    artisanLocation: 'Parc de Lambaye',
    artisanRating: 4.8,
    artisanReviews: 12,
    artisanAvatar: avatarCheikh,
    city: 'Dakar',
    totalPriceFcfa: 185000,
    paidAmountFcfa: 185000,
    paymentMethod: 'Wave',
    status: 'en-livraison',
    type: 'disponible',
    image: prod01,
    deliveryCode: '4827',
    deliveryAddress: {
      fullName: 'Aïssatou Diallo',
      phone: '77 000 00 02',
      neighborhood: 'Mermoz, Dakar',
      landmark: 'Près de la pharmacie, 2e rue à gauche',
    },
  },
]

export const CARPENTER_SALES = [
  {
    id: 'sale-1',
    item: 'Lit',
    client: 'Aïssatou D.',
    priceFcfa: 185000,
    commissionFcfa: 18500,
    netFcfa: 166500,
    status: 'Livré · payé' as const,
  },
  {
    id: 'sale-2',
    item: 'Table',
    client: 'Fatou S.',
    priceFcfa: 145000,
    commissionFcfa: 14500,
    netFcfa: 130500,
    status: 'Livré · payé' as const,
  },
  {
    id: 'sale-3',
    item: 'Armoire',
    client: 'Moustapha N.',
    priceFcfa: 240000,
    commissionFcfa: 24000,
    netFcfa: 216000,
    status: 'En fabrication' as const,
  },
]

export function formatFcfa(amount: number): string {
  return `${amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} FCFA`
}

export const PRICE_ON_QUOTE_LABEL = 'Prix sur devis'

/** "185 000 FCFA", or "Prix sur devis" for furniture without a fixed price. */
export function formatProductPrice(product: Pick<Product, 'priceFcfa' | 'priceOnQuote'>): string {
  return product.priceOnQuote ? PRICE_ON_QUOTE_LABEL : formatFcfa(product.priceFcfa)
}

export function formatCodeSpaced(code: string): string {
  return code.split('').join(' ')
}
