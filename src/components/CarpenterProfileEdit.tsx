import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Camera, Trash2 } from 'lucide-react'
import { DAKAR_NEIGHBORHOODS } from '../data/catalog'

export interface CarpenterProfile {
  avatar: string
  name: string
  workshopName: string
  specialty: string
  neighborhood: string
  address: string
  phone: string
  whatsapp: string
  email: string
  experienceYears: number
  bio: string
}

interface CarpenterProfileEditProps {
  profile: CarpenterProfile
  /** Photo used when the carpenter removes their own. */
  defaultAvatar: string
  onSave: (next: CarpenterProfile) => void
  onCancel: () => void
}

const MAX_PHOTO_BYTES = 5 * 1024 * 1024
const BIO_MAX = 400

const inputClass =
  'h-11 w-full rounded-[10px] border border-[#E6DCCB] bg-white px-3.5 text-[14px] text-[#4B2F13] focus:border-[#A5601A] focus:outline-none'
const labelClass = 'mb-1.5 block text-[13.5px] font-semibold text-[#4B2F13]'

export function CarpenterProfileEdit({
  profile,
  defaultAvatar,
  onSave,
  onCancel,
}: CarpenterProfileEditProps) {
  const [draft, setDraft] = useState<CarpenterProfile>(profile)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  // Object URLs created here and not kept on save are released on unmount.
  const createdUrls = useRef<string[]>([])
  const savedAvatar = useRef(profile.avatar)

  useEffect(() => {
    const urls = createdUrls.current
    return () => {
      urls
        .filter((url) => url !== savedAvatar.current)
        .forEach((url) => URL.revokeObjectURL(url))
    }
  }, [])

  function update<K extends keyof CarpenterProfile>(key: K, value: CarpenterProfile[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }))
  }

  function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setPhotoError('Choisissez une image (JPG, PNG ou WebP).')
      return
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setPhotoError('La photo dépasse 5 Mo. Choisissez une image plus légère.')
      return
    }
    const url = URL.createObjectURL(file)
    createdUrls.current.push(url)
    setPhotoError(null)
    update('avatar', url)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const next: CarpenterProfile = {
      ...draft,
      name: draft.name.trim(),
      workshopName: draft.workshopName.trim(),
      specialty: draft.specialty.trim(),
      address: draft.address.trim(),
      phone: draft.phone.trim(),
      whatsapp: draft.whatsapp.trim(),
      email: draft.email.trim(),
      bio: draft.bio.trim(),
    }
    savedAvatar.current = next.avatar
    onSave(next)
  }

  const hasCustomPhoto = draft.avatar !== defaultAvatar

  return (
    <div>
      <button
        type="button"
        onClick={onCancel}
        className="inline-flex cursor-pointer items-center gap-1.5 text-[13.5px] font-semibold text-[#A5601A] hover:text-[#8E5013]"
      >
        <ArrowLeft className="h-4 w-4" />
        Mon profil
      </button>

      <p className="mt-4 text-[12px] font-bold uppercase tracking-[0.08em] text-[#A5601A]">
        Mon atelier
      </p>
      <h1 className="mt-1 font-display text-[38px] font-bold text-[#4B2F13]">
        Modifier le profil
      </h1>
      <p className="mt-1 text-[14.5px] text-[#7A6650]">
        Ces informations sont visibles par les clients sur votre page atelier.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-6">
        {/* Photo de profil */}
        <section className="rounded-[20px] border border-[#E6DCCB] bg-white p-6 sm:p-8">
          <h2 className="font-sans text-[16px] font-bold text-[#4B2F13]">
            Photo de profil
          </h2>
          <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="relative h-28 w-28 shrink-0">
              <img
                src={draft.avatar}
                alt="Aperçu de la photo de profil"
                className="h-28 w-28 rounded-full border-2 border-[#F3E9DC] object-cover"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Changer la photo"
                className="absolute bottom-0 right-0 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-[#A5601A] text-white hover:bg-[#8E5013]"
              >
                <Camera className="h-4 w-4" />
              </button>
            </div>
            <div>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-[10px] bg-[#4B2F13] px-4 text-[13.5px] font-semibold text-white hover:bg-[#3B240E]"
                >
                  <Camera className="h-4 w-4" />
                  Changer la photo
                </button>
                {hasCustomPhoto && (
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoError(null)
                      update('avatar', defaultAvatar)
                    }}
                    className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#E6DCCB] bg-white px-4 text-[13.5px] font-semibold text-[#9B2C24] hover:border-[#9B2C24]"
                  >
                    <Trash2 className="h-4 w-4" />
                    Retirer
                  </button>
                )}
              </div>
              <p className="mt-2 text-[12.5px] text-[#7A6650]">
                JPG, PNG ou WebP · 5 Mo maximum · une photo nette de vous ou de
                votre atelier.
              </p>
              {photoError && (
                <p role="alert" className="mt-1.5 text-[12.5px] font-semibold text-[#9B2C24]">
                  {photoError}
                </p>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoChange}
                className="hidden"
              />
            </div>
          </div>
        </section>

        {/* Identité et atelier */}
        <section className="space-y-4 rounded-[20px] border border-[#E6DCCB] bg-white p-6 sm:p-8">
          <h2 className="font-sans text-[16px] font-bold text-[#4B2F13]">
            Identité et atelier
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pf-name" className={labelClass}>
                Nom complet
              </label>
              <input
                id="pf-name"
                type="text"
                required
                value={draft.name}
                onChange={(e) => update('name', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="pf-workshop" className={labelClass}>
                Nom de l’atelier
              </label>
              <input
                id="pf-workshop"
                type="text"
                required
                value={draft.workshopName}
                onChange={(e) => update('workshopName', e.target.value)}
                placeholder="Ex. Atelier Seye & Fils"
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label htmlFor="pf-specialty" className={labelClass}>
              Spécialité
            </label>
            <input
              id="pf-specialty"
              type="text"
              required
              value={draft.specialty}
              onChange={(e) => update('specialty', e.target.value)}
              placeholder="Ex. Lits, armoires et portes en bois massif"
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pf-neighborhood" className={labelClass}>
                Quartier
              </label>
              <select
                id="pf-neighborhood"
                value={draft.neighborhood}
                onChange={(e) => update('neighborhood', e.target.value)}
                className={inputClass}
              >
                {!DAKAR_NEIGHBORHOODS.includes(draft.neighborhood) && (
                  <option value={draft.neighborhood}>{draft.neighborhood}</option>
                )}
                {DAKAR_NEIGHBORHOODS.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="pf-experience" className={labelClass}>
                Années d’expérience
              </label>
              <input
                id="pf-experience"
                type="number"
                min={0}
                max={60}
                required
                value={draft.experienceYears}
                onChange={(e) =>
                  update('experienceYears', Math.max(0, Number(e.target.value) || 0))
                }
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label htmlFor="pf-address" className={labelClass}>
              Adresse de l’atelier
            </label>
            <input
              id="pf-address"
              type="text"
              value={draft.address}
              onChange={(e) => update('address', e.target.value)}
              placeholder="Ex. Rue 12, face à la mosquée"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="pf-bio" className={labelClass}>
              Présentation
            </label>
            <textarea
              id="pf-bio"
              rows={4}
              maxLength={BIO_MAX}
              value={draft.bio}
              onChange={(e) => update('bio', e.target.value)}
              placeholder="Présentez votre savoir-faire, vos matériaux et vos finitions."
              className="w-full rounded-[10px] border border-[#E6DCCB] bg-white px-3.5 py-2.5 text-[14px] text-[#4B2F13] focus:border-[#A5601A] focus:outline-none"
            />
            <p className="mt-1 text-right text-[12px] text-[#7A6650]">
              {draft.bio.length}/{BIO_MAX}
            </p>
          </div>
        </section>

        {/* Coordonnées */}
        <section className="space-y-4 rounded-[20px] border border-[#E6DCCB] bg-white p-6 sm:p-8">
          <h2 className="font-sans text-[16px] font-bold text-[#4B2F13]">
            Coordonnées
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pf-phone" className={labelClass}>
                Téléphone
              </label>
              <input
                id="pf-phone"
                type="tel"
                required
                value={draft.phone}
                onChange={(e) => update('phone', e.target.value)}
                placeholder="+221 77 000 00 00"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="pf-whatsapp" className={labelClass}>
                WhatsApp <span className="font-normal text-[#7A6650]">(facultatif)</span>
              </label>
              <input
                id="pf-whatsapp"
                type="tel"
                value={draft.whatsapp}
                onChange={(e) => update('whatsapp', e.target.value)}
                placeholder="+221 77 000 00 00"
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label htmlFor="pf-email" className={labelClass}>
              E-mail <span className="font-normal text-[#7A6650]">(facultatif)</span>
            </label>
            <input
              id="pf-email"
              type="email"
              value={draft.email}
              onChange={(e) => update('email', e.target.value)}
              placeholder="atelier@exemple.sn"
              className={inputClass}
            />
          </div>
          <div className="rounded-[12px] bg-[#F3E9DC] px-4 py-3 text-[13px] text-[#5B452F]">
            Votre numéro sert aussi à recevoir les SMS de commande et vos
            paiements Wave ou Orange Money.
          </div>
        </section>

        <div className="flex flex-col-reverse justify-between gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-12 cursor-pointer items-center justify-center rounded-[10px] border border-[#4B2F13] bg-white px-8 text-[14.5px] font-semibold text-[#4B2F13] hover:bg-[#F3E9DC]"
          >
            Annuler
          </button>
          <button
            type="submit"
            className="inline-flex h-12 cursor-pointer items-center justify-center rounded-[10px] bg-[#A5601A] px-8 text-[14.5px] font-semibold text-white hover:bg-[#8E5013]"
          >
            Enregistrer les modifications
          </button>
        </div>
      </form>
    </div>
  )
}
