import { Link } from 'react-router-dom'

interface OrderStateNoticeProps {
  orderId: string
  title: string
  message: string
  /** False while the order is only a quote request: it has no tracking page yet. */
  showTracking?: boolean
}

/** Shown when a page is opened for an order whose status does not allow it. */
export function OrderStateNotice({ orderId, title, message, showTracking = true }: OrderStateNoticeProps) {
  return (
    <section className="mx-auto max-w-[600px] px-5 py-24 text-center">
      <h1 className="font-display text-[30px] font-bold text-[#4B2F13]">{title}</h1>
      <p className="mt-3 text-[15px] text-[#6B543E]">{message}</p>
      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
        {showTracking && (
          <Link
            to={`/mes-commandes/${orderId}`}
            className="inline-flex h-11 items-center justify-center rounded-[10px] bg-[#A5601A] px-6 text-[14px] font-semibold text-white hover:bg-[#8E5013]"
          >
            Suivre ma commande
          </Link>
        )}
        <Link
          to="/mes-commandes"
          className={`inline-flex h-11 items-center justify-center rounded-[10px] px-6 text-[14px] font-semibold ${
            showTracking
              ? 'border border-[#4B2F13] bg-white text-[#4B2F13] hover:bg-[#F3E9DC]'
              : 'bg-[#A5601A] text-white hover:bg-[#8E5013]'
          }`}
        >
          Mes commandes
        </Link>
      </div>
    </section>
  )
}
