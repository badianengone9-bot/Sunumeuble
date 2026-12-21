import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useClient } from '../../context/ClientContext'
import { startPasswordReset } from '../../lib/clientAccounts'
import {
  AuthShell,
  Field,
  PHONE_PATTERN,
  PasswordNote,
  PhoneInput,
  primaryButtonClass,
  useAuthTarget,
} from '../../components/client/ClientAuthUI'

/** C21a · Mot de passe oublié. */
export function ClientForgotPage() {
  const { client } = useClient()
  const { destination, link } = useAuthTarget()
  const navigate = useNavigate()
  const [phone, setPhone] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (client) return <Navigate to={destination} replace />

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (busy) return
    if (!PHONE_PATTERN.test(phone)) {
      setError('Entrez un numéro valide, par exemple 77 000 00 00.')
      return
    }
    setBusy(true)
    const result = await startPasswordReset(phone)
    setBusy(false)
    if (!result.ok) {
      setError(result.error)
      return
    }
    navigate(link('/nouveau-mot-de-passe'))
  }

  return (
    <AuthShell
      eyebrow="Mot de passe oublié"
      title="Mot de passe oublié"
      subtitle="Entrez votre numéro. Nous vous envoyons un code par SMS pour créer un nouveau mot de passe."
      below={<PasswordNote />}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Field id="forgot-phone" label="Numéro de téléphone (+221)" error={error}>
          <PhoneInput
            id="forgot-phone"
            digits={phone}
            onChange={(v) => {
              setPhone(v)
              setError(null)
            }}
            invalid={!!error}
          />
        </Field>
        <button type="submit" disabled={busy} className={primaryButtonClass}>
          Recevoir un code
        </button>
      </form>
    </AuthShell>
  )
}
