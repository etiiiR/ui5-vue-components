import type { ComponentInternalInstance } from 'vue'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import { getUi5SingularName } from './ui5InputBaseMetadata'

/**
 * Generic sap.ui.base.ManagedObject / sap.ui.core.Element methods derived from the
 * control's own metadata and generated named accessors, mirroring how UI5 maps the
 * generic API (`setAggregation('items', …)`) onto the named one (`setItems(…)`).
 *
 * `withUi5ManagedObjectFallbacks` only fills methods a control does not implement
 * itself, so control-specific behavior always wins.
 */

type AnyFunction = (...args: never[]) => unknown
type ApiRecord = Record<string, unknown>

export interface Ui5ManagedObjectFallbackOptions {
  /** Used by `rerender` to force a synchronous Vue re-render (UI5 Element#rerender). */
  instance?: ComponentInternalInstance | null
}

const capitalize = (name: string) => name[0]!.toUpperCase() + name.slice(1)

function call(api: ApiRecord, methodName: string, ...args: unknown[]) {
  const method = api[methodName]
  if (typeof method !== 'function')
    throw new TypeError(`Method "${methodName}" is not supported by this control.`)
  return (method as (...methodArgs: unknown[]) => unknown).apply(api, args)
}

export function createUi5ManagedObjectFallbacks(
  api: ApiRecord,
  metadata: Ui5ManagedObjectMetadata,
  options: Ui5ManagedObjectFallbackOptions = {},
): ApiRecord {
  const aggregation = (name: string) => {
    const entry = metadata.getAllAggregations()[name] ?? metadata.getAllPrivateAggregations?.()[name]
    if (!entry)
      throw new Error(`Aggregation "${name}" does not exist in ${metadata.getName()}`)
    return { multiple: Boolean(entry.multiple), name: capitalize(name), singular: capitalize(getUi5SingularName({ ...entry, name })) }
  }
  const association = (name: string) => {
    const entry = metadata.getAllAssociations()[name] ?? metadata.getAllPrivateAssociations?.()[name]
    if (!entry)
      throw new Error(`Association "${name}" does not exist in ${metadata.getName()}`)
    return { multiple: Boolean(entry.multiple), name: capitalize(name), singular: capitalize(getUi5SingularName({ ...entry, name })) }
  }
  const propertyDefault = (name: string) => {
    const defaults = metadata.getPropertyDefaults() as Record<string, unknown>
    if (!Object.hasOwn(defaults, name))
      throw new Error(`Property "${name}" does not exist in ${metadata.getName()}`)
    return defaults[name]
  }
  const readProperty = (name: string) => typeof api.getProperty === 'function'
    ? call(api, 'getProperty', name)
    : call(api, `get${capitalize(name)}`)
  const writeProperty = (name: string, value: unknown) => typeof api.setProperty === 'function'
    ? call(api, 'setProperty', name, value)
    : call(api, `set${capitalize(name)}`, value)

  let explicitParent: { parent: unknown, aggregationName?: string } | undefined
  const originalGetParent = typeof api.getParent === 'function' ? api.getParent as () => unknown : undefined
  const listenerCounts = new Map<string, number>()

  return {
    // ManagedObject#refreshDataState is an empty hook in UI5 that controls may override.
    refreshDataState: () => {},
    updateBindings: (_updateAll?: boolean, modelName?: string) => {
      for (const name of Object.keys(metadata.getAllProperties())) {
        if (typeof api.isBound === 'function' && !call(api, 'isBound', name))
          continue
        const binding = typeof api.getBinding === 'function' ? call(api, 'getBinding', name) as { checkUpdate?: (force?: boolean) => unknown, refresh?: (force?: boolean) => unknown, getModel?: () => unknown } | undefined : undefined
        if (!binding || (modelName !== undefined && typeof api.getModel === 'function' && binding.getModel?.() !== call(api, 'getModel', modelName)))
          continue
        if (binding.checkUpdate)
          binding.checkUpdate(true)
        else
          binding.refresh?.(true)
      }
    },
    isPropertyInitial: (name: string) => Object.is(readProperty(name), propertyDefault(name)),
    resetProperty: (name: string) => {
      writeProperty(name, propertyDefault(name))
      return api
    },
    getBindingInfo: (name: string) => (typeof api.getBinding === 'function' ? (call(api, 'getBinding', name) as { getBindingInfo?: () => unknown } | undefined)?.getBindingInfo?.() : undefined),
    getBindingPath: (name: string) => {
      const info = typeof api.getBindingInfo === 'function' ? call(api, 'getBindingInfo', name) as { path?: string, parts?: Array<{ path?: string }> } | undefined : undefined
      return info?.path ?? info?.parts?.[0]?.path
        ?? (typeof api.getBinding === 'function' ? (call(api, 'getBinding', name) as { getPath?: () => string } | undefined)?.getPath?.() : undefined)
    },
    getParent: () => explicitParent ? explicitParent.parent : originalGetParent?.call(api) ?? null,
    setParent: (parent: unknown, aggregationName?: string) => {
      explicitParent = parent == null ? undefined : { parent, aggregationName }
      return api
    },
    // ManagedObject#getEventingParent returns the parent unless a control overrides it.
    getEventingParent: () => (typeof api.getParent === 'function' ? call(api, 'getParent') : null) ?? null,
    hasListeners: (eventId: string) => (listenerCounts.get(eventId) ?? 0) > 0,
    // Element#getFocusDomRef defaults to the control root.
    getFocusDomRef: () => (typeof api.getDomRef === 'function' ? call(api, 'getDomRef') : null) ?? null,
    // ElementBase#getAccessibilityInfo returns null unless a control provides information.
    getAccessibilityInfo: () => null,
    // Vue renders into the host DOM; there is no sap.ui.core.UIArea.
    getUIArea: () => null,
    rerender: () => {
      options.instance?.proxy?.$forceUpdate()
    },
    getAggregation: (name: string, defaultForCreation?: unknown) => {
      const value = call(api, `get${aggregation(name).name}`)
      return value ?? defaultForCreation ?? null
    },
    setAggregation: (name: string, value: unknown) => call(api, `set${aggregation(name).name}`, value),
    addAggregation: (name: string, value: unknown) => call(api, `add${aggregation(name).singular}`, value),
    insertAggregation: (name: string, value: unknown, index: number) => call(api, `insert${aggregation(name).singular}`, value, index),
    removeAggregation: (name: string, value: unknown) => call(api, `remove${aggregation(name).singular}`, value),
    removeAllAggregation: (name: string) => call(api, `removeAll${aggregation(name).name}`),
    indexOfAggregation: (name: string, value: unknown) => call(api, `indexOf${aggregation(name).singular}`, value),
    destroyAggregation: (name: string) => call(api, `destroy${aggregation(name).name}`),
    getAssociation: (name: string, defaultForCreation?: unknown) => call(api, `get${association(name).name}`) ?? defaultForCreation ?? null,
    setAssociation: (name: string, value: unknown) => call(api, `set${association(name).name}`, value),
    addAssociation: (name: string, value: unknown) => call(api, `add${association(name).singular}`, value),
    removeAssociation: (name: string, value: unknown) => call(api, `remove${association(name).singular}`, value),
    removeAllAssociation: (name: string) => call(api, `removeAll${association(name).name}`),
    __trackListener: (eventId: string, delta: number) => listenerCounts.set(eventId, Math.max(0, (listenerCounts.get(eventId) ?? 0) + delta)),
  }
}

