import { useEffect, useRef, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { ArrowLeft, Check, Smartphone } from 'lucide-react'
import { formatFcfa } from '../data/catalog'
import { useArtisans } from '../context/PublicationsContext'
import { useOrders } from '../context/OrdersContext'
import { usePanier } from '../context/CartContext'
import { CheckoutHeader } from '../components/CheckoutHeader'
import { PaymentMethodSelector } from '../components/PaymentMethodSelector'
import { Header } from '../components/Header'
import { useLignesPanier } from './CartPage'
import type { OrderItem } from '../types'

const champ =
  'h-12 w-full rounded-[10px] border border-[#E0D2BE] bg-white px-4 text-[15px] text-espresso placeholder:text-[#A8977F] focus:border-ochre focus:outline-none focus:ring-2 focus:ring-ochre/20'


/** Commande de tout le panier : une adresse, un seul paiement, une commande par meuble. */
/** Texte de confirmation adapté à ce qui a été commandé (un ou plusieurs meubles, un ou plusieurs menuisiers). */
function messageConfirmation(creees: OrderItem[]): string {
  const menuisiers = [...new Set(creees.map((o) => o.artisanName))]
  const plusieursMeubles = creees.length > 1
  const qui =
    menuisiers.length > 1
      ? `Votre commande a été transmise à ${menuisiers.slice(0, -1).join(', ')} et ${menuisiers[menuisiers.length - 1]} : chacun prépare son meuble.`
      : `${menuisiers[0]} a reçu votre commande.`
  const dispo = creees.some((o) => o.type === 'disponible')
  const surCommande = creees.some((o) => o.type === 'sur-commande')
  const quand = [
    dispo ? `${plusieursMeubles && surCommande ? 'Les meubles disponibles vous seront livrés' : plusieursMeubles ? 'Vos meubles vous seront livrés' : 'Votre meuble vous sera livré'} dans 2 à 3 jours.` : '',
    surCommande ? `Vous recevrez un SMS quand ${plusieursMeubles && dispo ? 'les meubles sur commande seront prêts' : plusieursMeubles ? 'vos meubles seront prêts' : 'votre meuble sera prêt'}.` : '',
  ]
  return [qui, ...quand].filter(Boolean).join(' ')
}

/** Fenêtre « Validez le paiement sur votre téléphone » (maquette Wave / Orange Money). Démonstration : validé au bout de 4 s. */
function FenetreValidation({
  methode,
  montant,
  annuler,
  valider,
}: {
  methode: 'Wave' | 'Orange Money'
  montant: number
  annuler: () => void
  valider: () => void
}) {
  const actions = useRef({ valider, annuler })
  actions.current = { valider, annuler }
  useEffect(() => {
    const t = window.setTimeout(() => actions.current.valider(), 4000)
    const touche = (e: KeyboardEvent) => e.key === 'Escape' && actions.current.annuler()
    document.addEventListener('keydown', touche)
    return () => {
      window.clearTimeout(t)
      document.removeEventListener('keydown', touche)
    }
  }, [])
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#2C1A09]/45 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="validation-titre"
        className="w-full max-w-[440px] rounded-[20px] bg-white px-8 pb-6 pt-8 text-center shadow-[0_24px_60px_rgba(46,28,11,0.25)]"
      >
        <span className="mx-auto flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[#F6E7D1] text-ochre">
          <Smartphone className="h-8 w-8" />
        </span>
        <h2 id="validation-titre" className="mt-5 font-display text-[24px] font-bold leading-tight text-espresso">
          Validez le paiement sur votre téléphone
        </h2>
        <p className="mt-3 text-[14px] leading-[1.45] text-muted">
          {methode === 'Wave'
            ? 'Wave vous envoie une demande de paiement. Ouvrez l’application Wave et confirmez.'
            : 'Orange Money vous envoie une demande de paiement. Confirmez-la avec votre code secret Orange Money.'}
        </p>
        <p className="mt-4 text-[22px] font-bold text-espresso tabular-nums">{formatFcfa(montant)}</p>
        <p className="mt-3 flex items-center justify-center gap-2 text-[13px] text-order-text" aria-live="polite">
          <span className="h-2 w-2 animate-pulse rounded-full bg-ochre" />
          En attente de votre validation dans {methode}…
        </p>
        <button
          type="button"
          onClick={annuler}
          autoFocus
          className="mt-4 text-[14px] font-semibold text-muted underline underline-offset-2 hover:text-espresso"
        >
          Annuler
        </button>
      </div>
    </div>
  )
}

