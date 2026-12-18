import { createContext, useContext, useState, type ReactNode } from 'react'
import { INITIAL_ORDERS } from '../data/catalog'
import type { DeliveryAddress, OrderItem, OrderStatus } from '../types'

interface OrdersContextValue {
  orders: OrderItem[]
  addOrder: (order: Omit<OrderItem, 'id' | 'date'>) => OrderItem
  updateOrderStatus: (orderId: string, status: OrderStatus) => void
  updateOrderAddress: (orderId: string, address: DeliveryAddress) => void
  payOrderBalance: (
    orderId: string,
    paymentMethod: 'Wave' | 'Orange Money',
  ) => OrderItem | undefined
  acceptQuote: (
    orderId: string,
    paymentMethod: 'Wave' | 'Orange Money',
    address: DeliveryAddress,
  ) => OrderItem | undefined
  reportProblem: (orderId: string, summary: string) => void
  removeOrder: (orderId: string) => void
}

const OrdersContext = createContext<OrdersContextValue | null>(null)

function generateCode(): string {
  return String(Math.floor(1000 + Math.random() * 9000))
}

export function OrdersProvider({ children }: { children: ReactNode }) {
  const [orders, setOrders] = useState<OrderItem[]>(INITIAL_ORDERS)

  function addOrder(input: Omit<OrderItem, 'id' | 'date'>): OrderItem {
    const num = Math.floor(2420 + Math.random() * 500)
    const created: OrderItem = {
      ...input,
      id: `SM-${num}`,
      date: new Date().toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      deliveryCode: input.deliveryCode ?? generateCode(),
    }
    setOrders((prev) => [created, ...prev])
    return created
  }

  function updateOrderStatus(orderId: string, status: OrderStatus) {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, status, isNew: false } : o,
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
    let updated: OrderItem | undefined
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o
        updated = {
          ...o,
          paidAmountFcfa: o.totalPriceFcfa ?? o.paidAmountFcfa,
          paymentMethod,
          status: 'en-livraison',
          deliveryCode: o.deliveryCode ?? generateCode(),
          isNew: false,
        }
        return updated
      }),
    )
    return updated
  }

  function acceptQuote(
    orderId: string,
    paymentMethod: 'Wave' | 'Orange Money',
    address: DeliveryAddress,
  ): OrderItem | undefined {
    let updated: OrderItem | undefined
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o
        const total = o.totalPriceFcfa ?? 0
        updated = {
          ...o,
          paidAmountFcfa: Math.round(total / 2),
          paymentMethod,
          deliveryAddress: address,
          status: 'en-fabrication',
          deliveryCode: o.deliveryCode ?? generateCode(),
          isNew: false,
        }
        return updated
      }),
    )
    return updated
  }

  function reportProblem(orderId: string, summary: string) {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? { ...o, status: 'probleme-signale', problemSummary: summary, isNew: false }
          : o,
      ),
    )
  }

  function removeOrder(orderId: string) {
    setOrders((prev) => prev.filter((o) => o.id !== orderId))
  }

  return (
    <OrdersContext.Provider
      value={{
        orders,
        addOrder,
        updateOrderStatus,
        updateOrderAddress,
        payOrderBalance,
        acceptQuote,
        reportProblem,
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
