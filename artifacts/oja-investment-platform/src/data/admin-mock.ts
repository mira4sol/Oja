import { assets } from '@/data/mock-data'
import type { AdminAsset, AdminUser, AuditEvent } from '@/types/admin'

const comingIds = new Set(['agri', 'solar'])

export const adminAssets: AdminAsset[] = [
  ...assets.map((asset): AdminAsset => ({
    ...asset,
    status: comingIds.has(asset.id) ? 'coming' : 'live',
    holders: comingIds.has(asset.id) ? 0 : { seplat: 214, dangote: 186, microsoft: 142, vanguard: 98, fgb: 301, 'money-market': 447 }[asset.id] ?? 24,
    aum: comingIds.has(asset.id)
      ? '—'
      : { seplat: '₦42.8m', dangote: '₦31.2m', microsoft: '$186k', vanguard: '$94k', fgb: '₦78.4m', 'money-market': '₦112m' }[asset.id] ?? '—',
    launchedAt: comingIds.has(asset.id)
      ? 'Not yet'
      : { seplat: '12 Jan 2024', dangote: '12 Jan 2024', microsoft: '04 Mar 2024', vanguard: '18 Mar 2024', fgb: '02 Feb 2024', 'money-market': '12 Jan 2024' }[asset.id] ?? '12 Jan 2024',
  })),
  {
    id: 'draft-cocoa',
    symbol: 'CCN',
    name: 'Ondo Cocoa Notes',
    category: 'Agriculture',
    type: 'Real-world assets',
    price: 'Draft',
    return: 'Draft',
    description: 'Seasonal notes against a cooperative cocoa harvest.',
    risk: 'Moderate',
    accent: 'sand',
    status: 'draft',
    holders: 0,
    aum: '—',
    launchedAt: 'Not yet',
  },
] satisfies AdminAsset[]

export const adminUsers: AdminUser[] = [
  { id: 'usr_ahmad', name: 'Ahmad Musa', email: 'ahmad@oja.africa', initials: 'AM', role: 'admin', status: 'active', wallet: '7xK4…mN2p', joined: '08 Jan 2024', holdings: '—' },
  { id: 'usr_amara', name: 'Amara Mensah', email: 'amara.mensah@email.com', initials: 'AM', role: 'user', status: 'active', wallet: '9pQ2…kL8w', joined: '14 Feb 2024', holdings: '₦1.25m' },
  { id: 'usr_chioma', name: 'Chioma Okonkwo', email: 'chioma.o@email.com', initials: 'CO', role: 'user', status: 'active', wallet: '3bR7…tY1c', joined: '03 Mar 2024', holdings: '₦842k' },
  { id: 'usr_tunde', name: 'Tunde Balogun', email: 'tunde.b@email.com', initials: 'TB', role: 'user', status: 'active', wallet: '5nW9…qH4s', joined: '21 Mar 2024', holdings: '$2,410' },
  { id: 'usr_ibrahim', name: 'Ibrahim Diallo', email: 'ibrahim.d@email.com', initials: 'ID', role: 'admin', status: 'active', wallet: '2cF6…vP0a', joined: '11 Apr 2024', holdings: '—' },
  { id: 'usr_ngozi', name: 'Ngozi Eze', email: 'ngozi.eze@email.com', initials: 'NE', role: 'user', status: 'active', wallet: '8mD1…jR5e', joined: '02 May 2024', holdings: '₦390k' },
  { id: 'usr_fatima', name: 'Fatima Yusuf', email: 'fatima.y@email.com', initials: 'FY', role: 'user', status: 'restricted', wallet: '4kT8…wB3n', joined: '19 Jun 2024', holdings: '₦0' },
  { id: 'usr_kemi', name: 'Kemi Adeyemi', email: 'kemi.a@email.com', initials: 'KA', role: 'user', status: 'active', wallet: '6hL3…zX7d', joined: '08 Jul 2024', holdings: '₦1.08m' },
  { id: 'usr_david', name: 'David Okoro', email: 'david.okoro@email.com', initials: 'DO', role: 'user', status: 'active', wallet: '1sP5…cM9f', joined: '27 Aug 2024', holdings: '$880' },
  { id: 'usr_sarah', name: 'Sarah Chen', email: 'sarah.chen@email.com', initials: 'SC', role: 'user', status: 'active', wallet: '0aY2…nQ6u', joined: '04 Sep 2024', holdings: '$1,205' },
]

export const auditEvents: AuditEvent[] = [
  { id: 'aud-01', actor: 'Ahmad Musa', action: 'Launched asset', target: 'Lagos Solar Co-op', kind: 'Assets', date: 'Today · 09:14', detail: 'Marked coming soon for the market.' },
  { id: 'aud-02', actor: 'Amara Mensah', action: 'Funded wallet', target: '₦120,000', kind: 'Investments', date: 'Today · 08:41', detail: 'Bank transfer · OJA-8472.' },
  { id: 'aud-03', actor: 'System', action: 'New investor joined', target: 'Sarah Chen', kind: 'Users', date: 'Yesterday · 16:22', detail: 'Personal account created.' },
  { id: 'aud-04', actor: 'Ibrahim Diallo', action: 'Restricted access', target: 'Fatima Yusuf', kind: 'Access', date: 'Yesterday · 11:05', detail: 'Account paused pending review.' },
  { id: 'aud-05', actor: 'Tunde Balogun', action: 'Purchased holding', target: 'Microsoft', kind: 'Investments', date: '18 Sep · 14:18', detail: '0.8 shares at $415.72.' },
  { id: 'aud-06', actor: 'Ahmad Musa', action: 'Published asset', target: 'FGN Bond 2029', kind: 'Assets', date: '04 Sep · 10:02', detail: 'Moved from draft to live.' },
  { id: 'aud-07', actor: 'Amara Mensah', action: 'Tried admin access', target: '/admin', kind: 'Access', date: '02 Sep · 19:47', detail: 'Blocked. Role is user.' },
  { id: 'aud-08', actor: 'Chioma Okonkwo', action: 'Received income', target: 'Seplat Energy', kind: 'Investments', date: '31 Aug · 07:12', detail: 'Dividend · ₦4,820.' },
  { id: 'aud-09', actor: 'System', action: 'Signed in', target: 'Kemi Adeyemi', kind: 'Access', date: '28 Aug · 21:33', detail: 'Trusted device · Lagos.' },
  { id: 'aud-10', actor: 'Ngozi Eze', action: 'Opened account', target: 'Personal wealth', kind: 'Users', date: '02 May · 13:08', detail: 'Email verified.' },
]

export const adminAnalytics = {
  aum: '$4.82M',
  aumChange: '+12.4% this quarter',
  investors: '1,284',
  liveAssets: '6',
  comingAssets: '2',
  depositsMonth: '$428,410',
  investmentsMonth: '312',
  newThisWeek: '47',
  restricted: '1',
}
