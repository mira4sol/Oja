import { useAuth } from '@/contexts/AuthContext'
import { ArrowUpRight } from 'lucide-react'

export default function Login() {
  const { login, ready } = useAuth()

  return (
    <main className='login-page'>
      <div className='login-glow login-glow-one' />
      <div className='login-glow login-glow-two' />
      <section className='login-card reveal' aria-labelledby='login-title'>
        <div className='login-brand'>
          <span className='brand-mark'>oj</span>
          <span className='brand-name'>oja</span>
        </div>
        <div className='login-copy'>
          <div className='eyebrow'>Personal wealth</div>
          <h1 id='login-title'>Welcome back.</h1>
          <p>Continue to your considered view of wealth.</p>
        </div>
        <button
          className='btn btn-primary btn-block login-button'
          data-testid='button-login'
          type='button'
          disabled={!ready}
          onClick={login}
        >
          <span className='login-mark'>→</span>
          Log in
          <ArrowUpRight size={15} />
        </button>
        <div className='login-divider'>
          <span>Secure access</span>
        </div>
        <p className='login-footnote'>
          Protected access to your investment account.
        </p>
      </section>
    </main>
  )
}
