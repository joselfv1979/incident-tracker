import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { getDemoStatus, type DemoStatus } from '@/api/demo'

export const useDemoStore = defineStore('demo', () => {
  const status = ref<DemoStatus | null>(null)
  const loaded = ref(false)
  let pending: Promise<void> | null = null

  const isDemo = computed(() => status.value?.enabled === true)
  const accounts = computed(() => status.value?.accounts ?? [])

  /** Asks the server once whether this is the demo. A failure counts as "not a demo". */
  function load(): Promise<void> {
    if (loaded.value) return Promise.resolve()
    pending ??= (async () => {
      try {
        status.value = await getDemoStatus()
      } catch {
        status.value = null
      } finally {
        loaded.value = true
      }
    })()
    return pending
  }

  return { status, loaded, isDemo, accounts, load }
})
