import { useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { OrdersProvider } from './context/OrdersContext'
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

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [pathname])
  return null
}

function AppLayout() {
  const { pathname } = useLocation()
  const usesOwnHeader =
    pathname.startsWith('/commander/') || pathname.startsWith('/commande/')

  return (
    <div className="flex min-h-screen flex-col bg-[#FBF8F3] text-[#4B2F13]">
      {!usesOwnHeader && <Header />}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/realisations" element={<RealisationsPage />} />
          <Route path="/menuisiers" element={<MenuisiersPage />} />
          <Route path="/demande-sur-mesure" element={<CustomRequestPage />} />
          <Route path="/mes-commandes" element={<OrdersPage />} />
          <Route path="/mes-commandes/:orderId" element={<OrderTrackingPage />} />
          <Route path="/mes-commandes/:orderId/devis" element={<QuoteDetailPage />} />
          <Route path="/mes-commandes/:orderId/signaler" element={<ReportProblemPage />} />
          <Route path="/commander/:productId" element={<CheckoutPage />} />
          <Route path="/commander/devis/:quoteOrderId" element={<CheckoutPage />} />
          <Route path="/commande/:orderId/payer-reste" element={<PayBalancePage />} />
          <Route path="/espace-menuisier" element={<CarpenterSpacePage />} />
          <Route path="*" element={<HomePage />} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}

export function App() {
  return (
    <BrowserRouter>
      <OrdersProvider>
        <ScrollToTop />
        <AppLayout />
      </OrdersProvider>
    </BrowserRouter>
  )
}

export default App
