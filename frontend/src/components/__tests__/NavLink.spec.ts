import { describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import ButtonLink from '@/components/ui/ButtonLink.vue'
import NavLink from '@/components/ui/NavLink.vue'

async function routerAt(path: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/incidents', component: { template: '<div />' } },
      { path: '/incidents/:id', component: { template: '<div />' } },
      { path: '/stats', component: { template: '<div />' } },
    ],
  })
  await router.push(path)
  await router.isReady()
  return router
}

describe('NavLink', () => {
  async function mountNavLink(path: string) {
    const router = await routerAt(path)
    const wrapper = mount(NavLink, {
      props: { to: '/incidents' },
      slots: { default: 'Incidents' },
      global: { plugins: [router] },
    })
    await flushPromises()
    return wrapper
  }

  it('is marked as the current page on its own page', async () => {
    const wrapper = await mountNavLink('/incidents')

    expect(wrapper.attributes('aria-current')).toBe('page')
    expect(wrapper.classes()).toContain('bg-subtle')
    expect(wrapper.text()).toBe('Incidents')
  })

  it('stays highlighted in the pages inside its section', async () => {
    const wrapper = await mountNavLink('/incidents/5')

    expect(wrapper.attributes('aria-current')).toBe('true')
    expect(wrapper.classes()).toContain('bg-subtle')
  })

  it('is not highlighted in another section', async () => {
    const wrapper = await mountNavLink('/stats')

    expect(wrapper.attributes('aria-current')).toBeUndefined()
    expect(wrapper.classes()).not.toContain('bg-subtle')
  })

  it('does not confuse sections that share the start of their name', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/incidents', component: { template: '<div />' } },
        { path: '/incidents-archive', component: { template: '<div />' } },
      ],
    })
    await router.push('/incidents-archive')
    await router.isReady()
    const wrapper = mount(NavLink, {
      props: { to: '/incidents' },
      slots: { default: 'Incidents' },
      global: { plugins: [router] },
    })
    await flushPromises()

    expect(wrapper.attributes('aria-current')).toBeUndefined()
  })

  it('renders a real link', async () => {
    const wrapper = await mountNavLink('/stats')

    expect(wrapper.element.tagName).toBe('A')
    expect(wrapper.attributes('href')).toBe('/incidents')
  })
})

describe('ButtonLink', () => {
  it('is a link that looks like a button, in two variants', async () => {
    const router = await routerAt('/stats')
    const primary = mount(ButtonLink, {
      props: { to: '/incidents' },
      slots: { default: 'Go' },
      global: { plugins: [router] },
    })
    const secondary = mount(ButtonLink, {
      props: { to: '/incidents', variant: 'secondary' },
      slots: { default: 'Go' },
      global: { plugins: [router] },
    })

    expect(primary.element.tagName).toBe('A')
    expect(primary.attributes('href')).toBe('/incidents')
    expect(primary.classes()).toContain('bg-primary')
    expect(secondary.classes()).toContain('bg-surface')
  })
})
