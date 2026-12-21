import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'

/* Shared styles of the back office (same palette as the public site). */

export const card = 'rounded-[18px] border border-[#E6DCCB] bg-white'

export const btnPrimary =
  'inline-flex h-12 cursor-pointer items-center justify-center rounded-[12px] bg-[#A5601A] px-6 text-[15px] font-semibold text-white transition-colors hover:bg-[#8E5013] disabled:cursor-not-allowed disabled:opacity-60'

export const btnOutline =
  'inline-flex h-12 cursor-pointer items-center justify-center rounded-[12px] border-[1.5px] border-[#4B2F13] bg-white px-6 text-[15px] font-semibold text-[#4B2F13] transition-colors hover:bg-[#F3E9DC] disabled:cursor-not-allowed disabled:opacity-60'

export const btnSmall =
  'inline-flex h-9 cursor-pointer items-center justify-center rounded-[8px] bg-[#A5601A] px-4 text-[14px] font-semibold text-white transition-colors hover:bg-[#8E5013]'

export const inputClass =
  'h-12 w-full rounded-[10px] border border-[#E6DCCB] bg-white px-4 text-[15px] text-[#2A1A0B] outline-none transition-colors placeholder:text-[#A8987F] focus:border-[#A5601A] focus:ring-2 focus:ring-[#A5601A]/15'

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="text-[13px] font-semibold uppercase tracking-[0.04em] text-[#A5601A]">
      {children}
    </p>
  )
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  back,
}: {
  eyebrow: ReactNode
  title: ReactNode
  subtitle?: ReactNode
  back?: { to: string; label: string }
}) {
  return (
    <header>
      {back && (
        <Link
          to={back.to}
          className="mb-7 inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#A5601A] hover:text-[#8E5013]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {back.label}
        </Link>
      )}
      <Eyebrow>{eyebrow}</Eyebrow>
      <h1 className="mt-2 text-[34px] font-bold leading-tight text-[#4B2F13] sm:text-[42px]">
        {title}
      </h1>
      {subtitle && <p className="mt-2 text-[16px] text-[#7A6650]">{subtitle}</p>}
    </header>
  )
}

type Tone = 'white' | 'green' | 'orange' | 'red'

const TONES: Record<Tone, { box: string; value: string }> = {
  white: { box: 'border-[#E6DCCB] bg-white', value: 'text-[#4B2F13]' },
  green: { box: 'border-[#D9E6D3] bg-[#EEF4EC]', value: 'text-[#3F7D43]' },
  orange: { box: 'border-[#EFDCC6] bg-[#FBF3EA]', value: 'text-[#4B2F13]' },
  red: { box: 'border-[#F0D3CE] bg-[#FBEDEB]', value: 'text-[#B23A2B]' },
}

export function StatCard({
  label,
  value,
  sub,
  tone = 'white',
  serif = false,
}: {
  label: string
  value: ReactNode
  sub: ReactNode
  tone?: Tone
  serif?: boolean
}) {
  const t = TONES[tone]
  return (
    <div className={`rounded-[18px] border px-5 py-5 ${t.box}`}>
      <p className="text-[14px] text-[#7A6650]">{label}</p>
      <p
        className={`mt-2 whitespace-nowrap text-[24px] font-bold leading-none tabular-nums sm:text-[26px] xl:text-[24px] ${t.value} ${
          serif ? 'font-display' : 'font-sans'
        }`}
      >
        {value}
      </p>
      <p className="mt-3 text-[13.5px] leading-snug text-[#7A6650]">{sub}</p>
    </div>
  )
}

export type PillTone = 'red' | 'orange' | 'green' | 'beige' | 'grey'

const PILL: Record<PillTone, string> = {
  red: 'bg-[#FBE4E1] text-[#B23A2B]',
  orange: 'bg-[#FBEBD9] text-[#A5601A]',
  green: 'bg-[#E8F0E4] text-[#3F7D43]',
  beige: 'bg-[#F3E9DC] text-[#4B2F13]',
  grey: 'bg-[#EEE8E1] text-[#5C4A38]',
}

export function Pill({ tone, children }: { tone: PillTone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-3 py-1 text-[13.5px] font-semibold ${PILL[tone]}`}
    >
      {children}
    </span>
  )
}

export function ViewLink({ to, label = 'Voir' }: { to: string; label?: string }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-1 whitespace-nowrap text-[15px] font-semibold text-[#A5601A] hover:text-[#8E5013]"
    >
      {label}
      <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </Link>
  )
}

/** Table wrapper: beige header row, rounded border, horizontal scroll on small screens. */
export function DataTable({
  head,
  children,
  minWidth = 860,
}: {
  head: string[]
  children: ReactNode
  minWidth?: number
}) {
  return (
    <div className="overflow-x-auto rounded-[18px] border border-[#E6DCCB] bg-white">
      <table className="w-full border-collapse text-left" style={{ minWidth }}>
        <thead>
          <tr className="bg-[#F4ECE2]">
            {head.map((h, i) => (
              <th
                key={i}
                scope="col"
                className="px-5 py-4 text-[14px] font-semibold text-[#7A6650] first:pl-7"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&>tr]:border-t [&>tr]:border-[#EFE6D8] [&_td]:px-5 [&_td]:py-4 [&_td:first-child]:pl-7">
          {children}
        </tbody>
      </table>
    </div>
  )
}

export function Thumb({ src, alt = '' }: { src: string; alt?: string }) {
  return <img src={src} alt={alt} className="h-11 w-11 shrink-0 rounded-[8px] object-cover" />
}

export function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`h-10 cursor-pointer whitespace-nowrap rounded-full px-5 text-[14.5px] font-semibold transition-colors ${
        active
          ? 'bg-[#4B2F13] text-white'
          : 'border border-[#E6DCCB] bg-white text-[#4B2F13] hover:bg-[#F3E9DC]'
      }`}
    >
      {children}
    </button>
  )
}

export function InfoNote({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-[16px] bg-[#F3E9DC] px-6 py-4 text-[15px] leading-relaxed text-[#4B2F13] ${className}`}
    >
      {children}
    </div>
  )
}

/** Label / value line used in detail cards. */
export function Row({
  label,
  value,
  strong = false,
}: {
  label: ReactNode
  value: ReactNode
  strong?: boolean
}) {
  return (
    <div className="flex items-start justify-between gap-6 py-2">
      <dt className={strong ? 'text-[17px] font-semibold text-[#4B2F13]' : 'text-[15px] text-[#7A6650]'}>
        {label}
      </dt>
      <dd className="text-right text-[15px] font-semibold text-[#2A1A0B] sm:whitespace-nowrap">{value}</dd>
    </div>
  )
}

export function CardTitle({ children }: { children: ReactNode }) {
  return <h2 className="font-sans text-[20px] font-semibold text-[#4B2F13]">{children}</h2>
}
