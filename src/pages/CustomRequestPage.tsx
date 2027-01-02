import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, Plus } from 'lucide-react'
import { useOrders } from '../context/OrdersContext'
import { lireCreation, oublierCreation } from '../data/configurateur'
import { useArtisans } from '../context/PublicationsContext'
import { PhoneInput, inputClass } from '../components/client/ClientAuthUI'
import { formatSenegalPhone } from '../components/SenegalPhoneInput'
import type { Artisan } from '../types'

type Etape = 1 | 2 | 3 | 'recap' | 'envoyee'

/** Réduit la photo (800 px) pour qu'elle reste dans la demande après un rechargement. */
function photoReduite(fichier: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(fichier)
    const img = new Image()
    img.onload = () => {
      const echelle = Math.min(1, 800 / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * echelle)
      c.height = Math.round(img.height * echelle)
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      resolve(c.toDataURL('image/jpeg', 0.82))
    }
    img.onerror = reject
    img.src = url
  })
}

const carte = 'rounded-[20px] border border-[#EADFCF] bg-white p-6 sm:p-9'
const boutonSecondaire =
  'inline-flex h-[52px] items-center justify-center rounded-[12px] border-[1.5px] border-espresso bg-white px-8 text-[15px] font-semibold text-espresso hover:bg-sand sm:min-w-[256px]'
const boutonPrincipal =
  'inline-flex h-[52px] items-center justify-center rounded-[12px] bg-ochre px-8 text-[15px] font-semibold text-white hover:bg-ochre-hover sm:min-w-[256px]'

function CarteMenuisier({ a, choisi, choisir }: { a: Artisan; choisi?: boolean; choisir?: () => void }) {
  const contenu = (
    <>
      <div className="flex items-center gap-4">
        <img src={a.avatar} alt="" className="h-16 w-16 shrink-0 rounded-full object-cover" />
        <div>
          <p className="text-[17px] font-semibold text-espresso">{a.name}</p>
          <p className="mt-0.5 text-[13px] text-muted">Atelier · {a.shortLocation.includes(',') ? a.shortLocation : `${a.shortLocation}, Dakar`}</p>
        </div>
      </div>
      <Link
        to={`/menuisiers/${a.id}`}
        onClick={(e) => e.stopPropagation()}
        className="mt-4 inline-flex items-center gap-1 text-[13px] font-semibold text-ochre hover:underline"
      >
        Voir le profil <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </>
  )
  if (!choisir) return <div className="rounded-[14px] border border-[#EADFCF] bg-white p-5">{contenu}</div>
  return (
    <div
      role="radio"
      aria-checked={choisi}
      tabIndex={0}
      onClick={choisir}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          choisir()
        }
      }}
      className={`cursor-pointer rounded-[14px] border bg-white p-5 transition-colors ${
        choisi ? 'border-[1.5px] border-ochre' : 'border-[#EADFCF] hover:border-[#C9822A]'
      }`}
    >
      {contenu}
    </div>
  )
}

