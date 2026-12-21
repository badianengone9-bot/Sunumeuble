import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useClient } from '../../context/ClientContext'

/**
 * Pages that need a signed-in client. Otherwise: the sign-in page, which
 * brings the client back here afterwards. `purchase` is for « Commander » and
 * « Payer »: the sign-in page then says « Avant de commander ».
 */
export function RequireClient({
  children,
  purchase = false,
}: {
  children: ReactNode
  purchase?: boolean
}) {
  const { client, justLoggedOut } = useClient()
  const location = useLocation()
  if (client) return children
  // The client just signed out from this page: home, not the sign-in page.
  if (justLoggedOut()) return <Navigate to="/" replace />

  const params = new URLSearchParams({ retour: location.pathname + location.search })
  if (purchase) params.set('achat', '1')
  return <Navigate to={`/connexion?${params.toString()}`} replace />
}
