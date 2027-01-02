import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { OrdersProvider } from './context/OrdersContext'
import { PublicationsProvider } from './context/PublicationsContext'
import { Header } from './components/Header'
import { Footer } from './components/Footer'
import { AssistantIA } from './components/AssistantIA'
import { FavoritesPage } from './pages/FavoritesPage'
import { CartPage } from './pages/CartPage'
import { CartCheckoutPage } from './pages/CartCheckoutPage'
import { CartProvider } from './context/CartContext'
import { HomePage } from './pages/HomePage'
import { FicheMeublePage } from './pages/FicheMeublePage'
import { SuiviCommandePage } from './pages/SuiviCommandePage'
import { MESSAGE_APRES_NAVIGATION, MonComptePage } from './pages/client/MonComptePage'
import { Toast } from './components/Toast'
import { SmsMeublePret } from './components/SmsMeublePret'
import { RealisationsPage } from './pages/RealisationsPage'
import { MenuisiersPage } from './pages/MenuisiersPage'
import { CustomRequestPage } from './pages/CustomRequestPage'
import { OrdersPage } from './pages/OrdersPage'
import { OrderTrackingPage } from './pages/OrderTrackingPage'
import { QuoteDetailPage } from './pages/QuoteDetailPage'
import { ReportProblemPage } from './pages/ReportProblemPage'
import { CheckoutPage } from './pages/CheckoutPage'
import { PayBalancePage } from './pages/PayBalancePage'
import { CarpenterSpacePage } from './pages/CarpenterSpacePage'
import { NotFoundPage } from './pages/NotFoundPage'
import { ReviewPage } from './pages/ReviewPage'
const ConfigurateurPage = lazy(() => import('./pages/ConfigurateurPage'))
import { AdminProvider } from './context/AdminContext'
import { ClientProvider } from './context/ClientContext'
import { RequireClient } from './components/client/RequireClient'
import { ClientLoginPage } from './pages/client/ClientLoginPage'
import { ClientRegisterPage } from './pages/client/ClientRegisterPage'
import { ClientVerifyPage } from './pages/client/ClientVerifyPage'
import { ClientForgotPage } from './pages/client/ClientForgotPage'
import { ClientNewPasswordPage } from './pages/client/ClientNewPasswordPage'
import { AdminLayout } from './components/admin/AdminLayout'
import { AdminLoginPage } from './pages/admin/AdminLoginPage'
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage'
import { AdminOrdersPage } from './pages/admin/AdminOrdersPage'
import { AdminOrderDetailPage } from './pages/admin/AdminOrderDetailPage'
import { AdminPaymentsPage } from './pages/admin/AdminPaymentsPage'
import { AdminReportsPage } from './pages/admin/AdminReportsPage'
import { AdminReportDecisionPage, AdminReportDetailPage } from './pages/admin/AdminReportDetailPage'
import { AdminCarpentersPage } from './pages/admin/AdminCarpentersPage'
import { AdminPublicationsPage } from './pages/admin/AdminPublicationsPage'

