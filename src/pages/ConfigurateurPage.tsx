import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, BedDouble, Check, DoorClosed, Info, Rotate3d, Send, Sofa, Table } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Studio3D, type Studio3DHandle } from '../components/configurateur/Studio3D'
import {
  BOIS,
  MODELES,
  VALIDE_PAR_MENUISIERS,
  couleursPour,
  garderCreation,
  messagePourMenuisier,
  type ModeleId,
  type Nuance,
} from '../data/configurateur'

const ICONES: Record<ModeleId, LucideIcon> = {
  salon: Sofa,
  lit: BedDouble,
  armoire: DoorClosed,
  table: Table,
}

function Pastille({
  nuance,
  active,
  bois,
  onClick,
}: {
  nuance: Nuance
  active: boolean
  bois: string
  onClick: () => void
}) {
  const fond =
    nuance.couleur === 'bois'
      ? `repeating-linear-gradient(100deg, ${bois} 0 6px, color-mix(in srgb, ${bois} 80%, black) 6px 8px)`
      : nuance.couleur
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className="group flex w-[72px] flex-col items-center gap-1.5 text-center"
    >
      <span
        className={`relative flex h-12 w-12 items-center justify-center rounded-full border transition-transform ${
          active ? 'scale-105 border-[#4B2F13] ring-2 ring-[#A5601A] ring-offset-2 ring-offset-white' : 'border-[#E6DCCB] group-hover:scale-105'
        }`}
        style={{ background: fond }}
      >
        {active && (
          <Check className="h-5 w-5 text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.6)]" strokeWidth={3} />
        )}
      </span>
      <span className={`text-[12.5px] leading-tight ${active ? 'font-semibold text-[#4B2F13]' : 'text-[#7A6650]'}`}>
        {nuance.nom}
      </span>
    </button>
  )
}