export function CartCheckoutPage() {
  const { detail, aujourdhui, reste } = useLignesPanier()
  const { vider } = usePanier()
  const { addOrder } = useOrders()
  const artisans = useArtisans()
  const [etape, setEtape] = useState<1 | 2 | 3>(1)
  // Tous les champs sont vides : c'est le client qui les remplit.
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [neighborhood, setNeighborhood] = useState('')
  const [landmark, setLandmark] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<'Wave' | 'Orange Money'>('Wave')
  const [paymentPhone, setPaymentPhone] = useState('')
  // Fenêtre « Validez le paiement sur votre téléphone ».
  const [validation, setValidation] = useState(false)
  const [creees, setCreees] = useState<OrderItem[]>([])

  if (etape !== 3 && detail.length === 0) return <Navigate to="/panier" replace />

  const haut = () => window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })

  function payer() {
    const address = { fullName, phone, neighborhood, landmark }
    const commandes = detail.map(({ produit, quantite, total: t, aujourdhui: a }) => {
      const surCommande = produit.availability === 'sur-commande'
      const artisan = artisans.find((x) => x.id === produit.artisanId)
      return addOrder({
        title: `${produit.title}${quantite > 1 ? ` × ${quantite}` : ''}${surCommande ? ' · sur commande' : ''}`,
        artisanId: produit.artisanId,
        artisanName: produit.artisanName,
        artisanLocation: artisan?.shortLocation ?? produit.city,
        artisanRating: artisan?.rating ?? 4.8,
        artisanReviews: artisan?.reviewCount ?? 12,
        artisanAvatar: artisan?.avatar,
        city: produit.city,
        totalPriceFcfa: t,
        paidAmountFcfa: a,
        leadTimeDays: surCommande ? (produit.leadTimeDays ?? 15) : undefined,
        paymentMethod,
        status: surCommande ? 'en-fabrication' : 'en-livraison',
        type: surCommande ? 'sur-commande' : 'disponible',
        image: produit.image,
        deliveryAddress: address,
      })
    })
    setCreees(commandes)
    vider()
    setEtape(3)
    haut()
  }

  if (etape === 3) {
    return (
      <>
        <Header />
        <section className="mx-auto max-w-[760px] px-5 pb-24 pt-12 sm:px-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EAF3EA] text-available">
            <Check className="h-6 w-6" strokeWidth={2.5} />
          </div>
          <p className="mt-5 text-[12px] font-bold uppercase tracking-[0.09em] text-ochre">Paiement reçu</p>
          <h1 className="mt-1.5 font-display text-[34px] font-bold leading-tight text-espresso sm:text-[42px]">
            Commande confirmée !
          </h1>
          <p className="mt-2.5 text-[15px] leading-relaxed text-muted">
            {messageConfirmation(creees)}
          </p>
          <ul className="mt-7 divide-y divide-[#EFE6D8] rounded-[18px] border border-[#E6DCCB] bg-white">
            {creees.map((o) => (
              <li key={o.id} className="flex items-center gap-4 p-4">
                {o.image && <img src={o.image} alt="" className="h-14 w-18 shrink-0 rounded-[10px] object-cover" />}
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-bold text-espresso">{o.title}</p>
                  <p className="text-[13px] text-muted">
                    N° {o.id} · {o.artisanName} · {formatFcfa(o.paidAmountFcfa)} payés
                  </p>
                </div>
                <Link to={`/mes-commandes/${o.id}`} className="shrink-0 text-[13.5px] font-semibold text-ochre hover:text-ochre-hover">
                  Suivre
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-7 flex flex-col justify-between gap-3 sm:flex-row">
            <Link
              to="/realisations"
              className="inline-flex h-12 items-center justify-center rounded-[10px] border border-espresso bg-white px-7 text-[14.5px] font-semibold text-espresso hover:bg-sand"
            >
              Retour à la boutique
            </Link>
            <Link
              to="/mes-commandes"
              className="inline-flex h-12 items-center justify-center rounded-[10px] bg-ochre px-9 text-[14.5px] font-semibold text-white hover:bg-ochre-hover"
            >
              Voir mes commandes
            </Link>
          </div>
        </section>
      </>
    )
  }

  return (
    <>
      <CheckoutHeader currentStep={etape} />
      <div className="bg-[#FAF6F0]">
      <section className="mx-auto max-w-[1160px] px-5 pb-20 pt-9 sm:px-8">
        {etape === 1 ? (
          <Link to="/panier" className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ochre hover:text-ochre-hover">
            <ArrowLeft className="h-4 w-4" />
            Retour au panier
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => setEtape(1)}
            className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ochre hover:text-ochre-hover"
          >
            <ArrowLeft className="h-4 w-4" />
            Retour à la livraison
          </button>
        )}
        <p className="mt-5 text-[12px] font-bold uppercase tracking-[0.08em] text-ochre">Commande · étape {etape} sur 2</p>
        <h1 className="mt-1.5 font-display text-[34px] font-bold leading-tight text-espresso sm:text-[44px]">
          {etape === 1 ? 'Où livrer vos meubles ?' : 'Paiement sécurisé'}
        </h1>
        <p className="mt-2 text-[15px] text-muted">
          {etape === 1
            ? 'Chaque menuisier vous livre à l’adresse indiquée. Vos coordonnées restent privées.'
            : 'Payez avec Wave ou Orange Money. SUNU MEUBLE garde votre argent jusqu’à la livraison.'}
        </p>

        <form
          onSubmit={(e) => {
            if (etape === 1) {
              e.preventDefault()
              setEtape(2)
              haut()
            } else {
              e.preventDefault()
              setValidation(true)
            }
          }}
        >
          <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
            <div className="rounded-[20px] border border-[#EADFCF] bg-white p-6 sm:p-8">
              {etape === 1 ? (
                <div className="space-y-6">
                  <h2 className="font-sans text-[20px] font-semibold text-espresso">Vos coordonnées de livraison</h2>
                  {(
                    [
                      ['cp-nom', 'Nom complet', fullName, setFullName, 'text', 'Ex. : Aïssatou Diallo', 'name'],
                      ['cp-tel', 'Numéro de téléphone (+221)', phone, setPhone, 'tel', 'Ex. : 77 000 00 00', 'tel-national'],
                      ['cp-quartier', 'Quartier', neighborhood, setNeighborhood, 'text', 'Ex. : Mermoz, Dakar', 'address-level2'],
                      ['cp-repere', 'Adresse ou point de repère', landmark, setLandmark, 'text', 'Ex. : près de la pharmacie', 'street-address'],
                    ] as const
                  ).map(([id, label, val, set, type, exemple, auto]) => (
                    <div key={id}>
                      <label htmlFor={id} className="mb-2 block text-[13.5px] font-semibold text-espresso">
                        {label}
                      </label>
                      <input
                        id={id}
                        type={type}
                        required
                        autoComplete={auto}
                        placeholder={exemple}
                        value={val}
                        onChange={(e) => set(e.target.value)}
                        className={champ}
                      />
                    </div>
                  ))}
                  <p className="rounded-[10px] bg-[#F5E9DB] px-4 py-3 text-[14px] text-espresso">
                    Chaque menuisier vous appelle avant de venir livrer son meuble.
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  <h2 className="font-sans text-[20px] font-semibold text-espresso">Choisissez Wave ou Orange Money</h2>
                  <PaymentMethodSelector value={paymentMethod} onChange={setPaymentMethod} />
                  <div>
                    <label htmlFor="cp-paiement" className="mb-2 block text-[13.5px] font-semibold text-espresso">
                      Numéro {paymentMethod}
                    </label>
                    <input
                      id="cp-paiement"
                      type="tel"
                      required
                      autoComplete="tel-national"
                      placeholder="Ex. : 77 000 00 00"
                      value={paymentPhone}
                      onChange={(e) => setPaymentPhone(e.target.value)}
                      className={champ}
                    />
                  </div>
                  <p className="rounded-[10px] bg-[#EAF1E7] px-4 py-3 text-[14px] leading-[1.45] text-[#2F6133]">
                    Le menuisier est payé seulement quand vous recevez votre meuble. En cas de problème, vous êtes remboursé.
                  </p>
                </div>
              )}
            </div>

            <aside className="rounded-[20px] border border-[#EADFCF] bg-white p-6 sm:p-8">
              <h2 className="font-sans text-[18px] font-semibold text-espresso">Votre panier</h2>
              <ul className="mt-4 space-y-3.5 border-y border-[#EFE6D8] py-4">
                {detail.map(({ produit, quantite, total: t, aujourdhui: a }) => {
                  const dispo = produit.availability === 'disponible'
                  return (
                    <li key={produit.id} className="flex items-center gap-3">
                      <img src={produit.image} alt="" className="h-11 w-11 shrink-0 rounded-[8px] object-cover" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold text-espresso">
                          {produit.title}
                          {quantite > 1 ? ` × ${quantite}` : ''}
                        </p>
                        <p className={`text-[12px] leading-tight ${dispo ? 'text-available' : 'text-order-text'}`}>
                          {dispo ? 'Prêt à livrer' : `Sur commande · ${produit.leadTimeDays ?? 15} jours`}
                        </p>
                      </div>
                      <span className="shrink-0 text-[13px] font-semibold text-espresso tabular-nums">
                        {dispo ? formatFcfa(t) : `Acompte ${formatFcfa(a)}`}
                      </span>
                    </li>
                  )
                })}
              </ul>
              <dl className="mt-4 space-y-2.5 text-[13px]">
                {detail.some((l) => l.produit.availability === 'disponible') && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Meubles prêts à livrer</dt>
                    <dd className="whitespace-nowrap font-semibold text-espresso tabular-nums">
                      {formatFcfa(detail.filter((l) => l.produit.availability === 'disponible').reduce((x, l) => x + l.total, 0))}
                    </dd>
                  </div>
                )}
                {reste > 0 && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Acompte sur commande (50&nbsp;%)</dt>
                    <dd className="whitespace-nowrap font-semibold text-espresso tabular-nums">
                      {formatFcfa(detail.filter((l) => l.produit.availability === 'sur-commande').reduce((x, l) => x + l.aujourdhui, 0))}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Livraison</dt>
                  <dd className="whitespace-nowrap font-semibold text-espresso">Incluse dans le prix</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 pt-1">
                  <dt className="font-semibold text-espresso">À payer aujourd’hui</dt>
                  <dd className="whitespace-nowrap text-[15px] font-bold text-ochre tabular-nums">{formatFcfa(aujourdhui)}</dd>
                </div>
                {reste > 0 && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Reste à payer quand il est prêt</dt>
                    <dd className="whitespace-nowrap text-muted tabular-nums">{formatFcfa(reste)}</dd>
                  </div>
                )}
              </dl>
            </aside>
          </div>

          <div className="mt-8 flex flex-col-reverse justify-between gap-3 sm:flex-row">
            {etape === 1 ? (
              <Link
                to="/panier"
                className="inline-flex h-[52px] min-w-[180px] items-center justify-center rounded-[12px] border-[1.5px] border-espresso bg-white px-10 text-[15px] font-semibold text-espresso hover:bg-sand"
              >
                Retour
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setEtape(1)}
                className="inline-flex h-[52px] min-w-[180px] items-center justify-center rounded-[12px] border-[1.5px] border-espresso bg-white px-10 text-[15px] font-semibold text-espresso hover:bg-sand"
              >
                Retour
              </button>
            )}
            <button
              type="submit"
              className="inline-flex h-[52px] items-center justify-center rounded-[12px] bg-ochre px-8 text-[15px] sm:min-w-[260px] font-semibold text-white hover:bg-ochre-hover"
            >
              {etape === 1 ? 'Continuer vers le paiement' : 'Payer maintenant'}
            </button>
          </div>
        </form>
      </section>
      </div>
      {validation && (
        <FenetreValidation
          methode={paymentMethod}
          montant={aujourdhui}
          annuler={() => setValidation(false)}
          valider={() => {
            setValidation(false)
            payer()
          }}
        />
      )}
    </>
  )
}
