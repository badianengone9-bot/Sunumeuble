import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { ModeleId } from '../../data/configurateur'

export interface Studio3DHandle {
  /** Image JPEG (data URL) de la vue actuelle, pour la joindre à la demande. */
  capturer: () => string | null
  /** Revenir à la vue de tout le studio. */
  vueEnsemble: () => void
}

export interface PieceStudio {
  id: ModeleId
  /** Couleur hexadécimale de l'essence. */
  bois: string
  /** Couleur hexadécimale, ou « bois » pour reprendre l'essence choisie. */
  couleur: string
}

interface Props {
  pieces: PieceStudio[]
  /** Meuble à cadrer ; null pour la vue de tout le studio. */
  focus: ModeleId | null
}

/** Ressources libres : éclairage d'un vrai appartement (Poly Haven, CC0) et canapé (Wayfair, CC BY 4.0). */
const ECLAIRAGE_URL = '/3d/appartement.exr'
const CANAPE_URL = '/3d/canape-velours.glb'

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

/* ------------------------------------------------------------------ */
/* Le grand studio ouvert                                              */
/* ------------------------------------------------------------------ */

/** Place de chaque meuble dans le studio : décalage appliqué au volume construit. */
const PLACES: Record<ModeleId, { x: number; z: number; centre: [number, number, number]; distance: number }> = {
  salon: { x: -2.0, z: 0.6, centre: [-2.0, 0.45, 0.6], distance: 4.2 },
  lit: { x: 1.9, z: -1.6, centre: [1.9, 0.55, -1.9], distance: 4.6 },
  armoire: { x: -0.7, z: -0.93, centre: [-0.7, 1.1, -2.6], distance: 4.6 },
  table: { x: 1.9, z: 1.8, centre: [1.9, 0.55, 1.4], distance: 4.0 },
}

const VUE_ENSEMBLE = { cible: [0, 0.7, -0.4] as [number, number, number], distance: 8.4 }

