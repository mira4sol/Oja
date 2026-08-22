import { type ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link, useLocation } from 'wouter'
import { useAuth } from '@/contexts/AuthContext'
import { adminNavItems } from '@/data/admin-nav'
import { userDisplayName, userInitials } from '@/lib/identity'
import { UserAvatar } from '@/components/UserAvatar'

export function AdminShell({ children }: { children: ReactNode }) {
  const [location] = useLocation()
  const { logout, appUser } = useAuth()
  const activeItem = adminNavItems.find((item) => item.href === location)
  const pageName = location.startsWith('/admin/assets/') && location !== '/admin/assets'
    ? 'Asset'
    : (activeItem?.label ?? 'Admin')
  const initials = userInitials(appUser)
  const displayName = userDisplayName(appUser)

  return (
    <div className="oja-app">
      <aside className="sidebar">
        <Link href="/admin" className="brand" data-testid="link-admin-brand">
          <span className="brand-mark">oj</span>
          <span className="brand-name">oja</span>
        </Link>
        <div className="sidebar-label">The house</div>
        <nav className="nav-stack" aria-label="Admin navigation">
          {adminNavItems.map((item) => {
            const Icon = item.icon
            const active = item.href === '/admin/assets'
              ? location.startsWith('/admin/assets')
              : location === item.href
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-link ${active ? 'active' : ''}`}
                data-testid={`link-admin-nav-${item.label.toLowerCase().replace(' ', '-')}`}
              >
                <Icon size={16} strokeWidth={1.8} />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-note">
          <strong>Steward with care</strong>
          <p>Every asset you list becomes someone’s next hold. Launch only what you would keep.</p>
        </div>
        <Link href="/" className="nav-link" data-testid="link-admin-leave">
          <ArrowLeft size={16} strokeWidth={1.8} />
          <span>Personal app</span>
        </Link>
        <div className="profile-mini">
          <UserAvatar seed={appUser?.id ?? displayName} initials={initials} />
          <div>
            <strong>{displayName}</strong>
            <span>Admin</span>
          </div>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <span className="eyebrow">Platform /</span>
            <span className="breadcrumb">{pageName}</span>
          </div>
          <div className="top-actions">
            <button
              className="btn btn-quiet"
              type="button"
              data-testid="button-admin-sign-out"
              onClick={() => void logout()}
            >
              Sign out
            </button>
            <UserAvatar seed={appUser?.id ?? displayName} initials={initials} className="top-avatar" />
          </div>
        </header>
        {children}
      </main>
      <nav className="mobile-nav" aria-label="Admin mobile navigation">
        {adminNavItems.map((item) => {
          const Icon = item.icon
          return (
            <Link
              key={item.href}
              href={item.href}
              className={location.startsWith('/admin/assets') && item.href === '/admin/assets' ? 'active' : location === item.href ? 'active' : ''}
              data-testid={`link-admin-mobile-${item.label.toLowerCase().replace(' ', '-')}`}
            >
              <Icon size={18} strokeWidth={1.8} />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
