import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Check } from 'lucide-react'
import { formatF, type AdminCarpenter, type AdminOrder, type AdminReport, type ReportDecision } from '../../data/admin'
import { useAdminData } from '../../context/useAdminData'
import { btnOutline, btnPrimary, card, CardTitle, Eyebrow, PageHeader, Row } from '../../components/admin/AdminUI'
import { DECISION_LABEL, furnitureNoun } from '../../components/admin/adminStatus'
import { formatDayLong, formatDayShort, formatTime } from '../../utils/dates'

const DECISIONS: ReportDecision[] = ['reparation', 'echange', 'remboursement']

function suggestedMessage(decision: ReportDecision, order: AdminOrder, artisan: string): string {
  const { the, e } = furnitureNoun(order.furniture)
  if (decision === 'remboursement') {
    return `${the} sera remboursé${e} sur ${order.method} sous 24 heures.`
  }
  const verb = decision === 'reparation' ? `réparé${e}` : `échangé${e}`
  return `${the} sera ${verb} par ${artisan}. L’argent reste bloqué jusqu’à la nouvelle livraison.`
}

function tel(phone: string) {
  return `tel:+221${phone.replace(/\D/g, '')}`
}

export function AdminReportDetailPage() {
  const { reportId } = useParams()
  const { reports, orders, carpenters, decideReport } = useAdminData()
  const navigate = useNavigate()
  const report = reports.find((r) => r.id === reportId)
  const order = orders.find((o) => o.id === report?.orderId)
  const carpenter = carpenters.find((c) => c.id === order?.artisanId)

  const [decision, setDecision] = useState<ReportDecision | null>(null)
  const [message, setMessage] = useState('')
  const [touched, setTouched] = useState(false)
  const [error, setError] = useState('')

  if (!report || !order) {
    return (
      <PageHeader
        back={{ to: '/admin/signalements', label: 'Signalements' }}
        eyebrow="Signalement introuvable"
        title="Ce signalement n’existe pas"
        subtitle={`Aucun signalement ne porte le numéro ${reportId}.`}
      />
    )
  }

  const artisan = carpenter?.name ?? order.artisanId
  const resolved = report.status === 'resolu'
  const statusLabel = { ouvert: 'Ouvert', 'en-cours': 'En cours', resolu: 'Résolu' }[report.status]

  function choose(d: ReportDecision) {
    setDecision(d)
    setError('')
    if (!touched) setMessage(suggestedMessage(d, order!, artisan))
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!decision) {
      setError('Choisissez une décision.')
      return
    }
    if (!message.trim()) {
      setError('Écrivez le message envoyé au client et au menuisier.')
      return
    }
    decideReport(report!.id, decision, message.trim())
    navigate(`/admin/signalements/${report!.id}/decision`, { replace: true })
  }

  return (
    <div>
      <PageHeader
        back={{ to: '/admin/signalements', label: 'Signalements' }}
        eyebrow={`Signalement N° ${report.id} · ${statusLabel}`}
        title={report.problem}
        subtitle={`Commande ${order.id} · ${order.furniture} · envoyé le ${formatDayLong(report.createdAt)} à ${formatTime(report.createdAt)}`}
      />

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-6">
          <section className={`${card} px-6 py-7 sm:px-7`}>
            <CardTitle>Message du client</CardTitle>
            <p className="mt-5 text-[16px] leading-relaxed text-[#2A1A0B]">« {report.message} »</p>
            {report.photo && (
              <figure className="mt-6">
                <img
                  src={report.photo}
                  alt={`Photo du ${order.furniture.toLowerCase()} envoyée par ${order.client}`}
                  className="aspect-[2/1] w-full rounded-[16px] object-cover"
                />
                <figcaption className="mt-4 text-[14.5px] text-[#7A6650]">
                  Photo envoyée par {order.client}
                </figcaption>
              </figure>
            )}
          </section>

          <section className={`${card} px-6 py-7 sm:px-7`}>
            <CardTitle>La commande</CardTitle>
            <dl className="mt-4">
              <Row label="Client" value={`${order.client} · ${order.clientPhone}`} />
              <Row label="Menuisier" value={`${artisan}${carpenter ? ` · ${carpenter.area}` : ''}`} />
              <Row label="Payé par le client" value={`${formatF(order.paid)} (${order.method})`} />
              <div className="flex items-center justify-between gap-4 pt-3">
                <dt className="text-[17px] font-semibold text-[#4B2F13]">
                  {order.status === 'remboursee' ? 'Remboursé' : 'Argent bloqué'}
                </dt>
                <dd className="text-[20px] font-bold tabular-nums text-[#A5601A]">{formatF(order.paid)}</dd>
              </div>
            </dl>
          </section>
        </div>

        <div className="flex flex-col gap-6">
          <section className={`${card} px-6 py-7`}>
            <CardTitle>Décision</CardTitle>
            {resolved ? (
              <div className="mt-4">
                <p className="text-[16px] font-semibold text-[#2A1A0B]">
                  {report.decision ? DECISION_LABEL[report.decision] : 'Résolu'}
                </p>
                {report.resolvedAt && (
                  <p className="mt-1 text-[14px] text-[#7A6650]">Décidé le {formatDayShort(report.resolvedAt)}</p>
                )}
                {report.decisionMessage && (
                  <p className="mt-4 rounded-[12px] bg-[#FBF8F3] px-4 py-3 text-[14.5px] text-[#2A1A0B]">
                    « {report.decisionMessage} »
                  </p>
                )}
                <Link to={`/admin/commandes/${order.id}`} className={`${btnOutline} mt-6 h-[52px] w-full`}>
                  Voir la commande
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate>
                <p className="mt-3 text-[15px] text-[#7A6650]">
                  Après avoir contacté le client et le menuisier :
                </p>
                <div role="radiogroup" aria-label="Décision" className="mt-5 flex flex-col gap-3">
                  {DECISIONS.map((d) => {
                    const active = decision === d
                    return (
                      <button
                        key={d}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => choose(d)}
                        className={`flex h-[54px] cursor-pointer items-center gap-3 rounded-[12px] border-[1.5px] px-4 text-left text-[15.5px] transition-colors ${
                          active
                            ? 'border-[#A5601A] bg-[#FBF1E6] font-semibold text-[#2A1A0B]'
                            : 'border-[#E6DCCB] bg-white text-[#2A1A0B] hover:bg-[#FBF8F3]'
                        }`}
                      >
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                            active ? 'border-[#A5601A] bg-[#A5601A]' : 'border-[#B9AA95] bg-white'
                          }`}
                          aria-hidden="true"
                        >
                          {active && <span className="h-2 w-2 rounded-full bg-white" />}
                        </span>
                        {DECISION_LABEL[d]}
                      </button>
                    )
                  })}
                </div>

                <label htmlFor="decision-msg" className="mt-6 block text-[14px] font-semibold text-[#4B2F13]">
                  Message aux deux parties
                </label>
                <textarea
                  id="decision-msg"
                  rows={3}
                  maxLength={300}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value)
                    setTouched(true)
                  }}
                  placeholder="Le lit sera remboursé sur Wave sous 24 heures."
                  className="mt-2 w-full resize-none rounded-[12px] border border-[#E6DCCB] bg-white px-4 py-3 text-[15px] text-[#2A1A0B] outline-none placeholder:text-[#A8987F] focus:border-[#A5601A]"
                />
                {error && (
                  <p role="alert" className="mt-2 text-[14px] font-medium text-[#B23A2B]">
                    {error}
                  </p>
                )}
                <button type="submit" className={`${btnPrimary} mt-7 h-[52px] w-full`}>
                  Enregistrer la décision
                </button>
              </form>
            )}
          </section>

          <section className={`${card} flex flex-col gap-3 px-6 py-6`}>
            {carpenter && (
              <a href={tel(carpenter.phone)} className={`${btnOutline} h-[52px]`}>
                Appeler le menuisier
              </a>
            )}
            <a href={tel(order.clientPhone)} className={`${btnOutline} h-[52px]`}>
              Appeler le client
            </a>
          </section>
        </div>
      </div>
    </div>
  )
}

/* ---------- « Décision enregistrée » ---------- */

function outcome(report: AdminReport, order: AdminOrder, carpenter?: AdminCarpenter) {
  const artisan = carpenter?.name ?? order.artisanId
  const sms = 'Le client et le menuisier reçoivent un SMS avec la décision.'
  switch (report.decision) {
    case 'remboursement':
      return {
        lead: `Le client ${order.client} est remboursé de ${formatF(order.paid)} sur son compte ${order.method}.`,
        steps: [
          `Le remboursement part sur ${order.method} sous 24 heures.`,
          sms,
          `La commande ${order.id} passe en « Remboursée ». Le menuisier n’est pas payé.`,
        ],
      }
    case 'reparation':
      return {
        lead: `${artisan} répare le meuble de ${order.client}.`,
        steps: [
          'Le menuisier contacte le client sous 48 heures pour organiser la réparation.',
          sms,
          `La commande ${order.id} repasse « En livraison ». L’argent reste bloqué jusqu’à la nouvelle livraison.`,
        ],
      }
    default:
      return {
        lead: `${artisan} remplace le meuble de ${order.client}.`,
        steps: [
          'Le menuisier prépare un nouveau meuble et le livre au client.',
          sms,
          `La commande ${order.id} repasse « En livraison ». L’argent reste bloqué jusqu’à la nouvelle livraison.`,
        ],
      }
  }
}

export function AdminReportDecisionPage() {
  const { reportId } = useParams()
  const { reports, orders, carpenters } = useAdminData()
  const report = reports.find((r) => r.id === reportId)
  const order = orders.find((o) => o.id === report?.orderId)

  if (!report || !order || report.status !== 'resolu') {
    return (
      <PageHeader
        back={{ to: '/admin/signalements', label: 'Signalements' }}
        eyebrow="Signalement"
        title="Aucune décision enregistrée"
        subtitle="Ce signalement n’a pas encore de décision."
      />
    )
  }

  const { lead, steps } = outcome(report, order, carpenters.find((c) => c.id === order.artisanId))

  return (
    <section className={`${card} px-6 py-12 text-center sm:px-12 lg:mt-10`}>
      <span className="mx-auto flex h-[76px] w-[76px] items-center justify-center rounded-full bg-[#E8F0E4] text-[#3F7D43]">
        <Check className="h-9 w-9" strokeWidth={3} aria-hidden="true" />
      </span>
      <div className="mt-6">
        <Eyebrow>Signalement N° {report.id} · Résolu</Eyebrow>
      </div>
      <h1 className="mt-4 font-sans text-[32px] font-bold text-[#4B2F13] sm:text-[34px]">Décision enregistrée</h1>
      <p className="mx-auto mt-4 max-w-[560px] text-[16.5px] text-[#7A6650]">{lead}</p>

      <div className="mx-auto mt-6 max-w-[800px] rounded-[18px] border border-[#E6DCCB] bg-[#FBF8F3] px-6 py-6 text-left">
        <h2 className="font-sans text-[18px] font-semibold text-[#4B2F13]">Ce qui se passe maintenant</h2>
        <ol className="mt-4 space-y-4">
          {steps.map((s, i) => (
            <li key={i} className="flex items-center gap-3 text-[15.5px] text-[#2A1A0B]">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F3E9DC] text-[13px] font-bold text-[#4B2F13]">
                {i + 1}
              </span>
              {s}
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
        <Link to="/admin/signalements" className={`${btnPrimary} h-[52px] sm:w-[260px]`}>
          Retour aux signalements
        </Link>
        <Link to={`/admin/commandes/${order.id}`} className={`${btnOutline} h-[52px] sm:w-[220px]`}>
          Voir la commande
        </Link>
      </div>
    </section>
  )
}
