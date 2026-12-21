import { useState } from 'react'
import { ArrowRight, Search } from 'lucide-react'
import { formatF, type AdminPub, type PubStatus } from '../../data/admin'
import { useAdminData } from '../../context/useAdminData'
import {
  btnOutline,
  btnPrimary,
  btnSmall,
  card,
  DataTable,
  FilterChip,
  PageHeader,
  Row,
  Thumb,
} from '../../components/admin/AdminUI'
import { PubPill, pubTypeLabel, relativeDay } from '../../components/admin/adminStatus'

type Filter = 'a-examiner' | 'signalee' | 'en-ligne' | 'masquee'

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'a-examiner', label: 'À examiner' },
  { id: 'signalee', label: 'Signalée' },
  { id: 'en-ligne', label: 'En ligne' },
  { id: 'masquee', label: 'Masquées' },
]

/** « À examiner » also lists reported publications: both need a decision. */
function inFilter(pub: AdminPub, filter: Filter): boolean {
  if (filter === 'a-examiner') return pub.status === 'a-examiner' || pub.status === 'signalee'
  return pub.status === filter
}

function subtitle(pub: AdminPub): string {
  switch (pub.status) {
    case 'a-examiner':
      return `Publié ${relativeDay(pub.submittedAt)}`
    case 'signalee':
      return 'Signalée par un client'
    case 'en-ligne':
      return `En ligne depuis ${relativeDay(pub.submittedAt)}`
    default:
      return 'Masquée aux clients'
  }
}

const price = (pub: AdminPub) => (pub.price === null ? 'Prix sur devis' : formatF(pub.price))

const FEEDBACK: Record<PubStatus, string> = {
  'en-ligne': 'Publication mise en ligne.',
  masquee: 'Publication masquée aux clients.',
  'a-examiner': '',
  signalee: '',
}

