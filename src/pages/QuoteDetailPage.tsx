import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { formatFcfa } from '../data/catalog'
import { useOrders } from '../context/OrdersContext'
import { useMyOrders } from '../context/useMyOrders'
import { OrderStateNotice } from '../components/OrderStateNotice'
import { useArtisans } from '../context/PublicationsContext'

export function QuoteDetailPage() {
  const { orderId } = useParams()
  const navigate = useNavigate()
  const { removeOrder } = useOrders()
  const orders = useMyOrders()
  const order = orders.find((o) => o.id === orderId)
  const artisan = useArtisans().find((a) => a.id === order?.artisanId)

  if (!order) {
    return (
      <section className="mx-auto max-w-[600px] px-5 py-24 text-center">
        <h1 className="font-display text-[30px] font-bold text-[#4B2F13]">
          Devis introuvable
        </h1>
        <Link
          to="/mes-commandes"
          className="mt-6 inline-flex h-11 items-center justify-center rounded-[10px] bg-[#A5601A] px-6 text-[14px] font-semibold text-white"
        >
          Mes commandes
        </Link>
      </section>
    )
  }

  if (order.status !== 'devis-recu') {
    return (
      <OrderStateNotice
        orderId={order.id}
        showTracking={order.status !== 'devis-en-attente'}
        title={order.status === 'devis-en-attente' ? 'Devis en préparation' : 'Aucun devis à accepter'}
        message={
          order.status === 'devis-en-attente'
            ? `${order.artisanName} n’a pas encore envoyé son devis. Vous recevrez un SMS dès qu’il arrive.`
            : 'Le devis de cette commande a déjà été traité.'
        }
      />
    )
  }

  const total = order.totalPriceFcfa ?? 350000
  const deposit = Math.round(total / 2)
  const remaining = total - deposit

  function handleRefuse() {
    if (!order) return
    removeOrder(order.id)
    navigate('/mes-commandes')
  }

  return (
    <div className="bg-[#FAF6F0]">
    <section className="mx-auto max-w-[1280px] px-5 pb-20 pt-9 sm:px-8 lg:px-20">
      <Link
        to="/mes-commandes"
        className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#A5601A] hover:text-[#8E5013]"
      >
        <ArrowLeft className="h-4 w-4" />
        Mes commandes
      </Link>

      <p className="mt-5 text-[12px] font-bold uppercase tracking-[0.08em] text-[#A5601A]">
        Demande sur mesure · Devis reçu
      </p>
      <h1 className="mt-1.5 font-display text-[38px] font-bold leading-tight text-[#4B2F13] sm:text-[44px]">
        Votre devis est arrivé
      </h1>
      <p className="mt-2 text-[15px] text-[#6B543E]">
        {order.artisanName} a étudié votre photo. Voici son prix et son délai.
      </p>

      <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* Quote card */}
        <div className="rounded-[20px] border border-[#EADFCF] bg-white p-6 sm:p-8">
          <div className="flex items-center gap-3.5 border-b border-[#EFE6D8] pb-5">
            {order.artisanAvatar && (
              <img
                src={order.artisanAvatar}
                alt={order.artisanName}
                className="h-14 w-14 rounded-full object-cover"
              />
            )}
            <div>
              <h2 className="font-sans text-[17px] font-bold text-[#4B2F13]">
                {order.artisanName}
              </h2>
              <p className="mt-0.5 text-[13px] text-[#7A6650]">
                {artisan && artisan.reviewCount > 0
                  ? `★ ${artisan.rating.toLocaleString('fr-FR')} · ${artisan.reviewCount} avis vérifiés · `
                  : ''}
                {order.artisanLocation ?? order.city}
              </p>
            </div>
          </div>

          {order.artisanMessage && (
            <div className="mt-5">
              <h3 className="font-sans text-[15px] font-semibold text-[#4B2F13]">Message du menuisier</h3>
              <p className="mt-2.5 text-[15px] leading-relaxed text-[#4B2F13]">« {order.artisanMessage} »</p>
            </div>
          )}

          <div className="mt-6 space-y-3 border-t border-[#EFE6D8] pt-5 text-[14.5px]">
            <div className="flex items-center justify-between">
              <span className="text-[#7A6650]">Prix total</span>
              <span className="font-bold text-[#4B2F13] tabular-nums">
                {formatFcfa(total)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#7A6650]">Délai de fabrication</span>
              <span className="font-semibold text-[#4B2F13]">
                {order.leadTimeDays ?? 21} jours
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#7A6650]">
                Acompte à payer si vous acceptez (50 %)
              </span>
              <span className="font-bold text-[#A5601A] tabular-nums">
                {formatFcfa(deposit)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#7A6650]">
                Reste à payer quand le meuble est prêt
              </span>
              <span className="font-semibold text-[#4B2F13] tabular-nums">
                {formatFcfa(remaining)}
              </span>
            </div>
          </div>

          <div className="mt-6 rounded-[12px] bg-[#EAF3EA] px-4 py-3 text-[13px] leading-relaxed text-[#2F6133]">
            Si vous refusez, vous ne payez rien.
          </div>
        </div>

        {/* Request photo card */}
        <aside className="rounded-[20px] border border-[#EADFCF] bg-white p-6 sm:p-8">
          <h2 className="font-sans text-[17px] font-bold text-[#4B2F13]">
            Votre demande
          </h2>
          {order.image && (
            <img
              src={order.image}
              alt={order.title}
              className="mt-4 aspect-[4/3] w-full rounded-[14px] object-cover"
            />
          )}
          <p className="mt-3 text-[13.5px] leading-relaxed text-[#6B543E]">
            « {order.customerMessage ?? order.title} »
          </p>
        </aside>
      </div>

      <div className="mt-8 flex flex-col-reverse justify-between gap-3 sm:flex-row">
        <button
          type="button"
          onClick={handleRefuse}
          className="inline-flex h-12 cursor-pointer items-center justify-center rounded-[12px] border-[1.5px] border-[#4B2F13] bg-white px-8 text-[14.5px] font-semibold text-[#4B2F13] hover:bg-[#F3E9DC]"
        >
          Refuser le devis
        </button>

        <Link
          to={`/commander/devis/${order.id}`}
          className="inline-flex h-12 items-center justify-center rounded-[12px] bg-[#A5601A] px-10 text-[15px] font-semibold text-white hover:bg-[#8E5013] sm:min-w-[322px]"
        >
          Accepter et payer l’acompte
        </Link>
      </div>
    </section>
    </div>
  )
}
