<script setup lang="ts">
import type { SideLayoutOverlayRouterProps } from './sideLayoutOverlay'
import { computed } from 'vue'
import { RouterView } from 'vue-router'
import SideLayoutOverlay from './SideLayoutOverlay.vue'
import { useSideLayoutOverlayRouter } from './useSideLayoutOverlayRouter'

/**
 * `SideLayoutOverlay` with its own child router. Place it in the component of a route; the overlay's
 * content is whatever child route of that route is active:
 *
 * ```ts
 * { path: '/planning', component: PlanningPage, children: [
 *   { path: ':id/action', name: 'action', component: ActionPanel,
 *     meta: { sideOverlay: true, sideOverlayTab: 'action', sideOverlayLabel: 'Action' } },
 *   { path: ':id/people', name: 'people', component: PeoplePanel,
 *     meta: { sideOverlay: true, sideOverlayTab: 'people', sideOverlayLabel: 'Involved people' } },
 * ] }
 * ```
 *
 * The overlay is open while a child route is active (so deep links, reload and the back button work),
 * the tabs come from the routes, tab changes are navigations and closing navigates to the parent route.
 * The rest of the page keeps running underneath. All other props and slots are those of `SideLayoutOverlay`.
 */
defineOptions({ inheritAttrs: false })

const props = defineProps<SideLayoutOverlayRouterProps>()

defineSlots<{
  /** Content above the routed view. */
  before?: () => unknown
  /** Content below the routed view. */
  after?: () => unknown
  /** Replaces how the routed component is rendered (for example to add a transition). */
  view?: (props: { component: unknown, route: unknown }) => unknown
  /** Passed on to `SideLayoutOverlay`: replaces the tab row. */
  header?: () => unknown
  /** Passed on to `SideLayoutOverlay`: extra header actions. */
  actions?: () => unknown
  /** Passed on to `SideLayoutOverlay`: fixed area below the content. */
  footer?: () => unknown
  /** Passed on to `SideLayoutOverlay`: replaces the edge handle. */
  handle?: () => unknown
}>()

const router = useSideLayoutOverlayRouter({
  get tabParam() { return props.tabParam },
  get closeTo() { return props.closeTo },
  get openTo() { return props.openTo },
})

const tabs = computed(() => props.tabs ?? router.tabs.value)

defineExpose({
  /** The router state of the overlay (open, activeTab, tabs, selectTab, close). */
  router,
})
</script>

<template>
  <SideLayoutOverlay
    v-bind="$attrs"
    :open="router.open.value"
    :active-tab="router.activeTab.value"
    :tabs="tabs"
    @update:open="router.open.value = $event"
    @update:active-tab="router.selectTab($event)"
  >
    <template v-if="$slots.header" #header>
      <slot name="header" />
    </template>
    <template v-if="$slots.actions" #actions>
      <slot name="actions" />
    </template>
    <template v-if="$slots.footer" #footer>
      <slot name="footer" />
    </template>
    <template v-if="$slots.handle" #handle>
      <slot name="handle" />
    </template>
    <slot name="before" />
    <RouterView :name="viewName">
      <template #default="{ Component, route }">
        <slot name="view" :component="Component" :route="route">
          <component :is="Component" v-if="Component" />
        </slot>
      </template>
    </RouterView>
    <slot name="after" />
  </SideLayoutOverlay>
</template>
