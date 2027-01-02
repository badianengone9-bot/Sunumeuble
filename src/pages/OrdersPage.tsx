import { Link, useNavigate } from 'react-router-dom'
import { formatCodeSpaced, formatFcfa } from '../data/catalog'
import { useClient } from '../context/ClientContext'
import { useMyOrders } from '../context/useMyOrders'
import type { OrderItem } from '../types'
import { formatDayLong } from '../utils/dates'

function getStatusPill(order: OrderItem): { label: string; className: string } {
  switch (order.status) {
    case 'devis-recu':
      return {
        label: 'Devis reçu · à accepter',
        className: 'bg-[#F6E7D1] text-[#9E5C16]',
      }
    case 'devis-en-attente':
      return {
        label: 'Devis en attente',
        className: 'bg-[#F3E9DC] text-[#7A6650]',
      }
    case 'prete-payer-reste':
      return {
        label: 'Prête · payer le reste',
        className: 'bg-[#F6E7D1] text-[#9E5C16]',
      }
    case 'en-fabrication':
      return {
        label: 'En fabrication',
        className: 'bg-[#F6E7D1] text-[#9E5C16]',
      }
    case 'en-livraison':
      return {
        label: 'En livraison',
        className: 'bg-[#EAF3EA] text-[#3F7D43]',
      }
    case 'livree':
      return {
        label: 'Livrée',
        className: 'bg-[#EAF3EA] text-[#3F7D43]',
      }
    case 'probleme-signale':
      return {
        label: 'Signalement en cours',
        className: 'bg-[#FCEAEA] text-[#A22C29]',
      }
    case 'remboursee':
      return {
        label: 'Remboursée',
        className: 'bg-[#EEE8E1] text-[#5C4A38]',
      }
  }
}

function getSubtitle(order: OrderItem): string {
  const total = order.totalPriceFcfa ?? 0
  const remaining = Math.max(0, total - order.paidAmountFcfa)

  switch (order.status) {
    case 'devis-recu':
      return `${order.artisanName} vous propose ${formatFcfa(total)} · ${order.leadTimeDays ?? 21} jours`
    case 'devis-en-attente':
      return `Envoyée à ${order.artisanName} · réponse sous 24 h`
    case 'prete-payer-reste':
      return `Acompte payé · reste ${formatFcfa(remaining)} à payer`
    case 'en-fabrication':
      return `Acompte payé (${formatFcfa(order.paidAmountFcfa)}) · prête dans ${order.leadTimeDays ?? 15} jours`
    case 'en-livraison':
      return `${formatFcfa(order.paidAmountFcfa)} payés · code de livraison ${formatCodeSpaced(order.deliveryCode ?? '4827')}`
    case 'livree': {
      const delivered = order.deliveredAt
        ? ` · livrée le ${formatDayLong(order.deliveredAt)}`
        : ''
      return order.review
        ? `${formatFcfa(total)} payés${delivered} · votre note : ${order.review.rating}/5`
        : `${formatFcfa(total)} payés${delivered}`
    }
    case 'probleme-signale':
      return `Paiement bloqué · l’équipe SUNU MEUBLE vous répond sous 48 h`
    case 'remboursee':
      return `${formatFcfa(order.paidAmountFcfa)} remboursés sur ${order.paymentMethod}`
  }
}

