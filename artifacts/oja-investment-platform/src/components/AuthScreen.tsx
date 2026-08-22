import { type ReactNode } from 'react'

export function AuthScreen({
  titleId,
  title,
  description,
  busy,
  children,
}: {
  titleId: string
  title: ReactNode
  description: string
  busy?: boolean
  children?: ReactNode
}) {
  return (
    <main className="login-page" aria-busy={busy} aria-live="polite">
      <div className="login-glow login-glow-one" />
      <div className="login-glow login-glow-two" />
      <section className="login-card auth-wait-card reveal" aria-labelledby={titleId}>
        <div className="login-brand">
          <span className={`brand-mark ${busy ? 'auth-wait-mark' : ''}`}>oj</span>
          <span className="brand-name">oja</span>
        </div>
        <div className="login-copy">
          <div className="eyebrow">Personal wealth</div>
          <h1 id={titleId}>{title}</h1>
          <p>{description}</p>
        </div>
        {busy ? (
          <div className="auth-wait-rail" aria-hidden="true">
            <span />
          </div>
        ) : null}
        {children}
        <p className="login-footnote">Held privately, as it should be.</p>
      </section>
    </main>
  )
}
