import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { ARTISANS, ARTISAN_REVIEWS, PRODUCTS } from '../data/catalog'
import { supabase } from '../lib/supabase'
import { useAdmin } from './AdminContext'
import { useOrders } from './OrdersContext'
import type { AdminCarpenter, AdminPub, PubStatus } from '../data/admin'
import type { Artisan, ArtisanReview, AvailabilityType, FurnitureCategory, Product } from '../types'

/** A furniture listing managed from the carpenter's workspace. */
export interface WorkshopPub {
  id: string
  title: string
  category: FurnitureCategory
  availability: AvailabilityType
  /** null = "Prix sur devis". */
  priceFcfa: number | null
  /** Cover photo (first of `images`). */
  image: string
  images: string[]
  visible: boolean
}

/** The demo workspace belongs to this carpenter. */
export const WORKSHOP_ARTISAN = ARTISANS[0]

const STORAGE_KEY = 'sunu-meuble:publications:v1'
const TABLE = 'publications'
const BUCKET = 'publications'

function fromProduct(product: Product): WorkshopPub {
  return {
    id: product.id,
    title: product.title,
    category: product.category,
    availability: product.availability,
    priceFcfa: product.priceOnQuote ? null : product.priceFcfa,
    image: product.image,
    images: [product.image],
    visible: true,
  }
}

// Les deux meubles publiés par l'atelier de démonstration (Cheikh Ibra Seye).
const INITIAL_PUBS: WorkshopPub[] = ['lit-capitonne-gris', 'armoire-blanche-miroir'].map((id) =>
  fromProduct(PRODUCTS.find((p) => p.id === id)!),
)
/** Catalogue items the workspace manages: hiding or deleting them hides them everywhere. */
const MANAGED_CATALOG_IDS = new Set(INITIAL_PUBS.map((p) => p.id))

/** Uploaded photos: data URLs (not yet sent) or Supabase Storage URLs. */
const isUploaded = (url: string) => url.startsWith('data:') || /^https?:/.test(url)

/**
 * Bundled image URLs change from build to build, so saved catalogue photos are
 * pointed back at the current asset. Uploaded photos are kept as they are.
 */
function refreshPhotos(pub: WorkshopPub): WorkshopPub {
  const product = PRODUCTS.find((p) => p.id === pub.id)
  const fix = (url: string) =>
    isUploaded(url) || !product ? url : product.image
  const images = pub.images.map(fix).filter((url) => !url.startsWith('blob:'))
  return { ...pub, images, image: images[0] ?? fix(pub.image) }
}

function loadPubs(): WorkshopPub[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return INITIAL_PUBS
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as WorkshopPub[]).map(refreshPhotos) : INITIAL_PUBS
  } catch {
    return INITIAL_PUBS
  }
}

/* ---------- Supabase ---------- */

interface PubRow {
  id: string
  artisan_id: string
  title: string
  category: FurnitureCategory
  availability: AvailabilityType
  price_fcfa: number | null
  images: string[]
  visible: boolean
}

function toRow(pub: WorkshopPub): PubRow {
  return {
    id: pub.id,
    artisan_id: WORKSHOP_ARTISAN.id,
    title: pub.title,
    category: pub.category,
    availability: pub.availability,
    price_fcfa: pub.priceFcfa,
    images: pub.images,
    visible: pub.visible,
  }
}

function fromRow(row: PubRow): WorkshopPub {
  return refreshPhotos({
    id: row.id,
    title: row.title,
    category: row.category,
    availability: row.availability,
    priceFcfa: row.price_fcfa,
    image: row.images[0] ?? '',
    images: row.images,
    visible: row.visible,
  })
}

