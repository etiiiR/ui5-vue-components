<script setup lang="ts">
import type { ODataContext, ODataContextParameters, ODataListParameters } from '@ui5-vue/odata/model'
import type { Component } from 'vue'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5MessageItemBindingInfo, Ui5MessageType, Ui5MessageTypeFilter, Ui5MessageViewEvent, Ui5MessageViewEventAttachArguments, Ui5MessageViewEventHandler, Ui5MessageViewEventType, Ui5MessageViewItem, Ui5MessageViewProps, Ui5MessageViewPublicApi } from './ui5MessageView'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { ODataContextBinding, ODataListBinding, ODataModel } from '@ui5-vue/odata/model'
import DOMPurify from 'dompurify'
import { cloneVNode, computed, getCurrentInstance, h, isVNode, nextTick, onBeforeMount, onBeforeUnmount, onMounted, reactive, ref, shallowRef, toRaw, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import { getListItemBaseMessage } from './ui5ListItemBaseApi'
import { defaultMessageViewDescriptionHandler } from './ui5MessageViewDefaults'
import { getUi5MessageViewMessage } from './ui5MessageViewMessages'
import { ui5MessageViewMetadata } from './ui5MessageViewMetadata'
import Ui5MessageViewSurface from './Ui5MessageViewSurface.vue'
import { ui5StandaloneMessages } from './ui5StandaloneMessages'
import Ui5Text from './Ui5Text.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5MessageViewProps>(), { items: () => [], groupItems: false, showDetailsPageHeader: true, selectedItemId: null, messageTypeFilter: 'all', asyncURLHandler: null, visible: true, busy: false, blocked: false, busyIndicatorDelay: 1000, busyIndicatorSize: 'Medium', fieldGroupIds: () => [] })
const emit = defineEmits<{
  'update:items': [items: Ui5MessageViewItem[]]
  'update:selectedItemId': [id: string | null]
  'update:messageTypeFilter': [filter: Ui5MessageTypeFilter]
  'update:groupItems': [value: boolean]
  'update:showDetailsPageHeader': [value: boolean]
  'update:asyncDescriptionHandler': [value: Ui5MessageViewProps['asyncDescriptionHandler']]
  'update:asyncURLHandler': [value: Ui5MessageViewProps['asyncURLHandler']]
  'afterOpen': [event: Ui5MessageViewEvent]
  'itemSelect': [event: Ui5MessageViewEvent]
  'listSelect': [event: Ui5MessageViewEvent]
  'activeTitlePress': [event: Ui5MessageViewEvent]
  'onClose': [event: Ui5MessageViewEvent]
  'longtextLoaded': [event: Ui5MessageViewEvent]
  'urlValidated': [event: Ui5MessageViewEvent]
  'validateFieldGroup': [event: Ui5MessageViewEvent]
  'modelContextChange': [event: Ui5MessageViewEvent]
  'validationSuccess': [event: Ui5MessageViewEvent]
  'validationError': [event: Ui5MessageViewEvent]
  'parseError': [event: Ui5MessageViewEvent]
  'formatError': [event: Ui5MessageViewEvent]
  'update:visible': [value: boolean]
  'update:busy': [value: boolean]
  'update:busyIndicatorDelay': [value: number]
  'update:busyIndicatorSize': [value: 'Small' | 'Medium' | 'Large' | 'Auto' | 'Section']
  'update:fieldGroupIds': [value: string[]]
  'update:tooltip': [value: Ui5ElementTooltip]
  'update:layoutData': [value: unknown]
}>()
const standaloneMessages = useUi5Messages(ui5StandaloneMessages)
let api!: Ui5MessageViewPublicApi
const eventListeners = new Map<string, Array<{ handler: Ui5MessageViewEventHandler, listener: unknown, data?: unknown, once: boolean }>>()
const controlValues = ref({
  visible: props.visible,
  busy: props.busy,
  blocked: props.blocked,
  busyIndicatorDelay: props.busyIndicatorDelay,
  busyIndicatorSize: props.busyIndicatorSize,
  fieldGroupIds: typeof props.fieldGroupIds === 'string' ? [props.fieldGroupIds] : [...props.fieldGroupIds],
})
const controlPropertyDefaults = ui5MessageViewMetadata.getPropertyDefaults()
const messageProperties = reactive<Record<string, unknown>>({
  asyncDescriptionHandler: props.asyncDescriptionHandler === undefined ? defaultMessageViewDescriptionHandler : props.asyncDescriptionHandler,
  asyncURLHandler: props.asyncURLHandler ?? null,
  groupItems: props.groupItems,
  showDetailsPageHeader: props.showDetailsPageHeader,
})
const styleClasses = ref<string[]>([])
const tooltipValue = shallowRef<Ui5ElementTooltip>(null)
const layoutData = shallowRef<unknown>(null)
const dependents = shallowRef<unknown[]>([])
const customData = shallowRef<unknown[]>([])
const dragDropConfig = shallowRef<unknown[]>([])
const delegateRegistry: Array<{ delegate: unknown, listener?: unknown }> = []
const browserEventRegistry: Array<{ element: Element | null, eventType: string, handler: EventListener, originalHandler: EventListener, listener?: unknown }> = []
const customDataWriteToDom = new Map<string, boolean>()
const busyTimer = ref<ReturnType<typeof setTimeout> | undefined>()
const busyIndicatorVisible = ref(false)
let focusBeforeBusy: HTMLElement | null = null
watch(busyIndicatorVisible, async (busy) => {
  const restoreFocus = !busy && document.activeElement === root.value?.querySelector('.sapUiLocalBusyIndicator')
  if (busy)
    focusBeforeBusy = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : root.value?.querySelector<HTMLElement>('[tabindex="0"]') ?? null
  await nextTick()
  if (busy) {
    await nextTick()
    root.value?.querySelector<HTMLElement>('.sapUiLocalBusyIndicator')?.focus()
  }
  else if (restoreFocus && focusBeforeBusy?.isConnected) {
    focusBeforeBusy.focus()
  }
}, { flush: 'pre' })
const fieldHelpDisplay = ref<string | null>(null)
const textSelectionAllowed = ref(true)
const ariaAssociations = new Map<string, string[]>()
const models = new Map<string | undefined, unknown>()
const hiddenModelNames = new Set<string | undefined>()
const bindingContexts = new Map<string | undefined, unknown>()
const hiddenContextNames = new Set<string | undefined>()
const bindingInfos = new Map<string, Record<string, unknown>>()
const explicitProperties = new Set<string>(['asyncDescriptionHandler'])
const objectBindingInfos = new Map<string | undefined, Record<string, unknown>>()
const objectBindingCleanup = new Map<string | undefined, () => void>()
const propertyBindingCleanup = new Map<string, () => void>()
const aggregationBindingCleanup = new Map<string, () => void>()
const validateFieldGroupListeners: Array<{ handler: Ui5MessageViewEventHandler, listener: unknown, data?: unknown }> = []
let managedParent: unknown | null = null
let destroyed = false
const id = props.id || `ui5-message-view-${useId()}`
const language = useUi5LocaleLanguage()
const ariaLabel = computed(() => getUi5MessageViewMessage(language.value, 'MESSAGE_VIEW_ARIA_LABEL'))
const busyTitle = computed(() => getUi5MessageViewMessage(language.value, 'BUSY_TEXT'))
const busyValueText = computed(() => getUi5MessageViewMessage(language.value, 'BUSY_VALUE_TEXT'))
const componentType = getCurrentInstance()?.type
const root = ref<HTMLElement | null>(null)
const surface = ref<InstanceType<typeof Ui5MessageViewSurface> | null>(null)
watch(root, (element, previous) => {
  for (const entry of browserEventRegistry) {
    previous?.removeEventListener(entry.eventType, entry.handler)
    entry.element = element
    element?.addEventListener(entry.eventType, entry.handler)
  }
}, { flush: 'post' })
const controlVisible = ref(props.visible)
const controlBusy = ref(props.busy)
const items = shallowRef(props.items.map(item => toRaw(item)))
const groupItems = ref(props.groupItems)
const showDetailsPageHeader = ref(props.showDetailsPageHeader)
const asyncDescriptionHandler = ref<NonNullable<Ui5MessageViewProps['asyncDescriptionHandler']> | null>(props.asyncDescriptionHandler === undefined ? defaultMessageViewDescriptionHandler : props.asyncDescriptionHandler)
const asyncURLHandler = ref(props.asyncURLHandler)
const headerButton = ref<unknown | null>(null)
function HeaderButtonContent() {
  const value = headerButton.value
  if (isVNode(value))
    return value
  if (typeof value === 'function' || (value && typeof value === 'object' && ('setup' in value || 'render' in value)))
    return h(value as Component)
  return null
}
function DescriptionLinkContent() {
  const value = selectedItem.value?.link
  if (isVNode(value))
    return cloneVNode(value, { class: 'sapMMsgViewDescriptionLink' })
  if (value && typeof value === 'object' && 'clone' in value && typeof value.clone === 'function') {
    const clone: unknown = value.clone()
    if (isVNode(clone))
      return cloneVNode(clone, { class: 'sapMMsgViewDescriptionLink' })
  }
  return null
}
const initialDetailsItem = props.items.length === 1 && hasDetails(props.items[0]!) ? props.items[0]! : null
const selectedId = ref(props.selectedItemId ?? (initialDetailsItem ? messageItemId(initialDetailsItem) : null))
const filter = ref(props.messageTypeFilter)
const page = ref<'list' | 'details'>(selectedId.value ? 'details' : 'list')
const loadingDescription = ref(false)
const beforeBlock = ref<HTMLElement | null>(null)
const afterBlock = ref<HTMLElement | null>(null)
let ignoreBlockFocus = false
function redirectBlockFocus() {
  if (!ignoreBlockFocus)
    root.value?.querySelector<HTMLElement>('.sapUiBlockLayer')?.focus()
}
function suppressBlockedInteraction(event: Event) {
  if (!controlValues.value.blocked && !busyIndicatorVisible.value)
    return
  const onLayer = event.target instanceof Element && event.target.classList.contains('sapUiBlockLayer')
  if (onLayer && event instanceof KeyboardEvent && event.type === 'keydown' && event.key === 'Tab') {
    const sentinel = event.shiftKey ? beforeBlock.value : afterBlock.value
    if (sentinel) {
      sentinel.tabIndex = -1
      ignoreBlockFocus = true
      sentinel.focus()
      ignoreBlockFocus = false
      sentinel.tabIndex = 0
    }
    event.stopImmediatePropagation()
    return
  }
  if (onLayer && ['mousedown', 'touchstart'].includes(event.type)) {
    event.stopImmediatePropagation()
    return
  }
  if (event instanceof KeyboardEvent && event.type === 'keydown' && ['Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key))
    return
  event.preventDefault()
  event.stopImmediatePropagation()
}
const blockedEvents = Object.fromEntries(['Focusin', 'Focusout', 'Keydown', 'Keypress', 'Keyup', 'Mousedown', 'Mouseup', 'Touchstart', 'Touchmove', 'Touchend', 'Click'].map(name => [`on${name}Capture`, suppressBlockedInteraction]))
const detailAnnouncement = ref('')
const markupDescriptionRoot = ref<HTMLElement | null>(null)
let nextUrlValidationId = 0
const selectedItem = computed(() => items.value.find(item => item.id === selectedId.value) ?? null)
const filters: Ui5MessageTypeFilter[] = ['all', 'error', 'warning', 'success', 'information']
const busyIndicatorClasses = computed(() => ({
  sapUiLocalBusyIndicatorSizeMedium: controlValues.value.busyIndicatorSize === 'Small' || controlValues.value.busyIndicatorSize === 'Medium' || controlValues.value.busyIndicatorSize === 'Auto',
  sapUiLocalBusyIndicatorSizeBig: controlValues.value.busyIndicatorSize === 'Large',
  sapUiLocalBusyIndicatorSizeSection: controlValues.value.busyIndicatorSize === 'Section',
  sapUiLocalBusyIndicatorShowContainer: controlValues.value.busyIndicatorSize === 'Large' || controlValues.value.busyIndicatorSize === 'Section',
}))
const busyAnimationClasses = computed(() => ({
  sapUiLocalBusyIndicatorAnimSmall: controlValues.value.busyIndicatorSize === 'Small',
  sapUiLocalBusyIndicatorAnimStandard: controlValues.value.busyIndicatorSize !== 'Small',
}))
function normalizedMessageType(item: Ui5MessageViewItem): Exclude<Ui5MessageType, 'None'> {
  const type = item.getType?.() ?? item.type
  if (type === 'None')
    return 'Information'
  return (type || 'Error') as Exclude<Ui5MessageType, 'None'>
}
const visibleItems = computed(() => filter.value === 'all' ? items.value : items.value.filter(item => normalizedMessageType(item).toLowerCase() === filter.value))
const counts = computed(() => Object.fromEntries(filters.map(type => [type, type === 'all' ? items.value.length : items.value.filter(item => normalizedMessageType(item).toLowerCase() === type).length])) as Record<Ui5MessageTypeFilter, number>)
watch(() => [counts.value.error, counts.value.warning, counts.value.success, counts.value.information], (values) => {
  if (values.filter(Boolean).length <= 1 && filter.value !== 'all')
    selectFilter('all')
}, { flush: 'post' })
const groupedItems = computed(() => {
  if (!groupItems.value)
    return [{ name: '', items: visibleItems.value }]
  const groups = new Map<string, Ui5MessageViewItem[]>()
  for (const item of visibleItems.value) {
    const name = item.getGroupName?.() || item.groupName || ''
    groups.set(name, [...(groups.get(name) || []), item])
  }
  const entries = [...groups.entries()]
  const ungrouped = entries.filter(([name]) => !name)
  return [...ungrouped, ...entries.filter(([name]) => name)].map(([name, values]) => ({ name, items: values }))
})
watch(() => props.items, (value) => {
  if (bindingInfos.has('items'))
    return
  for (const existing of items.value) {
    if (aggregationManagedObject(existing))
      setManagedChildParent(existing, null, 'items')
  }
  items.value = value.map(item => toRaw(item))
  items.value.forEach(item => configureMessageItem(item, api))
  if (!items.value.some(item => messageItemId(item) === selectedId.value)) {
    selectedId.value = null
    page.value = 'list'
  }
})
watch(() => props.selectedItemId, (value) => {
  selectedId.value = value
  page.value = value ? 'details' : 'list'
})
watch(() => props.messageTypeFilter, value => filter.value = value)
watch(() => props.groupItems, (value) => {
  groupItems.value = value
  messageProperties.groupItems = value
})
watch(() => props.showDetailsPageHeader, (value) => {
  showDetailsPageHeader.value = value
  messageProperties.showDetailsPageHeader = value
})
watch(() => props.asyncDescriptionHandler, (value) => {
  asyncDescriptionHandler.value = value ?? null
  messageProperties.asyncDescriptionHandler = value ?? null
})
watch(() => props.asyncURLHandler, (value) => {
  asyncURLHandler.value = value
  messageProperties.asyncURLHandler = value
})
const styleClassApi = createUi5ControlStyleClassApi(
  () => styleClasses.value,
  value => styleClasses.value = value,
  () => root.value,
  () => api,
)
function setProperty(name: string, value: unknown, suppressInvalidate = false) {
  if (!Object.hasOwn(ui5MessageViewMetadata.getAllProperties(), name))
    throw new Error(`Property "${name}" does not exist in sap.m.MessageView`)
  value ??= controlPropertyDefaults[name]
  if (name === 'fieldGroupIds')
    value = typeof value === 'string' ? [value] : Array.isArray(value) ? value.map(String) : value
  if (name === 'busyIndicatorDelay' && !Number.isInteger(value))
    throw new TypeError('busyIndicatorDelay must be an integer')
  if (['asyncDescriptionHandler', 'asyncURLHandler'].includes(name) && value !== null && typeof value !== 'function')
    throw new TypeError(`${name} must be a function or null`)
  if (name === 'busyIndicatorSize' && !['Small', 'Medium', 'Large', 'Auto', 'Section'].includes(String(value)))
    throw new TypeError(`Invalid busyIndicatorSize: ${String(value)}`)
  if (name === 'fieldGroupIds' && (!Array.isArray(value) || value.some(entry => typeof entry !== 'string')))
    throw new TypeError('fieldGroupIds must be an array of strings')
  if (typeof controlPropertyDefaults[name] === 'boolean' && typeof value !== 'boolean')
    throw new TypeError(`${name} must be a boolean`)
  const normalized = name === 'fieldGroupIds' ? [...(value as string[])] : value
  const previous = name in controlValues.value ? controlValues.value[name as keyof typeof controlValues.value] : messageProperties[name]
  if (Object.is(previous, normalized) || (name === 'fieldGroupIds' && Array.isArray(previous) && Array.isArray(normalized) && previous.length === normalized.length && previous.every((entry, index) => entry === normalized[index]))) {
    explicitProperties.add(name)
    return api
  }
  explicitProperties.add(name)
  if (name in controlValues.value)
    Object.assign(controlValues.value, { [name]: normalized })
  else
    messageProperties[name] = normalized
  if (name === 'visible')
    controlVisible.value = normalized as boolean
  if (name === 'busy')
    controlBusy.value = normalized as boolean
  if (name === 'groupItems')
    groupItems.value = normalized as boolean
  if (name === 'showDetailsPageHeader')
    showDetailsPageHeader.value = normalized as boolean
  if (name === 'asyncDescriptionHandler')
    asyncDescriptionHandler.value = normalized as NonNullable<Ui5MessageViewProps['asyncDescriptionHandler']> | null
  if (name === 'asyncURLHandler')
    asyncURLHandler.value = normalized as NonNullable<Ui5MessageViewProps['asyncURLHandler']> | null
  if (name === 'busy')
    updateBusyState(normalized as boolean)
  if (name === 'blocked')
    updateBusyState(controlBusy.value)
  if (!suppressInvalidate) {
    switch (name) {
      case 'visible':
        emit('update:visible', normalized as boolean)
        break
      case 'busy':
        emit('update:busy', normalized as boolean)
        break
      case 'busyIndicatorDelay':
        emit('update:busyIndicatorDelay', normalized as number)
        break
      case 'busyIndicatorSize':
        emit('update:busyIndicatorSize', normalized as typeof controlValues.value.busyIndicatorSize)
        break
      case 'fieldGroupIds':
        emit('update:fieldGroupIds', normalized as string[])
        break
      case 'groupItems':
        emit('update:groupItems', normalized as boolean)
        break
      case 'showDetailsPageHeader':
        emit('update:showDetailsPageHeader', normalized as boolean)
        break
      case 'asyncDescriptionHandler':
        emit('update:asyncDescriptionHandler', normalized as NonNullable<Ui5MessageViewProps['asyncDescriptionHandler']> | null)
        break
      case 'asyncURLHandler':
        emit('update:asyncURLHandler', normalized as NonNullable<Ui5MessageViewProps['asyncURLHandler']> | null)
        break
    }
  }
  return api
}
for (const name of ['visible', 'busy', 'blocked', 'busyIndicatorDelay', 'busyIndicatorSize', 'fieldGroupIds'] as const)
  watch(() => props[name], value => setProperty(name, value, true), { deep: true })
function getProperty(name: string) {
  if (!Object.hasOwn(ui5MessageViewMetadata.getAllProperties(), name))
    throw new Error(`Property "${name}" does not exist in sap.m.MessageView`)
  const value = name in controlValues.value ? controlValues.value[name as keyof typeof controlValues.value] : messageProperties[name]
  return name === 'fieldGroupIds' && Array.isArray(value) ? [...value] : value
}
function resolveModelName(modelName?: string) {
  if (modelName === 'undefined' || modelName === 'null' || modelName === '')
    throw new TypeError('Model name must be a non-empty string or omitted')
  return modelName
}
function setModel(model: unknown, modelName?: string) {
  const name = resolveModelName(modelName)
  if (model == null) {
    models.delete(name)
    hiddenModelNames.add(name)
  }
  else {
    models.set(name, toRaw(model))
    hiddenModelNames.delete(name)
  }
  updateBindings(true, name)
  fireEvent('modelContextChange')
  return api
}
function getModel(modelName?: string) {
  const name = resolveModelName(modelName)
  return models.get(name) || (hiddenModelNames.has(name) ? undefined : getParentModel(name))
}
function getParentModel(modelName?: string): unknown {
  const parent = getParent()
  if (parent && typeof parent === 'object' && 'getModel' in parent && typeof parent.getModel === 'function')
    return (parent.getModel as (name?: string) => unknown).call(parent, modelName)
  return undefined
}
function getOwnModels() {
  return Object.fromEntries([...models].map(([name, model]) => [name ?? 'undefined', model]))
}
function hasModel() {
  if (models.size > 0)
    return true
  const parent = getParent()
  return Boolean(parent && typeof parent === 'object' && 'hasModel' in parent && typeof parent.hasModel === 'function' && (parent.hasModel as () => boolean).call(parent))
}
function setBindingContext(context: unknown, modelName?: string) {
  const name = resolveModelName(modelName)
  if (context === undefined) {
    bindingContexts.delete(name)
    hiddenContextNames.delete(name)
  }
  else {
    bindingContexts.set(name, toRaw(context))
    if (context === null)
      hiddenContextNames.add(name)
    else hiddenContextNames.delete(name)
  }
  fireEvent('modelContextChange')
  updateBindings(true, name)
  return api
}
function getBindingContext(modelName?: string) {
  const name = resolveModelName(modelName)
  if (bindingContexts.has(name))
    return bindingContexts.get(name)
  if (hiddenModelNames.has(name))
    return undefined
  if (hiddenContextNames.has(name))
    return null
  if (models.has(name))
    return null
  const parent = getParent()
  if (parent && typeof parent === 'object' && 'getBindingContext' in parent && typeof parent.getBindingContext === 'function')
    return (parent.getBindingContext as (name?: string) => unknown).call(parent, modelName)
  return null
}
function getObjectBinding(name?: string) {
  return objectBindingInfos.get(resolveModelName(name))?.binding
}
function normalizeBindingPath<T extends Record<string, unknown>>(binding: T): T {
  if (typeof binding.path === 'string' && binding.path.includes('>')) {
    const separator = binding.path.indexOf('>')
    return { ...binding, model: binding.model ?? (binding.path.slice(0, separator) || undefined), path: binding.path.slice(separator + 1) }
  }
  return binding
}
function rebindItems(modelName?: string) {
  const info = bindingInfos.get('items')
  if (info && (modelName === undefined || info.model === modelName))
    bindAggregation('items', { ...info })
}
function bindObject(info: string | Record<string, unknown>) {
  const binding: Record<string, unknown> = normalizeBindingPath(typeof info === 'string' ? { path: info } : { ...info })
  if (typeof binding.path !== 'string')
    throw new TypeError('Object binding requires a path')
  const name = resolveModelName(binding.model as string | undefined)
  objectBindingInfos.set(name, binding)
  refreshObjectBinding(name, binding)
  return api
}
function unbindObject(name?: string) {
  const modelName = resolveModelName(name)
  objectBindingCleanup.get(modelName)?.()
  objectBindingCleanup.delete(modelName)
  objectBindingInfos.delete(modelName)
  bindingContexts.delete(modelName)
  hiddenContextNames.delete(modelName)
  fireEvent('modelContextChange')
  updateBindings(true, modelName)
  return api
}
function getElementBinding(name?: string) {
  return getObjectBinding(name)
}
function bindElement(info: string | Record<string, unknown>) {
  return bindObject(info)
}
function unbindElement(name?: string) {
  return unbindObject(name)
}
function getBindingInfo(name: string) {
  return bindingInfos.get(name)
}
function getBinding(name: string) {
  return bindingInfos.get(name)?.binding
}
function getBindingPath(name: string) {
  const info = bindingInfos.get(name)
  return info?.path ?? (Array.isArray(info?.parts) ? (info.parts[0] as Record<string, unknown> | undefined)?.path : undefined)
}
function getObjectBindingInfo(name?: string) {
  return objectBindingInfos.get(resolveModelName(name))
}
function getObjectBindingPath(name?: string) {
  return getObjectBindingInfo(name)?.path
}
function bindProperty(name: string, info: string | Record<string, unknown>) {
  if (!Object.hasOwn(ui5MessageViewMetadata.getAllProperties(), name))
    throw new Error(`Property "${name}" does not exist in sap.m.MessageView`)
  const binding: Record<string, unknown> = normalizeBindingPath(typeof info === 'string' ? { path: info } : { ...info })
  if (typeof binding.path !== 'string' && !Array.isArray(binding.parts))
    throw new TypeError('Property binding requires a path or parts')
  if (bindingInfos.has(name))
    unbindProperty(name, true)
  bindingInfos.set(name, binding)
  refreshPropertyBinding(name, binding)
  return api
}
function unbindProperty(name: string, suppressReset = false) {
  const info = bindingInfos.get(name)
  propertyBindingCleanup.get(name)?.()
  propertyBindingCleanup.delete(name)
  bindingInfos.delete(name)
  if (!suppressReset && info)
    resetProperty(name)
  return api
}
function isBound(name: string) {
  return bindingInfos.has(name)
}
function readBoundValue(model: object, info: Record<string, unknown>) {
  if ('getProperty' in model && typeof model.getProperty === 'function')
    return (model.getProperty as (path: string, context?: unknown) => unknown).call(model, String(info.path ?? ''), getBindingContext(info.model as string | undefined))
  const path = typeof info.path === 'string' ? info.path.replace(/^\//, '').split('/') : []
  let value: unknown = model
  for (const segment of path) {
    if (!segment)
      continue
    if (value && typeof value === 'object' && segment in value)
      value = (value as Record<string, unknown>)[segment]
    else
      return undefined
  }
  return value
}
function refreshPropertyBinding(name: string, info: Record<string, unknown>) {
  propertyBindingCleanup.get(name)?.()
  propertyBindingCleanup.delete(name)
  info.binding = undefined
  const model = getModel(info.model as string | undefined)
  if (!model || typeof model !== 'object')
    return
  if ('bindProperty' in model && typeof model.bindProperty === 'function' && typeof info.path === 'string') {
    let active = true
    let propertyBinding: { getValue?: () => unknown, attachChange?: (handler: () => void) => unknown, detachChange?: (handler: () => void) => unknown, destroy?: () => void } | undefined
    let contextBinding: ODataContextBinding | undefined
    let detachContext: (() => void) | undefined
    const apply = () => {
      if (!active)
        return
      let value = propertyBinding?.getValue?.()
      if (typeof info.formatter === 'function')
        value = (info.formatter as (current: unknown) => unknown)(value)
      if (value !== undefined)
        setProperty(name, value, true)
    }
    const connect = (context: unknown, path: string) => {
      if (!active || (model instanceof ODataModel && !context))
        return
      propertyBinding?.detachChange?.(apply)
      propertyBinding?.destroy?.()
      propertyBinding = (model.bindProperty as (...args: unknown[]) => typeof propertyBinding).call(model, path, context, (info.parameters as Record<string, unknown> | undefined) ?? info)
      info.binding = propertyBinding
      propertyBinding?.attachChange?.(apply)
      apply()
      if (model instanceof ODataModel && propertyBinding?.getValue?.() === undefined && context && typeof context === 'object' && 'requestProperty' in context && typeof context.requestProperty === 'function')
        void (context.requestProperty(path) as Promise<unknown>).then(apply).catch(() => undefined)
    }
    propertyBindingCleanup.set(name, () => {
      active = false
      detachContext?.()
      propertyBinding?.detachChange?.(apply)
      propertyBinding?.destroy?.()
      contextBinding?.destroy()
    })
    if (model instanceof ODataModel && info.path.startsWith('/')) {
      const separator = info.path.lastIndexOf('/')
      contextBinding = model.bindContext(info.path.slice(0, separator), (info.parameters as ODataContextParameters | undefined) ?? {})
      const path = info.path.slice(separator + 1)
      const change = () => connect(contextBinding?.getBoundContext(), path)
      contextBinding.attachChange(change)
      detachContext = () => contextBinding?.detachChange(change)
      info.binding = contextBinding
      void contextBinding.refresh().catch(() => undefined)
    }
    else {
      connect(getBindingContext(info.model as string | undefined), info.path)
    }
    return
  }
  info.binding = undefined
  const value = readBoundValue(model, info)
  if (value !== undefined)
    setProperty(name, typeof info.formatter === 'function' ? (info.formatter as (current: unknown) => unknown)(value) : value, true)
}
function refreshObjectBinding(name: string | undefined, info: Record<string, unknown>) {
  objectBindingCleanup.get(name)?.()
  objectBindingCleanup.delete(name)
  info.binding = undefined
  const model = getModel(name)
  if (!model || typeof model !== 'object' || typeof info.path !== 'string')
    return
  let binding: unknown
  if (model instanceof ODataModel)
    binding = model.bindContext(info.path, (info.parameters as ODataContextParameters | undefined) ?? {}, getBindingContext(name) as ODataContext | undefined)
  else if ('bindContext' in model && typeof model.bindContext === 'function')
    binding = (model.bindContext as (path: string, context?: unknown, parameters?: Record<string, unknown>) => unknown).call(model, info.path, getBindingContext(name), (info.parameters as Record<string, unknown> | undefined) ?? info)
  else if ('getContext' in model && typeof model.getContext === 'function')
    binding = (model.getContext as (path: string) => unknown).call(model, info.path)
  info.binding = binding
  const managedBinding = binding as { getBoundContext?: () => unknown, getContext?: () => unknown, attachChange?: (handler: () => void) => unknown, detachChange?: (handler: () => void) => unknown, destroy?: () => void } | undefined
  const apply = () => {
    const context = managedBinding?.getBoundContext ? managedBinding.getBoundContext() : managedBinding?.getContext ? managedBinding.getContext() : binding
    if (context !== undefined) {
      const changed = getBindingContext(name) !== context
      bindingContexts.set(name, toRaw(context))
      hiddenContextNames.delete(name)
      if (changed)
        fireEvent('modelContextChange')
      updateBoundProperties(name)
      if (changed && !updatingBindings)
        rebindItems(name)
    }
  }
  managedBinding?.attachChange?.(apply)
  objectBindingCleanup.set(name, () => {
    managedBinding?.detachChange?.(apply)
    managedBinding?.destroy?.()
  })
  apply()
  if (binding instanceof ODataContextBinding)
    void binding.refresh().catch(() => undefined)
}
function updateBoundProperties(modelName?: string) {
  for (const [name, info] of bindingInfos) {
    if (name === 'items')
      continue
    if (modelName !== undefined && info.model !== modelName)
      continue
    refreshPropertyBinding(name, info)
  }
}
let updatingBindings = false
function updateBindings(updateAll = false, modelName?: string) {
  if (updatingBindings)
    return api
  updatingBindings = true
  try {
    for (const [name, info] of objectBindingInfos) {
      if (modelName !== undefined && name !== modelName)
        continue
      refreshObjectBinding(name, info)
    }
    updateBoundProperties(modelName)
  }
  finally {
    updatingBindings = false
  }
  if (updateAll)
    rebindItems(modelName)
  return api
}

function refreshDataState() {
  return api
}
function bindContext(info: string | Record<string, unknown>) {
  return bindObject(info)
}
function unbindContext(name?: string) {
  return unbindObject(name)
}
function getOriginInfo() {
  return null
}
function getInterface() {
  return api
}
function findAggregatedObjects(recursive = false, condition?: (child: unknown) => boolean) {
  const children = [...items.value, ...dependents.value, ...customData.value, ...dragDropConfig.value, headerButton.value, tooltipValue.value, layoutData.value].filter(value => value != null)
  const result: unknown[] = []
  for (const child of children) {
    if (!condition || condition(child))
      result.push(child)
    if (recursive && child && typeof child === 'object' && 'findAggregatedObjects' in child && typeof child.findAggregatedObjects === 'function')
      result.push(...(child.findAggregatedObjects as (recursive: boolean, condition?: (child: unknown) => boolean) => unknown[])(true, condition))
  }
  return result
}
function findElements(recursive = false, condition?: (child: unknown) => boolean) {
  return findAggregatedObjects(recursive, condition)
}
function getControlsByFieldGroupId(ids?: string | string[]) {
  return findAggregatedObjects(true, child => Boolean(child && typeof child === 'object' && 'checkFieldGroupIds' in child && typeof child.checkFieldGroupIds === 'function' && (child.checkFieldGroupIds as (value?: string | string[]) => boolean)(ids)))
}
function bindAggregation(name: string, info: string | Ui5MessageItemBindingInfo) {
  const aggregation = ui5MessageViewMetadata.getAggregation(name)
  if (!aggregation)
    throw new Error(`Aggregation "${name}" does not exist in sap.m.MessageView`)
  if (!aggregation.multiple)
    throw new Error(`Aggregation "${name}" cannot be bound because it is single-valued`)
  const binding: Record<string, unknown> = normalizeBindingPath(typeof info === 'string' ? { path: info } : { ...info })
  if (typeof binding.path !== 'string')
    throw new TypeError('Aggregation binding requires a path')
  if (bindingInfos.has(name))
    unbindAggregation(name)
  bindingInfos.set(name, binding)
  const model = getModel(binding.model as string | undefined)
  const context = getBindingContext(binding.model as string | undefined)
  if (model && typeof model === 'object' && 'bindList' in model && typeof model.bindList === 'function') {
    interface ItemContext { getObject?: () => unknown, getProperty?: (path: string) => unknown }
    interface ListHandle { getContexts?: () => ItemContext[], attachChange?: (handler: () => void) => void, detachChange?: (handler: () => void) => void, destroy?: () => void }
    const path = String(binding.path)
    const parentPath = context && typeof context === 'object' && 'getPath' in context && typeof context.getPath === 'function' ? String(context.getPath()) : undefined
    if (model instanceof ODataModel && !path.startsWith('/') && !parentPath)
      return api
    const resolvedPath = path.startsWith('/') || !parentPath ? path : `${parentPath.replace(/\/$/, '')}/${path}`
    const listBinding: ListHandle | ODataListBinding = model instanceof ODataModel
      ? model.bindList(resolvedPath, (binding.parameters as ODataListParameters | undefined) ?? {})
      : (model.bindList as (...args: unknown[]) => ListHandle).call(model, path, context, binding.sorter, binding.filters, binding.parameters)
    binding.binding = listBinding
    const updateItems = () => {
      if (bindingInfos.get(name) !== binding)
        return
      const contexts = listBinding instanceof ODataListBinding ? listBinding.contexts.value.filter((entry): entry is ODataContext => Boolean(entry)) : listBinding.getContexts?.() ?? []
      const values = contexts.map((entry, index) => {
        const itemId = `${id}-item-${index}`
        if (typeof binding.factory === 'function')
          return binding.factory(itemId, entry) as Ui5MessageViewItem
        if (binding.template && typeof binding.template === 'object') {
          const template = binding.template as Record<string, unknown> & { clone?: (suffix?: string) => unknown, bindProperty?: (name: string, info: unknown) => unknown, getBindingInfo?: (name: string) => unknown, setModel?: (model: unknown, name?: string) => unknown, setBindingContext?: (context: unknown, name?: string) => unknown, getMetadata?: () => { getAllProperties?: () => Record<string, unknown> } }
          if (typeof template.clone === 'function') {
            const clone = template.clone(String(index)) as Ui5MessageViewItem
            clone.setModel?.(model, binding.model as string | undefined)
            clone.setBindingContext?.(entry, binding.model as string | undefined)
            const cloneBindingInfo = clone as Ui5MessageViewItem & { getBindingInfo?: (name: string) => unknown }
            for (const property of Object.keys(template.getMetadata?.().getAllProperties?.() ?? {})) {
              const propertyBinding = template.getBindingInfo?.(property)
              if (propertyBinding && !cloneBindingInfo.getBindingInfo?.(property))
                clone.bindProperty?.(property, propertyBinding)
            }
            return clone
          }
          const raw = entry.getObject?.()
          const bound: Record<string, unknown> = raw && typeof raw === 'object' ? { ...raw as Record<string, unknown> } : { id: itemId }
          for (const [property, info] of Object.entries(template)) {
            if (info && typeof info === 'object' && 'path' in info) {
              const path = String((info as { path: unknown }).path)
              const modelPath = path.includes('>') ? path.slice(path.indexOf('>') + 1) : path
              bound[property] = entry.getProperty?.(modelPath)
            }
          }
          bound.id = typeof bound.id === 'string' ? bound.id : itemId
          return bound as unknown as Ui5MessageViewItem
        }
        const value = entry.getObject?.()
        if (aggregationManagedObject(value))
          return value as Ui5MessageViewItem
        if (value && typeof value === 'object')
          return { ...value as Ui5MessageViewItem, id: typeof (value as { id?: unknown }).id === 'string' ? (value as { id: string }).id : itemId }
        return value as Ui5MessageViewItem
      }).filter((item): item is Ui5MessageViewItem => Boolean(item))
      setItems(values ?? [])
    }
    listBinding.attachChange?.(updateItems)
    aggregationBindingCleanup.set(name, () => {
      listBinding.detachChange?.(updateItems)
      listBinding.destroy?.()
    })
    updateItems()
    if (listBinding instanceof ODataListBinding) {
      const sorters = binding.sorter == null ? [] : Array.isArray(binding.sorter) ? binding.sorter : [binding.sorter]
      const request = sorters.length || binding.filters !== undefined
        ? listBinding.applyQuery(sorters, binding.filters as Parameters<ODataListBinding['applyQuery']>[1])
        : listBinding.requestContexts(0, Number((binding.parameters as Record<string, unknown> | undefined)?.$top ?? 100))
      void request.then(updateItems).catch(() => undefined)
    }
  }
  return api
}
function bindItems(info: string | Ui5MessageItemBindingInfo) {
  return bindAggregation('items', info)
}
function unbindAggregation(name: string, suppressReset = false) {
  aggregationBindingCleanup.get(name)?.()
  aggregationBindingCleanup.delete(name)
  bindingInfos.delete(name)
  if (!suppressReset) {
    const meta = ui5MessageViewMetadata.getAggregation(name)
    if (meta?.multiple)
      removeAllAggregation(name)
  }
  return api
}
function unbindItems(suppressReset = false) {
  return unbindAggregation('items', suppressReset)
}
function resetProperty(name: string) {
  const defaults = ui5MessageViewMetadata.getPropertyDefaults()
  if (!Object.hasOwn(defaults, name))
    throw new Error(`Property "${name}" does not exist in sap.m.MessageView`)
  setProperty(name, defaults[name], true)
  explicitProperties.delete(name)
  return api
}
function isPropertyInitial(name: string) {
  const defaults = ui5MessageViewMetadata.getPropertyDefaults()
  if (!Object.hasOwn(defaults, name))
    throw new Error(`Property "${name}" does not exist in sap.m.MessageView`)
  return !explicitProperties.has(name) && !isBound(name)
}
function prop(name: string): unknown
function prop(name: string, value: unknown): Ui5MessageViewPublicApi
function prop(name: string, value?: unknown): unknown {
  return arguments.length === 1 ? getProperty(name) : setProperty(name, value)
}
function setManagedChildParent(value: unknown, parent: unknown | null, aggregationName: string) {
  if (!value || typeof value !== 'object')
    return
  const child = toRaw(value) as { getParent?: () => unknown, setParent?: (parent: unknown, aggregationName?: string, suppressInvalidate?: boolean) => unknown }
  const currentParent = child.getParent?.()
  if (parent && currentParent && currentParent !== parent)
    throw new Error(`${aggregationName} already belongs to another parent`)
  if (!parent && currentParent !== api)
    return
  child.setParent?.(parent, parent ? aggregationName : undefined, true)
}
function collection(name: string) {
  if (name === 'items')
    return items.value
  if (name === 'dependents')
    return dependents.value
  if (name === 'customData')
    return customData.value
  if (name === 'dragDropConfig')
    return dragDropConfig.value
  throw new Error(`Aggregation "${name}" does not exist in sap.m.MessageView`)
}
function setSingleAggregation(name: string, value: unknown) {
  if (name === 'tooltip')
    return setTooltip(value as Ui5ElementTooltip)
  if (name === 'layoutData')
    return setLayoutData(value)
  if (name === 'headerButton') {
    return setHeaderButton(value)
  }
  throw new Error(`Aggregation "${name}" is not a single aggregation in sap.m.MessageView`)
}
function addAggregation(name: string, value: unknown, _suppressInvalidate = false) {
  if (!['items', 'dependents', 'customData', 'dragDropConfig'].includes(name))
    return setSingleAggregation(name, value)
  return insertAggregation(name, value, collection(name).length)
}
function aggregationManagedObject(value: unknown) {
  return Boolean(value && typeof value === 'object' && (('getMetadata' in value && typeof value.getMetadata === 'function') || ('getId' in value && typeof value.getId === 'function')))
}
function messageItemId(value: Ui5MessageViewItem) {
  const item = toRaw(value)
  return typeof item.getId === 'function' ? item.getId() : item.id
}
function configureMessageItem(item: Ui5MessageViewItem, parent: unknown | null) {
  if (!aggregationManagedObject(item))
    return
  const managed = item as Ui5MessageViewItem & { getType?: () => string, setType?: (type: string) => unknown }
  if (parent && managed.setParent)
    setManagedChildParent(managed, parent, 'items')
  else if (!parent)
    managed._updateProperties?.(() => {})
  if (managed.getMetadata?.().getName() === 'sap.m.MessageItem' && managed.getType?.() === 'None' && managed.setType)
    managed.setType('Information')
  const synchronize = () => {
    if (managed.getParent?.() !== api || !items.value.some(existing => toRaw(existing) === toRaw(managed)))
      return
    const link = managed.getLink?.() as { getText?: () => string } | null | undefined
    Object.assign(toRaw(managed), {
      id: messageItemId(managed),
      type: managed.getType?.(),
      title: managed.getTitle?.(),
      subtitle: managed.getSubtitle?.(),
      description: managed.getDescription?.(),
      markupDescription: managed.getMarkupDescription?.(),
      longtextUrl: managed.getLongtextUrl?.(),
      counter: managed.getCounter?.(),
      groupName: managed.getGroupName?.(),
      activeTitle: managed.getActiveTitle?.(),
      link,
      linkText: link?.getText?.(),
    })
    items.value = [...items.value]
  }
  synchronize()
  managed._updateProperties?.(() => {
    queueMicrotask(synchronize)
  })
}
function insertAggregation(name: string, value: unknown, index: number, _suppressInvalidate = false) {
  const values = collection(name)
  if (values.some(entry => toRaw(entry) === toRaw(value)))
    return api
  if (name === 'items')
    configureMessageItem(value as Ui5MessageViewItem, api)
  else if (name === 'dependents' || name === 'customData' || name === 'dragDropConfig')
    setManagedChildParent(value, api, name)
  const boundedIndex = Math.max(0, Math.min(values.length, index))
  if (name === 'items') {
    insertItem(value as Ui5MessageViewItem, boundedIndex)
  }
  else {
    values.splice(boundedIndex, 0, toRaw(value))
    if (name === 'customData')
      customData.value = [...customData.value]
  }
  return api
}
function removeAggregation(name: string, value: unknown, suppressInvalidate = false) {
  if (['tooltip', 'layoutData', 'headerButton'].includes(name)) {
    const current = name === 'tooltip' ? tooltipValue.value : name === 'layoutData' ? layoutData.value : headerButton.value
    const matches = typeof value === 'number' ? value === 0 && current !== null : toRaw(value) === current
    if (!matches)
      return null
    if (current && typeof current === 'object')
      setManagedChildParent(current, null, name)
    if (name === 'tooltip')
      setTooltip(null)
    else if (name === 'layoutData')
      setLayoutData(null)
    else api.setHeaderButton(null)
    return current
  }
  const values = collection(name)
  const index = typeof value === 'number' ? value : values.indexOf(toRaw(value))
  if (index < 0 || index >= values.length)
    return null
  if (name === 'items')
    return removeItem(index)
  const [removed] = values.splice(index, 1)
  if (name === 'customData')
    customData.value = [...customData.value]
  if (name === 'customData') {
    const key = readCustomData(removed)?.key
    if (key)
      customDataWriteToDom.delete(key)
  }
  setManagedChildParent(removed, null, name)
  if (!suppressInvalidate && name === 'dependents')
    return removed
  return removed
}
function removeAllAggregation(name: string, suppressInvalidate = false) {
  if (['tooltip', 'layoutData', 'headerButton'].includes(name)) {
    const removed = removeAggregation(name, 0, suppressInvalidate)
    return removed === null ? [] : [removed]
  }
  const values = collection(name)
  if (name === 'items')
    return removeAllItems()
  const removed = [...values]
  values.splice(0)
  if (name === 'customData') {
    customDataWriteToDom.clear()
    customData.value = []
  }
  removed.forEach(value => setManagedChildParent(value, null, name))
  return removed
}
function indexOfAggregation(name: string, value: unknown) {
  if (['tooltip', 'layoutData', 'headerButton'].includes(name)) {
    const current = name === 'tooltip' ? tooltipValue.value : name === 'layoutData' ? layoutData.value : headerButton.value
    return Object.is(current, toRaw(value)) ? 0 : -2
  }
  return collection(name).indexOf(toRaw(value))
}
function setTooltip(value: Ui5ElementTooltip) {
  const next = toRaw(value ?? null) as Ui5ElementTooltip
  if (Object.is(tooltipValue.value, next))
    return api
  if (next && typeof next !== 'string')
    setManagedChildParent(next, api, 'tooltip')
  const previous = tooltipValue.value
  if (previous && typeof previous !== 'string')
    setManagedChildParent(previous, null, 'tooltip')
  tooltipValue.value = next
  emit('update:tooltip', next)
  return api
}
function setLayoutData(value: unknown) {
  const next = toRaw(value ?? null)
  if (Object.is(layoutData.value, next))
    return api
  if (next && typeof next === 'object')
    setManagedChildParent(next, api, 'layoutData')
  if (layoutData.value && typeof layoutData.value === 'object')
    setManagedChildParent(layoutData.value, null, 'layoutData')
  layoutData.value = next
  emit('update:layoutData', next)
  return api
}
function setParent(parent: unknown | null, _aggregationName?: string) {
  if (parent === api || (parent && managedParent && managedParent !== parent))
    throw new Error('sap.m.MessageView already has a parent')
  managedParent = parent
  return api
}
function setBlocked(value: boolean) {
  if (Boolean(value) === controlValues.value.blocked)
    return api
  setProperty('blocked', value, true)
  if (value && controlBusy.value)
    busyIndicatorVisible.value = true
  else if (!value && controlBusy.value)
    updateBusyState(true)
  else busyIndicatorVisible.value = false
  return api
}
function updateBusyState(busy: boolean) {
  clearTimeout(busyTimer.value)
  busyTimer.value = undefined
  if (!busy) {
    busyIndicatorVisible.value = false
    return
  }
  const delay = controlValues.value.busyIndicatorDelay
  if (controlValues.value.blocked) {
    busyIndicatorVisible.value = true
    return
  }
  if (delay <= 0) {
    busyIndicatorVisible.value = true
    return
  }
  busyIndicatorVisible.value = false
  busyTimer.value = setTimeout(() => {
    if (controlBusy.value)
      busyIndicatorVisible.value = true
    busyTimer.value = undefined
  }, delay)
}
function setBusy(value: boolean) {
  if (Boolean(value) === controlBusy.value)
    return api
  setProperty('busy', value)
  return api
}
function setBusyIndicatorDelay(value: number) {
  setProperty('busyIndicatorDelay', value)
  return api
}
function getParent() {
  return managedParent
}
function getRenderer() {
  return null
}
function getUIArea() {
  return null
}
function isActive() {
  return root.value?.isConnected ?? false
}
function rerender() {
  return api
}
function invalidate() {
  return api
}
function allowTextSelection(allow = true) {
  textSelectionAllowed.value = allow
  return api
}
function placeAt(..._args: unknown[]) {
  return api
}
function getIdForLabel() {
  return id
}
function isFocusable() {
  return controlVisible.value && Boolean(root.value)
}
function getFocusDomRef() {
  return isFocusable() ? root.value : null
}
function getAggregation(name: string) {
  if (name === 'tooltip')
    return tooltipValue.value
  if (name === 'layoutData')
    return layoutData.value
  if (name === 'headerButton')
    return headerButton.value
  if (name === 'dependents')
    return [...dependents.value]
  if (name === 'customData')
    return [...customData.value]
  if (name === 'dragDropConfig')
    return [...dragDropConfig.value]
  if (name === 'items')
    return getItems()
  if (name === '_navContainer')
    return null
  throw new Error(`Aggregation "${name}" does not exist in sap.m.MessageView`)
}
function setFieldHelpDisplay(value: string | { getId: () => string } | null) {
  fieldHelpDisplay.value = value == null ? null : typeof value === 'string' ? value : value.getId()
  return api
}
function getCustomData() {
  return [...customData.value]
}
function getDragDropConfig() {
  return [...dragDropConfig.value]
}
function addDragDropConfig(value: unknown) {
  return addAggregation('dragDropConfig', value)
}
function insertDragDropConfig(value: unknown, index: number) {
  return insertAggregation('dragDropConfig', value, index)
}
function removeDragDropConfig(value: number | unknown) {
  return removeAggregation('dragDropConfig', value)
}
function removeAllDragDropConfig() {
  return removeAllAggregation('dragDropConfig')
}
function destroyCustomData() {
  return destroyCollection('customData')
}
function destroyDragDropConfig() {
  return destroyCollection('dragDropConfig')
}
function destroyTooltip() {
  return destroyAggregation('tooltip')
}
function destroyLayoutData() {
  return destroyAggregation('layoutData')
}
function addEventDelegate(delegate: unknown, listener?: unknown) {
  if (!delegate || (typeof delegate !== 'object' && typeof delegate !== 'function'))
    throw new TypeError('Event delegate must be an object')
  if (!delegateRegistry.some(entry => entry.delegate === delegate))
    delegateRegistry.push({ delegate, listener })
  return api
}
function removeEventDelegate(delegate: unknown) {
  const index = delegateRegistry.findIndex(entry => entry.delegate === delegate)
  if (index >= 0)
    delegateRegistry.splice(index, 1)
  return api
}
function attachBrowserEvent(eventType: string, handler: EventListener, listener?: unknown) {
  if (typeof handler !== 'function')
    throw new TypeError('Browser event handler must be a function')
  if (!eventType)
    throw new TypeError('Browser event type must not be empty')
  if (browserEventRegistry.some(entry => entry.eventType === eventType && entry.originalHandler === handler && entry.listener === listener))
    return api
  const element = root.value
  const bound = listener ? handler.bind(listener) : handler
  if (element)
    element.addEventListener(eventType, bound)
  browserEventRegistry.push({ element, eventType, handler: bound, originalHandler: handler, listener })
  return api
}
function detachBrowserEvent(eventType: string, handler?: EventListener, listener?: unknown) {
  for (const entry of [...browserEventRegistry]) {
    if (entry.eventType !== eventType || (handler && (entry.originalHandler !== handler || (listener !== undefined && entry.listener !== listener))))
      continue
    entry.element?.removeEventListener(entry.eventType, entry.handler)
    browserEventRegistry.splice(browserEventRegistry.indexOf(entry), 1)
  }
  return api
}
function addAssociation(name: string, value: string | { getId: () => string }) {
  const meta = ui5MessageViewMetadata.getAssociation(name)
  if (!meta)
    throw new Error(`Association "${name}" does not exist in sap.m.MessageView`)
  const current = ariaAssociations.get(name) ?? []
  const idValue = typeof value === 'string' ? value : value.getId()
  if (meta.multiple) {
    if (!current.includes(idValue))
      current.push(idValue)
  }
  else {
    current.splice(0, current.length, idValue)
  }
  ariaAssociations.set(name, current)
  return api
}
function getAssociation(name: string) {
  if (!ui5MessageViewMetadata.getAssociation(name))
    throw new Error(`Association "${name}" does not exist in sap.m.MessageView`)
  const values = ariaAssociations.get(name) ?? []
  return ui5MessageViewMetadata.getAssociation(name)?.multiple ? [...values] : values[0] ?? null
}
function removeAssociation(name: string, value: number | string | { getId: () => string }) {
  const meta = ui5MessageViewMetadata.getAssociation(name)
  if (!meta)
    throw new Error(`Association "${name}" does not exist in sap.m.MessageView`)
  const values = ariaAssociations.get(name) ?? []
  let removed: string | undefined
  if (typeof value === 'number')
    removed = values.splice(value, 1)[0]
  else
    removed = values.splice(values.indexOf(typeof value === 'string' ? value : value.getId()), 1)[0]
  if (!meta.multiple)
    values.length = 0
  ariaAssociations.set(name, values)
  return removed ?? null
}
function removeAllAssociation(name: string) {
  const meta = ui5MessageViewMetadata.getAssociation(name)
  if (!meta)
    throw new Error(`Association "${name}" does not exist in sap.m.MessageView`)
  const removed = ariaAssociations.get(name) ?? []
  ariaAssociations.set(name, [])
  return [...removed]
}
function setAssociation(name: string, value: string | { getId: () => string } | null) {
  const meta = ui5MessageViewMetadata.getAssociation(name)
  if (!meta)
    throw new Error(`Association "${name}" does not exist in sap.m.MessageView`)
  ariaAssociations.set(name, value == null ? [] : [typeof value === 'string' ? value : value.getId()])
  return api
}
function getFieldHelpDisplay() {
  const idValue = fieldHelpDisplay.value
  if (!idValue)
    return null
  const registry = typeof globalThis === 'object' ? (globalThis as typeof globalThis & { ElementRegistry?: { get?: (id: string) => unknown } }).ElementRegistry : undefined
  return registry?.get?.(idValue) ?? idValue
}
function getHeaderButton() {
  return headerButton.value
}
function setHeaderButton(value: unknown | null) {
  const previous = headerButton.value
  if (previous && previous !== value)
    setManagedChildParent(previous, null, 'headerButton')
  if (value)
    setManagedChildParent(value, api, 'headerButton')
  headerButton.value = value
  return api
}
function destroyHeaderButton() {
  const current = headerButton.value
  setHeaderButton(null)
  if (current && typeof current === 'object' && 'destroy' in current && typeof current.destroy === 'function')
    current.destroy()
  return api
}
function insertDependent(value: unknown, index: number) {
  const child = toRaw(value)
  if (dependents.value.includes(child))
    return api
  setManagedChildParent(child, api, 'dependents')
  dependents.value.splice(Math.max(0, Math.min(index, dependents.value.length)), 0, child)
  return api
}
function indexOfDependent(value: unknown) {
  return dependents.value.indexOf(toRaw(value))
}
function addDependent(value: unknown) {
  return insertDependent(value, dependents.value.length)
}
function addCustomData(value: unknown) {
  return addAggregation('customData', value)
}
function insertCustomData(value: unknown, index: number) {
  return insertAggregation('customData', value, index)
}
function indexOfCustomData(value: unknown) {
  return customData.value.findIndex(entry => toRaw(entry) === toRaw(value))
}
function removeCustomData(value: number | unknown) {
  return removeAggregation('customData', value)
}
function removeAllCustomData() {
  return removeAllAggregation('customData')
}
function removeDependent(value: number | unknown) {
  const index = typeof value === 'number' ? value : dependents.value.indexOf(toRaw(value))
  if (index < 0 || index >= dependents.value.length)
    return null
  const [removed] = dependents.value.splice(index, 1)
  setManagedChildParent(removed, null, 'dependents')
  return removed
}
function removeAllDependents() {
  const removed = [...dependents.value]
  dependents.value = []
  removed.forEach(child => setManagedChildParent(child, null, 'dependents'))
  return removed
}
function destroyDependents() {
  removeAllDependents().forEach((child) => {
    if (child && typeof child === 'object' && 'destroy' in child && typeof child.destroy === 'function')
      child.destroy()
  })
  return api
}
function destroyAggregation(name: string) {
  if (name === 'items')
    return destroyItems()
  if (name === 'dependents' || name === 'customData' || name === 'dragDropConfig')
    return destroyCollection(name)
  if (name === 'headerButton') {
    const current = headerButton.value
    api.setHeaderButton(null)
    if (current && typeof current === 'object' && 'destroy' in current && typeof current.destroy === 'function')
      current.destroy()
    return api
  }
  const current = name === 'tooltip' ? tooltipValue.value : name === 'layoutData' ? layoutData.value : undefined
  if (name !== 'tooltip' && name !== 'layoutData')
    throw new Error(`Aggregation "${name}" does not exist in sap.m.MessageView`)
  if (name === 'tooltip')
    setTooltip(null)
  else
    setLayoutData(null)
  if (current && typeof current === 'object' && 'destroy' in current && typeof current.destroy === 'function')
    current.destroy()
  return api
}
function destroyCollection(name: 'dependents' | 'customData' | 'dragDropConfig') {
  removeAllAggregation(name).forEach((child) => {
    if (child && typeof child === 'object' && 'destroy' in child && typeof child.destroy === 'function')
      child.destroy()
  })
  return api
}
function setAggregation(name: string, value: unknown) {
  if (['tooltip', 'layoutData', 'headerButton'].includes(name))
    return setSingleAggregation(name, value)
  if (name === 'dependents' || name === 'customData' || name === 'dragDropConfig') {
    removeAllAggregation(name)
    for (const [index, child] of (value as unknown[] ?? []).entries()) insertAggregation(name, child, index)
    return api
  }
  if (name === 'items') {
    const next = value == null ? [] : value as Ui5MessageViewItem[]
    return setItems(next)
  }
  throw new Error(`Aggregation "${name}" does not exist in sap.m.MessageView`)
}
function removeAllItems() {
  const removed = [...items.value]
  removed.forEach(item => configureMessageItem(item, null))
  removed.forEach(item => setManagedChildParent(item, null, 'items'))
  items.value = []
  selectedId.value = null
  page.value = 'list'
  if (!destroyed) {
    emit('update:items', [])
    emit('update:selectedItemId', null)
  }
  return removed
}
function destroy() {
  if (destroyed)
    return api
  destroyed = true
  clearTimeout(busyTimer.value)
  busyTimer.value = undefined
  for (const entry of browserEventRegistry)
    entry.element?.removeEventListener(entry.eventType, entry.handler)
  browserEventRegistry.length = 0
  browserEventRegistry.splice(0)
  delegateRegistry.splice(0)
  for (const name of [...eventListeners.keys()]) eventListeners.set(name, [])
  models.clear()
  hiddenModelNames.clear()
  hiddenContextNames.clear()
  bindingContexts.clear()
  bindingInfos.clear()
  objectBindingInfos.clear()
  for (const cleanup of aggregationBindingCleanup.values()) cleanup()
  aggregationBindingCleanup.clear()
  for (const cleanup of propertyBindingCleanup.values()) cleanup()
  propertyBindingCleanup.clear()
  for (const cleanup of objectBindingCleanup.values()) cleanup()
  objectBindingCleanup.clear()
  validateFieldGroupListeners.splice(0)
  destroyItems()
  destroyDependents()
  destroyAggregation('customData')
  destroyCollection('dragDropConfig')
  destroyHeaderButton()
  destroyAggregation('tooltip')
  destroyAggregation('layoutData')
  headerButton.value = null
  tooltipValue.value = null
  layoutData.value = null
  managedParent = null
  return api
}
function applySettings(settings: Record<string, unknown>) {
  for (const [name, value] of Object.entries(ui5MessageViewMetadata.removeUnknownSettings(settings) ?? {})) {
    if (ui5MessageViewMetadata.getProperty(name)) {
      setProperty(name, value)
    }
    else if (ui5MessageViewMetadata.getAggregation(name)?.multiple) {
      setAggregation(name, value)
    }
    else if (ui5MessageViewMetadata.getAggregation(name)) {
      setAggregation(name, value)
    }
    else if (ui5MessageViewMetadata.getAssociation(name)) {
      setAssociation(name, value as string)
    }
    else if (ui5MessageViewMetadata.getEvent(name) && typeof value === 'function') {
      attachEvent(name, [value])
    }
    else if (name === 'models' && value && typeof value === 'object') {
      for (const [modelName, model] of Object.entries(value as Record<string, unknown>))
        setModel(model, modelName === 'undefined' ? undefined : modelName)
    }
    else if (name === 'bindingContexts' && value && typeof value === 'object') {
      for (const [modelName, context] of Object.entries(value as Record<string, unknown>))
        setBindingContext(context, modelName === 'undefined' ? undefined : modelName)
    }
    else if (name === 'objectBindings' && value && typeof value === 'object') {
      for (const [modelName, binding] of Object.entries(value as Record<string, Record<string, unknown>>))
        bindObject({ ...binding, model: modelName === 'undefined' ? undefined : modelName })
    }
  }
  return api
}
function checkFieldGroupIds(ids?: string | string[]) {
  if (ids === undefined)
    return controlValues.value.fieldGroupIds.length > 0
  const expected = typeof ids === 'string' ? (ids ? ids.split(',') : []) : ids
  return Array.isArray(expected) && expected.every(field => controlValues.value.fieldGroupIds.includes(field))
}
function fireValidateFieldGroup(parameters: { fieldGroupIds: string[] }) {
  const event = makeEvent('validateFieldGroup', parameters)
  for (const entry of [...validateFieldGroupListeners]) entry.handler.call(entry.listener, event, entry.data)
  emitEvent(event)
  return api
}
function attachValidateFieldGroup(...args: [Ui5MessageViewEventHandler, unknown?] | [unknown, Ui5MessageViewEventHandler, unknown?]) {
  const [dataOrHandler, handlerOrListener, listener] = args
  const handler = typeof dataOrHandler === 'function' ? dataOrHandler as Ui5MessageViewEventHandler : handlerOrListener as Ui5MessageViewEventHandler
  const data = typeof dataOrHandler === 'function' ? undefined : dataOrHandler
  const context = (typeof dataOrHandler === 'function' ? handlerOrListener : listener) ?? api
  if (!validateFieldGroupListeners.some(item => item.handler === handler && item.listener === context))
    validateFieldGroupListeners.push({ handler, listener: context, data })
  return api
}
function detachValidateFieldGroup(handler: Ui5MessageViewEventHandler) {
  const index = validateFieldGroupListeners.findIndex(item => item.handler === handler)
  if (index >= 0)
    validateFieldGroupListeners.splice(index, 1)
  return api
}
watch(() => [selectedItem.value?.id, selectedItem.value?.description, selectedItem.value?.markupDescription], async () => {
  await nextTick()
  validateMarkupLinks()
}, { flush: 'post' })
watch(() => [page.value, selectedId.value, loadingDescription.value, language.value], () => {
  const item = selectedItem.value
  detailAnnouncement.value = page.value === 'details' && item && !loadingDescription.value && !item.activeTitle
    ? `${getListItemBaseMessage(language.value, `LIST_ITEM_STATE_${normalizedMessageType(item).toUpperCase()}` as 'LIST_ITEM_STATE_ERROR')} ${item.title || ''} Additional information available via reading keys`
    : ''
}, { immediate: true, flush: 'post' })
function hasDetails(item: Ui5MessageViewItem) {
  return Boolean(item.getDescription?.() || item.getMarkupDescription?.() || item.getLongtextUrl?.() || item.description || item.markupDescription || item.longtextUrl)
}
function loadLongtext(item: Ui5MessageViewItem): boolean {
  const longtextUrl = item.getLongtextUrl?.() ?? item.longtextUrl
  const handler = asyncDescriptionHandler.value
  if (!longtextUrl || typeof handler !== 'function')
    return false

  loadingDescription.value = true
  if (item.setMarkupDescription)
    item.setMarkupDescription(true)
  else
    item.markupDescription = true

  void new Promise<void>((resolve, reject) => {
    handler({ item, promise: { resolve, reject } })
  }).catch(() => undefined).finally(() => {
    loadingDescription.value = false
    fireEvent('longtextLoaded', { item })
  })
  return true
}
function validateMarkupLinks() {
  const handler = asyncURLHandler.value
  if (!handler || !selectedItem.value?.markupDescription || !markupDescriptionRoot.value)
    return

  const links = markupDescriptionRoot.value.querySelectorAll<HTMLAnchorElement>('a[href]')
  for (const link of links) {
    if (link.dataset.sapUrlValidationId)
      continue
    const id = ++nextUrlValidationId
    link.dataset.sapUrlValidationId = String(id)
    link.classList.add('sapMMsgViewItemDisabledLink', 'sapMMsgViewItemPendingLink', 'sapMLnk')
    link.target = '_blank'
    const href = link.getAttribute('href') ?? ''
    void new Promise<import('./ui5MessageView').Ui5MessageViewUrlValidationResult>((resolve, reject) => {
      setTimeout(handler, 0, { url: href, id, promise: { resolve, reject } })
    }).then((result) => {
      const validatedLink = [...(markupDescriptionRoot.value?.querySelectorAll<HTMLAnchorElement>('a[data-sap-url-validation-id]') ?? [])]
        .find(candidate => candidate.dataset.sapUrlValidationId === String(result.id))
      if (!validatedLink)
        return
      validatedLink.classList.remove('sapMMsgViewItemPendingLink')
      validatedLink.classList.toggle('sapMMsgViewItemDisabledLink', !result.allowed)
      fireEvent('urlValidated')
    }).catch(() => undefined)
  }
}
function preventUnavailableMarkupLink(event: MouseEvent) {
  const target = event.target
  if (!(target instanceof Element))
    return
  const link = target.closest('a')
  if (link?.classList.contains('sapMMsgViewItemDisabledLink') || link?.classList.contains('sapMMsgViewItemPendingLink'))
    event.preventDefault()
}
function makeEvent(type: Ui5MessageViewEvent['type'], parameters: Record<string, unknown> = {}): Ui5MessageViewEvent {
  const payload = Object.freeze(parameters)
  let defaultPrevented = false
  let propagationStopped = false
  const event: Ui5MessageViewEvent = {
    type,
    target: api,
    parameters: payload,
    getId: () => type,
    getSource: () => api,
    getParameters: () => payload,
    getParameter: name => payload[name],
    preventDefault: () => { defaultPrevented = true },
    cancelBubble: () => { propagationStopped = true },
    isDefaultPrevented: () => defaultPrevented,
    isPropagationStopped: () => propagationStopped,
  }
  const listeners = eventListeners.get(type) ?? []
  for (const entry of [...listeners]) {
    entry.handler.call(entry.listener, event, entry.data)
    if (entry.once) {
      const index = listeners.indexOf(entry)
      if (index >= 0)
        listeners.splice(index, 1)
    }
  }
  return event
}
function getEventingParent() {
  const current = managedParent
  if (current && typeof current === 'object' && 'getEventingParent' in current && typeof current.getEventingParent === 'function') {
    const parent = (current.getEventingParent as () => unknown)()
    if (parent)
      return parent
    if ('getParent' in current && typeof current.getParent === 'function')
      return (current.getParent as () => unknown)()
    return null
  }
  return current
}
function emitEvent(event: Ui5MessageViewEvent) {
  switch (event.type) {
    case 'afterOpen': emit('afterOpen', event)
      break
    case 'itemSelect': emit('itemSelect', event)
      break
    case 'listSelect': emit('listSelect', event)
      break
    case 'activeTitlePress': emit('activeTitlePress', event)
      break
    case 'onClose': emit('onClose', event)
      break
    case 'longtextLoaded': emit('longtextLoaded', event)
      break
    case 'urlValidated': emit('urlValidated', event)
      break
    case 'validateFieldGroup': emit('validateFieldGroup', event)
      break
    case 'modelContextChange': emit('modelContextChange', event)
      break
    case 'validationSuccess': emit('validationSuccess', event)
      break
    case 'validationError': emit('validationError', event)
      break
    case 'parseError': emit('parseError', event)
      break
    case 'formatError': emit('formatError', event)
      break
  }
}
function attachEvent(eventId: string, args: unknown[], once = false) {
  const validEvent = (ui5MessageViewMetadata.getAllEvents() as Record<string, unknown>)[eventId]
  if (!validEvent)
    throw new Error(`Event "${eventId}" does not exist in ${ui5MessageViewMetadata.getName()}`)
  const [data, handlerOrListener, optionalListener] = args.length > 1
    ? [args[0], args[1], args[2]]
    : [undefined, args[0], args[1]]
  if (typeof handlerOrListener !== 'function')
    throw new TypeError(`EventProvider.attachEvent: handler for "${eventId}" must be a function`)
  const listeners = eventListeners.get(eventId) ?? []
  const listenerContext = optionalListener ?? api
  if (listeners.some(entry => entry.handler === handlerOrListener && entry.listener === listenerContext))
    return api
  listeners.push({ handler: handlerOrListener as Ui5MessageViewEventHandler, listener: listenerContext, data, once })
  eventListeners.set(eventId, listeners)
  return api
}
function detachEvent(eventId: string, handler: Ui5MessageViewEventHandler, listener?: unknown) {
  const listeners = eventListeners.get(eventId)
  if (listeners)
    eventListeners.set(eventId, listeners.filter(entry => entry.handler !== handler || entry.listener !== (listener ?? api)))
  return api
}
function hasListeners(eventId: string) {
  return Boolean(eventListeners.get(eventId)?.length)
}
function fireEvent(eventId: Ui5MessageViewEventType, parameters?: Record<string, unknown>, allowPreventDefault?: false, enableEventBubbling?: boolean): Ui5MessageViewPublicApi
function fireEvent(eventId: Ui5MessageViewEventType, parameters: Record<string, unknown> | undefined, allowPreventDefault: true, enableEventBubbling?: boolean): boolean
function fireEvent(eventId: Ui5MessageViewEventType, parameters?: Record<string, unknown>, allowPreventDefault?: boolean, enableEventBubbling?: boolean): Ui5MessageViewPublicApi | boolean
function fireEvent(eventId: Ui5MessageViewEventType, parameters: Record<string, unknown> = {}, allowPreventDefault = false, enableEventBubbling = false): Ui5MessageViewPublicApi | boolean {
  if (eventId === 'validateFieldGroup') {
    const event = makeEvent('validateFieldGroup', parameters)
    for (const entry of [...validateFieldGroupListeners]) entry.handler.call(entry.listener, event, entry.data)
    emitEvent(event)
    return allowPreventDefault ? !event.isDefaultPrevented() : api
  }
  const event = makeEvent(eventId, parameters)
  emitEvent(event)
  let parent = enableEventBubbling ? getEventingParent() : null
  while (parent && !event.isPropagationStopped()) {
    if (typeof parent === 'object' && 'fireEvent' in parent && typeof parent.fireEvent === 'function')
      (parent.fireEvent as (id: string, payload: Record<string, unknown>, allowDefault: boolean, bubble: boolean) => unknown)(eventId, parameters, allowPreventDefault, false)
    parent = typeof parent === 'object' && 'getEventingParent' in parent && typeof parent.getEventingParent === 'function'
      ? (parent.getEventingParent as () => unknown)()
      : typeof parent === 'object' && 'getParent' in parent && typeof parent.getParent === 'function'
        ? (parent.getParent as () => unknown)()
        : null
  }
  if (allowPreventDefault)
    return !event.isDefaultPrevented()
  return api
}
function readCustomData(entry: unknown) {
  if (!entry || typeof entry !== 'object')
    return null
  const managed = entry as { key?: unknown, value?: unknown, writeToDom?: unknown, getKey?: () => unknown, getValue?: () => unknown, getWriteToDom?: () => unknown }
  const key = managed.getKey?.() ?? managed.key
  if (typeof key !== 'string')
    return null
  const value = typeof managed.getValue === 'function' ? managed.getValue() : managed.value
  return {
    key,
    value,
    writeToDom: Boolean(managed.getWriteToDom?.() ?? managed.writeToDom ?? customDataWriteToDom.get(key)),
  }
}
function validDomDataKey(key: string) {
  return /^[A-Z_][\w.-]*$/i.test(key) && !key.startsWith('sap-ui')
}
function data(): Record<string, unknown>
function data(key: string): unknown
function data(values: Record<string, unknown> | null): Ui5MessageViewPublicApi
function data(key: string, value: unknown, writeToDom?: boolean): Ui5MessageViewPublicApi
function data(keyOrValues?: string | Record<string, unknown> | null, value?: unknown, writeToDom = false): unknown {
  if (arguments.length > 3)
    throw new TypeError('Element.data accepts at most three arguments')
  if (arguments.length === 3 && typeof writeToDom !== 'boolean')
    throw new TypeError('Element.data writeToDom must be a boolean')
  if (arguments.length === 0)
    return Object.fromEntries(customData.value.map(readCustomData).filter((entry): entry is NonNullable<typeof entry> => entry !== null).map(entry => [entry.key, entry.value]))
  if (arguments.length === 1 && typeof keyOrValues === 'string')
    return customData.value.map(readCustomData).find(entry => entry?.key === keyOrValues)?.value ?? null
  if (arguments.length === 1 && keyOrValues === null) {
    destroyCustomData()
    return api
  }
  if (arguments.length === 1 && typeof keyOrValues === 'object') {
    for (const [key, nextValue] of Object.entries(keyOrValues ?? {})) data(key, nextValue)
    return api
  }
  if (typeof keyOrValues !== 'string')
    throw new TypeError('Element.data expects a key or a map')
  const index = customData.value.findIndex(entry => readCustomData(entry)?.key === keyOrValues)
  if (value === null) {
    if (index >= 0) {
      const removed = removeAggregation('customData', index)
      if (removed && typeof removed === 'object' && 'destroy' in removed && typeof removed.destroy === 'function')
        removed.destroy()
    }
    customDataWriteToDom.delete(keyOrValues)
  }
  else {
    const entry = index < 0 ? undefined : customData.value[index]
    if (entry && typeof entry === 'object') {
      const managed = entry as { value?: unknown, writeToDom?: boolean, setValue?: (value: unknown) => unknown, setWriteToDom?: (write: boolean) => unknown }
      if (managed.setValue)
        managed.setValue(value)
      else
        managed.value = value
      if (managed.setWriteToDom)
        managed.setWriteToDom(writeToDom)
      else
        managed.writeToDom = writeToDom
      customData.value = [...customData.value]
    }
    else {
      addCustomData({ key: keyOrValues, value, writeToDom })
    }
    customDataWriteToDom.set(keyOrValues, writeToDom)
  }
  return api
}
const domDataAttributes = computed(() => Object.fromEntries(customData.value.flatMap((item) => {
  const entry = readCustomData(item)
  if (!entry)
    return []
  if (!entry.writeToDom || typeof entry.value !== 'string' || !validDomDataKey(entry.key))
    return []
  return [[`data-${entry.key}`, entry.value]]
})))
function selectFilter(value: Ui5MessageTypeFilter) {
  filter.value = value
  selectedId.value = null
  page.value = 'list'
  emit('update:messageTypeFilter', value)
  fireEvent('listSelect', { messageTypeFilter: value === 'all' ? '' : value })
}
function selectItem(item: Ui5MessageViewItem) {
  selectedId.value = item.id
  emit('update:selectedItemId', item.id)
  fireEvent('itemSelect', { item, messageTypeFilter: filter.value === 'all' ? '' : filter.value })
  if (hasDetails(item)) {
    page.value = 'details'
    if (!loadLongtext(item))
      fireEvent('longtextLoaded')
  }
}
function navigateBack() {
  page.value = 'list'
  selectedId.value = null
  emit('update:selectedItemId', null)
  return api
}
watch(() => items.value.length, (count, previous) => {
  if (count === 1 && previous !== 1 && page.value !== 'details' && hasDetails(items.value[0]!))
    selectItem(items.value[0]!)
  else if (count === 0)
    navigateBack()
}, { flush: 'post' })
function pressTitle(item: Ui5MessageViewItem) {
  fireEvent('activeTitlePress', { item })
}
function addItem(item: Ui5MessageViewItem) {
  const child = toRaw(item)
  if (items.value.includes(child))
    return api
  items.value = [...items.value, child]
  configureMessageItem(child, api)
  if (!bindingInfos.has('items'))
    emit('update:items', [...items.value])
  return api
}
function insertItem(item: Ui5MessageViewItem, index: number) {
  const child = toRaw(item)
  if (items.value.includes(child))
    return api
  const values = [...items.value]
  values.splice(Math.max(0, Math.min(values.length, index)), 0, child)
  items.value = values
  configureMessageItem(child, api)
  if (!bindingInfos.has('items'))
    emit('update:items', [...items.value])
  return api
}
function removeItem(item: Ui5MessageViewItem | string | number) {
  const index = typeof item === 'number' ? item : items.value.findIndex(entry => messageItemId(entry) === (typeof item === 'string' ? item : messageItemId(toRaw(item))))
  if (index < 0 || index >= items.value.length)
    return null
  const removed = items.value.splice(index, 1)[0] ?? null
  items.value = [...items.value]
  if (removed && aggregationManagedObject(removed)) {
    configureMessageItem(removed, null)
    setManagedChildParent(removed, null, 'items')
  }
  if (removed && messageItemId(removed) === selectedId.value)
    navigateBack()
  if (!bindingInfos.has('items'))
    emit('update:items', [...items.value])
  return removed
}
function setItems(value: Ui5MessageViewItem[]) {
  const nextItems = value.map(item => toRaw(item))
  if (new Set(nextItems).size !== nextItems.length)
    throw new Error('The items aggregation cannot contain the same MessageItem more than once')
  if (items.value.length === nextItems.length && items.value.every((item, index) => item === nextItems[index]))
    return api
  for (const existing of items.value) {
    if (aggregationManagedObject(existing)) {
      configureMessageItem(existing, null)
      setManagedChildParent(existing, null, 'items')
    }
  }
  items.value = nextItems
  items.value.forEach(item => configureMessageItem(item, api))
  if (!items.value.some(item => messageItemId(item) === selectedId.value))
    navigateBack()
  if (!bindingInfos.has('items'))
    emit('update:items', [...items.value])
  return api
}
function indexOfItem(item: Ui5MessageViewItem) {
  return items.value.indexOf(toRaw(item))
}
function destroyItems() {
  removeAllItems().forEach((item) => {
    if (item && typeof item === 'object' && 'destroy' in item && typeof item.destroy === 'function')
      item.destroy()
  })
  return api
}
function fireItemSelect(parameters: { item: Ui5MessageViewItem, messageTypeFilter: Ui5MessageTypeFilter | '' }) {
  fireEvent('itemSelect', parameters)
  return api
}
function fireListSelect(parameters: { messageTypeFilter: Ui5MessageTypeFilter | '' }) {
  fireEvent('listSelect', parameters)
  return api
}
function fireActiveTitlePress(parameters: { item: Ui5MessageViewItem }) {
  fireEvent('activeTitlePress', parameters)
  return api
}
function fireLongtextLoaded() {
  fireEvent('longtextLoaded')
  return api
}
function fireUrlValidated() {
  fireEvent('urlValidated')
  return api
}
function fireOnClose() {
  fireEvent('onClose')
  return api
}
function setGroupItems(value: boolean) {
  return setProperty('groupItems', value)
}
function setShowDetailsPageHeader(value: boolean) {
  return setProperty('showDetailsPageHeader', value)
}
function setAsyncDescriptionHandler(value: Ui5MessageViewProps['asyncDescriptionHandler']) {
  return setProperty('asyncDescriptionHandler', value)
}
function setAsyncURLHandler(value: Ui5MessageViewProps['asyncURLHandler']) {
  return setProperty('asyncURLHandler', value)
}
function getItems() {
  return [...items.value]
}
function setMessageTypeFilter(value: Ui5MessageTypeFilter) {
  selectFilter(value)
  return api
}
function clone(suffix = '-clone', _localIds?: string[], _options?: unknown) {
  if (!componentType)
    throw new Error('Unable to create a Vue component clone for MessageView')
  const clonedItems = items.value.map((item) => {
    if (typeof item.clone === 'function')
      return item.clone(suffix) as Ui5MessageViewItem
    return { ...item, id: `${messageItemId(item)}${suffix}` }
  })
  return h(componentType, {
    ...Object.fromEntries(Object.keys(ui5MessageViewMetadata.getAllProperties()).map(name => [name, getProperty(name)])),
    id: `${id}${suffix}`,
    items: clonedItems,
    groupItems: groupItems.value,
    showDetailsPageHeader: showDetailsPageHeader.value,
    selectedItemId: selectedId.value ? `${selectedId.value}${suffix}` : null,
    messageTypeFilter: filter.value,
    asyncDescriptionHandler: asyncDescriptionHandler.value,
    asyncURLHandler: asyncURLHandler.value,
  })
}
function focus() {
  surface.value?.focus()
  return api
}
function triggerValidateFieldGroup(fieldGroupIds: string[]) {
  return fireValidateFieldGroup({ fieldGroupIds })
}
function fireNamedEvent(eventId: Ui5MessageViewEventType): () => Ui5MessageViewPublicApi {
  return () => {
    fireEvent(eventId)
    return api
  }
}
function attachNamedEvent(eventId: Ui5MessageViewEventType, once = false): <TListener = unknown>(...args: Ui5MessageViewEventAttachArguments<TListener>) => Ui5MessageViewPublicApi {
  return (...args) => attachEvent(eventId, args, once)
}
function detachNamedEvent(eventId: Ui5MessageViewEventType): <TListener = unknown>(handler: Ui5MessageViewEventHandler<TListener>, listener?: TListener) => Ui5MessageViewPublicApi {
  return (handler, listener) => detachEvent(eventId, handler as Ui5MessageViewEventHandler, listener)
}
const attachValidationSuccess = attachNamedEvent('validationSuccess')
const detachValidationSuccess = detachNamedEvent('validationSuccess')
const attachValidationError = attachNamedEvent('validationError')
const detachValidationError = detachNamedEvent('validationError')
const attachParseError = attachNamedEvent('parseError')
const detachParseError = detachNamedEvent('parseError')
const attachFormatError = attachNamedEvent('formatError')
const detachFormatError = detachNamedEvent('formatError')
const attachModelContextChange = attachNamedEvent('modelContextChange')
const detachModelContextChange = detachNamedEvent('modelContextChange')
onMounted(() => {
  if (initialDetailsItem) {
    fireEvent('itemSelect', { item: initialDetailsItem, messageTypeFilter: filter.value === 'all' ? '' : filter.value })
    if (!loadLongtext(initialDetailsItem))
      fireEvent('longtextLoaded')
  }
  validateMarkupLinks()
})
onBeforeMount(() => {
  const inputs = getCurrentInstance()?.vnode.props ?? {}
  for (const name of Object.keys(ui5MessageViewMetadata.getAllProperties())) {
    const kebab = name.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)
    if (Object.hasOwn(inputs, name) || Object.hasOwn(inputs, kebab))
      setProperty(name, (props as Record<string, unknown>)[name], true)
  }
  updateBusyState(controlBusy.value)
  items.value.forEach(item => configureMessageItem(item, api))
})
api = {
  ...styleClassApi,
  getId: () => id,
  clone,
  getDomRef: () => root.value,
  getFocusDomRef,
  getMetadata: () => ui5MessageViewMetadata,
  isA: name => ui5MessageViewMetadata.isA(name),
  toString: () => `Control sap.m.MessageView#${id}`,
  prop,
  getProperty,
  setProperty,
  resetProperty,
  isPropertyInitial,
  applySettings,
  hasListeners,
  isDestroyed: () => destroyed,
  isDestroyStarted: () => destroyed,
  destroy,
  getParent,
  setParent,
  getOriginInfo,
  getInterface,
  findAggregatedObjects,
  findElements,
  setModel,
  getModel,
  getOwnModels,
  hasModel,
  setBindingContext,
  getBindingContext,
  getObjectBinding,
  getElementBinding,
  getObjectBindingInfo,
  getObjectBindingPath,
  bindObject,
  unbindObject,
  bindElement,
  unbindElement,
  bindContext,
  unbindContext,
  getBindingInfo,
  getBinding,
  getBindingPath,
  bindProperty,
  unbindProperty,
  isBound,
  updateBindings,
  refreshDataState,
  bindAggregation,
  unbindAggregation,
  bindItems,
  unbindItems,
  getRenderer,
  getUIArea,
  isActive,
  rerender,
  invalidate,
  placeAt,
  allowTextSelection,
  addEventDelegate,
  removeEventDelegate,
  attachBrowserEvent,
  detachBrowserEvent,
  getVisible: () => controlVisible.value,
  setVisible: value => setProperty('visible', value),
  getBlocked: () => controlValues.value.blocked,
  getBusy: () => controlBusy.value,
  setBlocked,
  setBusy,
  isBusy: () => controlBusy.value,
  getBusyIndicatorDelay: () => controlValues.value.busyIndicatorDelay,
  setBusyIndicatorDelay,
  getBusyIndicatorSize: () => controlValues.value.busyIndicatorSize,
  setBusyIndicatorSize: value => setProperty('busyIndicatorSize', value),
  getFieldGroupIds: () => [...controlValues.value.fieldGroupIds],
  setFieldGroupIds: value => setProperty('fieldGroupIds', value),
  checkFieldGroupIds,
  getControlsByFieldGroupId,
  triggerValidateFieldGroup,
  attachValidateFieldGroup,
  detachValidateFieldGroup,
  fireValidateFieldGroup,
  getTooltip: () => tooltipValue.value,
  setTooltip,
  getTooltip_AsString: () => getTooltipAsString(tooltipValue.value),
  getTooltip_Text: () => getTooltipText(tooltipValue.value),
  destroyTooltip,
  getLayoutData: () => layoutData.value,
  setLayoutData,
  destroyLayoutData,
  getDependents: () => [...dependents.value],
  addDependent,
  insertDependent,
  indexOfDependent,
  removeDependent,
  removeAllDependents,
  destroyDependents,
  getCustomData,
  addCustomData,
  insertCustomData,
  indexOfCustomData,
  removeCustomData,
  removeAllCustomData,
  destroyCustomData,
  getDragDropConfig,
  addDragDropConfig,
  insertDragDropConfig,
  indexOfDragDropConfig: (value: unknown) => dragDropConfig.value.indexOf(toRaw(value)),
  removeDragDropConfig,
  removeAllDragDropConfig,
  destroyDragDropConfig,
  getFieldHelpDisplay,
  setFieldHelpDisplay,
  getAccessibilityInfo: () => null,
  getControlsByFieldGroup: getControlsByFieldGroupId,
  getAggregation,
  setAggregation,
  destroyAggregation,
  addAggregation,
  insertAggregation,
  removeAggregation,
  removeAllAggregation,
  indexOfAggregation,
  setAssociation,
  getAssociation,
  addAssociation,
  removeAssociation,
  removeAllAssociation,
  getEventingParent,
  isFocusable,
  getIdForLabel,
  data,
  getItems,
  setItems,
  indexOfItem,
  addItem,
  insertItem,
  removeItem,
  removeAllItems,
  destroyItems,
  getHeaderButton,
  setHeaderButton,
  destroyHeaderButton,
  getGroupItems: () => groupItems.value,
  setGroupItems,
  getShowDetailsPageHeader: () => showDetailsPageHeader.value,
  setShowDetailsPageHeader,
  getAsyncDescriptionHandler: () => asyncDescriptionHandler.value,
  setAsyncDescriptionHandler,
  getAsyncURLHandler: () => asyncURLHandler.value,
  setAsyncURLHandler,
  getSelectedItem: () => selectedItem.value,
  navigateBack,
  setMessageTypeFilter,
  getMessageTypeFilter: () => filter.value,
  fireItemSelect,
  fireListSelect,
  fireActiveTitlePress,
  fireLongtextLoaded,
  fireUrlValidated,
  fireOnClose,
  attachValidationSuccess,
  detachValidationSuccess,
  fireValidationSuccess: (parameters?: Record<string, unknown>) => fireEvent('validationSuccess', parameters),
  attachValidationError,
  detachValidationError,
  fireValidationError: (parameters?: Record<string, unknown>) => fireEvent('validationError', parameters),
  attachParseError,
  detachParseError,
  fireParseError: (parameters?: Record<string, unknown>) => fireEvent('parseError', parameters),
  attachFormatError,
  detachFormatError,
  fireFormatError: (parameters?: Record<string, unknown>) => fireEvent('formatError', parameters),
  attachModelContextChange,
  detachModelContextChange,
  fireModelContextChange: (parameters?: Record<string, unknown>) => fireEvent('modelContextChange', parameters),
  attachEvent: (eventId, ...args) => attachEvent(eventId, args),
  attachEventOnce: (eventId, ...args) => attachEvent(eventId, args, true),
  detachEvent,
  fireEvent,
  attachAfterOpen: attachNamedEvent('afterOpen'),
  detachAfterOpen: detachNamedEvent('afterOpen'),
  attachAfterOpenOnce: attachNamedEvent('afterOpen', true),
  fireAfterOpen: (parameters) => {
    fireEvent('afterOpen', parameters ?? {})
    return api
  },
  fireAfterOpenEvent: fireNamedEvent('afterOpen'),
  attachItemSelect: attachNamedEvent('itemSelect'),
  detachItemSelect: detachNamedEvent('itemSelect'),
  attachItemSelectOnce: attachNamedEvent('itemSelect', true),
  fireItemSelectEvent: fireNamedEvent('itemSelect'),
  attachListSelect: attachNamedEvent('listSelect'),
  detachListSelect: detachNamedEvent('listSelect'),
  attachListSelectOnce: attachNamedEvent('listSelect', true),
  fireListSelectEvent: fireNamedEvent('listSelect'),
  attachActiveTitlePress: attachNamedEvent('activeTitlePress'),
  detachActiveTitlePress: detachNamedEvent('activeTitlePress'),
  attachActiveTitlePressOnce: attachNamedEvent('activeTitlePress', true),
  fireActiveTitlePressEvent: fireNamedEvent('activeTitlePress'),
  attachLongtextLoaded: attachNamedEvent('longtextLoaded'),
  detachLongtextLoaded: detachNamedEvent('longtextLoaded'),
  attachLongtextLoadedOnce: attachNamedEvent('longtextLoaded', true),
  fireLongtextLoadedEvent: fireNamedEvent('longtextLoaded'),
  attachUrlValidated: attachNamedEvent('urlValidated'),
  detachUrlValidated: detachNamedEvent('urlValidated'),
  attachUrlValidatedOnce: attachNamedEvent('urlValidated', true),
  fireUrlValidatedEvent: fireNamedEvent('urlValidated'),
  attachOnClose: attachNamedEvent('onClose'),
  detachOnClose: detachNamedEvent('onClose'),
  attachOnCloseOnce: attachNamedEvent('onClose', true),
  fireOnCloseEvent: fireNamedEvent('onClose'),
  focus,
}
onBeforeUnmount(() => {
  if (props.preserveItemsOnUnmount) {
    items.value.forEach((item) => {
      configureMessageItem(item, null)
      setManagedChildParent(item, null, 'items')
    })
    items.value = []
  }
  destroy()
})
defineExpose(withUi5ControlBase(api, ui5MessageViewMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <span v-if="controlVisible && (controlValues.blocked || busyIndicatorVisible)" ref="beforeBlock" class="sapUiBlockLayerTabbable sapUiSkipFocusFail" tabindex="0" @focusin="redirectBlockFocus" />
  <section v-if="controlVisible" v-bind="{ ...$attrs, ...domDataAttributes, ...blockedEvents }" :id="id" ref="root" class="sapMMsgView" :class="[{ sapUiLocalBusy: busyIndicatorVisible }, styleClasses]" :style="{ userSelect: textSelectionAllowed ? 'text' : 'none' }" tabindex="-1" :aria-busy="busyIndicatorVisible || undefined" :aria-label="ariaLabel" :data-ui5-blocked="controlValues.blocked || undefined">
    <span class="sapUiInvisibleText" aria-live="assertive" aria-atomic="true">{{ detailAnnouncement }}</span>
    <Ui5MessageViewSurface :id="id" ref="surface" :items="items" :groups="groupedItems" :counts="counts" :filter="filter" :page="page" :selected-item="selectedItem" :group-items="groupItems" :show-details-page-header="showDetailsPageHeader" :popover="props.popover" :collapsed="props.collapsed" :loading-description="loadingDescription" @select-filter="selectFilter" @select-item="selectItem" @back="navigateBack" @close="fireOnClose()" @active-title-press="pressTitle">
      <template v-if="$slots.headerButton || headerButton" #headerButton>
        <slot name="headerButton">
          <HeaderButtonContent />
        </slot>
      </template>
      <template #description>
        <div v-if="loadingDescription" class="sapMMsgViewDescriptionBusy sapUiPseudoInvisibleText" role="status" aria-live="polite">
          {{ standaloneMessages.messageDetailsLoading }}
        </div>
        <div v-else-if="selectedItem?.description && selectedItem.markupDescription" ref="markupDescriptionRoot" class="sapMMsgViewDescriptionText sapMMsgViewMarkupDescription" @click="preventUnavailableMarkupLink" v-html="DOMPurify.sanitize(selectedItem.description)" />
        <Ui5Text v-else :text="selectedItem?.description || ''" class="sapMMsgViewDescriptionText sapMMsgViewDescription" />
        <DescriptionLinkContent v-if="selectedItem?.link" />
        <a v-else-if="selectedItem?.linkText" href="#" class="sapMLnk sapMMsgViewDescriptionLink" @click.prevent="pressTitle(selectedItem)">{{ selectedItem.linkText }}</a>
      </template>
    </Ui5MessageViewSurface>
    <div v-if="busyIndicatorVisible" :id="`${id}-busyIndicator`" class="sapUiBlockLayer sapUiSkipFocusFail sapUiLocalBusyIndicator sapUiLocalBusyIndicatorFade" :class="busyIndicatorClasses" tabindex="0" role="progressbar" :title="busyTitle" aria-valuemin="0" aria-valuemax="100" :aria-valuetext="busyValueText">
      <div class="sapUiLocalBusyIndicatorAnimation" :class="busyAnimationClasses">
        <div /><div /><div />
      </div>
    </div>
    <div v-if="controlValues.blocked && !busyIndicatorVisible" :id="`${id}-blockedLayer`" class="sapUiBlockLayerOnly sapUiBlockLayer sapUiSkipFocusFail" tabindex="0" />
  </section>
  <span v-if="controlVisible && (controlValues.blocked || busyIndicatorVisible)" ref="afterBlock" class="sapUiBlockLayerTabbable sapUiSkipFocusFail" tabindex="0" @focusin="redirectBlockFocus" />
</template>

<style>
.sapMMsgView {
  position: relative;
  height: 100%;
  min-width: 0;
  min-height: 0;
  box-sizing: border-box;
}
.sapMMsgView.sapUiLocalBusy > .sapUiLocalBusyIndicator {
  z-index: 1;
}
</style>
