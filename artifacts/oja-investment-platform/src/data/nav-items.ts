import {
  Activity as ActivityIcon,
  Compass,
  FileText,
  LayoutDashboard,
  WalletCards,
} from 'lucide-react';

export const navItems = [
  { href: '/', label: 'Overview', icon: LayoutDashboard },
  { href: '/market', label: 'Market', icon: Compass },
  { href: '/wallet', label: 'Wallet', icon: WalletCards },
  { href: '/activity', label: 'Activity', icon: ActivityIcon },
  { href: '/documents', label: 'Documents', icon: FileText },
];