/** Sends the photos still held as data URLs to Storage and returns their public URLs. */
async function uploadPhotos(pubId: string, images: string[]): Promise<string[]> {
  if (!supabase) return images
  const client = supabase
  return Promise.all(
    images.map(async (url, i) => {
      if (!url.startsWith('data:')) return url
      const blob = await (await fetch(url)).blob()
      const ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg'
      const path = `${WORKSHOP_ARTISAN.id}/${pubId}/${Date.now()}-${i}.${ext}`
      const { error } = await client.storage
        .from(BUCKET)
        .upload(path, blob, { contentType: blob.type, upsert: false })
      if (error) throw error
      return client.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
    }),
  )
}

/** Storage path of one of our uploaded photos, or null for other URLs. */
function storagePath(url: string): string | null {
  const marker = `/storage/v1/object/public/${BUCKET}/`
  const at = url.indexOf(marker)
  return at === -1 ? null : decodeURIComponent(url.slice(at + marker.length))
}

async function removePhotos(urls: string[]) {
  if (!supabase) return
  const paths = urls.map(storagePath).filter((p): p is string => p !== null)
  if (paths.length) await supabase.storage.from(BUCKET).remove(paths)
}

/** How a workspace listing shows in the catalogue. */
function toProduct(pub: WorkshopPub, base?: Product): Product {
  const artisan = WORKSHOP_ARTISAN
  return {
    material: base?.material ?? 'À préciser avec le menuisier',
    dimensions: base?.dimensions ?? 'Sur demande',
    description:
      base?.description ??
      `Réalisation de l’atelier de ${artisan.name}. Contactez le menuisier pour les détails.`,
    city: base?.city ?? artisan.city,
    id: pub.id,
    title: pub.title,
    category: pub.category,
    availability: pub.availability,
    leadTimeDays:
      pub.availability === 'sur-commande' ? (base?.leadTimeDays ?? 15) : undefined,
    priceFcfa: pub.priceFcfa ?? 0,
    priceOnQuote: pub.priceFcfa === null,
    artisanId: artisan.id,
    artisanName: artisan.name,
    image: pub.image,
  }
}

/** Listing of another workshop, approved in the back office. */
function demoToProduct(pub: AdminPub, artisan: Artisan): Product {
  return {
    id: pub.id,
    title: pub.title,
    category: pub.category,
    availability: pub.type === 'sur-commande' ? 'sur-commande' : 'disponible',
    leadTimeDays: pub.type === 'sur-commande' ? (pub.leadDays ?? 15) : undefined,
    priceFcfa: pub.price ?? 0,
    priceOnQuote: pub.price === null,
    artisanId: artisan.id,
    artisanName: artisan.name,
    city: artisan.city,
    image: pub.image,
    material: 'À préciser avec le menuisier',
    dimensions: 'Sur demande',
    description: `${pub.name}, réalisé par l’atelier de ${artisan.name}. Contactez le menuisier pour les détails.`,
  }
}

