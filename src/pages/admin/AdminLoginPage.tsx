import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { AdminTopBar } from '../../components/admin/AdminLayout'
import { btnPrimary, Eyebrow, InfoNote, inputClass } from '../../components/admin/AdminUI'
import { useAdmin } from '../../context/AdminContext'

const TEAM_DOMAIN = '@sunumeuble.sn'
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function AdminLoginPage() {
  const { user, expired, login } = useAdmin()
  const navigate = useNavigate()
  const [mode, setMode] = useState<'login' | 'forgot' | 'sent'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  if (user) return <Navigate to="/admin" replace />

  function checkEmail(): boolean {
    const value = email.trim().toLowerCase()
    if (!EMAIL_RE.test(value)) {
      setError('Saisissez une adresse e-mail valide.')
      return false
    }
    if (!value.endsWith(TEAM_DOMAIN)) {
      setError(`Utilisez votre adresse ${TEAM_DOMAIN}.`)
      return false
    }
    return true
  }

  function handleLogin(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (!checkEmail()) return
    if (password.length < 8) {
      setError('Le mot de passe contient au moins 8 caractères.')
      return
    }
    login(email.trim().toLowerCase())
    navigate('/admin', { replace: true })
  }

  function handleForgot(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (checkEmail()) setMode('sent')
  }

  const linkClass =
    'mx-auto block cursor-pointer text-[15px] font-semibold text-[#A5601A] hover:text-[#8E5013]'

  return (
    <div className="min-h-screen bg-[#FBF8F3]">
      <AdminTopBar />
      <div className="mx-auto w-full max-w-[460px] px-5 py-14 sm:py-[72px]">
        <div className="rounded-[22px] border border-[#E6DCCB] bg-white px-6 py-10 sm:px-7">
          <Eyebrow>Espace administrateur</Eyebrow>

          {mode === 'sent' ? (
            <>
              <h1 className="mt-4 font-sans text-[32px] font-bold text-[#4B2F13]">E-mail envoyé</h1>
              <p className="mt-3 text-[15.5px] leading-relaxed text-[#7A6650]">
                Si <strong className="text-[#4B2F13]">{email.trim()}</strong> appartient à l’équipe,
                vous recevrez un lien pour choisir un nouveau mot de passe.
              </p>
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`${btnPrimary} mt-8 h-[52px] w-full`}
              >
                Retour à la connexion
              </button>
            </>
          ) : (
            <>
              <h1 className="mt-4 font-sans text-[32px] font-bold text-[#4B2F13]">
                {mode === 'login' ? 'Connexion' : 'Mot de passe oublié'}
              </h1>
              <p className="mt-3 text-[15.5px] text-[#7A6650]">
                {mode === 'login'
                  ? 'Accès réservé à l’équipe SUNU MEUBLE.'
                  : 'Recevez un lien pour choisir un nouveau mot de passe.'}
              </p>

              {expired && mode === 'login' && (
                <p className="mt-5 rounded-[10px] bg-[#FBEDEB] px-4 py-3 text-[14px] text-[#9B2C24]">
                  Votre session s’est fermée après 30 minutes sans activité. Reconnectez-vous.
                </p>
              )}

              <form
                onSubmit={mode === 'login' ? handleLogin : handleForgot}
                noValidate
                className="mt-6"
              >
                <label htmlFor="admin-email" className="block text-[14px] font-semibold text-[#4B2F13]">
                  Adresse e-mail
                </label>
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="username"
                  placeholder="awa.diop@sunumeuble.sn"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`${inputClass} mt-2`}
                  required
                />

                {mode === 'login' && (
                  <>
                    <label
                      htmlFor="admin-password"
                      className="mt-9 block text-[14px] font-semibold text-[#4B2F13]"
                    >
                      Mot de passe
                    </label>
                    <input
                      id="admin-password"
                      type="password"
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`${inputClass} mt-2`}
                      required
                    />
                  </>
                )}

                {error && (
                  <p role="alert" className="mt-4 text-[14px] font-medium text-[#B23A2B]">
                    {error}
                  </p>
                )}

                <button type="submit" className={`${btnPrimary} mt-10 h-[52px] w-full text-[16px]`}>
                  {mode === 'login' ? 'Se connecter' : 'Envoyer le lien'}
                </button>
              </form>

              <button
                type="button"
                onClick={() => {
                  setError('')
                  setMode(mode === 'login' ? 'forgot' : 'login')
                }}
                className={`${linkClass} mt-6`}
              >
                {mode === 'login' ? 'Mot de passe oublié ?' : 'Retour à la connexion'}
              </button>
            </>
          )}
        </div>

        <InfoNote className="mt-5 text-[15px]">
          Pour la sécurité, la session se ferme après 30 minutes sans activité.
        </InfoNote>
      </div>
    </div>
  )
}
