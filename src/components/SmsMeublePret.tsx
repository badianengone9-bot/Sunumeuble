import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { X } from 'lucide-react'
import { useOrders } from '../context/OrdersContext'
import { formatFcfa } from '../data/catalog'

const DEJA_PREVENU = 'sunu-sms-meuble-pret'

function lirePrevenus(): string[] {
  try {
    return JSON.parse(window.localStorage.getItem(DEJA_PREVENU) ?? '[]') as string[]
  } catch {
    return []
  }
}

/**
 * Maquette « Pop-up · SMS · prêt » : quand le menuisier clique sur « Mon meuble est prêt »,
 * le client reçoit un SMS qui l'invite à payer le reste. Simulé ici par une notification, une fois par meuble.
 */
export function SmsMeublePret() {
  const { orders } = useOrders()
  const [prevenus, setPrevenus] = useState<string[]>(lirePrevenus)
  const pret = orders.find((o) => o.status === 'prete-payer-reste' && !prevenus.includes(o.id))

  function vu(id: string) {
    const liste = [...prevenus, id]
    setPrevenus(liste)
    try {
      window.localStorage.setItem(DEJA_PREVENU, JSON.stringify(liste))
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    if (!pret) return
    const t = window.setTimeout(() => vu(pret.id), 12000)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pret?.id])

  if (!pret) return null
  const reste = (pret.totalPriceFcfa ?? 0) - pret.paidAmountFcfa
  const meuble = pret.title.replace(' · sur commande', '').toLowerCase()

  return (
    <div className="fixed inset-x-3 top-3 z-[70] sm:inset-x-auto sm:right-6 sm:top-[92px] sm:w-[380px]" role="status" aria-live="polite">
      <div className="relative rounded-[14px] bg-[#2A1A0B] px-4 py-3 shadow-[0_10px_30px_rgba(42,26,11,0.35)]">
        <button
          type="button"
          onClick={() => vu(pret.id)}
          aria-label="Fermer le SMS"
          className="absolute right-2 top-2 rounded-full p-1 text-[#CDBBA2] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
        <Link to={`/commande/${pret.id}/payer-reste`} onClick={() => vu(pret.id)} className="block pr-6">
          <p className="flex items-center gap-2 text-[12px] font-semibold text-[#F3E6D0]">
            <span className="flex h-5 w-5 items-center justify-center rounded-[5px] bg-ochre text-[11px] font-bold text-white">S</span>
            SUNU MEUBLE · SMS
            <span className="ml-auto font-normal text-[#B8A68C]">maintenant</span>
          </p>
          <p className="mt-1.5 text-[13.5px] leading-snug text-[#FAF6EF]">
            Votre {meuble} est prêt(e) ! Payez le reste ({formatFcfa(reste)}) pour être livré.
          </p>
          <p className="mt-1 text-[12px] font-semibold text-[#E0A352]">Touchez pour ouvrir</p>
        </Link>
      </div>
    </div>
  )
}
