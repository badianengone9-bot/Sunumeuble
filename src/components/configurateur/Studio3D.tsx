import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { ModeleId } from '../../data/configurateur'

export interface Studio3DHandle {
  /** Image JPEG (data URL) de la vue actuelle, pour la joindre à la demande. */
  capturer: () => string | null
}

interface Props {
  modele: ModeleId
  bois: string
  /** Couleur hexadécimale, ou « bois » pour reprendre l'essence choisie. */
  couleur: string
  /** Tissu (salon, lit) ou peinture (armoire, table). */
  matiereCouleur: 'tissu' | 'peinture'
}

/* ------------------------------------------------------------------ */
/* Textures dessinées une fois (pas d'image à télécharger)             */
/* ------------------------------------------------------------------ */

function bruit(x: number) {
  const s = Math.sin(x * 12.9898) * 43758.5453
  return s - Math.floor(s)
}

/** Bruit lissé à une dimension, pour des veines régulières. */
function bruitLisse(t: number) {
  const i = Math.floor(t)
  const f = t - i
  const u = f * f * (3 - 2 * f)
  return bruit(i) * (1 - u) + bruit(i + 1) * u
}

/** Fil du bois, en gris clair : la couleur du matériau le teinte. */
function textureBois(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 512
  const g = c.getContext('2d')!
  const img = g.createImageData(c.width, c.height)
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      // Les veines suivent la longueur de la planche, avec une légère ondulation.
      const derive = Math.sin(x * 0.006 + y * 0.004) * 5 + Math.sin(x * 0.0021) * 9
      const t = (y + derive) * 0.11
      const veine = bruitLisse(t) * 0.65 + bruitLisse(t * 3.1) * 0.35
      const cerne = Math.pow(Math.abs(Math.sin(t * 1.7)), 6) * 0.35
      const pore = (bruit(x * 0.73 + y * 91.7) - 0.5) * 0.06
      const v = 238 - veine * 30 - cerne * 26 + pore * 100
      const k = (y * c.width + x) * 4
      img.data[k] = img.data[k + 1] = img.data[k + 2] = v
      img.data[k + 3] = 255
    }
  }
  g.putImageData(img, 0, 0)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

/** Trame fine d'un tissu, utilisée en relief. */
function textureTrame(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const fil = (Math.sin(x * 1.6) + Math.sin(y * 1.6)) * 0.25 + 0.5
      const v = 110 + fil * 80 + (bruit(x * 0.91 + y * 3.17) - 0.5) * 50
      g.fillStyle = `rgb(${v},${v},${v})`
      g.fillRect(x, y, 1, 1)
    }
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(6, 6)
  return t
}

