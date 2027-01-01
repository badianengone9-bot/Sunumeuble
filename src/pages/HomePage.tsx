import { useState } from 'react'
import { ProductDetailModal } from '../components/ProductDetailModal'
import { BanniereAccueil } from '../components/accueil/BanniereAccueil'
import { BandeauCategories } from '../components/accueil/BandeauCategories'
import { CarrouselCoupsDeCoeur } from '../components/accueil/CarrouselCoupsDeCoeur'
import {
  ExplorerParCategorie,
  SavoirFaire,
  VousEtesMenuisier,
  VousNeTrouvezPas,
} from '../components/accueil/SectionsAccueil'
import type { Product } from '../types'

/** Page d'accueil, d'après la maquette V2 « Accueil · Version C ». */
export function HomePage() {
  const [produitOuvert, setProduitOuvert] = useState<Product | null>(null)

  return (
    <>
      <BanniereAccueil />
      <BandeauCategories />
      <CarrouselCoupsDeCoeur ouvrirProduit={setProduitOuvert} />
      <ExplorerParCategorie />
      <SavoirFaire />
      <VousNeTrouvezPas />
      <VousEtesMenuisier />
      <ProductDetailModal product={produitOuvert} onClose={() => setProduitOuvert(null)} />
    </>
  )
}
