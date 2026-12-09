import type { Role } from '@/api/auth'

export const DEMO_HINTS: Record<Role, string> = {
  ADMIN: 'Sees everything and manages users and roles.',
  AGENT: 'Works on every incident: assigns, changes the status, writes internal notes.',
  USER: 'Reports incidents and follows only their own.',
}
