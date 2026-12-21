import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Bell, Lock } from 'lucide-react'
import { formatCodeSpaced, formatFcfa } from '../data/catalog'
import { useOrders } from '../context/OrdersContext'
import { useMyOrders } from '../context/useMyOrders'
import { DeliveredOrderView } from '../components/DeliveredOrderView'

export function OrderTrackingPage() {
  const { orderId } = useParams()
  const { updateOrderStatus } = useOrders()
  const orders = useMyOrders()
  const navigate = useNavigate()
  const [smsOpen, setSmsOpen] = useState(false)

  const order = orders.find((o) => o.id === orderId)

  if (!order) {
    return (
      <section className="mx-auto max-w-[600px] px-5 py-24 text-center">
        <h1 className="font-display text-[32px] font-bold text-[#4B2F13]">
          Commande introuvable
        </h1>
        <Link
          to="/mes-commandes"
          className="mt-6 inline-flex h-11 items-center justify-center rounded-[10px] bg-[#A5601A] px-6 text-[14px] font-semibold text-white"
        >
          Retour à Mes commandes
        </Link>
      </section>
    )
  }

  // Quote not accepted yet: no tracking, only the quote.
  if (order.status === 'devis-recu' || order.status === 'devis-en-attente') {
    return <Navigate to={`/mes-commandes/${order.id}/devis`} replace />
  }

  // C07d · Commande livrée has its own layout.
  if (order.status === 'livree') return <DeliveredOrderView order={order} />

  const total = order.totalPriceFcfa ?? 0
  const remaining = Math.max(0, total - order.paidAmountFcfa)
  const isPaidInFull = remaining === 0 || order.status === 'en-livraison'

  // Déjà fabriqué: paid at once, so « Payée » → « En livraison » → « Livrée ».
  // Deposit and balance steps are for sur commande and sur mesure only.
  const readyMade = order.type === 'disponible'
  const afterDelivery = order.status === 'probleme-signale' || order.status === 'remboursee'
  const readyMadeSteps = [
    {
      title: 'Payée',
      subtitle: `${formatFcfa(total)} · ${order.date}`,
      state: 'done',
    },
    {
      title: 'En livraison',
      subtitle: 'Le menuisier arrive aujourd’hui',
      state: order.status === 'en-livraison' ? 'active' : afterDelivery ? 'done' : 'pending',
    },
    {
      title: 'Livrée',
      subtitle: order.deliveredAt ? 'Code confirmé par le menuisier' : 'Donnez votre code au menuisier',
      state: order.deliveredAt ? 'done' : 'pending',
    },
  ]

  const steps = readyMade ? readyMadeSteps : [
    {
      title: 'Acompte payé',
      subtitle: order.date,
      state: 'done',
    },
    {
      title: isPaidInFull ? 'Fabriquée et payée' : 'En fabrication',
      subtitle: isPaidInFull
        ? `Reste payé · ${formatFcfa(total)}`
        : `Prête dans ${order.leadTimeDays ?? 15} jours environ`,
      state: isPaidInFull
        ? 'done'
        : order.status === 'en-fabrication'
          ? 'active'
          : order.status === 'prete-payer-reste'
            ? 'done'
            : 'pending',
    },
    ...(isPaidInFull
      ? [
          {
            title: 'En livraison',
            subtitle: 'Le menuisier arrive aujourd’hui',
            state: order.status === 'en-livraison' ? 'active' : 'pending',
          },
        ]
      : [
          {
            title: 'Meuble prêt · payer le reste',
            subtitle: `${formatFcfa(remaining)} à payer quand le meuble est prêt`,
            state: order.status === 'prete-payer-reste' ? 'active' : 'pending',
          },
        ]),
    {
      title: 'Livrée',
      subtitle: 'Donnez votre code au menuisier',
      state: 'pending',
    },
  ]

  function handleMarkReadySms() {
    if (!order) return
    updateOrderStatus(order.id, 'prete-payer-reste')
    setSmsOpen(true)
  }

  return (
    <section className="mx-auto max-w-[1160px] px-5 pb-20 pt-9 sm:px-8">
      <Link
        to="/mes-commandes"
        className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#A5601A] hover:text-[#8E5013]"
      >
        <ArrowLeft className="h-4 w-4" />
        Mes commandes
      </Link>

      <p className="mt-5 text-[12px] font-bold uppercase tracking-[0.08em] text-[#A5601A]">
        Commande n° {order.id}
      </p>
      <h1 className="mt-1.5 font-display text-[38px] font-bold leading-tight text-[#4B2F13] sm:text-[44px]">
        Suivi de votre commande
      </h1>
      <p className="mt-2 text-[15px] text-[#6B543E]">
        {order.title} · {order.artisanName} ·{' '}
        {isPaidInFull
          ? `${formatFcfa(total)} payés`
          : `acompte de ${formatFcfa(order.paidAmountFcfa)} payé`}
      </p>

      {/* Problem reported, and the SUNU MEUBLE team's decision. */}
      {order.status === 'probleme-signale' && (
        <div className="mt-6 rounded-[14px] border border-[#F0D3CE] bg-[#FBEDEB] px-5 py-4 text-[14px] text-[#7A201A]">
          <p className="font-semibold">Signalement envoyé{order.problemSummary ? ` : « ${order.problemSummary} »` : ''}</p>
          <p className="mt-1">
            L’équipe SUNU MEUBLE vous répond sous 48 h. Votre paiement reste bloqué jusqu’à sa décision.
          </p>
        </div>
      )}
      {order.problemDecision && (
        <div
          className={`mt-6 rounded-[14px] border px-5 py-4 text-[14px] ${
            order.status === 'remboursee'
              ? 'border-[#D9E6D3] bg-[#EEF4EC] text-[#2F5A28]'
              : 'border-[#EFDCC6] bg-[#FBF3EA] text-[#4B2F13]'
          }`}
        >
          <p className="font-semibold">
            {order.problemDecision.decision === 'remboursement'
              ? 'Décision de l’équipe : remboursement'
              : order.problemDecision.decision === 'reparation'
                ? 'Décision de l’équipe : réparation par le menuisier'
                : 'Décision de l’équipe : échange du meuble'}
          </p>
          <p className="mt-1">{order.problemDecision.message}</p>
        </div>
      )}
      {order.status === 'remboursee' && !order.problemDecision && (
        <div className="mt-6 rounded-[14px] border border-[#E6DCCB] bg-[#F3E9DC] px-5 py-4 text-[14px] text-[#4B2F13]">
          <p className="font-semibold">Commande annulée par l’équipe SUNU MEUBLE</p>
          <p className="mt-1">
            {formatFcfa(order.paidAmountFcfa)} vous sont remboursés sur {order.paymentMethod} sous 24 heures.
          </p>
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 items-start gap-7 lg:grid-cols-12">
        {/* Timeline card */}
        <div className="rounded-[20px] border border-[#E6DCCB] bg-white p-6 sm:p-8 lg:col-span-8">
          <h2 className="font-sans text-[19px] font-bold text-[#4B2F13]">
            Où en est votre commande ?
          </h2>

          <ol className="mt-6 space-y-6">
            {steps.map((step, i) => (
              <li key={step.title} className="relative flex items-start gap-4">
                {i < steps.length - 1 && (
                  <span
                    className={`absolute left-[11px] top-6 h-[calc(100%+12px)] w-[2px] ${
                      step.state === 'done'
                        ? 'bg-[#3F7D43]'
                        : step.state === 'active'
                          ? 'bg-[#C9822A]/45'
                          : 'bg-[#E6DCCB]'
                    }`}
                    aria-hidden="true"
                  />
                )}
                <span
                  className={`relative z-10 mt-0.5 h-6 w-6 shrink-0 rounded-full border-2 ${
                    step.state === 'done'
                      ? 'border-[#3F7D43] bg-[#3F7D43]'
                      : step.state === 'active'
                        ? 'border-[#A5601A] bg-[#A5601A]'
                        : 'border-[#CFC1AE] bg-white'
                  }`}
                />
                <div>
                  <p
                    className={`text-[15px] ${
                      step.state === 'pending'
                        ? 'font-medium text-[#7A6650]'
                        : 'font-bold text-[#4B2F13]'
                    }`}
                  >
                    {step.title}
                  </p>
                  <p className="mt-0.5 text-[13px] text-[#7A6650]">
                    {step.subtitle}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            {order.status === 'prete-payer-reste' && (
              <Link
                to={`/commande/${order.id}/payer-reste`}
                className="inline-flex h-11 items-center justify-center rounded-[10px] bg-[#A5601A] px-7 text-[14px] font-semibold text-white hover:bg-[#8E5013]"
              >
                Payer le reste · {formatFcfa(remaining)}
              </Link>
            )}

            {order.status === 'en-livraison' && (
              <button
                type="button"
                onClick={() => {
                  updateOrderStatus(order.id, 'livree')
                  // Next step after receiving the furniture: the review page.
                  navigate(`/mes-commandes/${order.id}/avis`)
                }}
                className="inline-flex h-11 cursor-pointer items-center justify-center rounded-[10px] bg-[#A5601A] px-7 text-[14px] font-semibold text-white hover:bg-[#8E5013]"
              >
                J’ai reçu mon meuble
              </button>
            )}

            {order.status === 'en-fabrication' && (
              <button
                type="button"
                onClick={handleMarkReadySms}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[10px] border border-[#E6DCCB] bg-[#FCF9F4] px-4 text-[13px] font-semibold text-[#A5601A] hover:border-[#A5601A]"
              >
                <Bell className="h-4 w-4" />
                Simuler le SMS « Meuble prêt »
              </button>
            )}

            {order.status !== 'probleme-signale' && order.status !== 'remboursee' && (
              <Link
                to={`/mes-commandes/${order.id}/signaler`}
                className="text-[13.5px] font-semibold text-[#9B2C24] underline underline-offset-2 hover:text-[#7A201A]"
              >
                Signaler un problème
              </Link>
            )}
          </div>
        </div>

        {/* Right column: delivery code + summary */}
        <div className="space-y-5 lg:col-span-4">
          <div className="rounded-[18px] border border-[#E7C9A2] bg-[#FCF6EC] p-6">
            <p className="text-[13.5px] font-medium text-[#6B543E]">
              {isPaidInFull ? 'Votre code de livraison' : 'Code de livraison'}
            </p>
            {isPaidInFull ? (
              <>
                <p className="mt-3 font-sans text-[32px] font-extrabold tracking-[0.22em] text-[#4B2F13]">
                  {formatCodeSpaced(order.deliveryCode ?? '4827')}
                </p>
                <p className="mt-2 text-[13px] text-[#6B543E]">
                  À donner au menuisier à la livraison.
                </p>
              </>
            ) : (
              <>
                <div className="mt-4 flex items-center gap-2.5 text-[#A5601A]">
                  <Lock className="h-5 w-5" />
                  <span className="flex gap-2">
                    {[0, 1, 2, 3].map((dot) => (
                      <span
                        key={dot}
                        className="h-2.5 w-2.5 rounded-full bg-[#C9A67D]"
                      />
                    ))}
                  </span>
                </div>
                <p className="mt-3 text-[13px] text-[#6B543E]">
                  Disponible après le paiement du reste.
                </p>
              </>
            )}
          </div>

          <div className="rounded-[18px] border border-[#E6DCCB] bg-white p-6">
            <h2 className="font-sans text-[17px] font-bold text-[#4B2F13]">
              Votre commande
            </h2>
            <div className="mt-4 flex items-center gap-3 border-b border-[#EFE6D8] pb-4">
              {order.image && (
                <img
                  src={order.image}
                  alt={order.title}
                  className="h-16 w-20 shrink-0 rounded-[10px] object-cover"
                />
              )}
              <div>
                <p className="text-[14.5px] font-bold text-[#4B2F13]">
                  {order.title}
                </p>
                <p className="mt-0.5 text-[12.5px] text-[#7A6650]">
                  {order.artisanName} · ★ {order.artisanRating ?? 4.8}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2.5 text-[13.5px]">
              <div className="flex items-center justify-between">
                <span className="text-[#7A6650]">
                  {isPaidInFull ? 'Payé' : 'Acompte payé'}
                </span>
                <span className="font-bold text-[#4B2F13] tabular-nums">
                  {formatFcfa(isPaidInFull ? total : order.paidAmountFcfa)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#7A6650]">Paiement</span>
                <span className="font-semibold text-[#3F7D43]">
                  Bloqué jusqu’à la livraison
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-7 rounded-[12px] bg-[#F3E9DC] px-5 py-3.5 text-[13.5px] text-[#5B452F]">
        {isPaidInFull
          ? 'Si le menuisier a livré et que vous ne signalez aucun problème sous 48 heures, la livraison est confirmée automatiquement.'
          : `Vous recevrez un SMS dès que votre meuble sera prêt. Vous paierez alors le reste (${formatFcfa(remaining)}) avant la livraison.`}
      </div>

      {/* SMS "Meuble prêt" Pop-up */}
      {smsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2C1A09]/50 p-4 backdrop-blur-[2px]"
          onClick={() => setSmsOpen(false)}
        >
          <div
            className="w-full max-w-[440px] rounded-[20px] border border-[#E6DCCB] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-[11.5px] font-bold uppercase tracking-[0.09em] text-[#A5601A]">
              SMS · SUNU MEUBLE
            </p>
            <h3 className="mt-1.5 font-display text-[24px] font-bold text-[#4B2F13]">
              Votre meuble est prêt !
            </h3>
            <p className="mt-2.5 rounded-[12px] bg-[#FBF8F3] p-4 text-[14px] leading-relaxed text-[#5E4A36] border border-[#EFE6D8]">
              Bonjour ! {order.artisanName} a terminé votre « {order.title} ».
              Payez le reste ({formatFcfa(remaining)}) sur SUNU MEUBLE pour
              recevoir votre code de livraison.
            </p>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setSmsOpen(false)}
                className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center rounded-[10px] border border-[#E6DCCB] bg-white text-[14px] font-semibold text-[#4B2F13]"
              >
                Plus tard
              </button>
              <Link
                to={`/commande/${order.id}/payer-reste`}
                className="inline-flex h-11 flex-1 items-center justify-center rounded-[10px] bg-[#A5601A] text-[14px] font-semibold text-white hover:bg-[#8E5013]"
              >
                Payer le reste
              </Link>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
