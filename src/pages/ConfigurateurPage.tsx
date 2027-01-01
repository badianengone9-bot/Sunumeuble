import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, BedDouble, Check, DoorClosed, Info, Maximize2, Plus, Rotate3d, Send, Sofa, Table, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Studio3D, type PieceStudio, type Studio3DHandle } from '../components/configurateur/Studio3D'
import {
  BOIS,
  MODELES,
  VALIDE_PAR_MENUISIERS,
  couleursPour,
  garderCreation,
  messagePourEnsemble,
  ARMOIRE_SELON_CHAMBRE,
  type ChoixPiece,
  type ModeleId,
  type Nuance,
} from '../data/configurateur'

const ICONES: Record<ModeleId, LucideIcon> = {
  salon: Sofa,
  lit: BedDouble,
  armoire: DoorClosed,
  table: Table,
}

interface EtatPiece {
  actif: boolean
  boisId: string
  couleurId: string
  /** Modèle réel choisi, pour les meubles qui en proposent. */
  varianteId?: string
}

const DEPART: Record<ModeleId, EtatPiece> = {
  salon: { actif: true, boisId: 'iroko', couleurId: 'ocre' },
  table: { actif: true, boisId: 'bois-rouge', couleurId: 'bois-naturel' },
  lit: { actif: true, boisId: 'iroko', couleurId: 'dore', varianteId: 'dore' },
  armoire: { actif: true, boisId: 'iroko', couleurId: 'blanc-casse' },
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
    <button type="button" onClick={onClick} aria-pressed={active} className="group flex w-[72px] flex-col items-center gap-1.5 text-center">
      <span
        className={`relative flex h-12 w-12 items-center justify-center rounded-full border transition-transform ${
          active ? 'scale-105 border-[#4B2F13] ring-2 ring-[#A5601A] ring-offset-2 ring-offset-white' : 'border-[#E6DCCB] group-hover:scale-105'
        }`}
        style={{ background: fond }}
      >
        {active && <Check className="h-5 w-5 text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.6)]" strokeWidth={3} />}
      </span>
      <span className={`text-[12.5px] leading-tight ${active ? 'font-semibold text-[#4B2F13]' : 'text-[#7A6650]'}`}>{nuance.nom}</span>
    </button>
  )
}

