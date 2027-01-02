import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useClient } from '../../context/ClientContext'
import {
  AuthShell,
  CheckBox,
  Field,
  GoogleButton,
  OrDivider,
  PasswordInput,
  PasswordNote,
  PhoneInput,
  linkButtonClass,
  primaryButtonClass,
  useAuthTarget,
} from '../../components/client/ClientAuthUI'

/** C21 · Connexion client, and C21b when the client was about to order or pay. */
export function ClientLoginPage() {
  const { client, login, loginWithGoogle } = useClient()
  const { achat, destination, link } = useAuthTarget()
  const location = useLocation()
  const notice = (location.state as { notice?: string } | null)?.notice

  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [phoneError, setPhoneError] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [seSouvenir, setSeSouvenir] = useState(true)

  // Already signed in: straight to where the client was going.
  if (client) return <Navigate to={destination} replace />

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (busy) return
    setPhoneError(!phone ? 'Entrez votre numéro de téléphone.' : null)
    setPasswordError(!password ? 'Entrez votre mot de passe.' : null)
    if (!phone || !password) return
    setBusy(true)
    const result = await login(phone, password, seSouvenir)
    setBusy(false)
    // Success: the client is now signed in and the page redirects (see above).
    if (!result.ok) {
      setPhoneError(null)
      setPasswordError(result.error)
    }
  }

  return (
    <AuthShell
      eyebrow={achat ? 'Avant de commander' : 'Mon compte client'}
      title={achat ? 'Connectez-vous pour commander' : 'Connexion'}
      subtitle={
        achat
          ? 'Votre compte vous permet de payer, de suivre votre commande et de recevoir votre code de livraison.'
          : 'Connectez-vous pour acheter et suivre vos commandes.'
      }
      below={
        <>
          <PasswordNote />
          <p className="mt-4 text-center text-[12.5px] text-[#7A6650]">
            Compte de démonstration : 77 000 00 01 · sunumeuble
          </p>
        </>
      }
    >
      {notice && (
        <p
          role="status"
          className="rounded-[10px] bg-[#EEF4EC] px-3.5 py-2.5 text-[13.5px] font-semibold text-[#4F7A45]"
        >
          {notice}
        </p>
      )}
      <GoogleButton onClick={loginWithGoogle} />
      <OrDivider />

      <form onSubmit={handleSubmit} noValidate className="space-y-7 sm:space-y-9">
        <Field id="login-phone" label="Numéro de téléphone (+221)" error={phoneError}>
          <PhoneInput
            id="login-phone"
            digits={phone}
            onChange={(v) => {
              setPhone(v)
              setPhoneError(null)
              setPasswordError(null)
            }}
            invalid={!!phoneError}
          />
        </Field>
        <Field id="login-password" label="Mot de passe" error={passwordError}>
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            value={password}
            onChange={(v) => {
              setPassword(v)
              setPasswordError(null)
            }}
            invalid={!!passwordError}
            placeholder="Votre mot de passe"
          />
        </Field>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <CheckBox checked={seSouvenir} onChange={setSeSouvenir}>
            Se souvenir de moi
          </CheckBox>
          <Link to={link('/mot-de-passe-oublie')} className={linkButtonClass}>
            Mot de passe oublié ?
          </Link>
        </div>

        <button type="submit" disabled={busy} className={primaryButtonClass}>
          Se connecter
        </button>

        <Link to={link('/creer-un-compte')} className={`${linkButtonClass} inline-block`}>
          Pas encore de compte ? Créer un compte
        </Link>
      </form>
    </AuthShell>
  )
}