/** Parquet clair du salon témoin. */
function textureParquet(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 1024
  const g = c.getContext('2d')!
  const lame = 128
  for (let y = 0; y < c.height; y += lame) {
    let x = -bruit(y) * 400
    let i = 0
    while (x < c.width) {
      const long = 380 + bruit(y + i * 13) * 320
      const teinte = 205 + bruit(y * 0.3 + i * 5.7) * 22
      g.fillStyle = `rgb(${teinte},${teinte - 22},${teinte - 50})`
      g.fillRect(x, y, long, lame)
      for (let k = 0; k < 26; k++) {
        const yy = y + bruit(k + i * 3 + y) * lame
        g.strokeStyle = `rgba(120,85,50,${0.05 + bruit(k * 2.2 + i) * 0.07})`
        g.lineWidth = 1 + bruit(k) * 2
        g.beginPath()
        g.moveTo(x, yy)
        g.bezierCurveTo(x + long * 0.3, yy + 4, x + long * 0.6, yy - 4, x + long, yy)
        g.stroke()
      }
      g.fillStyle = 'rgba(90,60,30,0.35)'
      g.fillRect(x, y, 2, lame)
      x += long
      i++
    }
    g.fillStyle = 'rgba(90,60,30,0.3)'
    g.fillRect(0, y, c.width, 2)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(3, 3)
  return t
}

/** Tableau abstrait original, accroché au mur. */
function textureTableau(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 360
  c.height = 450
  const g = c.getContext('2d')!
  g.fillStyle = '#EFE5D3'
  g.fillRect(0, 0, 360, 450)
  g.fillStyle = '#C9822A'
  g.beginPath()
  g.arc(150, 190, 95, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = '#4B2F13'
  g.fillRect(170, 250, 130, 140)
  g.strokeStyle = '#7D8C68'
  g.lineWidth = 14
  g.beginPath()
  g.arc(250, 150, 60, Math.PI, Math.PI * 2)
  g.stroke()
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** Ombre douce de contact, posée sous le meuble. */
function textureOmbre(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const d = g.createRadialGradient(64, 64, 8, 64, 64, 64)
  d.addColorStop(0, 'rgba(0,0,0,0.55)')
  d.addColorStop(0.6, 'rgba(0,0,0,0.22)')
  d.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = d
  g.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(c)
}

/* ------------------------------------------------------------------ */
/* Volumes                                                             */
/* ------------------------------------------------------------------ */

interface Matieres {
  bois: THREE.MeshPhysicalMaterial
  couleur: THREE.MeshPhysicalMaterial
  matelas: THREE.MeshPhysicalMaterial
  linge: THREE.MeshPhysicalMaterial
  coussin: THREE.MeshPhysicalMaterial
  metal: THREE.MeshPhysicalMaterial
  ceramique: THREE.MeshPhysicalMaterial
}

function bloc(
  groupe: THREE.Group,
  l: number,
  h: number,
  p: number,
  rayon: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  segments = 4,
) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(l, h, p, segments, Math.min(rayon, l / 2, h / 2, p / 2)), mat)
  m.position.set(x, y, z)
  m.castShadow = true
  m.receiveShadow = true
  groupe.add(m)
  return m
}

function piedFuselé(groupe: THREE.Group, mat: THREE.Material, x: number, z: number, h: number) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.016, h, 16), mat)
  m.position.set(x, h / 2, z)
  m.castShadow = true
  groupe.add(m)
}

/** Emprise au sol, pour l'ombre de contact : [largeur, profondeur, x, z]. */
type Emprise = [number, number, number, number]

