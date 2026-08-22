import { throwOjaApiError } from './errors'
import { readIdentityToken } from './token'
import { OJA_API_BASE_URL } from './urls'
import type { ApiFailure, ApiSuccess } from '@/types/api'

function joinPath(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`
  return `${OJA_API_BASE_URL}${normalized}`
}

function buildHeaders(init?: HeadersInit, hasBody = false): Headers {
  const headers = new Headers(init)
  const token = readIdentityToken()

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`)
  }
  if (token && !headers.has('privy-id-token')) {
    headers.set('privy-id-token', token)
  }
  if (hasBody && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  return headers
}

function rejectIfFailed(status: number, body: unknown): void {
  if (!body || typeof body !== 'object') return
  const payload = body as Partial<ApiFailure>
  if (payload.success === false) {
    throwOjaApiError(status, JSON.stringify(payload))
  }
}

export async function ojaFetch<T>(path: string, options?: RequestInit): Promise<T> {
  if (!OJA_API_BASE_URL) {
    throw new Error('VITE_API_URL is missing. Add it to .env and restart Vite.')
  }

  const { headers: initHeaders, ...rest } = options ?? {}
  const hasBody = rest.body !== undefined && rest.body !== null

  let res: Response
  try {
    res = await fetch(joinPath(path), {
      ...rest,
      headers: buildHeaders(initHeaders, hasBody),
    })
  } catch {
    throwOjaApiError(0, JSON.stringify({
      success: false,
      code: 'NETWORK_ERROR',
      message: 'Could not reach the server. Check your connection and try again.',
    }))
  }

  const raw = res.status === 204 ? '' : await res.text()

  if (!res.ok) {
    throwOjaApiError(res.status, raw || res.statusText)
  }

  if (res.status === 204 || !raw) {
    return undefined as T
  }

  let parsed: unknown = raw
  try {
    parsed = JSON.parse(raw)
  } catch {
    return raw as T
  }

  rejectIfFailed(res.status, parsed)
  return parsed as T
}

export async function ojaFetchData<T>(path: string, options?: RequestInit): Promise<T> {
  const payload = await ojaFetch<ApiSuccess<T>>(path, options)
  if (!payload || typeof payload !== 'object' || !('data' in payload)) {
    throwOjaApiError(500, JSON.stringify({
      success: false,
      message: 'The server returned an unexpected response.',
    }))
  }
  return payload.data
}