export function OrdersPage() {
  const orders = useMyOrders()
  const { logout } = useClient()
  const navigate = useNavigate()

  return (
    <section className="mx-auto max-w-[1160px] px-5 pb-20 pt-10 sm:px-8">
      <div className="flex items-center justify-between gap-4">
        <p className="text-[12px] font-bold uppercase tracking-[0.09em] text-[#A5601A]">
          Mon suivi
        </p>
        <button
          type="button"
          onClick={() => {
            navigate('/', { replace: true })
            logout()
          }}
          className="cursor-pointer text-[13px] font-semibold text-[#7A6650] transition-colors hover:text-[#A5601A] hover:underline"
        >
          Se déconnecter
        </button>
      </div>
      <h1 className="mt-1.5 font-display text-[40px] font-bold leading-tight text-[#4B2F13] sm:text-[46px]">
        Mes commandes
      </h1>
      <p className="mt-2 text-[15px] text-[#6B543E]">
        Retrouvez ici vos achats, vos demandes sur mesure et les devis reçus.
      </p>

      {orders.length === 0 ? (
        <div className="mt-8 rounded-[18px] border border-[#E6DCCB] bg-white px-6 py-12 text-center">
          <p className="text-[16px] font-semibold text-[#4B2F13]">
            Vous n’avez pas encore de commande.
          </p>
          <Link
            to="/realisations"
            className="mt-5 inline-flex h-11 min-w-[162px] cursor-pointer items-center justify-center rounded-[10px] bg-[#A5601A] px-6 text-[14px] font-semibold text-white transition-colors hover:bg-[#8E5013]"
          >
            Découvrir la boutique
          </Link>
        </div>
      ) : (
      <div className="mt-8 space-y-4">
        {orders.map((order) => {
          const pill = getStatusPill(order)
          // Only the "Nouveau" card keeps the ochre border; the others get it on hover or focus.
          const isHighlighted = order.isNew === true
          const reviewPublished = order.status === 'livree' && !!order.review

          // Commande passée depuis le panier : suivi de toute la commande (maquette C08).
          let actionTo = order.commandeId ? `/mes-commandes/commande/${order.commandeId}` : `/mes-commandes/${order.id}`
          let actionLabel = 'Suivre'
          let actionPrimary = false

          // A quote request has no tracking until the quote is accepted and the deposit paid.
          if (order.status === 'devis-recu') {
            actionTo = `/mes-commandes/${order.id}/devis`
            actionLabel = 'Voir le devis'
            actionPrimary = true
          } else if (order.status === 'devis-en-attente') {
            actionTo = `/mes-commandes/${order.id}/devis`
            actionLabel = 'Voir ma demande'
          } else if (order.status === 'prete-payer-reste') {
            actionTo = `/commande/${order.id}/payer-reste`
            actionLabel = 'Payer le reste'
            actionPrimary = true
          }
          // Delivered without a review: straight to the review page.
          if (order.status === 'livree' && !order.review) {
            actionTo = `/mes-commandes/${order.id}/avis`
            actionLabel = 'Laisser un avis'
            actionPrimary = true
          }
          // Review published: back to the catalogue (button and whole card).
          if (reviewPublished) {
            actionTo = '/realisations'
            actionLabel = 'Retour au catalogue'
          }
          const actionClass = `inline-flex h-11 min-w-[162px] shrink-0 cursor-pointer items-center justify-center rounded-[10px] px-6 text-[14px] font-semibold transition-colors ${
            actionPrimary
              ? 'bg-[#A5601A] text-white hover:bg-[#8E5013]'
              : 'border border-[#4B2F13] bg-white text-[#4B2F13] hover:bg-[#F3E9DC]'
          }`

          return (
            <article
              key={order.id}
              className={`relative flex flex-col gap-5 rounded-[18px] border bg-white p-5 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                isHighlighted
                  ? 'border-[#C9822A] ring-1 ring-[#C9822A]'
                  : 'border-[#E6DCCB] hover:border-[#C9822A] hover:ring-1 hover:ring-[#C9822A] focus-within:border-[#C9822A] focus-within:ring-1 focus-within:ring-[#C9822A]'
              }`}
            >
              {/* The whole card leads where its button does; the button is the keyboard stop. */}
              <Link
                to={actionTo}
                aria-hidden
                tabIndex={-1}
                className="absolute inset-0 rounded-[18px] focus:outline-none"
              />
              <div className="flex items-center gap-4">
                {order.image ? (
                  <img
                    src={order.image}
                    alt={order.title}
                    className="h-20 w-24 shrink-0 rounded-[12px] object-cover"
                  />
                ) : (
                  <div className="flex h-20 w-24 shrink-0 items-center justify-center rounded-[12px] bg-[#F3E9DC] px-2 text-center text-[12px] font-semibold text-[#A5601A]">
                    Sur mesure
                  </div>
                )}

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-full px-3 py-0.5 text-[12px] font-semibold ${pill.className}`}
                    >
                      {pill.label}
                    </span>
                    {reviewPublished && (
                      <span className="inline-flex items-center rounded-full bg-[#E8F0E4] px-3 py-0.5 text-[12px] font-semibold text-[#4F7A45]">
                        ✓ Avis publié
                      </span>
                    )}
                    {order.isNew && (
                      <span className="inline-flex items-center rounded-full bg-[#9B2C24] px-2.5 py-0.5 text-[11px] font-bold text-white">
                        Nouveau
                      </span>
                    )}
                  </div>

                  <h2 className="mt-1.5 font-sans text-[18px] font-bold text-[#4B2F13]">
                    {order.title}
                  </h2>
                  <p className="mt-0.5 text-[13.5px] text-[#7A6650]">
                    {getSubtitle(order)}
                  </p>
                </div>
              </div>

              <Link to={actionTo} className={`relative ${actionClass}`}>
                {actionLabel}
              </Link>
            </article>
          )
        })}
      </div>
      )}

      <div className="mt-6 rounded-[12px] bg-[#F3E9DC] px-5 py-3.5 text-[13.5px] text-[#5B452F]">
        Vous recevez aussi un SMS à chaque étape : devis reçu, meuble prêt,
        livraison.
      </div>
    </section>
  )
}
