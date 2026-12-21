import { Star } from 'lucide-react'
import type { Artisan, ArtisanReview } from '../types'

function Stars({ value, size = 'h-4 w-4' }: { value: number; size?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`Note : ${value} sur 5`} role="img">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          aria-hidden="true"
          className={`${size} ${
            i <= Math.round(value) ? 'fill-[#C8822B] text-[#C8822B]' : 'fill-none text-[#E6DCCB]'
          }`}
        />
      ))}
    </span>
  )
}

/** « Avis des clients » on a carpenter's profile. */
export function ArtisanReviews({ artisan, reviews }: { artisan: Artisan; reviews: ArtisanReview[] }) {
  return (
    <div className="mt-8 border-t border-[#EFE6D8] pt-8" id="avis">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <h3 className="font-display text-[26px] font-bold text-[#4B2F13]">Avis des clients</h3>
        {reviews.length > 0 && (
          <div className="flex items-center gap-3">
            <span className="text-[32px] font-bold leading-none text-[#4B2F13] tabular-nums">
              {artisan.rating}
            </span>
            <div>
              <Stars value={artisan.rating} />
              <p className="mt-0.5 text-[13px] text-[#7A6650]">
                {reviews.length} avis
              </p>
            </div>
          </div>
        )}
      </div>

      {reviews.length === 0 ? (
        <p className="mt-4 rounded-[14px] bg-[#FBF8F3] px-5 py-4 text-[14px] text-[#7A6650]">
          Pas encore d’avis. Les avis sont publiés par les clients après la livraison.
        </p>
      ) : (
        <ul className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {reviews.map((review) => (
            <li
              key={review.id}
              className="flex flex-col rounded-[16px] border border-[#E6DCCB] bg-[#FBF8F3] p-5"
            >
              <div className="flex items-center justify-between gap-3">
                <Stars value={review.rating} />
                <span className="inline-flex items-center rounded-full bg-[#EEF4EC] px-2.5 py-0.5 text-[12px] font-semibold text-[#4F7A45]">
                  ✓ Achat vérifié
                </span>
              </div>
              {review.comment && (
                <p className="mt-3 text-[14.5px] leading-relaxed text-[#4B2F13]">
                  « {review.comment} »
                </p>
              )}
              <p className="mt-auto pt-3 text-[13px] text-[#7A6650]">
                <span className="font-semibold text-[#4B2F13]">{review.clientName}</span> ·{' '}
                {review.furniture} · {review.date}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