/** Demande sur mesure (maquette V2 · C15, C15b, C15c, C17, C18). */
export function CustomRequestPage() {
  const { addOrder } = useOrders()
  const [searchParams] = useSearchParams()
  const artisans = useArtisans()
  const demande = artisans.find((a) => a.id === searchParams.get('artisan'))

  const [etape, setEtape] = useState<Etape>(1)
  // Une création du studio 3D arrive avec son image et tous les choix du client.
  const [creation3D] = useState(() => lireCreation())
  const [photo, setPhoto] = useState<string | null>(creation3D?.photo || null)
  const [nomPhoto, setNomPhoto] = useState(creation3D ? 'Création du studio 3D' : '')
  const [message, setMessage] = useState(creation3D?.message ?? '')
  const [artisanId, setArtisanId] = useState(demande?.id ?? artisans[0].id)
  const [nom, setNom] = useState('')
  const [tel, setTel] = useState('')
  const [erreur, setErreur] = useState<string | null>(null)

  const artisan = artisans.find((a) => a.id === artisanId) ?? artisans[0]

  function haut() {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }

  function aller(e: Etape) {
    setErreur(null)
    setEtape(e)
    haut()
  }

  async function choisirPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (!/^image\//.test(f.type)) {
      setErreur('Choisissez une image (JPG ou PNG).')
      return
    }
    try {
      setPhoto(await photoReduite(f))
      setNomPhoto(f.name)
      setErreur(null)
    } catch {
      setErreur('Cette photo ne s’ouvre pas. Essayez une autre.')
    }
  }

  function continuer(e: React.FormEvent) {
    e.preventDefault()
    if (etape === 1) {
      if (!photo) return setErreur('Ajoutez la photo du meuble que vous voulez.')
      return aller(2)
    }
    if (etape === 2) return aller(3)
    if (etape === 3) {
      if (nom.trim().length < 2) return setErreur('Indiquez votre nom.')
      if (tel.length !== 9) return setErreur('Le numéro doit avoir 9 chiffres.')
      return aller('recap')
    }
  }

  function envoyer() {
    addOrder({
      title: 'Meuble sur mesure',
      artisanId: artisan.id,
      artisanName: artisan.name,
      artisanLocation: artisan.shortLocation,
      artisanRating: artisan.rating,
      artisanReviews: artisan.reviewCount,
      artisanAvatar: artisan.avatar,
      city: artisan.city,
      totalPriceFcfa: null,
      paidAmountFcfa: 0,
      paymentMethod: 'Sur devis',
      status: 'devis-en-attente',
      type: 'sur-mesure',
      image: photo ?? undefined,
      customerMessage: message.trim() || 'Pouvez-vous fabriquer ce meuble ?',
      deliveryAddress: { fullName: nom.trim(), phone: formatSenegalPhone(tel), neighborhood: '', landmark: '' },
    })
    oublierCreation()
    aller('envoyee')
  }

  const champPhoto = (
    <input type="file" accept="image/png,image/jpeg,image/webp" onChange={choisirPhoto} className="sr-only" />
  )

  if (etape === 'envoyee') {
    return (
      <div className="bg-[#FAF6F0]">
        <section className="mx-auto max-w-[720px] px-5 pb-24 pt-10 text-center sm:px-0">
          <span className="mx-auto flex h-[88px] w-[88px] items-center justify-center rounded-full bg-[#EAF1E7] text-[#3F7D43]">
            <Check className="h-9 w-9" strokeWidth={2.5} />
          </span>
          <p className="mt-6 text-[13px] font-semibold uppercase tracking-[0.04em] text-ochre">Merci pour votre confiance</p>
          <h1 className="mt-3 font-display text-[38px] font-bold leading-tight text-espresso sm:text-[44px]">Votre projet prend vie.</h1>
          <p className="mx-auto mt-4 max-w-[580px] text-[16px] leading-relaxed text-muted">
            {artisan.name} a reçu votre demande. Vous recevrez son devis dans « Mes commandes ».
          </p>
          <div className="mt-6 rounded-[16px] border border-[#EADFCF] bg-white p-7 text-left">
            <h2 className="font-sans text-[18px] font-semibold text-espresso">Et maintenant ?</h2>
            <ol className="mt-4 space-y-4 text-[15px] text-espresso">
              {[
                'L’artisan étudie votre idée.',
                'Vous acceptez le devis et payez un acompte de 50 %.',
                'Le menuisier fabrique et vous livre votre meuble.',
              ].map((t, i) => (
                <li key={t} className="flex items-center gap-3.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F6E7D1] text-[13px] font-semibold text-ochre">
                    {i + 1}
                  </span>
                  {t}
                </li>
              ))}
            </ol>
          </div>
          <div className="mt-6 flex flex-col-reverse justify-between gap-3 sm:flex-row">
            <Link to="/realisations" className={boutonSecondaire}>
              Retour au catalogue
            </Link>
            <Link to={`/menuisiers/${artisan.id}`} className={boutonPrincipal}>
              Voir le profil de l’artisan
            </Link>
          </div>
        </section>
      </div>
    )
  }

  if (etape === 'recap') {
    const modifier = (e: Etape) => (
      <button type="button" onClick={() => aller(e)} className="text-[13px] font-semibold text-ochre hover:text-ochre-hover">
        Modifier
      </button>
    )
    return (
      <div className="bg-[#FAF6F0]">
        <section className="mx-auto max-w-[720px] px-5 pb-20 pt-9 sm:px-0">
          <button type="button" onClick={() => aller(3)} className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-ochre hover:text-ochre-hover">
            <ArrowLeft className="h-4 w-4" /> Retour
          </button>
          <p className="mt-6 text-[13px] font-semibold uppercase tracking-[0.04em] text-ochre">Avant l’envoi</p>
          <h1 className="mt-2 font-display text-[38px] font-bold leading-tight text-espresso sm:text-[44px]">Tout est prêt ?</h1>
          <p className="mt-3 text-[17px] text-muted">Relisez votre demande avant de l’envoyer.</p>

          <div className={`mt-7 ${carte}`}>
            <div className="flex items-center justify-between">
              <h2 className="font-sans text-[18px] font-semibold text-espresso">Votre projet</h2>
              {modifier(1)}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-5 rounded-[14px] border border-[#EADFCF] p-3">
              {photo && <img src={photo} alt="Votre photo" className="h-[168px] w-[220px] rounded-[10px] object-cover" />}
              <div>
                <p className="text-[15px] font-semibold text-[#3F7D43]">Photo ajoutée</p>
                {nomPhoto && <p className="mt-1 text-[13px] text-muted">{nomPhoto}</p>}
                <label className="mt-1 inline-block cursor-pointer text-[13px] font-semibold text-ochre hover:text-ochre-hover">
                  Changer la photo
                  {champPhoto}
                </label>
              </div>
            </div>
            {message.trim() && (
              <p className="mt-5 text-[15px] font-semibold text-muted">Votre message : « {message.trim()} »</p>
            )}

            <div className="mt-6 flex items-center justify-between border-t border-[#EFE6D8] pt-6">
              <h2 className="font-sans text-[18px] font-semibold text-espresso">Menuisier choisi</h2>
              {modifier(2)}
            </div>
            <div className="mt-4">
              <CarteMenuisier a={artisan} />
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-[#EFE6D8] pt-6">
              <h2 className="font-sans text-[18px] font-semibold text-espresso">Vos coordonnées</h2>
              {modifier(3)}
            </div>
            <p className="mt-3 text-[16px] text-muted">
              {nom.trim()} · {formatSenegalPhone(tel)}
            </p>
          </div>

          <p className="mt-5 rounded-[12px] bg-[#F3E9DC] px-4 py-3 text-[14px] text-espresso">
            Le menuisier va vous envoyer un prix. Vous payez seulement si vous êtes d’accord.
          </p>
          <div className="mt-5 flex flex-col-reverse justify-between gap-3 sm:flex-row">
            <button type="button" onClick={() => aller(1)} className={boutonSecondaire}>
              Modifier ma demande
            </button>
            <button type="button" onClick={envoyer} className={boutonPrincipal}>
              Envoyer ma demande
            </button>
          </div>
        </section>
      </div>
    )
  }

  const etapes = [
    { n: 1, nom: 'Photo' },
    { n: 2, nom: 'Menuisier' },
    { n: 3, nom: 'Coordonnées' },
  ] as const

  return (
    <div className="bg-[#FAF6F0]">
      <section className="mx-auto max-w-[720px] px-5 pb-20 pt-9 sm:px-0">
        {etape === 1 ? (
          <Link to="/" className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-ochre hover:text-ochre-hover">
            <ArrowLeft className="h-4 w-4" /> Retour
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => aller((etape - 1) as 1 | 2)}
            className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-ochre hover:text-ochre-hover"
          >
            <ArrowLeft className="h-4 w-4" /> Retour
          </button>
        )}
        <p className="mt-6 text-[13px] font-semibold uppercase tracking-[0.04em] text-ochre">Votre idée, son savoir-faire</p>
        <h1 className="mt-2 font-display text-[38px] font-bold leading-tight text-espresso sm:text-[44px]">Un meuble à votre mesure</h1>
        <p className="mt-3 text-[17px] text-muted">Le menuisier choisi vous enverra un devis sur SUNU MEUBLE.</p>

        <ol className="mt-7 flex items-center gap-3 text-[15px]" aria-label="Étapes de la demande">
          {etapes.map((s, i) => {
            const fait = s.n < etape
            const actif = s.n === etape
            return (
              <li key={s.n} className="flex items-center gap-3">
                <span className="inline-flex items-center gap-2">
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-[13px] font-semibold ${
                      fait || actif ? 'bg-ochre text-white' : 'bg-[#F3E6D6] text-ochre'
                    }`}
                  >
                    {fait ? <Check className="h-4 w-4" strokeWidth={2.5} /> : s.n}
                  </span>
                  <span className={`${actif ? 'font-semibold text-espresso' : 'text-muted'} ${actif ? '' : 'hidden sm:inline'}`}>{s.nom}</span>
                </span>
                {i < 2 && <span className={`h-0.5 w-8 sm:w-12 ${fait ? 'bg-ochre' : 'bg-[#E3D8C8]'}`} aria-hidden />}
              </li>
            )
          })}
        </ol>

        <form onSubmit={continuer} noValidate>
          <div className={`mt-6 ${carte}`}>
            {etape === 1 && (
              <div className="space-y-6">
                <h2 className="font-sans text-[20px] font-semibold text-espresso">Montrez le meuble que vous voulez</h2>
                <label className="flex min-h-[196px] cursor-pointer flex-col items-center justify-center rounded-[14px] border-2 border-dashed border-[#D79F62] bg-[#F3E6D2] p-5 text-center transition-colors hover:border-ochre">
                  {photo ? (
                    <>
                      <img src={photo} alt="Votre photo" className="max-h-56 rounded-[10px] object-cover" />
                      <span className="mt-3 text-[13px] font-semibold text-ochre">Changer la photo</span>
                    </>
                  ) : (
                    <>
                      <Plus className="h-8 w-8 text-ochre" strokeWidth={1.6} />
                      <span className="mt-2.5 text-[16px] font-semibold text-ochre">Ajouter une photo</span>
                      <span className="mt-1 text-[13px] text-muted">Depuis votre téléphone ou votre ordinateur</span>
                    </>
                  )}
                  {champPhoto}
                </label>
                <div>
                  <label htmlFor="cr-msg" className="mb-2 block text-[13.5px] font-semibold text-espresso">
                    Un message pour le menuisier (facultatif)
                  </label>
                  <textarea
                    id="cr-msg"
                    rows={creation3D ? 4 : 1}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Ex. : Pouvez-vous fabriquer ce meuble ? Je le voudrais en 160 × 200 cm."
                    className={`${inputClass} h-auto min-h-12 resize-y py-3 leading-relaxed`}
                  />
                </div>
              </div>
            )}

            {etape === 2 && (
              <div role="radiogroup" aria-label="Choisissez le menuisier" className="space-y-4">
                <h2 className="font-sans text-[20px] font-semibold text-espresso">Choisissez le menuisier</h2>
                {artisans.map((a) => (
                  <CarteMenuisier key={a.id} a={a} choisi={a.id === artisanId} choisir={() => setArtisanId(a.id)} />
                ))}
              </div>
            )}

            {etape === 3 && (
              <div className="space-y-6">
                <h2 className="font-sans text-[20px] font-semibold text-espresso">Comment le menuisier peut vous joindre ?</h2>
                <div>
                  <label htmlFor="cr-nom" className="mb-2 block text-[13.5px] font-semibold text-espresso">
                    Votre nom
                  </label>
                  <input
                    id="cr-nom"
                    autoComplete="name"
                    value={nom}
                    onChange={(e) => setNom(e.target.value)}
                    placeholder="Ex. : Votre nom complet"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="cr-tel" className="mb-2 block text-[13.5px] font-semibold text-espresso">
                    Numéro de téléphone (+221)
                  </label>
                  <PhoneInput id="cr-tel" digits={tel} onChange={setTel} />
                </div>
                <p className="rounded-[10px] bg-[#F3E9DC] px-4 py-3 text-[14px] text-espresso">
                  Vos coordonnées restent privées : elles servent uniquement à la livraison.
                </p>
              </div>
            )}

            {erreur && (
              <p role="alert" className="mt-4 text-[14px] font-semibold text-[#B3261E]">
                {erreur}
              </p>
            )}
          </div>

          <div className="mt-6 flex flex-col-reverse justify-between gap-3 sm:flex-row">
            {etape === 1 ? (
              <Link to="/" className={boutonSecondaire}>
                Annuler
              </Link>
            ) : (
              <button type="button" onClick={() => aller((etape - 1) as 1 | 2)} className={boutonSecondaire}>
                Retour
              </button>
            )}
            <button type="submit" className={boutonPrincipal}>
              Continuer
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
