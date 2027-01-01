import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowUp, Check, Mic, Minus, Sparkles, X } from 'lucide-react'
import { useCatalog } from '../context/PublicationsContext'
import { formatFcfa } from '../data/catalog'
import type { FurnitureCategory, Product } from '../types'

/**
 * Assistant de la plateforme (maquette « Assistant IA ») : il comprend des demandes
 * simples (type de meuble, pièce, budget) et propose les meubles du catalogue.
 * Il reste ouvert quand on change de page.
 */

type Action = { libelle: string; lien?: string; dire?: string }
interface Message {
  id: number
  auteur: 'assistant' | 'client'
  texte: string
  produits?: Product[]
  actions?: Action[]
  vocal?: boolean
}

const BIENVENUE =
  'Bonjour ! Je suis l’assistant de SUNU MEUBLE. Dites-moi ce que vous cherchez : un meuble, une pièce à aménager, un budget… On regarde ensemble.'
const SUGGESTIONS = ['Un lit pour ma chambre', 'Une table pour 6 personnes', 'Un salon à moins de 400 000 FCFA', 'Je ne sais pas encore']
const PIECES = ['Chambre', 'Salon', 'Salle à manger', 'Cuisine']
const CLE_SALUT = 'sunu-assistant-salut'

const MOTS: [RegExp, FurnitureCategory][] = [
  [/chambre/, 'Chambres'],
  [/\blits?\b|matelas|t[eê]te de lit/, 'Lits'],
  [/armoire|placard|dressing|penderie|garde-robe/, 'Armoires'],
  [/salon|canap|fauteuil|sofa|table basse/, 'Salons'],
  [/\btables?\b|salle [àa] manger|chaise/, 'Tables'],
  [/cuisine/, 'Cuisines'],
  [/\bportes?\b/, 'Portes'],
]
const NOM_CATEGORIE: Record<FurnitureCategory, [string, string]> = {
  Lits: ['lits', 'Voir tous les lits'],
  Armoires: ['armoires', 'Voir toutes les armoires'],
  Salons: ['meubles de salon', 'Voir tous les salons'],
  Tables: ['tables', 'Voir toutes les tables'],
  Cuisines: ['cuisines', 'Voir les cuisines'],
  Portes: ['portes', 'Voir les portes'],
  Chambres: ['chambres à coucher', 'Voir les chambres'],
}

/** Budget écrit en chiffres : « 200 000 », « 200000 fcfa », « 150k », « 200 mille ». */
function lireBudget(t: string): number | null {
  const m = t.match(/(\d[\d\s.]*)\s*(k|mille|000)?\s*(f|fcfa|francs?|cfa)?/g)
  if (!m) return null
  let meilleur: number | null = null
  for (const bloc of m) {
    const chiffres = bloc.replace(/[^\d]/g, '')
    if (!chiffres) continue
    let n = parseInt(chiffres, 10)
    if (/k|mille/.test(bloc)) n *= 1000
    if (n >= 10000 && (meilleur === null || n > meilleur)) meilleur = n
  }
  return meilleur
}

function repondre(demande: string, catalogue: Product[]): Omit<Message, 'id' | 'auteur'> {
  const t = demande.toLowerCase()
  if (/ne sais pas|sais pas encore|aucune id[ée]e|conseil/.test(t)) {
    return {
      texte: 'Pas de souci, on va trouver ensemble ! Pour quelle pièce cherchez-vous un meuble ?',
      actions: PIECES.map((p) => ({ libelle: p, dire: p })),
    }
  }
  const categorie = t.includes('salle à manger') || t.includes('salle a manger') ? 'Tables' : MOTS.find(([r]) => r.test(t))?.[1]
  const budget = lireBudget(t)
  const dispo = /dispo|tout de suite|d[ée]j[àa] fabriqu/.test(t) ? 'disponible' : /sur commande|sur mesure/.test(t) ? 'sur-commande' : null

  if (!categorie) {
    return {
      texte:
        'Je n’ai pas bien compris le meuble que vous cherchez. Vous pouvez me dire par exemple « un lit à moins de 200 000 FCFA » ou choisir une pièce :',
      actions: PIECES.map((p) => ({ libelle: p, dire: p })),
    }
  }

  let liste = catalogue.filter((p) => p.category === categorie && !p.priceOnQuote)
  if (/table basse/.test(t)) liste = catalogue.filter((p) => /table basse/i.test(p.title) || p.id.includes('table-basse'))
  if (budget) liste = liste.filter((p) => p.priceFcfa <= budget)
  if (dispo) liste = liste.filter((p) => p.availability === dispo)
  liste = [...liste].sort((a, b) => (a.availability === b.availability ? a.priceFcfa - b.priceFcfa : a.availability === 'disponible' ? -1 : 1))
  const [nom, voirTout] = NOM_CATEGORIE[categorie]
  const suite: Action[] = [
    { libelle: voirTout, lien: `/realisations?categorie=${categorie}` },
    { libelle: 'Demande sur mesure', lien: '/demande-sur-mesure' },
  ]

  if (liste.length === 0) {
    return {
      texte: budget
        ? `Je n’ai pas trouvé de ${nom} à moins de ${formatFcfa(budget)} pour le moment. Un menuisier peut en fabriquer un sur mesure à votre budget.`
        : `Je n’ai pas trouvé de ${nom} pour le moment. Un menuisier peut en fabriquer sur mesure.`,
      actions: suite,
    }
  }
  const nb = Math.min(liste.length, 3)
  const personnes = t.match(/(\d+)\s*(personnes|places)/)
  let intro = budget
    ? `Voici ${nb === 1 ? 'un meuble' : `${nb} meubles`} dans votre budget :`
    : `Voici des ${nom} qui pourraient vous plaire :`
  if (personnes) intro = `Voici nos tables. Vérifiez le nombre de places sur la fiche, ou demandez une table sur mesure pour ${personnes[1]} personnes :`
  return {
    texte: intro,
    produits: liste.slice(0, nb),
    actions: suite,
  }
}

