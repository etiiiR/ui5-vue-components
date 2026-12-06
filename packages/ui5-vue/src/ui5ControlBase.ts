import type { Ui5ModelBindingContext, Ui5ModelContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { VNode, WatchStopHandle } from 'vue'
import type { Ui5ManagedObjectMetadata, Ui5MetadataEntry } from './ui5InputBaseMetadata'
import type { Ui5ManagedObjectFallbackOptions } from './ui5ManagedObjectFallbacks'
import { useUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import { getCurrentInstance, h, isVNode, nextTick, onBeforeUnmount, onBeforeUpdate, onMounted, onUpdated, shallowReactive, watch } from 'vue'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import { getUi5SingularName } from './ui5InputBaseMetadata'
import { withUi5ManagedObjectFallbacks } from './ui5ManagedObjectFallbacks'

/**
 * Shared sap.ui.base.ManagedObject / sap.ui.core.Element / sap.ui.core.Control API.
 *
 * Generates every method a control's pinned metadata declares but the control does
 * not implement itself: named property, aggregation, association and event accessors,
 * the generic event registry, custom data, event delegates, browser events, model
 * bindings, field groups, focus, placeAt, clone and destroy. Control-specific members
 * always win; only missing members are added.
 */

type ApiRecord = Record<string, unknown>
type Handler = (this: unknown, event: Ui5ControlEvent, data?: unknown) => unknown

export interface Ui5ControlEvent {
  readonly type: string
  getId: () => string
  getSource: () => unknown
  getParameter: (name: string) => unknown
  getParameters: () => Readonly<Record<string, unknown>>
  preventDefault: () => void
  isDefaultPrevented: () => boolean
  cancelBubble: () => void
  isBubblingCancelled: () => boolean
}

export interface Ui5ControlBindingInfo {
  path?: string
  model?: string
  value?: unknown
  mode?: 'OneWay' | 'TwoWay' | 'OneTime'
  formatter?: (this: unknown, ...values: unknown[]) => unknown
  parameters?: Record<string, unknown>
  template?: { clone?: (suffix?: string) => unknown }
  factory?: (id: string, context: Ui5ModelBindingContext) => unknown
  events?: Record<string, unknown>
  [key: string]: unknown
}

export interface Ui5ControlBaseOptions extends Ui5ManagedObjectFallbackOptions {
  /** Model provider of the control, used for bindings and applySettings models. */
  modelContext?: Ui5ModelContext
  /** Initial values of generated properties; falls back to attrs, then metadata defaults. */
  initialValues?: Record<string, unknown>
  /** Route declared events through Vue emits; return false to use listener fallthrough. */
  emitEvent?: (event: Ui5ControlEvent) => boolean
}

interface NativeBinding {
  attachChange?: (handler: () => void) => unknown
  detachChange?: (handler: () => void) => unknown
  getValue?: () => unknown
  getExternalValue?: () => unknown
  setValue?: (value: unknown) => unknown
  setExternalValue?: (value: unknown) => unknown
  destroy?: () => unknown
}

interface ActiveBinding {
  info: Ui5ControlBindingInfo
  handle: ApiRecord
  stop: () => void
}

const capitalize = (name: string) => name[0]!.toUpperCase() + name.slice(1)
const browserPseudoKeys: Readonly<Record<string, (event: KeyboardEvent) => boolean>> = {
  sapenter: event => event.key === 'Enter',
  sapspace: event => event.key === ' ',
  sapescape: event => event.key === 'Escape',
  sapup: event => event.key === 'ArrowUp',
  sapdown: event => event.key === 'ArrowDown',
  sapleft: event => event.key === 'ArrowLeft',
  sapright: event => event.key === 'ArrowRight',
  saphome: event => event.key === 'Home',
  sapend: event => event.key === 'End',
  sapdelete: event => event.key === 'Delete',
  sapbackspace: event => event.key === 'Backspace',
  saptabnext: event => event.key === 'Tab' && !event.shiftKey,
  saptabprevious: event => event.key === 'Tab' && event.shiftKey,
}
const renderingHooks = new Set(['onBeforeRendering', 'onAfterRendering', 'onThemeChanged'])

function invokeListeners(listener: unknown, ...args: unknown[]) {
  for (const handler of Array.isArray(listener) ? listener : [listener]) {
    if (typeof handler === 'function')
      (handler as (...values: unknown[]) => unknown)(...args)
  }
}

function readModelPath(model: Ui5ModelInstance | undefined, path: string, context?: Ui5ModelBindingContext | null) {
  if (!model)
    return undefined
  const dataModel = model as { getProperty?: (path: string, context?: unknown) => unknown, getObject?: (path?: string, context?: unknown) => unknown }
  if (typeof dataModel.getProperty === 'function')
    return dataModel.getProperty(path, context ?? undefined)
  if (typeof dataModel.getObject === 'function')
    return dataModel.getObject(path, context ?? undefined)
  return path.split('/').filter(Boolean).reduce<unknown>((value, key) => value && typeof value === 'object' ? (value as Record<string, unknown>)[key] : undefined, model)
}

function normalizeBindingInfo(input: string | Ui5ControlBindingInfo): Ui5ControlBindingInfo {
  const info: Ui5ControlBindingInfo = typeof input === 'string' ? { path: input } : { ...input }
  const separator = info.path?.indexOf('>') ?? -1
  if (info.path && separator >= 0) {
    info.model ??= info.path.slice(0, separator)
    info.path = info.path.slice(separator + 1)
  }
  return info
}

/** Resolve a child that may be a rendered component vnode to its exposed API. */
function resolveManagedChild(child: unknown): ApiRecord | null {
  if (isVNode(child)) {
    const component = (child as VNode).component
    return (component?.exposed ?? null) as ApiRecord | null
  }
  return child !== null && typeof child === 'object' ? child as ApiRecord : null
}

export function createUi5ControlBase(api: ApiRecord, metadata: Ui5ManagedObjectMetadata, options: Ui5ControlBaseOptions = {}): ApiRecord {
  const { instance } = options
  const generated: ApiRecord = {}
  // Snapshot of the control's own members: generated members must never delegate to themselves.
  const own: ApiRecord = { ...api }
  const modelMethods = ['getModel', 'setModel', 'hasModel', 'getOwnModels', 'getBindingContext', 'setBindingContext']
  // Controls without their own model provider get one, so bindings and models inherit like UI5.
  const modelContext = options.modelContext
    ?? (modelMethods.some(name => typeof api[name] !== 'function') && instance && getCurrentInstance() === instance ? useUi5ModelContext() : undefined)
  const has = (name: string) => typeof api[name] === 'function' || typeof generated[name] === 'function'
  const call = (name: string, ...args: unknown[]) => {
    const method = typeof api[name] === 'function' ? api[name] : generated[name]
    if (typeof method !== 'function')
      throw new TypeError(`Method "${name}" is not supported by ${metadata.getName()}.`)
    return (method as (...values: unknown[]) => unknown).apply(api, args)
  }
  const define = (name: string, implementation: (...args: never[]) => unknown) => {
    if (typeof api[name] !== 'function' && typeof generated[name] !== 'function')
      generated[name] = implementation
  }
  const controlId = () => (has('getId') ? String(call('getId')) : '')
  const domRef = () => (has('getDomRef') ? call('getDomRef') : null) as Element | null
  define('getId', () => String((instance?.props as Record<string, unknown> | undefined)?.id ?? instance?.attrs.id ?? `__control${instance?.uid ?? ''}`))
  define('getDomRef', () => {
    const element = instance?.proxy?.$el as unknown
    return element instanceof Element ? element : null
  })
  define('getMetadata', () => metadata)
  define('isA', (name: string | string[]) => metadata.isA(name))
  define('hasLabelableHTMLElement', () => true)

  // --- Models (sap.ui.base.ManagedObject model API) ------------------------------
  if (modelContext) {
    define('getModel', (modelName?: string) => modelContext.getModel(modelName))
    define('setModel', (model: Ui5ModelInstance | null | undefined, modelName?: string) => {
      modelContext.setModel(model, modelName)
      return api
    })
    define('hasModel', (modelName?: string) => modelContext.hasModel(modelName))
    define('getOwnModels', () => modelContext.getOwnModels())
    define('getBindingContext', (modelName?: string) => modelContext.getBindingContext(modelName))
    define('setBindingContext', (context: Ui5ModelBindingContext | null | undefined, modelName?: string) => {
      modelContext.setBindingContext(context, modelName)
      return api
    })
  }

  // --- Style classes (re-applied after every Vue render) --------------------------
  let styleClasses: string[] = []
  const styleClassApi = createUi5ControlStyleClassApi(() => styleClasses, value => styleClasses = value, domRef, () => api)
  for (const [name, implementation] of Object.entries(styleClassApi))
    define(name, implementation)
  const applyStyleClasses = () => {
    const element = domRef()
    if (element && typeof own.addStyleClass !== 'function' && styleClasses.length)
      element.classList.add(...styleClasses)
  }
  const vnodeProps = () => (instance?.vnode.props ?? {}) as Record<string, unknown>
  const emitDynamic = (event: string, ...args: unknown[]) => invokeListeners(vnodeProps()[`on${capitalize(event)}`], ...args)

  // --- Properties --------------------------------------------------------------
  const properties = metadata.getAllProperties()
  const defaults = metadata.getPropertyDefaults() as Record<string, unknown>
  const propertyStore = shallowReactive<Record<string, unknown>>({})
  let parentProps = instance?.vnode.props
  const readPropertyInput = (name: string, values: typeof parentProps) => {
    const kebab = name.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)
    return options.initialValues?.[name] ?? values?.[name] ?? values?.[kebab] ?? defaults[name] ?? null
  }
  function syncPropertyInputs() {
    const incoming = instance?.vnode.props
    if (incoming === parentProps)
      return
    for (const name of Object.keys(propertyStore)) {
      const next = readPropertyInput(name, incoming)
      if (!Object.is(next, readPropertyInput(name, parentProps)))
        propertyStore[name] = next
    }
    parentProps = incoming
  }
  for (const name of Object.keys(properties)) {
    const getter = `get${capitalize(name)}`
    const setter = `set${capitalize(name)}`
    if (typeof api[getter] === 'function')
      continue
    propertyStore[name] = readPropertyInput(name, parentProps)
    define(getter, () => propertyStore[name])
    define(setter, (value: unknown) => {
      const normalized = value ?? defaults[name] ?? null
      if (!Object.is(propertyStore[name], normalized)) {
        propertyStore[name] = normalized
        emitDynamic(`update:${name}`, normalized)
      }
      return api
    })
  }
  const assertProperty = (name: string) => {
    if (!Object.hasOwn(properties, name))
      throw new Error(`Property "${name}" does not exist in ${metadata.getName()}#${controlId()}`)
  }
  define('getProperty', (name: string) => {
    assertProperty(name)
    return call(`get${capitalize(name)}`)
  })
  define('setProperty', (name: string, value: unknown) => {
    assertProperty(name)
    return call(`set${capitalize(name)}`, value)
  })
  define('prop', (name: string, value?: unknown) => value === undefined ? call('getProperty', name) : call('setProperty', name, value))
  define('isBusy', () => Boolean(has('getBusy') && call('getBusy')))

  // --- Aggregations ------------------------------------------------------------
  const aggregationStore = shallowReactive<Record<string, unknown>>({})
  const adopt = (child: unknown, aggregationName: string) => {
    const managed = resolveManagedChild(child)
    if (managed && typeof managed.setParent === 'function' && managed !== api)
      (managed.setParent as (parent: unknown, name?: string) => unknown)(api, aggregationName)
  }
  const release = (child: unknown) => {
    const managed = resolveManagedChild(child)
    if (managed && typeof managed.setParent === 'function')
      (managed.setParent as (parent: unknown) => unknown)(null)
  }
  const destroyChild = (child: unknown) => {
    const managed = resolveManagedChild(child)
    if (managed && typeof managed.destroy === 'function' && managed !== api)
      (managed.destroy as () => unknown)()
  }
  for (const [name, entry] of Object.entries(metadata.getAllAggregations())) {
    const plural = capitalize(name)
    const singular = capitalize(getUi5SingularName({ ...entry, name }))
    const nativeGetter = typeof api[`get${plural}`] === 'function'
    if (entry.multiple) {
      if (!nativeGetter) {
        aggregationStore[name] = []
        const list = () => aggregationStore[name] as unknown[]
        const replace = (next: unknown[]) => aggregationStore[name] = next
        define(`get${plural}`, () => [...list()])
        define(`indexOf${singular}`, (child: unknown) => list().indexOf(child))
        define(`add${singular}`, (child: unknown) => {
          if (child != null) {
            replace([...list().filter(item => item !== child), child])
            adopt(child, name)
          }
          return api
        })
        define(`insert${singular}`, (child: unknown, index: number) => {
          if (child != null) {
            const next = list().filter(item => item !== child)
            const safeIndex = Number.isFinite(index) ? Math.max(0, Math.min(next.length, Math.trunc(index))) : next.length
            next.splice(safeIndex, 0, child)
            replace(next)
            adopt(child, name)
          }
          return api
        })
        define(`remove${singular}`, (child: unknown) => {
          const current = list()
          const index = typeof child === 'number' ? child : current.indexOf(child)
          if (!Number.isInteger(index) || index < 0 || index >= current.length)
            return null
          const removed = current[index]
          replace(current.filter((_item, position) => position !== index))
          release(removed)
          return removed ?? null
        })
        define(`removeAll${plural}`, () => {
          const removed = [...list()]
          replace([])
          removed.forEach(release)
          return removed
        })
        define(`destroy${plural}`, () => {
          const removed = [...list()]
          replace([])
          removed.forEach(destroyChild)
          return api
        })
      }
      else {
        define(`indexOf${singular}`, (child: unknown) => (call(`get${plural}`) as unknown[] | null ?? []).indexOf(child))
      }
      if (nativeGetter && typeof api[`removeAll${plural}`] === 'function') {
        define(`destroy${plural}`, () => {
          (call(`removeAll${plural}`) as unknown[] | undefined)?.forEach(destroyChild)
          return api
        })
      }
    }
    else if (!nativeGetter) {
      aggregationStore[name] = null
      define(`get${plural}`, () => aggregationStore[name] ?? null)
      define(`set${plural}`, (child: unknown) => {
        const previous = aggregationStore[name]
        if (previous !== child) {
          if (previous != null)
            release(previous)
          aggregationStore[name] = child ?? null
          if (child != null)
            adopt(child, name)
        }
        return api
      })
      define(`destroy${plural}`, () => {
        const previous = aggregationStore[name]
        aggregationStore[name] = null
        destroyChild(previous)
        return api
      })
    }
    else if (typeof api[`set${plural}`] === 'function') {
      define(`destroy${plural}`, () => {
        const previous = call(`get${plural}`)
        call(`set${plural}`, null)
        if (typeof previous === 'object')
          destroyChild(previous)
        return api
      })
    }
  }

  // --- Associations ------------------------------------------------------------
  const associationStore = shallowReactive<Record<string, unknown>>({})
  const toId = (value: unknown) => value !== null && typeof value === 'object' && typeof (value as ApiRecord).getId === 'function'
    ? String((value as { getId: () => unknown }).getId())
    : value == null ? null : String(value)
  for (const [name, entry] of Object.entries(metadata.getAllAssociations())) {
    const plural = capitalize(name)
    const singular = capitalize(getUi5SingularName({ ...entry, name }))
    if (typeof api[`get${plural}`] === 'function')
      continue
    if (entry.multiple) {
      associationStore[name] = []
      const ids = () => associationStore[name] as string[]
      define(`get${plural}`, () => [...ids()])
      define(`add${singular}`, (value: unknown) => {
        const id = toId(value)
        if (id && !ids().includes(id))
          associationStore[name] = [...ids(), id]
        return api
      })
      define(`remove${singular}`, (value: unknown) => {
        const current = ids()
        const index = typeof value === 'number' ? value : current.indexOf(toId(value) ?? '')
        if (index < 0 || index >= current.length)
          return null
        associationStore[name] = current.filter((_id, position) => position !== index)
        return current[index] ?? null
      })
      define(`removeAll${plural}`, () => {
        const removed = [...ids()]
        associationStore[name] = []
        return removed
      })
    }
    else {
      associationStore[name] = null
      define(`get${plural}`, () => associationStore[name] ?? null)
      define(`set${plural}`, (value: unknown) => {
        associationStore[name] = toId(value)
        return api
      })
    }
  }

  // --- Events ------------------------------------------------------------------
  interface Registration { handler: Handler, data?: unknown, listener?: unknown, once: boolean }
  const registry = new Map<string, Registration[]>()
  const delegatedCounts = new Map<string, number>()
  const nativeEventMethod = (prefix: 'attach' | 'detach' | 'fire', eventId: string) => {
    const name = `${prefix}${capitalize(eventId)}`
    return typeof own[name] === 'function' ? own[name] as (...args: unknown[]) => unknown : undefined
  }
  const parseAttach = (args: unknown[]) => typeof args[0] === 'function'
    ? { handler: args[0] as Handler, listener: args[1], data: undefined }
    : { handler: args[1] as Handler, listener: args[2], data: args[0] }
  const attach = (eventId: string, args: unknown[], once: boolean) => {
    const native = nativeEventMethod('attach', eventId)
    const { handler, listener, data } = parseAttach(args)
    if (typeof handler !== 'function')
      throw new TypeError(`attachEvent("${eventId}") requires a handler function.`)
    if (native && !once) {
      native.apply(api, args)
      delegatedCounts.set(eventId, (delegatedCounts.get(eventId) ?? 0) + 1)
      return api
    }
    const list = registry.get(eventId) ?? []
    list.push({ handler, listener, data, once })
    registry.set(eventId, list)
    return api
  }
  const detach = (eventId: string, handler: Handler, listener?: unknown) => {
    const native = nativeEventMethod('detach', eventId)
    const list = registry.get(eventId) ?? []
    const index = list.findIndex(entry => entry.handler === handler && entry.listener === listener)
    if (index >= 0) {
      list.splice(index, 1)
    }
    else if (native) {
      native.call(api, handler, listener)
      delegatedCounts.set(eventId, Math.max(0, (delegatedCounts.get(eventId) ?? 0) - 1))
    }
    return api
  }
  const createEvent = (eventId: string, parameters: Record<string, unknown> = {}, source: unknown = api): Ui5ControlEvent => {
    const frozen = Object.freeze({ ...parameters })
    let prevented = false
    let bubblingCancelled = false
    return {
      type: eventId,
      getId: () => eventId,
      getSource: () => source,
      getParameter: name => frozen[name],
      getParameters: () => frozen,
      preventDefault: () => { prevented = true },
      isDefaultPrevented: () => prevented,
      cancelBubble: () => { bubblingCancelled = true },
      isBubblingCancelled: () => bubblingCancelled,
    }
  }
  const dispatch = (event: Ui5ControlEvent) => {
    const list = registry.get(event.getId()) ?? []
    for (const registration of [...list]) {
      if (registration.once)
        list.splice(list.indexOf(registration), 1)
      registration.handler.call(registration.listener ?? api, event, registration.data)
    }
    if (!options.emitEvent?.(event))
      emitDynamic(event.getId(), event)
  }
  const fire = (eventId: string, parameters?: Record<string, unknown>, allowPreventDefault?: boolean, enableBubbling?: boolean) => {
    const native = nativeEventMethod('fire', eventId)
    if (native && !registry.get(eventId)?.length)
      return native.call(api, parameters ?? {})
    const event = createEvent(eventId, parameters)
    dispatch(event)
    let parent = enableBubbling && has('getEventingParent') ? call('getEventingParent') as ApiRecord | null : null
    while (parent && !event.isBubblingCancelled()) {
      const dispatchOnParent = parent.__ui5DispatchEvent
      if (typeof dispatchOnParent === 'function')
        (dispatchOnParent as (event: Ui5ControlEvent) => void)(event)
      parent = typeof parent.getEventingParent === 'function' ? (parent.getEventingParent as () => ApiRecord | null)() : null
    }
    return allowPreventDefault ? !event.isDefaultPrevented() : api
  }
  define('attachEvent', (eventId: string, ...args: unknown[]) => attach(eventId, args, false))
  define('attachEventOnce', (eventId: string, ...args: unknown[]) => attach(eventId, args, true))
  define('detachEvent', (eventId: string, handler: Handler, listener?: unknown) => detach(eventId, handler, listener))
  define('fireEvent', fire)
  define('hasListeners', (eventId?: string) => {
    if (!eventId)
      return [...registry.values()].some(list => list.length > 0) || [...delegatedCounts.values()].some(count => count > 0)
    return Boolean(registry.get(eventId)?.length) || (delegatedCounts.get(eventId) ?? 0) > 0 || vnodeProps()[`on${capitalize(eventId)}`] !== undefined
  })
  for (const [eventId, entry] of Object.entries(metadata.getAllEvents())) {
    const name = capitalize(eventId)
    define(`attach${name}`, (...args: unknown[]) => attach(eventId, args, false))
    define(`detach${name}`, (handler: Handler, listener?: unknown) => detach(eventId, handler, listener))
    define(`fire${name}`, (parameters?: Record<string, unknown>) => fire(eventId, parameters, Boolean((entry as Ui5MetadataEntry).allowPreventDefault), Boolean((entry as { enableEventBubbling?: boolean }).enableEventBubbling)))
  }

  // --- Custom data -------------------------------------------------------------
  const dataStore = shallowReactive(new Map<string, unknown>())
  const customDataEntries = () => (has('getCustomData') ? call('getCustomData') as unknown[] : [])
    .map(resolveManagedChild)
    .filter((entry): entry is ApiRecord => Boolean(entry && typeof entry.getKey === 'function'))
  define('data', (...args: [(string | Record<string, unknown> | null)?, unknown?]) => {
    const [key, value] = args
    if (key === undefined || key === null) {
      const result: Record<string, unknown> = {}
      for (const entry of customDataEntries())
        result[String((entry.getKey as () => unknown)())] = (entry.getValue as () => unknown)()
      for (const [name, stored] of dataStore)
        result[name] = stored
      return result
    }
    if (typeof key === 'object') {
      for (const [name, stored] of Object.entries(key))
        call('data', name, stored)
      return api
    }
    if (args.length < 2) {
      if (dataStore.has(key))
        return dataStore.get(key)
      const entry = customDataEntries().find(candidate => (candidate.getKey as () => unknown)() === key)
      return entry ? (entry.getValue as () => unknown)() : null
    }
    if (value === null)
      dataStore.delete(key)
    else
      dataStore.set(key, value)
    return api
  })

  // --- DOM: delegates, browser events, text selection --------------------------
  interface Delegate { delegate: Record<string, unknown>, thisArg?: unknown }
  const delegates: Delegate[] = []
  const browserEvents: Array<{ type: string, handler: (event: Event) => unknown, listener?: unknown }> = []
  let textSelectionAllowed = true
  let boundRoot: Element | null = null
  const boundTypes = new Set<string>()
  const callDelegates = (hook: string, event?: unknown) => {
    for (const { delegate, thisArg } of [...delegates]) {
      const method = delegate[hook]
      if (typeof method === 'function')
        (method as (event?: unknown) => unknown).call(thisArg ?? delegate, event)
    }
  }
  const handleDomEvent = (event: Event) => {
    if (event.type === 'selectstart' && !textSelectionAllowed)
      event.preventDefault()
    for (const registration of browserEvents.filter(entry => entry.type === event.type))
      registration.handler.call(registration.listener ?? api, event)
    callDelegates(`on${event.type}`, event)
    if (event.type === 'keydown') {
      for (const [pseudo, matches] of Object.entries(browserPseudoKeys)) {
        if (matches(event as KeyboardEvent))
          callDelegates(`on${pseudo}`, event)
      }
    }
  }
  const neededTypes = () => {
    const types = new Set(browserEvents.map(entry => entry.type))
    for (const { delegate } of delegates) {
      for (const key of Object.keys(delegate)) {
        if (!key.startsWith('on') || renderingHooks.has(key))
          continue
        const type = key.slice(2)
        types.add(Object.hasOwn(browserPseudoKeys, type) ? 'keydown' : type)
      }
    }
    if (!textSelectionAllowed)
      types.add('selectstart')
    return types
  }
  const syncDomListeners = () => {
    if (!boundTypes.size && !delegates.length && !browserEvents.length && textSelectionAllowed)
      return
    const element = domRef()
    const target = element instanceof Element ? element : null
    if (boundRoot && boundRoot !== target) {
      for (const type of boundTypes)
        boundRoot.removeEventListener(type, handleDomEvent)
      boundTypes.clear()
    }
    boundRoot = target
    if (!target)
      return
    const types = neededTypes()
    for (const type of [...boundTypes]) {
      if (!types.has(type)) {
        target.removeEventListener(type, handleDomEvent)
        boundTypes.delete(type)
      }
    }
    for (const type of types) {
      if (!boundTypes.has(type)) {
        target.addEventListener(type, handleDomEvent)
        boundTypes.add(type)
      }
    }
  }
  define('addEventDelegate', (delegate: Record<string, unknown>, thisArg?: unknown) => {
    if (delegate && !delegates.some(entry => entry.delegate === delegate))
      delegates.push({ delegate, thisArg })
    syncDomListeners()
    return api
  })
  define('removeEventDelegate', (delegate: Record<string, unknown>) => {
    const index = delegates.findIndex(entry => entry.delegate === delegate)
    if (index >= 0)
      delegates.splice(index, 1)
    syncDomListeners()
    return api
  })
  define('attachBrowserEvent', (types: string, handler: (event: Event) => unknown, listener?: unknown) => {
    for (const type of String(types ?? '').split(/\s+/).filter(Boolean)) {
      if (typeof handler === 'function' && !browserEvents.some(entry => entry.type === type && entry.handler === handler && entry.listener === listener))
        browserEvents.push({ type, handler, listener })
    }
    syncDomListeners()
    return api
  })
  define('detachBrowserEvent', (types: string, handler: (event: Event) => unknown, listener?: unknown) => {
    for (const type of String(types ?? '').split(/\s+/).filter(Boolean)) {
      const index = browserEvents.findIndex(entry => entry.type === type && entry.handler === handler && entry.listener === listener)
      if (index >= 0)
        browserEvents.splice(index, 1)
    }
    syncDomListeners()
    return api
  })
  define('allowTextSelection', (allow: boolean) => {
    textSelectionAllowed = allow !== false
    syncDomListeners()
    return api
  })

  // --- Element / Control helpers -----------------------------------------------
  define('getInterface', () => api)
  define('getIdForLabel', () => controlId())
  define('getOriginInfo', () => undefined)
  define('getTooltip_AsString', () => {
    const tooltip = has('getTooltip') ? call('getTooltip') : undefined
    return typeof tooltip === 'string' ? tooltip : undefined
  })
  define('getTooltip_Text', () => {
    const tooltip = has('getTooltip') ? call('getTooltip') as unknown : undefined
    return tooltip !== null && typeof tooltip === 'object' && typeof (tooltip as ApiRecord).getText === 'function'
      ? (tooltip as { getText: () => unknown }).getText()
      : tooltip
  })
  define('getFocusDomRef', () => domRef())
  define('isFocusable', () => {
    const element = (has('getFocusDomRef') ? call('getFocusDomRef') : domRef()) as Element | null
    if (!(element instanceof HTMLElement) || !element.isConnected || (has('getVisible') && call('getVisible') === false))
      return false
    if ((element as HTMLElement & { disabled?: boolean }).disabled || element.closest('[aria-disabled="true"]'))
      return false
    return element.tabIndex >= 0 || element.matches('a[href],button,input,select,textarea,[tabindex]')
  })
  define('focus', (focusInfo?: FocusOptions) => {
    const element = (has('getFocusDomRef') ? call('getFocusDomRef') : domRef()) as HTMLElement | null
    element?.focus?.(focusInfo)
  })
  const childObjects = (filter?: (child: ApiRecord) => boolean, recursive = false): ApiRecord[] => {
    const result: ApiRecord[] = []
    for (const name of Object.keys(metadata.getAllAggregations())) {
      const getter = `get${capitalize(name)}`
      if (!has(getter))
        continue
      const value = call(getter)
      for (const child of Array.isArray(value) ? value : [value]) {
        const managed = resolveManagedChild(child)
        if (!managed || managed === api || typeof managed.getId !== 'function')
          continue
        if (!filter || filter(managed))
          result.push(managed)
        if (recursive && typeof managed.findAggregatedObjects === 'function')
          result.push(...(managed.findAggregatedObjects as (recursive: boolean, filter?: (child: ApiRecord) => boolean) => ApiRecord[])(true, filter))
      }
    }
    return result
  }
  const isA = (child: ApiRecord, type: string) => typeof child.isA === 'function' && Boolean((child.isA as (name: string) => boolean)(type))
  define('findAggregatedObjects', (recursive?: boolean, filter?: (child: ApiRecord) => boolean) => childObjects(filter, Boolean(recursive)))
  define('findElements', (recursive?: boolean, filter?: (child: ApiRecord) => boolean) => childObjects(child => isA(child, 'sap.ui.core.Element') && (!filter || filter(child)), Boolean(recursive)))
  define('getFieldGroupIds', () => [...(propertyStore.fieldGroupIds as string[] | undefined ?? [])])
  define('checkFieldGroupIds', (ids?: string | string[]) => {
    const own = call('getFieldGroupIds') as string[]
    const expected = typeof ids === 'string' ? (ids ? ids.split(',') : []) : ids
    return Array.isArray(expected) ? expected.every(id => own.includes(id)) : own.length > 0
  })
  define('triggerValidateFieldGroup', (ids: string[]) => {
    call('fireValidateFieldGroup', { fieldGroupIds: ids })
  })
  const controlsByFieldGroup = (ids?: string | string[]) => childObjects(
    child => isA(child, 'sap.ui.core.Control') && typeof child.checkFieldGroupIds === 'function' && Boolean((child.checkFieldGroupIds as (ids?: string | string[]) => boolean)(ids)),
    true,
  )
  define('getControlsByFieldGroupId', controlsByFieldGroup)
  define('getControlsByFieldGroup', controlsByFieldGroup)

  // --- Lifecycle API -------------------------------------------------------------
  let destroyState: 'alive' | 'started' | 'destroyed' = 'alive'
  define('placeAt', (reference: string | Element | { getDomRef: () => Element | null }, position: 'first' | 'last' | 'only' | number = 'last') => {
    const target = typeof reference === 'string'
      ? typeof document === 'undefined' ? null : document.getElementById(reference)
      : reference !== null && typeof reference === 'object' && 'getDomRef' in reference && typeof reference.getDomRef === 'function'
        ? reference.getDomRef()
        : reference as Element
    const element = domRef()
    if (!target || !element)
      throw new Error(`placeAt() requires a rendered control and an existing DOM target for ${metadata.getName()}#${controlId()}.`)
    if (target === element || element.contains(target))
      throw new Error(`placeAt() target must not be the control or its descendant for ${metadata.getName()}#${controlId()}.`)
    void nextTick(() => {
      const siblings = [...target.children].filter(child => child !== element)
      if (position === 'only') {
        siblings.forEach(child => child.remove())
        target.appendChild(element)
      }
      else if (position === 'first') {
        target.insertBefore(element, siblings[0] ?? null)
      }
      else if (typeof position === 'number' && Number.isInteger(position)) {
        target.insertBefore(element, siblings[Math.max(0, Math.min(position, siblings.length))] ?? null)
      }
      else {
        target.appendChild(element)
      }
    })
    return api
  })
  define('clone', (suffix?: string) => {
    if (!instance)
      throw new Error(`clone() is not available for ${metadata.getName()} outside a component instance.`)
    const cloneSuffix = suffix ?? `clone${instance.uid}`
    const props: Record<string, unknown> = { ...instance.props as Record<string, unknown> }
    for (const name of Object.keys(propertyStore))
      props[name] = propertyStore[name]
    return h(instance.type, { ...props, id: `${controlId()}-${cloneSuffix}` }, instance.slots)
  })
  define('isDestroyStarted', () => destroyState !== 'alive')
  define('isDestroyed', () => destroyState === 'destroyed')

  // --- Model bindings ------------------------------------------------------------
  const propertyBindings = new Map<string, ActiveBinding>()
  const aggregationBindings = new Map<string, ActiveBinding>()
  const elementBindings = new Map<string, ApiRecord>()
  const resolvePath = (modelName: string, path: string) => {
    if (path.startsWith('/'))
      return path
    const contextPath = modelContext?.getBindingContext(modelName)?.getPath()
    return contextPath ? `${contextPath.replace(/\/$/, '')}/${path}` : path
  }
  const getModel = (modelName: string) => modelContext?.getModel(modelName) ?? (has('getModel') ? call('getModel', modelName || undefined) as Ui5ModelInstance | undefined : undefined)
  let applyingBinding = false
  define('bindProperty', (name: string, input: string | Ui5ControlBindingInfo) => {
    assertProperty(name)
    const info = normalizeBindingInfo(input)
    if (!info.path && !Object.hasOwn(info, 'value'))
      throw new TypeError('A property binding requires a path or a static value.')
    call('unbindProperty', name, true)
    const modelName = info.model ?? ''
    const getter = `get${capitalize(name)}`
    const setter = `set${capitalize(name)}`
    let native: NativeBinding | undefined
    const stops: WatchStopHandle[] = []
    let apply = () => {}
    const readRaw = () => native?.getExternalValue?.() ?? native?.getValue?.()
      ?? (info.path ? readModelPath(getModel(modelName), resolvePath(modelName, info.path)) : info.value)
    const handle: ApiRecord = {
      getPath: () => info.path,
      getModel: () => getModel(modelName),
      getContext: () => modelContext?.getBindingContext(modelName) ?? null,
      getValue: readRaw,
      getBindingInfo: () => info,
      // `apply` is assigned below; delegate so the handle never keeps the initial no-op.
      checkUpdate: () => apply(),
      refresh: () => apply(),
    }
    const disposeNative = () => {
      native?.detachChange?.(apply)
      native?.destroy?.()
      native = undefined
    }
    const active: ActiveBinding = {
      info,
      handle,
      stop: () => {
        stops.forEach(stop => stop())
        disposeNative()
      },
    }
    // Make the binding type available to the control before its initial value is applied.
    propertyBindings.set(name, active)
    apply = () => {
      const raw = readRaw()
      const value = info.formatter ? info.formatter.call(api, raw) : raw
      applyingBinding = true
      try {
        call(setter, value)
      }
      finally {
        applyingBinding = false
      }
    }
    const connect = () => {
      disposeNative()
      active.handle = handle
      const model = getModel(modelName) as (Ui5ModelInstance & { bindProperty?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => NativeBinding }) | undefined
      if (model && info.path && typeof model.bindProperty === 'function') {
        native = model.bindProperty(info.path, modelContext?.getBindingContext(modelName) ?? undefined, info.parameters)
        active.handle = native as ApiRecord
        native?.attachChange?.(apply)
      }
      apply()
    }
    if (info.mode === 'OneTime') {
      connect()
    }
    else {
      stops.push(watch(() => [getModel(modelName), modelContext?.getBindingContext(modelName)?.getPath()], connect, { immediate: true, flush: 'sync' }))
      if (!native && info.path)
        stops.push(watch(readRaw, apply, { flush: 'sync' }))
      if (info.path && !info.formatter && info.mode !== 'OneWay') {
        stops.push(watch(() => call(getter), (value) => {
          if (applyingBinding || Object.is(value, readRaw()))
            return
          if (native?.setExternalValue)
            native.setExternalValue(value)
          else if (native?.setValue)
            native.setValue(value)
          else
            (getModel(modelName) as { setProperty?: (path: string, value: unknown) => unknown } | undefined)?.setProperty?.(resolvePath(modelName, info.path!), value)
        }, { flush: 'sync' }))
      }
    }
    active.handle = native as ApiRecord | undefined ?? handle
    return api
  })
  define('unbindProperty', (name: string, suppressReset?: boolean) => {
    const active = propertyBindings.get(name)
    if (active) {
      active.stop()
      propertyBindings.delete(name)
      if (!suppressReset)
        call(`set${capitalize(name)}`, defaults[name] ?? null)
    }
    return api
  })
  define('bindAggregation', (name: string, input: string | Ui5ControlBindingInfo) => {
    const entry = metadata.getAllAggregations()[name]
    if (!entry)
      throw new Error(`Aggregation "${name}" does not exist in ${metadata.getName()}#${controlId()}`)
    const info = normalizeBindingInfo(input)
    call('unbindAggregation', name, true)
    const modelName = info.model ?? ''
    const plural = capitalize(name)
    const singular = capitalize(getUi5SingularName({ ...entry, name }))
    const listPath = () => resolvePath(modelName, info.path ?? '')
    const build = () => {
      const model = getModel(modelName)
      const raw = readModelPath(model, listPath())
      const entries = Array.isArray(raw) ? raw : raw && typeof raw === 'object' ? Object.values(raw) : []
      const children = entries.map((value, index) => {
        const path = `${listPath().replace(/\/$/, '')}/${index}`
        const context: Ui5ModelBindingContext = {
          getPath: () => path,
          getObject: (relative?: string) => relative ? readModelPath(model, `${path}/${relative}`) : value,
          getProperty: (relative: string) => readModelPath(model, relative.startsWith('/') ? relative : `${path}/${relative}`),
        }
        const child = info.factory ? info.factory(`${controlId()}-${index}`, context) : info.template?.clone?.(`${controlId()}-${index}`) ?? value
        const managed = resolveManagedChild(child)
        if (managed && typeof managed.setBindingContext === 'function')
          (managed.setBindingContext as (context: Ui5ModelBindingContext, modelName?: string) => unknown)(context, modelName || undefined)
        return child
      })
      if (entry.multiple) {
        if (has(`removeAll${plural}`))
          call(`removeAll${plural}`)
        children.forEach(child => call(`add${singular}`, child))
      }
      else {
        call(`set${plural}`, children[0] ?? null)
      }
    }
    const stop = watch(() => [getModel(modelName), listPath(), readModelPath(getModel(modelName), listPath())], build, { immediate: true, flush: 'sync', deep: true })
    aggregationBindings.set(name, { info, handle: { getPath: () => info.path, getModel: () => getModel(modelName), getBindingInfo: () => info, refresh: build, checkUpdate: build }, stop })
    return api
  })
  define('unbindAggregation', (name: string, suppressReset?: boolean) => {
    const active = aggregationBindings.get(name)
    if (active) {
      active.stop()
      aggregationBindings.delete(name)
      if (!suppressReset) {
        const plural = capitalize(name)
        if (has(`removeAll${plural}`))
          call(`removeAll${plural}`)
        else if (has(`set${plural}`))
          call(`set${plural}`, null)
      }
    }
    return api
  })
  for (const name of Object.keys(properties)) {
    define(`bind${capitalize(name)}`, (info: string | Ui5ControlBindingInfo) => call('bindProperty', name, info))
    define(`unbind${capitalize(name)}`, () => call('unbindProperty', name))
  }
  for (const name of Object.keys(metadata.getAllAggregations())) {
    define(`bind${capitalize(name)}`, (info: string | Ui5ControlBindingInfo) => call('bindAggregation', name, info))
    define(`unbind${capitalize(name)}`, () => call('unbindAggregation', name))
  }
  define('isBound', (name: string) => propertyBindings.has(name) || aggregationBindings.has(name))
  define('getBinding', (name: string) => propertyBindings.get(name)?.handle ?? aggregationBindings.get(name)?.handle)
  define('getBindingInfo', (name: string) => propertyBindings.get(name)?.info ?? aggregationBindings.get(name)?.info)
  define('getBindingPath', (name: string) => (propertyBindings.get(name) ?? aggregationBindings.get(name))?.info.path)
  const bindObject = (input: string | Ui5ControlBindingInfo, parameters?: Record<string, unknown>) => {
    const info = normalizeBindingInfo(input)
    if (parameters)
      info.parameters = parameters
    const modelName = info.model ?? ''
    if (!modelContext)
      throw new Error(`bindObject() requires a model context on ${metadata.getName()}#${controlId()}.`)
    const parentPath = modelContext.getParentBindingContext?.(modelName)?.getPath()
    const path = info.path?.startsWith('/') || !parentPath ? info.path ?? '' : `${parentPath.replace(/\/$/, '')}/${info.path}`
    const context: Ui5ModelBindingContext = {
      getPath: () => path,
      getObject: (relative?: string) => readModelPath(getModel(modelName), relative ? `${path}/${relative}` : path),
      getProperty: (relative: string) => readModelPath(getModel(modelName), relative.startsWith('/') ? relative : `${path}/${relative}`),
    }
    modelContext.setBindingContext(context, modelName || undefined)
    elementBindings.set(modelName, {
      getPath: () => info.path,
      getModel: () => getModel(modelName),
      getBoundContext: () => context,
      getBindingInfo: () => info,
    })
    fire('modelContextChange')
    return api
  }
  const unbindObject = (modelName?: string) => {
    const name = modelName ?? ''
    if (elementBindings.delete(name)) {
      modelContext?.setBindingContext(undefined, name || undefined)
      fire('modelContextChange')
    }
    return api
  }
  define('bindObject', bindObject)
  define('bindElement', bindObject)
  define('bindContext', bindObject)
  define('unbindObject', unbindObject)
  define('unbindElement', unbindObject)
  define('unbindContext', unbindObject)
  define('getObjectBinding', (modelName?: string) => elementBindings.get(modelName ?? ''))
  define('getElementBinding', (modelName?: string) => elementBindings.get(modelName ?? ''))

  // --- applySettings ---------------------------------------------------------------
  define('applySettings', (settings: Record<string, unknown> = {}) => {
    for (const [key, value] of Object.entries(settings ?? {})) {
      if (key === 'id' || value === undefined)
        continue
      if (key === 'models' && value && typeof value === 'object') {
        for (const [modelName, model] of Object.entries(value as Record<string, Ui5ModelInstance>))
          call('setModel', model, modelName === 'undefined' ? undefined : modelName)
      }
      else if (key === 'bindingContexts' && value && typeof value === 'object') {
        for (const [modelName, context] of Object.entries(value as Record<string, Ui5ModelBindingContext>))
          call('setBindingContext', context, modelName === 'undefined' ? undefined : modelName)
      }
      else if (key === 'objectBindings' && value && typeof value === 'object') {
        for (const binding of Object.values(value as Record<string, string | Ui5ControlBindingInfo>))
          bindObject(binding)
      }
      else if (Object.hasOwn(properties, key)) {
        const isBinding = typeof value === 'string' && /^\{.*\}$/.test(value)
        if (isBinding || (value !== null && typeof value === 'object' && !Array.isArray(value) && 'path' in value))
          call('bindProperty', key, isBinding ? (value as string).slice(1, -1) : value as Ui5ControlBindingInfo)
        else
          call(`set${capitalize(key)}`, value)
      }
      else if (metadata.getAllAggregations()[key]) {
        const entry = metadata.getAllAggregations()[key]!
        if (value !== null && typeof value === 'object' && !Array.isArray(value) && 'path' in value && !('getId' in value))
          call('bindAggregation', key, value as Ui5ControlBindingInfo)
        else if (entry.multiple)
          (Array.isArray(value) ? value : [value]).forEach(child => call(`add${capitalize(getUi5SingularName({ ...entry, name: key }))}`, child))
        else
          call(`set${capitalize(key)}`, value)
      }
      else if (metadata.getAllAssociations()[key]) {
        const entry = metadata.getAllAssociations()[key]!
        if (entry.multiple)
          (Array.isArray(value) ? value : [value]).forEach(id => call(`add${capitalize(getUi5SingularName({ ...entry, name: key }))}`, id))
        else
          call(`set${capitalize(key)}`, value)
      }
      else if (metadata.getAllEvents()[key]) {
        const handlers = Array.isArray(value) && typeof value[0] !== 'function' ? [value] : [value]
        for (const handler of handlers)
          attach(key, Array.isArray(handler) ? handler : [handler], false)
      }
    }
    return api
  })

  define('destroy', (suppressInvalidate?: boolean | 'KeepDom') => {
    if (destroyState !== 'alive')
      return api
    destroyState = 'started'
    for (const name of [...propertyBindings.keys()])
      call('unbindProperty', name, true)
    for (const name of [...aggregationBindings.keys()])
      call('unbindAggregation', name, true)
    for (const [name, entry] of Object.entries(metadata.getAllAggregations())) {
      const destroyer = `destroy${capitalize(name)}`
      if (has(destroyer) && entry.visibility !== 'hidden')
        call(destroyer)
    }
    const element = boundRoot ?? domRef()
    delegates.splice(0)
    browserEvents.splice(0)
    syncDomListeners()
    registry.clear()
    dataStore.clear()
    if (has('setParent'))
      call('setParent', null)
    if (suppressInvalidate !== 'KeepDom')
      element?.remove()
    destroyState = 'destroyed'
    return api
  })

  // Element#rerender delegates and DOM listeners follow the Vue render lifecycle.
  if (instance && !instance.isUnmounted) {
    onMounted(() => {
      applyStyleClasses()
      syncDomListeners()
      callDelegates('onAfterRendering', { srcControl: api })
    }, instance)
    onBeforeUpdate(() => {
      syncPropertyInputs()
      callDelegates('onBeforeRendering', { srcControl: api })
    }, instance)
    onUpdated(() => {
      applyStyleClasses()
      syncDomListeners()
      callDelegates('onAfterRendering', { srcControl: api })
    }, instance)
    onBeforeUnmount(() => {
      for (const binding of [...propertyBindings.values(), ...aggregationBindings.values()])
        binding.stop()
      if (boundRoot) {
        for (const type of boundTypes)
          boundRoot.removeEventListener(type, handleDomEvent)
        boundTypes.clear()
        boundRoot = null
      }
    }, instance)
  }
  generated.__ui5DispatchEvent = dispatch
  return generated
}

/**
 * Adds the shared Control API to a control's public API, generating only the
 * members its metadata declares and the control does not implement, then the
 * generic ManagedObject fallbacks that map onto those named members.
 */
export function withUi5ControlBase<T extends object>(api: T, metadata: Ui5ManagedObjectMetadata, options: Ui5ControlBaseOptions = {}): T {
  const record = api as unknown as ApiRecord
  const base = createUi5ControlBase(record, metadata, options)
  const declared = new Set(metadata.getAllPublicMethods())
  for (const [name, implementation] of Object.entries(base)) {
    if ((declared.has(name) || name === '__ui5DispatchEvent') && typeof record[name] !== 'function')
      record[name] = implementation
  }
  // UI5 resolves a null property default to its type default ('' / 0 / false), and setting null
  // resets to that default, so a getter never reports null for such a property.
  const defaults = metadata.getPropertyDefaults() as Record<string, unknown>
  const withDefault = (name: string, value: unknown) => value == null && defaults[name] != null ? defaults[name] : value
  const writable = (name: string) => {
    const descriptor = Object.getOwnPropertyDescriptor(record, name)
    return Boolean(descriptor?.writable && descriptor.configurable)
  }
  const rawGetters = new Map<string, () => unknown>()
  for (const name of Object.keys(metadata.getAllProperties())) {
    const getter = `get${capitalize(name)}`
    const native = record[getter]
    if (typeof native === 'function' && native !== base[getter] && writable(getter)) {
      // Deprecated accessors may log on every call (e.g. Carousel#getShowBusyIndicator): never probe them.
      const entry = metadata.getAllProperties()[name]
      if (!entry?.deprecated && !entry?.deprecatedSince)
        rawGetters.set(name, () => (native as () => unknown).call(record))
      record[getter] = (...args: unknown[]) => withDefault(name, (native as (...values: unknown[]) => unknown).apply(record, args))
    }
  }
  // Setting the (type) default on a property still holding a raw null is no change in UI5.
  const unchangedDefault = (name: string, value: unknown) => {
    const raw = rawGetters.get(name)
    return raw !== undefined && defaults[name] != null && Object.is(withDefault(name, value), defaults[name]) && raw() == null
  }
  for (const name of rawGetters.keys()) {
    const setter = `set${capitalize(name)}`
    const native = record[setter]
    if (typeof native === 'function' && native !== base[setter] && writable(setter))
      record[setter] = (value: unknown, ...args: unknown[]) => unchangedDefault(name, value) ? api : (native as (...values: unknown[]) => unknown).call(record, value, ...args)
  }
  const nativeSetProperty = record.setProperty
  if (typeof nativeSetProperty === 'function' && nativeSetProperty !== base.setProperty && writable('setProperty'))
    record.setProperty = (name: string, value: unknown, ...args: unknown[]) => unchangedDefault(name, value) ? api : (nativeSetProperty as (...values: unknown[]) => unknown).call(record, name, value, ...args)
  const nativeGetProperty = record.getProperty
  if (typeof nativeGetProperty === 'function' && nativeGetProperty !== base.getProperty && writable('getProperty'))
    record.getProperty = (name: string, ...args: unknown[]) => withDefault(name, (nativeGetProperty as (...values: unknown[]) => unknown).call(record, name, ...args))
  return withUi5ManagedObjectFallbacks(api, metadata, options)
}