export function ConfigurateurPage() {
  const navigate = useNavigate()
  const studio = useRef<Studio3DHandle>(null)

  // Un seul état pour toutes les vues : le studio 3D, le récapitulatif et la demande.
  const [modeleId, setModeleId] = useState<ModeleId>('salon')
  const [boisId, setBoisId] = useState(BOIS[1].id)
  const [couleurId, setCouleurId] = useState('ocre')

  const modele = MODELES.find((m) => m.id === modeleId)!
  const bois = BOIS.find((b) => b.id === boisId)!
  const couleurs = useMemo(() => couleursPour(modele), [modele])
  const couleur = couleurs.find((c) => c.id === couleurId) ?? couleurs[0]

  function choisirModele(id: ModeleId) {
    setModeleId(id)
    const suivant = MODELES.find((m) => m.id === id)!
    if (!couleursPour(suivant).some((c) => c.id === couleurId)) setCouleurId('sable')
  }

  function envoyer() {
    const photo = studio.current?.capturer() ?? ''
    garderCreation({
      photo,
      message: messagePourMenuisier(modele, bois, couleur),
      enregistreeLe: Date.now(),
    })
    navigate('/demande-sur-mesure?depuis=3d')
  }

  const exemple = !VALIDE_PAR_MENUISIERS.bois || !VALIDE_PAR_MENUISIERS.couleurs

  return (
    <section className="mx-auto max-w-[1200px] px-5 pb-20 pt-8 sm:px-8">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#A5601A] hover:text-[#8E5013]"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour
      </Link>
      <p className="mt-4 text-[12px] font-bold uppercase tracking-[0.09em] text-[#A5601A]">Studio 3D</p>
      <h1 className="mt-1 font-display text-[30px] font-bold leading-tight text-[#4B2F13] sm:text-[42px]">
        Créez votre meuble
      </h1>
      <p className="mt-2 max-w-[560px] text-[15px] text-[#6B543E]">
        Choisissez le meuble, le bois et la couleur. Un menuisier le fabrique pour vous.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        {/* Salon témoin en 3D */}
        <div className="sticky top-[88px] z-10 h-[40vh] min-h-[260px] overflow-hidden rounded-[22px] border border-[#E6DCCB] bg-[#EFE7DB] shadow-[0_18px_40px_rgba(75,47,19,0.08)] lg:top-24 lg:h-[600px]">
          <Studio3D
            ref={studio}
            modele={modeleId}
            bois={bois.couleur}
            couleur={couleur.couleur}
            matiereCouleur={modeleId === 'salon' || modeleId === 'lit' ? 'tissu' : 'peinture'}
          />
          <div className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1.5 text-[12.5px] font-medium text-[#4B2F13] backdrop-blur">
            <Rotate3d className="h-4 w-4 text-[#A5601A]" />
            Glissez pour tourner, pincez pour zoomer
          </div>
          <div className="pointer-events-none absolute right-3 top-3 rounded-full bg-[#4B2F13]/80 px-3 py-1 text-[11.5px] font-semibold text-white">
            Image 3D indicative
          </div>
        </div>

        {/* Choix */}
        <div className="space-y-5">
          <fieldset className="rounded-[20px] border border-[#E6DCCB] bg-white p-5">
            <legend className="sr-only">Le meuble</legend>
            <p className="text-[15px] font-bold text-[#4B2F13]">1. Le meuble</p>
            <div className="mt-3 grid grid-cols-4 gap-2">
              {MODELES.map((m) => {
                const Icone = ICONES[m.id]
                const actif = m.id === modeleId
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={actif}
                    onClick={() => choisirModele(m.id)}
                    className={`flex h-[76px] flex-col items-center justify-center gap-1.5 rounded-[14px] border text-[13px] font-semibold transition-colors ${
                      actif
                        ? 'border-[#A5601A] bg-[#F6E7D1] text-[#4B2F13]'
                        : 'border-[#E6DCCB] text-[#7A6650] hover:border-[#C9822A]'
                    }`}
                  >
                    <Icone className={`h-6 w-6 ${actif ? 'text-[#A5601A]' : ''}`} strokeWidth={1.7} />
                    {m.court}
                  </button>
                )
              })}
            </div>
          </fieldset>

          <fieldset className="rounded-[20px] border border-[#E6DCCB] bg-white p-5">
            <legend className="sr-only">Le bois</legend>
            <p className="text-[15px] font-bold text-[#4B2F13]">2. Le bois</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {BOIS.map((b) => (
                <Pastille key={b.id} nuance={b} bois={b.couleur} active={b.id === boisId} onClick={() => setBoisId(b.id)} />
              ))}
            </div>
          </fieldset>

          <fieldset className="rounded-[20px] border border-[#E6DCCB] bg-white p-5">
            <legend className="sr-only">{modele.partieCouleur}</legend>
            <p className="text-[15px] font-bold text-[#4B2F13]">3. {modele.partieCouleur}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {couleurs.map((c) => (
                <Pastille
                  key={c.id}
                  nuance={c}
                  bois={bois.couleur}
                  active={c.id === couleur.id}
                  onClick={() => setCouleurId(c.id)}
                />
              ))}
            </div>
          </fieldset>

          <div className="rounded-[20px] border border-[#E6DCCB] bg-[#F7F1E8] p-5">
            <p className="text-[15px] font-bold text-[#4B2F13]">Votre meuble</p>
            <dl className="mt-3 space-y-1.5 text-[14px]">
              <div className="flex justify-between gap-4">
                <dt className="text-[#7A6650]">Meuble</dt>
                <dd className="text-right font-semibold text-[#4B2F13]">{modele.court}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#7A6650]">Bois</dt>
                <dd className="text-right font-semibold text-[#4B2F13]">{bois.nom}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#7A6650]">{modele.partieCouleur}</dt>
                <dd className="text-right font-semibold text-[#4B2F13]">{couleur.nom}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#7A6650]">Dimensions</dt>
                <dd className="text-right font-semibold text-[#4B2F13]">{modele.dimensions}</dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={envoyer}
              className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-[12px] bg-[#A5601A] text-[15px] font-semibold text-white transition-colors hover:bg-[#8E5013]"
            >
              <Send className="h-4 w-4" />
              Envoyer à un menuisier
            </button>
            <p className="mt-3 text-center text-[12.5px] text-[#7A6650]">
              Le menuisier vous envoie un devis. Vous ne payez rien maintenant.
            </p>
          </div>

          {exemple && (
            <p className="flex gap-2 text-[12.5px] leading-relaxed text-[#7A6650]">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              Les bois, couleurs et dimensions sont des exemples. Le menuisier vous confirme le rendu final dans son devis.
            </p>
          )}
        </div>
      </div>
    </section>
  )
}

export default ConfigurateurPage
