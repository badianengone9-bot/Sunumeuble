import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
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
  /** Modèle réel d'un menuisier (lit « dore » ou « blanc »). */
  variante?: string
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

/** Porte laquée : arche allongée en creux, remplie de cannelures verticales. */
function textureCannelure(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 1024
  const g = c.getContext('2d')!
  g.fillStyle = '#FFFFFF'
  g.fillRect(0, 0, 256, 1024)
  // Forme en « stade », décalée vers la gauche et coupée par le bord de la porte.
  const cx = 96
  const r = 120
  const haut = 150
  const bas = 874
  g.save()
  g.beginPath()
  g.moveTo(cx - r, haut + r)
  g.arc(cx, haut + r, r, Math.PI, 0)
  g.lineTo(cx + r, bas - r)
  g.arc(cx, bas - r, r, 0, Math.PI)
  g.closePath()
  g.clip()
  g.fillStyle = '#E4E2DE'
  g.fillRect(0, 0, 256, 1024)
  for (let x = 0; x < 256; x += 12) {
    const d = g.createLinearGradient(x, 0, x + 12, 0)
    d.addColorStop(0, '#D2D0CB')
    d.addColorStop(0.5, '#FFFFFF')
    d.addColorStop(1, '#D2D0CB')
    g.fillStyle = d
    g.fillRect(x, 0, 12, 1024)
  }
  g.restore()
  g.strokeStyle = '#C9C6C0'
  g.lineWidth = 3
  g.beginPath()
  g.moveTo(cx - r, haut + r)
  g.arc(cx, haut + r, r, Math.PI, 0)
  g.lineTo(cx + r, bas - r)
  g.arc(cx, bas - r, r, 0, Math.PI)
  g.closePath()
  g.stroke()
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** Grand carrelage beige poli, légèrement veiné, joints très fins. */
function textureCarrelage(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 1024
  const g = c.getContext('2d')!
  for (let ty = 0; ty < 2; ty++) {
    for (let tx = 0; tx < 2; tx++) {
      const x0 = tx * 512
      const y0 = ty * 512
      const v = bruit(tx * 3.1 + ty * 7.3) * 8
      g.fillStyle = `rgb(${214 + v},${201 + v},${180 + v})`
      g.fillRect(x0, y0, 512, 512)
      // Nuages doux du marbre.
      for (let k = 0; k < 14; k++) {
        const cx = x0 + bruit(k * 4.7 + tx * 11 + ty * 5) * 512
        const cy = y0 + bruit(k * 2.3 + tx * 3 + ty * 17) * 512
        const r = 60 + bruit(k * 9.1 + tx) * 140
        const d = g.createRadialGradient(cx, cy, 0, cx, cy, r)
        const a = 0.05 + bruit(k * 1.3 + ty) * 0.06
        d.addColorStop(0, `rgba(205,188,165,${a})`)
        d.addColorStop(1, 'rgba(205,188,165,0)')
        g.fillStyle = d
        g.fillRect(x0, y0, 512, 512)
      }
      // Veines fines.
      g.save()
      g.beginPath()
      g.rect(x0, y0, 512, 512)
      g.clip()
      for (let k = 0; k < 4; k++) {
        g.strokeStyle = `rgba(185,165,140,${0.12 + bruit(k + tx * 2 + ty) * 0.12})`
        g.lineWidth = 1 + bruit(k * 3.3) * 1.5
        g.beginPath()
        let x = x0 + bruit(k * 5.1 + tx + ty * 3) * 512
        let y = y0
        g.moveTo(x, y)
        while (y < y0 + 512) {
          x += (bruit(x * 0.07 + y * 0.03) - 0.5) * 40
          y += 20
          g.lineTo(x, y)
        }
        g.stroke()
      }
      g.restore()
      // Joint.
      g.fillStyle = 'rgba(170,150,125,0.55)'
      g.fillRect(x0, y0, 512, 2)
      g.fillRect(x0, y0, 2, 512)
    }
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

/** Bande de lumière chaude du faux-plafond, qui se fond dans le mur. */
function textureHalo(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 8
  c.height = 256
  const g = c.getContext('2d')!
  const d = g.createLinearGradient(0, 0, 0, 256)
  d.addColorStop(0, 'rgba(255,205,135,0.6)')
  d.addColorStop(0.25, 'rgba(255,215,160,0.22)')
  d.addColorStop(1, 'rgba(255,225,180,0)')
  g.fillStyle = d
  g.fillRect(0, 0, 8, 256)
  return new THREE.CanvasTexture(c)
}

/** Tableau abstrait original, accroché au mur. */
function textureTableau(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 360
  c.height = 450
  const g = c.getContext('2d')!
  g.fillStyle = '#F1ECE3'
  g.fillRect(0, 0, 360, 450)
  g.fillStyle = '#D8CBB5'
  g.beginPath()
  g.ellipse(170, 210, 110, 150, 0, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = '#4E5A45'
  g.beginPath()
  g.ellipse(140, 260, 70, 95, 0.3, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = '#B9A487'
  g.beginPath()
  g.arc(235, 150, 48, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = '#2E2E2A'
  g.fillRect(205, 300, 46, 90)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** Capitonnage en losanges avec boutons : clair sur les bombés, sombre dans les plis. */
function textureCapiton(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const g = c.getContext('2d')!
  const img = g.createImageData(512, 512)
  const pas = 128
  for (let y = 0; y < 512; y++) {
    for (let x = 0; x < 512; x++) {
      const u = (x + y) / pas
      const v = (x - y + 512) / pas
      const fu = u - Math.floor(u)
      const fv = v - Math.floor(v)
      const d = Math.min(fu, 1 - fu, fv, 1 - fv)
      const bombe = Math.sin(Math.min(1, d / 0.5) * Math.PI * 0.5)
      // Bouton au croisement des plis.
      const du = Math.min(fu, 1 - fu)
      const dv = Math.min(fv, 1 - fv)
      const bouton = Math.hypot(du, dv) < 0.06 ? 0.55 : 1
      const pli = Math.exp(-Math.pow(d / 0.025, 2)) * 0.35
      const grain = (bruit(x * 1.37 + y * 7.1) - 0.5) * 0.05
      const val = (0.64 + bombe * 0.36 - pli * 0.8 + grain) * (bouton < 1 ? 0.7 : 1)
      const k = (y * 512 + x) * 4
      img.data[k] = img.data[k + 1] = img.data[k + 2] = Math.max(0, Math.min(255, val * 255))
      img.data[k + 3] = 255
    }
  }
  g.putImageData(img, 0, 0)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

/** Mosaïque de petits carreaux argentés et blancs (bordure de la tête de lit). */
function textureMosaique(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = '#5E5A55'
  g.fillRect(0, 0, 256, 256)
  const p = 16
  for (let y = 0; y < 256; y += p) {
    for (let x = 0; x < 256; x += p) {
      const r = bruit(x * 0.37 + y * 1.91)
      const t = r < 0.3 ? 250 : r < 0.55 ? 205 : r < 0.8 ? 160 : 110
      g.fillStyle = `rgb(${t},${t},${t - 4})`
      // Motif en grecque : certains carreaux en deux demi-lames.
      if (r > 0.9) {
        g.fillRect(x + 1, y + 1, p - 2, p / 2 - 2)
        g.fillRect(x + 1, y + p / 2 + 1, p - 2, p / 2 - 2)
      } else g.fillRect(x + 1, y + 1, p - 2, p - 2)
    }
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

/** Couvre-lit blanc matelassé : piqûres en losanges et motif encadré au centre. */
function textureCouvreLit(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 1024
  const g = c.getContext('2d')!
  g.fillStyle = '#F6F4F0'
  g.fillRect(0, 0, 1024, 1024)
  // Piqûres fines en losanges.
  g.strokeStyle = 'rgba(150,140,125,0.22)'
  g.lineWidth = 2
  for (let k = -1024; k < 2048; k += 48) {
    g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 1024, 1024); g.stroke()
    g.beginPath(); g.moveTo(k, 1024); g.lineTo(k + 1024, 0); g.stroke()
  }
  // Motif brodé encadré, au centre du dessus.
  g.strokeStyle = 'rgba(170,160,145,0.55)'
  for (const [m, w] of [[300, 6], [330, 3], [380, 3]] as const) {
    g.lineWidth = w
    g.strokeRect(m, m * 0.9, 1024 - 2 * m, 1024 - 1.8 * m)
  }
  g.lineWidth = 4
  for (let i = 0; i < 6; i++) {
    const x = 400 + i * 45
    g.beginPath(); g.arc(x, 512, 18, 0, Math.PI * 2); g.stroke()
  }
  // Bruit de fibre.
  const img = g.getImageData(0, 0, 1024, 1024)
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (bruit(i * 0.013) - 0.5) * 10
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n
  }
  g.putImageData(img, 0, 0)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** Dessus de matelas neuf : piqûres ondulées et bande de rectangles. */
function textureMatelas(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const g = c.getContext('2d')!
  g.fillStyle = '#F4F3F1'
  g.fillRect(0, 0, 512, 512)
  g.strokeStyle = 'rgba(120,120,125,0.35)'
  g.lineWidth = 2
  for (let y = 16; y < 512; y += 32) {
    g.beginPath()
    for (let x = 0; x <= 512; x += 8) g.lineTo(x, y + Math.sin(x / 512 * Math.PI * 8) * 7)
    g.stroke()
  }
  for (let x = 0; x < 512; x += 64) {
    for (let y = 0; y < 512; y += 64) {
      g.beginPath(); g.arc(x + 32, y + 32, 10, 0, Math.PI * 2); g.stroke()
    }
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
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
  /** Tissu capitonné en losanges (modèle bois doré). */
  capiton: THREE.MeshPhysicalMaterial
  /** Simili-cuir des coussins de tête de lit (modèle blanc). */
  cuir: THREE.MeshPhysicalMaterial
  or: THREE.MeshPhysicalMaterial
  laque: THREE.MeshPhysicalMaterial
  mosaique: THREE.MeshPhysicalMaterial
  led: THREE.MeshStandardMaterial
  /** Bois teinté foncé des sculptures du pied de lit (modèle bois doré). */
  boisFonce: THREE.MeshPhysicalMaterial
  /** Velours doré du banc. */
  velours: THREE.MeshPhysicalMaterial
  /** Couvre-lit blanc matelassé. */
  couvreLit: THREE.MeshPhysicalMaterial
  /** Matelas neuf sous housse plastique (modèle blanc). */
  housse: THREE.MeshPhysicalMaterial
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

/** Arc décoratif doré (volute), posé à plat sur une face. */
function volute(g: THREE.Group, mat: THREE.Material, x: number, y: number, z: number, r: number, debut: number, angle: number, epaisseur = 0.012) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, epaisseur, 8, 28, angle), mat)
  m.position.set(x, y, z)
  m.rotation.z = debut
  m.castShadow = true
  g.add(m)
  return m
}

/** Filet doré rectangulaire (cadre de moulure) sur une face tournée vers l'avant (z). */
function filet(g: THREE.Group, mat: THREE.Material, l: number, h: number, x: number, y: number, z: number, e = 0.018) {
  bloc(g, l, e, e, e / 2, mat, x, y + h / 2, z, 2)
  bloc(g, l, e, e, e / 2, mat, x, y - h / 2, z, 2)
  bloc(g, e, h, e, e / 2, mat, x - l / 2, y, z, 2)
  bloc(g, e, h, e, e / 2, mat, x + l / 2, y, z, 2)
}

/** Tasse en porcelaine blanche sur sa soucoupe (posée à y = hauteur du plateau). */
function tasse(g: THREE.Group, x: number, y: number, z: number, rotation = 0) {
  const porcelaine = new THREE.MeshPhysicalMaterial({ color: '#F5F3EE', roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.06 })
  const t = new THREE.Group()
  // Soucoupe : fond plat, bord relevé.
  const soucoupe = new THREE.LatheGeometry(
    [[0, 0.002], [0.035, 0.002], [0.04, 0], [0.05, 0.004], [0.075, 0.011], [0.085, 0.016], [0.087, 0.014], [0.075, 0.007], [0.05, -0.001], [0.035, 0.007], [0, 0.007]].map(
      ([r, h]) => new THREE.Vector2(r, h + 0.001),
    ),
    64,
  )
  t.add(new THREE.Mesh(soucoupe, porcelaine))
  // Bol de la tasse : rond et large, avec une paroi épaisse.
  const ext: [number, number][] = []
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * (Math.PI / 2)
    ext.push([0.028 + Math.sin(a) * 0.03, 0.009 + (1 - Math.cos(a)) * 0.05])
  }
  ext.push([0.059, 0.072])
  const int: [number, number][] = []
  for (let i = 12; i >= 0; i--) {
    const a = (i / 12) * (Math.PI / 2)
    int.push([Math.max(0.001, 0.022 + Math.sin(a) * 0.032), 0.016 + (1 - Math.cos(a)) * 0.05])
  }
  const bol = new THREE.LatheGeometry(
    [[0, 0.009] as [number, number], ...ext, [0.0575, 0.0735], ...int, [0, 0.016] as [number, number]].map(([r, h]) => new THREE.Vector2(r, h)),
    64,
  )
  t.add(new THREE.Mesh(bol, porcelaine))
  const anse = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.0055, 12, 32, Math.PI * 1.25), porcelaine)
  anse.position.set(0.062, 0.045, 0)
  anse.rotation.z = -Math.PI * 0.62
  t.add(anse)
  t.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = o.receiveShadow = true
  })
  t.position.set(x, y, z)
  t.rotation.y = rotation
  g.add(t)
}

/** Oreiller moelleux : bombé au centre, pincé sur les bords. */
function oreiller(g: THREE.Group, mat: THREE.Material, l: number, h: number, p: number, x: number, y: number, z: number, incl = -0.35) {
  let geo: THREE.BufferGeometry = new THREE.BoxGeometry(l, h, p, 24, 6, 16)
  geo.deleteAttribute('uv')
  geo.deleteAttribute('normal')
  geo = mergeVertices(geo)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const nx = (2 * pos.getX(i)) / l
    const nz = (2 * pos.getZ(i)) / p
    const f = Math.sqrt(Math.max(0, (1 - nx ** 4) * (1 - nz ** 4)))
    pos.setY(i, pos.getY(i) * (0.18 + 0.82 * f))
    // Coins légèrement rentrés.
    pos.setX(i, pos.getX(i) * (1 - 0.06 * nz * nz))
    pos.setZ(i, pos.getZ(i) * (1 - 0.08 * nx * nx))
  }
  geo.computeVertexNormals()
  const m = new THREE.Mesh(geo, mat)
  m.position.set(x, y, z)
  m.rotation.x = incl
  m.castShadow = m.receiveShadow = true
  g.add(m)
}

/**
 * Couvre-lit posé sur le matelas : dessus légèrement gonflé, tombée sur les côtés
 * et au pied, avec des plis qui s'ouvrent vers le bas.
 */
function couvreLit(g: THREE.Group, mat: THREE.Material, l: number, z0: number, z1: number, dessus: number, tombee: number) {
  const larg = l + 2 * tombee
  const prof = z1 - z0 + tombee
  const geo = new THREE.PlaneGeometry(larg, prof, 110, 110)
  geo.rotateX(-Math.PI / 2)
  const pos = geo.attributes.position
  const r = 0.06
  const arc = (r * Math.PI) / 2
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i)
    const pz = z0 + (pos.getZ(i) + prof / 2)
    const dx = Math.max(0, Math.abs(px) - l / 2)
    const dz = Math.max(0, pz - z1)
    let d = Math.hypot(dx, dz)
    let x = px
    let z = pz
    let y = dessus
    if (d === 0) {
      // Dessus : petit gonflement et bords arrondis.
      const e = Math.min(l / 2 - Math.abs(px), z1 - pz)
      y += 0.012 * Math.sin(px * 5.3) * Math.sin(pz * 4.1) + 0.01
      if (e < 0.05) y -= (0.05 - e) * 0.3
    } else {
      d = Math.min(d, tombee)
      const ux = dx / Math.hypot(dx, dz)
      const uz = dz / Math.hypot(dx, dz)
      let h: number
      if (d < arc) {
        const a = d / r
        h = r * Math.sin(a)
        y = dessus - r * (1 - Math.cos(a))
      } else {
        h = r
        y = dessus - r - (d - arc)
      }
      // Plis : plus amples vers le bas, le long du bord.
      const long = ux > uz ? pz : px
      const ampl = 0.028 * Math.min(1, d / tombee) ** 1.5
      h += ampl * (Math.sin(long * 11 + 0.7) * 0.7 + Math.sin(long * 23.5) * 0.3 + 0.6)
      x = Math.sign(px) * (l / 2) + Math.sign(px) * ux * h
      if (dx === 0) x = px
      z = dz > 0 ? z1 + uz * h : pz
    }
    pos.setXYZ(i, x, y, z)
  }
  geo.computeVertexNormals()
  const m = new THREE.Mesh(geo, mat)
  m.castShadow = m.receiveShadow = true
  g.add(m)
}

