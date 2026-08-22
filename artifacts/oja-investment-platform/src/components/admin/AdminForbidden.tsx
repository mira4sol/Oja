import { ArrowUpRight } from 'lucide-react'
import { Link } from 'wouter'

export function AdminForbidden() {
  return (
    <main className="login-page" data-testid="page-admin-forbidden">
      <div className="login-glow login-glow-one" />
      <div className="login-glow login-glow-two" />
      <section className="login-card reveal" aria-labelledby="admin-forbidden-title">
        <div className="login-brand">
          <span className="brand-mark">oj</span>
          <span className="brand-name">oja</span>
        </div>
        <div className="login-copy">
          <div className="eyebrow">Platform</div>
          <h1 id="admin-forbidden-title">
            This room is <em>closed.</em>
          </h1>
          <p>Admin tools are reserved for stewards of the house.</p>
        </div>
        <Link href="/" className="btn btn-primary btn-block login-button" data-testid="link-leave-admin">
          Return to your wealth
          <ArrowUpRight size={15} />
        </Link>
        <p className="login-footnote">If you need access, ask another admin.</p>
      </section>
    </main>
  )
}
