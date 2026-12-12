<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import HealthStatus from '@/components/HealthStatus.vue'
import ThemeToggle from '@/components/ThemeToggle.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import NavLink from '@/components/ui/NavLink.vue'
import DemoBanner from '@/components/DemoBanner.vue'
import { useRouteFocus } from '@/composables/useRouteFocus'
import { useAuthStore } from '@/stores/auth'
import { ROLE_LABELS, isAdmin, isStaff } from '@/utils/incidents'
import { useDemoStore } from './stores/demo'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const demo = useDemoStore()
const ready = ref(false)

onMounted(async () => {
  // The login page depends on knowing whether this is the demo: wait for it, but not for long
  await Promise.race([demo.load(), new Promise((resolve) => setTimeout(resolve, 3000))])
  ready.value = true
})

useRouteFocus()

// The session ended (logout, expired token or rejected by the API) on a protected page
watch(
  () => auth.isAuthenticated,
  (authenticated) => {
    if (!authenticated && route.meta.requiresAuth) {
      router.replace({
        name: 'login',
        query: route.fullPath === '/' ? undefined : { redirect: route.fullPath },
      })
    }
  },
)

// Changing the key of the router view mounts it again, so it loads its data again
const viewKey = ref(0)

async function retry() {
  await auth.loadUser()
  if (!auth.loadFailed) viewKey.value += 1
}

function skipToContent() {
  document.getElementById('main')?.focus()
}
</script>

<template>
  <a
    href="#main"
    class="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:shadow-lg focus:ring-2 focus:ring-primary"
    @click.prevent="skipToContent"
  >
    Skip to content
  </a>

  <DemoBanner />

  <header
    class="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-line bg-surface px-4 py-3 sm:px-6"
  >
    <RouterLink
      :to="{ name: 'home' }"
      class="flex items-center gap-2 text-base font-semibold text-fg no-underline hover:no-underline"
    >
      <span class="inline-block size-6 rounded-md bg-primary" aria-hidden="true" />
      Incident Tracker
    </RouterLink>

    <nav v-if="auth.isAuthenticated" class="flex items-center gap-1" aria-label="Main">
      <NavLink :to="{ name: 'incidents' }">Incidents</NavLink>
      <NavLink v-if="isStaff(auth.user)" :to="{ name: 'stats' }">Statistics</NavLink>
      <NavLink v-if="isAdmin(auth.user)" :to="{ name: 'admin-users' }">Users</NavLink>
    </nav>

    <div class="ml-auto flex items-center gap-2">
      <ThemeToggle />
      <template v-if="auth.isAuthenticated">
        <span v-if="auth.user" class="hidden items-center gap-2 text-sm sm:inline-flex">
          {{ auth.user.name }}
          <span class="rounded-full bg-subtle px-2 py-0.5 text-xs font-medium">
            {{ ROLE_LABELS[auth.user.role] }}
          </span>
        </span>
        <BaseButton @click="auth.logout()">Log out</BaseButton>
      </template>
    </div>
  </header>

  <div
    v-if="auth.isAuthenticated && auth.loadFailed"
    class="flex flex-wrap items-center gap-2 border-b border-warning-line bg-warning-bg px-4 py-3 text-sm sm:px-6"
    role="alert"
  >
    Cannot reach the server.
    <BaseButton size="sm" @click="retry">Retry</BaseButton>
  </div>

  <main id="main" tabindex="-1" class="min-h-[60vh] outline-none">
    <RouterView :key="viewKey" />
  </main>

  <footer class="px-4 py-4 text-sm text-muted sm:px-6">
    <HealthStatus />
  </footer>
</template>
