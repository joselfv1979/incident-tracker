import { afterEach, describe, expect, it } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent } from 'vue'
import { RouterView, createMemoryHistory, createRouter } from 'vue-router'
import { useRouteFocus } from '@/composables/useRouteFocus'

const PageA = { template: '<div><h1>Page A</h1><input id="field" /></div>' }
const PageB = { template: '<div><h1>Page B</h1></div>' }
const NoHeading = { template: '<div><p>Nothing to see</p></div>' }

const Host = defineComponent({
  components: { RouterView },
  setup() {
    useRouteFocus()
  },
  template: '<main id="main"><RouterView /></main>',
})

let wrapper: VueWrapper | undefined

async function setup(initial = '/a') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/a', component: PageA },
      { path: '/b', component: PageB },
      { path: '/plain', component: NoHeading },
    ],
  })
  await router.push(initial)
  await router.isReady()
  wrapper = mount(Host, { global: { plugins: [router] }, attachTo: document.body })
  await flushPromises()
  return router
}

describe('useRouteFocus', () => {
  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
  })

  it('moves the focus to the heading of the new page', async () => {
    const router = await setup()

    await router.push('/b')
    await flushPromises()

    expect(document.activeElement?.textContent).toBe('Page B')
  })

  it('falls back to the main container when the page has no heading', async () => {
    const router = await setup()

    await router.push('/plain')
    await flushPromises()

    expect(document.activeElement?.id).toBe('main')
  })

  it('does not take the focus when only the query changes', async () => {
    const router = await setup()
    ;(document.getElementById('field') as HTMLInputElement).focus()

    await router.push('/a?status=OPEN')
    await flushPromises()

    expect(document.activeElement?.id).toBe('field')
  })

  it('does not take the focus on the first load', async () => {
    await setup()

    expect(document.activeElement).toBe(document.body)
  })
})
