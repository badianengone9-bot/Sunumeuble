import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useClient } from '../../context/ClientContext'
import {
  CLIENT_PASSWORD_MIN,
  SMS_CODE,
  finishPasswordReset,
  readPasswordReset,
} from '../../lib/clientAccounts'
import {
  AuthShell,
  Field,
  PasswordInput,
  PasswordNote,
  ResendTimer,
  SmsPopup,
  inputClass,
  primaryButtonClass,
  useAuthTarget,
  useSmsPopup,
} from '../../components/client/ClientAuthUI'

/** C21b · Nouveau mot de passe. */
export function ClientNewPasswordPage() {
  const { client } = useClient()
  const { destination, link } = useAuthTarget()
  const navigate = useNavigate()
  const sms = useSmsPopup()
  const [phone] = useState(readPasswordReset)
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [codeError, setCodeError] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (client) return <Navigate to={destination} replace />
  // No request in progress (page opened directly): back to the first step.
  if (!phone) return <Navigate to={link('/mot-de-passe-oublie')} replace />

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (busy) return
    const badCode = code !== SMS_CODE
    const badPassword = password.length < CLIENT_PASSWORD_MIN
    setCodeError(badCode ? 'Ce code n’est pas le bon.' : null)
    setPasswordError(
      badPassword ? `Le mot de passe doit faire au moins ${CLIENT_PASSWORD_MIN} caractères.` : null,
    )
    if (badCode || badPassword) return
    setBusy(true)
    const result = await finishPasswordReset(password)
    setBusy(false)
    if (!result.ok) {
      setCodeError(result.error)
      return
    }
    navigate(link('/connexion'), {
      replace: true,
      state: { notice: 'Mot de passe modifié. Connectez-vous avec votre nouveau mot de passe.' },
    })
  }

  return (
    <>
      <SmsPopup visible={sms.visible} onClose={sms.close} />
      <AuthShell
        eyebrow="Mot de passe oublié"
        title="Nouveau mot de passe"
        subtitle="Tapez le code reçu par SMS, puis choisissez un nouveau mot de passe."
        below={<PasswordNote />}
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-7 sm:space-y-9">
          <div>
            <Field id="new-code" label="Code reçu par SMS" error={codeError}>
              <input
                id="new-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={4}
                autoFocus
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.replace(/\D/g, '').slice(0, 4))
                  setCodeError(null)
                }}
                placeholder="Ex. : 4 8 2 7"
                aria-invalid={!!codeError || undefined}
                aria-describedby={codeError ? 'new-code-error' : undefined}
                className={`${inputClass} tracking-[0.5em] ${codeError ? 'border-[#B23A2B]' : ''}`}
              />
            </Field>
            <div className="mt-3">
              <ResendTimer onResend={sms.resend} />
            </div>
          </div>

          <Field
            id="new-password"
            label={`Nouveau mot de passe (${CLIENT_PASSWORD_MIN} caractères minimum)`}
            error={passwordError}
          >
            <PasswordInput
              id="new-password"
              autoComplete="new-password"
              value={password}
              onChange={(v) => {
                setPassword(v)
                setPasswordError(null)
              }}
              invalid={!!passwordError}
            />
          </Field>

          <button type="submit" disabled={busy} className={primaryButtonClass}>
            Enregistrer
          </button>
        </form>
      </AuthShell>
    </>
  )
}
