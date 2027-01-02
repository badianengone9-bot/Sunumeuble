import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Check, Eye, EyeOff, MessageSquare } from 'lucide-react'
import { formatLocal, toLocalDigits } from '../SenegalPhoneInput'

/* ── Where to go after signing in ──────────────────────────────────────── */

const AUTH_PATHS = [
  '/connexion',
  '/creer-un-compte',
  '/verifier-mon-numero',
  '/mot-de-passe-oublie',
  '/nouveau-mot-de-passe',
]

/** Only a path inside the site, and never one of the account pages themselves. */
function safeReturn(value: string | null): string | null {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return null
  return AUTH_PATHS.some((p) => value === p || value.startsWith(`${p}?`)) ? null : value
}

/**
 * The page the client was going to (« retour ») and whether they came from
 * « Commander » or « Payer » (« achat »). Both travel from page to page.
 */
export function useAuthTarget() {
  const [params] = useSearchParams()
  const retour = safeReturn(params.get('retour'))
  const achat = params.get('achat') === '1'
  const destination = retour ?? '/mon-compte'
  /** An account page, keeping the target. */
  function link(path: string) {
    const next = new URLSearchParams()
    if (retour) next.set('retour', retour)
    if (achat) next.set('achat', '1')
    const qs = next.toString()
    return qs ? `${path}?${qs}` : path
  }
  return { retour, achat, destination, link }
}

/* ── Styles shared by all the account pages ────────────────────────────── */

export const labelClass = 'mb-2 block text-[13px] font-semibold text-[#4B2F13]'
export const inputClass =
  'h-12 w-full rounded-[10px] border border-[#E6DCCB] bg-white px-4 text-[14px] text-[#4B2F13] placeholder:text-[#9A8873] focus:border-[#A5601A] focus:outline-none'
export const primaryButtonClass =
  'inline-flex h-[52px] w-full cursor-pointer items-center justify-center rounded-[12px] bg-[#A5601A] text-[15px] font-semibold text-white transition-colors hover:bg-[#8E5013] disabled:cursor-wait disabled:opacity-70'
export const linkButtonClass =
  'cursor-pointer text-[15px] font-semibold text-[#A5601A] hover:underline'

export const PHONE_PATTERN = /^7\d{8}$/

/* ── Page layout ───────────────────────────────────────────────────────── */

export function AuthShell({
  eyebrow,
  title,
  subtitle,
  children,
  below,
}: {
  eyebrow: string
  title: string
  subtitle: string
  children: ReactNode
  /** Under the card (notes). */
  below?: ReactNode
}) {
  const navigate = useNavigate()
  return (
    <section className="mx-auto max-w-[624px] px-5 pb-24 pt-12 sm:px-8">
      <button
        type="button"
        onClick={() => {
          // Back where the client came from; the home page when this is the first page.
          if ((window.history.state?.idx ?? 0) > 0) navigate(-1)
          else navigate('/')
        }}
        className="inline-flex cursor-pointer items-center gap-1.5 text-[15px] font-semibold text-[#A5601A] hover:text-[#8E5013]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Retour
      </button>

      <p className="mt-6 text-[13px] font-semibold uppercase text-[#A5601A]">
        {eyebrow}
      </p>
      <h1 className="mt-2.5 font-display text-[34px] font-bold leading-tight text-[#4B2F13] sm:text-[40px]">
        {title}
      </h1>
      <p className="mt-2.5 text-[16px] leading-[1.5] text-[#7A6650] sm:text-[17px]">{subtitle}</p>

      <div className="mt-6 space-y-5 rounded-[20px] border border-[#E8DCCB] bg-white p-6 sm:px-10 sm:py-9">
        {children}
      </div>
      {below}
    </section>
  )
}

export function PasswordNote() {
  return (
    <div className="mt-6 rounded-[12px] bg-[#F3E9DC] px-4 py-3.5 text-[14px] leading-[1.5] text-[#4B2F13]">
      Ne partagez jamais votre mot de passe, même avec l’équipe SUNU MEUBLE.
    </div>
  )
}

