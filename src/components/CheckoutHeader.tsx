import { Link } from 'react-router-dom'
import { Check, Lock } from 'lucide-react'
import { Logo } from './Logo'

interface CheckoutHeaderProps {
  currentStep: 1 | 2 | 3
}

const STEPS = [
  { num: 1, label: 'Livraison' },
  { num: 2, label: 'Paiement' },
  { num: 3, label: 'Confirmation' },
] as const

export function CheckoutHeader({ currentStep }: CheckoutHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[#EFE6D8] bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-[80px] max-w-[1160px] items-center justify-between gap-4 px-5 sm:px-8">
        <Link to="/" aria-label="SUNU MEUBLE — Accueil" className="shrink-0">
          <Logo variant="light" />
        </Link>

        {/* Stepper */}
        <ol className="hidden items-center gap-3 md:flex" aria-label="Étapes de commande">
          {STEPS.map((step, idx) => {
            const done = step.num < currentStep
            const active = step.num === currentStep
            return (
              <li key={step.num} className="flex items-center gap-3">
                <span className="inline-flex items-center gap-2 text-[14px]">
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-[13px] font-bold ${
                      done
                        ? 'bg-[#3F7D43] text-white'
                        : active
                          ? 'bg-[#A5601A] text-white'
                          : 'bg-[#EDE3D4] text-[#7A6650]'
                    }`}
                  >
                    {done ? <Check className="h-4 w-4" strokeWidth={2.5} /> : step.num}
                  </span>
                  <span
                    className={
                      active
                        ? 'font-semibold text-[#4B2F13]'
                        : done
                          ? 'font-medium text-[#3F7D43]'
                          : 'text-[#7A6650]'
                    }
                  >
                    {step.label}
                  </span>
                </span>
                {idx < STEPS.length - 1 && (
                  <span className="h-px w-8 bg-[#DDD0BD]" aria-hidden="true" />
                )}
              </li>
            )
          })}
        </ol>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF3EA] px-3.5 py-1.5 text-[13px] font-semibold text-[#3F7D43]">
          <Lock className="h-3.5 w-3.5" />
          Paiement sécurisé
        </span>
      </div>
    </header>
  )
}
