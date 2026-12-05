<script lang="ts">
// Type-only: makes the augmented module part of the program (no runtime import; RouterView comes from the app's router).
import type {} from 'vue-router'

declare module 'vue-router' {
  interface RouteMeta {
    /** Keep the route's view alive while other routes are shown (see `Ui5KeepAliveRouterView`). */
    keepAlive?: boolean
  }
}
</script>

<script setup lang="ts">
/**
 * A RouterView that keeps the views of routes with `meta.keepAlive` alive, like the SAPUI5 router keeps view instances:
 * going back shows the view at once, with its scroll position, input and loaded data, instead of building it again.
 * Other routes render as usual. The cache holds the `max` most recently used views.
 *
 * Opt in per route (`definePage({ meta: { keepAlive: true } })` or a `<route>` block): a cached view stays mounted while
 * hidden, so its components should not depend on window events while inactive. React to coming back with
 * `useUi5ViewActivation`.
 */
withDefaults(defineProps<{
  /** The number of views kept alive. */
  max?: number
}>(), { max: 8 })
</script>

<template>
  <!-- Without an installed router RouterView passes no slot props: render nothing then. -->
  <RouterView v-slot="view">
    <template v-if="view">
      <!-- Keyed by route: the v-if branch would otherwise give every cached view the same key. -->
      <KeepAlive :max="max">
        <component :is="view.Component" v-if="view.route.meta.keepAlive" :key="view.route.name ?? view.route.matched.at(-1)?.path ?? view.route.path" />
      </KeepAlive>
      <component :is="view.Component" v-if="!view.route.meta.keepAlive" />
    </template>
  </RouterView>
</template>
