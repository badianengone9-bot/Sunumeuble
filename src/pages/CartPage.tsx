import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react'
import { useCatalog } from '../context/PublicationsContext'
import { PANIER_QUANTITE_MAX, usePanier } from '../context/CartContext'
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
export function useLignesPanier() {
  const { lignes } = usePanier()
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
  const { changerQuantite, retirer } = usePanier()
  const { detail, total, aujourdhui, reste } = useLignesPanier()
  const navigate = useNavigate()

  return (
    <section className="mx-auto max-w-[1160px] px-5 py-12 sm:px-8 md:py-16">
      <p className="text-[13px] font-semibold tracking-[0.12em] text-ochre">MON PANIER</p>
      <h1 className="mt-2 font-display text-[32px] font-bold text-espresso md:text-[40px]">
        {detail.length ? `Votre panier (${detail.reduce((n, l) => n + l.quantite, 0)})` : 'Votre panier est vide'}
      </h1>

      {detail.length === 0 ? (
        <div className="mt-10 flex flex-col items-center rounded-[20px] border border-[#E8DCCB] bg-white px-6 py-14 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F6E7D1] text-ochre">
            <ShoppingBag className="h-6 w-6" />
          </span>
          <p className="mt-4 max-w-[380px] text-[15px] text-muted">
            Ajoutez un ou plusieurs meubles, même de menuisiers différents, puis payez tout en une fois.
          </p>
          <Link
            to="/realisations"
            className="mt-6 inline-flex h-12 items-center rounded-[12px] bg-ochre px-6 text-[15px] font-semibold text-white hover:bg-ochre-hover"
          >
            Découvrir la boutique
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 items-start gap-7 lg:grid-cols-12">
          <ul className="divide-y divide-[#EFE6D8] rounded-[20px] border border-[#E6DCCB] bg-white lg:col-span-8">
            {detail.map(({ produit, quantite, total: t }) => {
              const dispo = produit.availability === 'disponible'
              return (
                <li key={produit.id} className="flex gap-4 p-4 sm:p-5">
                  <Link to={`/realisations/${produit.id}`} className="shrink-0">
                    <img src={produit.image} alt="" className="h-20 w-24 rounded-[12px] object-cover sm:h-24 sm:w-32" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link to={`/realisations/${produit.id}`} className="text-[16px] font-bold text-espresso hover:text-ochre">
                          {produit.title}
                        </Link>
                        <p className="text-[13px] text-muted">par {produit.artisanName}</p>
                      </div>
                      <p className="shrink-0 text-[16px] font-bold text-espresso tabular-nums">{formatFcfa(t)}</p>
                    </div>
                    <span
                      className={`inline-flex w-fit items-center gap-1.5 rounded-full bg-[#F6E7D1] px-2.5 py-0.5 text-[12px] font-semibold ${
                        dispo ? 'text-available' : 'text-order-text'
                      }`}
                    >
                      {dispo ? 'Disponible · payé en entier' : `Sur commande · acompte de 50 % · ${produit.leadTimeDays ?? 15} jours`}
                    </span>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center rounded-full border border-[#E6DCCB]">
                        <button
                          type="button"
                          onClick={() => changerQuantite(produit.id, quantite - 1)}
                          aria-label={`Retirer un ${produit.title}`}
                          className="flex h-9 w-9 items-center justify-center text-espresso hover:text-ochre"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="w-7 text-center text-[14px] font-semibold tabular-nums" aria-live="polite">
                          {quantite}
                        </span>
                        <button
                          type="button"
                          onClick={() => changerQuantite(produit.id, quantite + 1)}
                          disabled={quantite >= PANIER_QUANTITE_MAX}
                          aria-label={`Ajouter un ${produit.title}`}
                          className="flex h-9 w-9 items-center justify-center text-espresso hover:text-ochre disabled:opacity-40"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => retirer(produit.id)}
                        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted hover:text-[#B3261E]"
                      >
                        <Trash2 className="h-4 w-4" />
                        Retirer
                      </button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>

          <aside className="rounded-[20px] border border-[#E6DCCB] bg-white p-6 lg:sticky lg:top-28 lg:col-span-4">
            <h2 className="text-[17px] font-bold text-espresso">Résumé</h2>
            <div className="mt-4 space-y-2.5 text-[14px]">
              <div className="flex justify-between">
                <span className="text-muted">Total des meubles</span>
                <span className="font-semibold text-espresso tabular-nums">{formatFcfa(total)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Livraison</span>
                <span className="font-semibold text-espresso">Incluse dans le prix</span>
              </div>
              <div className="flex justify-between border-t border-[#EFE6D8] pt-3">
                <span className="font-semibold text-espresso">À payer aujourd’hui</span>
                <span className="text-[18px] font-bold text-ochre tabular-nums">{formatFcfa(aujourdhui)}</span>
              </div>
              {reste > 0 && (
                <p className="text-[12.5px] leading-relaxed text-muted">
                  Reste {formatFcfa(reste)} pour les meubles sur commande, à payer quand ils seront prêts.
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => navigate('/commander/panier')}
              className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-[12px] bg-ochre text-[15px] font-semibold text-white hover:bg-ochre-hover"
            >
              Passer la commande
            </button>
            <Link to="/realisations" className="mt-3 block text-center text-[14px] font-semibold text-espresso hover:text-ochre">
              Continuer mes achats
            </Link>
          </aside>
        </div>
      )}
    </section>
  )
}
