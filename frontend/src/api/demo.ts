import { http } from './http'
import type { LoginResponse, Role } from './auth'

export interface DemoAccount {
  role: Role
  name: string
}

export interface DemoStatus {
  enabled: boolean
  resetTime: string | null
  timeZone: string | null
  accounts: DemoAccount[]
}

export const getDemoStatus = () => http<DemoStatus>('/demo/status')

export const demoLogin = (role: Role) =>
  http<LoginResponse>('/demo/login', { method: 'POST', body: JSON.stringify({ role }) })
