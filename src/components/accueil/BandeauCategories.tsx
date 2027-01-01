import { Link } from 'react-router-dom'

const ELEMENTS: { libelle: string; lien: string }[] = [
  { libelle: 'LITS', lien: '/realisations?categorie=Lits' },
  { libelle: 'ARMOIRES', lien: '/realisations?categorie=Armoires' },
  { libelle: 'SALONS', lien: '/realisations?categorie=Salons' },
  { libelle: 'TABLES', lien: '/realisations?categorie=Tables' },
  { libelle: 'CUISINES', lien: '/realisations?categorie=Cuisines' },
  { libelle: 'PORTES', lien: '/realisations?categorie=Portes' },
  { libelle: 'SUR MESURE', lien: '/demande-sur-mesure' },
]

function Suite({ cachee = false }: { cachee?: boolean }) {
  return (
    <div className="flex shrink-0 items-center" aria-hidden={cachee}>
      {ELEMENTS.map((e) => (
        <span key={e.libelle} className="flex items-center">
          <Link
            to={e.lien}
            tabIndex={cachee ? -1 : 0}
            className="text-[11px] font-semibold tracking-[0.1em] text-white/90 transition-colors hover:text-white"
          >
            {e.libelle}
          </Link>
          <span className="px-[22px] text-[11px] text-white/90">·</span>
        </span>
      ))}
    </div>
  )
}

/** Bandeau ocre qui fait défiler les catégories (pause au survol). */
export function BandeauCategories() {
  return (
    <div className="bandeau-defilant group flex h-10 items-center overflow-hidden bg-ochre">
      <div className="bandeau-piste flex w-max">
        <Suite />
        <Suite cachee />
      </div>
    </div>
  )
}
