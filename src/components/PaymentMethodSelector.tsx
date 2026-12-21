import waveLogo from '../assets/images/logo-wave.jpg'
import orangeMoneyLogo from '../assets/images/logo-orange-money.png'

interface PaymentMethodSelectorProps {
  value: 'Wave' | 'Orange Money'
  onChange: (value: 'Wave' | 'Orange Money') => void
}

export function PaymentMethodSelector({
  value,
  onChange,
}: PaymentMethodSelectorProps) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {/* Wave */}
      <button
        type="button"
        onClick={() => onChange('Wave')}
        className={`flex cursor-pointer items-center justify-between rounded-[14px] border p-4 text-left transition-all ${
          value === 'Wave'
            ? 'border-[#A5601A] bg-[#FCF8F2] ring-1 ring-[#A5601A]'
            : 'border-[#E6DCCB] bg-white hover:border-[#C9822A]'
        }`}
      >
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-[#1DC3FF] shadow-xs">
            <img src={waveLogo} alt="" className="h-full w-full object-cover" />
          </span>
          <div>
            <p className="text-[14.5px] font-bold text-[#4B2F13]">Wave</p>
            <p className="text-[12.5px] text-[#7A6650]">Paiement mobile</p>
          </div>
        </div>
        <span
          className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
            value === 'Wave' ? 'border-[#A5601A]' : 'border-[#CFC1AE]'
          }`}
        >
          {value === 'Wave' && (
            <span className="h-2.5 w-2.5 rounded-full bg-[#A5601A]" />
          )}
        </span>
      </button>

      {/* Orange Money */}
      <button
        type="button"
        onClick={() => onChange('Orange Money')}
        className={`flex cursor-pointer items-center justify-between rounded-[14px] border p-4 text-left transition-all ${
          value === 'Orange Money'
            ? 'border-[#A5601A] bg-[#FCF8F2] ring-1 ring-[#A5601A]'
            : 'border-[#E6DCCB] bg-white hover:border-[#C9822A]'
        }`}
      >
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-white border border-[#EFE6D8] shadow-xs">
            <img src={orangeMoneyLogo} alt="" className="h-full w-full object-contain" />
          </span>
          <div>
            <p className="text-[14.5px] font-bold text-[#4B2F13]">
              Orange Money
            </p>
            <p className="text-[12.5px] text-[#7A6650]">Paiement mobile</p>
          </div>
        </div>
        <span
          className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
            value === 'Orange Money' ? 'border-[#A5601A]' : 'border-[#CFC1AE]'
          }`}
        >
          {value === 'Orange Money' && (
            <span className="h-2.5 w-2.5 rounded-full bg-[#A5601A]" />
          )}
        </span>
      </button>
    </div>
  )
}
