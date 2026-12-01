import { nextTick, onScopeDispose } from 'vue'
import { START_LOCATION, useRouter } from 'vue-router'

/**
 * After a navigation to another page, moves the focus to its heading. A single-page
 * application does not reload, so without this a keyboard or screen reader user would
 * not notice that the page changed. Changes of the query (filters, pagination) or of
 * the first load keep the focus where it is.
 */
export function useRouteFocus() {
  const router = useRouter()

  const remove = router.afterEach(async (to, from) => {
    if (from === START_LOCATION || to.path === from.path) return
    await nextTick()

    const main = document.getElementById('main')
    if (!main) return
    // Some pages show their heading only after loading: the container is the fallback
    const target = main.querySelector<HTMLElement>('h1') ?? main
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1')
    target.focus({ preventScroll: true })
  })

  onScopeDispose(remove)
}