function construire(modele: ModeleId, m: Matieres): { groupe: THREE.Group; emprises: Emprise[] } {
  const g = new THREE.Group()
  const emprises: Emprise[] = []

  if (modele === 'salon') {
    const z = -0.55
    for (const [x, zz] of [
      [-0.95, z - 0.36],
      [0.95, z - 0.36],
      [-0.95, z + 0.36],
      [0.95, z + 0.36],
    ]) piedFuselé(g, m.bois, x, zz, 0.15)
    bloc(g, 2.04, 0.05, 0.84, 0.02, m.bois, 0, 0.17, z)
    bloc(g, 2.1, 0.22, 0.88, 0.05, m.couleur, 0, 0.3, z)
    for (const x of [-0.64, 0, 0.64]) bloc(g, 0.63, 0.15, 0.66, 0.065, m.couleur, x, 0.48, z + 0.09, 5)
    for (const s of [-1, 1]) bloc(g, 0.19, 0.44, 0.88, 0.075, m.couleur, s * 0.955, 0.41, z, 5)
    bloc(g, 1.74, 0.42, 0.16, 0.06, m.couleur, 0, 0.61, z - 0.36)
    for (const x of [-0.6, 0, 0.6]) {
      const c = bloc(g, 0.6, 0.42, 0.18, 0.085, m.couleur, x, 0.72, z - 0.22, 5)
      c.rotation.x = -0.13
    }
    for (const s of [-1, 1]) {
      const c = bloc(g, 0.42, 0.42, 0.14, 0.07, m.coussin, s * 0.62, 0.72, z - 0.1, 5)
      c.rotation.set(-0.2, s * 0.25, s * 0.08)
    }
    // Table basse assortie.
    const zt = 0.55
    bloc(g, 1.1, 0.05, 0.6, 0.02, m.bois, 0, 0.4, zt)
    bloc(g, 1.0, 0.025, 0.5, 0.01, m.bois, 0, 0.12, zt)
    for (const [x, zz] of [
      [-0.5, zt - 0.25],
      [0.5, zt - 0.25],
      [-0.5, zt + 0.25],
      [0.5, zt + 0.25],
    ]) bloc(g, 0.05, 0.38, 0.05, 0.01, m.bois, x, 0.19, zz)
    const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.2, 32), m.ceramique)
    vase.position.set(0.25, 0.525, zt)
    vase.castShadow = true
    g.add(vase)
    emprises.push([2.3, 1.1, 0, z], [1.25, 0.75, 0, zt])
  }

  if (modele === 'lit') {
    const c = -0.3
    const tete = c - 1.05
    for (const [x, z] of [
      [-0.8, tete + 0.08],
      [0.8, tete + 0.08],
      [-0.8, c + 0.97],
      [0.8, c + 0.97],
    ]) bloc(g, 0.07, 0.1, 0.07, 0.01, m.bois, x, 0.05, z)
    bloc(g, 1.72, 0.22, 2.1, 0.025, m.bois, 0, 0.21, c)
    bloc(g, 1.6, 0.2, 2.0, 0.07, m.matelas, 0, 0.42, c + 0.02, 5)
    bloc(g, 1.66, 0.07, 1.42, 0.035, m.linge, 0, 0.545, c + 0.33, 5)
    bloc(g, 1.7, 0.05, 0.42, 0.025, m.couleur, 0, 0.6, c + 0.78, 5)
    for (const x of [-0.38, 0.38]) {
      const o = bloc(g, 0.62, 0.14, 0.38, 0.065, m.matelas, x, 0.6, tete + 0.34, 5)
      o.rotation.x = -0.18
    }
    bloc(g, 1.86, 1.12, 0.06, 0.02, m.bois, 0, 0.84, tete - 0.09)
    for (let i = 0; i < 8; i++) {
      bloc(g, 0.215, 1.02, 0.1, 0.05, m.couleur, -0.79 + i * 0.226, 0.86, tete - 0.02, 5)
    }
    emprises.push([1.95, 2.3, 0, c])
  }

  if (modele === 'armoire') {
    const z = -1.74
    const avant = z + 0.3
    bloc(g, 1.56, 0.08, 0.56, 0.01, m.bois, 0, 0.04, z)
    bloc(g, 1.6, 2.02, 0.6, 0.012, m.bois, 0, 1.09, z)
    for (const [i, x] of [-0.528, 0, 0.528].entries()) {
      bloc(g, 0.515, 1.94, 0.03, 0.006, m.couleur, x, 1.09, avant + 0.016, 2)
      const xp = i === 0 ? x + 0.22 : i === 1 ? x - 0.21 : x - 0.21
      const poignee = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.46, 12), m.metal)
      poignee.position.set(xp, 1.12, avant + 0.06)
      poignee.castShadow = true
      g.add(poignee)
      for (const dy of [-0.2, 0.2]) {
        const tige = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.04, 8), m.metal)
        tige.rotation.x = Math.PI / 2
        tige.position.set(xp, 1.12 + dy, avant + 0.04)
        g.add(tige)
      }
    }
    const panier = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.2, 24), m.coussin)
    panier.position.set(0.45, 2.2, z)
    panier.castShadow = true
    g.add(panier)
    emprises.push([1.8, 0.8, 0, z])
  }

  if (modele === 'table') {
    const z = -0.4
    bloc(g, 1.8, 0.055, 0.9, 0.015, m.bois, 0, 0.735, z)
    bloc(g, 1.58, 0.08, 0.72, 0.01, m.bois, 0, 0.665, z)
    for (const [x, zz] of [
      [-0.78, z - 0.36],
      [0.78, z - 0.36],
      [-0.78, z + 0.36],
      [0.78, z + 0.36],
    ]) bloc(g, 0.07, 0.71, 0.07, 0.012, m.couleur, x, 0.355, zz)
    // Deux bancs assortis.
    for (const s of [-1, 1]) {
      const zb = z + s * 0.68
      bloc(g, 1.5, 0.045, 0.32, 0.012, m.bois, 0, 0.45, zb)
      for (const x of [-0.65, 0.65]) bloc(g, 0.05, 0.43, 0.26, 0.01, m.couleur, x, 0.215, zb)
    }
    const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.24, 32), m.ceramique)
    vase.position.set(0, 0.88, z)
    vase.castShadow = true
    g.add(vase)
    emprises.push([2.0, 1.9, 0, z])
  }

  return { groupe: g, emprises }
}

