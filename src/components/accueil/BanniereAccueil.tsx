import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { MEUBLES_BANNIERE, type MeubleBanniere } from '../../data/accueil'
import { useLargeur, useMedia, useMoinsDeMouvement } from './outils'

/** Scène de la maquette : 1280 × 720, panneau clair à partir de x = 946. */
const SCENE_L = 1280
const SCENE_H = 720
const PANNEAU_X = 946
/** Décalage d'un meuble qui arrive (depuis la droite) ou qui part (vers la gauche). */
const GLISSE = 70
/** Arrivée : 0,4 s d'attente puis 1,4 s d'animation ; ensuite un meuble toutes les 3 s. */
const ATTENTE_ARRIVEE = 400
const DUREE_ARRIVEE = 1400
const DUREE_PRODUIT = 3000

function Boutons({ pleineLargeur = false }: { pleineLargeur?: boolean }) {
  const base =
    'inline-flex h-[54px] items-center justify-center rounded-[12px] px-7 text-[16px] font-semibold transition-colors'
  return (
    <div className={`flex gap-3 ${pleineLargeur ? 'flex-col sm:flex-row' : ''}`}>
      <Link to="/realisations" className={`${base} bg-ochre text-white hover:bg-ochre-hover`}>
        Découvrir la boutique
      </Link>
      <Link
        to="/creer-mon-meuble"
        className={`${base} border-[1.5px] border-espresso text-espresso hover:bg-espresso hover:text-white`}
      >
        Créer mon meuble en 3D
      </Link>
    </div>
  )
}

function Infos({ meuble, visible, className = '' }: { meuble: MeubleBanniere; visible: boolean; className?: string }) {
  const contenu = <span className="text-[13px] font-semibold uppercase tracking-[0.12em] text-espresso/75">{meuble.nom}</span>
  const cls = `flex flex-col gap-1 transition-opacity ${visible ? 'opacity-100 delay-[350ms] duration-500' : 'pointer-events-none opacity-0 duration-200'} ${className}`
  return meuble.produitId ? (
    <Link to={`/realisations/${meuble.produitId}`} className={cls} aria-hidden={!visible} tabIndex={visible ? 0 : -1}>
      {contenu}
    </Link>
  ) : (
    <div className={cls} aria-hidden={!visible}>
      {contenu}
    </div>
  )
}

function Vignettes({
  actif,
  choisir,
  horizontal = false,
}: {
  actif: number
  choisir: (i: number) => void
  horizontal?: boolean
}) {
  return (
    <div className={`flex ${horizontal ? 'flex-row gap-4' : 'flex-col gap-[27px]'}`} role="tablist" aria-label="Meubles de la bannière">
      {MEUBLES_BANNIERE.map((m, i) => (
        <button
          key={m.id}
          type="button"
          role="tab"
          aria-selected={i === actif}
          aria-label={m.alt}
          onClick={() => choisir(i)}
          className={`flex h-[52px] w-[52px] items-center justify-center rounded-full border-[1.5px] transition-colors ${
            i === actif ? 'border-espresso' : 'border-transparent'
          }`}
        >
          <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-white">
            <img src={m.image} alt="" className="h-8 w-8 object-contain" />
          </span>
        </button>
      ))}
    </div>
  )
}

/**
 * Bannière animée de l'accueil (maquette « Version B · Bannière animée ») :
 * le meuble arrive au centre et grandit, le titre apparaît, le panneau clair
 * glisse, puis les meubles défilent automatiquement.
 */
