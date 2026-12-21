import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Camera, CheckCircle2 } from 'lucide-react'
import { useOrders } from '../context/OrdersContext'
import { useMyOrders } from '../context/useMyOrders'
import { toStoredPhoto } from '../components/PhotoUploader'

const REASONS = [
  'Je n’ai pas reçu mon meuble',
  'Le meuble est abîmé',
  'Le meuble ne ressemble pas à la photo',
  'Autre problème',
]

export function ReportProblemPage() {
  const { orderId } = useParams()
  const { reportProblem } = useOrders()
  const orders = useMyOrders()
  const order = orders.find((o) => o.id === orderId)

  const [reason, setReason] = useState(REASONS[1])
  const [details, setDetails] = useState('')
  const [preview, setPreview] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  if (!order) {
    return (
      <section className="mx-auto max-w-[600px] px-5 py-24 text-center">
        <h1 className="font-display text-[30px] font-bold text-[#4B2F13]">
          Commande introuvable
        </h1>
        <Link
          to="/mes-commandes"
          className="mt-6 inline-flex h-11 items-center justify-center rounded-[10px] bg-[#A5601A] px-6 text-[14px] font-semibold text-white"
        >
          Mes commandes
        </Link>
      </section>
    )
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    // Kept as a small data URL so the SUNU MEUBLE team sees it in the back office.
    try {
      setPreview(await toStoredPhoto(file))
    } catch {
      setPreview(URL.createObjectURL(file))
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!order) return
    reportProblem(
      order.id,
      `${reason}${details ? ` — ${details}` : ''}`,
      preview?.startsWith('data:') ? preview : undefined,
    )
    setSent(true)
  }

  return (
    <section className="mx-auto max-w-[780px] px-5 pb-20 pt-9 sm:px-8">
      <Link
        to={`/mes-commandes/${order.id}`}
        className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#A5601A] hover:text-[#8E5013]"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour au suivi
      </Link>

      <p className="mt-5 text-[12px] font-bold uppercase tracking-[0.08em] text-[#A5601A]">
        Commande n° {order.id}
      </p>
      <h1 className="mt-1.5 font-display text-[38px] font-bold leading-tight text-[#4B2F13] sm:text-[44px]">
        Signaler un problème
      </h1>
      <p className="mt-2 text-[15px] text-[#6B543E]">
        Dites-nous ce qui ne va pas. Votre argent reste bloqué tant que le
        problème n’est pas réglé.
      </p>

      {sent ? (
        <div className="mt-8 rounded-[20px] border border-[#E6DCCB] bg-white p-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#EAF3EA] text-[#3F7D43]">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h2 className="mt-4 font-display text-[28px] font-bold text-[#4B2F13]">
            Signalement envoyé
          </h2>
          <p className="mx-auto mt-2 max-w-[440px] text-[14.5px] text-[#6B543E]">
            Le paiement de votre commande n° {order.id} reste bloqué pendant que
            l’équipe SUNU MEUBLE étudie votre demande. Réponse sous 48 h.
          </p>
          <Link
            to="/mes-commandes"
            className="mt-6 inline-flex h-11 items-center justify-center rounded-[10px] bg-[#A5601A] px-7 text-[14px] font-semibold text-white hover:bg-[#8E5013]"
          >
            Retour à Mes commandes
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <div className="mt-8 space-y-6 rounded-[20px] border border-[#E6DCCB] bg-white p-6 sm:p-8">
            <div>
              <h2 className="font-sans text-[17px] font-bold text-[#4B2F13]">
                Quel est le problème ?
              </h2>
              <div className="mt-3.5 space-y-2.5">
                {REASONS.map((option) => {
                  const selected = reason === option
                  return (
                    <label
                      key={option}
                      className={`flex cursor-pointer items-center gap-3 rounded-[12px] border px-4 py-3.5 text-[14px] transition-colors ${
                        selected
                          ? 'border-[#A5601A] bg-[#FCF6EC] font-semibold text-[#4B2F13]'
                          : 'border-[#E6DCCB] bg-white text-[#4B2F13] hover:border-[#C9822A]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="reason"
                        value={option}
                        checked={selected}
                        onChange={() => setReason(option)}
                        className="h-4 w-4 accent-[#A5601A]"
                      />
                      {option}
                    </label>
                  )
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="prob-details"
                className="mb-1.5 block text-[13.5px] font-semibold text-[#4B2F13]"
              >
                Expliquez en quelques mots
              </label>
              <input
                id="prob-details"
                type="text"
                required
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Un pied du meuble est cassé à la livraison."
                className="h-11 w-full rounded-[10px] border border-[#E6DCCB] px-3.5 text-[14px] text-[#4B2F13] placeholder:text-[#9D8A74] focus:border-[#A5601A] focus:outline-none"
              />
            </div>

            <div>
              <p className="mb-1.5 text-[13.5px] font-semibold text-[#4B2F13]">
                Photo du problème
              </p>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-[12px] border-2 border-dashed border-[#DFC7A9] bg-[#FCF9F4] py-5 text-center transition-colors hover:border-[#A5601A]">
                {preview ? (
                  <img
                    src={preview}
                    alt="Aperçu du problème"
                    className="max-h-44 rounded-[10px] object-cover"
                  />
                ) : (
                  <span className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-[#A5601A]">
                    <Camera className="h-4 w-4" />
                    Ajouter une photo
                  </span>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFile}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="rounded-[12px] bg-[#EAF3EA] px-4 py-3 text-[13px] leading-relaxed text-[#2F6133]">
              Le menuisier n’est pas payé pendant que SUNU MEUBLE étudie votre
              signalement. Nous vous répondons sous 48 h.
            </div>
          </div>

          <div className="mt-7 flex flex-col-reverse justify-between gap-3 sm:flex-row">
            <Link
              to={`/mes-commandes/${order.id}`}
              className="inline-flex h-12 items-center justify-center rounded-[10px] border border-[#4B2F13] bg-white px-9 text-[14.5px] font-semibold text-[#4B2F13] hover:bg-[#F3E9DC]"
            >
              Annuler
            </Link>
            <button
              type="submit"
              className="inline-flex h-12 cursor-pointer items-center justify-center rounded-[10px] bg-[#A5601A] px-9 text-[14.5px] font-semibold text-white hover:bg-[#8E5013]"
            >
              Envoyer le signalement
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
