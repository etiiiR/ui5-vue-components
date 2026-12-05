import type { ComputedRef, WritableComputedRef } from 'vue'
import type { SideLayoutOverlayTab } from './sideLayoutOverlay'
import { computed, inject } from 'vue'
import { routeLocationKey, routerKey } from 'vue-router'

/** Marks a child route whose component is rendered inside the overlay (`meta: { sideOverlay: true }`). */
export const SIDE_LAYOUT_OVERLAY_META = 'sideOverlay'
/** Label of an overlay route's tab (`meta: { sideOverlayLabel: 'People' }`); defaults to the route name. */
export const SIDE_LAYOUT_OVERLAY_LABEL_META = 'sideOverlayLabel'
/** Tab key of an overlay route (`meta: { sideOverlayTab: 'people' }`), for routes that are not parameterised by tab. */
export const SIDE_LAYOUT_OVERLAY_TAB_META = 'sideOverlayTab'

export interface SideLayoutOverlayRouterOptions {
  /** Name of the route param that holds the tab key (default `tab`). Without that param, `meta.sideOverlayTab` is used. */
  tabParam?: string
  /**
   * Where to go when the overlay closes. By default: the parent route of the overlay route,
   * found by name or, when it is unnamed, by its path pattern filled with the current params.
   */
  closeTo?: () => object | string
  /** Where to go when something asks to open the overlay while no overlay route is active (for example the edge handle). */
  openTo?: () => object | string | undefined
}

export interface SideLayoutOverlayRouter {
  /** True while an overlay route is active. Writing `false` closes the overlay; writing `true` follows `openTo`. */
  open: WritableComputedRef<boolean>
  /** Key of the tab of the active overlay route. */
  activeTab: Readonly<{ value: string | undefined }>
  /**
   * Tabs derived from the overlay routes (`meta.sideOverlayTab` and `meta.sideOverlayLabel`) that share the
   * parent of the active overlay route, in declaration order. Empty for routes that use a `:tab` param.
   */
  tabs: ComputedRef<SideLayoutOverlayTab[]>
  /** Navigates to the overlay route of another tab, keeping params, query and hash. */
  selectTab: (key: string | undefined) => Promise<unknown>
  close: () => Promise<unknown>
}

/** The app's typed file-based routes do not know the overlay routes, so params are read loosely. */
type RouteParams = Record<string, string | string[] | undefined>

interface LooseRoute {
  name?: string | symbol
  meta?: Record<string, unknown>
}

interface LooseRouter {
  push: (to: object | string) => Promise<unknown>
  back: () => void
  getRoutes: () => Array<{ name?: string | symbol, meta: Record<string, unknown> }>
}

/** Fills the `:param` segments of a route pattern (`/planning/:week(\d+)`) with the current params. */
export function fillRoutePattern(pattern: string, params: Record<string, string | string[] | undefined>) {
  return pattern.replace(/:(\w+)(?:\([^)]*\))?[?*+]?/g, (_match, name: string) => {
    const value = params[name]
    return value === undefined ? '' : encodeURIComponent(Array.isArray(value) ? value.join('/') : value)
  }).replace(/\/{2,}/g, '/').replace(/(.)\/$/, '$1')
}

/**
 * Drives a `SideLayoutOverlay` from the router, so the overlay is a nested route on top of the
 * running app instead of a page of its own:
 *
 * ```ts
 * // routes: the app page renders the calendar and the overlay; the overlay's content is a child route.
 * { path: '/planning', component: PlanningPage, children: [
 *   { path: ':id/:tab(action|people)', name: 'action', component: ActionPanel, meta: { sideOverlay: true } },
 * ] }
 * ```
 *
 * In `PlanningPage`: `const overlay = useSideLayoutOverlayRouter()` and
 * `<SideLayoutOverlay v-model:open="overlay.open.value" :active-tab="overlay.activeTab.value" @update:active-tab="overlay.selectTab"><RouterView /></SideLayoutOverlay>`.
 * Kept apart from the component so the component itself does not depend on `vue-router`.
 */
export function useSideLayoutOverlayRouter(options: SideLayoutOverlayRouterOptions = {}): SideLayoutOverlayRouter {
  const router = inject(routerKey, null) as unknown as LooseRouter | null
  const route = inject(routeLocationKey, null)
  const tabParamName = () => options.tabParam ?? 'tab'

  const overlayIndex = computed(() => route?.matched.findIndex(record => record.meta[SIDE_LAYOUT_OVERLAY_META] === true) ?? -1)

  const activeTab = computed(() => {
    if (!route || overlayIndex.value < 0)
      return undefined
    const param = (route.params as RouteParams)[tabParamName()]
    if (param !== undefined)
      return Array.isArray(param) ? param[0] : param
    const fromMeta = route.meta[SIDE_LAYOUT_OVERLAY_TAB_META]
    return typeof fromMeta === 'string' ? fromMeta : undefined
  })

  async function close() {
    if (!router || !route)
      return
    if (options.closeTo)
      return router.push(options.closeTo())
    const parent = route.matched[overlayIndex.value - 1]
    if (parent?.name)
      return router.push({ name: parent.name, params: route.params, query: route.query, hash: route.hash })
    if (parent)
      return router.push({ path: fillRoutePattern(parent.path, route.params), query: route.query, hash: route.hash })
    router.back()
  }

  async function selectTab(key: string | undefined) {
    if (!router || !route || !key || key === activeTab.value)
      return
    const location = { params: route.params, query: route.query, hash: route.hash }
    if ((route.params as RouteParams)[tabParamName()] !== undefined)
      return router.push({ name: route.name, ...location, params: { ...route.params, [tabParamName()]: key } })
    const target = router.getRoutes().find(record => record.name && record.meta[SIDE_LAYOUT_OVERLAY_META] === true && record.meta[SIDE_LAYOUT_OVERLAY_TAB_META] === key)
    if (target)
      return router.push({ name: target.name, ...location })
  }

  const tabs = computed<SideLayoutOverlayTab[]>(() => {
    const parent = route && overlayIndex.value > 0 ? route.matched[overlayIndex.value - 1] : undefined
    // Declaration order comes from the parent's children; without an active overlay route, fall back to all overlay routes.
    const records: LooseRoute[] = parent
      ? (parent.children as unknown as LooseRoute[])
      : (router?.getRoutes() ?? [])
    const seen = new Set<string>()
    const result: SideLayoutOverlayTab[] = []
    for (const record of records) {
      const meta = record.meta
      const key = meta?.[SIDE_LAYOUT_OVERLAY_TAB_META]
      if (meta?.[SIDE_LAYOUT_OVERLAY_META] !== true || typeof key !== 'string' || seen.has(key))
        continue
      seen.add(key)
      const label = meta[SIDE_LAYOUT_OVERLAY_LABEL_META]
      result.push({ key, text: typeof label === 'string' ? label : typeof record.name === 'string' ? record.name : key })
    }
    return result
  })

  const open = computed({
    get: () => overlayIndex.value >= 0,
    set: (value: boolean) => {
      if (!value && overlayIndex.value >= 0) {
        void close()
        return
      }
      const target = value && overlayIndex.value < 0 ? options.openTo?.() : undefined
      if (target && router)
        void router.push(target)
    },
  })

  return { open, activeTab, tabs, selectTab, close }
}
