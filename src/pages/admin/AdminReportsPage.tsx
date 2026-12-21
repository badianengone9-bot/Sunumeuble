import { Link, useNavigate } from 'react-router-dom'
import { useAdminData } from '../../context/useAdminData'
import { btnSmall, DataTable, InfoNote, PageHeader, StatCard, Thumb, ViewLink } from '../../components/admin/AdminUI'
import { isThisMonth, ReportPill } from '../../components/admin/adminStatus'
import { formatDayShort } from '../../utils/dates'

export function AdminReportsPage() {
  const { reports, orders, carpenters } = useAdminData()
  const navigate = useNavigate()

  const open = reports.filter((r) => r.status === 'ouvert').length
  const ongoing = reports.filter((r) => r.status === 'en-cours').length
  const resolved = reports.filter((r) => r.status === 'resolu' && isThisMonth(r.resolvedAt)).length
  const rank = { ouvert: 0, 'en-cours': 1, resolu: 2 }
  const rows = [...reports].sort(
    (a, b) => rank[a.status] - rank[b.status] || b.createdAt.localeCompare(a.createdAt),
  )

  return (
    <div>
      <PageHeader
        eyebrow="Litiges clients"
        title="Signalements"
        subtitle="Quand un client signale un problème, l’argent reste bloqué jusqu’à la décision."
      />

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <StatCard label="Ouverts" value={open} sub="à traiter sous 48 h" tone="red" serif />
        <StatCard label="En cours" value={ongoing} sub="menuisier contacté" tone="orange" serif />
        <StatCard
          label="Résolus ce mois"
          value={resolved}
          sub="réparation, échange ou remboursement"
          tone="green"
          serif
        />
      </div>

      <div className="mt-8">
        <DataTable head={['N°', 'Commande', 'Problème', 'Date', 'Statut', '']} minWidth={900}>
          {rows.map((r) => {
            const order = orders.find((o) => o.id === r.orderId)
            const artisan = carpenters.find((c) => c.id === order?.artisanId)?.name
            return (
              <tr
                key={r.id}
                onClick={() => navigate(`/admin/signalements/${r.id}`)}
                className={`cursor-pointer transition-colors ${
                  r.status === 'ouvert' ? 'bg-[#FBF5EE] hover:bg-[#F8EEE2]' : 'hover:bg-[#FBF5EE]'
                }`}
              >
                <td className="whitespace-nowrap text-[15px] font-semibold text-[#2A1A0B]">{r.id}</td>
                <td>
                  <div className="flex items-center gap-3">
                    {order && <Thumb src={order.image} />}
                    <div>
                      <p className="text-[15px] font-semibold text-[#2A1A0B]">
                        {r.orderId} · {order?.furniture}
                      </p>
                      <p className="max-w-[220px] text-[14px] text-[#7A6650]">
                        {order?.client} · {artisan}
                      </p>
                    </div>
                  </div>
                </td>
                <td>
                  <p className="max-w-[220px] text-[15px] font-semibold text-[#2A1A0B]">{r.problem}</p>
                  {r.photo && <p className="text-[14px] text-[#7A6650]">photo jointe</p>}
                </td>
                <td className="whitespace-nowrap text-[15px] text-[#2A1A0B]">{formatDayShort(r.createdAt)}</td>
                <td>
                  <ReportPill report={r} />
                </td>
                <td onClick={(e) => e.stopPropagation()}>
                  {r.status === 'ouvert' ? (
                    <Link to={`/admin/signalements/${r.id}`} className={btnSmall}>
                      Traiter
                    </Link>
                  ) : (
                    <ViewLink to={`/admin/signalements/${r.id}`} />
                  )}
                </td>
              </tr>
            )
          })}
        </DataTable>
      </div>

      <InfoNote className="mt-6">
        Règle : le client a 48 heures après la livraison pour signaler un problème. Sans signalement, la
        livraison est confirmée et le menuisier est payé.
      </InfoNote>
    </div>
  )
}
