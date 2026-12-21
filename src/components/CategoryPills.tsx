import { CATEGORIES } from '../data/catalog'
import type { CategoryId } from '../types'

interface CategoryPillsProps {
  selected: CategoryId
  onSelect: (category: CategoryId) => void
  className?: string
}

export function CategoryPills({
  selected,
  onSelect,
  className = '',
}: CategoryPillsProps) {
  return (
    <div
      className={`flex flex-wrap items-center gap-2.5 ${className}`}
      role="group"
      aria-label="Filtrer par catégorie"
    >
      {CATEGORIES.map((category) => {
        const active = selected === category
        return (
          <button
            key={category}
            type="button"
            onClick={() => onSelect(category)}
            className={`inline-flex min-h-10 cursor-pointer items-center rounded-full px-4 py-1.5 text-[13px] font-semibold transition-all md:min-h-0 ${
              active
                ? 'bg-[#A5601A] text-white shadow-xs'
                : 'border border-[#E6DCCB] bg-white text-[#4B2F13] hover:border-[#C9822A] hover:text-[#A5601A]'
            }`}
          >
            {category}
          </button>
        )
      })}
    </div>
  )
}
