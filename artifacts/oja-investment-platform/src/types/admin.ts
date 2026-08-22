import type { Asset } from '@/types/asset'
import type { UserRole } from '@/lib/identity'

export type { UserRole }

export type AssetStatus = 'live' | 'coming' | 'draft'

export type AdminAsset = Asset & {
  status: AssetStatus
  holders: number
  aum: string
  launchedAt: string
  totalSupply?: string
  currency?: 'ngn' | 'usd'
}

export type UserStatus = 'active' | 'restricted'

export type AdminUser = {
  id: string
  name: string
  email: string
  initials: string
  role: UserRole
  status: UserStatus
  wallet: string
  joined: string
  holdings: string
}

export type AuditKind = 'Users' | 'Assets' | 'Access' | 'Investments' | 'System'

export type AuditEvent = {
  id: string
  actor: string
  action: string
  target: string
  kind: AuditKind
  date: string
  detail: string
}
