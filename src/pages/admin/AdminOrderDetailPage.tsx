import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Check } from 'lucide-react'
import { blockedOf, commissionOf, formatF, payoutOf, type AdminOrder } from '../../data/admin'
import { useAdminData } from '../../context/useAdminData'
import { btnOutline, btnPrimary, card, CardTitle, PageHeader, Row } from '../../components/admin/AdminUI'
import { payoutState, priceLabel } from '../../components/admin/adminStatus'
import { formatDayLong, formatDayShort, formatTime } from '../../utils/dates'

interface Step {
  title: string
  sub: string
}

function stepsOf(order: AdminOrder, artisanName: string): { steps: Step[]; done: number } {
  const date = `${formatDayLong(order.paidAt).replace(/^\w/, (c) => c.toUpperCase())} · ${order.method}`
  const making: Step = {
    title: order.type === 'sur-commande' ? 'En fabrication' : 'Préparation',
    sub: order.readyBy
      ? `Prête vers le ${formatDayShort(order.readyBy)}`
      : order.status === 'payee'
        ? `En attente de ${artisanName}`
        : 'Le menuisier prépare le meuble',
  }
  const delivery: Step = {
    title: 'Livraison',
    sub: order.deliveredAt
      ? `Confirmée le ${formatDayShort(order.deliveredAt)} par le code du client`
      : 'Le menuisier saisit le code du client',
  }
  const payout: Step = {
    title: 'Versement au menuisier',
    sub: order.payoutAt
      ? `${formatF(payoutOf(order))} versés le ${formatDayShort(order.payoutAt)}`
      : `${formatF(payoutOf(order))} après la livraison`,
  }

  if (order.deposit) {
    const rest = order.price - order.deposit
    const steps: Step[] = [
      { title: `Acompte payé · ${formatF(order.deposit)}`, sub: date },
      making,
      {
        title: order.paid >= order.price ? `Reste payé · ${formatF(rest)}` : 'Meuble prêt · reste à payer',
        sub: `${formatF(rest)} demandés au client par SMS`,
      },
      delivery,
      payout,
    ]
    const done = {
      payee: 1,
      'en-fabrication': order.ready ? 2 : 1,
      'en-livraison': order.paid >= order.price ? 3 : 2,
      livree: order.payoutAt ? 5 : 4,
      probleme: 4,
      remboursee: 0,
    }[order.status]
    return { steps, done }
  }

  const steps: Step[] = [{ title: `Payé en entier · ${formatF(order.price)}`, sub: date }, making, delivery, payout]
  const done = {
    payee: 1,
    'en-fabrication': 1,
    'en-livraison': 2,
    livree: order.payoutAt ? 4 : 3,
    probleme: 3,
    remboursee: 0,
  }[order.status]
  return { steps, done }
}

