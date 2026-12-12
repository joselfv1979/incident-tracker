<script setup lang="ts">
import ButtonLink from '@/components/ui/ButtonLink.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
</script>

<template>
  <div class="mx-auto my-12 w-full max-w-md px-4">
    <h1 class="sr-only">Page not found</h1>
    <EmptyState
      title="Page not found"
      description="The page you are looking for does not exist or has been moved."
    >
      <ButtonLink :to="{ name: 'home' }">Go back home</ButtonLink>
    </EmptyState>
  </div>
</template>
