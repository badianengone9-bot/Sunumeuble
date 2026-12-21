import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useClient } from '../../context/ClientContext'
import {
  CLIENT_PASSWORD_MIN,
  readPendingRegistration,
  startRegistration,
} from '../../lib/clientAccounts'
import {
  AuthShell,
  Field,
  GoogleButton,
  OrDivider,
  PHONE_PATTERN,
  PasswordInput,
  PhoneInput,
  inputClass,
  linkButtonClass,
  primaryButtonClass,
  useAuthTarget,
} from '../../components/client/ClientAuthUI'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface Errors {
  name?: string
  phone?: string
  email?: string
  password?: string
}

/** C22 · Créer un compte client. */
export function ClientRegisterPage() {
  const { client, loginWithGoogle } = useClient()
  const { destination, link } = useAuthTarget()
  const navigate = useNavigate()

  // Coming back from « Modifier mon numéro »: the form keeps what was typed.
  const [pending] = useState(readPendingRegistration)
  const [name, setName] = useState(pending?.name ?? '')
  const [phone, setPhone] = useState(pending?.phone ?? '')
  const [email, setEmail] = useState(pending?.email ?? '')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState(false)

  if (client) return <Navigate to={destination} replace />

  function clear(key: keyof Errors) {
    setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (busy) return
    const next: Errors = {}
    if (!name.trim()) next.name = 'Entrez votre nom complet.'
    if (!PHONE_PATTERN.test(phone)) next.phone = 'Entrez un numéro valide, par exemple 77 000 00 00.'
    if (email.trim() && !EMAIL_PATTERN.test(email.trim())) next.email = 'Cette adresse e-mail n’est pas valide.'
    if (password.length < CLIENT_PASSWORD_MIN) {
      next.password = `Le mot de passe doit faire au moins ${CLIENT_PASSWORD_MIN} caractères.`
    }
    setErrors(next)
    if (Object.keys(next).length > 0) return

    setBusy(true)
    const result = await startRegistration(name, phone, email, password)
    setBusy(false)
    if (!result.ok) {
      setErrors({ phone: result.error })
      return
    }
    navigate(link('/verifier-mon-numero'))
  }

  return (
    <AuthShell
      eyebrow="Nouveau client"
      title="Créer mon compte"
      subtitle="Quelques informations suffisent. Votre numéro sert pour la livraison et les SMS de suivi."
    >
      <GoogleButton onClick={loginWithGoogle} />
      <OrDivider />

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Field id="reg-name" label="Nom complet" error={errors.name}>
          <input
            id="reg-name"
            type="text"
            autoComplete="name"
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              clear('name')
            }}
            placeholder="Ex. Aïssatou Diallo"
            aria-invalid={!!errors.name || undefined}
            aria-describedby={errors.name ? 'reg-name-error' : undefined}
            className={`${inputClass} ${errors.name ? 'border-[#B23A2B] focus:border-[#B23A2B]' : ''}`}
          />
        </Field>
        <Field id="reg-phone" label="Numéro de téléphone (+221)" error={errors.phone}>
          <PhoneInput
            id="reg-phone"
            digits={phone}
            onChange={(v) => {
              setPhone(v)
              clear('phone')
            }}
            invalid={!!errors.phone}
          />
        </Field>
        <Field id="reg-email" label="Adresse e-mail (facultatif)" error={errors.email}>
          <input
            id="reg-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              clear('email')
            }}
            placeholder="aissatou@exemple.com"
            aria-invalid={!!errors.email || undefined}
            aria-describedby={errors.email ? 'reg-email-error' : undefined}
            className={`${inputClass} ${errors.email ? 'border-[#B23A2B] focus:border-[#B23A2B]' : ''}`}
          />
        </Field>
        <Field
          id="reg-password"
          label={`Mot de passe (${CLIENT_PASSWORD_MIN} caractères minimum)`}
          error={errors.password}
        >
          <PasswordInput
            id="reg-password"
            autoComplete="new-password"
            value={password}
            onChange={(v) => {
              setPassword(v)
              clear('password')
            }}
            invalid={!!errors.password}
          />
        </Field>

        <button type="submit" disabled={busy} className={`${primaryButtonClass} mt-2`}>
          Créer mon compte
        </button>

        <Link to={link('/connexion')} className={`${linkButtonClass} inline-block`}>
          Déjà un compte ? Me connecter
        </Link>
      </form>
    </AuthShell>
  )
}
