import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Star } from 'lucide-react'
import { formatFcfa } from '../data/catalog'
import { formatDayLong, formatTime } from '../utils/dates'
import type { OrderItem } from '../types'

/** C07d · Suivi · Commande livrée */
export function DeliveredOrderView({ order }: { order: OrderItem }) {
  const navigate = useNavigate()

  const total = order.totalPriceFcfa ?? order.paidAmountFcfa
  const deliveredDay = order.deliveredAt ? formatDayLong(order.deliveredAt) : null

  // Déjà fabriqué: paid at once and delivered, no preparation step.
  const readyMade = order.type === 'disponible'
  const steps = [
    { title: readyMade ? 'Payée' : 'Commande payée', subtitle: order.date },
    ...(readyMade
      ? []
      : [{ title: 'En préparation', subtitle: 'Le menuisier prépare votre meuble' }]),
    {
      title: 'En livraison',
      subtitle:
        order.deliveredAt && deliveredDay
          ? `Livré le ${deliveredDay} · ${formatTime(order.deliveredAt)}`
          : 'Remise effectuée',
      emphasis: true,
    },
    { title: 'Livrée', subtitle: 'Code confirmé par le menuisier' },
  ]

  return (
    <section className="mx-auto max-w-[1160px] px-5 pb-24 pt-10 sm:px-8">
      <Link
        to="/mes-commandes"
        className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#A5601A] hover:text-[#8E5013]"
      >
        <ArrowLeft className="h-4 w-4" />
        Mes commandes
      </Link>

      <div className="mt-6">
        <p className="text-[13px] font-semibold uppercase text-[#A5601A]">
          Commande n° {order.id} · Livrée
        </p>
        <h1 className="mt-2.5 font-display text-[36px] font-bold leading-tight text-[#4B2F13] sm:text-[44px]">
          Votre commande est livrée
        </h1>
        <p className="mt-2.5 text-[17px] leading-[1.5] text-[#7A6650]">
          {order.title} · {order.artisanName}
          {deliveredDay ? ` · livré le ${deliveredDay}` : ''}
        </p>
      </div>

      <div className="mt-6 grid grid-cols-1 items-start gap-8 lg:grid-cols-[1fr_380px]">
        {/* Étapes */}
        <div className="flex flex-col gap-[18px] rounded-[20px] border border-[#EFE3D2] bg-white p-6 sm:p-8">
          <h2 className="font-sans text-[20px] font-semibold text-[#4B2F13]">
            Où en est votre commande ?
          </h2>

          <ol className="flex flex-col gap-[18px]">
            {steps.map((step, i) => (
              <li key={step.title} className="relative flex items-start gap-4">
                {i < steps.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="absolute left-[11px] top-6 h-[calc(100%-6px)] w-[2px] bg-[#4F7A45]"
                  />
                )}
                <span
                  aria-hidden="true"
                  className="relative z-10 h-6 w-6 shrink-0 rounded-full bg-[#4F7A45]"
                />
                <div>
                  <p
                    className={`text-[16px] text-[#2A1A0B] ${
                      step.emphasis ? 'font-semibold' : 'font-medium'
                    }`}
                  >
                    {step.title}
                  </p>
                  <p className="mt-0.5 text-[13px] text-[#7A6650]">{step.subtitle}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="flex flex-wrap items-center gap-4">
            {order.review ? (
              <span className="inline-flex h-[52px] items-center gap-2 rounded-[12px] bg-[#EEF4EC] px-6 text-[15px] font-semibold text-[#2F5A28]">
                <Star className="h-4 w-4 fill-[#C8822B] text-[#C8822B]" />
                Avis publié · {order.review.rating}/5
              </span>
            ) : (
              <button
                type="button"
                onClick={() => navigate(`/mes-commandes/${order.id}/avis`)}
                className="inline-flex h-[52px] min-w-[180px] cursor-pointer items-center justify-center rounded-[12px] bg-[#A5601A] px-8 text-[15px] font-semibold text-white hover:bg-[#8E5013]"
              >
                Laisser un avis
              </button>
            )}
            <Link
              to={`/mes-commandes/${order.id}/signaler`}
              className="text-[15px] font-medium text-[#B23A2B] underline underline-offset-2 hover:text-[#8E2B20]"
            >
              Signaler un problème
            </Link>
          </div>
        </div>

        {/* Côté droit */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-[18px] rounded-[20px] border border-[#4F7A45] bg-[#E8F0E4] p-6 sm:p-8">
            <p className="text-[15px] font-medium text-[#7A6650]">Livraison confirmée</p>
            <p className="text-[36px] font-bold leading-none text-[#4F7A45]">✓ Livrée</p>
            <p className="text-[14px] text-[#4B2F13]">
              Le menuisier a saisi votre code. Il reçoit maintenant son argent.
            </p>
            {order.image && (
              <figure className="flex flex-col gap-2">
                <img
                  src={order.image}
                  alt={`${order.title} livré`}
                  className="h-[150px] w-full rounded-[14px] object-cover"
                />
                <figcaption className="text-[13px] font-semibold text-[#4F7A45]">
                  Photo envoyée par le menuisier
                </figcaption>
              </figure>
            )}
          </div>

          <div className="flex flex-col gap-[18px] rounded-[20px] border border-[#EFE3D2] bg-white p-6 sm:p-8">
            <h2 className="font-sans text-[18px] font-semibold text-[#4B2F13]">
              Votre commande
            </h2>
            <div className="flex items-center gap-3.5">
              {order.image && (
                <img
                  src={order.image}
                  alt={order.title}
                  className="h-[72px] w-[84px] shrink-0 rounded-[12px] object-cover"
                />
              )}
              <div>
                <p className="text-[16px] font-semibold text-[#2A1A0B]">{order.title}</p>
                <p className="mt-1 text-[13px] text-[#7A6650]">
                  {order.artisanName} · ★{' '}
                  {(order.artisanRating ?? 4.8).toLocaleString('fr-FR')}
                </p>
              </div>
            </div>
            <div className="h-px w-full bg-[#EFE3D2]" />
            <div className="flex items-start justify-between text-[15px]">
              <span className="text-[#7A6650]">Payé</span>
              <span className="font-medium text-[#4B2F13] tabular-nums">
                {formatFcfa(total)}
              </span>
            </div>
            <div className="flex items-start justify-between text-[15px]">
              <span className="text-[#7A6650]">Paiement</span>
              <span className="font-medium text-[#4F7A45]">Versé au menuisier</span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-[12px] bg-[#F6EBDD] px-4 py-3.5 text-[14px] text-[#4B2F13]">
        Merci pour votre confiance ! Votre avis aide les autres clients à choisir un menuisier.
      </div>
    </section>
  )
}
