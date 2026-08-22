import { ENV } from '@/lib/constants'

export const OJA_SERVER_BASE_URL = ENV.API_URL.replace(/\/$/, '')

export const OJA_API_BASE_URL = OJA_SERVER_BASE_URL
  ? `${OJA_SERVER_BASE_URL}/api`
  : ''
