import { useEffect, useRef } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { OrdersProvider } from './context/OrdersContext'
import { PublicationsProvider } from './context/PublicationsContext'
import { Header } from './components/Header'
import { Footer } from './components/Footer'
import { HomePage } from './pages/HomePage'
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
import { AdminProvider } from './context/AdminContext'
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
    // Opening or closing a product sheet in the catalogue keeps the scroll position.
    const inCatalogue = (p: string) => p.startsWith('/realisations')
    const stay = inCatalogue(previous.current) && inCatalogue(pathname)
    previous.current = pathname
    if (!stay) window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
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
  const usesOwnHeader =
    pathname.startsWith('/commander/') || pathname.startsWith('/commande/')

  return (
    <div className="flex min-h-screen flex-col bg-[#FBF8F3] text-[#4B2F13]">
      {!usesOwnHeader && <Header />}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/realisations" element={<RealisationsPage />} />
          <Route path="/realisations/:productId" element={<RealisationsPage />} />
          <Route path="/menuisiers" element={<MenuisiersPage />} />
          <Route path="/menuisiers/:artisanId" element={<MenuisiersPage />} />
          <Route path="/demande-sur-mesure" element={<CustomRequestPage />} />
          <Route path="/mes-commandes" element={<OrdersPage />} />
          <Route path="/mes-commandes/:orderId" element={<OrderTrackingPage />} />
          <Route path="/mes-commandes/:orderId/devis" element={<QuoteDetailPage />} />
          <Route path="/mes-commandes/:orderId/signaler" element={<ReportProblemPage />} />
          <Route path="/mes-commandes/:orderId/avis" element={<ReviewPage />} />
          <Route path="/commander/:productId" element={<CheckoutPage />} />
          <Route path="/commander/devis/:quoteOrderId" element={<CheckoutPage />} />
          <Route path="/commande/:orderId/payer-reste" element={<PayBalancePage />} />
          <Route path="/espace-menuisier" element={<CarpenterSpacePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}

export function App() {
  return (
    <BrowserRouter>
      {/* The back office's moderation shapes the public catalogue: it sits above it. */}
      <AdminProvider>
        {/* Orders first: the carpenters' ratings come from the clients' reviews. */}
        <OrdersProvider>
          <PublicationsProvider>
            <ScrollToTop />
            <AppLayout />
          </PublicationsProvider>
        </OrdersProvider>
      </AdminProvider>
    </BrowserRouter>
  )
}

export default App
