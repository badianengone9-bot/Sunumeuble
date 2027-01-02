import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import {
  INITIAL_ORDERS,
  PRODUCTS,
  SALON_SUR_MESURE_IMAGE,
} from '../data/catalog'
import { useClient } from './ClientContext'
import { DEMO_CLIENT_ID } from '../lib/clientAccounts'
import type {
  DeliveryAddress,
  OrderItem,
  OrderReview,
  OrderStatus,
  ProblemDecision,
} from '../types'

interface OrdersContextValue {
  /** Les commandes du client connecté (aucune s'il n'est pas connecté). */
  orders: OrderItem[]
  /** Toutes les commandes enregistrées sur cet appareil (espace menuisier de démonstration). */
  allOrders: OrderItem[]
  addOrder: (order: Omit<OrderItem, 'id' | 'date'>) => OrderItem
  updateOrderStatus: (orderId: string, status: OrderStatus) => void
  updateOrderAddress: (orderId: string, address: DeliveryAddress) => void
  payOrderBalance: (
    orderId: string,
    paymentMethod: 'Wave' | 'Orange Money',
  ) => OrderItem | undefined
  /** Le menuisier répond à une demande sur mesure : prix, délai et message. */
  envoyerDevis: (orderId: string, prix: number, delaiJours: number, message: string) => void
  acceptQuote: (
    orderId: string,
    paymentMethod: 'Wave' | 'Orange Money',
    address: DeliveryAddress,
  ) => OrderItem | undefined
  reportProblem: (orderId: string, summary: string, photo?: string) => void
  /** Back office: cancel the order and refund the client. */
  refundOrder: (orderId: string) => void
  /** Back office: decision on a reported problem. */
  resolveProblem: (orderId: string, decision: ProblemDecision) => void
  addReview: (orderId: string, review: Omit<OrderReview, 'date'>) => void
  removeOrder: (orderId: string) => void
}

const OrdersContext = createContext<OrdersContextValue | null>(null)

function generateCode(): string {
  return String(Math.floor(1000 + Math.random() * 9000))
}

const STORAGE_KEY = 'sunu-meuble:orders:v1'
const idsDonnes = new Set<string>()

/**
 * Image URLs are build-specific (hashed by Vite), so after loading saved
 * orders we point each image back at the current asset.
 */
function refreshImage(order: OrderItem): OrderItem {
  const initial = INITIAL_ORDERS.find((o) => o.id === order.id)
  if (initial) return { ...order, image: initial.image }
  // A carpenter's uploaded photo is stored as-is and does not depend on the build.
  if (order.image?.startsWith('data:')) return order
  const product = PRODUCTS.find((p) => order.title.startsWith(p.title))
  if (product) return { ...order, image: product.image }
  // A photo uploaded in a custom request only lives for one visit.
  if (order.image?.startsWith('blob:')) {
    return { ...order, image: SALON_SUR_MESURE_IMAGE }
  }
  return order
}

function loadOrders(): OrderItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    // « Mes commandes » commence vide : on n'y voit que les vraies commandes du client.
    if (!raw) return []
    const parsed = JSON.parse(raw)
    // Les anciennes commandes d'exemple, gardées sur certains appareils, sont retirées.
    const exemples = new Set(INITIAL_ORDERS.map((o) => o.id))
    return Array.isArray(parsed)
      ? (parsed as OrderItem[]).filter((o) => !exemples.has(o.id)).map(refreshImage)
      : []
  } catch {
    return []
  }
}

