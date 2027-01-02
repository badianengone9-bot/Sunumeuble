import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useClient } from '../../context/ClientContext'
import { SMS_CODE, readPendingRegistration } from '../../lib/clientAccounts'
import { formatSenegalPhone } from '../../components/SenegalPhoneInput'
import {
  AuthShell,
  CodeInput,
  FieldError,
  ResendTimer,
  SmallLink,
  SmsPopup,
  labelClass,
  primaryButtonClass,
  useAuthTarget,
  useSmsPopup,
} from '../../components/client/ClientAuthUI'

/** C22b · Vérifier mon numéro. The account is created once the code is right. */
export function ClientVerifyPage() {
  const { client, finishRegistration } = useClient()
  const { destination, link } = useAuthTarget()
  const sms = useSmsPopup()
  const [pending] = useState(readPendingRegistration)
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (client) return <Navigate to={destination} replace />
  // Nothing to verify (page opened directly): back to the form.
  if (!pending) return <Navigate to={link('/creer-un-compte')} replace />

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (busy) return
    if (code !== SMS_CODE) {
      setError('Ce code n’est pas le bon.')
      return
    }
    setBusy(true)
    const result = await finishRegistration()
    setBusy(false)
    // Success: the client is signed in and the page redirects (see above).
    if (!result.ok) setError(result.error)
  }

  return (
    <>
      <SmsPopup visible={sms.visible} onClose={sms.close} />
      <AuthShell
        eyebrow="Nouveau client"
        title="Vérifiez votre numéro"
        subtitle={`Nous avons envoyé un code au ${formatSenegalPhone(pending.phone)}.`}
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <p id="verify-label" className={labelClass}>
              Code reçu par SMS
            </p>
            <CodeInput
              value={code}
              onChange={(v) => {
                setCode(v)
                setError(null)
              }}
              invalid={!!error}
              describedBy="verify-error"
              autoFocus
            />
            <FieldError id="verify-error">{error}</FieldError>
          </div>

          <ResendTimer onResend={sms.resend} />

          <button
            type="submit"
            disabled={busy || code.length < 4}
            className={`${primaryButtonClass} disabled:cursor-not-allowed disabled:bg-[#D9B996] disabled:opacity-100`}
          >
            Vérifier mon numéro
          </button>

          <SmallLink to={link('/creer-un-compte')}>Modifier mon numéro</SmallLink>
        </form>
      </AuthShell>
    </>
  )
}