/* ── Fields ────────────────────────────────────────────────────────────── */

export function FieldError({ id, children }: { id: string; children?: ReactNode }) {
  if (!children) return null
  return (
    <p id={id} role="alert" className="mt-1.5 text-[12.5px] font-semibold text-[#B23A2B]">
      {children}
    </p>
  )
}

export function Field({
  id,
  label,
  error,
  children,
}: {
  id: string
  label: string
  error?: string | null
  children: ReactNode
}) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {children}
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  )
}

/** The phone number is shown as « 77 000 00 00 » and kept as 9 digits. */
export function PhoneInput({
  id,
  digits,
  onChange,
  invalid,
}: {
  id: string
  digits: string
  onChange: (digits: string) => void
  invalid?: boolean
}) {
  return (
    <input
      id={id}
      type="tel"
      inputMode="numeric"
      autoComplete="tel-national"
      value={formatLocal(digits)}
      onChange={(e) => onChange(toLocalDigits(e.target.value))}
      placeholder="Ex. : 77 000 00 00"
      aria-invalid={invalid || undefined}
      aria-describedby={invalid ? `${id}-error` : undefined}
      className={`${inputClass} tabular-nums ${invalid ? 'border-[#B23A2B] focus:border-[#B23A2B]' : ''}`}
    />
  )
}

export function PasswordInput({
  id,
  value,
  onChange,
  invalid,
  autoComplete,
  placeholder,
}: {
  id: string
  value: string
  onChange: (value: string) => void
  invalid?: boolean
  autoComplete: 'current-password' | 'new-password'
  placeholder?: string
}) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative">
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? '••••••••'}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? `${id}-error` : undefined}
        className={`${inputClass} pr-12 ${invalid ? 'border-[#B23A2B] focus:border-[#B23A2B]' : ''}`}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
        aria-pressed={visible}
        className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[#7A6650] hover:text-[#4B2F13]"
      >
        {visible ? <EyeOff className="h-[20px] w-[20px]" /> : <Eye className="h-[20px] w-[20px]" />}
      </button>
    </div>
  )
}

/** Case à cocher ocre (« Se souvenir de moi »). */
export function CheckBox({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 text-[14px] font-medium text-[#4B2F13]">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span className="flex h-5 w-5 items-center justify-center rounded-[5px] border border-[#D9C6AC] bg-white text-white peer-checked:border-[#A5601A] peer-checked:bg-[#A5601A] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#A5601A]">
        {checked && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
      </span>
      {children}
    </label>
  )
}

/* ── « Continuer avec Google » and the « ou » separator ───────────────── */

export function GoogleButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-[52px] w-full cursor-pointer items-center justify-center gap-3.5 rounded-[12px] border-[1.5px] border-[#D9C6AC] bg-white text-[16px] font-semibold text-[#2A1A0B] transition-colors hover:bg-[#FBF8F3]"
    >
      <svg width="22" height="22" viewBox="0 0 48 48" aria-hidden="true">
        <path
          fill="#EA4335"
          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
        />
        <path
          fill="#4285F4"
          d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
        />
        <path
          fill="#FBBC05"
          d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
        />
        <path
          fill="#34A853"
          d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
        />
      </svg>
      Continuer avec Google
    </button>
  )
}

export function OrDivider() {
  return (
    <div className="flex items-center gap-4 text-[14px] text-[#7A6650]" aria-hidden="true">
      <span className="h-px flex-1 bg-[#E4D6C2]" />
      ou
      <span className="h-px flex-1 bg-[#E4D6C2]" />
    </div>
  )
}

/* ── The 4-digit code ──────────────────────────────────────────────────── */

export function CodeInput({
  value,
  onChange,
  invalid,
  describedBy,
  autoFocus,
}: {
  value: string
  onChange: (value: string) => void
  invalid?: boolean
  describedBy?: string
  autoFocus?: boolean
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([])
  const digits = Array.from({ length: 4 }, (_, i) => value[i] ?? '')

  function setAt(index: number, raw: string) {
    const clean = raw.replace(/\D/g, '')
    if (!clean) return
    // Typed (1 digit) or pasted (several): fill from this box onwards.
    const next = digits.slice()
    for (let k = 0; k < clean.length && index + k < 4; k++) next[index + k] = clean[k]
    onChange(next.join('').slice(0, 4))
    refs.current[Math.min(index + clean.length, 3)]?.focus()
  }

  return (
    <div className="flex gap-3 sm:gap-4" role="group" aria-label="Code à 4 chiffres">
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el
          }}
          type="text"
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          autoFocus={autoFocus && i === 0}
          maxLength={4}
          value={d}
          aria-label={`Chiffre ${i + 1} sur 4`}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? describedBy : undefined}
          onChange={(e) => {
            if (e.target.value === '') {
              const next = digits.slice()
              next[i] = ''
              onChange(next.join('').replace(/\s/g, ''))
            } else setAt(i, e.target.value)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Backspace' && !d && i > 0) {
              e.preventDefault()
              const next = digits.slice()
              next[i - 1] = ''
              onChange(next.join(''))
              refs.current[i - 1]?.focus()
            }
          }}
          onFocus={(e) => e.target.select()}
          className={`h-14 w-[52px] rounded-[10px] border-[1.5px] bg-white text-center text-[24px] font-bold text-[#4B2F13] focus:outline-none ${
            invalid ? 'border-[#B23A2B]' : 'border-[#E6DCCB] focus:border-[#A5601A]'
          }`}
        />
      ))}
    </div>
  )
}

