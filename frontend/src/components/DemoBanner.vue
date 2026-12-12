<script setup lang="ts">
import { useDemoStore } from '@/stores/demo'

const demo = useDemoStore()
</script>

<template>
  <div
    v-if="demo.isDemo && demo.status"
    role="status"
    class="border-b border-primary/30 bg-primary/10 px-4 py-2 text-center text-sm sm:px-6"
  >
    <strong>Demo</strong> with sample data. It resets every day at {{ demo.status.resetTime }} ({{
      demo.status.timeZone
    }}).
  </div>
</template>
