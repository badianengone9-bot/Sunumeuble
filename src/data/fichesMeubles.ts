/**
 * Détails de la fiche meuble (maquette V2 · C03), repris écran par écran de Figma.
 * Dimensions et matières : exemples à confirmer avec chaque menuisier.
 */
export type Ligne = [string, string]

export interface FicheMeuble {
  /** Ligne « Matière » du résumé. */
  matiere: string
  /** Ligne « Dimensions » du résumé. */
  dimensions: string
  /** Encombrement en cm, pour le schéma. */
  l: number
  p: number
  h: number
  mesures: Ligne[]
  materiaux: Ligne[]
  montage: string
  entretien: string
  modifiable?: string
}

const SEC = 'Essuyer avec un chiffon sec. Éviter l’eau stagnante et le soleil direct.'
const TISSU = `${SEC} Aspirer le tissu chaque semaine. Une tache : chiffon humide, sans frotter.`
const VERRE = `${SEC} Plateau en verre : produit à vitres.`
const CHEZ_VOUS = 'Montage compris chez vous'
const POSE = 'Pose comprise par le menuisier'

export const FICHES: Record<string, FicheMeuble> = {
  'chambre-bois-dore': {
    matiere: 'Bois massif verni', dimensions: 'Lit 160 × 200 cm + armoire 3 portes', l: 160, p: 210, h: 130,
    mesures: [['Composition', 'Lit, armoire 3 portes, 2 chevets, banc'], ['Armoire', '240 × 60 × 240 cm']],
    materiaux: [['Bois', 'Bois massif'], ['Tête de lit', 'Capitonnée, tissu doré'], ['Finition', 'Vernis brillant, moulures dorées']],
    montage: 'Monté chez vous par le menuisier', entretien: `${SEC} Dépoussiérer la tête de lit chaque semaine.`,
    modifiable: 'Dimensions, couleur, nombre de portes',
  },
  'chambre-blanche': {
    matiere: 'Bois laqué blanc', dimensions: 'Lit 160 × 200 cm + armoire 3 portes', l: 160, p: 210, h: 130,
    mesures: [['Composition', 'Lit, armoire 3 portes, coiffeuse, 2 chevets'], ['Armoire', '240 × 60 × 240 cm']],
    materiaux: [['Bois', 'Bois laqué'], ['Tête de lit', 'Capitonnée, similicuir blanc'], ['Finition', 'Laque brillante, éclairage LED']],
    montage: 'Monté chez vous par le menuisier', entretien: `${SEC} Dépoussiérer la tête de lit chaque semaine.`,
    modifiable: 'Dimensions, couleur, nombre de portes',
  },
  'lit-capitonne-gris': {
    matiere: 'Iroko massif', dimensions: '160 × 200 cm', l: 176, p: 215, h: 120,
    mesures: [['Couchage', '160 × 200 cm'], ['Hauteur de la tête de lit', '120 cm'], ['Matelas', 'Non compris']],
    materiaux: [['Bois', 'Iroko massif'], ['Tête de lit', 'Tissu capitonné gris anthracite'], ['Finition', 'Vernis satiné']],
    montage: CHEZ_VOUS, entretien: TISSU,
  },
  'armoire-blanche-miroir': {
    matiere: 'Bois rouge massif', dimensions: '200 × 60 × 220 cm', l: 200, p: 60, h: 220,
    mesures: [['Portes', '3 portes'], ['Intérieur', 'Penderie et 4 étagères']],
    materiaux: [['Bois', 'Bois rouge massif'], ['Façade', 'Laquée blanc cassé'], ['Poignées', 'Longues, en métal']],
    montage: CHEZ_VOUS, entretien: SEC, modifiable: 'Dimensions, couleur, bois',
  },
  'table-basse-verre': {
    matiere: 'Verre trempé', dimensions: '120 × 65 × 45 cm', l: 120, p: 65, h: 45,
    mesures: [['Usage', 'Table basse de salon']],
    materiaux: [['Plateau', 'Verre trempé'], ['Piètement', 'Bois massif']],
    montage: 'Livrée montée', entretien: VERRE,
  },
  'salon-bois-beige': {
    matiere: 'Acajou', dimensions: 'Canapé 3 places + 2 fauteuils', l: 210, p: 85, h: 80,
    mesures: [['Composition', 'Canapé 3 places + 2 fauteuils'], ['Fauteuil', '85 × 80 × 80 cm']],
    materiaux: [['Bois', 'Acajou'], ['Assise', 'Coussins en tissu beige'], ['Finition', 'Vernis mat']],
    montage: 'Livré monté', entretien: TISSU, modifiable: 'Tissu, couleur, nombre de places',
  },
  'cuisine-moderne': {
    matiere: 'Bois massif', dimensions: '3 m de plan de travail', l: 300, p: 60, h: 90,
    mesures: [['Plan de travail', '3 m'], ['Meubles hauts', 'Hauteur 70 cm']],
    materiaux: [['Caissons', 'Bois massif'], ['Façades', 'Bois vernis'], ['Plan de travail', 'Bois traité contre l’humidité']],
    montage: POSE, entretien: SEC, modifiable: 'Dimensions selon votre cuisine',
  },
  'porte-bois-sculptee': {
    matiere: 'Bois rouge massif', dimensions: '90 × 210 cm', l: 90, p: 4, h: 210,
    mesures: [['Épaisseur', '4 cm'], ['Sens d’ouverture', 'Au choix']],
    materiaux: [['Bois', 'Bois rouge massif'], ['Finition', 'Vernis satiné'], ['Serrure', 'Non comprise']],
    montage: POSE, entretien: SEC, modifiable: 'Dimensions, motif, finition',
  },
  'table-basse-ronde': {
    matiere: 'Verre trempé', dimensions: '110 × 60 × 45 cm', l: 110, p: 60, h: 45,
    mesures: [['Plateau', 'Rond, en verre']],
    materiaux: [['Plateau', 'Verre trempé'], ['Pieds', 'Bois massif']],
    montage: 'Livrée montée', entretien: VERRE,
  },
  'table-salle-manger': {
    matiere: 'Iroko massif', dimensions: '160 × 90 × 75 cm', l: 160, p: 90, h: 75,
    mesures: [['Places', '6 personnes']],
    materiaux: [['Bois', 'Iroko massif'], ['Finition', 'Huile naturelle']],
    montage: 'Livrée montée', entretien: SEC,
  },
  'lit-moderne-noir': {
    matiere: 'Bois massif', dimensions: '160 × 200 cm', l: 176, p: 215, h: 110,
    mesures: [['Couchage', '160 × 200 cm'], ['Matelas', 'Non compris']],
    materiaux: [['Bois', 'Bois massif'], ['Tête de lit', 'Tissu capitonné'], ['Finition', 'Vernis mat']],
    montage: CHEZ_VOUS, entretien: TISSU,
  },
  'lit-blanc-design': {
    matiere: 'Bois massif', dimensions: '140 × 190 cm', l: 156, p: 205, h: 130,
    mesures: [['Couchage', '140 × 190 cm'], ['Matelas', 'Non compris']],
    materiaux: [['Bois', 'Bois massif'], ['Tête de lit', 'Tissu blanc cassé et miroirs'], ['Finition', 'Vernis satiné']],
    montage: CHEZ_VOUS, entretien: TISSU,
  },
  'lit-bois-chevet': {
    matiere: 'Iroko massif', dimensions: '180 × 200 cm', l: 196, p: 215, h: 100,
    mesures: [['Couchage', '180 × 200 cm'], ['Matelas', 'Non compris']],
    materiaux: [['Bois', 'Iroko massif'], ['Finition', 'Vernis satiné']],
    montage: CHEZ_VOUS, entretien: SEC, modifiable: 'Dimensions, couleur, bois',
  },
  'armoire-bois-moderne': {
    matiere: 'Bois massif', dimensions: '200 × 60 × 220 cm', l: 200, p: 60, h: 220,
    mesures: [['Portes', '3 portes'], ['Intérieur', 'Penderie et étagères']],
    materiaux: [['Bois', 'Bois massif'], ['Finition', 'Vernis satiné']],
    montage: CHEZ_VOUS, entretien: SEC, modifiable: 'Dimensions, couleur, bois',
  },
}
