import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Star } from 'lucide-react'
import { useOrders } from '../context/OrdersContext'
import { useMyOrders } from '../context/useMyOrders'
import { OrderStateNotice } from '../components/OrderStateNotice'
import { Toast } from '../components/Toast'
import { formatDayShort } from '../utils/dates'

const RATING_LABELS = ['', 'Très décevant', 'Décevant', 'Correct', 'Très bien', 'Excellent']
const COMMENT_MAX = 500

/** C08 · Laisser un avis — reached from a delivered order. */
export function ReviewPage() {
  const { orderId } = useParams()
  const navigate = useNavigate()
  const { addReview } = useOrders()
  const orders = useMyOrders()
  const order = orders.find((o) => o.id === orderId)

  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [comment, setComment] = useState('')
  const [error, setError] = useState<string | null>(null)
  // True right after "Publier mon avis": the form stays visible under the pop-up.
  const [published, setPublished] = useState(false)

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

  if (order.status !== 'livree') {
    return (
      <OrderStateNotice
        orderId={order.id}
        title="Pas encore d’avis possible"
        message="Vous pourrez donner votre avis dès que vous aurez reçu votre meuble."
      />
    )
  }

  if (order.review && !published) {
    return (
      <OrderStateNotice
        orderId={order.id}
        title="Avis déjà publié"
        message={`Vous avez déjà noté ${order.artisanName} ${order.review.rating}/5 pour cette commande. Merci !`}
      />
    )
  }

  function goBack() {
    // "← Retour": previous page, or the order tracking when opened directly.
    if (window.history.state?.idx > 0) navigate(-1)
    else navigate(`/mes-commandes/${order!.id}`)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!order || published) return
    if (!rating) {
      setError('Choisissez une note avant de publier votre avis.')
      return
    }
    // Saved with the orders in localStorage, so it cannot be published twice.
    addReview(order.id, { rating, comment: comment.trim() })
    setPublished(true)
  }

  const shown = hover || rating

  return (
    <section className="mx-auto max-w-[720px] px-5 pb-24 pt-10 sm:px-0">
      <button
        type="button"
        onClick={goBack}
        className="inline-flex cursor-pointer items-center gap-1.5 text-[15px] font-semibold text-[#A5601A] hover:text-[#8E5013]"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour
      </button>

      <div className="mt-6">
        <p className="text-[13px] font-semibold uppercase text-[#A5601A]">
          Livraison confirmée
        </p>
        <h1 className="mt-2.5 font-display text-[36px] font-bold leading-tight text-[#4B2F13] sm:text-[44px]">
          Votre avis sur la commande
        </h1>
        <p className="mt-2.5 text-[17px] leading-[1.5] text-[#7A6650]">
          Votre avis aide les autres clients à choisir un menuisier de confiance.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-6">
        <div className="flex flex-col gap-[18px] rounded-[20px] border border-[#EFE3D2] bg-white p-6 sm:p-8">
          {/* Meuble */}
          <div className="flex items-center gap-3.5">
            {order.image && (
              <img
                src={order.image}
                alt={order.title}
                className="h-[60px] w-[72px] shrink-0 rounded-[12px] object-cover"
              />
            )}
            <div>
              <p className="text-[16px] font-semibold text-[#2A1A0B]">{order.title}</p>
              <p className="mt-1 text-[13px] text-[#7A6650]">
                {order.artisanName}
                {order.deliveredAt && ` · livré le ${formatDayShort(order.deliveredAt)}`}
              </p>
            </div>
          </div>

          <div className="h-px w-full bg-[#EFE3D2]" />

          {/* Note */}
          <div>
            <p id="review-rating-label" className="text-[16px] font-semibold text-[#4B2F13]">
              Votre note
            </p>
            <div className="mt-[18px] flex flex-wrap items-center gap-4">
              <div
                role="radiogroup"
                aria-labelledby="review-rating-label"
                className="flex items-center gap-2"
                onMouseLeave={() => setHover(0)}
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={rating === n}
                    aria-label={`${n} sur 5 · ${RATING_LABELS[n]}`}
                    onClick={() => {
                      setRating(n)
                      setError(null)
                    }}
                    onMouseEnter={() => setHover(n)}
                    className="cursor-pointer rounded-md transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-[#A5601A]"
                  >
                    <Star
                      className={`h-9 w-9 ${
                        n <= shown
                          ? 'fill-[#C8822B] text-[#C8822B]'
                          : 'fill-transparent text-[#C8822B]'
                      }`}
                      strokeWidth={1.6}
                    />
                  </button>
                ))}
              </div>
              {shown > 0 && (
                <span className="text-[14px] font-semibold text-[#A5601A]">
                  {RATING_LABELS[shown]}
                </span>
              )}
            </div>
            {error && (
              <p role="alert" className="mt-2 text-[13px] font-semibold text-[#B23A2B]">
                {error}
              </p>
            )}
          </div>

          {/* Commentaire */}
          <div>
            <label
              htmlFor="review-comment"
              className="block text-[13px] font-semibold text-[#4B2F13]"
            >
              Votre commentaire (facultatif)
            </label>
            <input
              id="review-comment"
              type="text"
              maxLength={COMMENT_MAX}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Lit livré à la date prévue, finition très propre."
              className="mt-2 h-12 w-full rounded-[10px] border border-[#E6DCCB] bg-white px-4 text-[14px] text-[#4B2F13] placeholder:text-[#7A6650] focus:border-[#A5601A] focus:outline-none"
            />
          </div>

          <div className="rounded-[12px] bg-[#EEF4EC] px-4 py-3.5 text-[14px] text-[#2F5A28]">
            Votre avis sera publié avec la mention « Achat vérifié ».
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse justify-between gap-3 sm:flex-row">
          <Link
            to="/mes-commandes"
            className="inline-flex h-[52px] min-w-[180px] items-center justify-center rounded-[12px] border-[1.5px] border-[#4B2F13] bg-white px-8 text-[15px] font-semibold text-[#4B2F13] hover:bg-[#F3E9DC]"
          >
            Plus tard
          </Link>
          <button
            type="submit"
            disabled={published}
            className="inline-flex h-[52px] min-w-[180px] cursor-pointer items-center justify-center rounded-[12px] bg-[#A5601A] px-8 text-[15px] font-semibold text-white hover:bg-[#8E5013] disabled:cursor-default disabled:hover:bg-[#A5601A]"
          >
            Publier mon avis
          </button>
        </div>
      </form>

      {published && (
        <Toast
          message="Avis publié, merci !"
          duration={2000}
          onDone={() => navigate('/mes-commandes', { replace: true })}
        />
      )}
    </section>
  )
}