/** Forme de stade (rectangle aux bouts arrondis) centrée, pour les arches de portes. */
function stade(l: number, h: number, r: number): THREE.Shape {
  const f = new THREE.Shape()
  const x = -l / 2
  const y = -h / 2
  f.moveTo(x + r, y)
  f.lineTo(x + l - r, y)
  f.quadraticCurveTo(x + l, y, x + l, y + r)
  f.lineTo(x + l, y + h - r)
  f.quadraticCurveTo(x + l, y + h, x + l - r, y + h)
  f.lineTo(x + r, y + h)
  f.quadraticCurveTo(x, y + h, x, y + h - r)
  f.lineTo(x, y + r)
  f.quadraticCurveTo(x, y, x + r, y)
  return f
}

/** Armoire assortie à la chambre « bois doré » d'Ibrahima Sarr. */
function armoireDoree(g: THREE.Group, m: Matieres, emprises: Emprise[]) {
  const z = -1.72
  const L = 2.3
  const H = 2.1
  const P = 0.62
  const avant = z + P / 2
  const yc = 0.1 + H / 2
  bloc(g, L + 0.04, 0.1, P + 0.02, 0.01, m.boisFonce, 0, 0.05, z)
  bloc(g, L, H, P, 0.01, m.bois, 0, yc, z)
  // Corniche avec spots lumineux dorés.
  bloc(g, L + 0.1, 0.12, P + 0.08, 0.012, m.bois, 0, 0.1 + H + 0.06, z + 0.02)
  bloc(g, L + 0.1, 0.02, 0.02, 0.008, m.or, 0, 0.1 + H + 0.005, avant + 0.06, 2)
  for (const x of [-1.0, -0.5, 0, 0.5, 1.0]) {
    const spot = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.006, 20), m.led)
    spot.position.set(x, 0.1 + H - 0.002, avant + 0.03)
    g.add(spot)
  }
  const lumiere = new THREE.PointLight('#FFC070', 0.8, 2.2, 2)
  lumiere.position.set(0, 0.1 + H - 0.15, avant + 0.3)
  g.add(lumiere)
  const panneau = L / 3
  const verreFume = new THREE.MeshPhysicalMaterial({ color: '#5E6A78', roughness: 0.08, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 })
  const noir = new THREE.MeshStandardMaterial({ color: '#1E1A16', roughness: 0.4 })
  const miroir = new THREE.MeshStandardMaterial({ color: '#F2F4F5', metalness: 1, roughness: 0.02, envMapIntensity: 1.4 })
  for (const i of [0, 1, 2]) {
    const x = -L / 2 + panneau * (i + 0.5)
    // Chaque vantail coulissant, encadré d'un filet doré.
    bloc(g, panneau - 0.01, H - 0.04, 0.03, 0.006, m.bois, x, yc, avant + 0.015 + (i === 1 ? -0.035 : 0), 2)
    const zf = avant + 0.032 + (i === 1 ? -0.035 : 0)
    filet(g, m.or, panneau - 0.06, H - 0.1, x, yc, zf, 0.016)
    if (i === 1) {
      // Miroir central.
      const mi = new THREE.Mesh(new THREE.PlaneGeometry(panneau - 0.14, H - 0.2), miroir)
      mi.position.set(x, yc, zf + 0.008)
      g.add(mi)
      continue
    }
    const sens = i === 0 ? 1 : -1
    // Grande arche en verre fumé, cernée de noir, autour d'un médaillon en bois.
    const anneau = stade(0.6, 1.55, 0.28)
    anneau.holes.push(stade(0.47, 1.42, 0.21) as unknown as THREE.Path)
    const geoAnneau = new THREE.ExtrudeGeometry(anneau, { depth: 0.012, bevelEnabled: false, curveSegments: 16 })
    const ar = new THREE.Mesh(geoAnneau, verreFume)
    ar.position.set(x + sens * 0.03, yc, zf)
    g.add(ar)
    const contour = new THREE.Shape()
    contour.copy(stade(0.63, 1.58, 0.29))
    contour.holes.push(stade(0.6, 1.55, 0.28) as unknown as THREE.Path)
    const cn = new THREE.Mesh(new THREE.ExtrudeGeometry(contour, { depth: 0.014, bevelEnabled: false, curveSegments: 16 }), noir)
    cn.position.set(x + sens * 0.03, yc, zf)
    g.add(cn)
    // Bandeau horizontal doré avec trois petits miroirs.
    const yb = yc + 0.12
    bloc(g, panneau - 0.1, 0.2, 0.02, 0.004, m.bois, x, yb, zf + 0.02, 2)
    filet(g, m.or, panneau - 0.1, 0.2, x, yb, zf + 0.032, 0.014)
    for (const k of [-1, 0, 1]) {
      const carre = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.13), k === 0 ? noir : miroir)
      carre.position.set(x + k * 0.24, yb, zf + 0.032)
      g.add(carre)
      filet(g, m.or, 0.2, 0.13, x + k * 0.24, yb, zf + 0.036, 0.01)
    }
  }
  emprises.push([L + 0.2, 0.8, 0, z])
}

