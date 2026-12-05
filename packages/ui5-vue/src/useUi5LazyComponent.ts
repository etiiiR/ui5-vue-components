import type { Component, Ref, ShallowRef } from 'vue'
import { readonly, ref, shallowRef, watch } from 'vue'

/**
 * Where a lazily mounted component comes from: an import that downloads its chunk, or (unit tests, see
 * `test/support/ui5LazyComponents.ts`) the component itself, which is then mounted right away as a static import would be.
 */
export type Ui5ComponentSource<T extends Component = Component> = (() => Promise<{ default: T }>) | { eager: T }

export interface Ui5LazyComponent<T extends Component> {
  /** The component once loaded; render it with `<component :is>` only while this is set. */
  component: Readonly<ShallowRef<T | undefined>>
  /** True once the rendered component has mounted: pass `open` through only then (see `useUi5LazyComponent`). */
  ready: Readonly<Ref<boolean>>
  /** Bind to `@vue:mounted` of the rendered component. */
  mounted: () => void
  /** Loads and mounts the component (if not done yet) and resolves when it has mounted. */
  request: () => Promise<void>
}

/**
 * A popup (dialog, popover, settings) whose code is downloaded on first use instead of with the page.
 *
 * It loads when `needed()` first turns true or `request()` is called, and stays mounted afterwards, so its state survives
 * closing as before. It first mounts closed and `ready` turns true after mounting: a parent passes `ready && open` as the
 * popup's `open`, so the popup sees the same closed → open change as when it was always mounted (popups prepare their
 * content in a watcher on `open`).
 */
export function useUi5LazyComponent<T extends Component>(source: Ui5ComponentSource<T>, needed?: () => boolean): Ui5LazyComponent<T> {
  const eager = typeof source === 'function' ? undefined : source.eager
  const component = shallowRef<T | undefined>(eager)
  const ready = ref(eager !== undefined)
  const waiting: Array<() => void> = []
  let loading: Promise<void> | undefined

  const load = () => {
    if (component.value || typeof source !== 'function')
      return Promise.resolve()
    loading ??= source().then((module) => {
      component.value = module.default
    }, (error: unknown) => {
      // Offline or a stale deployment: a later request tries again.
      loading = undefined
      throw error
    })
    return loading
  }

  const mounted = () => {
    ready.value = true
    waiting.splice(0).forEach(resolve => resolve())
  }

  const request = async () => {
    if (ready.value)
      return
    await load()
    if (!ready.value)
      await new Promise<void>(resolve => waiting.push(resolve))
  }

  if (needed && !eager) {
    watch(needed, (value) => {
      if (value && !ready.value)
        request().catch((error: unknown) => console.error(error))
    }, { immediate: true })
  }

  return { component: component as Readonly<ShallowRef<T | undefined>>, ready: readonly(ready), mounted, request }
}
