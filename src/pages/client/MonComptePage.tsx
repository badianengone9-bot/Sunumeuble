import { useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronRight, Heart, LogOut, PenLine, ShoppingBag, User, X } from 'lucide-react'
import { useClient } from '../../context/ClientContext'
import { useOrders } from '../../context/OrdersContext'
import { useFavoris } from '../../components/accueil/outils'
import { Toast } from '../../components/Toast'
import { formatSenegalPhone } from '../../components/SenegalPhoneInput'
import { CLIENT_PASSWORD_MIN, SMS_CODE } from '../../lib/clientAccounts'
import { Field, PasswordInput, PhoneInput, SmsPopup, inputClass } from '../../components/client/ClientAuthUI'

/** Message montré sur la page d'accueil après la déconnexion (voir AppLayout). */
export const MESSAGE_APRES_NAVIGATION = 'sunu-message'

function Carte({ icone, titre, children }: { icone: ReactNode; titre: string; children: ReactNode }) {
  return (
    <section className="rounded-[16px] border border-[#EADFCF] bg-white p-5 sm:p-6">
      <h2 className="flex items-center gap-3 font-sans text-[17px] font-semibold text-espresso">
        <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#F6E7D1] text-ochre">{icone}</span>
        {titre}
      </h2>
      <div className="mt-4 text-[14px]">{children}</div>
    </section>
  )
}

function Lien({ to, children, onClick }: { to?: string; children: ReactNode; onClick?: () => void }) {
  const cls = 'mt-3 inline-flex items-center gap-1 text-[14px] font-semibold text-ochre hover:text-ochre-hover'
  return to ? (
    <Link to={to} className={cls}>
      {children} <ChevronRight className="h-4 w-4" />
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {children} <ChevronRight className="h-4 w-4" />
    </button>
  )
}

