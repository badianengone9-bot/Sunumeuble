import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Lock } from 'lucide-react'
import { formatFcfa } from '../data/catalog'
import { useArtisans, useCatalog } from '../context/PublicationsContext'
import { useOrders } from '../context/OrdersContext'
import { useMyOrders } from '../context/useMyOrders'
import { CheckoutHeader } from '../components/CheckoutHeader'
import { PaymentMethodSelector } from '../components/PaymentMethodSelector'
import { Header } from '../components/Header'
import { OrderStateNotice } from '../components/OrderStateNotice'
import type { OrderItem } from '../types'

export function CheckoutPage() {
  const { productId, quoteOrderId } = useParams()
  const { addOrder, acceptQuote } = useOrders()
  const orders = useMyOrders()
  const products = useCatalog()
  const ARTISANS = useArtisans()

  // Either ordering a catalog product or accepting a custom quote
  const quoteOrder = quoteOrderId
    ? orders.find((o) => o.id === quoteOrderId)
    : undefined
  const product = productId
    ? products.find((p) => p.id === productId)
    : undefined

  const artisan = product
    ? ARTISANS.find((a) => a.id === product.artisanId)
    : quoteOrder?.artisanId
      ? ARTISANS.find((a) => a.id === quoteOrder.artisanId)
      : undefined

  const isCustomQuote = Boolean(quoteOrder)
  const isSurCommande = isCustomQuote || product?.availability === 'sur-commande'
  const totalPrice = isCustomQuote
    ? (quoteOrder?.totalPriceFcfa ?? 0)
    : (product?.priceFcfa ?? 0)
  const depositAmount = isSurCommande ? Math.round(totalPrice / 2) : totalPrice
  const remainingAmount = totalPrice - depositAmount
  const leadTimeDays = isCustomQuote
    ? (quoteOrder?.leadTimeDays ?? 21)
    : (product?.leadTimeDays ?? 15)
  const itemTitle = isCustomQuote
    ? (quoteOrder?.title ?? 'Meuble sur mesure')
    : `${product?.title ?? 'Meuble'}${isSurCommande ? ' · sur commande' : ''}`
  const itemImage = isCustomQuote ? quoteOrder?.image : product?.image

  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [fullName, setFullName] = useState(
    quoteOrder?.deliveryAddress.fullName ?? 'Aïssatou Diallo',
  )
  const [phone, setPhone] = useState(
    quoteOrder?.deliveryAddress.phone ?? '77 000 00 02',
  )
  const [neighborhood, setNeighborhood] = useState(
    quoteOrder?.deliveryAddress.neighborhood ?? 'Mermoz, Dakar',
  )
  const [landmark, setLandmark] = useState(
    quoteOrder?.deliveryAddress.landmark ?? 'Près de la pharmacie, 2e rue à gauche',
  )
  const [paymentMethod, setPaymentMethod] = useState<'Wave' | 'Orange Money'>('Wave')
  const [paymentPhone, setPaymentPhone] = useState(phone)
  const [confirmedOrder, setConfirmedOrder] = useState<OrderItem | null>(null)

  // "Prix sur devis": no direct purchase, send the client to the quote request.
  if (product?.priceOnQuote) {
    return <Navigate to={`/demande-sur-mesure?artisan=${product.artisanId}`} replace />
  }

  if (!product && !quoteOrder) {
    return (
      <>
        <Header />
        <div className="mx-auto max-w-[600px] px-5 py-24 text-center">
          <h1 className="font-display text-[32px] font-bold text-[#4B2F13]">
            Produit introuvable
          </h1>
          <Link
            to="/realisations"
            className="mt-6 inline-flex h-11 items-center justify-center rounded-[10px] bg-[#A5601A] px-6 text-[14px] font-semibold text-white"
          >
            Retour au catalogue
          </Link>
        </div>
      </>
    )
  }

  if (quoteOrder && quoteOrder.status !== 'devis-recu' && !confirmedOrder) {
    return (
      <>
        <Header />
        <OrderStateNotice
          orderId={quoteOrder.id}
          showTracking={quoteOrder.status !== 'devis-en-attente'}
          title="Ce devis ne peut plus être payé"
          message="Ce devis a déjà été accepté, ou il n’a pas encore été envoyé par le menuisier."
        />
      </>
    )
  }

  function handleStep1Submit(e: React.FormEvent) {
    e.preventDefault()
    setPaymentPhone(phone)
    setStep(2)
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }

  function handleStep2Submit(e: React.FormEvent) {
    e.preventDefault()
    const address = { fullName, phone, neighborhood, landmark }

    if (isCustomQuote && quoteOrder) {
      const updated = acceptQuote(quoteOrder.id, paymentMethod, address)
      if (updated) setConfirmedOrder(updated)
    } else if (product) {
      const created = addOrder({
        title: itemTitle,
        artisanId: product.artisanId,
        artisanName: product.artisanName,
        artisanLocation: artisan?.shortLocation ?? product.city,
        artisanRating: artisan?.rating ?? 4.8,
        artisanReviews: artisan?.reviewCount ?? 12,
        artisanAvatar: artisan?.avatar,
        city: product.city,
        totalPriceFcfa: totalPrice,
        paidAmountFcfa: depositAmount,
        leadTimeDays: isSurCommande ? leadTimeDays : undefined,
        paymentMethod,
        status: isSurCommande ? 'en-fabrication' : 'en-livraison',
        type: isSurCommande ? 'sur-commande' : 'disponible',
        image: product.image,
        deliveryAddress: address,
      })
      setConfirmedOrder(created)
    }
    setStep(3)
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }

  // Step 3 uses standard Header as in C06b & C06d!
  if (step === 3 && confirmedOrder) {
    const codeDigits = (confirmedOrder.deliveryCode ?? '4827').split('')
    return (
      <>
        <Header />
        <section className="mx-auto max-w-[700px] px-5 pb-24 pt-12 sm:px-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EAF3EA] text-[#3F7D43]">
            <Check className="h-6 w-6" strokeWidth={2.5} />
          </div>

          <p className="mt-5 text-[12px] font-bold uppercase tracking-[0.09em] text-[#A5601A]">
            {isSurCommande ? 'Acompte reçu' : 'Paiement complet'}
          </p>
          <h1 className="mt-1.5 font-display text-[36px] font-bold leading-tight text-[#4B2F13] sm:text-[42px]">
            {isSurCommande
              ? 'Commande confirmée !'
              : 'Paiement reçu, voici votre code'}
          </h1>
          <p className="mt-2.5 text-[15px] leading-relaxed text-[#6B543E]">
            {isSurCommande
              ? `${confirmedOrder.artisanName} commence la fabrication de votre meuble. Vous recevrez un SMS quand il sera prêt.`
              : `Votre meuble est entièrement payé. ${confirmedOrder.artisanName} vous appelle pour fixer le jour de livraison.`}
          </p>

          {/* Code box: locked for deposit, unlocked 4 digits for full payment */}
          <div className="mt-7 rounded-[18px] border border-[#E7C9A2] bg-[#FCF6EC] px-6 py-8 text-center">
            {isSurCommande ? (
              <>
                <Lock className="mx-auto h-6 w-6 text-[#A5601A]" />
                <h2 className="mt-3 font-sans text-[16px] font-bold text-[#4B2F13]">
                  Votre code de livraison arrivera plus tard
                </h2>
                <p className="mx-auto mt-2 max-w-[460px] text-[13.5px] leading-relaxed text-[#6B543E]">
                  Quand le meuble sera prêt, vous recevrez un SMS pour payer le
                  reste ({formatFcfa(remainingAmount)}). Dès que vous aurez payé,
                  vous recevrez votre code de livraison à 4 chiffres.
                </p>
              </>
            ) : (
              <>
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
                  Donnez ce code au menuisier quand vous recevez votre meuble. Il
                  le saisit pour confirmer la livraison : c’est à ce moment-là
                  qu’il est payé.
                </p>
              </>
            )}
          </div>

          {/* Summary card */}
          <div className="mt-5 rounded-[18px] border border-[#E6DCCB] bg-white p-6">
            <div className="flex items-center gap-4 border-b border-[#EFE6D8] pb-5">
              {itemImage && (
                <img
                  src={itemImage}
                  alt={confirmedOrder.title}
                  className="h-16 w-20 shrink-0 rounded-[10px] object-cover"
                />
              )}
              <div>
                <h3 className="font-sans text-[16px] font-bold text-[#4B2F13]">
                  {isSurCommande
                    ? `${confirmedOrder.title} · ${formatFcfa(depositAmount)} d’acompte payés`
                    : `${confirmedOrder.title} · ${formatFcfa(totalPrice)} payés`}
                </h3>
                <p className="mt-0.5 text-[13px] text-[#7A6650]">
                  Commande n° {confirmedOrder.id} · {confirmedOrder.artisanName}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2 text-[14px]">
              <div className="flex items-center justify-between">
                <span className="text-[#7A6650]">Livraison</span>
                <span className="font-semibold text-[#4B2F13]">
                  {confirmedOrder.deliveryAddress.neighborhood}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#7A6650]">
                  {isSurCommande ? 'Prête dans' : 'Date prévue'}
                </span>
                <span className="font-semibold text-[#4B2F13]">
                  {isSurCommande
                    ? `${leadTimeDays} jours environ`
                    : 'dans 2 à 3 jours'}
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
              to={`/mes-commandes/${confirmedOrder.id}`}
              className="inline-flex h-12 items-center justify-center rounded-[10px] bg-[#A5601A] px-9 text-[14.5px] font-semibold text-white hover:bg-[#8E5013]"
            >
              Suivre ma commande
            </Link>
          </div>
        </section>
      </>
    )
  }

  return (
    <>
      <CheckoutHeader currentStep={step} />

      <section className="mx-auto max-w-[1160px] px-5 pb-20 pt-9 sm:px-8">
        {step === 1 ? (
          <Link
            to={
              isCustomQuote
                ? `/mes-commandes/${quoteOrder?.id}/devis`
                : `/realisations/${product?.id}`
            }
            className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#A5601A] hover:text-[#8E5013]"
          >
            <ArrowLeft className="h-4 w-4" />
            {isCustomQuote ? 'Retour au devis' : 'Retour à la fiche'}
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => setStep(1)}
            className="inline-flex cursor-pointer items-center gap-1.5 text-[13.5px] font-semibold text-[#A5601A] hover:text-[#8E5013]"
          >
            <ArrowLeft className="h-4 w-4" />
            Retour à la livraison
          </button>
        )}

        <p className="mt-5 text-[12px] font-bold uppercase tracking-[0.08em] text-[#A5601A]">
          Commande · étape {step} sur 2
        </p>
        <h1 className="mt-1.5 font-display text-[38px] font-bold leading-tight text-[#4B2F13] sm:text-[44px]">
          {step === 1 ? 'Où livrer votre meuble ?' : 'Paiement sécurisé'}
        </h1>
        <p className="mt-2 text-[15px] text-[#6B543E]">
          {step === 1
            ? 'Le menuisier vous livre à l’adresse indiquée. Vos coordonnées restent privées.'
            : 'Payez avec Wave ou Orange Money. SUNU MEUBLE garde votre argent jusqu’à la livraison.'}
        </p>

        <form onSubmit={step === 1 ? handleStep1Submit : handleStep2Submit}>
          <div className="mt-8 grid grid-cols-1 items-start gap-7 lg:grid-cols-12">
            {/* Left Main Card */}
            <div className="rounded-[20px] border border-[#E6DCCB] bg-white p-6 sm:p-8 lg:col-span-8">
              {step === 1 ? (
                <div className="space-y-5">
                  <h2 className="font-sans text-[19px] font-bold text-[#4B2F13]">
                    Vos coordonnées de livraison
                  </h2>

                  <div>
                    <label
                      htmlFor="co-name"
                      className="mb-1.5 block text-[13.5px] font-semibold text-[#4B2F13]"
                    >
                      Nom complet
                    </label>
                    <input
                      id="co-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="h-11 w-full rounded-[10px] border border-[#E6DCCB] px-3.5 text-[14px] text-[#4B2F13] focus:border-[#A5601A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="co-phone"
                      className="mb-1.5 block text-[13.5px] font-semibold text-[#4B2F13]"
                    >
                      Numéro de téléphone (+221)
                    </label>
                    <input
                      id="co-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="h-11 w-full rounded-[10px] border border-[#E6DCCB] px-3.5 text-[14px] text-[#4B2F13] focus:border-[#A5601A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="co-district"
                      className="mb-1.5 block text-[13.5px] font-semibold text-[#4B2F13]"
                    >
                      Quartier
                    </label>
                    <input
                      id="co-district"
                      type="text"
                      required
                      value={neighborhood}
                      onChange={(e) => setNeighborhood(e.target.value)}
                      className="h-11 w-full rounded-[10px] border border-[#E6DCCB] px-3.5 text-[14px] text-[#4B2F13] focus:border-[#A5601A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="co-landmark"
                      className="mb-1.5 block text-[13.5px] font-semibold text-[#4B2F13]"
                    >
                      Adresse ou point de repère
                    </label>
                    <input
                      id="co-landmark"
                      type="text"
                      required
                      value={landmark}
                      onChange={(e) => setLandmark(e.target.value)}
                      className="h-11 w-full rounded-[10px] border border-[#E6DCCB] px-3.5 text-[14px] text-[#4B2F13] focus:border-[#A5601A] focus:outline-none"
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
                    <label
                      htmlFor="pay-phone"
                      className="mb-1.5 block text-[13.5px] font-semibold text-[#4B2F13]"
                    >
                      Numéro {paymentMethod}
                    </label>
                    <input
                      id="pay-phone"
                      type="tel"
                      required
                      value={paymentPhone}
                      onChange={(e) => setPaymentPhone(e.target.value)}
                      className="h-11 w-full rounded-[10px] border border-[#E6DCCB] px-3.5 text-[14px] text-[#4B2F13] focus:border-[#A5601A] focus:outline-none"
                    />
                  </div>

                  {isSurCommande && (
                    <div className="rounded-[12px] bg-[#F3E9DC] px-4 py-3 text-[13px] leading-relaxed text-[#5B452F]">
                      Meuble sur commande : vous payez 50 % aujourd’hui pour
                      lancer la fabrication, et le reste quand le meuble est prêt,
                      avant la livraison.
                    </div>
                  )}

                  <div className="rounded-[12px] bg-[#EAF3EA] px-4 py-3 text-[13px] leading-relaxed text-[#2F6133]">
                    Votre argent est bloqué sur SUNU MEUBLE et versé au menuisier
                    seulement quand vous confirmez la livraison avec votre code.
                    En cas de problème, vous êtes remboursé.
                  </div>
                </div>
              )}
            </div>

            {/* Right Summary Card */}
            <aside className="rounded-[20px] border border-[#E6DCCB] bg-white p-6 lg:col-span-4">
              <h2 className="font-sans text-[17px] font-bold text-[#4B2F13]">
                Votre commande
              </h2>

              <div className="mt-4 flex items-center gap-3 border-b border-[#EFE6D8] pb-4">
                {itemImage && (
                  <img
                    src={itemImage}
                    alt={itemTitle}
                    className="h-16 w-20 shrink-0 rounded-[10px] object-cover"
                  />
                )}
                <div className="min-w-0">
                  <p className="text-[14.5px] font-bold leading-snug text-[#4B2F13]">
                    {itemTitle}
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-[#7A6650]">
                    {artisan?.name ?? quoteOrder?.artisanName ?? product?.artisanName}{' '}
                    · {artisan?.shortLocation ?? quoteOrder?.city ?? product?.city}
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2.5 text-[13.5px]">
                <div className="flex items-center justify-between">
                  <span className="text-[#7A6650]">Prix</span>
                  <span className="font-semibold text-[#4B2F13] tabular-nums">
                    {formatFcfa(totalPrice)}
                  </span>
                </div>

                {isSurCommande && (
                  <div className="flex items-center justify-between">
                    <span className="text-[#7A6650]">Délai de réalisation</span>
                    <span className="font-semibold text-[#4B2F13]">
                      {leadTimeDays} jours
                    </span>
                  </div>
                )}

                {step === 1 && (
                  <div className="flex items-center justify-between">
                    <span className="text-[#7A6650]">Livraison</span>
                    <span className="font-semibold text-[#4B2F13]">
                      Comprise dans Dakar
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[#7A6650]">
                    {isSurCommande ? 'Acompte aujourd’hui (50 %)' : 'À payer aujourd’hui'}
                  </span>
                  <span className="font-bold text-[#A5601A] tabular-nums">
                    {formatFcfa(depositAmount)}
                  </span>
                </div>

                {step === 2 && isSurCommande && (
                  <div className="flex items-center justify-between">
                    <span className="text-[#7A6650]">
                      Reste à payer (meuble prêt)
                    </span>
                    <span className="font-semibold text-[#4B2F13] tabular-nums">
                      {formatFcfa(remainingAmount)}
                    </span>
                  </div>
                )}
              </div>
            </aside>
          </div>

          {/* Bottom actions */}
          <div className="mt-8 flex flex-col-reverse justify-between gap-3 sm:flex-row">
            {step === 1 ? (
              <Link
                to={isCustomQuote ? `/mes-commandes/${quoteOrder?.id}/devis` : '/realisations'}
                className="inline-flex h-12 items-center justify-center rounded-[10px] border border-[#4B2F13] bg-white px-10 text-[14.5px] font-semibold text-[#4B2F13] hover:bg-[#F3E9DC]"
              >
                Retour
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex h-12 cursor-pointer items-center justify-center rounded-[10px] border border-[#4B2F13] bg-white px-10 text-[14.5px] font-semibold text-[#4B2F13] hover:bg-[#F3E9DC]"
              >
                Retour
              </button>
            )}

            <button
              type="submit"
              className="inline-flex h-12 cursor-pointer items-center justify-center rounded-[10px] bg-[#A5601A] px-10 text-[14.5px] font-semibold text-white transition-colors hover:bg-[#8E5013]"
            >
              {step === 1
                ? 'Continuer vers le paiement'
                : isSurCommande
                  ? `Payer l’acompte · ${formatFcfa(depositAmount)}`
                  : `Payer · ${formatFcfa(totalPrice)}`}
            </button>
          </div>
        </form>
      </section>
    </>
  )
}
