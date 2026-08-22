function canUseStorage(): boolean {
  return typeof window !== 'undefined'
}

export function readStorage(key: string): string | null {
  if (!canUseStorage()) return null
  try {
    const value = localStorage.getItem(key)
    return value && value.length > 0 ? value : null
  } catch {
    return null
  }
}

export function writeStorage(key: string, value: string): void {
  if (!canUseStorage()) return
  try {
    localStorage.setItem(key, value)
  } catch {
    // private mode / storage disabled
  }
}

export function removeStorage(key: string): void {
  if (!canUseStorage()) return
  try {
    localStorage.removeItem(key)
  } catch {
    // ignore
  }
}

export function readJsonStorage<T>(key: string): T | null {
  const raw = readStorage(key)
  if (!raw) return null
  try {
    return JSON.parse(raw) as T
  } catch {
    removeStorage(key)
    return null
  }
}

export function writeJsonStorage<T>(key: string, value: T): void {
  writeStorage(key, JSON.stringify(value))
}