function construireStudio(scene: THREE.Scene, mobile: boolean) {
  const decor = new THREE.Group()

  const sol = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 8.5),
    new THREE.MeshPhysicalMaterial({ map: textureParquet(), roughness: 0.55, clearcoat: 0.18, clearcoatRoughness: 0.35 }),
  )
  ;(sol.material.map as THREE.Texture).repeat.set(3.4, 2.9)
  sol.rotation.x = -Math.PI / 2
  sol.position.set(0, 0, 1.2)
  sol.receiveShadow = true
  decor.add(sol)

  const enduit = new THREE.MeshStandardMaterial({ color: '#EDE3D3', roughness: 0.96, bumpMap: textureTrame(), bumpScale: 0.25 })
  ;(enduit.bumpMap as THREE.Texture).repeat.set(30, 10)
  const fond = new THREE.Mesh(new THREE.PlaneGeometry(10, 3.4), enduit)
  fond.position.set(0, 1.7, -3)
  fond.receiveShadow = true
  decor.add(fond)
  const gauche = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 3.4), enduit)
  gauche.rotation.y = Math.PI / 2
  gauche.position.set(-4.5, 1.7, 1.2)
  gauche.receiveShadow = true
  decor.add(gauche)

  const plinthe = new THREE.MeshStandardMaterial({ color: '#E0D2BE', roughness: 0.7 })
  const p1 = new THREE.Mesh(new THREE.BoxGeometry(10, 0.09, 0.016), plinthe)
  p1.position.set(0, 0.045, -2.99)
  decor.add(p1)
  const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.09, 8.5), plinthe)
  p2.position.set(-4.49, 0.045, 1.2)
  decor.add(p2)

  // Deux grandes fenêtres sur le mur de gauche, avec voilages.
  const jour = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.6, 1.4) })
  const cadre = new THREE.MeshStandardMaterial({ color: '#F5F0E7', roughness: 0.55 })
  const voile = new THREE.MeshPhysicalMaterial({
    color: '#FBF6EC',
    roughness: 1,
    transmission: 0.55,
    thickness: 0.02,
    sheen: 1,
    sheenColor: new THREE.Color('#FFFFFF'),
    side: THREE.DoubleSide,
  })
  for (const zc of [-1.4, 1.4]) {
    const vitre = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.1), jour)
    vitre.rotation.y = Math.PI / 2
    vitre.position.set(-4.485, 1.45, zc)
    decor.add(vitre)
    for (const [l, h, y, z] of [
      [0.07, 2.2, 1.45, zc - 0.78],
      [0.07, 2.2, 1.45, zc + 0.78],
      [1.63, 0.07, 2.53, zc],
      [1.63, 0.09, 0.37, zc],
      [0.04, 2.1, 1.45, zc],
    ] as const) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, h, l), cadre)
      b.position.set(-4.45, y, z)
      decor.add(b)
    }
    // Voilage plissé : une bande ondulée de chaque côté.
    for (const s of [-1, 1]) {
      const g = new THREE.PlaneGeometry(0.55, 2.55, 24, 1)
      const pos = g.attributes.position as THREE.BufferAttribute
      for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * 34) * 0.025)
      g.computeVertexNormals()
      const v = new THREE.Mesh(g, voile)
      v.rotation.y = Math.PI / 2
      v.position.set(-4.36, 1.42, zc + s * 0.95)
      decor.add(v)
    }
  }

  // Tapis sous le salon et sous le lit.
  const tapisMat = new THREE.MeshPhysicalMaterial({
    color: '#E2D3BC',
    roughness: 1,
    sheen: 1,
    sheenColor: new THREE.Color('#FFF6E8'),
    bumpMap: textureTrame(),
    bumpScale: 1.6,
  })
  for (const [l, p, x, z] of [
    [3.2, 2.5, -2.0, 0.6],
    [2.7, 2.3, 1.9, -1.55],
  ] as const) {
    const t = new THREE.Mesh(new RoundedBoxGeometry(l, 0.014, p, 2, 0.006), tapisMat)
    t.position.set(x, 0.007, z)
    t.receiveShadow = true
    decor.add(t)
  }

  // Tableau original au-dessus du lit.
  const cadreBois = new THREE.MeshStandardMaterial({ color: '#3A2616', roughness: 0.5 })
  const ct = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 0.03), cadreBois)
  ct.position.set(1.9, 1.95, -2.98)
  decor.add(ct)
  const toile = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.72), new THREE.MeshStandardMaterial({ map: textureTableau(), roughness: 0.9 }))
  toile.position.set(1.9, 1.95, -2.963)
  decor.add(toile)

  // Plantes.
  const feuille = new THREE.MeshStandardMaterial({ color: '#52703C', roughness: 0.65 })
  const terre = new THREE.MeshStandardMaterial({ color: '#A9533A', roughness: 0.85 })
  for (const [px, pz, taille] of [
    [-3.9, -2.5, 1],
    [3.5, -2.5, 0.8],
  ] as const) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * taille, 0.16 * taille, 0.45 * taille, 32), terre)
    pot.position.set(px, 0.225 * taille, pz)
    pot.castShadow = true
    decor.add(pot)
    for (let i = 0; i < (mobile ? 9 : 18); i++) {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.17 * taille, 12, 8), feuille)
      const a = i * 2.4
      const h = (0.6 + bruit(i * 1.7 + px) * 0.95) * taille
      f.scale.set(0.45, 1.3, 0.16)
      f.position.set(px + Math.cos(a) * 0.18 * taille, h, pz + Math.sin(a) * 0.18 * taille)
      f.rotation.set(Math.sin(a) * 0.5, a, Math.cos(a) * 0.5)
      f.castShadow = true
      decor.add(f)
    }
  }

  // Lampadaire près du salon.
  const noir = new THREE.MeshStandardMaterial({ color: '#2B2520', roughness: 0.4, metalness: 0.6 })
  const tige = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.5, 12), noir)
  tige.position.set(-3.75, 0.75, -0.2)
  decor.add(tige)
  const socle = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 24), noir)
  socle.position.set(-3.75, 0.01, -0.2)
  decor.add(socle)
  const abat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.24, 0.3, 32, 1, true),
    new THREE.MeshStandardMaterial({ color: '#F3E7D2', emissive: '#FFD9A0', emissiveIntensity: 0.6, side: THREE.DoubleSide }),
  )
  abat.position.set(-3.75, 1.55, -0.2)
  decor.add(abat)
  const lueur = new THREE.PointLight('#FFD39A', 1.2, 5, 2)
  lueur.position.set(-3.75, 1.5, -0.2)
  decor.add(lueur)

  scene.add(decor)
}

