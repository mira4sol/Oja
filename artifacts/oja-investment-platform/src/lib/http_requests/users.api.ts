import type { AppUser } from '@/types/api'
import { ojaFetchData } from './client'

export type ApiAdminUser = AppUser & {
  createdAt: string
}

export const usersAPI = {
  list: () => ojaFetchData<ApiAdminUser[]>('/users', { method: 'GET' }),
}
