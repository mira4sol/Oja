import { applyApiFormError, getOjaErrorFields, OjaApiError } from '@/lib/http_requests'

export function FormAlert({
  children,
  id,
}: {
  children: string
  id?: string
}) {
  if (!children) return null
  return (
    <div className="form-alert" role="alert" id={id} data-testid="form-alert">
      {children}
    </div>
  )
}

export function formAlertFromUnknown(error: unknown, fallback?: string) {
  return applyApiFormError(error, fallback).message
}

export function ojaErrorCode(error: unknown): string | undefined {
  if (error instanceof OjaApiError) return error.code
  if (error && typeof error === 'object' && 'code' in error && typeof error.code === 'string') {
    return error.code
  }
  return undefined
}

export function ojaErrorFields(error: unknown): Record<string, string> | undefined {
  return getOjaErrorFields(error)
}
