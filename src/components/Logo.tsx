interface LogoProps {
  variant?: 'light' | 'dark'
  className?: string
}

export function Logo({ variant = 'light', className = '' }: LogoProps) {
  const isDark = variant === 'dark'
  const primaryFill = isDark ? '#F3E9DC' : '#4B2F13'
  const accentFill = '#C9822A'
  const sunuTextColor = isDark ? 'text-[#FBF8F3]' : 'text-[#4B2F13]'
  const meubleTextColor = isDark ? 'text-[#C9822A]' : 'text-[#C9822A]'

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width="38"
        height="38"
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Top-left accent semicircle (flat right, curved left) */}
        <path
          d="M12.5 2C6.7 2 2 6.7 2 12.5C2 18.3 6.7 23 12.5 23V2Z"
          fill={accentFill}
        />
        {/* Top-right leaf shape */}
        <path
          d="M14.5 2H26.5C32.85 2 38 7.15 38 13.5H26C19.65 13.5 14.5 8.35 14.5 2Z"
          fill={primaryFill}
        />
        {/* Bottom-right semicircle (flat left, curved right) */}
        <path
          d="M27.5 17V38C33.3 38 38 33.3 38 27.5C38 21.7 33.3 17 27.5 17Z"
          fill={primaryFill}
        />
        {/* Bottom-left leaf shape */}
        <path
          d="M2 26.5H14C20.35 26.5 25.5 31.65 25.5 38H13.5C7.15 38 2 32.85 2 26.5Z"
          fill={primaryFill}
        />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className={`font-display text-[17px] font-bold tracking-[0.06em] ${sunuTextColor}`}
        >
          SUNU
        </span>
        <span
          className={`mt-0.5 font-display text-[11px] font-semibold tracking-[0.14em] ${meubleTextColor}`}
        >
          MEUBLE
        </span>
      </span>
    </span>
  )
}
