import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { maskPhone } from '../../data/admin'
import { useAdminData } from '../../context/useAdminData'
import { btnOutline, btnPrimary, btnSmall, card, DataTable, PageHeader, Row, StatCard } from '../../components/admin/AdminUI'
import { CarpenterPill } from '../../components/admin/adminStatus'

export function AdminCarpentersPage() {
  const { carpenters, pubs, validateCarpenter, requestCarpenterInfo } = useAdminData()
  const [params, setParams] = useSearchParams()
  const [asking, setAsking] = useState(false)
  const [request, setRequest] = useState('')
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')

  const pending = carpenters.filter((c) => c.status !== 'verifie')
  const verified = carpenters.length - pending.length
  const selectedId = params.get('atelier') ?? pending[0]?.id
  const selected = carpenters.find((c) => c.id === selectedId)
  const waiting = selected
    ? pubs.filter((p) => p.artisanId === selected.id && p.status === 'a-examiner')
    : []

  function select(id: string) {
    setParams({ atelier: id }, { replace: true })
    setAsking(false)
    setError('')
    setFeedback('')
  }

  function handleRequest(e: FormEvent) {
    e.preventDefault()
    if (!selected) return
    if (!request.trim()) {
      setError('Précisez ce qui manque.')
      return
    }
    requestCarpenterInfo(selected.id, request.trim())
    setAsking(false)
    setRequest('')
    setFeedback('Demande envoyée par SMS au menuisier.')
  }

  return (
    <div>
      <PageHeader
        eyebrow="Réseau des artisans"
        title="Menuisiers"
        subtitle="Vérifiez les comptes avant qu’ils puissent vendre."
      />

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <StatCard label="Menuisiers" value={carpenters.length} sub="inscrits" />
        <StatCard label="Vérifiés" value={verified} sub="peuvent vendre" tone="green" />
        <StatCard
          label="À vérifier"
          value={pending.length}
          sub={pending.length > 1 ? 'nouveaux comptes' : 'nouveau compte'}
          tone="orange"
        />
      </div>

      <div className="mt-8">
        <DataTable head={['Atelier', 'Quartier', 'Publications', 'Ventes', 'Statut', '']} minWidth={820}>
          {carpenters.map((c) => {
            const isSelected = c.id === selected?.id
            return (
              <tr key={c.id} className={isSelected ? 'bg-[#FBF5EE]' : undefined}>
                <td>
                  <p className="text-[15.5px] font-semibold text-[#2A1A0B]">{c.name}</p>
                  <p className="whitespace-nowrap text-[14px] text-[#7A6650]">
                    {maskPhone(c.phone)} · {c.payoutMethod}
                  </p>
                </td>
                <td className="text-[15px] text-[#2A1A0B]">{c.area}</td>
                <td className="text-[15px] tabular-nums text-[#2A1A0B]">{c.publications}</td>
                <td className="text-[15px] tabular-nums text-[#2A1A0B]">{c.sales}</td>
                <td>
                  <CarpenterPill carpenter={c} />
                </td>
                <td>
                  {c.status === 'verifie' ? (
                    <button
                      type="button"
                      onClick={() => select(c.id)}
                      className="inline-flex cursor-pointer items-center gap-1 text-[15px] font-semibold text-[#A5601A] hover:text-[#8E5013]"
                    >
                      Voir
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  ) : (
                    <button type="button" onClick={() => select(c.id)} className={btnSmall}>
                      Examiner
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
            {selected.status === 'verifie' ? `Atelier ${selected.name}` : `Compte à vérifier · Atelier ${selected.name}`}
          </h2>
          <div className="mt-5 grid gap-8 md:grid-cols-[minmax(0,1fr)_280px]">
            <dl>
              <Row
                label="Numéro de téléphone"
                value={
                  selected.phoneVerified ? (
                    <span className="text-[#3F7D43]">Vérifié par code SMS</span>
                  ) : (
                    <span className="text-[#B23A2B]">Non vérifié</span>
                  )
                }
              />
              <Row label="Quartier de l’atelier" value={selected.area} />
              <Row label="Compte pour les versements" value={`${selected.payoutMethod} · ${maskPhone(selected.phone)}`} />
              {selected.status === 'verifie' ? (
                <>
                  <Row label="Publications" value={selected.publications} />
                  <Row label="Ventes" value={selected.sales} />
                </>
              ) : (
                <Row
                  label="Réalisations en attente"
                  value={
                    waiting.length ? `${waiting.length} (${waiting.map((p) => p.name).join(', ')})` : 'Aucune'
                  }
                />
              )}
            </dl>

            <div className="flex flex-col gap-3">
              {selected.status === 'verifie' ? (
                <>
                  <p className="rounded-[12px] bg-[#EEF4EC] px-4 py-3 text-[14.5px] font-medium text-[#2F5A28]">
                    ✓ Compte vérifié : l’atelier peut vendre.
                  </p>
                  {(
                    <Link to={`/menuisiers/${selected.id}`} target="_blank" className={`${btnOutline} h-[52px]`}>
                      Voir le profil public
                    </Link>
                  )}
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      validateCarpenter(selected.id)
                      // Keep this workshop open once it leaves the « à vérifier » list.
                      setParams({ atelier: selected.id }, { replace: true })
                      setFeedback('')
                    }}
                    className={`${btnPrimary} h-[52px] text-[16px]`}
                  >
                    Valider le compte
                  </button>
                  {asking ? (
                    <form onSubmit={handleRequest} className="rounded-[14px] border border-[#E6DCCB] p-4">
                      <label htmlFor="request" className="text-[14px] font-semibold text-[#4B2F13]">
                        Ce qui manque
                      </label>
                      <textarea
                        id="request"
                        rows={3}
                        maxLength={300}
                        value={request}
                        onChange={(e) => setRequest(e.target.value)}
                        placeholder="Ajoutez une photo de l’atelier et de votre pièce d’identité."
                        className="mt-2 w-full resize-none rounded-[10px] border border-[#E6DCCB] px-3 py-2 text-[14.5px] text-[#2A1A0B] outline-none focus:border-[#A5601A]"
                        autoFocus
                      />
                      {error && <p className="mt-1 text-[13.5px] text-[#B23A2B]">{error}</p>}
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setAsking(false)
                            setError('')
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
                    <button type="button" onClick={() => setAsking(true)} className={`${btnOutline} h-[52px] text-[16px]`}>
                      Demander un complément
                    </button>
                  )}
                  {selected.status === 'complement' && selected.request && (
                    <p className="text-[14px] text-[#7A6650]">
                      Complément demandé : « {selected.request} »
                    </p>
                  )}
                </>
              )}
              {feedback && (
                <p role="status" className="text-[14px] font-medium text-[#3F7D43]">
                  ✓ {feedback}
                </p>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