/** Salon témoin : sol, murs, fenêtre, tapis, plante, lampe et tableau. */
function construireDecor(scene: THREE.Scene, mobile: boolean) {
  const decor = new THREE.Group()
  const sol = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 8),
    new THREE.MeshPhysicalMaterial({ map: textureParquet(), roughness: 0.62, clearcoat: 0.12, clearcoatRoughness: 0.4 }),
  )
  sol.rotation.x = -Math.PI / 2
  sol.position.set(0, 0, 0.8)
  sol.receiveShadow = true
  decor.add(sol)

  const peinture = new THREE.MeshStandardMaterial({ color: '#EEE5D7', roughness: 0.95 })
  const fond = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.2), peinture)
  fond.position.set(0, 1.6, -2.2)
  fond.receiveShadow = true
  decor.add(fond)
  const gauche = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.2), peinture)
  gauche.rotation.y = Math.PI / 2
  gauche.position.set(-3.6, 1.6, 0.8)
  gauche.receiveShadow = true
  decor.add(gauche)

  const plinthe = new THREE.MeshStandardMaterial({ color: '#E2D6C3', roughness: 0.8 })
  const p1 = new THREE.Mesh(new THREE.BoxGeometry(9, 0.08, 0.015), plinthe)
  p1.position.set(0, 0.04, -2.19)
  decor.add(p1)
  const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.08, 8), plinthe)
  p2.position.set(-3.59, 0.04, 0.8)
  decor.add(p2)

  // Fenêtre lumineuse.
  const vitre = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.7),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.5, 1.32) }),
  )
  vitre.rotation.y = Math.PI / 2
  vitre.position.set(-3.585, 1.45, -0.5)
  decor.add(vitre)
  const cadre = new THREE.MeshStandardMaterial({ color: '#F4EFE6', roughness: 0.6 })
  for (const [l, h, y, z] of [
    [0.06, 1.8, 1.45, -1.27],
    [0.06, 1.8, 1.45, 0.27],
    [1.6, 0.06, 2.33, -0.5],
    [1.6, 0.08, 0.57, -0.5],
    [0.04, 1.7, 1.45, -0.5],
  ] as const) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, h, l), cadre)
    b.position.set(-3.56, y, z)
    decor.add(b)
  }

  // Tapis.
  const tapisMat = new THREE.MeshPhysicalMaterial({
    color: '#E4D6C1',
    roughness: 1,
    sheen: 1,
    sheenColor: new THREE.Color('#FFF6E8'),
    bumpMap: textureTrame(),
    bumpScale: 1.5,
  })
  const tapis = new THREE.Mesh(new RoundedBoxGeometry(3.0, 0.014, 2.2, 2, 0.006), tapisMat)
  tapis.position.set(0, 0.007, -0.15)
  tapis.receiveShadow = true
  decor.add(tapis)

  // Tableau.
  const cadreBois = new THREE.MeshStandardMaterial({ color: '#3A2616', roughness: 0.5 })
  const ct = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.06, 0.03), cadreBois)
  ct.position.set(1.75, 1.65, -2.18)
  ct.castShadow = true
  decor.add(ct)
  const toile = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.98), new THREE.MeshStandardMaterial({ map: textureTableau(), roughness: 0.9 }))
  toile.position.set(1.75, 1.65, -2.163)
  decor.add(toile)

  // Plante.
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.15, 0.42, 32),
    new THREE.MeshStandardMaterial({ color: '#A9533A', roughness: 0.85 }),
  )
  pot.position.set(2.45, 0.21, -1.55)
  pot.castShadow = true
  decor.add(pot)
  const feuille = new THREE.MeshStandardMaterial({ color: '#56703F', roughness: 0.7 })
  for (let i = 0; i < (mobile ? 9 : 16); i++) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), feuille)
    const a = i * 2.4
    const h = 0.55 + bruit(i * 1.7) * 0.85
    f.scale.set(0.45, 1.25, 0.18)
    f.position.set(2.45 + Math.cos(a) * 0.17, h, -1.55 + Math.sin(a) * 0.17)
    f.rotation.set(Math.sin(a) * 0.5, a, Math.cos(a) * 0.5)
    f.castShadow = true
    decor.add(f)
  }

  // Lampadaire.
  const noir = new THREE.MeshStandardMaterial({ color: '#2B2520', roughness: 0.4, metalness: 0.6 })
  const tige = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.5, 12), noir)
  tige.position.set(-2.35, 0.75, -1.6)
  decor.add(tige)
  const socle = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 24), noir)
  socle.position.set(-2.35, 0.01, -1.6)
  decor.add(socle)
  const abat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.24, 0.3, 32, 1, true),
    new THREE.MeshStandardMaterial({ color: '#F3E7D2', emissive: '#FFD9A0', emissiveIntensity: 0.55, side: THREE.DoubleSide }),
  )
  abat.position.set(-2.35, 1.55, -1.6)
  decor.add(abat)
  const lueur = new THREE.PointLight('#FFD39A', 0.9, 4, 2)
  lueur.position.set(-2.35, 1.5, -1.6)
  decor.add(lueur)

  scene.add(decor)
  return decor
}

