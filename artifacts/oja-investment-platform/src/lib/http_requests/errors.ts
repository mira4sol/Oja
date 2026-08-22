const DEFAULT_MESSAGE = 'Something went wrong. Please try again.'

const GENERIC_MESSAGES = new Set([
  'Check the highlighted fields.',
  'Check the market.',
  'Validation failed',
  'Validation error',
])

const MESSAGE_ALIASES: Record<string, string> = {
  'Pass a full image URL.': 'Use a full image URL, starting with https://.',
  'Invalid url': 'Use a full image URL, starting with https://.',
  'Invalid URL': 'Use a full image URL, starting with https://.',
  'Required': 'This field is required.',
  'Invalid input': 'Check this field and try again.',
}

export class OjaApiError extends Error {
  readonly status: number
  readonly code?: string
  readonly fields?: Record<string, string>

  constructor(
    status: number,
    message: string,
    options?: { code?: string; fields?: Record<string, string> },
  ) {
    super(message)
    this.name = 'OjaApiError'
    this.status = status
    this.code = options?.code
    this.fields = options?.fields
  }
}

function parseErrorBody(text: string): {
  message: string
  code?: string
  fields?: Record<string, string>
} {
  const trimmed = text.trim()
  if (!trimmed) return { message: DEFAULT_MESSAGE }

  try {
    const body = JSON.parse(trimmed) as Record<string, unknown>
    const details = body.details && typeof body.details === 'object'
      ? (body.details as { fields?: Record<string, string> })
      : undefined
    const fields = details?.fields && typeof details.fields === 'object'
      ? details.fields
      : undefined

    if (typeof body.message === 'string' && body.message.length > 0) {
      return {
        message: body.message,
        code: typeof body.code === 'string' ? body.code : undefined,
        fields,
      }
    }
  } catch {
    // plain text
  }

  return { message: trimmed }
}

function friendlyCopy(message: string) {
  return MESSAGE_ALIASES[message] ?? message
}

function rawErrorMessage(error: unknown, fallback: string) {
  if (error instanceof OjaApiError && error.message) return error.message
  if (error instanceof Error && error.message) return error.message
  if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string' && error.message) {
    return error.message
  }
  return fallback
}

export function throwOjaApiError(status: number, bodyText: string): never {
  const parsed = parseErrorBody(bodyText)
  throw new OjaApiError(status, parsed.message, {
    code: parsed.code,
    fields: parsed.fields,
  })
}

export function getOjaErrorFields(error: unknown): Record<string, string> | undefined {
  if (error instanceof OjaApiError) return error.fields
  if (error && typeof error === 'object' && 'fields' in error && error.fields && typeof error.fields === 'object') {
    return error.fields as Record<string, string>
  }
  return undefined
}

export function applyApiFormError(error: unknown, fallback = DEFAULT_MESSAGE): {
  message: string
  fields: Record<string, string>
} {
  const rawFields = getOjaErrorFields(error) ?? {}
  const fields: Record<string, string> = {}
  for (const [key, value] of Object.entries(rawFields)) {
    if (value) fields[key] = friendlyCopy(value)
  }
  const fieldMessages = [...new Set(Object.values(fields))]
  if (fieldMessages.length) {
    return { message: fieldMessages.join(' '), fields }
  }

  const raw = friendlyCopy(rawErrorMessage(error, fallback))
  if (GENERIC_MESSAGES.has(raw)) {
    return { message: fallback, fields }
  }
  return { message: raw, fields }
}

export function getOjaErrorMessage(error: unknown, fallback = DEFAULT_MESSAGE): string {
  return applyApiFormError(error, fallback).message
}