export function AdminPublicationsPage() {
  const { pubs, carpenters, setPubStatus } = useAdminData()
  const [filter, setFilter] = useState<Filter>('a-examiner')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState('')

  const q = query.trim().toLowerCase()
  const rows = pubs.filter(
    (p) =>
      inFilter(p, filter) &&
      (!q || [p.name, p.title, p.artisanName].some((s) => s.toLowerCase().includes(q))),
  )
  const selected = pubs.find((p) => p.id === selectedId) ?? rows[0]
  const area = (id: string) => carpenters.find((c) => c.id === id)?.area

  function act(pub: AdminPub, status: PubStatus) {
    setPubStatus(pub.id, status)
    setSelectedId(pub.id)
    setFeedback(FEEDBACK[status])
  }

  function choose(id: string) {
    setSelectedId(id)
    setFeedback('')
  }

  return (
    <div>
      <PageHeader
        eyebrow="Qualité du catalogue"
        title="Publications"
        subtitle="Vérifiez les nouvelles réalisations avant leur mise en ligne."
      />

      <div className="mt-8 flex flex-col gap-4 xl:flex-row xl:items-center">
        <div className="flex flex-wrap gap-2.5">
          {FILTERS.map((f) => (
            <FilterChip
              key={f.id}
              active={filter === f.id}
              onClick={() => {
                setFilter(f.id)
                setSelectedId(null)
                setFeedback('')
              }}
            >
              {f.label} · {pubs.filter((p) => p.status === f.id).length}
            </FilterChip>
          ))}
        </div>
        <label className="relative xl:ml-auto xl:w-[260px]">
          <span className="sr-only">Rechercher une réalisation</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A6650]" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher une réalisation"
            className="h-11 w-full rounded-[10px] border border-[#E6DCCB] bg-white pl-10 pr-4 text-[15px] text-[#2A1A0B] outline-none placeholder:text-[#7A6650] focus:border-[#A5601A]"
          />
        </label>
      </div>

      <div className="mt-7">
        <DataTable head={['Réalisation', 'Atelier', 'Type · Prix', 'Statut', '']} minWidth={820}>
          {rows.length === 0 && (
            <tr>
              <td colSpan={5} className="text-center text-[15px] text-[#7A6650]">
                Aucune publication ici.
              </td>
            </tr>
          )}
          {rows.map((p) => {
            const isSelected = p.id === selected?.id
            return (
              <tr key={p.id} className={isSelected ? 'bg-[#FBF5EE]' : undefined}>
                <td>
                  <div className="flex items-center gap-3">
                    <Thumb src={p.image} />
                    <div>
                      <p className="text-[15.5px] font-semibold text-[#2A1A0B]">{p.title}</p>
                      <p className="text-[14px] text-[#7A6650]">{subtitle(p)}</p>
                    </div>
                  </div>
                </td>
                <td className="text-[15px] text-[#2A1A0B]">{p.artisanName}</td>
                <td>
                  <p className="whitespace-nowrap text-[15px] font-semibold text-[#2A1A0B]">{pubTypeLabel(p)}</p>
                  <p className="text-[14px] text-[#7A6650]">{price(p)}</p>
                </td>
                <td>
                  <PubPill pub={p} />
                </td>
                <td>
                  {isSelected ? (
                    <button type="button" onClick={() => choose(p.id)} className={btnSmall} aria-current="true">
                      Examiner
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => choose(p.id)}
                      className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-[15px] font-semibold text-[#A5601A] hover:text-[#8E5013]"
                    >
                      Examiner
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </td>
              </tr>
            )
          })}
        </DataTable>
      </div>

      {selected && (
        <section className={`${card} mt-8 px-6 py-7 sm:px-7`} aria-live="polite">
          <h2 className="font-sans text-[22px] font-semibold text-[#4B2F13]">
            Publication sélectionnée · {selected.name}
          </h2>
          <div className="mt-6 grid gap-6 md:grid-cols-[260px_minmax(0,1fr)]">
            <img
              src={selected.image}
              alt={selected.name}
              className="aspect-[4/3] w-full rounded-[14px] object-cover md:h-full md:max-h-[220px]"
            />
            <div>
              <dl>
                <Row
                  label="Atelier"
                  value={`${selected.artisanName}${area(selected.artisanId) ? ` · ${area(selected.artisanId)}` : ''}`}
                />
                <Row label="Type" value={pubTypeLabel(selected)} />
                <Row label="Prix" value={price(selected)} />
                <Row label="Photos" value={`${selected.photos} photo${selected.photos > 1 ? 's' : ''}`} />
              </dl>
              <p
                className={`mt-4 rounded-[14px] px-5 py-4 text-[15px] leading-relaxed ${
                  selected.status === 'signalee' ? 'bg-[#FBEDEB] text-[#9B2C24]' : 'bg-[#F3E9DC] text-[#4B2F13]'
                }`}
              >
                {selected.status === 'a-examiner' &&
                  'Vérifiez que les photos montrent bien le meuble et que le prix est réaliste.'}
                {selected.status === 'signalee' && (selected.reportReason ?? 'Signalée par un client.')}
                {selected.status === 'en-ligne' && 'Cette réalisation est visible par les clients.'}
                {selected.status === 'masquee' && 'Cette réalisation n’est plus visible par les clients.'}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            {selected.status === 'a-examiner' && (
              <button type="button" onClick={() => act(selected, 'en-ligne')} className={`${btnPrimary} h-[52px] sm:w-[280px]`}>
                Approuver et mettre en ligne
              </button>
            )}
            {selected.status === 'signalee' && (
              <button type="button" onClick={() => act(selected, 'en-ligne')} className={`${btnPrimary} h-[52px] sm:w-[280px]`}>
                Garder en ligne
              </button>
            )}
            {selected.status === 'masquee' ? (
              <button type="button" onClick={() => act(selected, 'en-ligne')} className={`${btnPrimary} h-[52px] sm:w-[280px]`}>
                Remettre en ligne
              </button>
            ) : (
              <button type="button" onClick={() => act(selected, 'masquee')} className={`${btnOutline} h-[52px] sm:w-[240px]`}>
                Masquer la publication
              </button>
            )}
            {(selected.status === 'en-ligne' || selected.status === 'signalee') && (
              <a
                href={`/realisations/${selected.id}`}
                target="_blank"
                rel="noreferrer"
                className="text-[15px] font-semibold text-[#A5601A] hover:text-[#8E5013] sm:ml-2"
              >
                Voir sur le site ↗
              </a>
            )}
            {feedback && (
              <p role="status" className="text-[14.5px] font-medium text-[#3F7D43] sm:ml-2">
                ✓ {feedback}
              </p>
            )}
          </div>
        </section>
      )}
    </div>
  )
}
