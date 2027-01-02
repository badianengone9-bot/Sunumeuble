import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Lock } from 'lucide-react'
import { formatFcfa } from '../data/catalog'
import { useOrders } from '../context/OrdersContext'
import { useMyOrders } from '../context/useMyOrders'
import { Header } from '../components/Header'
import { PaymentMethodSelector } from '../components/PaymentMethodSelector'
import { FenetreValidation } from '../components/FenetreValidationPaiement'
import { OrderStateNotice } from '../components/OrderStateNotice'
import type { OrderItem } from '../types'

const champ =
  'h-12 w-full rounded-[10px] border border-[#E0D2BE] bg-white px-4 text-[15px] text-espresso placeholder:text-[#A8977F] focus:border-ochre focus:outline-none focus:ring-2 focus:ring-ochre/20'
const carte = 'rounded-[20px] border border-[#EADFCF] bg-white p-6 sm:p-8'

/** Devis accepté : livraison, acompte de 50 %, confirmation (maquette V2 · C04c, C05c, C06c). */
export function CheckoutPage() {
  const { quoteOrderId } = useParams()
  const navigate = useNavigate()
  const { acceptQuote } = useOrders()
  const order = useMyOrders().find((o) => o.id === quoteOrderId)

  const [etape, setEtape] = useState<1 | 2 | 3>(1)
  const [nom, setNom] = useState('')
  const [tel, setTel] = useState('')
  const [quartier, setQuartier] = useState('')
  const [repere, setRepere] = useState('')
  const [methode, setMethode] = useState<'Wave' | 'Orange Money'>('Wave')
  const [numero, setNumero] = useState('')
  const [validation, setValidation] = useState(false)
  const [confirmee, setConfirmee] = useState<OrderItem | null>(null)

  if (!order && !confirmee) {
    return (
      <>
        <Header />
        <section className="mx-auto max-w-[600px] px-5 py-24 text-center">
          <h1 className="font-display text-[30px] font-bold text-espresso">Devis introuvable</h1>
          <Link to="/mes-commandes" className="mt-6 inline-flex h-11 items-center rounded-[10px] bg-ochre px-6 text-[14px] font-semibold text-white">
            Mes commandes
          </Link>
        </section>
      </>
    )
  }
  if (order && !confirmee && order.status !== 'devis-recu') {
    return (
      <>
        <Header />
        <OrderStateNotice
          orderId={order.id}
          showTracking
          title="Devis déjà accepté"
          message="Vous avez déjà payé l’acompte de ce devis. Suivez la fabrication dans « Mes commandes »."
        />
      </>
    )
  }

  const o = (confirmee ?? order)!
  const meuble = o.title.replace(' · sur commande', '')
  const total = o.totalPriceFcfa ?? 0
  const acompte = Math.round(total / 2)
  const delai = o.leadTimeDays ?? 21
  const haut = () => window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })

  if (etape === 3 && confirmee) {
    return (
      <>
        <Header />
        <div className="bg-[#FAF6F0]">
          <section className="mx-auto max-w-[720px] px-5 pb-24 pt-10 sm:px-0">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#EAF1E7] text-[#3F7D43]">
              <Check className="h-7 w-7" strokeWidth={2.5} />
            </span>
            <p className="mt-6 text-[13px] font-semibold uppercase tracking-[0.04em] text-ochre">Acompte reçu</p>
            <h1 className="mt-2 font-display text-[38px] font-bold leading-tight text-espresso sm:text-[44px]">Commande confirmée !</h1>
            <p className="mt-3 text-[16px] leading-relaxed text-muted">
              {o.artisanName} commence la fabrication de votre {meuble.toLowerCase().replace(' sur mesure', '')}. Vous recevrez un SMS quand il sera
              prêt.
            </p>
            <div className="mt-6 rounded-[16px] border border-[#EBCFA8] bg-[#FBF1E4] px-6 py-7 text-center">
              <Lock className="mx-auto h-6 w-6 text-ochre" />
              <p className="mt-3 text-[17px] font-semibold text-espresso">Votre code de livraison arrivera plus tard</p>
              <p className="mt-2 text-[15px] text-espresso">Quand le meuble sera prêt, vous recevrez un SMS pour payer le reste.</p>
            </div>
            <div className="mt-5 rounded-[16px] border border-[#EADFCF] bg-white p-6">
              <div className="flex items-center gap-4 border-b border-[#EFE6D8] pb-5">
                {o.image && <img src={o.image} alt="" className="h-14 w-[66px] shrink-0 rounded-[8px] object-cover" />}
                <div>
                  <p className="text-[16px] font-semibold text-espresso">
                    {meuble} · {formatFcfa(o.paidAmountFcfa)} d’acompte payés
                  </p>
                  <p className="text-[13px] text-muted">
                    Commande n° {o.id} · {o.artisanName}
                  </p>
                </div>
              </div>
              <dl className="mt-4 space-y-3 text-[15px]">
                <div className="flex justify-between">
                  <dt className="text-muted">Livraison</dt>
                  <dd className="text-espresso">{o.deliveryAddress.neighborhood}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">Prête dans</dt>
                  <dd className="text-espresso">{delai} jours environ</dd>
                </div>
              </dl>
            </div>
            <div className="mt-6 flex flex-col-reverse justify-between gap-3 sm:flex-row">
              <Link
                to="/realisations"
                className="inline-flex h-[52px] items-center justify-center rounded-[12px] border-[1.5px] border-espresso bg-white px-8 text-[15px] font-semibold text-espresso hover:bg-sand"
              >
                Continuer mes achats
              </Link>
              <Link
                to="/mes-commandes"
                className="inline-flex h-[52px] items-center justify-center rounded-[12px] bg-ochre px-8 text-[15px] font-semibold text-white hover:bg-ochre-hover"
              >
                Suivre ma commande
              </Link>
            </div>
          </section>
        </div>
      </>
    )
  }

  function payer() {
    setValidation(false)
    const r = acceptQuote(o.id, methode, { fullName: nom.trim(), phone: tel.trim(), neighborhood: quartier.trim(), landmark: repere.trim() })
    if (r) {
      setConfirmee(r)
      setEtape(3)
      haut()
    }
  }

  const lignes: [string, string, boolean?][] = [
    ['Prix', formatFcfa(total)],
    ['Délai de réalisation', `${delai} jours`],
    ...(etape === 1
      ? ([
          ['Livraison', 'Incluse dans le prix'],
          ['Acompte aujourd’hui (50 %)', formatFcfa(acompte), true],
        ] as [string, string, boolean?][])
      : ([
          ['Acompte aujourd’hui (50 %)', formatFcfa(acompte), true],
          ['Reste à payer (meuble prêt)', formatFcfa(total - acompte)],
        ] as [string, string, boolean?][])),
  ]

  return (
    <>
      <Header />
      <div className="bg-[#FAF6F0]">
        <section className="mx-auto max-w-[1280px] px-5 pb-20 pt-9 sm:px-8 lg:px-20">
          {etape === 1 ? (
            <Link to={`/mes-commandes/${o.id}/devis`} className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-ochre hover:text-ochre-hover">
              <ArrowLeft className="h-4 w-4" /> Retour au devis
            </Link>
          ) : (
            <button type="button" onClick={() => setEtape(1)} className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-ochre hover:text-ochre-hover">
              <ArrowLeft className="h-4 w-4" /> Retour à la livraison
            </button>
          )}
          <p className="mt-6 text-[13px] font-semibold uppercase tracking-[0.04em] text-ochre">Commande · étape {etape} sur 2</p>
          <h1 className="mt-2 font-display text-[38px] font-bold leading-tight text-espresso sm:text-[44px]">
            {etape === 1 ? 'Où livrer votre meuble ?' : 'Paiement sécurisé'}
          </h1>
          <p className="mt-3 text-[17px] text-muted">
            {etape === 1
              ? 'Le menuisier vous livre à l’adresse indiquée. Vos coordonnées restent privées.'
              : 'Payez avec Wave ou Orange Money. SUNU MEUBLE garde votre argent jusqu’à la livraison.'}
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (etape === 1) {
                setEtape(2)
                haut()
              } else setValidation(true)
            }}
          >
            <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
              <div className={carte}>
                {etape === 1 ? (
                  <div className="space-y-6">
                    <h2 className="font-sans text-[20px] font-semibold text-espresso">Vos coordonnées de livraison</h2>
                    {(
                      [
                        ['dv-nom', 'Nom complet', nom, setNom, 'text', 'Ex. : Aïssatou Diallo', 'name'],
                        ['dv-tel', 'Numéro de téléphone (+221)', tel, setTel, 'tel', 'Ex. : 77 000 00 00', 'tel-national'],
                        ['dv-quartier', 'Quartier', quartier, setQuartier, 'text', 'Ex. : Mermoz, Dakar', 'address-level2'],
                        ['dv-repere', 'Adresse ou point de repère', repere, setRepere, 'text', 'Ex. : près de la pharmacie', 'street-address'],
                      ] as const
                    ).map(([id, label, val, set, type, ex, auto]) => (
                      <div key={id}>
                        <label htmlFor={id} className="mb-2 block text-[13.5px] font-semibold text-espresso">
                          {label}
                        </label>
                        <input id={id} type={type} required autoComplete={auto} placeholder={ex} value={val} onChange={(e) => set(e.target.value)} className={champ} />
                      </div>
                    ))}
                    <p className="rounded-[10px] bg-[#F5E9DB] px-4 py-3 text-[14px] text-espresso">Le menuisier vous appelle avant de venir.</p>
                  </div>
                ) : (
                  <div className="space-y-5">
                    <h2 className="font-sans text-[20px] font-semibold text-espresso">Choisissez Wave ou Orange Money</h2>
                    <PaymentMethodSelector value={methode} onChange={setMethode} />
                    <div>
                      <label htmlFor="dv-paiement" className="mb-2 block text-[13.5px] font-semibold text-espresso">
                        Numéro {methode}
                      </label>
                      <input
                        id="dv-paiement"
                        type="tel"
                        required
                        autoComplete="tel-national"
                        placeholder="Ex. : 77 000 00 00"
                        value={numero}
                        onChange={(e) => setNumero(e.target.value)}
                        className={champ}
                      />
                    </div>
                    <p className="rounded-[10px] bg-[#F5E9DB] px-4 py-3 text-[14px] text-espresso">
                      Vous payez la moitié aujourd’hui, et le reste quand le meuble est prêt.
                    </p>
                    <p className="rounded-[10px] bg-[#EAF1E7] px-4 py-3 text-[14px] text-[#2F6133]">
                      Le menuisier est payé seulement quand vous recevez votre meuble. En cas de problème, vous êtes remboursé.
                    </p>
                  </div>
                )}
              </div>

              <aside className={carte}>
                <h2 className="font-sans text-[18px] font-semibold text-espresso">Votre commande</h2>
                <div className="mt-4 flex items-center gap-4 border-b border-[#EFE6D8] pb-4">
                  {o.image && <img src={o.image} alt="" className="h-[72px] w-[84px] shrink-0 rounded-[10px] object-cover" />}
                  <div>
                    <p className="text-[16px] font-semibold text-espresso">{meuble}</p>
                    <p className="text-[13px] text-muted">
                      {o.artisanName} · {o.artisanLocation ?? o.city}
                    </p>
                  </div>
                </div>
                <dl className="mt-4 space-y-3 text-[15px]">
                  {lignes.map(([k, v, fort]) => (
                    <div key={k} className="flex justify-between gap-3">
                      <dt className="text-muted">{k}</dt>
                      <dd className={`whitespace-nowrap tabular-nums ${fort ? 'font-semibold text-ochre' : 'text-espresso'}`}>{v}</dd>
                    </div>
                  ))}
                </dl>
              </aside>
            </div>

            <div className="mt-8 flex flex-col-reverse justify-between gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => (etape === 1 ? navigate(`/mes-commandes/${o.id}/devis`) : setEtape(1))}
                className="inline-flex h-[52px] min-w-[180px] items-center justify-center rounded-[12px] border-[1.5px] border-espresso bg-white px-10 text-[15px] font-semibold text-espresso hover:bg-sand"
              >
                Retour
              </button>
              <button
                type="submit"
                className="inline-flex h-[52px] items-center justify-center rounded-[12px] bg-ochre px-8 text-[15px] font-semibold text-white hover:bg-ochre-hover sm:min-w-[260px]"
              >
                {etape === 1 ? 'Continuer vers le paiement' : `Payer l’acompte · ${formatFcfa(acompte)}`}
              </button>
            </div>
          </form>
        </section>
      </div>
      {validation && <FenetreValidation methode={methode} montant={acompte} annuler={() => setValidation(false)} valider={payer} />}
    </>
  )
}
