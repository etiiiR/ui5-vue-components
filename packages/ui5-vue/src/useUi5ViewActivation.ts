import { getCurrentInstance, onActivated, onDeactivated, shallowRef } from 'vue'

export interface Ui5ViewActivationOptions {
  /** A cached view is shown again (not called for the first activation). Gets how long the view was hidden. */
  onReactivated?: (inactiveMs: number) => void
  /** The view was hidden and stays cached. */
  onDeactivated?: () => void
}

/**
 * Activation of a view that the router keeps alive (see `Ui5KeepAliveRouterView`), like the SAPUI5 router keeps view
 * instances: leaving the route deactivates the view instead of destroying it, and coming back shows it at once with its
 * state and data. Use `onReactivated` to refresh data in the background. Outside a kept-alive view `active` stays true.
 */
export function useUi5ViewActivation(options: Ui5ViewActivationOptions = {}) {
  const active = shallowRef(true)
  if (!getCurrentInstance())
    return { active }
  let activated = false
  let deactivatedAt = 0
  onActivated(() => {
    active.value = true
    if (activated)
      options.onReactivated?.(Date.now() - deactivatedAt)
    activated = true
  })
  onDeactivated(() => {
    active.value = false
    deactivatedAt = Date.now()
    options.onDeactivated?.()
  })
  return { active }
}