/** Adds the generic ManagedObject/Element methods a control's public API does not define itself. */
export function withUi5ManagedObjectFallbacks<T extends object>(
  api: T,
  metadata: Ui5ManagedObjectMetadata,
  options?: Ui5ManagedObjectFallbackOptions,
): T {
  const record = api as unknown as ApiRecord
  const fallbacks = createUi5ManagedObjectFallbacks(record, metadata, options)
  const track = fallbacks.__trackListener as (eventId: string, delta: number) => void
  delete fallbacks.__trackListener
  const declared = new Set(metadata.getAllPublicMethods())
  const filled = new Set<string>()
  for (const [name, implementation] of Object.entries(fallbacks)) {
    if (declared.has(name) && typeof record[name] !== 'function') {
      record[name] = implementation
      filled.add(name)
    }
  }
  // A fallback setParent must be visible through the control's own getParent.
  if (filled.has('setParent') && !filled.has('getParent'))
    record.getParent = fallbacks.getParent
  // Keep the hasListeners fallback accurate by observing the control's own attach/detach.
  if (record.hasListeners === fallbacks.hasListeners) {
    for (const [method, delta] of [['attachEvent', 1], ['attachEventOnce', 1], ['detachEvent', -1]] as const) {
      const original = record[method]
      if (typeof original !== 'function')
        continue
      record[method] = function (this: unknown, eventId: string, ...args: unknown[]) {
        track(eventId, delta)
        return (original as AnyFunction as (...callArgs: unknown[]) => unknown).call(this ?? api, eventId, ...args)
      }
    }
  }
  return api
}
