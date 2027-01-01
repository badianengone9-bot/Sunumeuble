import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { FenetreAjoutPanier } from '../components/FenetreAjoutPanier'

/** Un meuble du panier : la fiche du catalogue et le nombre voulu. */
export interface LignePanier {
  productId: string
  quantite: number
}

interface PanierValeur {
  lignes: LignePanier[]
  /** Nombre total de meubles (pour la pastille de l'en-tête). */
  nombre: number
  ajouter: (productId: string) => void
  changerQuantite: (productId: string, quantite: number) => void
  retirer: (productId: string) => void
  /** Remet une ligne retirée à sa place (bouton « Annuler »). */
  restaurer: (ligne: LignePanier, position: number) => void
  vider: () => void
}

const CLE = 'sunu-panier'
const QUANTITE_MAX = 10
const PanierContext = createContext<PanierValeur | null>(null)

function lire(): LignePanier[] {
  try {
    const l = JSON.parse(localStorage.getItem(CLE) ?? '[]') as LignePanier[]
    return Array.isArray(l) ? l.filter((x) => x && typeof x.productId === 'string' && x.quantite > 0) : []
  } catch {
    return []
  }
}

/** Panier gardé sur cet appareil, comme sur les sites de vente. */
export function CartProvider({ children }: { children: ReactNode }) {
  const [lignes, setLignes] = useState<LignePanier[]>(lire)
  // Dernier ajout : le compteur relance la fenêtre si on ajoute deux fois le même meuble.
  const [ajoute, setAjoute] = useState<{ id: string; n: number } | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem(CLE, JSON.stringify(lignes))
    } catch {
      /* stockage indisponible : le panier dure le temps de la visite */
    }
  }, [lignes])

  // Panier modifié dans un autre onglet : on le suit.
  useEffect(() => {
    const maj = (e: StorageEvent) => e.key === CLE && setLignes(lire())
    window.addEventListener('storage', maj)
    return () => window.removeEventListener('storage', maj)
  }, [])

  const ajouter = useCallback((productId: string) => {
    setLignes((l) => {
      const existe = l.find((x) => x.productId === productId)
      return existe
        ? l.map((x) => (x.productId === productId ? { ...x, quantite: Math.min(QUANTITE_MAX, x.quantite + 1) } : x))
        : [...l, { productId, quantite: 1 }]
    })
    setAjoute((a) => ({ id: productId, n: (a?.n ?? 0) + 1 }))
  }, [])

  const changerQuantite = useCallback((productId: string, quantite: number) => {
    setLignes((l) =>
      quantite <= 0
        ? l.filter((x) => x.productId !== productId)
        : l.map((x) => (x.productId === productId ? { ...x, quantite: Math.min(QUANTITE_MAX, quantite) } : x)),
    )
  }, [])

  const retirer = useCallback((productId: string) => setLignes((l) => l.filter((x) => x.productId !== productId)), [])
  const restaurer = useCallback(
    (ligne: LignePanier, position: number) =>
      setLignes((l) => (l.some((x) => x.productId === ligne.productId) ? l : [...l.slice(0, position), ligne, ...l.slice(position)])),
    [],
  )
  const vider = useCallback(() => setLignes([]), [])

  const valeur = useMemo(
    () => ({ lignes, nombre: lignes.reduce((n, x) => n + x.quantite, 0), ajouter, changerQuantite, retirer, restaurer, vider }),
    [lignes, ajouter, changerQuantite, retirer, restaurer, vider],
  )

  return (
    <PanierContext.Provider value={valeur}>
      {children}
      {ajoute && <FenetreAjoutPanier key={ajoute.n} productId={ajoute.id} fermer={() => setAjoute(null)} />}
    </PanierContext.Provider>
  )
}

export function usePanier() {
  const v = useContext(PanierContext)
  if (!v) throw new Error('usePanier doit être utilisé dans CartProvider')
  return v
}

export const PANIER_QUANTITE_MAX = QUANTITE_MAX