/** Reconnaissance vocale du navigateur, quand elle existe (Chrome, Edge, Safari). */
type Reconnaissance = {
  lang: string
  interimResults: boolean
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onend: (() => void) | null
  onerror: (() => void) | null
  start: () => void
  stop: () => void
}
function creerReconnaissance(): Reconnaissance | null {
  const w = window as unknown as { SpeechRecognition?: new () => Reconnaissance; webkitSpeechRecognition?: new () => Reconnaissance }
  const C = w.SpeechRecognition ?? w.webkitSpeechRecognition
  if (!C) return null
  const r = new C()
  r.lang = 'fr-FR'
  r.interimResults = true
  return r
}

function Avatar({ petit = false }: { petit?: boolean }) {
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full bg-ochre text-white ${petit ? 'h-7 w-7' : 'h-10 w-10'}`}>
      <Sparkles className={petit ? 'h-3.5 w-3.5' : 'h-5 w-5'} />
    </span>
  )
}

/** Ouvre l'assistant, avec un début de question facultatif. */
export function ouvrirAssistant(debut = '') {
  window.dispatchEvent(new CustomEvent('sunu-assistant', { detail: debut }))
}

export function AssistantIA() {
  // Sur la fiche meuble, la barre d'achat du téléphone occupe le bas de l'écran.
  const surFiche = /^\/realisations\/[^/]+/.test(useLocation().pathname)
  const catalogue = useCatalog()
  const [ouvert, setOuvert] = useState(false)
  const [salut, setSalut] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [texte, setTexte] = useState('')
  const [ecrit, setEcrit] = useState(false)
  const [ecoute, setEcoute] = useState(false)
  const reco = useRef<Reconnaissance | null>(null)
  const fil = useRef<HTMLDivElement>(null)
  const compteur = useRef(1)
  const vocalPossible = useMemo(() => typeof window !== 'undefined' && !!creerReconnaissance(), [])

  // Petit message de bienvenue, une fois par visite.
  useEffect(() => {
    try {
      if (sessionStorage.getItem(CLE_SALUT)) return
    } catch {
      /* rien */
    }
    const t = window.setTimeout(() => setSalut(true), 4000)
    return () => window.clearTimeout(t)
  }, [])
  const fermerSalut = () => {
    setSalut(false)
    try {
      sessionStorage.setItem(CLE_SALUT, '1')
    } catch {
      /* rien */
    }
  }

  // Ouverture depuis une page (ex. « Une question sur ce meuble ? ») avec une question déjà commencée.
  useEffect(() => {
    const ouvrir = (e: Event) => {
      const debut = (e as CustomEvent<string>).detail
      setOuvert(true)
      setSalut(false)
      if (debut) setTexte(debut)
    }
    window.addEventListener('sunu-assistant', ouvrir)
    return () => window.removeEventListener('sunu-assistant', ouvrir)
  }, [])

  useEffect(() => {
    fil.current?.scrollTo({ top: fil.current.scrollHeight, behavior: 'smooth' })
  }, [messages, ecrit, ouvert])

  function envoyer(demande: string, vocal = false) {
    const d = demande.trim()
    if (!d || ecrit) return
    setMessages((m) => [...m, { id: compteur.current++, auteur: 'client', texte: d, vocal }])
    setTexte('')
    setEcrit(true)
    window.setTimeout(() => {
      setMessages((m) => [...m, { id: compteur.current++, auteur: 'assistant', ...repondre(d, catalogue) }])
      setEcrit(false)
    }, 900)
  }

  function parler() {
    if (ecoute) {
      reco.current?.stop()
      return
    }
    const r = creerReconnaissance()
    if (!r) return
    reco.current = r
    let dernier = ''
    r.onresult = (e) => {
      dernier = Array.from(e.results)
        .map((x) => x[0].transcript)
        .join(' ')
      setTexte(dernier)
    }
    r.onend = () => {
      setEcoute(false)
      if (dernier.trim()) envoyer(dernier, true)
    }
    r.onerror = () => setEcoute(false)
    setEcoute(true)
    r.start()
  }

  return (
    <div className={`fixed right-4 z-50 flex flex-col items-end gap-3 sm:right-6 ${surFiche ? 'bottom-[88px] lg:bottom-6' : 'bottom-4 sm:bottom-6'}`}>
      {ouvert && (
        <section
          role="dialog"
          aria-label="Assistant SUNU MEUBLE"
          className="flex h-[min(540px,calc(100dvh-110px))] w-[calc(100vw-32px)] max-w-[380px] flex-col overflow-hidden rounded-[24px] bg-[#FBF7F1] shadow-[0_24px_60px_rgba(46,28,11,0.28)]"
        >
          <header className="flex items-center gap-3 bg-espresso px-4 py-3.5 text-white">
            <Avatar />
            <div className="min-w-0 flex-1">
              <p className="text-[16px] font-semibold">Assistant SUNU MEUBLE</p>
              <p className="text-[12.5px] text-white/75">{ecrit ? 'En train d’écrire…' : 'Assistant IA · en ligne'}</p>
            </div>
            <button
              type="button"
              onClick={() => setOuvert(false)}
              aria-label="Réduire l’assistant"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
            >
              <Minus className="h-4 w-4" />
            </button>
          </header>

          <div ref={fil} className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
            <div className="flex gap-2">
              <Avatar petit />
              <p className="rounded-[16px] rounded-tl-[4px] bg-[#F3E9DC] px-3.5 py-2.5 text-[14px] leading-[1.5] text-espresso">{BIENVENUE}</p>
            </div>
            {messages.length === 0 && (
              <div className="flex flex-col items-start gap-2 pl-9">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => envoyer(s)}
                    className="rounded-full border border-[#DECBB3] bg-white px-3.5 py-2 text-left text-[13.5px] font-medium text-espresso hover:border-ochre hover:text-ochre"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
            {messages.map((m) =>
              m.auteur === 'client' ? (
                <div key={m.id} className="flex flex-col items-end">
                  <p className="max-w-[85%] rounded-[16px] rounded-tr-[4px] bg-ochre px-3.5 py-2.5 text-[14px] leading-[1.5] text-white">
                    {m.vocal ? `« ${m.texte} »` : m.texte}
                  </p>
                  {m.vocal && <span className="mt-1 text-[11px] text-muted">Message vocal · transcrit automatiquement</span>}
                </div>
              ) : (
                <div key={m.id} className="space-y-2">
                  <div className="flex gap-2">
                    <Avatar petit />
                    <p className="rounded-[16px] rounded-tl-[4px] bg-[#F3E9DC] px-3.5 py-2.5 text-[14px] leading-[1.5] text-espresso">{m.texte}</p>
                  </div>
                  {m.produits?.map((p) => (
                    <Link
                      key={p.id}
                      to={`/realisations/${p.id}`}
                      className="ml-9 flex items-center gap-3 rounded-[14px] border border-[#EFE3D2] bg-white p-2 pr-3 hover:border-ochre"
                    >
                      <img src={p.image} alt="" className="h-14 w-16 shrink-0 rounded-[10px] object-cover" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14px] font-semibold text-espresso">{p.title}</span>
                        <span className="block text-[14px] font-bold text-ochre tabular-nums">{formatFcfa(p.priceFcfa)}</span>
                        <span className={`block text-[12px] ${p.availability === 'disponible' ? 'text-available' : 'text-order-text'}`}>
                          {p.availability === 'disponible' ? 'Disponible' : 'Sur commande'}
                        </span>
                      </span>
                      <span className="text-[13.5px] font-semibold text-ochre">Voir</span>
                    </Link>
                  ))}
                  {m.produits && (
                    <div className="flex gap-2">
                      <Avatar petit />
                      <p className="rounded-[16px] rounded-tl-[4px] bg-[#F3E9DC] px-3.5 py-2.5 text-[14px] leading-[1.5] text-espresso">
                        Vous avez des dimensions précises ? Je peux préparer une demande sur mesure pour un menuisier.
                      </p>
                    </div>
                  )}
                  {m.actions && (
                    <div className="flex flex-wrap gap-2 pl-9">
                      {m.actions.map((a) =>
                        a.lien ? (
                          <Link
                            key={a.libelle}
                            to={a.lien}
                            className="rounded-full border border-[#DECBB3] bg-white px-3.5 py-2 text-[13.5px] font-medium text-espresso hover:border-ochre hover:text-ochre"
                          >
                            {a.libelle}
                          </Link>
                        ) : (
                          <button
                            key={a.libelle}
                            type="button"
                            onClick={() => envoyer(a.dire ?? a.libelle)}
                            className="rounded-full border border-[#DECBB3] bg-white px-3.5 py-2 text-[13.5px] font-medium text-espresso hover:border-ochre hover:text-ochre"
                          >
                            {a.libelle}
                          </button>
                        ),
                      )}
                    </div>
                  )}
                </div>
              ),
            )}
            {ecrit && (
              <div className="flex gap-2">
                <Avatar petit />
                <span className="flex items-center gap-1 rounded-[16px] rounded-tl-[4px] bg-[#F3E9DC] px-4 py-3">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted" style={{ animationDelay: `${i * 0.15}s` }} />
                  ))}
                </span>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              envoyer(texte)
            }}
            className="border-t border-[#EFE3D2] bg-white px-4 pb-3 pt-3"
          >
            {ecoute ? (
              <div className="flex items-center gap-3 rounded-full border border-ochre bg-[#FBF7F1] py-2 pl-4 pr-2">
                <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#C0392B]" />
                <span className="flex-1 truncate text-[14px] text-espresso">{texte || 'Je vous écoute… (français ou wolof)'}</span>
                <button
                  type="button"
                  onClick={() => {
                    reco.current?.stop()
                  }}
                  aria-label="Envoyer le message vocal"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-ochre text-white"
                >
                  <Check className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-full border border-[#E6DCCB] bg-[#FBF7F1] py-1.5 pl-4 pr-1.5 focus-within:border-ochre">
                <input
                  value={texte}
                  onChange={(e) => setTexte(e.target.value)}
                  placeholder="Écrivez votre demande…"
                  aria-label="Votre demande"
                  className="min-w-0 flex-1 bg-transparent text-[14.5px] text-espresso placeholder:text-muted focus:outline-none"
                />
                {vocalPossible && (
                  <button
                    type="button"
                    onClick={parler}
                    aria-label="Parler à l’assistant"
                    className="flex h-9 w-9 items-center justify-center rounded-full text-espresso hover:text-ochre"
                  >
                    <Mic className="h-[18px] w-[18px]" />
                  </button>
                )}
                <button
                  type="submit"
                  disabled={!texte.trim() || ecrit}
                  aria-label="Envoyer"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-ochre text-white disabled:bg-[#D9C7AE]"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
              </div>
            )}
            <p className="mt-2 text-[11px] leading-snug text-muted">
              Assistant IA : vérifiez les prix et les délais avec le menuisier avant de payer.
            </p>
          </form>
        </section>
      )}

      {salut && !ouvert && (
        <div className="relative w-[300px] max-w-[calc(100vw-32px)] rounded-[20px] bg-white p-4 shadow-[0_18px_40px_rgba(46,28,11,0.18)]">
          <button
            type="button"
            onClick={fermerSalut}
            aria-label="Fermer le message"
            className="absolute right-3 top-3 text-muted hover:text-espresso"
          >
            <X className="h-4 w-4" />
          </button>
          <p className="font-display text-[18px] font-bold text-espresso">Dalal ak jàmm !</p>
          <p className="mt-1 text-[14px] leading-[1.5] text-espresso">
            Bienvenue chez SUNU MEUBLE. Prenez votre temps pour regarder. Si vous avez une question, je suis juste là.
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => {
                fermerSalut()
                setOuvert(true)
              }}
              className="rounded-full bg-ochre px-4 py-2 text-[14px] font-semibold text-white hover:bg-ochre-hover"
            >
              J’ai une question
            </button>
            <button
              type="button"
              onClick={fermerSalut}
              className="rounded-full border border-[#DECBB3] px-4 py-2 text-[14px] font-semibold text-espresso"
            >
              Merci
            </button>
          </div>
          <p className="mt-2 text-[11px] text-muted">Assistant IA</p>
        </div>
      )}

      {!ouvert && (
        <button
          type="button"
          onClick={() => {
            fermerSalut()
            setOuvert(true)
          }}
          aria-label="Ouvrir l’assistant SUNU MEUBLE"
          className="flex h-[60px] w-[60px] items-center justify-center rounded-full bg-ochre text-white shadow-[0_12px_28px_rgba(165,96,26,0.45)] transition-transform hover:scale-105"
        >
          <Sparkles className="h-7 w-7" />
        </button>
      )}
    </div>
  )
}