/** Lit d'après la chambre « bois doré » réalisée par Ibrahima Sarr. */
function litDore(g: THREE.Group, m: Matieres, emprises: Emprise[]) {
  const c = -0.3
  const tete = c - 1.05
  // Cadre du lit : joues en bois, filets dorés sur le côté.
  for (const s of [-1, 1]) {
    const x = s * 0.88
    bloc(g, 0.07, 0.36, 2.02, 0.012, m.bois, x, 0.24, c + 0.02)
    const xf = s * 0.918
    const e = 0.014
    for (const y of [0.16, 0.34]) bloc(g, e, e, 1.7, e / 2, m.or, xf, y, c + 0.02, 2)
    for (const dz of [-0.85, 0.85]) bloc(g, e, 0.18, e, e / 2, m.or, xf, 0.25, c + 0.02 + dz, 2)
  }
  bloc(g, 1.76, 0.06, 2.04, 0.012, m.bois, 0, 0.09, c + 0.02)
  for (const s of [-1, 1]) bloc(g, 1.78, 0.025, 0.02, 0.008, m.or, 0, 0.43, c + s * 1.02)
  // Matelas, oreillers et couvre-lit blanc matelassé qui retombe sur les côtés.
  bloc(g, 1.62, 0.24, 1.98, 0.07, m.matelas, 0, 0.54, c + 0.02, 5)
  for (const x of [-0.42, 0.42]) oreiller(g, m.linge, 0.66, 0.2, 0.42, x, 0.75, tete + 0.3)
  couvreLit(g, m.couvreLit, 1.86, tete + 0.5, c + 1.0, 0.67, 0.36)
  // Pied de lit : panneau en bois, bandeau sculpté foncé, cadre doré.
  const zp = c + 1.06
  bloc(g, 1.9, 0.62, 0.09, 0.014, m.bois, 0, 0.31, zp)
  bloc(g, 1.7, 0.16, 0.03, 0.01, m.boisFonce, 0, 0.5, zp + 0.05)
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.23
    volute(g, m.boisFonce, x - 0.05, 0.5, zp + 0.07, 0.05, 0, Math.PI * 1.5, 0.014)
    volute(g, m.boisFonce, x + 0.05, 0.5, zp + 0.07, 0.05, Math.PI, Math.PI * 1.5, 0.014)
  }
  filet(g, m.or, 1.74, 0.2, 0, 0.5, zp + 0.055, 0.014)
  filet(g, m.or, 1.6, 0.24, 0, 0.22, zp + 0.05, 0.014)
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.94, 16), m.or)
  rail.rotation.z = Math.PI / 2
  rail.position.set(0, 0.63, zp)
  rail.castShadow = true
  g.add(rail)
  // Tête de lit : grand panneau, capitonnage central, colonnes lumineuses.
  const zt = tete - 0.02
  bloc(g, 2.32, 1.34, 0.09, 0.015, m.bois, 0, 0.72, zt)
  const capiton = bloc(g, 1.34, 0.72, 0.1, 0.035, m.capiton, 0, 1.0, zt + 0.045, 6)
  capiton.receiveShadow = true
  filet(g, m.or, 1.42, 0.8, 0, 1.0, zt + 0.1, 0.02)
  filet(g, m.or, 1.56, 0.94, 0, 1.0, zt + 0.055, 0.014)
  for (const s of [-1, 1]) {
    const xc = s * 0.98
    bloc(g, 0.34, 1.3, 0.16, 0.02, m.bois, xc, 0.7, zt + 0.07)
    // Niche éclairée.
    bloc(g, 0.16, 0.34, 0.02, 0.01, m.led, xc, 1.02, zt + 0.152)
    filet(g, m.or, 0.2, 0.38, xc, 1.02, zt + 0.16, 0.014)
    bloc(g, 0.2, 0.025, 0.07, 0.008, m.or, xc, 0.84, zt + 0.17)
    const lueur = new THREE.PointLight('#FFB347', 0.5, 1.3, 2)
    lueur.position.set(xc, 1.02, zt + 0.35)
    g.add(lueur)
  }
  // Corniche et ornement doré au sommet.
  bloc(g, 2.4, 0.07, 0.16, 0.015, m.bois, 0, 1.42, zt + 0.02)
  bloc(g, 2.4, 0.018, 0.018, 0.008, m.or, 0, 1.39, zt + 0.1)
  for (const s of [-1, 1]) {
    volute(g, m.or, s * 0.14, 1.52, zt + 0.03, 0.09, s > 0 ? 0 : Math.PI, Math.PI, 0.018)
    volute(g, m.or, s * 0.34, 1.49, zt + 0.03, 0.06, s > 0 ? Math.PI * 0.1 : Math.PI * 0.9, Math.PI * 0.9, 0.014)
  }
  const fleuron = new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 14), m.or)
  fleuron.scale.set(1, 1.5, 0.6)
  fleuron.position.set(0, 1.58, zt + 0.03)
  g.add(fleuron)
  // Chevets à tiroir.
  for (const s of [-1, 1]) {
    const x = s * 1.44
    bloc(g, 0.5, 0.5, 0.42, 0.012, m.bois, x, 0.27, tete + 0.25)
    bloc(g, 0.54, 0.035, 0.45, 0.01, m.bois, x, 0.535, tete + 0.25)
    filet(g, m.or, 0.4, 0.16, x, 0.38, tete + 0.465, 0.012)
    bloc(g, 0.1, 0.018, 0.02, 0.008, m.or, x, 0.38, tete + 0.48)
    for (const dx of [-0.2, 0.2]) bloc(g, 0.04, 0.03, 0.04, 0.008, m.or, x + dx, 0.015, tete + 0.25 + 0.17)
  }
  // Banc capitonné assorti au pied du lit.
  const zb = c + 1.5
  const banc = bloc(g, 1.22, 0.38, 0.46, 0.05, m.velours, 0, 0.25, zb, 6)
  banc.receiveShadow = true
  for (const [x, z] of [
    [-0.55, zb - 0.18],
    [0.55, zb - 0.18],
    [-0.55, zb + 0.18],
    [0.55, zb + 0.18],
  ]) bloc(g, 0.05, 0.06, 0.05, 0.01, m.or, x, 0.03, z)
  bloc(g, 1.24, 0.02, 0.48, 0.01, m.or, 0, 0.065, zb, 2)
  emprises.push([2.5, 2.3, 0, c], [1.3, 0.55, 0, zb])
}