/** Initials on a warm background, for workshops without a photo yet. */
function initialsAvatar(name: string): string {
  const initials = name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><rect width="160" height="160" fill="#F3E9DC"/><text x="80" y="80" dy=".35em" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="58" font-weight="700" fill="#A5601A">${initials}</text></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

/** A carpenter validated in the back office, as shown on the public site. */
function toArtisan(c: AdminCarpenter): Artisan {
  return {
    id: c.id,
    name: c.name,
    city: 'Dakar',
    workshop: `Atelier ${c.name}`,
    shortLocation: `${c.area}, Dakar`,
    specialty: c.specialty ?? 'Menuiserie',
    experienceYears: c.experienceYears ?? 1,
    rating: 0,
    reviewCount: 0,
    verified: true,
    bio: `Atelier de menuiserie à ${c.area}, vérifié par l’équipe SUNU MEUBLE.`,
    phone: `+221 ${c.phone}`,
    avatar: initialsAvatar(c.name),
  }
}

const isCatalogueProduct = (id: string) => PRODUCTS.some((p) => p.id === id)

interface PublicationsContextValue {
  pubs: WorkshopPub[]
  addPub: (pub: Omit<WorkshopPub, 'id' | 'visible'>) => void
  updatePub: (id: string, changes: Partial<Omit<WorkshopPub, 'id'>>) => void
  removePub: (id: string) => void
  /** Static catalogue + the workspace's visible listings, as shown to clients. */
  catalog: Product[]
  /** The same listings before moderation (back office). */
  siteListings: Product[]
  /** Moderation of a public-site listing. New workshop listings wait for review. */
  moderationOf: (productId: string) => PubStatus
  /** Carpenters shown on the public site: the original ones + those validated in the back office. */
  artisans: Artisan[]
  /** Clients' reviews: published on the site + demo ones, newest first. */
  reviews: ArtisanReview[]
}

const PublicationsContext = createContext<PublicationsContextValue | null>(null)

export function PublicationsProvider({ children }: { children: ReactNode }) {
  const [pubs, setPubs] = useState<WorkshopPub[]>(loadPubs)
  const pubsRef = useRef(pubs)
  pubsRef.current = pubs

  // localStorage stays as an offline copy and as the fallback without Supabase.
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(pubs))
    } catch {
      // Storage full (many photos) or unavailable: keep working in memory.
    }
  }, [pubs])

  // Keep other open tabs (back office, catalogue) in step.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setPubs(loadPubs())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  // Supabase is the source of truth when it is configured.
  useEffect(() => {
    if (!supabase) return
    const client = supabase
    let cancelled = false
    ;(async () => {
      const { data, error } = await client
        .from(TABLE)
        .select('*')
        .eq('artisan_id', WORKSHOP_ARTISAN.id)
        .order('created_at', { ascending: false })
      if (cancelled) return
      if (error) {
        console.warn('[Supabase] publications indisponibles, copie locale utilisée :', error.message)
        return
      }
      if (data.length > 0) {
        setPubs((data as PubRow[]).map(fromRow))
        return
      }
      // Empty table: send what this browser has, the starter listings first.
      const local = pubsRef.current
      const ordered = [...local].reverse()
      for (const pub of ordered) await savePub(pub)
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** Uploads new photos, then writes the listing. Local state already shows the change. */
  async function savePub(pub: WorkshopPub) {
    if (!supabase) return
    try {
      const images = await uploadPhotos(pub.id, pub.images)
      const saved = { ...pub, images, image: images[0] ?? pub.image }
      const { error } = await supabase.from(TABLE).upsert(toRow(saved))
      if (error) throw error
      if (images.some((url, i) => url !== pub.images[i])) {
        // Swap the data URLs for the Storage URLs, unless the listing changed meanwhile.
        setPubs((prev) =>
          prev.map((p) =>
            p.id === pub.id && p.images.join() === pub.images.join()
              ? { ...p, images, image: images[0] ?? p.image }
              : p,
          ),
        )
      }
    } catch (err) {
      console.warn('[Supabase] publication non enregistrée :', err)
    }
  }

  const { moderation, carpenters, pubs: demoPubs } = useAdmin()

  const { orders } = useOrders()

  // Reviews published by clients (« Laisser un avis ») come first.
  const reviews = useMemo((): ArtisanReview[] => {
    const published = orders.flatMap((o): ArtisanReview[] => {
      if (!o.review) return []
      const artisanId = o.artisanId ?? ARTISANS.find((a) => a.name === o.artisanName)?.id
      if (!artisanId) return []
      return [
        {
          id: `rev-${o.id}`,
          artisanId,
          rating: o.review.rating,
          comment: o.review.comment,
          clientName: o.deliveryAddress.fullName.trim().split(/\s+/)[0] || 'Client',
          furniture: o.title.split(' · ')[0],
          date: o.review.date,
        },
      ]
    })
    return [...published, ...ARTISAN_REVIEWS]
  }, [orders])

  // The average rating and the number of reviews follow the reviews.
  const artisans = useMemo(() => {
    const withReviews = (a: Artisan): Artisan => {
      const own = reviews.filter((r) => r.artisanId === a.id)
      const avg = own.length ? own.reduce((sum, r) => sum + r.rating, 0) / own.length : 0
      return { ...a, rating: Math.round(avg * 10) / 10, reviewCount: own.length }
    }
    return [
      ...ARTISANS,
      ...carpenters
        .filter((c) => c.status === 'verifie' && !ARTISANS.some((a) => a.id === c.id))
        .map(toArtisan),
    ].map(withReviews)
  }, [carpenters, reviews])

  const moderationOf = (productId: string): PubStatus =>
    moderation[productId] ?? (isCatalogueProduct(productId) ? 'en-ligne' : 'a-examiner')

  const siteListings = useMemo(() => {
    const byId = new Map(pubs.map((p) => [p.id, p]))
    // Listings created in the workspace come first ("À découvrir en ce moment").
    const created = pubs
      .filter((p) => p.visible && !PRODUCTS.some((prod) => prod.id === p.id))
      .map((p) => toProduct(p))
    const existing = PRODUCTS.flatMap((product) => {
      if (!MANAGED_CATALOG_IDS.has(product.id)) return [product]
      const pub = byId.get(product.id)
      return pub && pub.visible ? [toProduct(pub, product)] : []
    })
    return [...created, ...existing]
  }, [pubs])

  const catalog = useMemo(() => {
    const online = (status: PubStatus) => status === 'en-ligne' || status === 'signalee'
    const site = siteListings.filter((p) =>
      online(moderation[p.id] ?? (isCatalogueProduct(p.id) ? 'en-ligne' : 'a-examiner')),
    )
    // Other workshops' listings, once approved and if their account is verified.
    const others = demoPubs.flatMap((p) => {
      const artisan = artisans.find((a) => a.id === p.artisanId)
      // Exemples de l'espace administrateur : seules les annonces validées vont dans la boutique
      // (l'annonce signalée reprend la photo d'un autre meuble et n'est pas dans la maquette V2).
      return p.status === 'en-ligne' && artisan ? [demoToProduct(p, artisan)] : []
    })
    const created = site.filter((p) => !isCatalogueProduct(p.id))
    const existing = site.filter((p) => isCatalogueProduct(p.id))
    return [...created, ...others, ...existing]
  }, [siteListings, moderation, demoPubs, artisans])

  function addPub(pub: Omit<WorkshopPub, 'id' | 'visible'>) {
    const created: WorkshopPub = { ...pub, id: `pub-${Date.now()}`, visible: true }
    setPubs((prev) => [created, ...prev])
    void savePub(created)
  }

  function updatePub(id: string, changes: Partial<Omit<WorkshopPub, 'id'>>) {
    const current = pubsRef.current.find((p) => p.id === id)
    if (!current) return
    const updated = { ...current, ...changes }
    setPubs((prev) => prev.map((p) => (p.id === id ? updated : p)))
    const dropped = current.images.filter((url) => !updated.images.includes(url))
    void savePub(updated).then(() => removePhotos(dropped))
  }

  function removePub(id: string) {
    const current = pubsRef.current.find((p) => p.id === id)
    setPubs((prev) => prev.filter((p) => p.id !== id))
    if (!supabase || !current) return
    void supabase
      .from(TABLE)
      .delete()
      .eq('id', id)
      .then(({ error }) => {
        if (error) console.warn('[Supabase] suppression impossible :', error.message)
        else void removePhotos(current.images)
      })
  }

  return (
    <PublicationsContext.Provider
      value={{ pubs, addPub, updatePub, removePub, catalog, siteListings, moderationOf, artisans, reviews }}
    >
      {children}
    </PublicationsContext.Provider>
  )
}

export function usePublications() {
  const ctx = useContext(PublicationsContext)
  if (!ctx) throw new Error('usePublications must be used within PublicationsProvider')
  return ctx
}

/** Products shown to clients (catalogue, home, carpenter profiles, checkout). */
export function useCatalog(): Product[] {
  return usePublications().catalog
}

/** Carpenters shown to clients. */
export function useArtisans(): Artisan[] {
  return usePublications().artisans
}
