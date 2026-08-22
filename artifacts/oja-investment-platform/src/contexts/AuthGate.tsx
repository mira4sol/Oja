import { type ReactNode } from 'react'
import { Redirect, useLocation } from 'wouter'
import { AuthScreen } from '@/components/AuthScreen'
import { useAuth } from '@/contexts/AuthContext'
import { isSetupComplete } from '@/lib/identity'

const PUBLIC_PATHS = new Set(['/login'])
const ONBOARD_PATH = '/onboard'

export function AuthGate({ children }: { children: ReactNode }) {
  const { ready, authenticated, syncState, appUser, refreshUser } = useAuth()
  const [location] = useLocation()
  const isPublic = PUBLIC_PATHS.has(location)
  const onOnboard = location === ONBOARD_PATH
  const setupComplete = isSetupComplete(appUser)

  if (!ready) {
    return (
      <AuthScreen
        titleId="auth-wait-title"
        title={<>One <em>moment.</em></>}
        description="We’re preparing your space."
        busy
      />
    )
  }

  if (!authenticated && !isPublic) {
    return <Redirect to="/login" />
  }

  if (!authenticated && isPublic) {
    return <>{children}</>
  }

  if (authenticated && syncState === 'error' && !appUser) {
    return (
      <AuthScreen
        titleId="auth-error-title"
        title={<>We couldn’t <em>reach</em> your account.</>}
        description="Your sign-in worked. The house could not load your profile."
      >
        <button
          className="btn btn-primary btn-block login-button"
          type="button"
          data-testid="button-retry-session"
          onClick={() => void refreshUser().catch(() => undefined)}
        >
          Try again
        </button>
      </AuthScreen>
    )
  }

  if (authenticated && !appUser && syncState !== 'ready') {
    return (
      <AuthScreen
        titleId="auth-sync-title"
        title={<>One <em>moment.</em></>}
        description="We’re opening your space."
        busy
      />
    )
  }

  if (authenticated && appUser && !setupComplete && !onOnboard) {
    return <Redirect to={ONBOARD_PATH} />
  }

  if (authenticated && setupComplete && (location === '/login' || onOnboard)) {
    return <Redirect to="/" />
  }

  return <>{children}</>
}
