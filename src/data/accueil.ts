/**
 * Contenu de la page d'accueil (maquette V2 « Accueil · Version C »).
 * Les meubles montrés renvoient aux vraies fiches du catalogue.
 */
import produitCanape from '../assets/images/accueil/produit-canape.webp'
import produitFauteuil from '../assets/images/accueil/produit-fauteuil.webp'
import litModerne from '../assets/images/prod-07-lit-moderne.webp'
import produitTable from '../assets/images/accueil/produit-table-ronde.webp'
import produitLit from '../assets/images/accueil/produit-lit.webp'
import savoirStructure from '../assets/images/accueil/savoir-structure.webp'
import savoirSangles from '../assets/images/accueil/savoir-sangles.webp'
import savoirFini from '../assets/images/accueil/savoir-fini.webp'
import type { FurnitureCategory } from '../types'
import prodArmoire from '../assets/images/prod-02-armoire-blanche.png'
import prodSalon from '../assets/images/prod-04-salon-bois.webp'
import prodTable from '../assets/images/prod-03-table-verre.webp'

/** Un meuble de la bannière : image détourée, position dans la scène de 1280 × 720. */
export interface MeubleBanniere {
  id: string
  image: string
  alt: string
  /** Nom court affiché sous le meuble : « Canapé ». */
  nom: string
  /** Fiche du meuble, si elle existe dans le catalogue. */
  produitId?: string
  /** [gauche, haut, largeur, hauteur] dans la scène de la maquette. */
  cadre: [number, number, number, number]
}

export const MEUBLES_BANNIERE: MeubleBanniere[] = [
  {
    id: 'canape',
    image: produitCanape,
    alt: 'Canapé arrondi en tissu bouclé beige',
    nom: 'Canapé',
    cadre: [560, 290, 590, 310],
  },
  {
    id: 'fauteuil',
    image: produitFauteuil,
    alt: 'Fauteuil crème sur pieds en bois',
    nom: 'Fauteuil',
    cadre: [660, 110, 460, 482],
  },
  {
    id: 'table',
    image: produitTable,
    alt: 'Table basse ronde en verre',
    nom: 'Table basse',
    produitId: 'table-basse-ronde',
    cadre: [573, 160, 553, 427],
  },
  {
    id: 'lit',
    image: produitLit,
    alt: 'Lit blanc capitonné à miroirs',
    nom: 'Lit',
    produitId: 'lit-blanc-design',
    cadre: [565, 77, 551, 551],
  },
]

/** Cartes du carrousel « Nos coups de cœur », dans l'ordre de la maquette. */
export const COUPS_DE_COEUR = [
  'lit-blanc-design',
  'armoire-blanche-miroir',
  'table-basse-verre',
  'lit-capitonne-gris',
  'salon-bois-beige',
  'lit-moderne-noir',
  'table-basse-ronde',
]
/** La maquette démarre sur la carte 4 (le lit gris). */
export const COUP_DE_COEUR_DEPART = 3

export interface TuileCategorie {
  categorie: FurnitureCategory
  titre: string
  lien: string
  photo: string
}

export const TUILES_CATEGORIES: TuileCategorie[] = [
  { categorie: 'Lits', titre: 'Lits', lien: 'Voir les lits', photo: litModerne },
  { categorie: 'Armoires', titre: 'Armoires', lien: 'Voir les armoires', photo: prodArmoire },
  { categorie: 'Salons', titre: 'Salons', lien: 'Voir les salons', photo: prodSalon },
  { categorie: 'Tables', titre: 'Tables', lien: 'Voir les tables', photo: prodTable },
]

export interface EtapeSavoirFaire {
  titre: string
  texte: string
  /** Vide tant que l'illustration de la maquette n'est pas ajoutée. */
  image: string
  /** Temps d'affichage de l'étape, en millisecondes. */
  duree: number
}

export const ETAPES_SAVOIR_FAIRE: EtapeSavoirFaire[] = [
  {
    titre: 'La structure en bois',
    texte: 'Le menuisier découpe et assemble le bois pour former le squelette du canapé.',
    image: savoirStructure,
    duree: 2700,
  },
  {
    titre: 'Les sangles',
    texte: 'Des sangles tendues sur l’assise et le dossier donnent le maintien et le confort.',
    image: savoirSangles,
    duree: 2700,
  },
  {
    titre: 'Le canapé fini',
    texte: 'Mousse, tissu bouclé et coussins : le canapé est prêt à être livré chez vous.',
    image: savoirFini,
    duree: 4000,
  },
]
