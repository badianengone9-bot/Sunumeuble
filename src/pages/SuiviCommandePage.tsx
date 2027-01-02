import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Check, ChevronRight, PackageCheck, ShieldCheck } from 'lucide-react'
import { useOrders } from '../context/OrdersContext'
import { useArtisans } from '../context/PublicationsContext'
import { formatFcfa } from '../data/catalog'
import { Toast } from '../components/Toast'
import { NotFoundPage } from './NotFoundPage'
import type { OrderItem } from '../types'

/** Étapes du suivi (maquette V2 · C08 · Mes commandes · Suivi). */
const ETAPES = {
  disponible: ['Confirmée', 'En préparation', 'En livraison', 'Livrée'],
  'sur-commande': ['Confirmée', 'En fabrication', 'Prête', 'Livrée'],
} as const

/** Étape en cours (0 à 3) ; 4 = tout est fait. */
function etapeActive(o: OrderItem): number {
  if (o.status === 'livree') return 4
  if (o.type === 'sur-commande') {
    if (o.status === 'en-fabrication') return 1
    return 2 // prête, reste payé ou en livraison
  }
  return 2 // disponible : en livraison
}

function nomDuMeuble(o: OrderItem) {
  return o.title.replace(' · sur commande', '')
}

function Etapes({ o }: { o: OrderItem }) {
  const noms = ETAPES[o.type === 'sur-commande' ? 'sur-commande' : 'disponible']
  const active = etapeActive(o)
  return (
    <ol className="mt-5 flex items-start" aria-label="Étapes de la commande">
      {noms.map((nom, i) => {
        const fait = i < active
        const enCours = i === active
        return (
          <li key={nom} className="flex flex-1 items-start last:flex-none sm:flex-none">
            <div className="flex w-[72px] flex-col items-center gap-2 sm:w-[150px]">
              <span
                className={`flex h-[30px] w-[30px] items-center justify-center rounded-full ${
                  fait ? 'bg-[#3F7D43] text-white' : enCours ? 'border-2 border-ochre bg-white' : 'border-2 border-[#E3D8C8] bg-white'
                }`}
                aria-hidden
              >
                {fait ? <Check className="h-4 w-4" strokeWidth={3} /> : enCours ? <span className="h-2.5 w-2.5 rounded-full bg-ochre" /> : null}
              </span>
              <span
                className={`text-center text-[12px] leading-tight sm:text-[13px] ${
                  fait ? 'text-[#3F7D43]' : enCours ? 'font-semibold text-espresso' : 'text-muted'
                }`}
              >
                {nom}
                <span className="sr-only">{fait ? ' (fait)' : enCours ? ' (en cours)' : ''}</span>
              </span>
            </div>
            {i < noms.length - 1 && (
              <span className={`mt-[14px] h-0.5 flex-1 sm:w-9 sm:flex-none ${fait ? 'bg-[#3F7D43]' : 'bg-[#E3D8C8]'}`} aria-hidden />
            )}
          </li>
        )
      })}
    </ol>
  )
}