/* ------------------------------------------------------------------ */
/* Composant                                                           */
/* ------------------------------------------------------------------ */

const CADRAGES: Record<ModeleId, { cible: [number, number, number]; distance: number }> = {
  salon: { cible: [0, 0.45, -0.1], distance: 4.1 },
  lit: { cible: [0, 0.55, -0.35], distance: 4.6 },
  armoire: { cible: [0, 1.1, -1.6], distance: 5.0 },
  table: { cible: [0, 0.55, -0.4], distance: 4.0 },
}

export const Studio3D = forwardRef<Studio3DHandle, Props>(function Studio3D(
  { modele, bois, couleur, matiereCouleur },
  ref,
) {
  const conteneur = useRef<HTMLDivElement>(null)
  const etat = useRef<{
    renderer: THREE.WebGLRenderer
    scene: THREE.Scene
    camera: THREE.PerspectiveCamera
    controls: OrbitControls
    matieres: Matieres
    meuble: THREE.Group | null
    ombres: THREE.Group
    texOmbre: THREE.Texture
    dessiner: () => void
  } | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)

  useImperativeHandle(ref, () => ({
    capturer() {
      const e = etat.current
      if (!e) return null
      e.renderer.render(e.scene, e.camera)
      const source = e.renderer.domElement
      const largeur = Math.min(1200, source.width)
      const c = document.createElement('canvas')
      c.width = largeur
      c.height = Math.round((source.height / source.width) * largeur)
      c.getContext('2d')!.drawImage(source, 0, 0, c.width, c.height)
      return c.toDataURL('image/jpeg', 0.82)
    },
  }))

  // Mise en place de la scène, une seule fois.
  useEffect(() => {
    const hote = conteneur.current
    if (!hote) return
    const mobile = window.matchMedia('(max-width: 767px)').matches
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    } catch {
      setErreur('Votre appareil ne peut pas afficher la 3D. Vous pouvez quand même envoyer votre choix au menuisier.')
      return
    }

    // Repli si la 3D est calculée sans carte graphique.
    const gl = renderer.getContext()
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const moteur = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''
    const logiciel = /swiftshader|llvmpipe|software/i.test(moteur)

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.5 : 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.NeutralToneMapping
    renderer.toneMappingExposure = 0.95
    renderer.shadowMap.enabled = !logiciel
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.shadowMap.autoUpdate = false
    renderer.domElement.style.display = 'block'
    renderer.domElement.setAttribute('role', 'img')
    renderer.domElement.setAttribute('aria-label', 'Aperçu 3D du meuble dans un salon témoin')
    hote.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#EFE7DB')
    const pmrem = new THREE.PMREMGenerator(renderer)
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = env
    scene.environmentIntensity = 0.42

    const soleil = new THREE.DirectionalLight('#FFEBD0', 3.4)
    soleil.position.set(-5.5, 4.2, 0.2)
    soleil.target.position.set(0, 0, -0.6)
    soleil.castShadow = !logiciel
    const taille = mobile ? 1024 : 2048
    soleil.shadow.mapSize.set(taille, taille)
    soleil.shadow.camera.left = -3.5
    soleil.shadow.camera.right = 3.5
    soleil.shadow.camera.top = 3.5
    soleil.shadow.camera.bottom = -3.5
    soleil.shadow.camera.near = 1
    soleil.shadow.camera.far = 14
    soleil.shadow.bias = -0.0004
    soleil.shadow.normalBias = 0.02
    soleil.shadow.radius = 4
    scene.add(soleil, soleil.target)
    scene.add(new THREE.HemisphereLight('#FFF8EE', '#B89B78', 0.18))

    construireDecor(scene, mobile)

    const texBois = textureBois()
    texBois.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
    texBois.repeat.set(1, 1)
    const trame = textureTrame()
    const matieres: Matieres = {
      bois: new THREE.MeshPhysicalMaterial({ map: texBois, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.35 }),
      couleur: new THREE.MeshPhysicalMaterial({ roughness: 0.85 }),
      matelas: new THREE.MeshPhysicalMaterial({ color: '#EEE8DC', roughness: 0.95, sheen: 0.6, sheenColor: new THREE.Color('#FFFFFF'), bumpMap: trame, bumpScale: 0.6 }),
      linge: new THREE.MeshPhysicalMaterial({ color: '#E7DCCB', roughness: 1, sheen: 0.8, sheenColor: new THREE.Color('#FFF8EC'), bumpMap: trame, bumpScale: 1 }),
      coussin: new THREE.MeshPhysicalMaterial({ color: '#E8DCC6', roughness: 1, sheen: 1, sheenColor: new THREE.Color('#FFFFFF'), bumpMap: trame, bumpScale: 1 }),
      metal: new THREE.MeshPhysicalMaterial({ color: '#3B2E22', metalness: 0.85, roughness: 0.32 }),
      ceramique: new THREE.MeshPhysicalMaterial({ color: '#EDE6DA', roughness: 0.25, clearcoat: 0.6 }),
    }

    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 40)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enablePan = false
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.minDistance = 2.3
    controls.maxDistance = 5.4
    controls.minPolarAngle = 0.35
    controls.maxPolarAngle = 1.45
    controls.minAzimuthAngle = -0.75
    controls.maxAzimuthAngle = 1.0

    const ombres = new THREE.Group()
    scene.add(ombres)

    // Rendu à la demande : une image seulement quand quelque chose bouge.
    let enAttente = false
    const dessiner = () => {
      if (enAttente) return
      enAttente = true
      requestAnimationFrame(() => {
        enAttente = false
        const bouge = controls.update()
        renderer.render(scene, camera)
        if (bouge) dessiner()
      })
    }
    controls.addEventListener('change', dessiner)

    const redimensionner = () => {
      const l = hote.clientWidth
      const h = hote.clientHeight
      if (!l || !h) return
      renderer.setSize(l, h, false)
      renderer.domElement.style.width = '100%'
      renderer.domElement.style.height = '100%'
      camera.aspect = l / h
      camera.fov = l < h ? 52 : 38 // plus large en portrait pour garder le meuble entier
      camera.updateProjectionMatrix()
      dessiner()
    }
    const observateur = new ResizeObserver(redimensionner)
    observateur.observe(hote)

    const perdu = (ev: Event) => {
      ev.preventDefault()
      setErreur('La 3D s’est arrêtée. Rechargez la page pour la relancer.')
    }
    renderer.domElement.addEventListener('webglcontextlost', perdu)

    etat.current = { renderer, scene, camera, controls, matieres, meuble: null, ombres, texOmbre: textureOmbre(), dessiner }
    redimensionner()

    return () => {
      observateur.disconnect()
      renderer.domElement.removeEventListener('webglcontextlost', perdu)
      controls.dispose()
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh
        if (mesh.geometry) mesh.geometry.dispose()
        const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : []
        for (const mat of mats) {
          for (const v of Object.values(mat)) if (v instanceof THREE.Texture) v.dispose()
          mat.dispose()
        }
      })
      env.dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.domElement.remove()
      etat.current = null
    }
  }, [])

  // Changement de modèle : nouveau volume, ombres recalculées, caméra recadrée.
  useEffect(() => {
    const e = etat.current
    if (!e) return
    if (e.meuble) {
      e.scene.remove(e.meuble)
      e.meuble.traverse((o) => (o as THREE.Mesh).geometry?.dispose())
    }
    const { groupe, emprises } = construire(modele, e.matieres)
    e.scene.add(groupe)
    e.meuble = groupe

    e.ombres.clear()
    const matOmbre = new THREE.MeshBasicMaterial({ map: e.texOmbre, transparent: true, depthWrite: false, opacity: 0.6 })
    for (const [l, p, x, z] of emprises) {
      const o = new THREE.Mesh(new THREE.PlaneGeometry(l * 1.15, p * 1.15), matOmbre)
      o.rotation.x = -Math.PI / 2
      o.position.set(x, 0.016, z)
      e.ombres.add(o)
    }

    const { cible, distance } = CADRAGES[modele]
    e.controls.target.set(...cible)
    const sph = new THREE.Spherical(distance, 1.12, 0.32)
    e.camera.position.setFromSpherical(sph).add(e.controls.target)
    e.controls.update()
    e.renderer.shadowMap.needsUpdate = true
    e.dessiner()
  }, [modele])

  // Bois et couleur : seules les matières changent, pas les ombres.
  useEffect(() => {
    const e = etat.current
    if (!e) return
    e.matieres.bois.color.set(bois)
    const c = e.matieres.couleur
    if (couleur === 'bois') {
      c.color.set(bois)
      c.map = e.matieres.bois.map
      c.roughness = 0.5
      c.clearcoat = 0.35
      c.sheen = 0
      c.bumpMap = null
    } else if (matiereCouleur === 'tissu') {
      c.color.set(couleur)
      c.map = null
      c.roughness = 0.92
      c.clearcoat = 0
      c.sheen = 1
      c.sheenRoughness = 0.55
      c.sheenColor = new THREE.Color(couleur).lerp(new THREE.Color('#FFFFFF'), 0.45)
      c.bumpMap = (e.matieres.linge.bumpMap as THREE.Texture) ?? null
      c.bumpScale = 1
    } else {
      c.color.set(couleur)
      c.map = null
      c.roughness = 0.42
      c.clearcoat = 0.25
      c.sheen = 0
      c.bumpMap = null
    }
    c.needsUpdate = true
    e.dessiner()
  }, [bois, couleur, matiereCouleur])

  return (
    <div className="relative h-full w-full">
      <div ref={conteneur} className="h-full w-full touch-none" />
      {erreur && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#F3E9DC] p-6 text-center text-[14px] font-medium text-[#4B2F13]">
          {erreur}
        </div>
      )}
    </div>
  )
})
