import { describe, expect, it } from 'vitest'
import { buildTitle } from '@/utils/pageTitle'

describe('buildTitle', () => {
  it('puts the application name after the page', () => {
    expect(buildTitle('Incidents')).toBe('Incidents · Incident Tracker')
  })

  it('uses only the application name when there is no page title', () => {
    expect(buildTitle()).toBe('Incident Tracker')
    expect(buildTitle(null)).toBe('Incident Tracker')
    expect(buildTitle('')).toBe('Incident Tracker')
  })
})
