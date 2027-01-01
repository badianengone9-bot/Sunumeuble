import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  CLIENT_SESSION_KEY,
  checkClientLogin,
  completeRegistration,
  demoClient,
  readSessionClient,
  writeSession,
  type AuthResult,
  type ClientProfile,
} from '../lib/clientAccounts'

interface ClientContextValue {
  /** The signed-in client, or null. */
  client: ClientProfile | null
  /** `remember` : « Se souvenir de moi » (reste connecté entre les visites). */
  login: (phone: string, password: string, remember?: boolean) => Promise<AuthResult>
  /** "Continuer avec Google": the demonstration account. */
  loginWithGoogle: () => void
  /** The SMS code was right: create the account and sign in. */
  finishRegistration: () => Promise<AuthResult>
  logout: () => void
  /** True just after the client chose to sign out (so a protected page leads home, not to the sign-in). */
  justLoggedOut: () => boolean
}

const ClientContext = createContext<ClientContextValue | null>(null)

export function ClientProvider({ children }: { children: ReactNode }) {
  const [client, setClient] = useState<ClientProfile | null>(readSessionClient)
  const loggedOutAt = useRef(0)

  // Signed in or out in another tab: follow it.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === CLIENT_SESSION_KEY) setClient(readSessionClient())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const value = useMemo<ClientContextValue>(() => {
    function signIn(profile: ClientProfile, remember = true) {
      writeSession(profile.id, remember)
      setClient(profile)
    }
    return {
      client,
      async login(phone, password, remember = true) {
        const result = await checkClientLogin(phone, password)
        if (result.ok) signIn(result.value, remember)
        return result
      },
      loginWithGoogle() {
        signIn(demoClient())
      },
      async finishRegistration() {
        const result = await completeRegistration()
        if (result.ok) signIn(result.value)
        return result
      },
      logout() {
        loggedOutAt.current = Date.now()
        writeSession(null)
        setClient(null)
      },
      justLoggedOut: () => Date.now() - loggedOutAt.current < 2000,
    }
  }, [client])

  return <ClientContext.Provider value={value}>{children}</ClientContext.Provider>
}

export function useClient(): ClientContextValue {
  const ctx = useContext(ClientContext)
  if (!ctx) throw new Error('useClient must be used within a ClientProvider')
  return ctx
}