function ScrollToTop() {
  const { pathname } = useLocation()
  const previous = useRef(pathname)
  useEffect(() => {
    previous.current = pathname
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [pathname])
  return null
}

/** Back office: its own top bar and sidebar, no public header or footer. */
function AdminRoutes() {
  return (
    <Routes>
        <Route path="connexion" element={<AdminLoginPage />} />
        <Route element={<AdminLayout />}>
          <Route index element={<AdminDashboardPage />} />
          <Route path="commandes" element={<AdminOrdersPage />} />
          <Route path="commandes/:orderId" element={<AdminOrderDetailPage />} />
          <Route path="paiements" element={<AdminPaymentsPage />} />
          <Route path="signalements" element={<AdminReportsPage />} />
          <Route path="signalements/:reportId" element={<AdminReportDetailPage />} />
          <Route path="signalements/:reportId/decision" element={<AdminReportDecisionPage />} />
          <Route path="menuisiers" element={<AdminCarpentersPage />} />
          <Route path="publications" element={<AdminPublicationsPage />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
    </Routes>
  )
}

function AppLayout() {
  const { pathname } = useLocation()
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return (
      <Routes>
        <Route path="/admin/*" element={<AdminRoutes />} />
      </Routes>
    )
  }
  // Message laissé par la page précédente (ex. « Vous êtes déconnecté(e) »).
  const [messageGlobal, setMessageGlobal] = useState<string | null>(null)
  useEffect(() => {
    try {
      const m = window.sessionStorage.getItem(MESSAGE_APRES_NAVIGATION)
      if (m) {
        window.sessionStorage.removeItem(MESSAGE_APRES_NAVIGATION)
        setMessageGlobal(m)
      }
    } catch {
      // ignore
    }
  }, [pathname])
  const usesOwnHeader =
    pathname.startsWith('/commander/') || pathname.startsWith('/commande/')

  return (
    <div className="flex min-h-screen flex-col bg-[#FBF8F3] text-[#4B2F13]">
      {!usesOwnHeader && <Header />}
      {!usesOwnHeader && !pathname.startsWith('/espace-menuisier') && <SmsMeublePret />}
      {messageGlobal && <Toast message={messageGlobal} duration={3500} onDone={() => setMessageGlobal(null)} />}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/realisations" element={<RealisationsPage />} />
          <Route path="/realisations/:productId" element={<FicheMeublePage />} />
          <Route path="/mes-favoris" element={<FavoritesPage />} />
          <Route path="/panier" element={<CartPage />} />
          <Route
            path="/commander/panier"
            element={
              <RequireClient purchase>
                <CartCheckoutPage />
              </RequireClient>
            }
          />
          {/* La liste des menuisiers n'existe pas dans la maquette V2 : on renvoie vers la boutique. */}
          <Route path="/menuisiers" element={<Navigate to="/realisations" replace />} />
          <Route path="/menuisiers/:artisanId" element={<MenuisiersPage />} />
          <Route
            path="/demande-sur-mesure"
            element={
              <RequireClient purchase>
                <CustomRequestPage />
              </RequireClient>
            }
          />
          <Route
            path="/creer-mon-meuble"
            element={
              <Suspense
                fallback={
                  <p className="px-5 py-24 text-center text-[15px] text-[#7A6650]">Chargement du studio 3D…</p>
                }
              >
                <ConfigurateurPage />
              </Suspense>
            }
          />
          <Route path="/connexion" element={<ClientLoginPage />} />
          <Route path="/creer-un-compte" element={<ClientRegisterPage />} />
          <Route path="/verifier-mon-numero" element={<ClientVerifyPage />} />
          <Route path="/mot-de-passe-oublie" element={<ClientForgotPage />} />
          <Route path="/nouveau-mot-de-passe" element={<ClientNewPasswordPage />} />
          <Route
            path="/mes-commandes"
            element={
              <RequireClient>
                <OrdersPage />
              </RequireClient>
            }
          />
          <Route
            path="/mon-compte"
            element={
              <RequireClient>
                <MonComptePage />
              </RequireClient>
            }
          />
          <Route
            path="/mes-commandes/commande/:commandeId"
            element={
              <RequireClient>
                <SuiviCommandePage />
              </RequireClient>
            }
          />
          <Route
            path="/mes-commandes/:orderId"
            element={
              <RequireClient>
                <OrderTrackingPage />
              </RequireClient>
            }
          />
          <Route
            path="/mes-commandes/:orderId/devis"
            element={
              <RequireClient>
                <QuoteDetailPage />
              </RequireClient>
            }
          />
          <Route
            path="/mes-commandes/:orderId/signaler"
            element={
              <RequireClient>
                <ReportProblemPage />
              </RequireClient>
            }
          />
          <Route
            path="/mes-commandes/:orderId/avis"
            element={
              <RequireClient>
                <ReviewPage />
              </RequireClient>
            }
          />
          <Route
            path="/commander/devis/:quoteOrderId"
            element={
              <RequireClient purchase>
                <CheckoutPage />
              </RequireClient>
            }
          />
          <Route
            path="/commande/:orderId/payer-reste"
            element={
              <RequireClient purchase>
                <PayBalancePage />
              </RequireClient>
            }
          />
          <Route path="/espace-menuisier" element={<CarpenterSpacePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      {!usesOwnHeader && !pathname.startsWith('/espace-menuisier') && <AssistantIA />}
      <Footer />
    </div>
  )
}

export function App() {
  return (
    <BrowserRouter>
      {/* The back office's moderation shapes the public catalogue: it sits above it. */}
      <AdminProvider>
        {/* The signed-in client owns the orders: it sits above them. */}
        <ClientProvider>
          {/* Orders first: the carpenters' ratings come from the clients' reviews. */}
          <OrdersProvider>
            <PublicationsProvider>
              <CartProvider>
                <ScrollToTop />
                <AppLayout />
              </CartProvider>
            </PublicationsProvider>
          </OrdersProvider>
        </ClientProvider>
      </AdminProvider>
    </BrowserRouter>
  )
}

export default App
