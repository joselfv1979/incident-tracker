<script setup lang="ts">
import { RouterLink, type RouteLocationRaw } from 'vue-router'

withDefaults(defineProps<{ to: RouteLocationRaw; variant?: 'primary' | 'secondary' }>(), {
  variant: 'primary',
})

const variants = {
  primary: 'border-transparent bg-primary text-on-primary hover:bg-primary-hover',
  secondary: 'border-line bg-surface text-fg hover:bg-subtle',
}
</script>

<template>
  <RouterLink
    :to="to"
    :class="[
      'inline-flex items-center justify-center rounded-md border px-3 py-1.5 text-sm font-medium no-underline shadow-sm transition-colors hover:no-underline',
      variants[variant],
    ]"
  >
    <slot />
  </RouterLink>
</template>
