import { useNavigate } from 'react-router-dom'
import { BanniereAccueil } from '../components/accueil/BanniereAccueil'
import { BandeauCategories } from '../components/accueil/BandeauCategories'
import { CarrouselCoupsDeCoeur } from '../components/accueil/CarrouselCoupsDeCoeur'
import {
  ExplorerParCategorie,
  SavoirFaire,
  VousEtesMenuisier,
  VousNeTrouvezPas,
} from '../components/accueil/SectionsAccueil'

/** Page d'accueil, d'après la maquette V2 « Accueil · Version C ». */
export function HomePage() {
  const navigate = useNavigate()

  return (
    <>
      <BanniereAccueil />
      <BandeauCategories />
      <CarrouselCoupsDeCoeur ouvrirProduit={(p) => navigate(`/realisations/${p.id}`)} />
      <ExplorerParCategorie />
      <SavoirFaire />
      <VousNeTrouvezPas />
      <VousEtesMenuisier />
    </>
  )
}
