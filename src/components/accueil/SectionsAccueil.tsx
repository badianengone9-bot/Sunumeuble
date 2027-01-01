import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Box, Camera, ChevronRight } from 'lucide-react'
import { ETAPES_SAVOIR_FAIRE, TUILES_CATEGORIES } from '../../data/accueil'
import { useMoinsDeMouvement } from './outils'

/** Petit titre de section : surtitre ocre, titre en Playfair, phrase d'introduction. */
function TitreSection({
  surtitre,
  titre,
  texte,
  centre = false,
}: {
  surtitre: string
  titre: string
  texte: string
  centre?: boolean
}) {
  return (
    <div className={centre ? 'mx-auto text-center' : ''}>
      <p className="text-[13px] font-semibold tracking-[0.12em] text-ochre">{surtitre}</p>
      <h2 className="mt-3 font-display text-[32px] font-bold leading-[1.2] text-espresso md:text-[40px] md:leading-[48px]">
        {titre}
      </h2>
      <p className={`mt-3 text-[15px] leading-[25px] text-muted md:text-[16px] ${centre ? '' : 'max-w-[560px]'}`}>{texte}</p>
    </div>
  )
}

/** « Explorer par catégorie » : au survol, la photo zoome, la phrase apparaît, le lien devient un bouton. */
export function ExplorerParCategorie() {
  return (
    <section className="bg-white py-16 md:py-24">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-20">
        <TitreSection
          surtitre="CATÉGORIES"
          titre="Explorer par catégorie."
          texte="Choisissez une pièce de votre maison : tous les meubles de nos menuisiers vous attendent dans la boutique."
        />
        <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4 lg:gap-6">
          {TUILES_CATEGORIES.map((t) => (
            <Link
              key={t.categorie}
              to={`/realisations?categorie=${t.categorie}`}
              className="group relative block h-[260px] overflow-hidden rounded-[20px] bg-[#D9C7AE] sm:h-[360px] lg:h-[420px]"
            >
              <img
                src={t.photo}
                alt=""
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-[350ms] ease-out group-hover:scale-[1.08]"
              />
              <span aria-hidden className="absolute inset-0 bg-gradient-to-b from-[#2E1C0B]/0 from-40% to-[#2E1C0B]/72" />
              <span className="absolute inset-x-4 bottom-4 flex flex-col items-start transition-transform duration-[350ms] ease-out sm:inset-x-[22px] sm:bottom-[22px] lg:group-hover:-translate-y-[10px]">
                <span className="font-display text-[22px] font-bold text-white sm:text-[28px]">{t.titre}</span>
                <span className="mt-1 hidden max-h-0 text-[13px] text-[#F3E9DC]/90 opacity-0 transition-all duration-[350ms] sm:block lg:group-hover:max-h-6 lg:group-hover:opacity-100">
                  Prêts à livrer ou sur commande
                </span>
                <span className="mt-2 inline-flex items-center gap-1.5 rounded-full text-[13px] font-semibold text-[#F3D9B5] transition-all duration-[350ms] sm:text-[14px] lg:group-hover:bg-ochre lg:group-hover:px-3.5 lg:group-hover:py-2 lg:group-hover:text-white">
                  {t.lien}
                  <ChevronRight className="h-4 w-4" />
                </span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

/** « Du bois brut à votre salon » : les 3 étapes défilent en boucle. */
export function SavoirFaire() {
  const calme = useMoinsDeMouvement()
  const [etape, setEtape] = useState(0)
  const [choisie, setChoisie] = useState(false)

  useEffect(() => {
    if (calme || choisie) return
    const t = window.setTimeout(() => setEtape((e) => (e + 1) % ETAPES_SAVOIR_FAIRE.length), ETAPES_SAVOIR_FAIRE[etape].duree)
    return () => window.clearTimeout(t)
  }, [etape, calme, choisie])

  // Après un clic, la boucle reprend au bout de quelques secondes.
  useEffect(() => {
    if (!choisie) return
    const t = window.setTimeout(() => setChoisie(false), 6000)
    return () => window.clearTimeout(t)
  }, [choisie, etape])

  const progression = ((etape + 1) / ETAPES_SAVOIR_FAIRE.length) * 100
  const avecImages = ETAPES_SAVOIR_FAIRE.every((e) => e.image)

  return (
    <section className="relative overflow-hidden bg-espresso">
      <div className={`relative mx-auto grid max-w-[1280px] grid-cols-1 gap-10 px-5 py-16 sm:px-8 md:py-24 lg:gap-16 lg:px-20 ${avecImages ? 'lg:min-h-[760px] lg:grid-cols-[400px_1fr]' : ''}`}>
        <div className="relative z-10 flex flex-col">
          <p className="text-[13px] font-semibold tracking-[0.12em] text-[#E7C9A0]">LE SAVOIR-FAIRE</p>
          <h2 className="mt-4 font-display text-[38px] font-bold leading-[1.15] text-white md:text-[48px] md:leading-[56px]">
            Du bois brut
            <br />à votre salon.
          </h2>
          <p className="mt-4 max-w-[400px] text-[16px] leading-[25px] text-[#F3E9DC]/85">
            Chaque meuble passe entre les mains d’un menuisier. Regardez le canapé prendre forme, étape par étape.
          </p>

          <ol className="mt-10 flex flex-col gap-[18px]">
            {ETAPES_SAVOIR_FAIRE.map((e, i) => {
              const actif = i === etape
              return (
                <li key={e.titre}>
                  <button
                    type="button"
                    onClick={() => {
                      setEtape(i)
                      setChoisie(true)
                    }}
                    aria-current={actif ? 'step' : undefined}
                    className="flex items-start gap-4 text-left"
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[14px] font-semibold transition-colors duration-500 ${
                        actif ? 'bg-ochre text-white' : 'border border-white/35 text-white/60'
                      }`}
                    >
                      {i + 1}
                    </span>
                    <span className="flex flex-col gap-1 pt-1.5">
                      <span className={`text-[17px] font-semibold transition-colors duration-500 ${actif ? 'text-white' : 'text-white/55'}`}>
                        {e.titre}
                      </span>
                      <span
                        className={`max-w-[340px] overflow-hidden text-[14px] leading-[21px] text-[#F3E9DC]/85 transition-all duration-500 ${
                          actif ? 'max-h-16 opacity-100' : 'max-h-0 opacity-0'
                        }`}
                      >
                        {e.texte}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>

          <div className="mt-10 lg:mt-auto">
            <div className="h-1 w-full max-w-[400px] overflow-hidden rounded bg-white/20">
              <div className="h-full rounded bg-[#E7C9A0] transition-all duration-[900ms] ease-in-out" style={{ width: `${progression}%` }} />
            </div>
            <p className="mt-3 text-[12px] text-[#F3E9DC]/60">Le canapé se construit sous vos yeux</p>
          </div>
        </div>

        {avecImages && (
        <div className="relative -order-1 h-[300px] sm:h-[420px] lg:order-none lg:h-auto">
          <div
            aria-hidden
            className="absolute left-1/2 top-1/2 h-[120%] w-[120%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(231,201,160,0.28),rgba(231,201,160,0)_62%)]"
          />
          <div aria-hidden className="absolute bottom-[8%] left-1/2 h-10 w-[70%] -translate-x-1/2 rounded-[50%] bg-black/35 blur-xl" />
          {ETAPES_SAVOIR_FAIRE.map((e, i) => (
            <img
              key={e.titre}
              src={e.image}
              alt={i === etape ? e.titre : ''}
              aria-hidden={i !== etape}
              className={`absolute inset-0 h-full w-full object-contain transition-all duration-[900ms] ease-in-out ${
                i === etape ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
              }`}
            />
          ))}
          <p className="absolute bottom-0 right-0 text-[11px] text-[#F3E9DC]/50">Illustrations générées par IA</p>
        </div>
        )}
      </div>
    </section>
  )
}

/** « Vous ne trouvez pas votre meuble ? » : studio 3D ou demande sur mesure. */
export function VousNeTrouvezPas() {
  return (
    <section className="bg-white py-16 md:py-24">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-20">
        <TitreSection
          centre
          surtitre="SUR MESURE"
          titre="Vous ne trouvez pas votre meuble ?"
          texte="Un menuisier peut le fabriquer pour vous, à vos dimensions."
        />
        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6">
          <div className="flex flex-col items-start gap-5 rounded-[24px] bg-espresso p-7 sm:p-10">
            <span className="flex h-14 w-14 items-center justify-center rounded-[16px] bg-white/12 text-white">
              <Box className="h-[26px] w-[26px]" strokeWidth={1.7} />
            </span>
            <h3 className="font-display text-[24px] font-bold leading-[1.25] text-white sm:text-[28px] sm:leading-[34px]">
              Créez votre meuble en 3D
            </h3>
            <p className="max-w-[440px] text-[15px] leading-[25px] text-white/80 sm:text-[16px]">
              Composez votre salon ou votre chambre, choisissez le bois et la couleur, puis envoyez votre création à un menuisier.
            </p>
            <Link
              to="/creer-mon-meuble"
              className="mt-1 inline-flex items-center rounded-[12px] bg-ochre px-6 py-3.5 text-[15px] font-semibold text-white transition-colors hover:bg-ochre-hover"
            >
              Ouvrir le studio 3D
            </Link>
          </div>
          <div className="flex flex-col items-start gap-5 rounded-[24px] bg-sand p-7 sm:p-10">
            <span className="flex h-14 w-14 items-center justify-center rounded-[16px] bg-white text-espresso">
              <Camera className="h-[26px] w-[26px]" strokeWidth={1.7} />
            </span>
            <h3 className="font-display text-[24px] font-bold leading-[1.25] text-espresso sm:text-[28px] sm:leading-[34px]">
              Envoyez la photo d’un meuble
            </h3>
            <p className="max-w-[440px] text-[15px] leading-[25px] text-muted sm:text-[16px]">
              Une photo, vos dimensions et votre budget suffisent. Le menuisier vous répond avec un prix.
            </p>
            <Link
              to="/demande-sur-mesure"
              className="mt-1 inline-flex items-center rounded-[12px] border-[1.5px] border-espresso bg-white px-6 py-3.5 text-[15px] font-semibold text-espresso transition-colors hover:bg-espresso hover:text-white"
            >
              Faire une demande sur mesure
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}

/** « Vous êtes menuisier ? » */
export function VousEtesMenuisier() {
  return (
    <section className="bg-[#FBF7F1] px-5 py-14 sm:px-8 md:py-20 lg:px-20">
      <div className="mx-auto flex max-w-[1120px] flex-col items-start justify-between gap-6 rounded-[20px] border border-[#E8DCCB] bg-white px-6 py-8 sm:px-12 sm:py-10 md:flex-row md:items-center">
        <div className="max-w-[640px]">
          <h2 className="font-display text-[28px] font-bold text-espresso sm:text-[34px]">
            Vous êtes <em className="italic text-ochre">menuisier</em> ?
          </h2>
          <p className="mt-2.5 text-[16px] leading-[1.5] text-muted sm:text-[17px]">
            Publiez gratuitement vos réalisations. Vous payez seulement 10 % quand vous vendez.
          </p>
        </div>
        <Link
          to="/espace-menuisier?mode=register"
          className="inline-flex h-[52px] w-full shrink-0 items-center justify-center rounded-[12px] bg-ochre px-8 text-[15px] font-semibold text-white transition-colors hover:bg-ochre-hover md:w-[260px]"
        >
          Créer mon espace
        </Link>
      </div>
    </section>
  )
}