export function BanniereAccueil() {
  const grand = useMedia('(min-width: 1024px)')
  const calme = useMoinsDeMouvement()
  const [pret, setPret] = useState(calme)
  const [actif, setActif] = useState(0)
  const [precedent, setPrecedent] = useState<number | null>(null)
  const [enPause, setEnPause] = useState(false)
  const [scene, largeur] = useLargeur<HTMLDivElement>()

  useEffect(() => {
    if (calme) {
      setPret(true)
      return
    }
    const t = window.setTimeout(() => setPret(true), ATTENTE_ARRIVEE)
    return () => window.clearTimeout(t)
  }, [calme])

  useEffect(() => {
    if (!pret || enPause || calme || MEUBLES_BANNIERE.length < 2) return
    const t = window.setTimeout(
      () => {
        setPrecedent(actif)
        setActif((a) => (a + 1) % MEUBLES_BANNIERE.length)
      },
      DUREE_PRODUIT + (precedent === null ? DUREE_ARRIVEE : 0),
    )
    return () => window.clearTimeout(t)
  }, [pret, actif, enPause, calme, precedent])

  const choisir = (i: number) => {
    if (i === actif) return
    setPrecedent(actif)
    setActif(i)
  }

  const meuble = MEUBLES_BANNIERE[actif]
  const echelle = Math.min(1, (largeur || SCENE_L) / SCENE_L)

  if (!grand) {
    // Téléphone et tablette : texte au-dessus, meuble en dessous.
    return (
      <section
        className="relative overflow-hidden bg-[#EFE3D2]"
        onMouseEnter={() => setEnPause(true)}
        onMouseLeave={() => setEnPause(false)}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-[-160px] h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.75),rgba(255,255,255,0)_70%)]"
        />
        <div className="relative mx-auto max-w-[680px] px-5 pb-10 pt-10 sm:px-8 sm:pt-14">
          <p
            className={`font-display text-[17px] italic text-ochre transition-all duration-700 sm:text-[20px] ${pret ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}
          >
            Fait main par des menuisiers du Sénégal
          </p>
          <h1 className="mt-3 font-display text-[40px] font-bold leading-[1.1] text-espresso sm:text-[54px]">
            <span className={`transition-opacity duration-1000 ${pret ? 'opacity-100' : 'opacity-25'}`}>Votre intérieur </span>
            <span className={`block transition-all duration-1000 ${pret ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'}`}>
              mérite un vrai <span className="text-ochre">savoir-faire.</span>
            </span>
          </h1>
          <p
            className={`mt-4 text-[16px] leading-[1.6] text-muted transition-all delay-200 duration-1000 sm:text-[18px] ${pret ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'}`}
          >
            Des meubles prêts à livrer ou fabriqués sur commande, à payer par Wave ou Orange Money.
          </p>
          <div className={`mt-7 transition-all delay-300 duration-1000 ${pret ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'}`}>
            <Boutons pleineLargeur />
          </div>

          <div className="relative mt-10 overflow-hidden rounded-[24px] bg-[#FBF7F1] px-4 pb-5 pt-4">
            <div className="relative mx-auto aspect-[4/3] max-h-[360px] w-full">
              {MEUBLES_BANNIERE.map((m, i) => {
                const place = i === actif ? 'translate-x-0 opacity-100' : i === precedent ? '-translate-x-12 opacity-0' : 'translate-x-12 opacity-0'
                return (
                  <img
                    key={m.id}
                    src={m.image}
                    alt={i === actif ? m.alt : ''}
                    aria-hidden={i !== actif}
                    className={`absolute inset-0 h-full w-full object-contain transition-all duration-[900ms] ease-in-out ${pret ? place : 'scale-50 opacity-0'}`}
                  />
                )
              })}
              <div aria-hidden className="absolute bottom-[4%] left-1/2 h-6 w-3/5 -translate-x-1/2 rounded-[50%] bg-[#4B2F13]/15 blur-md" />
            </div>
            <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
              <div className="relative min-h-[24px] flex-1">
                {MEUBLES_BANNIERE.map((m, i) => (
                  <Infos key={m.id} meuble={m} visible={pret && i === actif} className="absolute left-0 top-0 items-start" />
                ))}
              </div>
              <Vignettes actif={actif} choisir={choisir} horizontal />
            </div>
          </div>
        </div>
      </section>
    )
  }

  // Ordinateur : la scène de la maquette, mise à l'échelle entre 1024 et 1280 px.
  const panneauDroite = `calc(50% + ${(PANNEAU_X - SCENE_L / 2) * echelle}px)`
  return (
    <section
      className="relative overflow-hidden bg-[#EFE3D2]"
      style={{ height: SCENE_H * echelle }}
      onMouseEnter={() => setEnPause(true)}
      onMouseLeave={() => setEnPause(false)}
    >
      {/* Le panneau clair continue jusqu'au bord de l'écran sur les grands écrans. */}
      <div
        aria-hidden
        className="absolute inset-y-0 right-0 bg-[#FBF7F1] ease-in-out"
        style={{
          left: panneauDroite,
          transform: pret ? 'translateX(0)' : 'translateX(100vw)',
          transition: `transform ${DUREE_ARRIVEE}ms ease-in-out`,
        }}
      />
      <div ref={scene} className="relative mx-auto h-full max-w-[1280px]">
        <div
          className="absolute left-0 top-0 origin-top-left"
          style={{ width: SCENE_L, height: SCENE_H, transform: `scale(${echelle})` }}
        >
          <div
            aria-hidden
            className="pointer-events-none absolute left-[200px] top-[-300px] h-[900px] w-[900px] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.8),rgba(255,255,255,0)_65%)]"
          />
          {/* Ombre au sol */}
          <div
            aria-hidden
            className="absolute rounded-[50%] bg-[#4B2F13]/20 blur-[14px] ease-in-out"
            style={{
              left: pret ? 660 : 600,
              top: pret ? 578 : 405,
              width: pret ? 380 : 80,
              height: pret ? 38 : 12,
              transition: `all ${DUREE_ARRIVEE}ms ease-in-out`,
            }}
          />
          {MEUBLES_BANNIERE.map((m, i) => {
            const [g, h, l, ht] = m.cadre
            let style: React.CSSProperties
            if (!pret) {
              // Arrivée : le premier meuble, tout petit, au centre.
              style = { left: 575, top: 290, width: 130, height: 136, opacity: i === 0 ? 1 : 0 }
            } else {
              const decalage = i === actif ? 0 : i === precedent ? -GLISSE : GLISSE
              style = { left: g + decalage, top: h, width: l, height: ht, opacity: i === actif ? 1 : 0 }
            }
            const duree = precedent === null && i === actif ? DUREE_ARRIVEE : 900
            const img = (
              <img
                src={m.image}
                alt={i === actif ? m.alt : ''}
                className="h-full w-full object-contain"
                draggable={false}
              />
            )
            const cls = 'absolute'
            const s = { ...style, transition: `all ${duree}ms ease-in-out` }
            return m.produitId && i === actif ? (
              <Link key={m.id} to={`/realisations/${m.produitId}`} className={cls} style={s}>
                {img}
              </Link>
            ) : (
              <div key={m.id} className={`${cls} pointer-events-none`} style={s} aria-hidden={i !== actif}>
                {img}
              </div>
            )
          })}

          <div className="absolute left-16 top-[118px]" style={{ width: 520 }}>
            <p
              className="font-display text-[20px] italic text-ochre transition-opacity"
              style={{ opacity: pret ? 1 : 0, transitionDuration: `${DUREE_ARRIVEE}ms` }}
            >
              Fait main par des menuisiers du Sénégal
            </p>
            <h1
              className="mt-[22px] font-display text-[64px] font-bold leading-[70px] text-espresso transition-transform ease-in-out"
              style={{ transform: pret ? 'none' : 'translateY(30px)', transitionDuration: `${DUREE_ARRIVEE}ms` }}
            >
              <span className="transition-opacity" style={{ opacity: pret ? 1 : 0.25, transitionDuration: `${DUREE_ARRIVEE}ms` }}>
                Votre intérieur
              </span>
              <span className="block transition-opacity" style={{ opacity: pret ? 1 : 0, transitionDuration: `${DUREE_ARRIVEE}ms` }}>
                mérite un vrai
                <br />
                <span className="text-ochre">savoir-faire.</span>
              </span>
            </h1>
          </div>
          <p
            className="absolute left-16 top-[399px] w-[460px] text-[18px] leading-[28px] text-muted transition-opacity"
            style={{ opacity: pret ? 1 : 0, transitionDuration: `${DUREE_ARRIVEE}ms` }}
          >
            Des meubles prêts à livrer ou fabriqués sur commande, à payer par Wave ou Orange Money.
          </p>
          <div
            className="absolute left-16 top-[483px] transition-all ease-in-out"
            style={{
              opacity: pret ? 1 : 0,
              transform: pret ? 'none' : 'translateY(20px)',
              transitionDuration: `${DUREE_ARRIVEE}ms`,
            }}
          >
            <Boutons />
          </div>

          <div
            className="absolute left-[1180px] top-[264px] transition-opacity"
            style={{ opacity: pret ? 1 : 0, transitionDuration: `${DUREE_ARRIVEE}ms` }}
          >
            <Vignettes actif={actif} choisir={choisir} />
          </div>
          <div className="absolute right-[153px] top-[560px]">
            {MEUBLES_BANNIERE.map((m, i) => (
              <Infos key={m.id} meuble={m} visible={pret && i === actif} className="absolute right-0 top-0 items-end whitespace-nowrap" />
            ))}
          </div>
        </div>
      </div>
      <span className="sr-only" aria-live="polite">
        {pret ? meuble.nom : ''}
      </span>
    </section>
  )
}
