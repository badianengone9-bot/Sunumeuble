import { useEffect, useRef, useState } from 'react'

/** Largeur actuelle d'un élément, mise à jour quand la fenêtre change. */
export function useLargeur<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [largeur, setLargeur] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const obs = new ResizeObserver(([e]) => setLargeur(e.contentRect.width))
    obs.observe(el)
    setLargeur(el.getBoundingClientRect().width)
    return () => obs.disconnect()
  }, [])
  return [ref, largeur] as const
}

/** Vrai si la requête média correspond (ex. « (min-width: 1024px) »). */
export function useMedia(requete: string) {
  const [ok, setOk] = useState(() => typeof window !== 'undefined' && window.matchMedia(requete).matches)
  useEffect(() => {
    const m = window.matchMedia(requete)
    const maj = () => setOk(m.matches)
    maj()
    m.addEventListener('change', maj)
    return () => m.removeEventListener('change', maj)
  }, [requete])
  return ok
}

/** Vrai si la personne a demandé moins d'animations dans son système. */
export function useMoinsDeMouvement() {
  return useMedia('(prefers-reduced-motion: reduce)')
}

/** Favoris gardés sur cet appareil. */
const CLE_FAVORIS = 'sunu-favoris'

export function useFavoris() {
  const [favoris, setFavoris] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(CLE_FAVORIS) ?? '[]') as string[]
    } catch {
      return []
    }
  })
  const basculer = (id: string) =>
    setFavoris((f) => {
      const suivant = f.includes(id) ? f.filter((x) => x !== id) : [...f, id]
      try {
        localStorage.setItem(CLE_FAVORIS, JSON.stringify(suivant))
      } catch {
        /* stockage indisponible : le favori reste pour cette visite */
      }
      return suivant
    })
  return { favoris, basculer }
}