export function ConfigurateurPage() {
  const navigate = useNavigate()
  const studio = useRef<Studio3DHandle>(null)

  // Un seul état pour toutes les vues : le studio 3D, le récapitulatif et la demande.
  const [ensemble, setEnsemble] = useState(DEPART)
  const [selection, setSelection] = useState<ModeleId>('salon')
  const [cadrage, setCadrage] = useState<ModeleId | null>(null)

  const choix: ChoixPiece[] = useMemo(
    () =>
      MODELES.filter((m) => ensemble[m.id].actif).map((modele) => {
        const e = ensemble[modele.id]
        const couleurs = couleursPour(modele)
        // L'armoire suit la chambre choisie pour le lit.
        const variante =
          modele.id === 'armoire'
            ? ARMOIRE_SELON_CHAMBRE[ensemble.lit.varianteId === 'blanc' ? 'blanc' : 'dore']
            : (modele.variantes?.find((v) => v.id === e.varianteId) ?? modele.variantes?.[0])
        return {
          modele,
          bois: BOIS.find((b) => b.id === e.boisId)!,
          couleur: couleurs.find((c) => c.id === e.couleurId) ?? couleurs[0],
          variante,
        }
      }),
    [ensemble],
  )
  const pieces: PieceStudio[] = useMemo(
    () => choix.map((c) => ({ id: c.modele.id, bois: c.bois.couleur, couleur: c.couleur.couleur, variante: c.variante?.id })),
    [choix],
  )
  const enCours = choix.find((c) => c.modele.id === selection) ?? choix[0]

  function changer(id: ModeleId, maj: Partial<EtatPiece>) {
    setEnsemble((prec) => ({ ...prec, [id]: { ...prec[id], ...maj } }))
  }

  function choisir(id: ModeleId) {
    if (!ensemble[id].actif) changer(id, { actif: true })
    setSelection(id)
    setCadrage(id)
  }

  function retirer(id: ModeleId) {
    if (choix.length <= 1) return
    changer(id, { actif: false })
    if (selection === id) {
      const autre = choix.find((c) => c.modele.id !== id)!
      setSelection(autre.modele.id)
    }
    setCadrage(null)
  }

  function envoyer() {
    const photo = studio.current?.capturer() ?? ''
    garderCreation({ photo, message: messagePourEnsemble(choix), enregistreeLe: Date.now() })
    navigate('/demande-sur-mesure?depuis=3d')
  }

  const exemple = !VALIDE_PAR_MENUISIERS.bois || !VALIDE_PAR_MENUISIERS.couleurs

  return (
    <section className="mx-auto max-w-[1240px] px-5 pb-20 pt-8 sm:px-8">
      <Link to="/" className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#A5601A] hover:text-[#8E5013]">
        <ArrowLeft className="h-4 w-4" />
        Retour
      </Link>
      <p className="mt-4 text-[12px] font-bold uppercase tracking-[0.09em] text-[#A5601A]">Studio 3D</p>
      <h1 className="mt-1 font-display text-[30px] font-bold leading-tight text-[#4B2F13] sm:text-[42px]">Composez votre intérieur</h1>
      <p className="mt-2 max-w-[600px] text-[15px] text-[#6B543E]">
        Ajoutez vos meubles, choisissez le bois et la couleur de chacun. Un menuisier fabrique tout l’ensemble.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_390px]">
        <div className="sticky top-[88px] z-10 lg:top-24 lg:self-start">
          <div className="relative h-[40vh] min-h-[260px] overflow-hidden rounded-[22px] border border-[#E6DCCB] bg-[#ECE3D6] shadow-[0_18px_40px_rgba(75,47,19,0.08)] lg:h-[620px]">
            <Studio3D ref={studio} pieces={pieces} focus={cadrage} />
            <button
              type="button"
              onClick={() => setCadrage(null)}
              className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-[12.5px] font-semibold text-[#4B2F13] shadow-sm backdrop-blur hover:bg-white"
            >
              <Maximize2 className="h-3.5 w-3.5 text-[#A5601A]" />
              Vue d’ensemble
            </button>
            <div className="pointer-events-none absolute right-3 top-3 rounded-full bg-[#4B2F13]/80 px-3 py-1 text-[11.5px] font-semibold text-white">
              Image 3D indicative
            </div>
            <div className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1.5 text-[12.5px] font-medium text-[#4B2F13] backdrop-blur">
              <Rotate3d className="h-4 w-4 text-[#A5601A]" />
              Glissez pour tourner, pincez pour zoomer
            </div>
          </div>
          <p className="mt-2 hidden text-[11.5px] text-[#9D8A74] lg:block">
            Canapé 3D : Wayfair, licence CC BY 4.0. Lumière d’appartement : Poly Haven (CC0).
          </p>
        </div>

        <div className="space-y-5">
          <fieldset className="rounded-[20px] border border-[#E6DCCB] bg-white p-5">
            <legend className="sr-only">Votre ensemble</legend>
            <p className="text-[15px] font-bold text-[#4B2F13]">1. Votre ensemble</p>
            <p className="mt-0.5 text-[13px] text-[#7A6650]">Touchez un meuble pour l’ajouter ou le modifier.</p>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {MODELES.map((m) => {
                const Icone = ICONES[m.id]
                const actif = ensemble[m.id].actif
                const choisi = actif && enCours?.modele.id === m.id
                return (
                  <div key={m.id} className="relative">
                    <button
                      type="button"
                      onClick={() => choisir(m.id)}
                      aria-pressed={choisi}
                      className={`flex h-[84px] w-full flex-col items-start justify-between rounded-[14px] border p-3 text-left transition-colors ${
                        choisi
                          ? 'border-[#A5601A] bg-[#F6E7D1]'
                          : actif
                            ? 'border-[#D9C3A3] bg-[#FBF6EE] hover:border-[#C9822A]'
                            : 'border-dashed border-[#D8C8B2] bg-white hover:border-[#C9822A]'
                      }`}
                    >
                      <Icone className={`h-6 w-6 ${actif ? 'text-[#A5601A]' : 'text-[#B5A38C]'}`} strokeWidth={1.7} />
                      <span className="flex items-center gap-1 text-[13.5px] font-semibold text-[#4B2F13]">
                        {!actif && <Plus className="h-3.5 w-3.5 text-[#A5601A]" />}
                        {m.court}
                        {actif && <Check className="h-3.5 w-3.5 text-[#3F7D43]" strokeWidth={3} />}
                      </span>
                    </button>
                    {actif && choix.length > 1 && (
                      <button
                        type="button"
                        onClick={() => retirer(m.id)}
                        aria-label={`Retirer ${m.court} de l’ensemble`}
                        className="absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-full text-[#7A6650] hover:bg-white hover:text-[#B23A2B]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </fieldset>

          {enCours && (
            <fieldset className="rounded-[20px] border border-[#E6DCCB] bg-white p-5">
              <legend className="sr-only">Personnaliser {enCours.modele.court}</legend>
              <p className="text-[15px] font-bold text-[#4B2F13]">2. Personnaliser : {enCours.modele.court}</p>
              {enCours.modele.variantes && (
                <>
                  <p className="mt-3 text-[13.5px] font-semibold text-[#4B2F13]">Le modèle</p>
                  <p className="mt-0.5 text-[12.5px] text-[#7A6650]">Reproduits en 3D d’après de vraies réalisations de nos menuisiers.</p>
                  <div className="mt-2 grid grid-cols-2 gap-2.5">
                    {enCours.modele.variantes.map((v) => {
                      const actif = v.id === enCours.variante?.id
                      return (
                        <button
                          key={v.id}
                          type="button"
                          aria-pressed={actif}
                          onClick={() => changer(enCours.modele.id, { varianteId: v.id, couleurId: v.couleurDepart })}
                          className={`overflow-hidden rounded-[14px] border text-left transition-colors ${
                            actif ? 'border-[#A5601A] bg-[#F6E7D1] ring-2 ring-[#A5601A]/30' : 'border-[#E6DCCB] bg-white hover:border-[#C9822A]'
                          }`}
                        >
                          <img src={v.photo} alt={`Vraie réalisation : ${v.court}`} className="aspect-[4/3] w-full object-cover" loading="lazy" />
                          <span className="block px-2.5 pb-2 pt-1.5">
                            <span className="flex items-center gap-1 text-[13px] font-semibold text-[#4B2F13]">
                              {v.court}
                              {actif && <Check className="h-3.5 w-3.5 text-[#3F7D43]" strokeWidth={3} />}
                            </span>
                            <span className="block text-[11.5px] text-[#7A6650]">Réalisation de {v.menuisier}</span>
                          </span>
                        </button>
                      )
                    })}
                  </div>
                  {enCours.variante && <p className="mt-2 text-[12.5px] leading-relaxed text-[#6B543E]">{enCours.variante.description}</p>}
                </>
              )}
              {(!enCours.variante || enCours.variante.boisVisible) && (
                <>
                  <p className="mt-4 text-[13.5px] font-semibold text-[#4B2F13]">Le bois</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {BOIS.map((b) => (
                      <Pastille
                        key={b.id}
                        nuance={b}
                        bois={b.couleur}
                        active={b.id === enCours.bois.id}
                        onClick={() => changer(enCours.modele.id, { boisId: b.id })}
                      />
                    ))}
                  </div>
                </>
              )}
              <p className="mt-4 text-[13.5px] font-semibold text-[#4B2F13]">{enCours.modele.partieCouleur}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {couleursPour(enCours.modele).map((c) => (
                  <Pastille
                    key={c.id}
                    nuance={c}
                    bois={enCours.bois.couleur}
                    active={c.id === enCours.couleur.id}
                    onClick={() => changer(enCours.modele.id, { couleurId: c.id })}
                  />
                ))}
              </div>
            </fieldset>
          )}

          <div className="rounded-[20px] border border-[#E6DCCB] bg-[#F7F1E8] p-5">
            <p className="text-[15px] font-bold text-[#4B2F13]">
              Votre ensemble · {choix.length} meuble{choix.length > 1 ? 's' : ''}
            </p>
            <ul className="mt-3 space-y-2.5">
              {choix.map((c) => (
                <li key={c.modele.id} className="text-[13.5px]">
                  <span className="font-semibold text-[#4B2F13]">{c.variante ? `${c.modele.court} · ${c.variante.court}` : c.modele.court}</span>
                  <span className="text-[#7A6650]">
                    {' '}
                    · {c.variante && !c.variante.boisVisible ? 'Laqué' : c.bois.nom} · {c.couleur.nom}
                  </span>
                  <span className="block text-[12.5px] text-[#9D8A74]">{c.variante?.dimensions ?? c.modele.dimensions}</span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={envoyer}
              className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-[12px] bg-[#A5601A] text-[15px] font-semibold text-white transition-colors hover:bg-[#8E5013]"
            >
              <Send className="h-4 w-4" />
              Envoyer à un menuisier
            </button>
            <p className="mt-3 text-center text-[12.5px] text-[#7A6650]">
              Un seul devis pour tout l’ensemble. Vous ne payez rien maintenant.
            </p>
          </div>

          {exemple && (
            <p className="flex gap-2 text-[12.5px] leading-relaxed text-[#7A6650]">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              Les bois, couleurs et dimensions sont des exemples. Le menuisier vous confirme le rendu final dans son devis.
            </p>
          )}
          <p className="text-[11.5px] text-[#9D8A74] lg:hidden">
            Canapé 3D : Wayfair, licence CC BY 4.0. Lumière d’appartement : Poly Haven (CC0).
          </p>
        </div>
      </div>
    </section>
  )
}

export default ConfigurateurPage
