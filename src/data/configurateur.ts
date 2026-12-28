/**
 * Catalogue unique du configurateur 3D « Créer mon meuble ».
 * Une fiche par modèle : le studio 3D, le récapitulatif et la demande
 * envoyée au menuisier lisent tous ces mêmes données.
 *
 * PROVISOIRE : les noms des essences, les teintes et les dimensions ci-dessous
 * sont des exemples. Ils doivent être confirmés par les menuisiers avant
 * la mise en ligne publique. Passer les drapeaux à `true` une fois validés.
 */
export const VALIDE_PAR_MENUISIERS = { bois: false, couleurs: false, dimensions: false }

export type ModeleId = 'salon' | 'lit' | 'armoire' | 'table'

export interface Modele {
  /** Stable : utilisé dans les demandes enregistrées. */
  id: ModeleId
  nom: string
  /** Nom court affiché dans le choix du meuble. */
  court: string
  description: string
  /** Dimensions indicatives (PROVISOIRE). */
  dimensions: string
  /** Ce que la couleur habille sur ce modèle. */
  partieCouleur: string
  /** La couleur « Bois naturel » a-t-elle du sens sur ce modèle ? */
  couleurBoisPossible: boolean
}

export interface Nuance {
  id: string
  nom: string
  couleur: string
}

export const MODELES: Modele[] = [
  {
    id: 'salon',
    nom: 'Salon : canapé 3 places et table basse',
    court: 'Salon',
    description: 'Canapé 3 places sur pieds en bois, avec sa table basse assortie.',
    dimensions: 'Canapé 210 × 90 cm · table basse 110 × 60 cm',
    partieCouleur: 'Couleur du tissu',
    couleurBoisPossible: false,
  },
  {
    id: 'lit',
    nom: 'Lit deux places à tête de lit capitonnée',
    court: 'Lit',
    description: 'Cadre en bois massif et tête de lit habillée de tissu.',
    dimensions: '160 × 200 cm',
    partieCouleur: 'Couleur de la tête de lit',
    couleurBoisPossible: false,
  },
  {
    id: 'armoire',
    nom: 'Armoire trois portes',
    court: 'Armoire',
    description: 'Caisson en bois massif, trois portes et poignées longues.',
    dimensions: '160 × 210 × 60 cm',
    partieCouleur: 'Couleur des portes',
    couleurBoisPossible: true,
  },
  {
    id: 'table',
    nom: 'Table à manger six places',
    court: 'Table',
    description: 'Plateau épais en bois massif sur quatre pieds.',
    dimensions: '180 × 90 × 76 cm',
    partieCouleur: 'Couleur des pieds',
    couleurBoisPossible: true,
  },
]

/** Essences de bois (PROVISOIRE). */
export const BOIS: Nuance[] = [
  { id: 'bois-rouge', nom: 'Bois rouge', couleur: '#7B3E26' },
  { id: 'iroko', nom: 'Iroko', couleur: '#9A6634' },
  { id: 'acajou', nom: 'Acajou', couleur: '#5E2A1C' },
  { id: 'chene-clair', nom: 'Chêne clair', couleur: '#C79F72' },
]

/** Couleurs de finition ou de tissu (PROVISOIRE). */
export const COULEURS: Nuance[] = [
  { id: 'bois-naturel', nom: 'Bois naturel', couleur: 'bois' },
  { id: 'sable', nom: 'Sable', couleur: '#D8C6A6' },
  { id: 'ocre', nom: 'Ocre', couleur: '#C9822A' },
  { id: 'terracotta', nom: 'Terracotta', couleur: '#A9533A' },
  { id: 'vert-sauge', nom: 'Vert sauge', couleur: '#7D8C68' },
  { id: 'bleu-nuit', nom: 'Bleu nuit', couleur: '#2F3B52' },
  { id: 'anthracite', nom: 'Anthracite', couleur: '#46443F' },
  { id: 'blanc-casse', nom: 'Blanc cassé', couleur: '#EDE6DA' },
]

export function couleursPour(modele: Modele): Nuance[] {
  return COULEURS.filter((c) => c.id !== 'bois-naturel' || modele.couleurBoisPossible)
}

/** Garde la création en cours le temps d'une connexion (le passage par la page de connexion recharge l'état). */
export const CLE_CREATION_3D = 'sunu-creation-3d'
/** Une création gardée plus de 24 h est oubliée. */
export const DUREE_CREATION_MS = 24 * 60 * 60 * 1000

export interface CreationEnvoyee {
  photo: string
  message: string
  enregistreeLe: number
}

export function messagePourMenuisier(modele: Modele, bois: Nuance, couleur: Nuance): string {
  return [
    `Création 3D : ${modele.nom}`,
    `Bois : ${bois.nom}`,
    `${modele.partieCouleur} : ${couleur.nom}`,
    `Dimensions indicatives : ${modele.dimensions}`,
    'Pouvez-vous me fabriquer ce meuble ?',
  ].join(' · ')
}

export interface ChoixPiece {
  modele: Modele
  bois: Nuance
  couleur: Nuance
}

/** Message unique pour tout l'ensemble : chaque meuble avec chacun de ses choix. */
export function messagePourEnsemble(choix: ChoixPiece[]): string {
  if (choix.length === 1) return messagePourMenuisier(choix[0].modele, choix[0].bois, choix[0].couleur)
  const lignes = choix.map(
    (c, i) =>
      `${i + 1}) ${c.modele.nom} · Bois : ${c.bois.nom} · ${c.modele.partieCouleur} : ${c.couleur.nom} · ${c.modele.dimensions}`,
  )
  return [`Ensemble créé en 3D (${choix.length} meubles) :`, ...lignes, 'Pouvez-vous me faire un devis pour tout l’ensemble ?'].join('\n')
}

export function lireCreation(): CreationEnvoyee | null {
  try {
    const brut = sessionStorage.getItem(CLE_CREATION_3D)
    if (!brut) return null
    const c = JSON.parse(brut) as CreationEnvoyee
    if (Date.now() - c.enregistreeLe > DUREE_CREATION_MS) {
      sessionStorage.removeItem(CLE_CREATION_3D)
      return null
    }
    return c
  } catch {
    return null
  }
}

export function garderCreation(c: CreationEnvoyee) {
  try {
    sessionStorage.setItem(CLE_CREATION_3D, JSON.stringify(c))
  } catch {
    // Stockage plein ou indisponible : la demande garde au moins le message.
  }
}

export function oublierCreation() {
  try {
    sessionStorage.removeItem(CLE_CREATION_3D)
  } catch {
    /* rien */
  }
}