/** Lit d'après la chambre blanche laquée réalisée par Ibrahima Sarr. */
function litBlanc(g: THREE.Group, m: Matieres, emprises: Emprise[]) {
  const c = -0.3
  const tete = c - 1.05
  // Lit coffre laqué, socle en retrait.
  bloc(g, 1.7, 0.06, 2.0, 0.01, m.metal, 0, 0.03, c + 0.02)
  bloc(g, 1.78, 0.38, 2.08, 0.02, m.laque, 0, 0.25, c + 0.02)
  // Matelas neuf épais, encore sous sa housse plastique, avec son passepoil.
  bloc(g, 1.66, 0.3, 2.02, 0.09, m.housse, 0, 0.59, c + 0.02, 6)
  for (const y of [0.735, 0.445]) {
    for (const s of [-1, 1]) {
      bloc(g, 0.018, 0.018, 1.96, 0.009, m.housse, s * 0.82, y, c + 0.02, 2)
      bloc(g, 1.6, 0.018, 0.018, 0.009, m.housse, 0, y, c + 0.02 + s * 1.0, 2)
    }
  }
  // Tête de lit : fond laqué, bordure mosaïque, coussins capitonnés.
  const zt = tete - 0.03
  bloc(g, 1.96, 1.36, 0.06, 0.01, m.laque, 0, 0.74, zt)
  bloc(g, 1.96, 0.11, 0.07, 0.008, m.mosaique, 0, 1.365, zt + 0.02, 2)
  for (const s of [-1, 1]) bloc(g, 0.11, 1.2, 0.07, 0.008, m.mosaique, s * 0.925, 0.78, zt + 0.02, 2)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      bloc(g, 0.74, 0.235, 0.1, 0.06, m.cuir, s * 0.44, 0.78 + i * 0.25, zt + 0.07, 5)
    }
  }
  bloc(g, 0.1, 0.74, 0.11, 0.045, m.cuir, 0, 1.03, zt + 0.075, 5)
  // Panneaux muraux avec appliques lumineuses.
  for (const s of [-1, 1]) {
    const x = s * 1.22
    bloc(g, 0.46, 1.5, 0.04, 0.008, m.laque, x, 0.75, zt - 0.005)
    bloc(g, 0.15, 0.06, 0.05, 0.015, m.metal, x, 1.1, zt + 0.04)
    for (const dy of [0.08, -0.08]) bloc(g, 0.13, 0.05, 0.02, 0.01, m.led, x, 1.1 + dy, zt + 0.02)
    const lueur = new THREE.PointLight('#FFD9A0', 0.6, 1.6, 2)
    lueur.position.set(x, 1.1, zt + 0.25)
    g.add(lueur)
    // Chevet laqué à deux tiroirs, avec carreau de mosaïque.
    const zc = tete + 0.24
    bloc(g, 0.5, 0.46, 0.42, 0.015, m.laque, x, 0.27, zc)
    bloc(g, 0.52, 0.03, 0.44, 0.01, m.laque, x, 0.515, zc)
    for (const dy of [0.36, 0.18]) {
      bloc(g, 0.44, 0.16, 0.015, 0.006, m.laque, x, dy, zc + 0.215)
      bloc(g, 0.08, 0.012, 0.02, 0.005, m.metal, x - 0.05, dy, zc + 0.228)
    }
    bloc(g, 0.11, 0.11, 0.012, 0.004, m.mosaique, x + 0.14, 0.36, zc + 0.226)
    for (const dx of [-0.2, 0.2]) bloc(g, 0.03, 0.04, 0.03, 0.006, m.metal, x + dx, 0.02, zc)
  }
  emprises.push([2.9, 2.3, 0, c])
}

