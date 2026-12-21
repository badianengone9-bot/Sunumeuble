import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import { formatF, type AdminOrderStatus } from '../../data/admin'
import { useAdminData } from '../../context/useAdminData'
import { DataTable, FilterChip, PageHeader, Thumb, ViewLink } from '../../components/admin/AdminUI'
import { OrderPill, paymentSummary } from '../../components/admin/adminStatus'

type Filter = 'toutes' | AdminOrderStatus

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'toutes', label: 'Toutes' },
  { id: 'payee', label: 'Payées' },
  { id: 'en-fabrication', label: 'En fabrication' },
  { id: 'en-livraison', label: 'En livraison' },
  { id: 'livree', label: 'Livrées' },
  { id: 'probleme', label: 'Problème' },
]

const PAGE = 6

export function AdminOrdersPage() {
  const { orders, carpenters } = useAdminData()
  const navigate = useNavigate()
  const [filter, setFilter] = useState<Filter>('toutes')
  const [query, setQuery] = useState('')
  const [shown, setShown] = useState(PAGE)
  const artisan = (id: string) => carpenters.find((c) => c.id === id)?.name ?? id

  const sorted = useMemo(
    () => [...orders].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [orders],
  )
  const count = (f: Filter) => (f === 'toutes' ? orders.length : orders.filter((o) => o.status === f).length)

  const q = query.trim().toLowerCase()
  const filtered = sorted.filter(
    (o) =>
      (filter === 'toutes' || o.status === filter) &&
      (!q || o.id.toLowerCase().includes(q) || o.client.toLowerCase().includes(q)),
  )
  const visible = filtered.slice(0, shown)

  return (
    <div>
      <PageHeader
        eyebrow="Suivi des achats"
        title="Commandes"
        subtitle="Toutes les commandes payées sur la plateforme."
      />

      <div className="mt-8 flex flex-col gap-4 xl:flex-row xl:items-center">
        <div className="flex flex-wrap gap-2.5">
          {FILTERS.map((f) => (
            <FilterChip
              key={f.id}
              active={filter === f.id}
              onClick={() => {
                setFilter(f.id)
                setShown(PAGE)
              }}
            >
              {f.label} · {count(f.id)}
            </FilterChip>
          ))}
        </div>
        <label className="relative xl:ml-auto xl:w-[240px]">
          <span className="sr-only">Rechercher par numéro ou nom du client</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A6650]" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setShown(PAGE)
            }}
            placeholder="N° ou nom du client"
            className="h-11 w-full rounded-[10px] border border-[#E6DCCB] bg-white pl-10 pr-4 text-[15px] text-[#2A1A0B] outline-none placeholder:text-[#7A6650] focus:border-[#A5601A]"
          />
        </label>
      </div>

      <div className="mt-7">
        <DataTable head={['N°', 'Meuble · Menuisier', 'Client', 'Paiement', 'Statut', '']}>
          {visible.length === 0 && (
            <tr>
              <td colSpan={6} className="text-center text-[15px] text-[#7A6650]">
                Aucune commande ne correspond.
              </td>
            </tr>
          )}
          {visible.map((o) => (
            <tr
              key={o.id}
              onClick={() => navigate(`/admin/commandes/${o.id}`)}
              className="cursor-pointer transition-colors hover:bg-[#FBF5EE]"
            >
              <td className="whitespace-nowrap text-[15px] text-[#2A1A0B]">{o.id}</td>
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
              <td>
                <p className="whitespace-nowrap text-[15px] font-semibold tabular-nums text-[#2A1A0B]">
                  {formatF(o.paid)}
                </p>
                <p className="max-w-[190px] text-[14px] text-[#7A6650]">{paymentSummary(o)}</p>
              </td>
              <td>
                <OrderPill order={o} />
              </td>
              <td onClick={(e) => e.stopPropagation()}>
                <ViewLink to={`/admin/commandes/${o.id}`} />
              </td>
            </tr>
          ))}
        </DataTable>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <p className="text-[15px] text-[#7A6650]">
          {visible.length} commande{visible.length > 1 ? 's' : ''} affichée{visible.length > 1 ? 's' : ''} sur{' '}
          {filtered.length}
        </p>
        {visible.length < filtered.length && (
          <button
            type="button"
            onClick={() => setShown((n) => n + PAGE)}
            className="cursor-pointer text-[15px] font-semibold text-[#A5601A] hover:text-[#8E5013]"
          >
            Afficher plus
          </button>
        )}
      </div>
    </div>
  )
}
