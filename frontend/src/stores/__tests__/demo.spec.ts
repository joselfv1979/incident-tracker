import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { getDemoStatus, type DemoStatus } from '@/api/demo'
import { useDemoStore } from '@/stores/demo'

vi.mock('@/api/demo')

const status: DemoStatus = {
  enabled: true,
  resetTime: '04:00',
  timeZone: 'Europe/Madrid',
  accounts: [{ role: 'ADMIN', name: 'Marta Ruiz' }],
}

describe('demo store', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    setActivePinia(createPinia())
  })

  it('is not a demo until the status is known', () => {
    const demo = useDemoStore()

    expect(demo.isDemo).toBe(false)
    expect(demo.loaded).toBe(false)
  })

  it('knows when the demo mode is on', async () => {
    vi.mocked(getDemoStatus).mockResolvedValue(status)
    const demo = useDemoStore()

    await demo.load()

    expect(demo.isDemo).toBe(true)
    expect(demo.accounts).toHaveLength(1)
  })

  it('treats a failure as not being a demo', async () => {
    vi.mocked(getDemoStatus).mockRejectedValue(new Error('boom'))
    const demo = useDemoStore()

    await demo.load()

    expect(demo.isDemo).toBe(false)
    expect(demo.loaded).toBe(true)
  })

  it('asks the server only once', async () => {
    vi.mocked(getDemoStatus).mockResolvedValue(status)
    const demo = useDemoStore()

    await Promise.all([demo.load(), demo.load()])
    await demo.load()

    expect(getDemoStatus).toHaveBeenCalledTimes(1)
  })
})
