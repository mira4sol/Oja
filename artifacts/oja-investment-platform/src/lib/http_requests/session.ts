import { readJsonStorage, removeStorage, writeJsonStorage } from '@/lib/storage'
import type { AppUser } from '@/types/api'
import { clearIdentityToken } from './token'

export const SESSION_USER_KEY = 'oja:session-user'

export function persistSessionUser(user: AppUser): void {
  writeJsonStorage(SESSION_USER_KEY, user)
}

export function readSessionUser(): AppUser | null {
  return readJsonStorage<AppUser>(SESSION_USER_KEY)
}

export function clearSession(): void {
  removeStorage(SESSION_USER_KEY)
  clearIdentityToken()
}
