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
  /** Modèles réels proposés pour ce meuble (le premier est celui de départ). */
  variantes?: Variante[]
}

/** Modèle réel d'un menuisier, reproduit en 3D d'après ses photos. */
export interface Variante {
  id: 'dore' | 'blanc'
  nom: string
  court: string
  description: string
  dimensions: string
  /** Menuisier qui a réalisé le modèle d'origine. */
  menuisier: string
  /** Photo de la vraie réalisation (vignette). */
  photo: string
  /** Le choix du bois a-t-il un effet visible ? (non pour une structure laquée) */
  boisVisible: boolean
  /** Couleur proposée au départ pour ce modèle. */
  couleurDepart: string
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
    partieCouleur: 'Couleur du capitonnage',
    couleurBoisPossible: false,
    variantes: [
      {
        id: 'dore',
        nom: 'Lit bois doré capitonné, avec banc et chevets',
        court: 'Modèle bois doré',
        description:
          'Reproduit d’une vraie réalisation d’Ibrahima Sarr : grande tête de lit capitonnée en losanges, colonnes lumineuses, moulures dorées, banc assorti.',
        dimensions: 'Lit 160 × 200 cm · tête de lit 230 × 140 cm · banc 120 × 45 cm',
        menuisier: 'Ibrahima Sarr',
        photo: '/3d/lit-dore-ibrahima.jpg',
        boisVisible: true,
        couleurDepart: 'dore',
      },
      {
        id: 'blanc',
        nom: 'Lit coffre laqué blanc, tête de lit capitonnée et mosaïque',
        court: 'Modèle blanc',
        description:
          'Reproduit d’une vraie réalisation d’Ibrahima Sarr : lit coffre laqué, tête de lit en coussins capitonnés bordée de mosaïque, panneaux muraux avec appliques, chevets à tiroirs.',
        dimensions: 'Lit 160 × 200 cm · tête de lit avec panneaux 260 × 150 cm',
        menuisier: 'Ibrahima Sarr',
        photo: '/3d/lit-blanc-ibrahima.jpg',
        boisVisible: false,
        couleurDepart: 'blanc-casse',
      },
    ],
  },
  {
    id: 'armoire',
    nom: 'Armoire six portes avec vitrine',
    court: 'Armoire',
    description: 'Portes laquées à motif cannelé en arche, deux portes vitrées éclairées au centre, poignées et socle en bois.',
    dimensions: '220 × 220 × 60 cm',
    partieCouleur: 'Couleur des portes',
    couleurBoisPossible: true,
  },
  {
    id: 'table',
    nom: 'Table basse en bois cintré et verre fumé',
    court: 'Table',
    description: 'Deux côtés en bois cintré en forme de S, plateau et tablette en verre fumé.',
    dimensions: '130 × 65 × 44 cm',
    partieCouleur: 'Couleur des côtés',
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
  { id: 'dore', nom: 'Doré', couleur: '#B8913F' },
  { id: 'terracotta', nom: 'Terracotta', couleur: '#A9533A' },
  { id: 'vert-sauge', nom: 'Vert sauge', couleur: '#7D8C68' },
  { id: 'bleu-nuit', nom: 'Bleu nuit', couleur: '#2F3B52' },
  { id: 'anthracite', nom: 'Anthracite', couleur: '#46443F' },
  { id: 'blanc-casse', nom: 'Blanc cassé', couleur: '#EDE6DA' },
]

export function couleursPour(modele: Modele): Nuance[] {
  return COULEURS.filter(
    (c) => (c.id !== 'bois-naturel' || modele.couleurBoisPossible) && (c.id !== 'dore' || !!modele.variantes),
  )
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

export interface ChoixPiece {
  modele: Modele
  bois: Nuance
  couleur: Nuance
  variante?: Variante
}

function nomPiece(c: ChoixPiece) {
  if (!c.variante) return c.modele.nom
  return c.variante.menuisier ? `${c.variante.nom} (modèle de ${c.variante.menuisier})` : c.variante.nom
}

function lignePiece(c: ChoixPiece) {
  return [
    nomPiece(c),
    ...(c.variante && !c.variante.boisVisible ? [] : [`Bois : ${c.bois.nom}`]),
    `${c.modele.partieCouleur} : ${c.couleur.nom}`,
    c.variante?.dimensions ?? c.modele.dimensions,
  ]
}

export function messagePourMenuisier(c: ChoixPiece): string {
  const [nom, ...reste] = lignePiece(c)
  return [`Création 3D : ${nom}`, ...reste.slice(0, -1), `Dimensions indicatives : ${reste[reste.length - 1]}`, 'Pouvez-vous me fabriquer ce meuble ?'].join(' · ')
}

/** Message unique pour tout l'ensemble : chaque meuble avec chacun de ses choix. */
export function messagePourEnsemble(choix: ChoixPiece[]): string {
  if (choix.length === 1) return messagePourMenuisier(choix[0])
  const lignes = choix.map((c, i) => `${i + 1}) ${lignePiece(c).join(' · ')}`)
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

/**
 * L'armoire suit la chambre choisie pour le lit : armoire assortie à la chambre
 * bois doré d'Ibrahima Sarr, ou armoire blanche six portes avec vitrine.
 */
export const ARMOIRE_SELON_CHAMBRE: Record<'dore' | 'blanc', Variante> = {
  dore: {
    id: 'dore',
    nom: 'Armoire coulissante assortie à la chambre bois doré',
    court: 'Assortie bois doré',
    description: 'Trois vantaux coulissants : miroir au centre, arches en verre fumé, filets dorés et spots lumineux.',
    dimensions: '230 × 220 × 62 cm',
    menuisier: 'Ibrahima Sarr',
    photo: '/3d/lit-dore-ibrahima.jpg',
    boisVisible: true,
    couleurDepart: 'blanc-casse',
  },
  blanc: {
    id: 'blanc',
    nom: 'Armoire six portes avec vitrine',
    court: 'Blanche à vitrine',
    description: 'Portes laquées à motif cannelé en arche, deux portes vitrées éclairées au centre, poignées et socle en bois.',
    dimensions: '220 × 220 × 60 cm',
    menuisier: '',
    photo: '',
    boisVisible: true,
    couleurDepart: 'blanc-casse',
  },
}