export function OrdersProvider({ children }: { children: ReactNode }) {
  const [orders, setOrders] = useState<OrderItem[]>(loadOrders)
  const { client } = useClient()

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(orders))
    } catch {
      // Storage full or unavailable (private mode): keep working in memory.
    }
  }, [orders])

  // The back office (another tab) may refund or settle an order: follow its changes.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setOrders(loadOrders())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  function addOrder(input: Omit<OrderItem, 'id' | 'date'>): OrderItem {
    let id: string
    do {
      id = `SM-${Math.floor(2420 + Math.random() * 7500)}`
    } while (orders.some((o) => o.id === id) || idsDonnes.has(id))
    // Plusieurs meubles commandés d'un coup : l'état n'est pas encore à jour entre deux appels.
    idsDonnes.add(id)
    const created: OrderItem = {
      ...input,
      id,
      // Each order belongs to the client who placed it.
      ...(input.clientId || !client ? {} : { clientId: client.id }),
      date: new Date().toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      deliveryCode: input.deliveryCode ?? generateCode(),
      ...(input.paidAmountFcfa > 0 && !input.paidAt ? { paidAt: new Date().toISOString() } : {}),
    }
    setOrders((prev) => [created, ...prev])
    return created
  }

  function updateOrderStatus(orderId: string, status: OrderStatus) {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status,
              isNew: false,
              ...(status === 'livree' && !o.deliveredAt
                ? { deliveredAt: new Date().toISOString() }
                : {}),
            }
          : o,
      ),
    )
  }

  function updateOrderAddress(orderId: string, address: DeliveryAddress) {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, deliveryAddress: address } : o,
      ),
    )
  }

  function payOrderBalance(
    orderId: string,
    paymentMethod: 'Wave' | 'Orange Money',
  ): OrderItem | undefined {
    const current = orders.find((o) => o.id === orderId)
    if (!current) return undefined
    const updated: OrderItem = {
      ...current,
      paidAmountFcfa: current.totalPriceFcfa ?? current.paidAmountFcfa,
      paymentMethod,
      status: 'en-livraison',
      deliveryCode: current.deliveryCode ?? generateCode(),
      isNew: false,
    }
    setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)))
    return updated
  }

  function envoyerDevis(orderId: string, prix: number, delaiJours: number, message: string) {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              totalPriceFcfa: prix,
              leadTimeDays: delaiJours,
              artisanMessage: message.trim() || undefined,
              status: 'devis-recu',
              isNew: true,
            }
          : o,
      ),
    )
  }

  function acceptQuote(
    orderId: string,
    paymentMethod: 'Wave' | 'Orange Money',
    address: DeliveryAddress,
  ): OrderItem | undefined {
    const current = orders.find((o) => o.id === orderId)
    if (!current) return undefined
    const total = current.totalPriceFcfa ?? 0
    const updated: OrderItem = {
      ...current,
      paidAmountFcfa: Math.round(total / 2),
      paymentMethod,
      paidAt: new Date().toISOString(),
      deliveryAddress: address,
      // Suivi comme une commande de la boutique (maquette C08).
      commandeId: current.commandeId ?? current.id,
      status: 'en-fabrication',
      deliveryCode: current.deliveryCode ?? generateCode(),
      isNew: false,
    }
    setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)))
    return updated
  }

  function reportProblem(orderId: string, summary: string, photo?: string) {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: 'probleme-signale',
              problemSummary: summary,
              problemAt: new Date().toISOString(),
              problemPhoto: photo,
              problemDecision: undefined,
              isNew: false,
            }
          : o,
      ),
    )
  }

  function refundOrder(orderId: string) {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? { ...o, status: 'remboursee', refundedAt: new Date().toISOString(), isNew: false }
          : o,
      ),
    )
  }

  function resolveProblem(orderId: string, decision: ProblemDecision) {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o
        if (decision.decision === 'remboursement') {
          return { ...o, problemDecision: decision, status: 'remboursee', refundedAt: decision.date }
        }
        // Repair or exchange: the carpenter delivers again, the client confirms with the code.
        return { ...o, problemDecision: decision, status: 'en-livraison', deliveredAt: undefined }
      }),
    )
  }

  function addReview(orderId: string, review: Omit<OrderReview, 'date'>) {
    const date = new Date().toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, review: { ...review, date } } : o)),
    )
  }

  function removeOrder(orderId: string) {
    setOrders((prev) => prev.filter((o) => o.id !== orderId))
  }

  return (
    <OrdersContext.Provider
      value={{
        // Chaque client ne voit que ses commandes. Sans propriétaire : le client de démonstration.
        orders: client ? orders.filter((o) => (o.clientId ?? DEMO_CLIENT_ID) === client.id) : [],
        allOrders: orders,
        addOrder,
        updateOrderStatus,
        updateOrderAddress,
        payOrderBalance,
        envoyerDevis,
        acceptQuote,
        reportProblem,
        refundOrder,
        resolveProblem,
        addReview,
        removeOrder,
      }}
    >
      {children}
    </OrdersContext.Provider>
  )
}

export function useOrders() {
  const ctx = useContext(OrdersContext)
  if (!ctx) {
    throw new Error('useOrders must be used within OrdersProvider')
  }
  return ctx
}
