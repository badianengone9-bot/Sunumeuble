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
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-[#1DC3FF] shadow-xs">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <ellipse cx="12" cy="13.5" rx="7" ry="8" fill="#111827" />
              <ellipse cx="12" cy="14.5" rx="4.5" ry="5.5" fill="#FFFFFF" />
              <circle cx="10.2" cy="9.6" r="1" fill="#FFFFFF" />
              <circle cx="13.8" cy="9.6" r="1" fill="#FFFFFF" />
              <path d="M10.5 11.2L12 12.6L13.5 11.2H10.5Z" fill="#F59E0B" />
            </svg>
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
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-white border border-[#EFE6D8] shadow-xs">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M6 16L11 11M11 11H6.5M11 11V15.5"
                stroke="#111827"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M18 8L13 13M13 13H17.5M13 13V8.5"
                stroke="#FF6600"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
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
