import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Heart, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react'
import { useArtisans, useCatalog } from '../context/PublicationsContext'
import { PANIER_QUANTITE_MAX, usePanier, type LignePanier } from '../context/CartContext'
import { useFavoris } from '../components/accueil/outils'
import { formatFcfa } from '../data/catalog'
import type { Product } from '../types'

export interface LigneDetaillee {
  produit: Product
  quantite: number
  total: number
  /** Ce qui est payé aujourd'hui : tout pour un meuble disponible, 50 % sur commande. */
  aujourdhui: number
}

/** Les lignes du panier avec leur fiche et leurs montants (les fiches retirées sont ignorées). */
/** Lignes du panier avec prix. `direct` : achat immédiat d'un seul meuble, sans toucher au panier. */
export function useLignesPanier(direct?: LignePanier[]) {
  const { lignes: panier } = usePanier()
  const lignes = direct ?? panier
  const catalogue = useCatalog()
  return useMemo(() => {
    const detail: LigneDetaillee[] = lignes.flatMap((l) => {
      const produit = catalogue.find((p) => p.id === l.productId)
      if (!produit || produit.priceOnQuote) return []
      const total = produit.priceFcfa * l.quantite
      const aujourdhui = produit.availability === 'sur-commande' ? Math.round(total / 2) : total
      return [{ produit, quantite: l.quantite, total, aujourdhui }]
    })
    const total = detail.reduce((s, l) => s + l.total, 0)
    const aujourdhui = detail.reduce((s, l) => s + l.aujourdhui, 0)
    return { detail, total, aujourdhui, reste: total - aujourdhui }
  }, [lignes, catalogue])
}