function construire(modele: ModeleId, m: Matieres, variante?: string): { groupe: THREE.Group; emprises: Emprise[] } {
  const g = new THREE.Group()
  const emprises: Emprise[] = []

  if (modele === 'lit' && variante === 'dore') {
    litDore(g, m, emprises)
    return { groupe: g, emprises }
  }
  if (modele === 'armoire' && variante === 'dore') {
    armoireDoree(g, m, emprises)
    return { groupe: g, emprises }
  }
  if (modele === 'lit' && variante === 'blanc') {
    litBlanc(g, m, emprises)
    return { groupe: g, emprises }
  }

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
    // Table basse ronde : plateau en verre biseauté, quatre pieds galbés et tablette basse.
    const zt = 0.6
    // Verre simulé par la transparence : plus léger qu'un vrai calcul de réfraction.
    const verre = new THREE.MeshPhysicalMaterial({
      color: '#CFE3DA',
      roughness: 0.02,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      transparent: true,
      opacity: 0.34,
      envMapIntensity: 1.8,
      depthWrite: false,
    })
    const plateau = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.014, 64), verre)
    plateau.position.set(0, 0.455, zt)
    g.add(plateau)
    const biseau = new THREE.Mesh(
      new THREE.TorusGeometry(0.575, 0.007, 8, 96),
      new THREE.MeshPhysicalMaterial({ color: '#8FBFAA', roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.75 }),
    )
    biseau.rotation.x = Math.PI / 2
    biseau.position.set(0, 0.455, zt)
    g.add(biseau)
    // Pied galbé : évasé en bas et en haut, resserré au niveau de la tablette.
    const profil = new THREE.Shape()
    profil.moveTo(0.42, 0)
    profil.lineTo(0.48, 0)
    profil.quadraticCurveTo(0.3, 0.19, 0.47, 0.445)
    profil.lineTo(0.41, 0.445)
    profil.quadraticCurveTo(0.25, 0.19, 0.42, 0)
    const jambe = new THREE.ExtrudeGeometry(profil, { depth: 0.045, curveSegments: 20, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 2 })
    jambe.translate(0, 0, -0.0225)
    for (let i = 0; i < 4; i++) {
      const pied = new THREE.Mesh(jambe, m.bois)
      pied.rotation.y = Math.PI / 4 + (i * Math.PI) / 2
      pied.position.set(0, 0, zt)
      pied.castShadow = pied.receiveShadow = true
      g.add(pied)
    }
    const tablette = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.055, 48), m.bois)
    tablette.position.set(0, 0.14, zt)
    tablette.castShadow = tablette.receiveShadow = true
    g.add(tablette)
    bloc(g, 0.24, 0.035, 0.17, 0.004, m.ceramique, 0.04, 0.186, zt + 0.02)
    bloc(g, 0.21, 0.03, 0.15, 0.004, m.linge, 0.05, 0.219, zt + 0.01)
    tasse(g, 0.2, 0.462, zt - 0.08, 0.6)
    tasse(g, -0.12, 0.462, zt + 0.12, 2.2)
    emprises.push([2.3, 1.1, 0, z], [1.1, 1.1, 0, zt])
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
    // Armoire six portes : quatre portes laquées à motif cannelé en arche,
    // deux portes vitrées éclairées au centre, poignées et socle en bois.
    const z = -1.72
    const L = 2.2
    const H = 2.12
    const P = 0.6
    const avant = z + P / 2
    const porte = L / 6
    bloc(g, L + 0.06, 0.08, P + 0.04, 0.01, m.bois, 0, 0.04, z)
    const yc = 0.08 + H / 2
    // Caisson ouvert devant (les portes le ferment), pour voir l'intérieur de la vitrine.
    bloc(g, L, H, 0.02, 0.004, m.couleur, 0, yc, z - P / 2 + 0.01, 1)
    for (const s of [-1, 1]) bloc(g, 0.025, H, P, 0.006, m.couleur, s * (L / 2 - 0.0125), yc, z, 2)
    bloc(g, L, 0.025, P, 0.006, m.couleur, 0, 0.08 + H - 0.0125, z, 2)
    bloc(g, L, 0.025, P, 0.004, m.couleur, 0, 0.0925, z, 1)
    const motif = textureCannelure()
    const motifMiroir = motif.clone()
    motifMiroir.wrapS = THREE.RepeatWrapping
    motifMiroir.repeat.x = -1
    motifMiroir.offset.x = 1
    motifMiroir.needsUpdate = true
    const matPortes = [motif, motifMiroir].map(
      (t) =>
        new THREE.MeshPhysicalMaterial({
          color: m.couleur.color,
          map: t,
          bumpMap: t,
          bumpScale: 2,
          roughness: 0.35,
          clearcoat: 0.6,
          clearcoatRoughness: 0.2,
        }),
    )
    // Les portes laquées suivent la couleur choisie (voir teindre).
    m.couleur.userData.suiveurs = matPortes
    for (const i of [0, 1, 4, 5]) {
      const x = -L / 2 + porte * (i + 0.5)
      const face = new THREE.Mesh(new THREE.BoxGeometry(porte - 0.008, H - 0.02, 0.025), [
        m.couleur, m.couleur, m.couleur, m.couleur, matPortes[i % 2], m.couleur,
      ])
      face.position.set(x, yc, avant + 0.013)
      face.castShadow = face.receiveShadow = true
      g.add(face)
    }
    // Poignées longues en bois, côte à côte au milieu de chaque paire.
    for (const x of [-L / 2 + porte * 0.82, -L / 2 + porte * 1.18, L / 2 - porte * 1.18, L / 2 - porte * 0.82]) {
      bloc(g, 0.022, 0.52, 0.025, 0.01, m.bois, x, yc - 0.02, avant + 0.04, 3)
    }
    // Vitrine centrale : intérieur en bois sombre, bande lumineuse et étagères.
    const xv = 0
    const lv = porte * 2
    const fondSombre = new THREE.MeshStandardMaterial({ color: '#2B1C14', roughness: 0.55 })
    bloc(g, lv - 0.02, H - 0.04, 0.02, 0.002, fondSombre, xv, yc, z - P / 2 + 0.03, 1)
    for (const s of [-1, 1]) bloc(g, 0.015, H - 0.04, P - 0.06, 0.002, fondSombre, xv + s * (lv / 2 - 0.01), yc, z, 1)
    for (const y of [0.55, 1.05, 1.55]) bloc(g, lv - 0.04, 0.02, P - 0.08, 0.004, m.bois, xv, y, z - 0.01, 2)
    bloc(g, 0.018, H - 0.2, 0.01, 0.004, m.led, xv + lv * 0.18, yc, z - P / 2 + 0.05, 1)
    const lueur = new THREE.PointLight('#FFB560', 0.9, 1.6, 2)
    lueur.position.set(xv, yc + 0.4, z)
    g.add(lueur)
    const verre = new THREE.MeshPhysicalMaterial({
      color: '#6F8391',
      roughness: 0.04,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      transparent: true,
      opacity: 0.22,
      envMapIntensity: 1.6,
      depthWrite: false,
    })
    const cadre = new THREE.MeshStandardMaterial({ color: '#1C1E21', roughness: 0.35, metalness: 0.6 })
    for (const s of [-1, 1]) {
      const x = xv + (s * porte) / 2
      const vitre = new THREE.Mesh(new THREE.PlaneGeometry(porte - 0.04, H - 0.06), verre)
      vitre.position.set(x, yc, avant + 0.012)
      g.add(vitre)
      for (const dx of [-1, 1]) bloc(g, 0.016, H - 0.02, 0.028, 0.003, cadre, x + dx * (porte / 2 - 0.012), yc, avant + 0.013, 1)
      for (const dy of [-1, 1]) bloc(g, porte - 0.01, 0.016, 0.028, 0.003, cadre, x, yc + dy * (H / 2 - 0.018), avant + 0.013, 1)
    }
    emprises.push([L + 0.2, 0.8, 0, z])
  }

  if (modele === 'table') {
    // Table basse : deux côtés en bois cintré en forme de S, plateau et tablette
    // en verre fumé noir.
    const z = -0.4
    const profondeur = 0.6
    const epaisseur = 0.035
    const chemin = new THREE.CatmullRomCurve3(
      [
        [-0.64, 0.41],
        [-0.46, 0.41],
        [-0.33, 0.37],
        [-0.29, 0.27],
        [-0.34, 0.15],
        [-0.45, 0.06],
        [-0.56, 0.02],
        [-0.68, 0.018],
      ].map(([x, y]) => new THREE.Vector3(x, y, 0)),
      false,
      'centripetal',
    )
    const pts = chemin.getSpacedPoints(60)
    const dessus: THREE.Vector2[] = []
    const dessous: THREE.Vector2[] = []
    for (let i = 0; i < pts.length; i++) {
      const t = chemin.getTangentAt(i / (pts.length - 1))
      const n = new THREE.Vector2(-t.y, t.x).normalize()
      dessus.push(new THREE.Vector2(pts[i].x + (n.x * epaisseur) / 2, pts[i].y + (n.y * epaisseur) / 2))
      dessous.push(new THREE.Vector2(pts[i].x - (n.x * epaisseur) / 2, pts[i].y - (n.y * epaisseur) / 2))
    }
    const profil = new THREE.Shape([...dessus, ...dessous.reverse()])
    const cote = new THREE.ExtrudeGeometry(profil, { depth: profondeur, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 4 })
    cote.translate(0, 0, -profondeur / 2)
    for (const sx of [1, -1]) {
      const c = new THREE.Mesh(cote, m.couleur)
      c.scale.x = sx
      c.position.z = z
      c.castShadow = c.receiveShadow = true
      g.add(c)
    }
    const verreNoir = new THREE.MeshPhysicalMaterial({
      color: '#15130F',
      roughness: 0.04,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      transparent: true,
      opacity: 0.88,
      envMapIntensity: 1.5,
    })
    const plateau = bloc(g, 1.32, 0.012, 0.66, 0.004, verreNoir, 0, 0.434, z, 2)
    plateau.castShadow = true
    const tablette = bloc(g, 1.0, 0.01, 0.56, 0.003, verreNoir, 0, 0.105, z, 2)
    tablette.castShadow = true
    // Pastilles chromées de fixation du plateau.
    const chrome = new THREE.MeshStandardMaterial({ color: '#E8E8E8', metalness: 1, roughness: 0.15 })
    for (const sx of [-1, 1]) {
      for (const dz of [-0.2, 0.2]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.004, 20), chrome)
        p.position.set(sx * 0.56, 0.442, z + dz)
        g.add(p)
      }
    }
    // Petits objets posés sur le plateau.
    const boule = new THREE.Mesh(new THREE.SphereGeometry(0.045, 32, 20), m.or)
    boule.position.set(-0.32, 0.485, z - 0.08)
    boule.castShadow = true
    g.add(boule)
    tasse(g, -0.16, 0.44, z - 0.04, 0.4)
    emprises.push([1.45, 0.8, 0, z])
  }

  return { groupe: g, emprises }
}

