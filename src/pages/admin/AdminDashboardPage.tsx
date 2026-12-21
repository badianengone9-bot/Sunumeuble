import { Link, useNavigate } from 'react-router-dom'
import { blockedOf, commissionOf, formatF, payoutOf } from '../../data/admin'
import { useAdminData } from '../../context/useAdminData'
import { DataTable, PageHeader, Pill, StatCard, Thumb, type PillTone } from '../../components/admin/AdminUI'
import { isThisMonth, OrderPill } from '../../components/admin/adminStatus'

interface Task {
  key: string
  tag: string
  tone: PillTone
  title: string
  sub: string
  action: string
  to: string
}

const outlineBtn =
  'inline-flex h-12 w-full shrink-0 items-center justify-center rounded-[12px] border-[1.5px] border-[#4B2F13] bg-white px-6 text-[16px] font-semibold text-[#4B2F13] transition-colors hover:bg-[#F3E9DC] sm:w-[180px]'

export function AdminDashboardPage() {
  const { orders, reports, carpenters, pubs } = useAdminData()
  const navigate = useNavigate()
  const artisan = (id: string) => carpenters.find((c) => c.id === id)?.name ?? id

  const monthOrders = orders.filter((o) => isThisMonth(o.paidAt))
  const live = monthOrders.filter((o) => o.status !== 'remboursee')
  const inProgress = monthOrders.filter((o) => !['livree', 'remboursee'].includes(o.status)).length
  const delivered = monthOrders.filter((o) => o.status === 'livree').length
  const sales = live.reduce((sum, o) => sum + o.price, 0)
  const commissions = live.reduce((sum, o) => sum + commissionOf(o), 0)
  const blocked = orders.reduce((sum, o) => sum + blockedOf(o), 0)

  const now = new Date()
  const month = now.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
  const time = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

  const tasks: Task[] = [
    ...reports
      .filter((r) => r.status === 'ouvert')
      .map((r): Task => {
        const order = orders.find((o) => o.id === r.orderId)
        return {
          key: r.id,
          tag: 'Signalement',
          tone: 'red',
          title: `${r.short} · ${order?.client ?? ''}`,
          sub: `Commande ${r.orderId} · argent bloqué tant que ce n’est pas réglé`,
          action: 'Traiter',
          to: `/admin/signalements/${r.id}`,
        }
      }),
    ...orders
      .filter((o) => o.status === 'livree' && !o.payoutAt)
      .map(
        (o): Task => ({
          key: `pay-${o.id}`,
          tag: 'Versement',
          tone: 'green',
          title: `${formatF(payoutOf(o))} à verser à ${artisan(o.artisanId)}`,
          sub: `Livraison confirmée par code · commande ${o.id}`,
          action: 'Voir',
          to: `/admin/commandes/${o.id}`,
        }),
      ),
    ...carpenters
      .filter((c) => c.status === 'a-verifier')
      .map((c): Task => {
        const waiting = pubs.filter((p) => p.artisanId === c.id && p.status === 'a-examiner').length
        return {
          key: `acc-${c.id}`,
          tag: 'Compte',
          tone: 'orange',
          title: `Atelier ${c.name} à vérifier`,
          sub: `${c.phoneVerified ? 'Numéro vérifié par SMS' : 'Numéro non vérifié'} · ${waiting} réalisation${waiting > 1 ? 's' : ''} en attente`,
          action: 'Examiner',
          to: `/admin/menuisiers?atelier=${c.id}`,
        }
      }),
  ]
  const toReview = pubs.filter((p) => p.status === 'a-examiner')
  if (toReview.length > 0) {
    tasks.push({
      key: 'pubs',
      tag: 'Publication',
      tone: 'beige',
      title: `${toReview.length} publication${toReview.length > 1 ? 's' : ''} à examiner`,
      sub: toReview.map((p) => p.name).join(' · '),
      action: 'Examiner',
      to: '/admin/publications',
    })
  }

  const latest = [...orders].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 3)

  return (
    <div>
      <PageHeader
        eyebrow="Pilotage de la plateforme"
        title="Tableau de bord"
        subtitle={`${month[0].toUpperCase()}${month.slice(1)} · mis à jour à ${time}`}
      />

      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Commandes ce mois"
          value={monthOrders.length}
          sub={`${inProgress} en cours · ${delivered} livrée${delivered > 1 ? 's' : ''}`}
        />
        <StatCard label="Ventes du mois" value={formatF(sales)} sub="payées par Wave ou Orange Money" />
        <StatCard
          label="Commissions (10 %)"
          value={formatF(commissions)}
          sub="revenu de SUNU MEUBLE"
          tone="green"
        />
        <StatCard label="Argent bloqué" value={formatF(blocked)} sub="en attente de livraison" tone="orange" />
      </div>

      <h2 className="mt-11 font-sans text-[22px] font-semibold text-[#4B2F13]">À traiter en priorité</h2>
      <div className="mt-5 overflow-hidden rounded-[18px] border border-[#E6DCCB] bg-white">
        {tasks.length === 0 ? (
          <p className="px-7 py-8 text-[15px] text-[#7A6650]">Rien à traiter pour le moment.</p>
        ) : (
          <ul className="divide-y divide-[#EFE6D8]">
            {tasks.map((t) => (
              <li key={t.key} className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:px-7">
                <span className="shrink-0">
                  <Pill tone={t.tone}>{t.tag}</Pill>
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[16px] font-semibold text-[#2A1A0B]">{t.title}</p>
                  <p className="mt-1 text-[14.5px] text-[#7A6650]">{t.sub}</p>
                </div>
                <Link to={t.to} className={outlineBtn}>
                  {t.action}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <h2 className="mt-11 font-sans text-[22px] font-semibold text-[#4B2F13]">Dernières commandes</h2>
      <div className="mt-5">
        <DataTable head={['N°', 'Meuble · Menuisier', 'Client', 'Montant', 'Statut']} minWidth={760}>
          {latest.map((o) => (
            <tr
              key={o.id}
              onClick={() => navigate(`/admin/commandes/${o.id}`)}
              className="cursor-pointer transition-colors hover:bg-[#FBF5EE]"
            >
              <td className="text-[15px] text-[#2A1A0B]">
                <Link to={`/admin/commandes/${o.id}`} className="hover:underline">
                  {o.id}
                </Link>
              </td>
              <td>
                <div className="flex items-center gap-3">
                  <Thumb src={o.image} />
                  <div>
                    <p className="text-[15px] font-semibold text-[#2A1A0B]">{o.furniture}</p>
                    <p className="text-[14px] text-[#7A6650]">{artisan(o.artisanId)}</p>
                  </div>
                </div>
              </td>
              <td className="text-[15px] text-[#2A1A0B]">{o.client}</td>
              <td className="whitespace-nowrap text-[15px] tabular-nums text-[#2A1A0B]">{formatF(o.price)}</td>
              <td>
                <OrderPill order={o} long />
              </td>
            </tr>
          ))}
        </DataTable>
      </div>
    </div>
  )
}
