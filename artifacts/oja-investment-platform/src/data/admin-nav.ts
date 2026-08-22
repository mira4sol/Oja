import {
  ClipboardList,
  LayoutDashboard,
  Sparkles,
  Users,
} from 'lucide-react'

export const adminNavItems = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/assets', label: 'Assets', icon: Sparkles },
  { href: '/admin/users', label: 'Users', icon: Users },
  { href: '/admin/audit', label: 'Audit log', icon: ClipboardList },
]
