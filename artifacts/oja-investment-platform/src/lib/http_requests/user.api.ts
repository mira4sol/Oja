import type { AppUser, SetupProfile } from '@/types/api'
import { ojaFetchData } from './client'

export const userAPI = {
  me: () => ojaFetchData<AppUser>('/me', { method: 'GET' }),
  setup: (body: SetupProfile) =>
    ojaFetchData<AppUser>('/me/setup', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
}