/* ------------------------------------------------------------------ */
/* Le grand studio ouvert                                              */
/* ------------------------------------------------------------------ */

/** Place de chaque meuble dans le studio : décalage appliqué au volume construit. */
const PLACES: Record<ModeleId, { x: number; z: number; centre: [number, number, number]; distance: number }> = {
  salon: { x: -2.0, z: 0.6, centre: [-2.0, 0.45, 0.6], distance: 4.2 },
  lit: { x: 1.9, z: -1.6, centre: [1.9, 0.75, -1.9], distance: 4.8 },
  armoire: { x: -0.9, z: -0.93, centre: [-0.9, 1.1, -2.6], distance: 4.6 },
  table: { x: 1.9, z: 1.8, centre: [1.9, 0.3, 1.4], distance: 3.0 },
}

const VUE_ENSEMBLE = { cible: [0, 0.7, -0.4] as [number, number, number], distance: 8.4 }

function construireStudio(scene: THREE.Scene, mobile: boolean, redessiner: () => void) {
  const decor = new THREE.Group()

  // Sol : grands carreaux beige poli. Sur ordinateur, un vrai reflet des meubles
  // passe à travers le carrelage, comme sur un sol lustré.
  const texSol = textureCarrelage()
  texSol.repeat.set(10 / 1.2, 8.5 / 1.2)
  const sol = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 8.5),
    new THREE.MeshPhysicalMaterial({
      map: texSol,
      roughness: 0.16,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
      transparent: !mobile,
      opacity: mobile ? 1 : 0.9,
    }),
  )
  sol.rotation.x = -Math.PI / 2
  sol.position.set(0, 0, 1.2)
  sol.receiveShadow = true
  decor.add(sol)
  if (!mobile) {
    const reflet = new Reflector(new THREE.PlaneGeometry(10, 8.5), {
      textureWidth: 1024,
      textureHeight: 1024,
      color: new THREE.Color('#8C8276'),
    })
    reflet.rotation.x = -Math.PI / 2
    reflet.position.set(0, -0.002, 1.2)
    decor.add(reflet)
  }

  const enduit = new THREE.MeshStandardMaterial({ color: '#E6DED1', roughness: 0.9, bumpMap: textureTrame(), bumpScale: 0.12 })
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

  // Faux-plafond : corniche blanche et bande de lumière chaude en haut des murs.
  const blanc = new THREE.MeshStandardMaterial({ color: '#F7F4EF', roughness: 0.8 })
  const c1 = new THREE.Mesh(new THREE.BoxGeometry(10, 0.16, 0.3), blanc)
  c1.position.set(0, 3.32, -2.85)
  decor.add(c1)
  const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 8.5), blanc)
  c2.position.set(-4.35, 3.32, 1.2)
  decor.add(c2)
  const halo = new THREE.MeshBasicMaterial({ map: textureHalo(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  const h1 = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.1), halo)
  h1.position.set(0, 2.69, -2.995)
  decor.add(h1)
  const h2 = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 1.1), halo)
  h2.rotation.y = Math.PI / 2
  h2.position.set(-4.495, 2.69, 1.2)
  decor.add(h2)

  const plinthe = new THREE.MeshStandardMaterial({ color: '#EDE6DA', roughness: 0.5 })
  const p1 = new THREE.Mesh(new THREE.BoxGeometry(10, 0.08, 0.014), plinthe)
  p1.position.set(0, 0.04, -2.99)
  decor.add(p1)
  const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.08, 8.5), plinthe)
  p2.position.set(-4.49, 0.04, 1.2)
  decor.add(p2)

  // Grande baie vitrée sur le mur de gauche : voilage blanc et rideaux beiges.
  const jour = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.85, 1.7) })
  const vitre = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.7), jour)
  vitre.rotation.y = Math.PI / 2
  vitre.position.set(-4.488, 1.55, 0.2)
  decor.add(vitre)
  const cadre = new THREE.MeshStandardMaterial({ color: '#F3F0EA', roughness: 0.5 })
  for (const [l, h, y, z] of [
    [0.05, 2.75, 1.55, -1.6],
    [0.05, 2.75, 1.55, 2.0],
    [0.04, 2.7, 1.55, 0.2],
  ] as const) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, h, l), cadre)
    b.position.set(-4.47, y, z)
    decor.add(b)
  }
  const voile = new THREE.MeshPhysicalMaterial({
    color: '#FFFFFF',
    roughness: 1,
    transparent: true,
    opacity: 0.72,
    sheen: 1,
    sheenColor: new THREE.Color('#FFFFFF'),
    emissive: '#FFF6E6',
    emissiveIntensity: 0.15,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const rideau = new THREE.MeshPhysicalMaterial({
    color: '#CDB89A',
    roughness: 0.95,
    sheen: 1,
    sheenColor: new THREE.Color('#F2E3CC'),
    side: THREE.DoubleSide,
  })
  const plis = (larg: number, haut: number, freq: number, ampl: number) => {
    const g = new THREE.PlaneGeometry(larg, haut, Math.round(larg * 60), 1)
    const pos = g.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * freq) * ampl)
    g.computeVertexNormals()
    return g
  }
  const v = new THREE.Mesh(plis(3.7, 3.05, 38, 0.03), voile)
  v.rotation.y = Math.PI / 2
  v.position.set(-4.36, 1.62, 0.2)
  decor.add(v)
  for (const z of [-2.0, 2.4]) {
    const r = new THREE.Mesh(plis(0.75, 3.1, 22, 0.05), rideau)
    r.rotation.y = Math.PI / 2
    r.position.set(-4.3, 1.6, z)
    r.castShadow = true
    decor.add(r)
  }
  const tringle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 5.4, 10), new THREE.MeshStandardMaterial({ color: '#B59C74', metalness: 0.8, roughness: 0.35 }))
  tringle.rotation.x = Math.PI / 2
  tringle.position.set(-4.3, 3.17, 0.2)
  decor.add(tringle)

  // Tapis sous le salon et sous le lit.
  const tapisMat = new THREE.MeshPhysicalMaterial({
    color: '#DCCFBB',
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
  const ct = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.66, 0.03), cadreBois)
  ct.position.set(1.9, 2.32, -2.98)
  decor.add(ct)
  const toile = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.58), new THREE.MeshStandardMaterial({ map: textureTableau(), roughness: 0.9 }))
  toile.position.set(1.9, 2.32, -2.963)
  decor.add(toile)

  // Décor végétal tiré des images choisies par la cliente (détourées) :
  // pot de lys roses et rouges dans le salon, vase bleu de marguerites près du lit.
  // Chaque image reste tournée vers la caméra, comme une silhouette découpée.
  const silhouettes: [string, number, number, number][] = [
    ['/3d/decor-lys.webp', -3.35, -1.45, 1.15],
    ['/3d/decor-marguerites.webp', 3.85, -2.4, 1.0],
  ]
  const chargeur = new THREE.TextureLoader()
  const ombreDouce = textureOmbre()
  for (const [url, x, z, hauteur] of silhouettes) {
    chargeur.load(url, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace
      tex.anisotropy = 4
      const img = tex.image as { width: number; height: number }
      const largeur = (hauteur * img.width) / img.height
      const geo = new THREE.PlaneGeometry(largeur, hauteur)
      geo.translate(0, hauteur / 2, 0)
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.3, toneMapped: false, color: '#F2ECE4' })
      const m = new THREE.Mesh(geo, mat)
      m.position.set(x, 0.005, z)
      m.onBeforeRender = (_r, _s, cam) => {
        m.rotation.y = Math.atan2(cam.position.x - m.position.x, cam.position.z - m.position.z)
        m.updateMatrixWorld()
      }
      decor.add(m)
      const o = new THREE.Mesh(
        new THREE.PlaneGeometry(largeur * 0.95, largeur * 0.7),
        new THREE.MeshBasicMaterial({ map: ombreDouce, transparent: true, depthWrite: false, opacity: 0.55 }),
      )
      o.rotation.x = -Math.PI / 2
      o.position.set(x, 0.012, z)
      decor.add(o)
      redessiner()
    })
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
  /** Modèle réel construit, pour reconstruire si le client en change. */
  variante?: string
}