function Fenetre({ titre, fermer, children }: { titre: string; fermer: () => void; children: ReactNode }) {
  useEffect(() => {
    const touche = (e: KeyboardEvent) => e.key === 'Escape' && fermer()
    document.addEventListener('keydown', touche)
    return () => document.removeEventListener('keydown', touche)
  }, [fermer])
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-[#2C1A09]/50 p-4" onClick={fermer}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="fenetre-titre"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[552px] rounded-[20px] bg-white p-6 shadow-[0_24px_60px_rgba(46,28,11,0.25)] sm:p-9"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="fenetre-titre" className="font-display text-[24px] font-bold text-espresso sm:text-[26px]">
            {titre}
          </h2>
          <button
            type="button"
            onClick={fermer}
            aria-label="Fermer"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F3E6D6] text-espresso hover:bg-[#EADAC5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

const boutonSecondaire =
  'h-12 rounded-[12px] border-[1.5px] border-espresso bg-white text-[15px] font-semibold text-espresso hover:bg-sand'
const boutonPrincipal =
  'h-12 rounded-[12px] bg-ochre text-[15px] font-semibold text-white hover:bg-ochre-hover disabled:cursor-wait disabled:opacity-70'

export function MonComptePage() {
  const { client, logout, updateInfo, changePassword } = useClient()
  const { orders } = useOrders()
  const { favoris } = useFavoris()
  const navigate = useNavigate()

  const [fenetre, setFenetre] = useState<'infos' | 'mdp' | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  // « Modifier mes informations »
  const [nom, setNom] = useState('')
  const [tel, setTel] = useState('')
  const [adresse, setAdresse] = useState('')
  const [codeSms, setCodeSms] = useState<string | null>(null)
  const [erreurs, setErreurs] = useState<Record<string, string>>({})
  const [occupe, setOccupe] = useState(false)

  // « Changer le mot de passe »
  const [actuel, setActuel] = useState('')
  const [nouveau, setNouveau] = useState('')
  const [confirme, setConfirme] = useState('')

  if (!client) return null
  const prenom = client.name.split(' ')[0]
  const initiales = client.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((m) => m[0]?.toUpperCase())
    .join('')
  const aDesCommandes = orders.length > 0

  function ouvrirInfos() {
    setNom(client!.name)
    setTel(client!.phone)
    setAdresse(client!.address ?? '')
    setCodeSms(null)
    setErreurs({})
    setFenetre('infos')
  }

  function ouvrirMdp() {
    setActuel('')
    setNouveau('')
    setConfirme('')
    setErreurs({})
    setFenetre('mdp')
  }

  async function enregistrerInfos(e: React.FormEvent) {
    e.preventDefault()
    const err: Record<string, string> = {}
    if (nom.trim().length < 2) err.nom = 'Indiquez votre nom complet.'
    if (tel.length !== 9) err.tel = 'Le numéro doit avoir 9 chiffres.'
    // Nouveau numéro : il faut d'abord taper le code reçu par SMS.
    if (!err.tel && tel !== client!.phone) {
      if (codeSms === null) {
        setCodeSms('')
        setErreurs(err)
        return
      }
      if (codeSms !== SMS_CODE) err.code = 'Ce code n’est pas le bon. Regardez le SMS reçu.'
    }
    setErreurs(err)
    if (Object.keys(err).length) return
    setOccupe(true)
    const r = await updateInfo({ name: nom, phone: tel, address: adresse })
    setOccupe(false)
    if (!r.ok) {
      setErreurs({ tel: r.error })
      return
    }
    setFenetre(null)
    setMessage('Vos informations ont été enregistrées.')
  }

  async function enregistrerMdp(e: React.FormEvent) {
    e.preventDefault()
    const err: Record<string, string> = {}
    if (!actuel) err.actuel = 'Tapez votre mot de passe actuel.'
    if (nouveau.length < CLIENT_PASSWORD_MIN) err.nouveau = `Au moins ${CLIENT_PASSWORD_MIN} caractères.`
    if (confirme !== nouveau) err.confirme = 'Les deux mots de passe ne sont pas identiques.'
    setErreurs(err)
    if (Object.keys(err).length) return
    setOccupe(true)
    const r = await changePassword(actuel, nouveau)
    setOccupe(false)
    if (!r.ok) {
      setErreurs({ actuel: r.error })
      return
    }
    setFenetre(null)
    setMessage('Votre mot de passe a été changé.')
  }

  function seDeconnecter() {
    try {
      window.sessionStorage.setItem(MESSAGE_APRES_NAVIGATION, 'Vous êtes déconnecté(e). À bientôt sur SUNU MEUBLE !')
    } catch {
      // ignore
    }
    logout()
    navigate('/')
  }

  return (
    <div className="bg-[#FAF6F0]">
      <div className="mx-auto max-w-[1280px] px-5 pb-20 pt-8 sm:px-8 lg:px-20 lg:pt-10">
        <nav aria-label="Fil d’Ariane" className="flex items-center gap-1.5 text-[13px] text-muted">
          <Link to="/" className="hover:text-ochre">Accueil</Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden />
          <span className="text-espresso">Mon compte</span>
        </nav>

        <div className="mt-6 flex items-center gap-5">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#F6E7D1] text-[22px] font-semibold text-ochre sm:h-[66px] sm:w-[66px]">
            {initiales}
          </span>
          <div>
            <h1 className="font-display text-[32px] font-bold leading-tight text-espresso sm:text-[38px]">Bonjour {prenom}</h1>
            <p className="mt-1 text-[15px] text-muted">Gérez vos informations, vos commandes et vos favoris.</p>
          </div>
        </div>

        <div className="mt-7 grid gap-5 md:grid-cols-2">
          <Carte icone={<User className="h-4 w-4" />} titre="Mes informations">
            <dl className="space-y-2.5">
              {[
                ['Nom', client.name],
                ['Téléphone', formatSenegalPhone(client.phone)],
                ...(client.address ? [['Adresse de livraison', client.address]] : []),
                ['Mot de passe', '••••••••'],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-right text-espresso">{v}</dd>
                </div>
              ))}
            </dl>
            <Lien onClick={ouvrirInfos}>Modifier mes informations</Lien>
          </Carte>

          <Carte icone={<ShoppingBag className="h-4 w-4" />} titre="Mes commandes">
            {aDesCommandes ? (
              <>
                <p className="text-muted">Suivez vos meubles, payez le reste et retrouvez vos codes de livraison.</p>
                <Lien to="/mes-commandes">Voir mes commandes</Lien>
              </>
            ) : (
              <>
                <p className="text-muted">Vous n’avez pas encore de commande.</p>
                <Lien to="/realisations">Découvrir la boutique</Lien>
              </>
            )}
          </Carte>

          <Carte icone={<Heart className="h-4 w-4" />} titre="Mes favoris">
            <p className="text-muted">
              <span className="font-semibold text-espresso">{favoris.length}</span> meuble{favoris.length > 1 ? 's' : ''} gardé
              {favoris.length > 1 ? 's' : ''} pour plus tard.
            </p>
            <Lien to="/mes-favoris">Voir mes favoris</Lien>
          </Carte>

          <Carte icone={<PenLine className="h-4 w-4" />} titre="Demande sur mesure">
            <p className="text-muted">Un meuble à vos dimensions ? Envoyez une photo, le menuisier vous fait un devis.</p>
            <Lien to="/demande-sur-mesure">Faire une demande sur mesure</Lien>
          </Carte>
        </div>

        <button
          type="button"
          onClick={seDeconnecter}
          className="mt-7 inline-flex h-11 items-center gap-2 rounded-[12px] border-[1.5px] border-espresso bg-white px-5 text-[14px] font-semibold text-espresso hover:bg-sand"
        >
          <LogOut className="h-4 w-4" />
          Se déconnecter
        </button>
      </div>

      {fenetre === 'infos' && (
        <Fenetre titre="Modifier mes informations" fermer={() => setFenetre(null)}>
          <p className="mt-3 text-[14px] text-muted">Vos informations servent au menuisier pour vous contacter et vous livrer.</p>
          <form onSubmit={enregistrerInfos} noValidate className="mt-5 space-y-6">
            <Field id="mc-nom" label="Nom complet" error={erreurs.nom}>
              <input
                id="mc-nom"
                autoComplete="name"
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                placeholder="Ex. : Aïssatou Diallo"
                className={inputClass}
              />
            </Field>
            <Field id="mc-tel" label="Numéro de téléphone (+221)" error={erreurs.tel}>
              <PhoneInput
                id="mc-tel"
                digits={tel}
                onChange={(v) => {
                  setTel(v)
                  setCodeSms(null)
                }}
                invalid={!!erreurs.tel}
              />
            </Field>
            {codeSms !== null && (
              <Field id="mc-code" label="Code reçu par SMS" error={erreurs.code}>
                <input
                  id="mc-code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  autoFocus
                  maxLength={4}
                  value={codeSms}
                  onChange={(e) => setCodeSms(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="Ex. : 4 8 2 7"
                  className={`${inputClass} tracking-[0.5em]`}
                />
              </Field>
            )}
            <Field id="mc-adresse" label="Adresse de livraison" error={erreurs.adresse}>
              <input
                id="mc-adresse"
                autoComplete="street-address"
                value={adresse}
                onChange={(e) => setAdresse(e.target.value)}
                placeholder="Ex. : Sacré-Cœur 3, villa n° 12, Dakar"
                className={inputClass}
              />
            </Field>
            <div className="flex items-center justify-between gap-3 rounded-[12px] bg-[#FAF6F0] px-4 py-3">
              <div>
                <p className="text-[14px] text-espresso">Mot de passe</p>
                <p className="text-[14px] tracking-widest text-muted">••••••••</p>
              </div>
              <button type="button" onClick={ouvrirMdp} className="text-[14px] font-semibold text-ochre hover:text-ochre-hover">
                Changer le mot de passe
              </button>
            </div>
            <p className="text-[12px] text-muted">Si vous changez votre numéro, vous recevrez un code par SMS pour le confirmer.</p>
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setFenetre(null)} className={boutonSecondaire}>
                Annuler
              </button>
              <button type="submit" disabled={occupe} className={boutonPrincipal}>
                {codeSms === '' ? 'Confirmer le code' : 'Enregistrer'}
              </button>
            </div>
          </form>
          <SmsPopup visible={codeSms !== null} onClose={() => undefined} />
        </Fenetre>
      )}

      {fenetre === 'mdp' && (
        <Fenetre titre="Changer le mot de passe" fermer={() => setFenetre(null)}>
          <p className="mt-3 text-[14px] text-muted">Choisissez un mot de passe d’au moins {CLIENT_PASSWORD_MIN} caractères.</p>
          <form onSubmit={enregistrerMdp} noValidate className="mt-5 space-y-6">
            <Field id="mdp-actuel" label="Mot de passe actuel" error={erreurs.actuel}>
              <PasswordInput id="mdp-actuel" autoComplete="current-password" value={actuel} onChange={setActuel} invalid={!!erreurs.actuel} />
            </Field>
            <Field id="mdp-nouveau" label="Nouveau mot de passe" error={erreurs.nouveau}>
              <PasswordInput id="mdp-nouveau" autoComplete="new-password" value={nouveau} onChange={setNouveau} invalid={!!erreurs.nouveau} />
            </Field>
            <Field id="mdp-confirme" label="Confirmer le nouveau mot de passe" error={erreurs.confirme}>
              <PasswordInput id="mdp-confirme" autoComplete="new-password" value={confirme} onChange={setConfirme} invalid={!!erreurs.confirme} />
            </Field>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button type="button" onClick={ouvrirInfos} className={boutonSecondaire}>
                Retour
              </button>
              <button type="submit" disabled={occupe} className={boutonPrincipal}>
                Enregistrer
              </button>
            </div>
          </form>
        </Fenetre>
      )}

      {message && <Toast message={message} duration={3000} onDone={() => setMessage(null)} />}
    </div>
  )
}
