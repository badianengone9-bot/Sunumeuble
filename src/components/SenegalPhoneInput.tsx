/** Keeps the 9 local digits of a Senegalese number, from typed or pasted text. */
export function toLocalDigits(raw: string): string {
  let digits = raw.replace(/\D/g, '')
  // Pasted with the country code (+221 / 00221): drop it.
  if (digits.startsWith('00221')) digits = digits.slice(5)
  else if (digits.startsWith('221') && digits.length > 9) digits = digits.slice(3)
  return digits.slice(0, 9)
}

/** "777899565" → "77 789 95 65" (also formats partial input). */
export function formatLocal(digits: string): string {
  const parts = [digits.slice(0, 2), digits.slice(2, 5), digits.slice(5, 7), digits.slice(7, 9)]
  return parts.filter(Boolean).join(' ')
}

/** "777899565" → "+221 77 789 95 65" */
export function formatSenegalPhone(digits: string): string {
  return `+221 ${formatLocal(digits)}`
}

interface SenegalPhoneInputProps {
  id: string
  /** The 9 local digits, without spaces or country code. */
  digits: string
  onChange: (digits: string) => void
  required?: boolean
}

export function SenegalPhoneInput({ id, digits, onChange, required }: SenegalPhoneInputProps) {
  return (
    <div className="flex h-11 w-full overflow-hidden rounded-[10px] border border-[#E6DCCB] bg-white focus-within:border-[#A5601A]">
      <span className="flex items-center border-r border-[#E6DCCB] bg-[#FBF8F3] px-3.5 text-[14px] font-semibold text-[#4B2F13]">
        +221
      </span>
      <input
        id={id}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        required={required}
        value={formatLocal(digits)}
        onChange={(e) => onChange(toLocalDigits(e.target.value))}
        placeholder="77 789 95 65"
        // 9 digits, starting with 7 (Senegalese mobile numbers).
        pattern="7\d \d{3} \d{2} \d{2}"
        title="Numéro au format +221 77 789 95 65"
        className="min-w-0 flex-1 px-3.5 text-[14px] tabular-nums text-[#4B2F13] focus:outline-none"
      />
    </div>
  )
}