export function SuiviCommandePage() {
  const { commandeId } = useParams()
  const { orders, updateOrderStatus } = useOrders()
  const [aConfirmer, setAConfirmer] = useState<OrderItem | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  // Fenêtre « Contacter <menuisier> » : appel ou WhatsApp.
  const [contact, setContact] = useState<OrderItem | null>(null)
  const artisans = useArtisans()

  const meubles = orders.filter((o) => o.commandeId === commandeId)

  useEffect(() => {
    if (!aConfirmer && !contact) return
    const touche = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setAConfirmer(null)
      setContact(null)
    }
    document.addEventListener('keydown', touche)
    return () => document.removeEventListener('keydown', touche)
  }, [aConfirmer, contact])

  if (!meubles.length) return <NotFoundPage />

  const dejaPaye = meubles.reduce((s, o) => s + o.paidAmountFcfa, 0)
  const reste = meubles.reduce((s, o) => s + Math.max(0, (o.totalPriceFcfa ?? 0) - o.paidAmountFcfa), 0)
  const premier = meubles[meubles.length - 1]
  const aujourdhui = premier.paidAt && new Date(premier.paidAt).toDateString() === new Date().toDateString()
  const nombre = meubles.length

  return (
    <div className="bg-[#FAF6F0]">
      <div className="mx-auto max-w-[1280px] px-5 pb-20 pt-8 sm:px-8 lg:px-20 lg:pt-10">
        <nav aria-label="Fil d’Ariane" className="flex items-center gap-1.5 text-[13px] text-muted">
          <Link to="/" className="hover:text-ochre">Accueil</Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden />
          <Link to="/mes-commandes" className="hover:text-ochre">Mes commandes</Link>
        </nav>
        <h1 className="mt-3 font-display text-[38px] font-bold text-espresso sm:text-[44px]">Mes commandes</h1>

        <section className="mt-7 flex flex-wrap items-center justify-between gap-4 rounded-[16px] border border-[#EADFCF] bg-white px-6 py-4">
          <div>
            <h2 className="font-sans text-[18px] font-semibold text-espresso">Commande n° {commandeId}</h2>
            <p className="text-[13px] text-muted">
              Passée {aujourdhui ? 'aujourd’hui' : `le ${premier.date}`} · {nombre} meuble{nombre > 1 ? 's' : ''}
            </p>
          </div>
          <div className="flex gap-8 text-right">
            <div>
              <p className="text-[12px] text-muted">Déjà payé</p>
              <p className="text-[16px] font-bold text-espresso tabular-nums">{formatFcfa(dejaPaye)}</p>
            </div>
            {reste > 0 && (
              <div>
                <p className="text-[12px] text-muted">Reste à payer</p>
                <p className="text-[16px] font-bold text-espresso tabular-nums">{formatFcfa(reste)}</p>
              </div>
            )}
          </div>
        </section>

        <ul className="mt-5 space-y-5">
          {meubles.map((o) => {
            const dispo = o.type !== 'sur-commande'
            const resteMeuble = Math.max(0, (o.totalPriceFcfa ?? 0) - o.paidAmountFcfa)
            const codeVisible = dispo || resteMeuble === 0
            return (
              <li key={o.id} className="rounded-[16px] border border-[#EADFCF] bg-white px-5 py-5 sm:px-6">
                <div className="flex flex-wrap items-start gap-4 sm:flex-nowrap">
                  {o.image && <img src={o.image} alt="" className="h-16 w-20 shrink-0 rounded-[10px] object-cover" />}
                  <div className="min-w-0 flex-1">
                    <h3 className="font-sans text-[17px] font-semibold text-espresso">{nomDuMeuble(o)}</h3>
                    <p className="text-[13px] text-muted">
                      {o.artisanName}
                      {o.artisanLocation ? ` · ${o.artisanLocation}` : ''}
                    </p>
                    <p className="mt-0.5 text-[13px] text-espresso">
                      {o.status === 'livree'
                        ? 'Meuble livré. Merci pour votre confiance !'
                        : o.status === 'probleme-signale'
                          ? 'Problème signalé : l’équipe SUNU MEUBLE vous contacte.'
                          : dispo
                            ? 'Le menuisier arrive bientôt. Préparez votre code de livraison.'
                            : o.status === 'en-fabrication'
                              ? `Fabrication en cours, environ ${o.leadTimeDays ?? 15} jours.`
                              : o.status === 'prete-payer-reste'
                                ? 'Votre meuble est prêt ! Payez le reste pour être livré.'
                                : 'Le menuisier arrive bientôt. Préparez votre code de livraison.'}
                    </p>
                    {!dispo && resteMeuble > 0 && o.status === 'en-fabrication' && (
                      <p className="text-[13px] text-order-text">
                        Reste {formatFcfa(resteMeuble)} à payer quand le meuble sera prêt.
                      </p>
                    )}
                  </div>
                  {o.status !== 'livree' && (
                    <div className="w-full rounded-[10px] bg-[#F5EDE2] px-4 py-2 text-center sm:w-auto sm:shrink-0">
                      <p className="text-[11px] text-muted">Code de livraison</p>
                      {codeVisible && o.deliveryCode ? (
                        <p className="text-[20px] font-bold tracking-[0.3em] text-espresso tabular-nums">{o.deliveryCode}</p>
                      ) : (
                        <p className="text-[11px] font-semibold text-order-text">Envoyé au paiement du reste</p>
                      )}
                    </div>
                  )}
                </div>

                <Etapes o={o} />

                <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
                  {o.status === 'prete-payer-reste' && (
                    <Link
                      to={`/commande/${o.id}/payer-reste`}
                      className="inline-flex h-10 items-center rounded-[10px] bg-ochre px-5 text-[14px] font-semibold text-white hover:bg-ochre-hover"
                    >
                      Payer le reste
                    </Link>
                  )}
                  {o.status === 'en-livraison' && (
                    <button
                      type="button"
                      onClick={() => setAConfirmer(o)}
                      className="inline-flex h-10 items-center rounded-[10px] bg-[#3F7D43] px-5 text-[14px] font-semibold text-white hover:bg-[#346A38]"
                    >
                      J’ai reçu mon meuble
                    </button>
                  )}
                  {o.status === 'livree' && !o.review && (
                    <Link
                      to={`/mes-commandes/${o.id}/avis`}
                      className="inline-flex h-10 items-center rounded-[10px] border-[1.5px] border-espresso px-5 text-[14px] font-semibold text-espresso hover:bg-sand"
                    >
                      Laisser un avis
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => setContact(o)}
                    className="text-[14px] font-semibold text-espresso underline-offset-2 hover:text-ochre hover:underline"
                  >
                    Contacter le menuisier
                  </button>
                  {o.status !== 'livree' && o.status !== 'probleme-signale' && o.status !== 'remboursee' && (
                    <Link to={`/mes-commandes/${o.id}/signaler`} className="text-[14px] font-semibold text-ochre hover:text-ochre-hover">
                      Signaler un problème
                    </Link>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      </div>

      {aConfirmer && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#2C1A09]/50 p-4" onClick={() => setAConfirmer(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reception-titre"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[520px] rounded-[20px] bg-white px-6 pb-6 pt-8 text-center shadow-[0_24px_60px_rgba(46,28,11,0.25)] sm:px-9"
          >
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#EAF1E7] text-[#3F7D43]">
              <PackageCheck className="h-6 w-6" />
            </span>
            <h2 id="reception-titre" className="mt-4 font-display text-[26px] font-bold text-espresso">
              Vous avez reçu votre meuble ?
            </h2>
            <p className="mt-3 text-[15px] text-espresso">
              Confirmez-vous avoir reçu votre {nomDuMeuble(aConfirmer)} de {aConfirmer.artisanName} en bon état ?
            </p>
            <p className="mt-4 flex gap-2.5 rounded-[10px] bg-[#F5E9DB] px-4 py-3 text-left text-[13px] text-muted">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ochre" />
              Après votre confirmation, SUNU MEUBLE verse le paiement au menuisier. Vérifiez bien le meuble avant de confirmer.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                autoFocus
                onClick={() => setAConfirmer(null)}
                className="h-12 rounded-[12px] border-[1.5px] border-espresso bg-white text-[15px] font-semibold text-espresso hover:bg-sand"
              >
                Pas encore
              </button>
              <button
                type="button"
                onClick={() => {
                  updateOrderStatus(aConfirmer.id, 'livree')
                  setAConfirmer(null)
                  setMessage('Livraison confirmée. Merci ! Le menuisier reçoit son paiement.')
                }}
                className="h-12 rounded-[12px] bg-[#3F7D43] text-[15px] font-semibold text-white hover:bg-[#346A38]"
              >
                Oui, je l’ai reçu
              </button>
            </div>
            <Link
              to={`/mes-commandes/${aConfirmer.id}/signaler`}
              className="mt-5 inline-block text-[14px] text-ochre underline underline-offset-2 hover:text-ochre-hover"
            >
              Le meuble a un problème ? Signaler un problème
            </Link>
          </div>
        </div>
      )}
      {contact && (() => {
        const tel = (artisans.find((a) => a.id === contact.artisanId)?.phone ?? '').replace(/\D/g, '')
        const numero = tel.startsWith('221') ? tel : `221${tel}`
        return (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#2C1A09]/50 p-4" onClick={() => setContact(null)}>
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="contact-titre"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[400px] rounded-[20px] bg-white p-7 shadow-[0_24px_60px_rgba(46,28,11,0.25)]"
            >
              <h2 id="contact-titre" className="font-display text-[22px] font-bold text-espresso">
                Contacter {contact.artisanName}
              </h2>
              <p className="mt-2 text-[14px] text-muted">Le menuisier vous répond directement. Choisissez comment le joindre.</p>
              <div className="mt-4 flex flex-col gap-3">
                <a href={`tel:+${numero}`} className="flex h-11 items-center justify-center rounded-[10px] bg-ochre text-[14px] font-semibold text-white hover:bg-ochre-hover">
                  Appeler le menuisier
                </a>
                <a
                  href={`https://wa.me/${numero}?text=${encodeURIComponent(`Bonjour, je vous écris au sujet de ma commande ${contact.commandeId ?? contact.id} (${nomDuMeuble(contact)}) sur SUNU MEUBLE.`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex h-11 items-center justify-center rounded-[10px] bg-[#3F7D43] text-[14px] font-semibold text-white hover:bg-[#346A38]"
                >
                  Écrire sur WhatsApp
                </a>
                <button
                  type="button"
                  autoFocus
                  onClick={() => setContact(null)}
                  className="h-11 rounded-[10px] border-[1.5px] border-espresso bg-white text-[14px] font-semibold text-espresso hover:bg-sand"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        )
      })()}
      {message && <Toast message={message} duration={3500} onDone={() => setMessage(null)} />}
    </div>
  )
}
