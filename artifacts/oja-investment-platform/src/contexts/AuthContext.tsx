import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  getAccessToken,
  getIdentityToken,
  useIdentityToken,
  usePrivy,
  type User,
} from '@privy-io/react-auth'
import {
  clearSession,
  persistIdentityToken,
  persistSessionUser,
  readSessionUser,
  resolveAuthToken,
  userAPI,
} from '@/lib/http_requests'
import type { UserRole } from '@/lib/identity'
import type { AppUser, SetupProfile } from '@/types/api'

export type SyncState = 'idle' | 'checking' | 'ready' | 'error'

type AuthContextValue = {
  ready: boolean
  authenticated: boolean
  syncState: SyncState
  privyUser: User | null
  appUser: AppUser | null
  role: UserRole
  login: () => void
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
  completeSetup: (profile: SetupProfile) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const { ready, authenticated, user, login, logout } = usePrivy()
  const { identityToken } = useIdentityToken()
  const [appUser, setAppUser] = useState<AppUser | null>(readSessionUser)
  const [syncState, setSyncState] = useState<SyncState>(appUser ? 'ready' : 'idle')
  const lastSyncedToken = useRef<string | null>(null)
  const syncing = useRef(false)

  const applyUser = useCallback((next: AppUser) => {
    persistSessionUser(next)
    setAppUser(next)
  }, [])

  const clearUser = useCallback(() => {
    clearSession()
    setAppUser(null)
    lastSyncedToken.current = null
    setSyncState('idle')
  }, [])

  const resolveToken = useCallback(
    () =>
      resolveAuthToken([
        identityToken,
        getIdentityToken(),
        getAccessToken(),
      ]),
    [identityToken],
  )

  const syncUser = useCallback(async (token: string, force = false) => {
    if (!force && lastSyncedToken.current === token) return
    if (syncing.current) return

    syncing.current = true
    setSyncState('checking')
    persistIdentityToken(token)

    try {
      applyUser(await userAPI.me())
      lastSyncedToken.current = token
      setSyncState('ready')
    } catch (error) {
      setSyncState('error')
      throw error
    } finally {
      syncing.current = false
    }
  }, [applyUser])

  const completeSetup = useCallback(async (profile: SetupProfile) => {
    applyUser(await userAPI.setup(profile))
    setSyncState('ready')
  }, [applyUser])

  const refreshUser = useCallback(async () => {
    if (!authenticated) return
    const token = await resolveToken()
    if (!token) {
      setSyncState('error')
      return
    }
    lastSyncedToken.current = null
    await syncUser(token, true)
  }, [authenticated, resolveToken, syncUser])

  useEffect(() => {
    if (!ready) return

    if (!authenticated) {
      clearUser()
      return
    }

    let cancelled = false

    const timer = window.setTimeout(() => {
      void (async () => {
        const token = await resolveToken()
        if (cancelled) return
        if (!token) {
          setSyncState('error')
          return
        }
        try {
          await syncUser(token)
        } catch {
          // AuthGate renders the retry screen from syncState.
        }
      })()
    }, 0)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [authenticated, clearUser, ready, resolveToken, syncUser])

  const wrappedLogout = useCallback(async () => {
    await logout()
    clearUser()
  }, [clearUser, logout])

  const value = useMemo<AuthContextValue>(
    () => ({
      ready,
      authenticated,
      syncState,
      privyUser: user ?? null,
      appUser,
      role: appUser?.role ?? 'user',
      login,
      logout: wrappedLogout,
      refreshUser,
      completeSetup,
    }),
    [appUser, authenticated, completeSetup, login, ready, refreshUser, syncState, user, wrappedLogout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
