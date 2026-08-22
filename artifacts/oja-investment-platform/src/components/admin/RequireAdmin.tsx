import type { ReactNode } from 'react'
import { AdminForbidden } from '@/components/admin/AdminForbidden'
import { useAuth } from '@/contexts/AuthContext'
import { isAdmin } from '@/lib/identity'

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { appUser } = useAuth()

  if (!isAdmin(appUser)) {
    return <AdminForbidden />
  }

  return <>{children}</>
}
