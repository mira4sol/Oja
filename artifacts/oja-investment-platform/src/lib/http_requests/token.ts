import { readStorage, removeStorage, writeStorage } from '@/lib/storage'

export const IDENTITY_TOKEN_KEY = 'oja:identity-token'
const PRIVY_ID_TOKEN_KEY = 'privy:id_token'

export function persistIdentityToken(token: string): void {
  writeStorage(IDENTITY_TOKEN_KEY, token)
}

export function readIdentityToken(): string | null {
  return readStorage(IDENTITY_TOKEN_KEY) ?? readStorage(PRIVY_ID_TOKEN_KEY)
}

export function clearIdentityToken(): void {
  removeStorage(IDENTITY_TOKEN_KEY)
}

function withTimeout(candidate: Promise<string | null>, ms = 4000): Promise<string | null> {
  return Promise.race([
    candidate,
    new Promise<null>((resolve) => {
      window.setTimeout(() => resolve(null), ms)
    }),
  ])
}

export async function resolveAuthToken(candidates: Array<string | null | undefined | Promise<string | null>>): Promise<string | null> {
  for (const candidate of candidates) {
    const token = await withTimeout(Promise.resolve(candidate ?? null))
    if (token) return token
  }
  return readIdentityToken()
}
