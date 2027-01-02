import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check } from 'lucide-react'
import { formatFcfa } from '../data/catalog'
import { useOrders } from '../context/OrdersContext'
import { useMyOrders } from '../context/useMyOrders'
import { FenetreValidation } from '../components/FenetreValidationPaiement'
import { PaymentMethodSelector } from '../components/PaymentMethodSelector'
import { Header } from '../components/Header'
import { OrderStateNotice } from '../components/OrderStateNotice'

export function PayBalancePage() {
  const { orderId } = useParams()
  const navigate = useNavigate()
  const { payOrderBalance, updateOrderAddress } = useOrders()
  const orders = useMyOrders()
  const order = orders.find((o) => o.id === orderId)

  const [view, setView] = useState<'pay' | 'edit-address' | 'done'>('pay')
  const [paymentMethod, setPaymentMethod] = useState<'Wave' | 'Orange Money'>('Wave')
  const [paymentPhone, setPaymentPhone] = useState('')
  const [validation, setValidation] = useState(false)

  const [fullName, setFullName] = useState(order?.deliveryAddress.fullName ?? '')
  const [phone, setPhone] = useState(order?.deliveryAddress.phone ?? '')
  const [neighborhood, setNeighborhood] = useState(
    order?.deliveryAddress.neighborhood ?? '',
  )
  const [landmark, setLandmark] = useState(order?.deliveryAddress.landmark ?? '')

  if (!order) {
    return (
      <>
        <Header />
        <div className="mx-auto max-w-[600px] px-5 py-24 text-center">
          <h1 className="font-display text-[30px] font-bold text-[#4B2F13]">
            Commande introuvable
          </h1>
          <Link
            to="/mes-commandes"
            className="mt-6 inline-flex h-11 items-center justify-center rounded-[10px] bg-[#A5601A] px-6 text-[14px] font-semibold text-white"
          >
            Mes commandes
          </Link>
        </div>
      </>
    )
  }

  if (order.status !== 'prete-payer-reste' && view !== 'done') {
    return (
      <>
        <Header />
        <OrderStateNotice
          orderId={order.id}
          title="Rien à payer pour le moment"
          message={
            order.status === 'en-livraison' || order.status === 'livree'
              ? 'Cette commande est déjà entièrement payée.'
              : 'Vous pourrez payer le reste dès que le menuisier aura terminé votre meuble. Vous recevrez un SMS.'
          }
        />
      </>
    )
  }

  const total = order.totalPriceFcfa ?? 240000
  const remaining = Math.max(0, total - order.paidAmountFcfa)
  // « Votre armoire est prête », « Votre lit est prêt » (maquette C09).
  const meuble = order.title.replace(' · sur commande', '').replace(/ × \d+$/, '')
  const feminin = /^(armoire|table|chambre|cuisine|porte|étagère|commode|coiffeuse|bibliothèque)/i.test(meuble)
  const nom = meuble.toLowerCase()
  const suivi = order.commandeId ? `/mes-commandes/commande/${order.commandeId}` : `/mes-commandes/${order.id}`

  function handleSaveAddress(e: React.FormEvent) {
    e.preventDefault()
    if (!order) return
    updateOrderAddress(order.id, { fullName, phone, neighborhood, landmark })
    setView('pay')
  }

  function handlePayBalance(e: React.FormEvent) {
    e.preventDefault()
    setValidation(true)
  }

  function payerLeReste() {
    if (!order) return
    setValidation(false)
    payOrderBalance(order.id, paymentMethod)
    setView('done')
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }

  if (view === 'done') {
    const codeDigits = (order.deliveryCode ?? '4827').split('')
    return (
      <>
        <Header />
        <div className="bg-[#FAF6F0]">
        <section className="mx-auto max-w-[720px] px-5 pb-24 pt-10 sm:px-0">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EAF3EA] text-[#3F7D43]">
            <Check className="h-6 w-6" strokeWidth={2.5} />
          </div>

          <p className="mt-5 text-[12px] font-bold uppercase tracking-[0.09em] text-[#A5601A]">
            Paiement complet
          </p>
          <h1 className="mt-1.5 font-display text-[36px] font-bold leading-tight text-[#4B2F13] sm:text-[42px]">
            Paiement reçu, voici votre code
          </h1>
          <p className="mt-2.5 text-[16px] text-[#6B543E]">
            Votre {nom} est entièrement payé{feminin ? 'e' : ''}. {order.artisanName} vous appelle pour fixer le jour de
            livraison.
          </p>

          <div className="mt-7 rounded-[18px] border border-[#E7C9A2] bg-[#FCF6EC] px-6 py-8 text-center">
            <p className="text-[13.5px] font-medium text-[#6B543E]">
              Votre code de livraison
            </p>
            <div className="mt-4 flex items-center justify-center gap-3">
              {codeDigits.map((digit, i) => (
                <span
                  key={i}
                  className="flex h-16 w-14 items-center justify-center rounded-[12px] border border-[#E6DCCB] bg-white font-sans text-[28px] font-extrabold text-[#4B2F13] shadow-xs"
                >
                  {digit}
                </span>
              ))}
            </div>
            <p className="mx-auto mt-4 max-w-[460px] text-[13px] leading-relaxed text-[#6B543E]">
              Donnez ce code au menuisier quand il vous livre.
            </p>
          </div>

          <div className="mt-5 rounded-[18px] border border-[#E6DCCB] bg-white p-6">
            <div className="flex items-center gap-4 border-b border-[#EFE6D8] pb-5">
              {order.image && (
                <img
                  src={order.image}
                  alt={order.title}
                  className="h-16 w-20 shrink-0 rounded-[10px] object-cover"
                />
              )}
              <div>
                <h3 className="font-sans text-[16px] font-bold text-[#4B2F13]">
                  {meuble} · {formatFcfa(total)} payés
                </h3>
                <p className="mt-0.5 text-[13px] text-[#7A6650]">
                  Commande n° {order.commandeId ?? order.id} · {order.artisanName}
                </p>
              </div>
            </div>
            <div className="mt-4 space-y-2 text-[14px]">
              <div className="flex items-center justify-between">
                <span className="text-[#7A6650]">Livraison</span>
                <span className="font-semibold text-[#4B2F13]">
                  {order.deliveryAddress.neighborhood}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#7A6650]">Date prévue</span>
                <span className="font-semibold text-[#4B2F13]">
                  dans 2 à 3 jours
                </span>
              </div>
            </div>
          </div>

          <div className="mt-7 flex flex-col justify-between gap-3 sm:flex-row">
            <Link
              to="/realisations"
              className="inline-flex h-12 items-center justify-center rounded-[10px] border border-[#4B2F13] bg-white px-7 text-[14.5px] font-semibold text-[#4B2F13] hover:bg-[#F3E9DC]"
            >
              Retour au catalogue
            </Link>
            <Link
              to={suivi}
              className="inline-flex h-12 items-center justify-center rounded-[10px] bg-[#A5601A] px-9 text-[14.5px] font-semibold text-white hover:bg-[#8E5013]"
            >
              Suivre ma commande
            </Link>
          </div>
        </section>
        </div>
      </>
    )
  }

  return (
    <>
      <Header />
      <div className="bg-[#FAF6F0]">
      <section className="mx-auto max-w-[1280px] px-5 pb-20 pt-9 sm:px-8 lg:px-20">
        {view === 'edit-address' ? (
          <button
            type="button"
            onClick={() => setView('pay')}
            className="inline-flex cursor-pointer items-center gap-1.5 text-[13.5px] font-semibold text-[#A5601A] hover:text-[#8E5013]"
          >
            <ArrowLeft className="h-4 w-4" />
            Retour au paiement
          </button>
        ) : (
          <Link
            to={suivi}
            className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#A5601A] hover:text-[#8E5013]"
          >
            <ArrowLeft className="h-4 w-4" />
            Suivi de ma commande
          </Link>
        )}

        <p className="mt-5 text-[12px] font-bold uppercase tracking-[0.08em] text-[#A5601A]">
          {view === 'edit-address' ? 'Livraison' : `Votre ${nom} est prêt${feminin ? 'e' : ''}`}
        </p>
        <h1 className="mt-1.5 font-display text-[38px] font-bold leading-tight text-[#4B2F13] sm:text-[44px]">
          {view === 'edit-address'
            ? 'Modifier l’adresse de livraison'
            : 'Payez le reste'}
        </h1>
        <p className="mt-2 text-[15px] text-[#6B543E]">
          {view === 'edit-address'
            ? 'Changez l’adresse si besoin. Le menuisier vous livrera à cette nouvelle adresse.'
            : `${order.artisanName} a terminé votre ${nom}. Payez le reste pour qu’il vous ${feminin ? 'la' : 'le'} livre.`}
        </p>

        <form onSubmit={view === 'edit-address' ? handleSaveAddress : handlePayBalance}>
          <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
            {/* Left panel */}
            <div className="rounded-[20px] border border-[#EADFCF] bg-white p-6 sm:p-8">
              {view === 'edit-address' ? (
                <div className="space-y-5">
                  <h2 className="font-sans text-[19px] font-bold text-[#4B2F13]">
                    Vos coordonnées de livraison
                  </h2>
                  <div>
                    <label htmlFor="ed-name" className="mb-1.5 block text-[13.5px] font-semibold text-[#4B2F13]">
                      Nom complet
                    </label>
                    <input
                      id="ed-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="h-12 w-full rounded-[10px] border border-[#E0D2BE] bg-white px-4 text-[15px] text-[#4B2F13] placeholder:text-[#A8977F] focus:border-[#A5601A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="ed-phone" className="mb-1.5 block text-[13.5px] font-semibold text-[#4B2F13]">
                      Numéro de téléphone (+221)
                    </label>
                    <input
                      id="ed-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="h-12 w-full rounded-[10px] border border-[#E0D2BE] bg-white px-4 text-[15px] text-[#4B2F13] placeholder:text-[#A8977F] focus:border-[#A5601A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="ed-nb" className="mb-1.5 block text-[13.5px] font-semibold text-[#4B2F13]">
                      Quartier
                    </label>
                    <input
                      id="ed-nb"
                      type="text"
                      required
                      value={neighborhood}
                      onChange={(e) => setNeighborhood(e.target.value)}
                      className="h-12 w-full rounded-[10px] border border-[#E0D2BE] bg-white px-4 text-[15px] text-[#4B2F13] placeholder:text-[#A8977F] focus:border-[#A5601A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="ed-lm" className="mb-1.5 block text-[13.5px] font-semibold text-[#4B2F13]">
                      Adresse ou point de repère
                    </label>
                    <input
                      id="ed-lm"
                      type="text"
                      required
                      value={landmark}
                      onChange={(e) => setLandmark(e.target.value)}
                      className="h-12 w-full rounded-[10px] border border-[#E0D2BE] bg-white px-4 text-[15px] text-[#4B2F13] placeholder:text-[#A8977F] focus:border-[#A5601A] focus:outline-none"
                    />
                  </div>
                  <div className="rounded-[12px] bg-[#F3E9DC] px-4 py-3 text-[13px] text-[#5B452F]">
                    Le menuisier vous préviendra avant de passer. La livraison se
                    fait dans Dakar.
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  <h2 className="font-sans text-[19px] font-bold text-[#4B2F13]">
                    Choisissez Wave ou Orange Money
                  </h2>
                  <PaymentMethodSelector
                    value={paymentMethod}
                    onChange={setPaymentMethod}
                  />
                  <div>
                    <label htmlFor="bal-phone" className="mb-1.5 block text-[13.5px] font-semibold text-[#4B2F13]">
                      Numéro {paymentMethod}
                    </label>
                    <input
                      id="bal-phone"
                      type="tel"
                      required
                      autoComplete="tel-national"
                      placeholder="Ex. : 77 000 00 00"
                      value={paymentPhone}
                      onChange={(e) => setPaymentPhone(e.target.value)}
                      className="h-12 w-full rounded-[10px] border border-[#E0D2BE] bg-white px-4 text-[15px] text-[#4B2F13] placeholder:text-[#A8977F] focus:border-[#A5601A] focus:outline-none"
                    />
                  </div>
                  <div className="rounded-[12px] bg-[#F3E9DC] px-4 py-3 text-[13px] leading-relaxed text-[#5B452F]">
                    Votre {nom} est terminé{feminin ? 'e' : ''}. Après ce paiement, le menuisier vous appelle pour fixer le
                    jour de livraison.
                  </div>
                  <div className="rounded-[12px] bg-[#EAF3EA] px-4 py-3 text-[13px] leading-relaxed text-[#2F6133]">
                    Le menuisier est payé seulement quand vous recevez votre meuble. En cas de problème, vous êtes
                    remboursé.
                  </div>
                </div>
              )}
            </div>

            {/* Right summary */}
            <aside className="rounded-[20px] border border-[#EADFCF] bg-white p-6 sm:p-8">
              <h2 className="font-sans text-[17px] font-bold text-[#4B2F13]">
                Votre commande
              </h2>
              <div className="mt-4 flex items-center gap-3 border-b border-[#EFE6D8] pb-4">
                {order.image && (
                  <img
                    src={order.image}
                    alt={order.title}
                    className="h-16 w-20 shrink-0 rounded-[10px] object-cover"
                  />
                )}
                <div>
                  <p className="text-[14.5px] font-bold text-[#4B2F13]">
                    {order.title}
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-[#7A6650]">
                    {order.artisanName} · {order.artisanLocation ?? order.city}
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2.5 text-[13.5px]">
                <div className="flex items-center justify-between">
                  <span className="text-[#7A6650]">Prix</span>
                  <span className="font-semibold text-[#4B2F13] tabular-nums">
                    {formatFcfa(total)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#7A6650]">Délai de réalisation</span>
                  <span className="font-semibold text-[#4B2F13]">
                    {order.leadTimeDays ?? 15} jours
                  </span>
                </div>
                {view === 'pay' ? (
                  <div className="flex items-center justify-between">
                    <span className="text-[#7A6650]">Acompte déjà payé</span>
                    <span className="font-semibold text-[#3F7D43] tabular-nums">
                      {formatFcfa(order.paidAmountFcfa)}
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <span className="text-[#7A6650]">Livraison</span>
                    <span className="font-semibold text-[#4B2F13]">
                      Comprise dans Dakar
                    </span>
                  </div>
                )}

                {view === 'pay' && (
                  <div className="mt-3 rounded-[12px] border border-[#EDE0CE] bg-[#FCF9F4] p-3.5 text-[13px]">
                    <div className="flex items-center justify-between">
                      <span className="text-[#7A6650]">Livraison à</span>
                      <button
                        type="button"
                        onClick={() => setView('edit-address')}
                        className="cursor-pointer font-semibold text-[#A5601A] underline underline-offset-2 hover:text-[#8E5013]"
                      >
                        Modifier
                      </button>
                    </div>
                    <p className="mt-1 font-bold text-[#4B2F13]">
                      {order.deliveryAddress.fullName} ·{' '}
                      {order.deliveryAddress.neighborhood}
                    </p>
                    <p className="mt-0.5 text-[12px] text-[#7A6650]">
                      {order.deliveryAddress.landmark} ·{' '}
                      {order.deliveryAddress.phone}
                    </p>
                    <p className="mt-1.5 text-[11.5px] leading-snug text-[#7A6650]">
                      Vérifiez l’adresse avant de payer : le menuisier livre à cet
                      endroit.
                    </p>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2">
                  <span className="text-[#7A6650]">
                    {view === 'pay' ? 'À payer maintenant' : 'Reste à payer'}
                  </span>
                  <span className="font-bold text-[#A5601A] tabular-nums">
                    {formatFcfa(remaining)}
                  </span>
                </div>
              </div>
            </aside>
          </div>

          <div className="mt-8 flex flex-col-reverse justify-between gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() =>
                view === 'edit-address' ? setView('pay') : navigate(suivi)
              }
              className="inline-flex h-12 cursor-pointer items-center justify-center rounded-[10px] border border-[#4B2F13] bg-white px-10 text-[14.5px] font-semibold text-[#4B2F13] hover:bg-[#F3E9DC]"
            >
              Retour
            </button>
            <button
              type="submit"
              className="inline-flex h-12 cursor-pointer items-center justify-center rounded-[10px] bg-[#A5601A] px-10 text-[14.5px] font-semibold text-white hover:bg-[#8E5013]"
            >
              {view === 'edit-address'
                ? 'Enregistrer l’adresse'
                : `Payer le reste · ${formatFcfa(remaining)}`}
            </button>
          </div>
        </form>
      </section>
      </div>
      {validation && (
        <FenetreValidation methode={paymentMethod} montant={remaining} annuler={() => setValidation(false)} valider={payerLeReste} />
      )}
    </>
  )
}