/* ── The simulated SMS, as a notification at the top of the page ──────── */

export function SmsPopup({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  if (!visible) return null
  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4 sm:inset-x-auto sm:right-6 sm:top-[92px] sm:px-0">
      <div
        role="status"
        className="pointer-events-auto flex w-full max-w-[571px] items-center gap-3.5 rounded-[14px] bg-[#2A1A0B] px-4 py-3 sm:w-auto shadow-[0_8px_24px_rgba(42,26,11,0.35)]"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#4F7A45] text-white">
          <MessageSquare className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold text-[#FAF6EF]">
            SMS · SUNU MEUBLE · maintenant
          </p>
          <p className="mt-0.5 text-[13.5px] leading-snug text-[#F3E6D0]">
            Votre code de vérification est 4827. Ne le partagez avec personne.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer la notification"
          className="shrink-0 cursor-pointer rounded-full px-2 py-1 text-[18px] leading-none text-[#F3E6D0] hover:text-white"
        >
          ×
        </button>
      </div>
    </div>
  )
}

/** The SMS arrives when the page opens (and again on « Renvoyer »), then fades after a while. */
export function useSmsPopup() {
  const [visible, setVisible] = useState(false)
  const [sentAt, setSentAt] = useState(0)

  useEffect(() => {
    // A short delay, like a real SMS.
    const show = window.setTimeout(() => setVisible(true), 600)
    const hide = window.setTimeout(() => setVisible(false), 600 + 9000)
    return () => {
      window.clearTimeout(show)
      window.clearTimeout(hide)
    }
  }, [sentAt])

  return { visible, resend: () => setSentAt((n) => n + 1), close: () => setVisible(false) }
}

/** « Renvoyer un code dans 00:30 » then a button. */
export function ResendTimer({ onResend }: { onResend: () => void }) {
  const [seconds, setSeconds] = useState(30)

  useEffect(() => {
    if (seconds <= 0) return
    const id = window.setTimeout(() => setSeconds((s) => s - 1), 1000)
    return () => window.clearTimeout(id)
  }, [seconds])

  if (seconds > 0) {
    return (
      <p className="text-[13px] text-[#7A6650]">
        Renvoyer un code dans 00:{String(seconds).padStart(2, '0')}
      </p>
    )
  }
  return (
    <button
      type="button"
      onClick={() => {
        setSeconds(30)
        onResend()
      }}
      className={linkButtonClass}
    >
      Renvoyer un code
    </button>
  )
}

/** A link styled like the other small links of the forms. */
export function SmallLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className={linkButtonClass}>
      {children}
    </Link>
  )
}
