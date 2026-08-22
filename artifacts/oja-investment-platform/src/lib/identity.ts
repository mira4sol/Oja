import type { AppUser, UserRole } from '@/types/api'

export type { UserRole }

export function isAdmin(user: AppUser | null | undefined): boolean {
  return user?.role === 'admin'
}

export function isSetupComplete(user: AppUser | null | undefined): boolean {
  return Boolean(user?.setupComplete)
}

export function userFirstName(user: AppUser | null | undefined): string {
  if (user?.firstName) return user.firstName
  return userDisplayName(user).split(' ')[0] ?? 'there'
}

export function userDisplayName(user: AppUser | null | undefined): string {
  if (!user) return 'Investor'

  if (user.firstName && user.lastName) {
    return `${user.firstName} ${user.lastName}`
  }

  if (user.firstName) return user.firstName

  if (user.email) {
    const local = user.email.split('@')[0] ?? ''
    const parts = local.split(/[._-]+/).filter(Boolean)
    if (parts.length >= 2) {
      return parts
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ')
    }
    return local
  }

  if (user.walletAddress) {
    return `${user.walletAddress.slice(0, 4)}…${user.walletAddress.slice(-4)}`
  }

  return 'Investor'
}

export function userInitials(user: AppUser | null | undefined): string {
  if (!user) return 'OJ'

  if (user.firstName && user.lastName) {
    return `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase()
  }

  if (user.email) {
    const local = user.email.split('@')[0] ?? ''
    const parts = local.split(/[._-]+/).filter(Boolean)
    if (parts.length >= 2) {
      return `${parts[0]?.charAt(0) ?? ''}${parts[1]?.charAt(0) ?? ''}`.toUpperCase()
    }
    return local.slice(0, 2).toUpperCase() || 'OJ'
  }

  if (user.walletAddress) {
    return user.walletAddress.slice(0, 2).toUpperCase()
  }

  return 'OJ'
}