/* ------------------------------------------------------------------ */
/* Composant                                                           */
/* ------------------------------------------------------------------ */

interface PieceConstruite {
  groupe: THREE.Group
  matieres: Matieres
  /** Tissu du canapé 3D importé, teinté avec la couleur choisie. */
  tissus: THREE.MeshPhysicalMaterial[]
}

function nouvellesMatieres(texBois: THREE.Texture, trame: THREE.Texture): Matieres {
  return {
    bois: new THREE.MeshPhysicalMaterial({ map: texBois, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.35 }),
    couleur: new THREE.MeshPhysicalMaterial({ roughness: 0.85 }),
    matelas: new THREE.MeshPhysicalMaterial({ color: '#EEE8DC', roughness: 0.95, sheen: 0.6, sheenColor: new THREE.Color('#FFFFFF'), bumpMap: trame, bumpScale: 0.6 }),
    linge: new THREE.MeshPhysicalMaterial({ color: '#E7DCCB', roughness: 1, sheen: 0.8, sheenColor: new THREE.Color('#FFF8EC'), bumpMap: trame, bumpScale: 1 }),
    coussin: new THREE.MeshPhysicalMaterial({ color: '#E8DCC6', roughness: 1, sheen: 1, sheenColor: new THREE.Color('#FFFFFF'), bumpMap: trame, bumpScale: 1 }),
    metal: new THREE.MeshPhysicalMaterial({ color: '#3B2E22', metalness: 0.85, roughness: 0.32 }),
    ceramique: new THREE.MeshPhysicalMaterial({ color: '#EDE6DA', roughness: 0.25, clearcoat: 0.6 }),
  }
}

function teindre(p: PieceConstruite, piece: PieceStudio) {
  const tissu = piece.id === 'salon' || piece.id === 'lit'
  p.matieres.bois.color.set(piece.bois)
  const c = p.matieres.couleur
  if (piece.couleur === 'bois') {
    c.color.set(piece.bois)
    c.map = p.matieres.bois.map
    c.roughness = 0.5
    c.clearcoat = 0.35
    c.sheen = 0
    c.bumpMap = null
  } else if (tissu) {
    c.color.set(piece.couleur)
    c.map = null
    c.roughness = 0.92
    c.clearcoat = 0
    c.sheen = 1
    c.sheenRoughness = 0.55
    c.sheenColor = new THREE.Color(piece.couleur).lerp(new THREE.Color('#FFFFFF'), 0.45)
    c.bumpMap = p.matieres.linge.bumpMap
    c.bumpScale = 1
  } else {
    c.color.set(piece.couleur)
    c.map = null
    c.roughness = 0.42
    c.clearcoat = 0.25
    c.sheen = 0
    c.bumpMap = null
  }
  c.needsUpdate = true
  const teinte = piece.couleur === 'bois' ? piece.bois : piece.couleur
  for (const t of p.tissus) {
    t.color.set(teinte)
    t.sheenColor = new THREE.Color(teinte).lerp(new THREE.Color('#FFFFFF'), 0.35)
  }
}

