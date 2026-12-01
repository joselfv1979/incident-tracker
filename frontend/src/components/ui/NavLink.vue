<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute, useRouter, type RouteLocationRaw } from 'vue-router'

const props = defineProps<{ to: RouteLocationRaw }>()

const route = useRoute()
const router = useRouter()

// A section is active in its own page and in the pages inside it:
// /incidents/5 and /incidents/new are inside /incidents
const inSection = computed(() => {
  const base = router.resolve(props.to).path
  return route.path === base || route.path.startsWith(`${base}/`)
})
</script>

<template>
  <RouterLink v-slot="{ href, navigate, isExactActive }" :to="to" custom>
    <a
      :href="href"
      :aria-current="isExactActive ? 'page' : inSection ? 'true' : undefined"
      :class="[
        'rounded-md px-3 py-1.5 text-sm font-medium no-underline hover:bg-subtle hover:text-fg hover:no-underline',
        inSection ? 'bg-subtle text-fg' : 'text-muted',
      ]"
      @click="navigate"
    >
      <slot />
    </a>
  </RouterLink>
</template>
