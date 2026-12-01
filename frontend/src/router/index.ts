import { createRouter, createWebHistory } from 'vue-router'
import type { Role } from '@/api/auth'
import { useAuthStore } from '@/stores/auth'
import { buildTitle } from '@/utils/pageTitle'
import NotFoundView from '@/views/NotFoundView.vue'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    requiresAuth?: boolean
    guestOnly?: boolean
    roles?: Role[]
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', redirect: { name: 'incidents' } },
    {
      path: '/incidents',
      name: 'incidents',
      component: () => import('@/views/IncidentListView.vue'),
      meta: { requiresAuth: true, title: 'Incidents' },
    },
    {
      path: '/incidents/new',
      name: 'incident-new',
      component: () => import('@/views/IncidentFormView.vue'),
      meta: { requiresAuth: true, title: 'New incident' },
    },
    {
      path: '/incidents/:id(\\d+)',
      name: 'incident-detail',
      component: () => import('@/views/IncidentDetailView.vue'),
      meta: { requiresAuth: true, title: 'Incident' },
    },
    {
      path: '/incidents/:id(\\d+)/edit',
      name: 'incident-edit',
      component: () => import('@/views/IncidentFormView.vue'),
      meta: { requiresAuth: true, title: 'Edit incident' },
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
      meta: { guestOnly: true, title: 'Log in' },
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('@/views/RegisterView.vue'),
      meta: { guestOnly: true, title: 'Create account' },
    },
    {
      path: '/verify-email',
      name: 'verify-email',
      component: () => import('@/views/VerifyEmailView.vue'),
      meta: { title: 'Verify your email' },
    },
    {
      path: '/stats',
      name: 'stats',
      component: () => import('@/views/StatsView.vue'),
      meta: { requiresAuth: true, roles: ['AGENT', 'ADMIN'], title: 'Statistics' },
    },
    {
      path: '/admin/users',
      name: 'admin-users',
      component: () => import('@/views/UserAdminView.vue'),
      meta: { requiresAuth: true, roles: ['ADMIN'], title: 'Users' },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: NotFoundView,
      meta: { title: 'Page not found' },
    },
  ],
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  if (to.meta.guestOnly && auth.isAuthenticated) {
    return { name: 'home' }
  }

  if (auth.isAuthenticated) {
    await auth.loadUser()
    if (!auth.isAuthenticated) return { name: 'login', query: { redirect: to.fullPath } }
  }

  if (to.meta.roles && (!auth.role || !to.meta.roles.includes(auth.role))) {
    return { name: 'home' }
  }
})

router.afterEach((to) => {
  document.title = buildTitle(to.meta.title)
})

export default router
