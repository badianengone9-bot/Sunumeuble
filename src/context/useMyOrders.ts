import { useMemo } from 'react'
import { DEMO_CLIENT_ID } from '../lib/clientAccounts'
import { useClient } from './ClientContext'
import { useOrders } from './OrdersContext'
import type { OrderItem } from '../types'

/**
 * The orders of the signed-in client only. Orders saved before client
 * accounts existed have no owner: they belong to the demonstration client.
 */
export function useMyOrders(): OrderItem[] {
  const { orders } = useOrders()
  const { client } = useClient()
  return useMemo(
    () =>
      client ? orders.filter((o) => (o.clientId ?? DEMO_CLIENT_ID) === client.id) : [],
    [orders, client],
  )
}
