import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import DemoBanner from '@/components/DemoBanner.vue'
import { useDemoStore } from '@/stores/demo'

function mountBanner(enabled: boolean) {
  const pinia = createPinia()
  setActivePinia(pinia)
  useDemoStore().status = {
    enabled,
    resetTime: enabled ? '04:00' : null,
    timeZone: enabled ? 'Europe/Madrid' : null,
    accounts: [],
  }
  return mount(DemoBanner, { global: { plugins: [pinia] } })
}

describe('DemoBanner', () => {
  it('says that it is a demo and when it resets', () => {
    const wrapper = mountBanner(true)

    expect(wrapper.attributes('role')).toBe('status')
    expect(wrapper.text()).toContain('Demo with sample data')
    expect(wrapper.text()).toContain('resets every day at 04:00 (Europe/Madrid)')
  })

  it('is not shown outside the demo', () => {
    const wrapper = mountBanner(false)

    expect(wrapper.find('[role="status"]').exists()).toBe(false)
  })
})