interface Textures {
  bois: THREE.Texture
  trame: THREE.Texture
  capiton: THREE.Texture
  mosaique: THREE.Texture
  couvreLit: THREE.Texture
  matelas: THREE.Texture
}

function nouvellesMatieres(t: Textures): Matieres {
  const texBois = t.bois
  const trame = t.trame
  const capiton = t.capiton.clone()
  capiton.repeat.set(2.6, 1.4)
  capiton.needsUpdate = true
  const mosa = t.mosaique.clone()
  mosa.repeat.set(4, 1)
  mosa.needsUpdate = true
  const velours = t.capiton.clone()
  velours.repeat.set(2.6, 1)
  velours.needsUpdate = true
  const matelas = t.matelas.clone()
  matelas.repeat.set(2, 2.4)
  matelas.needsUpdate = true
  return {
    bois: new THREE.MeshPhysicalMaterial({ map: texBois, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.35 }),
    couleur: new THREE.MeshPhysicalMaterial({ roughness: 0.85 }),
    matelas: new THREE.MeshPhysicalMaterial({ color: '#EEE8DC', roughness: 0.95, sheen: 0.6, sheenColor: new THREE.Color('#FFFFFF'), bumpMap: trame, bumpScale: 0.6 }),
    linge: new THREE.MeshPhysicalMaterial({ color: '#E7DCCB', roughness: 1, sheen: 0.8, sheenColor: new THREE.Color('#FFF8EC'), bumpMap: trame, bumpScale: 1 }),
    coussin: new THREE.MeshPhysicalMaterial({ color: '#E8DCC6', roughness: 1, sheen: 1, sheenColor: new THREE.Color('#FFFFFF'), bumpMap: trame, bumpScale: 1 }),
    metal: new THREE.MeshPhysicalMaterial({ color: '#3B2E22', metalness: 0.85, roughness: 0.32 }),
    ceramique: new THREE.MeshPhysicalMaterial({ color: '#EDE6DA', roughness: 0.25, clearcoat: 0.6 }),
    capiton: new THREE.MeshPhysicalMaterial({
      map: capiton,
      bumpMap: capiton,
      bumpScale: 1.6,
      roughness: 0.6,
      sheen: 1,
      sheenRoughness: 0.35,
    }),
    cuir: new THREE.MeshPhysicalMaterial({ roughness: 0.38, clearcoat: 0.45, clearcoatRoughness: 0.3, bumpMap: trame, bumpScale: 0.15 }),
    or: new THREE.MeshPhysicalMaterial({ color: '#C9A14A', metalness: 1, roughness: 0.28 }),
    laque: new THREE.MeshPhysicalMaterial({ color: '#EEEBE5', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 }),
    mosaique: new THREE.MeshPhysicalMaterial({ map: mosa, metalness: 0.55, roughness: 0.22 }),
    led: new THREE.MeshStandardMaterial({ color: '#FFB25A', emissive: '#FFA040', emissiveIntensity: 2.2 }),
    boisFonce: new THREE.MeshPhysicalMaterial({ map: texBois, color: '#4A2614', roughness: 0.45, clearcoat: 0.5 }),
    velours: new THREE.MeshPhysicalMaterial({
      bumpMap: velours,
      bumpScale: 0.35,
      roughness: 0.85,
      sheen: 1,
      sheenRoughness: 0.3,
    }),
    couvreLit: new THREE.MeshPhysicalMaterial({
      map: t.couvreLit,
      bumpMap: t.couvreLit,
      bumpScale: 0.8,
      roughness: 0.9,
      sheen: 0.7,
      sheenColor: new THREE.Color('#FFFFFF'),
      side: THREE.DoubleSide,
    }),
    housse: new THREE.MeshPhysicalMaterial({
      map: matelas,
      bumpMap: matelas,
      bumpScale: 1,
      roughness: 0.35,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
    }),
  }
}

