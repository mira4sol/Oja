import { ojaFetchData } from './client'
import type { AuditKind } from '@/types/admin'

export type ApiAuditEvent = {
  id: string
  actor: string
  action: string
  target: string
  kind: AuditKind
  detail: string
  txHash: string | null
  createdAt: string
}

export const auditAPI = {
  list: (kind?: AuditKind) => {
    const query = kind ? `?kind=${encodeURIComponent(kind)}` : ''
    return ojaFetchData<ApiAuditEvent[]>(`/audit${query}`, { method: 'GET' })
  },
}