export const Studio3D = forwardRef<Studio3DHandle, Props>(function Studio3D({ pieces, focus }, ref) {
  const conteneur = useRef<HTMLDivElement>(null)
  const etat = useRef<{
    renderer: THREE.WebGLRenderer
    scene: THREE.Scene
    camera: THREE.PerspectiveCamera
    controls: OrbitControls
    construites: Map<ModeleId, PieceConstruite>
    texBois: THREE.Texture
    trame: THREE.Texture
    texOmbre: THREE.Texture
    canape: THREE.Group | null
    viser: (cible: [number, number, number], distance: number) => void
    dessiner: () => void
  } | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [pret, setPret] = useState(0)
  const piecesRef = useRef(pieces)
  piecesRef.current = pieces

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
    vueEnsemble() {
      etat.current?.viser(VUE_ENSEMBLE.cible, VUE_ENSEMBLE.distance)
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
    let detruit = false

    const gl = renderer.getContext()
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const moteur = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''
    const logiciel = /swiftshader|llvmpipe|software/i.test(moteur)

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.5 : 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.NeutralToneMapping
    renderer.toneMappingExposure = 0.92
    renderer.shadowMap.enabled = !logiciel
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.shadowMap.autoUpdate = false
    renderer.domElement.style.display = 'block'
    renderer.domElement.setAttribute('role', 'img')
    renderer.domElement.setAttribute('aria-label', 'Aperçu 3D de votre ensemble de meubles dans un studio témoin')
    hote.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#ECE3D6')
    const pmrem = new THREE.PMREMGenerator(renderer)
    // Éclairage provisoire, remplacé dès que la vraie lumière d'appartement est chargée.
    let env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = env
    scene.environmentIntensity = 0.5

    const soleil = new THREE.DirectionalLight('#FFEBD0', 3.2)
    soleil.position.set(-7, 5.2, 0.6)
    soleil.target.position.set(0, 0, -0.4)
    soleil.castShadow = !logiciel
    const taille = mobile ? 1024 : 2048
    soleil.shadow.mapSize.set(taille, taille)
    soleil.shadow.camera.left = -5.5
    soleil.shadow.camera.right = 5.5
    soleil.shadow.camera.top = 5
    soleil.shadow.camera.bottom = -5
    soleil.shadow.camera.near = 1
    soleil.shadow.camera.far = 18
    soleil.shadow.bias = -0.0004
    soleil.shadow.normalBias = 0.025
    soleil.shadow.radius = 5
    scene.add(soleil, soleil.target)
    scene.add(new THREE.HemisphereLight('#FFF8EE', '#B89B78', 0.15))

    construireStudio(scene, mobile)

    const texBois = textureBois()
    texBois.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())

    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 50)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enablePan = false
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.minDistance = 2.4
    controls.maxDistance = 10
    controls.minPolarAngle = 0.35
    controls.maxPolarAngle = 1.42
    controls.minAzimuthAngle = -0.85
    controls.maxAzimuthAngle = 0.95

    // Déplacement doux de la caméra vers un meuble.
    let viseeCible: THREE.Vector3 | null = null
    let viseePosition: THREE.Vector3 | null = null

    let enAttente = false
    const dessiner = () => {
      if (enAttente || detruit) return
      enAttente = true
      requestAnimationFrame(() => {
        enAttente = false
        if (detruit) return
        let bouge = false
        if (viseeCible && viseePosition) {
          controls.target.lerp(viseeCible, 0.12)
          camera.position.lerp(viseePosition, 0.12)
          if (controls.target.distanceTo(viseeCible) < 0.005 && camera.position.distanceTo(viseePosition) < 0.005) {
            viseeCible = viseePosition = null
          } else bouge = true
        }
        bouge = controls.update() || bouge
        renderer.render(scene, camera)
        if (bouge) dessiner()
      })
    }
    controls.addEventListener('start', () => {
      viseeCible = viseePosition = null
    })
    controls.addEventListener('change', dessiner)

    const viser = (cible: [number, number, number], d: number) => {
      // En portrait, on recule pour garder tout le meuble ou tout le studio dans l'écran.
      const distance = camera.aspect < 1 ? d * 1.45 : camera.aspect < 1.3 ? d * 1.3 : d
      viseeCible = new THREE.Vector3(...cible)
      const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      viseePosition = new THREE.Vector3().setFromSpherical(new THREE.Spherical(distance, 1.13, 0.2)).add(viseeCible)
      if (reduit) {
        controls.target.copy(viseeCible)
        camera.position.copy(viseePosition)
        viseeCible = viseePosition = null
      }
      dessiner()
    }

    controls.target.set(...VUE_ENSEMBLE.cible)
    camera.position
      .setFromSpherical(new THREE.Spherical(VUE_ENSEMBLE.distance, 1.13, 0.2))
      .add(controls.target)

    const redimensionner = () => {
      const l = hote.clientWidth
      const h = hote.clientHeight
      if (!l || !h) return
      renderer.setSize(l, h, false)
      renderer.domElement.style.width = '100%'
      renderer.domElement.style.height = '100%'
      camera.aspect = l / h
      camera.fov = l < h ? 56 : 40 // plus large en portrait pour garder l'ensemble entier
      controls.maxDistance = l / h < 1.3 ? 13 : 10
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

    etat.current = {
      renderer,
      scene,
      camera,
      controls,
      construites: new Map(),
      texBois,
      trame: textureTrame(),
      texOmbre: textureOmbre(),
      canape: null,
      viser,
      dessiner,
    }
    redimensionner()
    setPret((n) => n + 1)

    // Lumière d'un vrai appartement (photo 360°).
    new EXRLoader().load(ECLAIRAGE_URL, (hdr) => {
      if (detruit) return hdr.dispose()
      hdr.mapping = THREE.EquirectangularReflectionMapping
      const nouveau = pmrem.fromEquirectangular(hdr).texture
      hdr.dispose()
      env.dispose()
      env = nouveau
      scene.environment = env
      scene.environmentIntensity = 0.75
      dessiner()
    })

    // Canapé en velours modélisé d'après un vrai produit.
    new GLTFLoader().load(CANAPE_URL, (gltf) => {
      if (detruit || !etat.current) return
      etat.current.canape = gltf.scene
      setPret((n) => n + 1)
    })

    return () => {
      detruit = true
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

  // Les meubles de l'ensemble : ajout, retrait et couleurs.
  useEffect(() => {
    const e = etat.current
    if (!e) return
    let ombresAChanger = false
    const voulus = new Set(pieces.map((p) => p.id))

    for (const [id, p] of e.construites) {
      const avecCanape = id === 'salon' && p.tissus.length > 0
      if (!voulus.has(id) || (id === 'salon' && !avecCanape && e.canape)) {
        e.scene.remove(p.groupe)
        p.groupe.traverse((o) => (o as THREE.Mesh).geometry?.dispose())
        e.construites.delete(id)
        ombresAChanger = true
      }
    }

    for (const piece of pieces) {
      let p = e.construites.get(piece.id)
      if (!p) {
        const matieres = nouvellesMatieres(e.texBois, e.trame)
        const { groupe: volume, emprises } = construire(piece.id, matieres)
        const groupe = new THREE.Group()
        groupe.add(volume)
        const tissus: THREE.MeshPhysicalMaterial[] = []

        if (piece.id === 'salon' && e.canape) {
          // Remplace le canapé dessiné par le vrai modèle, gardé à la même place.
          for (const enfant of [...volume.children]) {
            if (enfant.position.z < 0 && enfant.position.y > 0.1) volume.remove(enfant)
          }
          for (const enfant of [...volume.children]) {
            if (enfant instanceof THREE.Mesh && enfant.geometry instanceof THREE.CylinderGeometry && enfant.position.z < 0) volume.remove(enfant)
          }
          const modele = e.canape.clone(true)
          modele.traverse((o) => {
            const m = o as THREE.Mesh
            if (!m.isMesh) return
            m.castShadow = true
            m.receiveShadow = true
            if (/fabric/i.test(m.name)) {
              const t = (m.material as THREE.MeshPhysicalMaterial).clone()
              t.sheen = 1
              t.sheenRoughness = 0.5
              t.normalScale.setScalar(0.35)
              tissus.push(t)
              m.material = t
            } else {
              m.material = matieres.bois
            }
          })
          modele.position.set(0.02, 0, -0.43)
          volume.add(modele)
        }

        const ombres = new THREE.Group()
        const matOmbre = new THREE.MeshBasicMaterial({ map: e.texOmbre, transparent: true, depthWrite: false, opacity: 0.6 })
        for (const [l, pr, x, z] of emprises) {
          const o = new THREE.Mesh(new THREE.PlaneGeometry(l * 1.15, pr * 1.15), matOmbre)
          o.rotation.x = -Math.PI / 2
          o.position.set(x, 0.016, z)
          ombres.add(o)
        }
        groupe.add(ombres)
        const place = PLACES[piece.id]
        groupe.position.set(place.x, 0, place.z)
        e.scene.add(groupe)
        p = { groupe, matieres, tissus }
        e.construites.set(piece.id, p)
        ombresAChanger = true
      }
      teindre(p, piece)
    }

    if (ombresAChanger) e.renderer.shadowMap.needsUpdate = true
    e.dessiner()
  }, [pieces, pret])

  // Cadrer le meuble que le client personnalise.
  useEffect(() => {
    const e = etat.current
    if (!e) return
    if (focus) {
      const place = PLACES[focus]
      e.viser(place.centre, place.distance)
    } else {
      e.viser(VUE_ENSEMBLE.cible, VUE_ENSEMBLE.distance)
    }
  }, [focus, pret])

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
