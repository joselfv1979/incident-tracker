import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import * as authApi from '@/api/auth'
import { demoLogin, getDemoStatus } from '@/api/demo'
import { ApiError } from '@/api/http'
import LoginView from '@/views/LoginView.vue'

vi.mock('@/api/auth')
vi.mock('@/api/demo')

function fakeJwt(): string {
  const encode = (value: object) => btoa(JSON.stringify(value)).replace(/=+$/, '')
  return `${encode({ alg: 'HS256' })}.${encode({ exp: Math.floor(Date.now() / 1000) + 3600 })}.sig`
}

async function mountLogin() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: { template: '<div />' } },
      { path: '/login', name: 'login', component: LoginView },
      { path: '/register', name: 'register', component: { template: '<div />' } },
    ],
  })
  await router.push('/login')
  await router.isReady()
  const wrapper = mount(LoginView, { global: { plugins: [pinia, router] } })
  await flushPromises()
  return { wrapper, router }
}

const demoButtons = (wrapper: Awaited<ReturnType<typeof mountLogin>>['wrapper']) =>
  wrapper.findAll('ul button')

describe('LoginView in the demo mode', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.resetAllMocks()
    vi.mocked(getDemoStatus).mockResolvedValue({
      enabled: true,
      resetTime: '04:00',
      timeZone: 'Europe/Madrid',
      accounts: [
        { role: 'ADMIN', name: 'Marta Ruiz' },
        { role: 'AGENT', name: 'Carlos Vega' },
        { role: 'USER', name: 'Lucía Gómez' },
      ],
    })
  })

  it('offers the three accounts instead of the form', async () => {
    const { wrapper } = await mountLogin()

    expect(wrapper.find('h1').text()).toBe('Try the demo')
    expect(wrapper.find('form').exists()).toBe(false)
    expect(demoButtons(wrapper).map((button) => button.text())).toEqual([
      expect.stringContaining('Administrator'),
      expect.stringContaining('Agent'),
      expect.stringContaining('User'),
    ])
    expect(wrapper.text()).not.toContain('Register')
  })

  it('logs in as the chosen role and goes to the start page', async () => {
    vi.mocked(demoLogin).mockResolvedValue({
      accessToken: fakeJwt(),
      tokenType: 'Bearer',
      expiresIn: 3600,
    })
    vi.mocked(authApi.getMe).mockResolvedValue({
      id: 2,
      name: 'Carlos Vega',
      email: 'carlos.vega@example.com',
      role: 'AGENT',
    })
    const { wrapper, router } = await mountLogin()

    await demoButtons(wrapper)[1]!.trigger('click')
    await flushPromises()

    expect(demoLogin).toHaveBeenCalledWith('AGENT')
    expect(router.currentRoute.value.fullPath).toBe('/')
  })

  it('asks the user to wait when there are too many attempts', async () => {
    vi.mocked(demoLogin).mockRejectedValue(new ApiError(429, 'Too many requests'))
    const { wrapper } = await mountLogin()

    await demoButtons(wrapper)[0]!.trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('Too many attempts')
  })

  it('says that the demo is not available when it fails', async () => {
    vi.mocked(demoLogin).mockRejectedValue(new ApiError(503, 'The demo is being reset'))
    const { wrapper } = await mountLogin()

    await demoButtons(wrapper)[0]!.trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('The demo is not available right now')
  })
})
