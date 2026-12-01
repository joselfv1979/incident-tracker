import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import NotFoundView from '@/views/NotFoundView.vue'

describe('NotFoundView', () => {
  it('says that the page does not exist and offers a way out', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/', name: 'home', component: { template: '<div />' } }],
    })
    await router.push('/')
    const wrapper = mount(NotFoundView, { global: { plugins: [router] } })

    expect(wrapper.find('h1').text()).toBe('Page not found')
    expect(wrapper.text()).toContain('does not exist')
    expect(wrapper.find('a').attributes('href')).toBe('/')
  })
})
