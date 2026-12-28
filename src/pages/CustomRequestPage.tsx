import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, Plus, Rotate3d } from 'lucide-react'
import {
  DAKAR_NEIGHBORHOODS,
  SALON_SUR_MESURE_IMAGE,
} from '../data/catalog'
import { useOrders } from '../context/OrdersContext'
import { lireCreation, oublierCreation } from '../data/configurateur'
import { useArtisans } from '../context/PublicationsContext'

export function CustomRequestPage() {
  const { addOrder } = useOrders()
  const [searchParams] = useSearchParams()
  const ARTISANS = useArtisans()
  const requestedArtisan = ARTISANS.find(
    (a) => a.id === searchParams.get('artisan'),
  )
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1)
  // Une création du studio 3D arrive avec son image et tous les choix du client.
  const [creation3D] = useState(() => lireCreation())
  const [previewUrl, setPreviewUrl] = useState<string | null>(creation3D?.photo || null)
  const [message, setMessage] = useState(creation3D?.message ?? '')
  const [selectedArtisanId, setSelectedArtisanId] = useState(
    requestedArtisan?.id ?? ARTISANS[0].id,
  )
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [neighborhood, setNeighborhood] = useState('')

  const selectedArtisan =
    ARTISANS.find((a) => a.id === selectedArtisanId) ?? ARTISANS[0]

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setPreviewUrl(URL.createObjectURL(file))
  }

  function handleSubmitRequest(e: React.FormEvent) {
    e.preventDefault()
    addOrder({
      title: 'Meuble sur mesure',
      artisanId: selectedArtisan.id,
      artisanName: selectedArtisan.name,
      artisanLocation: selectedArtisan.shortLocation,
      artisanRating: selectedArtisan.rating,
      artisanReviews: selectedArtisan.reviewCount,
      artisanAvatar: selectedArtisan.avatar,
      city: selectedArtisan.city,
      totalPriceFcfa: null,
      paidAmountFcfa: 0,
      paymentMethod: 'Sur devis',
      status: 'devis-en-attente',
      type: 'sur-mesure',
      image: previewUrl ?? SALON_SUR_MESURE_IMAGE,
      customerMessage:
        message.trim() || 'Pouvez-vous fabriquer ce meuble sur mesure ?',
      deliveryAddress: {
        fullName: fullName.trim() || 'Client',
        phone: phone.trim() || '77 000 00 01',
        neighborhood: neighborhood || 'Mermoz, Dakar',
        landmark: '',
      },
    })
    oublierCreation()
    setStep(4)
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }

  if (step === 4) {
    return (
      <section className="mx-auto max-w-[680px] px-5 pb-24 pt-16 text-center sm:px-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#EAF3EA] text-[#3F7D43]">
          <Check className="h-7 w-7" strokeWidth={2.5} />
        </div>

        <p className="mt-5 text-[12px] font-bold uppercase tracking-[0.09em] text-[#A5601A]">
          Merci pour votre confiance
        </p>
        <h1 className="mt-2 font-display text-[38px] font-bold leading-tight text-[#4B2F13] sm:text-[44px]">
          Votre projet prend vie.
        </h1>
        <p className="mx-auto mt-3 max-w-[460px] text-[15px] leading-relaxed text-[#6B543E]">
          {selectedArtisan.name} a reçu votre demande. Vous recevrez son devis
          dans « Mes commandes ».
        </p>

        <div className="mt-8 rounded-[20px] border border-[#E6DCCB] bg-white p-7 text-left">
          <h2 className="font-sans text-[17px] font-bold text-[#4B2F13]">
            Et maintenant ?
          </h2>
          <ol className="mt-4 space-y-3.5 text-[14.5px] text-[#5E4A36]">
            {[
              'L’artisan étudie votre idée.',
              'Vous acceptez le devis et payez un acompte de 50 %.',
              'Le menuisier fabrique et vous livre votre meuble.',
            ].map((text, idx) => (
              <li key={text} className="flex items-center gap-3.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F6E7D1] text-[13px] font-bold text-[#A5601A]">
                  {idx + 1}
                </span>
                {text}
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-8 flex flex-col justify-between gap-3 sm:flex-row">
          <Link
            to="/realisations"
            className="inline-flex h-12 items-center justify-center rounded-[10px] border border-[#4B2F13] bg-white px-8 text-[14.5px] font-semibold text-[#4B2F13] hover:bg-[#F3E9DC]"
          >
            Retour au catalogue
          </Link>
          <Link
            to="/mes-commandes"
            className="inline-flex h-12 items-center justify-center rounded-[10px] bg-[#A5601A] px-9 text-[14.5px] font-semibold text-white hover:bg-[#8E5013]"
          >
            Suivre ma demande
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-[740px] px-5 pb-20 pt-9 sm:px-8">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#A5601A] hover:text-[#8E5013]"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour
      </Link>

      <p className="mt-5 text-[12px] font-bold uppercase tracking-[0.08em] text-[#A5601A]">
        Votre idée, son savoir-faire
      </p>
      <h1 className="mt-1.5 font-display text-[38px] font-bold leading-tight text-[#4B2F13] sm:text-[44px]">
        Un meuble à votre mesure
      </h1>
      <p className="mt-2 text-[15px] text-[#6B543E]">
        Le menuisier choisi vous enverra un devis sur SUNU MEUBLE.
      </p>

      {/* Stepper */}
      <ol className="mt-6 flex flex-wrap items-center gap-3 text-[13.5px]">
        {(
          [
            { num: 1, label: 'Photo' },
            { num: 2, label: 'Menuisier' },
            { num: 3, label: 'Coordonnées' },
          ] as const
        ).map((s, idx) => {
          const done = s.num < step
          const active = s.num === step
          return (
            <li key={s.num} className="flex items-center gap-3">
              <span className="inline-flex items-center gap-2">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-[12.5px] font-bold ${
                    done || active
                      ? 'bg-[#A5601A] text-white'
                      : 'bg-[#EDE3D4] text-[#7A6650]'
                  }`}
                >
                  {done ? <Check className="h-4 w-4" strokeWidth={2.5} /> : s.num}
                </span>
                <span
                  className={
                    active
                      ? 'font-semibold text-[#4B2F13]'
                      : 'text-[#7A6650]'
                  }
                >
                  {s.label}
                </span>
              </span>
              {idx < 2 && (
                <span
                  className={`h-px w-8 ${done ? 'bg-[#A5601A]' : 'bg-[#DDD0BD]'}`}
                  aria-hidden="true"
                />
              )}
            </li>
          )
        })}
      </ol>

      {/* Step Content */}
      <form
        onSubmit={
          step === 3
            ? handleSubmitRequest
            : (e) => {
                e.preventDefault()
                setStep((prev) => (prev + 1) as 1 | 2 | 3)
              }
        }
      >
        <div className="mt-7 rounded-[20px] border border-[#E6DCCB] bg-white p-6 sm:p-8">
          {step === 1 && (
            <div className="space-y-5">
              <h2 className="font-sans text-[19px] font-bold text-[#4B2F13]">
                Montrez le meuble que vous voulez
              </h2>

              <label className="flex min-h-[210px] cursor-pointer flex-col items-center justify-center rounded-[16px] border-2 border-dashed border-[#D79F62] bg-[#F7ECDC] p-6 text-center transition-colors hover:border-[#A5601A]">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Aperçu du meuble"
                    className="max-h-56 rounded-[12px] object-cover"
                  />
                ) : (
                  <>
                    <Plus className="h-8 w-8 text-[#A5601A]" strokeWidth={1.8} />
                    <p className="mt-2.5 text-[15px] font-bold text-[#A5601A]">
                      Ajouter une photo
                    </p>
                    <p className="mt-1 text-[13px] text-[#7A6650]">
                      Depuis votre téléphone ou votre ordinateur
                    </p>
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>

              <Link
                to="/creer-mon-meuble"
                className="flex items-center gap-2 rounded-[12px] border border-[#E6DCCB] bg-[#F7F1E8] px-4 py-3 text-[14px] font-semibold text-[#4B2F13] hover:border-[#C9822A]"
              >
                <Rotate3d className="h-5 w-5 text-[#A5601A]" />
                {creation3D ? 'Modifier mon meuble dans le studio 3D' : 'Pas de photo ? Créez votre meuble en 3D'}
                <ArrowRight className="ml-auto h-4 w-4 text-[#A5601A]" />
              </Link>

              <div>
                <label
                  htmlFor="cr-msg"
                  className="mb-1.5 block text-[13.5px] font-semibold text-[#4B2F13]"
                >
                  Un message pour le menuisier (facultatif)
                </label>
                <textarea
                  id="cr-msg"
                  rows={creation3D ? 4 : 2}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Ex. : Pouvez-vous fabriquer ce meuble ? Je le voudrais en 160 × 200 cm."
                  className="w-full resize-none rounded-[10px] border border-[#E6DCCB] px-3.5 py-2.5 text-[14px] leading-relaxed text-[#4B2F13] placeholder:text-[#9D8A74] focus:border-[#A5601A] focus:outline-none"
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="font-sans text-[19px] font-bold text-[#4B2F13]">
                Choisissez le menuisier
              </h2>

              {ARTISANS.map((artisan) => {
                const active = selectedArtisanId === artisan.id
                return (
                  <div
                    key={artisan.id}
                    onClick={() => setSelectedArtisanId(artisan.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        setSelectedArtisanId(artisan.id)
                      }
                    }}
                    className={`cursor-pointer rounded-[16px] border p-5 transition-colors ${
                      active
                        ? 'border-[#A5601A] bg-[#FCF8F2] ring-1 ring-[#A5601A]'
                        : 'border-[#E6DCCB] bg-white hover:border-[#C9822A]'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <img
                        src={artisan.avatar}
                        alt={artisan.name}
                        className="h-16 w-16 shrink-0 rounded-full object-cover"
                      />
                      <div>
                        <p className="text-[16px] font-bold text-[#4B2F13]">
                          {artisan.name}
                        </p>
                        <p className="mt-0.5 text-[13.5px] text-[#7A6650]">
                          {artisan.workshop}
                        </p>
                      </div>
                    </div>
                    <Link
                      to={`/menuisiers/${artisan.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="mt-3.5 inline-flex items-center gap-1 text-[13.5px] font-semibold text-[#A5601A] hover:underline"
                    >
                      Voir le profil
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                )
              })}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <h2 className="font-sans text-[19px] font-bold text-[#4B2F13]">
                Comment le menuisier peut vous joindre ?
              </h2>

              <div>
                <label
                  htmlFor="cr-name"
                  className="mb-1.5 block text-[13.5px] font-semibold text-[#4B2F13]"
                >
                  Votre nom
                </label>
                <input
                  id="cr-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ex. : Votre nom complet"
                  className="h-11 w-full rounded-[10px] border border-[#E6DCCB] px-3.5 text-[14px] text-[#4B2F13] placeholder:text-[#9D8A74] focus:border-[#A5601A] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="cr-phone"
                  className="mb-1.5 block text-[13.5px] font-semibold text-[#4B2F13]"
                >
                  Numéro de téléphone (+221)
                </label>
                <input
                  id="cr-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Ex. : 77 000 00 01"
                  className="h-11 w-full rounded-[10px] border border-[#E6DCCB] px-3.5 text-[14px] text-[#4B2F13] placeholder:text-[#9D8A74] focus:border-[#A5601A] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="cr-nb"
                  className="mb-1.5 block text-[13.5px] font-semibold text-[#4B2F13]"
                >
                  Votre quartier
                </label>
                <select
                  id="cr-nb"
                  required
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  className="h-11 w-full rounded-[10px] border border-[#E6DCCB] bg-white px-3.5 text-[14px] text-[#4B2F13] focus:border-[#A5601A] focus:outline-none"
                >
                  <option value="">Choisir votre quartier</option>
                  {DAKAR_NEIGHBORHOODS.map((nb) => (
                    <option key={nb} value={nb}>
                      {nb}
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-[12px] bg-[#F3E9DC] px-4 py-3 text-[13px] text-[#5B452F]">
                Vos coordonnées restent privées : elles servent uniquement à la
                livraison.
              </div>
            </div>
          )}
        </div>

        {/* Bottom nav buttons */}
        <div className="mt-7 flex flex-col-reverse justify-between gap-3 sm:flex-row">
          {step === 1 ? (
            <Link
              to="/"
              className="inline-flex h-12 min-w-[180px] items-center justify-center rounded-[10px] border border-[#4B2F13] bg-white px-7 text-[14.5px] font-semibold text-[#4B2F13] hover:bg-[#F3E9DC]"
            >
              Annuler
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setStep((prev) => (prev - 1) as 1 | 2 | 3)}
              className="inline-flex h-12 min-w-[180px] cursor-pointer items-center justify-center rounded-[10px] border border-[#4B2F13] bg-white px-7 text-[14.5px] font-semibold text-[#4B2F13] hover:bg-[#F3E9DC]"
            >
              Retour
            </button>
          )}

          <button
            type="submit"
            className="inline-flex h-12 min-w-[200px] cursor-pointer items-center justify-center rounded-[10px] bg-[#A5601A] px-8 text-[14.5px] font-semibold text-white hover:bg-[#8E5013]"
          >
            {step === 3 ? 'Envoyer ma demande' : 'Continuer'}
          </button>
        </div>
      </form>
    </section>
  )
}
