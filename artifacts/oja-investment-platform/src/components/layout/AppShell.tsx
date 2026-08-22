import { type ReactNode, useState } from 'react';
import { Bell, LogOut, Search, Settings2, Shield } from 'lucide-react';
import { Link, useLocation } from 'wouter';
import { useAuth } from '@/contexts/AuthContext';
import { navItems } from '@/data/nav-items';
import { isAdmin, userDisplayName, userInitials } from '@/lib/identity';
import { UserAvatar } from '@/components/UserAvatar';

export function AppShell({ children }: { children: ReactNode }) {
  const [location, setLocation] = useLocation();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const { logout, appUser } = useAuth();
  const initials = userInitials(appUser);
  const displayName = userDisplayName(appUser);
  const activeItem = navItems.find((item) => item.href === location);
  const pageName = activeItem?.label ?? (location === '/settings' ? 'Settings' : 'Oja');

  return (
    <div className="oja-app">
      <aside className="sidebar">
        <Link href="/" className="brand" data-testid="link-brand">
          <span className="brand-mark">oj</span>
          <span className="brand-name">oja</span>
        </Link>
        <div className="sidebar-label">Your wealth</div>
        <nav className="nav-stack" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className={`nav-link ${location === item.href ? 'active' : ''}`} data-testid={`link-nav-${item.label.toLowerCase()}`}>
                <Icon size={16} strokeWidth={1.8} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-note">
          <strong>Invest with perspective</strong>
          <p>Small, consistent decisions are how wealth becomes a place to stand.</p>
        </div>
        {isAdmin(appUser) && (
          <Link href="/admin" className="nav-link" data-testid="link-nav-admin">
            <Shield size={16} strokeWidth={1.8} />
            <span>Admin</span>
          </Link>
        )}
        <Link href="/settings" className={`nav-link ${location === '/settings' ? 'active' : ''}`} data-testid="link-nav-settings">
          <Settings2 size={16} strokeWidth={1.8} />
          <span>Settings</span>
        </Link>
        <div className="profile-mini">
          <UserAvatar seed={appUser?.id ?? displayName} initials={initials} />
          <div>
            <strong>{displayName}</strong>
            <span>{appUser?.email ?? 'Personal account'}</span>
          </div>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <span className="eyebrow">Personal wealth /</span>
            <span className="breadcrumb">{pageName}</span>
          </div>
          <div className="top-actions">
            <button className="icon-btn" aria-label="Search" onClick={() => setLocation('/market')} data-testid="button-global-search"><Search size={17} /></button>
            <div style={{ position: 'relative' }}>
              <button className="icon-btn" aria-label="Notifications" onClick={() => setNotificationsOpen((open) => !open)} data-testid="button-notifications"><Bell size={17} /></button>
              {notificationsOpen && (
                <div className="notification-pop card" style={{ position: 'absolute', right: 0, top: 44, width: 245, padding: 14, zIndex: 40 }}>
                  <div className="label">Today</div>
                  <p style={{ margin: '9px 0 0', color: '#403d54', fontSize: 11, lineHeight: 1.45 }}>Your monthly portfolio note is ready to read.</p>
                  <button className="text-button" style={{ marginTop: 10 }} onClick={() => setNotificationsOpen(false)} data-testid="button-dismiss-notification">Dismiss</button>
                </div>
              )}
            </div>
            <button className="topbar-profile" type="button" aria-label="Open profile" onClick={() => setLocation('/settings')} data-testid="button-profile-menu">
              <span className="topbar-profile-copy">
                <strong>{displayName}</strong>
                <span>{appUser?.email ?? 'Personal account'}</span>
              </span>
              <UserAvatar seed={appUser?.id ?? displayName} initials={initials} className="top-avatar" />
            </button>
          </div>
        </header>
        {children}
        {location === '/settings' && <div className="settings-signout-shell"><div><strong>Sign out</strong><span>Leave your Oja account on this device.</span></div><button className="btn btn-signout" type="button" data-testid="button-sign-out" onClick={() => void logout()}><LogOut size={15} /> Sign out</button></div>}
      </main>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {[...navItems.slice(0, 4), { href: '/settings', label: 'Settings', icon: Settings2 }].map((item) => {
          const Icon = item.icon;
          return <Link key={item.href} href={item.href} className={location === item.href ? 'active' : ''} data-testid={`link-mobile-${item.label.toLowerCase()}`}><Icon size={18} strokeWidth={1.8} /><span>{item.label}</span></Link>;
        })}
      </nav>
    </div>
  );
}
