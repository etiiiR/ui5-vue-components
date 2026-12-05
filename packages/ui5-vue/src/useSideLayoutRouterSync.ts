import type { Ref } from 'vue'
import { inject, watch } from 'vue'
import { routeLocationKey, routerKey } from 'vue-router'

export interface SideLayoutRouterSyncOptions {
  /**
   * Id of the section that is active when nothing was scrolled yet (usually the first one).
   * While it is active and the URL has no hash, the URL stays clean.
   */
  defaultSection?: () => string | undefined
}

function hashToSectionId(hash: string) {
  try {
    return decodeURIComponent(hash.replace(/^#/, ''))
  }
  catch {
    return hash.replace(/^#/, '')
  }
}

/**
 * Keeps the active section of a `SideLayoutScrolling` in sync with the route hash:
 * - opening `/page#section` scrolls to that section (also after the route's sections changed),
 * - scrolling or choosing a navigation entry replaces the hash (no history entry per section).
 *
 * Does nothing when no router is installed. Kept apart from the component so the layout itself
 * does not depend on `vue-router`.
 */
export function useSideLayoutRouterSync(activeSection: Ref<string | undefined>, options: SideLayoutRouterSyncOptions = {}) {
  const router = inject(routerKey, null)
  const route = inject(routeLocationKey, null)
  if (!router || !route)
    return

  watch(() => route.hash, (hash) => {
    const id = hashToSectionId(hash)
    if (id && id !== activeSection.value)
      activeSection.value = id
  }, { immediate: true })

  watch(activeSection, (id) => {
    if (!id || route.hash === `#${id}`)
      return
    if (!route.hash && id === options.defaultSection?.())
      return
    void router.replace({ path: route.path, query: route.query, hash: `#${id}` })
  })
}