export function CartPage() {
  const { lignes, changerQuantite, retirer, restaurer } = usePanier()
  const { detail, aujourdhui, reste } = useLignesPanier()
  const { favoris, basculer } = useFavoris()
  const artisans = useArtisans()
  const navigate = useNavigate()
  // Dernier meuble retiré, pour « Annuler ».
  const [retire, setRetire] = useState<{ ligne: LignePanier; position: number } | null>(null)

  const prets = detail.filter((l) => l.produit.availability === 'disponible')
  const surCommande = detail.filter((l) => l.produit.availability === 'sur-commande')
  const nombre = detail.reduce((n, l) => n + l.quantite, 0)
  const totalPrets = prets.reduce((s, l) => s + l.total, 0)
  const acompte = surCommande.reduce((s, l) => s + l.aujourdhui, 0)

  function enlever(productId: string) {
    const position = lignes.findIndex((l) => l.productId === productId)
    if (position >= 0) setRetire({ ligne: lignes[position], position })
    retirer(productId)
  }

  // Fonctions de rendu (pas des composants) : les boutons gardent le focus quand la quantité change.
  function ligne(l: LigneDetaillee) {
    const { produit, quantite, total } = l
    const dispo = produit.availability === 'disponible'
    const favori = favoris.includes(produit.id)
    return (
      <li key={produit.id} className="flex gap-4 border-t border-[#EFE6D8] py-4 first:border-t-0 sm:gap-[18px]">
        <Link to={`/realisations/${produit.id}`} className="shrink-0">
          <img src={produit.image} alt="" className="h-[84px] w-[96px] rounded-[10px] object-cover sm:h-[96px] sm:w-[120px]" />
        </Link>
        <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <Link to={`/realisations/${produit.id}`} className="text-[17px] font-semibold text-espresso hover:text-ochre">
              {produit.title}
            </Link>
            <p className="mt-0.5 text-[13px] text-muted">
              {produit.artisanName} · {artisans.find((a) => a.id === produit.artisanId)?.shortLocation ?? produit.city}
            </p>
            <p className={`mt-0.5 text-[13px] font-medium ${dispo ? 'text-available' : 'text-order-text'}`}>
              {dispo ? 'Disponible' : `Sur commande · ${produit.leadTimeDays ?? 15} jours`}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-2">
              <div className="flex items-center rounded-full border border-[#E6DCCB] bg-white">
                <button
                  type="button"
                  onClick={() => (quantite > 1 ? changerQuantite(produit.id, quantite - 1) : enlever(produit.id))}
                  aria-label={`Un ${produit.title} de moins`}
                  className="flex h-8 w-8 items-center justify-center text-espresso hover:text-ochre"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-6 text-center text-[14px] font-semibold tabular-nums" aria-live="polite">
                  {quantite}
                </span>
                <button
                  type="button"
                  onClick={() => changerQuantite(produit.id, quantite + 1)}
                  disabled={quantite >= PANIER_QUANTITE_MAX}
                  aria-label={`Un ${produit.title} de plus`}
                  className="flex h-8 w-8 items-center justify-center text-espresso hover:text-ochre disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
              <button type="button" onClick={() => enlever(produit.id)} className="text-[13px] text-muted hover:text-[#B3261E]">
                Retirer
              </button>
              <button
                type="button"
                onClick={() => basculer(produit.id)}
                aria-pressed={favori}
                className={`inline-flex items-center gap-1 text-[13px] hover:text-ochre ${favori ? 'text-ochre' : 'text-muted'}`}
              >
                {favori && <Heart className="h-3.5 w-3.5 fill-ochre" />}
                {favori ? 'En favori' : 'Mettre en favori'}
              </button>
            </div>
          </div>
          <div className="shrink-0 sm:text-right">
            <p className="text-[17px] font-bold text-espresso tabular-nums">{formatFcfa(total)}</p>
            {!dispo && (
              <>
                <p className="mt-0.5 text-[12px] text-muted">Reste à la livraison : {formatFcfa(total - l.aujourdhui)}</p>
                <p className="text-[13px] font-semibold text-ochre">Acompte aujourd’hui : {formatFcfa(l.aujourdhui)}</p>
              </>
            )}
          </div>
        </div>
      </li>
    )
  }

  function groupe(titre: string, point: string, texte: string, lignesGroupe: LigneDetaillee[]) {
    if (!lignesGroupe.length) return null
    return (
      <section className="rounded-[16px] border border-[#EADFCF] bg-white px-5 pb-2 pt-5 sm:px-6">
        <h2 className="flex items-center gap-2.5 font-sans text-[16px] font-semibold text-espresso">
          <span className={`h-2 w-2 rounded-full ${point}`} />
          {titre}
        </h2>
        <p className="mt-2 border-b border-[#EFE6D8] pb-4 text-[13px] leading-[1.5] text-muted">{texte}</p>
        <ul>
          {lignesGroupe.map((l) => ligne(l))}
        </ul>
      </section>
    )
  }

  return (
    <div className="bg-[#FAF6F0]">
      <div className="mx-auto max-w-[1280px] px-5 pb-20 pt-8 sm:px-8 lg:px-20 lg:pt-10">
        <nav aria-label="Fil d’Ariane" className="flex items-center gap-1.5 text-[13px] text-muted">
          <Link to="/" className="hover:text-ochre">Accueil</Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden />
          <span className="text-espresso">Mon panier</span>
        </nav>
        <div className="mt-3 flex items-baseline gap-4">
          <h1 className="font-display text-[38px] font-bold text-espresso sm:text-[44px]">Mon panier</h1>
          {nombre > 0 && (
            <span className="text-[16px] text-muted">
              {nombre} meuble{nombre > 1 ? 's' : ''}
            </span>
          )}
        </div>

        {retire && (
          <div role="status" className="mt-5 inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[12px] bg-[#F1E4CF] px-5 py-3 text-[14px] text-espresso">
            <Trash2 className="h-4 w-4" aria-hidden />
            Le meuble a été retiré de votre panier.
            <button
              type="button"
              onClick={() => {
                restaurer(retire.ligne, retire.position)
                setRetire(null)
              }}
              className="font-medium text-ochre underline underline-offset-2 hover:text-ochre-hover"
            >
              Annuler
            </button>
          </div>
        )}

        {detail.length === 0 ? (
          <div className="mt-8 flex flex-col items-center rounded-[16px] border border-[#EADFCF] bg-white px-6 py-14 text-center">
            <span className="flex h-[88px] w-[88px] items-center justify-center rounded-full bg-[#F6E7D1] text-ochre">
              <ShoppingBag className="h-7 w-7" />
            </span>
            <h2 className="mt-5 font-display text-[28px] font-bold text-espresso">Votre panier est vide</h2>
            <p className="mt-2 text-[15px] text-muted">Parcourez la boutique et ajoutez les meubles qui vous plaisent.</p>
            <Link
              to="/realisations"
              className="mt-5 inline-flex h-[46px] items-center rounded-[10px] bg-ochre px-6 text-[15px] font-semibold text-white hover:bg-ochre-hover"
            >
              Découvrir la boutique
            </Link>
          </div>
        ) : (
          <div className="mt-7 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="flex flex-col gap-5">
              {groupe('Prêts à livrer', 'bg-available-dot', 'Ces meubles sont déjà fabriqués. Vous payez le prix complet aujourd’hui.', prets)}
              {groupe(
                'Sur commande',
                'bg-amber-brand',
                'Le menuisier fabrique ce meuble pour vous. Vous payez un acompte de 50 % aujourd’hui, et le reste quand le meuble est prêt.',
                surCommande,
              )}
              <Link to="/realisations" className="inline-flex items-center gap-2 text-[14px] font-semibold text-ochre hover:text-ochre-hover">
                <ChevronLeft className="h-4 w-4" />
                Continuer mes achats
              </Link>
            </div>

            <aside className="rounded-[16px] border border-[#EADFCF] bg-white p-6 lg:sticky lg:top-28">
              <h2 className="font-display text-[24px] font-bold text-espresso">Récapitulatif</h2>
              <dl className="mt-4 space-y-3 text-[14px]">
                {prets.length > 0 && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-espresso">Meubles prêts à livrer ({prets.reduce((n, l) => n + l.quantite, 0)})</dt>
                    <dd className="whitespace-nowrap font-semibold text-espresso tabular-nums">{formatFcfa(totalPrets)}</dd>
                  </div>
                )}
                {surCommande.length > 0 && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-espresso">Acompte sur commande (50&nbsp;%)</dt>
                    <dd className="whitespace-nowrap font-semibold text-espresso tabular-nums">{formatFcfa(acompte)}</dd>
                  </div>
                )}
                <div className="flex justify-between gap-3 border-b border-[#EFE6D8] pb-4">
                  <dt className="text-muted">Livraison</dt>
                  <dd className="whitespace-nowrap text-muted">Incluse dans le prix</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 pt-1">
                  <dt className="text-[16px] font-semibold text-espresso sm:text-[18px]">À payer aujourd’hui</dt>
                  <dd className="whitespace-nowrap text-[16px] sm:text-[18px] font-bold text-espresso tabular-nums">{formatFcfa(aujourdhui)}</dd>
                </div>
                {reste > 0 && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Reste à payer à la livraison</dt>
                    <dd className="whitespace-nowrap text-muted tabular-nums">{formatFcfa(reste)}</dd>
                  </div>
                )}
              </dl>
              <button
                type="button"
                onClick={() => navigate('/commander/panier')}
                className="mt-5 flex h-[52px] w-full items-center justify-center rounded-[12px] bg-ochre text-[16px] font-semibold text-white hover:bg-ochre-hover"
              >
                Passer au paiement
              </button>
              <p className="mt-4 flex items-center justify-center gap-2 text-[13px] text-muted">
                Paiement par
                <span className="rounded-full border border-[#E0D2BE] px-3 py-1 text-[12px] font-semibold text-espresso">Wave</span>
                <span className="rounded-full border border-[#E0D2BE] px-3 py-1 text-[12px] font-semibold text-espresso">Orange Money</span>
              </p>
              <div className="mt-5 rounded-[12px] bg-[#F3E9DC] px-4 py-4">
                <p className="text-[14px] font-semibold text-espresso">Comment ça marche ?</p>
                <ul className="mt-2.5 space-y-2 text-[13px] leading-[1.45] text-espresso">
                  {[
                    'Un seul paiement pour tout votre panier.',
                    'Chaque menuisier fabrique ou prépare son meuble et vous livre lui-même.',
                    'Vous recevez un code de livraison pour chaque meuble : donnez-le au menuisier quand vous recevez le meuble.',
                  ].map((t) => (
                    <li key={t} className="flex gap-2.5">
                      <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-ochre" />
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  )
}
