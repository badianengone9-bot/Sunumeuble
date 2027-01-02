import { useEffect, useRef } from 'react'
import { Smartphone } from 'lucide-react'
import { formatFcfa } from '../data/catalog'

/** Fenêtre « Validez le paiement sur votre téléphone » (maquette Wave / Orange Money). Démonstration : validé au bout de 4 s. */
export function FenetreValidation({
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

