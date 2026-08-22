export type UserRole = 'user' | 'admin'

export type ApiSuccess<T> = {
  success: true
  data: T
}

export type ApiFailure = {
  success: false
  code?: string
  message: string
}

export type UserGender = 'female' | 'male' | 'other'

export type AppUser = {
  id: string
  privyUserId: string
  email: string | null
  walletAddress: string | null
  firstName: string | null
  lastName: string | null
  gender: UserGender | null
  role: UserRole
  setupComplete: boolean
}

export type SetupProfile = {
  firstName: string
  lastName: string
  gender: UserGender
}
