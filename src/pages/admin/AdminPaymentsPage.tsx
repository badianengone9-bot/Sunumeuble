import { useNavigate } from 'react-router-dom'
import { blockedOf, commissionOf, formatF, maskPhone, payoutOf } from '../../data/admin'
import { useAdminData } from '../../context/useAdminData'
import { DataTable, InfoNote, PageHeader, StatCard } from '../../components/admin/AdminUI'
import { isThisMonth, PayoutPill, payoutState, type PayoutState } from '../../components/admin/adminStatus'

const ORDER: Record<PayoutState, number> = { 'a-verser': 0, verse: 1, bloque: 2, attente: 3, rembourse: 4 }

export function AdminPaymentsPage() {
  const { orders, carpenters } = useAdminData()
  const navigate = useNavigate()

  const blockedOrders = orders.filter((o) => blockedOf(o) > 0)
  const blocked = blockedOrders.reduce((s, o) => s + blockedOf(o), 0)
  const toPay = orders.filter((o) => payoutState(o) === 'a-verser')
  const paidOut = orders.filter((o) => o.payoutAt && isThisMonth(o.payoutAt))
  const commissions = orders
    .filter((o) => isThisMonth(o.paidAt) && o.status !== 'remboursee')
    .reduce((s, o) => s + commissionOf(o), 0)

  const rows = [...orders].sort((a, b) => {
    const diff = ORDER[payoutState(a)] - ORDER[payoutState(b)]
    if (diff !== 0) return diff
    return (b.payoutAt ?? b.updatedAt).localeCompare(a.payoutAt ?? a.updatedAt)
  })

  return (
    <div>
      <PageHeader
        eyebrow="Argent de la plateforme"
        title="Paiements et versements"
        subtitle="Wave et Orange Money · l’argent est versé au menuisier après la livraison."
      />

      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Argent bloqué"
          value={formatF(blocked)}
          sub={`${blockedOrders.length} commande${blockedOrders.length > 1 ? 's' : ''} en cours`}
          tone="orange"
        />
        <StatCard
          label="À verser aujourd’hui"
          value={formatF(toPay.reduce((s, o) => s + payoutOf(o), 0))}
          sub={`${toPay.length} livraison${toPay.length > 1 ? 's' : ''} confirmée${toPay.length > 1 ? 's' : ''}`}
        />
        <StatCard
          label="Versé ce mois"
          value={formatF(paidOut.reduce((s, o) => s + payoutOf(o), 0))}
          sub="aux menuisiers"
        />
        <StatCard label="Commissions" value={formatF(commissions)} sub="10 % des ventes" tone="green" />
      </div>

      <h2 className="mt-11 font-sans text-[22px] font-semibold text-[#4B2F13]">Versements aux menuisiers</h2>
      <div className="mt-5">
        <DataTable head={['Menuisier', 'Commande', 'Payé client', 'Commission', 'À verser', 'Statut']} minWidth={780}>
          {rows.map((o) => {
            const c = carpenters.find((x) => x.id === o.artisanId)
            const refunded = o.status === 'remboursee'
            return (
              <tr
                key={o.id}
                onClick={() => navigate(`/admin/commandes/${o.id}`)}
                className="cursor-pointer transition-colors hover:bg-[#FBF5EE]"
              >
                <td>
                  <p className="text-[15px] font-semibold text-[#2A1A0B]">{c?.name ?? o.artisanId}</p>
                  {c && (
                    <p className="text-[14px] text-[#7A6650]">
                      {c.payoutMethod} · {maskPhone(c.phone)}
                    </p>
                  )}
                </td>
                <td>
                  <p className="text-[15px] font-semibold text-[#2A1A0B]">{o.id}</p>
                  <p className="text-[14px] text-[#7A6650]">{o.furniture}</p>
                </td>
                <td className="whitespace-nowrap text-[15px] tabular-nums text-[#2A1A0B]">{formatF(o.paid)}</td>
                <td className="whitespace-nowrap text-[15px] font-semibold tabular-nums text-[#3F7D43]">
                  {refunded ? '—' : `− ${formatF(commissionOf(o))}`}
                </td>
                <td className="whitespace-nowrap text-[15px] font-semibold tabular-nums text-[#2A1A0B]">
                  {refunded ? '—' : formatF(payoutOf(o))}
                </td>
                <td>
                  <PayoutPill order={o} />
                </td>
              </tr>
            )
          })}
        </DataTable>
      </div>

      <InfoNote className="mt-6">
        Le versement part automatiquement sur Wave ou Orange Money dès que le menuisier saisit le code
        de livraison. Il est bloqué en cas de signalement.
      </InfoNote>
    </div>
  )
}