export function AdminOrderDetailPage() {
  const { orderId } = useParams()
  const { orders, carpenters, reports, sendSms, refundOrder, confirmPayout } = useAdminData()
  const order = orders.find((o) => o.id === orderId)
  const [smsOpen, setSmsOpen] = useState(false)
  const [smsText, setSmsText] = useState('')
  const [smsError, setSmsError] = useState('')
  const [smsSent, setSmsSent] = useState(false)
  const [refundOpen, setRefundOpen] = useState(false)
  const cancelRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!refundOpen) return
    cancelRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setRefundOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [refundOpen])

  if (!order) {
    return (
      <div>
        <PageHeader
          back={{ to: '/admin/commandes', label: 'Commandes' }}
          eyebrow="Commande introuvable"
          title="Cette commande n’existe pas"
          subtitle={`Aucune commande ne porte le numéro ${orderId}.`}
        />
      </div>
    )
  }

  const carpenter = carpenters.find((c) => c.id === order.artisanId)
  const artisanName = carpenter?.name ?? order.artisanId
  const report = reports.find((r) => r.orderId === order.id && r.status !== 'resolu')
  const { steps, done } = stepsOf(order, artisanName)
  const state = payoutState(order)
  const refunded = order.status === 'remboursee'
  const canRefund = ['payee', 'en-fabrication', 'en-livraison'].includes(order.status)

  function handleSms(e: FormEvent) {
    e.preventDefault()
    if (!smsText.trim()) {
      setSmsError('Écrivez le message à envoyer.')
      return
    }
    sendSms(order!.id, smsText.trim())
    setSmsText('')
    setSmsError('')
    setSmsOpen(false)
    setSmsSent(true)
  }

  const note = {
    attente: 'L’argent reste bloqué jusqu’à la confirmation de la livraison par le code.',
    bloque: 'Un signalement est ouvert : l’argent reste bloqué jusqu’à la décision.',
    'a-verser': `Livraison confirmée : ${formatF(payoutOf(order))} à verser à ${artisanName} sur ${carpenter?.payoutMethod ?? 'Wave'}.`,
    verse: `Versé le ${order.payoutAt ? formatDayShort(order.payoutAt) : ''} sur le compte ${carpenter?.payoutMethod ?? 'Wave'} du menuisier.`,
    rembourse: `Remboursé au client le ${order.refundedAt ? formatDayShort(order.refundedAt) : ''} sur ${order.method}. Le menuisier n’est pas payé.`,
  }[state]

  return (
    <div>
      <PageHeader
        back={{ to: '/admin/commandes', label: 'Commandes' }}
        eyebrow={`Commande N° ${order.id} · ${order.type === 'sur-commande' ? 'Sur commande' : 'Déjà fabriqué'}`}
        title={`${order.furniture} · ${order.client}`}
        subtitle={`Payée le ${formatDayLong(order.paidAt)} · ${artisanName}`}
      />

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_330px]">
        <div className="flex flex-col gap-6">
          <section className={`${card} px-6 py-7 sm:px-7`}>
            <CardTitle>Avancement</CardTitle>
            {refunded && (
              <p className="mt-4 rounded-[10px] bg-[#EEE8E1] px-4 py-3 text-[14.5px] text-[#5C4A38]">
                Commande annulée et remboursée{order.refundedAt ? ` le ${formatDayShort(order.refundedAt)}` : ''}.
              </p>
            )}
            <ol className="mt-6 space-y-6">
              {steps.map((step, i) => {
                const isDone = !refunded && i < done
                const isCurrent = !refunded && i === done && order.status !== 'probleme'
                const blocked = order.status === 'probleme' && i === done
                return (
                  <li key={step.title} className="flex gap-4">
                    <span
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                        isDone
                          ? 'bg-[#3F7D43] text-white'
                          : isCurrent
                            ? 'bg-[#A5601A]'
                            : blocked
                              ? 'border-2 border-[#B23A2B] bg-white'
                              : 'border-2 border-[#E6DCCB] bg-white'
                      }`}
                      aria-hidden="true"
                    >
                      {isDone && <Check className="h-4 w-4" strokeWidth={3} />}
                      {isCurrent && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                    </span>
                    <div>
                      <p
                        className={`text-[16px] font-semibold ${
                          isDone || isCurrent ? 'text-[#2A1A0B]' : 'text-[#6B543E]'
                        }`}
                      >
                        {step.title}
                        <span className="sr-only">
                          {isDone ? ' (fait)' : isCurrent ? ' (en cours)' : blocked ? ' (bloqué)' : ''}
                        </span>
                      </p>
                      <p className={`mt-0.5 text-[14.5px] ${blocked ? 'text-[#B23A2B]' : 'text-[#7A6650]'}`}>
                        {blocked ? 'Bloqué par un signalement du client' : step.sub}
                      </p>
                    </div>
                  </li>
                )
              })}
            </ol>
          </section>

          <section className={`${card} px-6 py-7 sm:px-7`}>
            <CardTitle>Client et livraison</CardTitle>
            <dl className="mt-4">
              <Row label="Client" value={order.client} />
              <Row label="Téléphone" value={order.clientPhone} />
              <Row label="Adresse" value={order.address} />
              <Row label="Menuisier" value={`${artisanName}${carpenter ? ` · ${carpenter.area}` : ''}`} />
            </dl>
          </section>
        </div>

        <div className="flex flex-col gap-6">
          <section className={`${card} px-6 py-7`}>
            <CardTitle>Paiement</CardTitle>
            <dl className="mt-4">
              <Row label={priceLabel(order.furniture)} value={formatF(order.price)} />
              {order.deposit ? (
                <>
                  <Row label={`Acompte payé (${order.method})`} value={formatF(order.deposit)} />
                  <Row
                    label={order.paid >= order.price ? 'Reste payé' : 'Reste à payer'}
                    value={formatF(order.price - order.deposit)}
                  />
                </>
              ) : (
                <Row label={`Payé (${order.method})`} value={formatF(order.paid)} />
              )}
            </dl>
            <div className="my-3 h-px bg-[#E6DCCB]" />
            <dl>
              <div className="flex items-center justify-between gap-4 py-2">
                <dt className="text-[17px] font-semibold text-[#4B2F13]">Argent bloqué</dt>
                <dd className="text-[20px] font-bold tabular-nums text-[#A5601A]">
                  {formatF(blockedOf(order))}
                </dd>
              </div>
              <Row
                label="Commission SUNU MEUBLE (10 %)"
                value={<span className="text-[#3F7D43]">{refunded ? formatF(0) : formatF(commissionOf(order))}</span>}
              />
              <Row label="À verser au menuisier" value={refunded ? formatF(0) : formatF(payoutOf(order))} />
            </dl>
            <p
              className={`mt-4 rounded-[14px] px-5 py-4 text-[15px] leading-relaxed ${
                state === 'bloque'
                  ? 'bg-[#FBEDEB] text-[#9B2C24]'
                  : state === 'verse'
                    ? 'bg-[#EEF4EC] text-[#2F5A28]'
                    : 'bg-[#FBF1E6] text-[#4B2F13]'
              }`}
            >
              {note}
            </p>
          </section>

          <section className={`${card} px-6 py-7`}>
            <CardTitle>Actions</CardTitle>
            <div className="mt-5 flex flex-col gap-3">
              {state === 'a-verser' && (
                <button type="button" onClick={() => confirmPayout(order.id)} className={`${btnPrimary} h-[52px]`}>
                  Confirmer le versement
                </button>
              )}
              {report && (
                <Link to={`/admin/signalements/${report.id}`} className={`${btnPrimary} h-[52px]`}>
                  Traiter le signalement
                </Link>
              )}

              {smsOpen ? (
                <form onSubmit={handleSms} className="rounded-[14px] border border-[#E6DCCB] p-4">
                  <label htmlFor="sms" className="text-[14px] font-semibold text-[#4B2F13]">
                    SMS à {order.client} ({order.clientPhone})
                  </label>
                  <textarea
                    id="sms"
                    rows={3}
                    maxLength={300}
                    value={smsText}
                    onChange={(e) => setSmsText(e.target.value)}
                    className="mt-2 w-full resize-none rounded-[10px] border border-[#E6DCCB] px-3 py-2 text-[14.5px] text-[#2A1A0B] outline-none focus:border-[#A5601A]"
                    placeholder="Bonjour, votre armoire est en fabrication…"
                    autoFocus
                  />
                  {smsError && <p className="mt-1 text-[13.5px] text-[#B23A2B]">{smsError}</p>}
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSmsOpen(false)
                        setSmsError('')
                      }}
                      className={`${btnOutline} h-10 flex-1 px-3 text-[14px]`}
                    >
                      Annuler
                    </button>
                    <button type="submit" className={`${btnPrimary} h-10 flex-1 px-3 text-[14px]`}>
                      Envoyer
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSmsOpen(true)
                    setSmsSent(false)
                  }}
                  className={`${btnOutline} h-[52px]`}
                >
                  Envoyer un SMS au client
                </button>
              )}
              {smsSent && (
                <p role="status" className="text-[14px] font-medium text-[#3F7D43]">
                  ✓ SMS envoyé à {order.client}.
                </p>
              )}

              {canRefund && (
                <button type="button" onClick={() => setRefundOpen(true)} className={`${btnOutline} h-[52px]`}>
                  Annuler et rembourser
                </button>
              )}
            </div>

            {order.sms.length > 0 && (
              <div className="mt-5 border-t border-[#EFE6D8] pt-4">
                <p className="text-[13.5px] font-semibold text-[#7A6650]">SMS envoyés</p>
                <ul className="mt-2 space-y-2">
                  {[...order.sms].reverse().map((s) => (
                    <li key={s.at} className="rounded-[10px] bg-[#FBF8F3] px-3 py-2 text-[14px] text-[#2A1A0B]">
                      {s.text}
                      <span className="mt-0.5 block text-[12.5px] text-[#7A6650]">
                        {formatDayShort(s.at)} à {formatTime(s.at)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>
      </div>

      {refundOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2C1A09]/50 p-4 backdrop-blur-[2px]"
          onClick={() => setRefundOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="refund-title"
            className="w-full max-w-[440px] rounded-[20px] border border-[#E6DCCB] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="refund-title" className="font-display text-[24px] font-bold text-[#4B2F13]">
              Annuler et rembourser ?
            </h2>
            <p className="mt-2 text-[14.5px] leading-relaxed text-[#6B543E]">
              {order.client} recevra un remboursement de{' '}
              <strong className="text-[#4B2F13]">{formatF(order.paid)}</strong> sur {order.method}. La commande{' '}
              {order.id} sera annulée et le menuisier ne sera pas payé.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
              <button
                ref={cancelRef}
                type="button"
                onClick={() => setRefundOpen(false)}
                className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center rounded-[10px] border border-[#4B2F13] bg-white text-[14px] font-semibold text-[#4B2F13] hover:bg-[#F3E9DC]"
              >
                Garder la commande
              </button>
              <button
                type="button"
                onClick={() => {
                  refundOrder(order.id)
                  setRefundOpen(false)
                }}
                className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center rounded-[10px] bg-[#9B2C24] text-[14px] font-semibold text-white hover:bg-[#82241D]"
              >
                Annuler et rembourser
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