function teindre(p: PieceConstruite, piece: PieceStudio) {
  const tissu = piece.id === 'salon' || piece.id === 'lit'
  p.matieres.bois.color.set(piece.bois)
  if (piece.variante) {
    // Modèles réels : la couleur habille le capitonnage (doré) ou les coussins (blanc).
    const teinte = new THREE.Color(piece.couleur === 'bois' ? piece.bois : piece.couleur)
    p.matieres.capiton.color.copy(teinte)
    p.matieres.capiton.sheenColor = teinte.clone().lerp(new THREE.Color('#FFF4D6'), 0.6)
    p.matieres.cuir.color.copy(teinte)
    p.matieres.velours.color.copy(teinte)
    p.matieres.velours.sheenColor = teinte.clone().lerp(new THREE.Color('#FFF1C4'), 0.7)
    p.matieres.boisFonce.color.copy(new THREE.Color(piece.bois).multiplyScalar(0.42))
  }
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
  for (const suiveur of (c.userData.suiveurs ?? []) as THREE.MeshPhysicalMaterial[]) {
    suiveur.color.set(piece.couleur === 'bois' ? piece.bois : piece.couleur)
    suiveur.map = piece.couleur === 'bois' ? p.matieres.bois.map : suiveur.bumpMap
    suiveur.needsUpdate = true
  }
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
    textures: Textures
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
    renderer.toneMappingExposure = 0.8
    renderer.shadowMap.enabled = !logiciel
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.shadowMap.autoUpdate = false
    renderer.domElement.style.display = 'block'
    renderer.domElement.setAttribute('role', 'img')
    renderer.domElement.setAttribute('aria-label', 'Aperçu 3D de votre ensemble de meubles dans un studio témoin')
    hote.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#E9E2D7')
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

    construireStudio(scene, mobile, () => dessiner())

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
      textures: { bois: texBois, trame: textureTrame(), capiton: textureCapiton(), mosaique: textureMosaique(), couvreLit: textureCouvreLit(), matelas: textureMatelas() },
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
    const variantes = new Map(pieces.map((p) => [p.id, p.variante]))

    for (const [id, p] of e.construites) {
      const avecCanape = id === 'salon' && p.tissus.length > 0
      if (!voulus.has(id) || (id === 'salon' && !avecCanape && e.canape) || variantes.get(id) !== p.variante) {
        e.scene.remove(p.groupe)
        p.groupe.traverse((o) => (o as THREE.Mesh).geometry?.dispose())
        e.construites.delete(id)
        ombresAChanger = true
      }
    }

    for (const piece of pieces) {
      let p = e.construites.get(piece.id)
      if (!p) {
        const matieres = nouvellesMatieres(e.textures)
        const { groupe: volume, emprises } = construire(piece.id, matieres, piece.variante)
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
        p = { groupe, matieres, tissus, variante: piece.variante }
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
