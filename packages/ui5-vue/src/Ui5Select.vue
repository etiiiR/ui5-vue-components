<script setup lang="ts">
import type { Ui5ModelBindingContext } from '@ui5-vue/core/ui5ModelContext'
import type { CSSProperties, Ref } from 'vue'
import type { Ui5BindingHandle, Ui5BusyIndicatorSize, Ui5EventDelegate, Ui5ManagedObjectEvent, Ui5ManagedObjectEventHandler, Ui5ValueState } from './ui5InputBase'
import type { Ui5SelectAssociationValue, Ui5SelectBindingInfo, Ui5SelectBindingInput, Ui5SelectColumnRatio, Ui5SelectCustomData, Ui5SelectEvent, Ui5SelectEventHandler, Ui5SelectItem, Ui5SelectItemTemplate, Ui5SelectManagedPropertyValues, Ui5SelectOverflowToolbarConfig, Ui5SelectPropertyValues, Ui5SelectPublicApi, Ui5SelectSeparatorItem, Ui5SelectTextAlign, Ui5SelectTextDirection, Ui5SelectTwoColumnSeparator, Ui5SelectType } from './ui5Select'

import { JsonModel } from '@ui5-vue/core/models/jsonModel'
import { useUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import { computed, getCurrentInstance, h, nextTick, onBeforeUnmount, onBeforeUpdate, onMounted, onUpdated, reactive, ref, shallowReactive, shallowRef, toRaw, useId, watch } from 'vue'
import { hasLocalUi5CompactDensity } from './internal/ui5OverlayDensity'
import Ui5OverlayTeleport from './internal/Ui5OverlayTeleport.vue'
import { sapIconRegistry } from './ui5IconRegistry'
import Ui5LocalBusyIndicator from './Ui5LocalBusyIndicator.vue'
import { withUi5ManagedObjectFallbacks } from './ui5ManagedObjectFallbacks'
import { ui5SelectMetadata } from './ui5SelectMetadata'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  id?: string
  visible?: boolean
  blocked?: boolean
  busy?: boolean
  busyIndicatorDelay?: number
  busyIndicatorSize?: Ui5BusyIndicatorSize
  name?: string
  modelValue?: string
  selectedItemId?: string
  items?: Ui5SelectItem[]
  type?: Ui5SelectType
  icon?: string
  tooltip?: string
  wrapItemsText?: boolean
  showSecondaryValues?: boolean
  columnRatio?: Ui5SelectColumnRatio
  twoColumnSeparator?: Ui5SelectTwoColumnSeparator
  ariaLabel?: string
  ariaLabelledBy?: string[]
  fieldGroupIds?: string[]
  width?: string
  maxWidth?: string
  autoAdjustWidth?: boolean
  enabled?: boolean
  editable?: boolean
  forceSelection?: boolean
  resetOnMissingKey?: boolean
  valueState?: Ui5ValueState
  valueStateText?: string
  required?: boolean
  textAlign?: Ui5SelectTextAlign
  textDirection?: Ui5SelectTextDirection
  /** Extra style class of the picker popover (subclasses such as sap.uxap.HierarchicalSelect decorate their picker). */
  pickerClass?: string
}>(), {
  id: undefined,
  visible: true,
  blocked: false,
  busy: false,
  busyIndicatorDelay: 1000,
  busyIndicatorSize: 'Medium',
  name: undefined,
  modelValue: '',
  selectedItemId: undefined,
  items: () => [],
  type: 'Default',
  icon: '',
  tooltip: '',
  wrapItemsText: false,
  showSecondaryValues: false,
  columnRatio: '3:2',
  twoColumnSeparator: 'Dash',
  ariaLabel: undefined,
  ariaLabelledBy: () => [],
  fieldGroupIds: () => [],
  width: undefined,
  maxWidth: '100%',
  autoAdjustWidth: false,
  enabled: true,
  editable: true,
  forceSelection: true,
  resetOnMissingKey: false,
  valueState: 'None',
  valueStateText: '',
  required: false,
  textAlign: 'Initial',
  textDirection: 'Inherit',
})

const emit = defineEmits<{
  'update:modelValue': [key: string]
  'update:selectedItemId': [id: string]
  'update:items': [items: Ui5SelectItem[]]
  'update:visible': [value: boolean]
  'update:blocked': [value: boolean]
  'update:busy': [value: boolean]
  'update:busyIndicatorDelay': [value: number]
  'update:busyIndicatorSize': [value: Ui5BusyIndicatorSize]
  'update:name': [value: string]
  'update:enabled': [value: boolean]
  'update:editable': [value: boolean]
  'update:width': [value: string]
  'update:maxWidth': [value: string]
  'update:icon': [value: string]
  'update:tooltip': [value: string]
  'update:type': [value: Ui5SelectType]
  'update:autoAdjustWidth': [value: boolean]
  'update:textAlign': [value: Ui5SelectTextAlign]
  'update:textDirection': [value: Ui5SelectTextDirection]
  'update:valueState': [value: Ui5ValueState]
  'update:valueStateText': [value: string]
  'update:showSecondaryValues': [value: boolean]
  'update:resetOnMissingKey': [value: boolean]
  'update:forceSelection': [value: boolean]
  'update:wrapItemsText': [value: boolean]
  'update:columnRatio': [value: Ui5SelectColumnRatio]
  'update:required': [value: boolean]
  'update:twoColumnSeparator': [value: Ui5SelectTwoColumnSeparator]
  'update:fieldGroupIds': [value: string[]]
  'change': [key: string, item: { id?: string, key: string, text: string }, previousItem?: { id?: string, key: string, text: string }]
  'liveChange': [item: { id?: string, key: string, text: string } | undefined]
  'beforeOpen': []
  'validateFieldGroup': [fieldGroupIds: string[]]
}>()

const componentInstance = getCurrentInstance()

const propertyOverrides = reactive<Partial<Ui5SelectPropertyValues>>({})
type SelectPublicApiWithManagedMethods = Ui5SelectPublicApi & { [name: string]: (...args: any[]) => any }
let publicApi: SelectPublicApiWithManagedMethods
type SelectEventName = Ui5SelectEvent['type']
interface SelectEventRegistration {
  handler: Ui5SelectEventHandler
  data?: unknown
  listener?: unknown
}
const selectEventHandlers = new Map<SelectEventName, SelectEventRegistration[]>()
const managedEventHandlers = new Map<string, Array<{ handler: Ui5ManagedObjectEventHandler, data?: unknown, listener: unknown, once: boolean }>>()
const controlProps = new Proxy(props, {
  get(target, property, receiver) {
    if (typeof property === 'string' && property in propertyOverrides)
      return propertyOverrides[property as keyof Ui5SelectPropertyValues]
    return Reflect.get(target, property, receiver)
  },
})
const emitPropertyUpdate = emit as unknown as (event: string, value: Ui5SelectPropertyValues[keyof Ui5SelectPropertyValues]) => void
function setSelectProperty<Property extends keyof Ui5SelectPropertyValues>(property: Property, value: Ui5SelectPropertyValues[Property]) {
  if (Object.is(controlProps[property], value))
    return
  propertyOverrides[property] = value
  emitPropertyUpdate(`update:${property}`, value)
}

const rootRef = ref<HTMLElement>()
const pickerRef = ref<HTMLElement>()
const destroyed = ref(false)
const busyIndicatorVisible = ref(false)
const pickerContentInset = ref(0)
let busyIndicatorTimer: ReturnType<typeof setTimeout> | undefined
let typeAheadTimer: ReturnType<typeof setTimeout> | undefined
let typeAheadText = ''
const customStyleClasses = ref<string[]>([])
const customDataItems = shallowRef<Ui5SelectCustomData[]>([])
const layoutData = shallowRef<unknown>(null)
const dependentValues = shallowRef<unknown[]>([])
const dragDropConfigValues = shallowRef<unknown[]>([])
const associationValues = shallowReactive(new Map<string, string | string[] | null>())
const aggregationValues = shallowReactive(new Map<string, unknown>())
const textSelectionAllowed = ref(false)
const eventDelegates: Array<{ delegate: Ui5EventDelegate, listener: unknown, nativeListeners: Array<{ type: string, handler: EventListener }> }> = []
const browserEventRegistrations: Array<{ eventType: string, handler: (event: Event) => unknown, listener: unknown, proxy: EventListener, element?: HTMLElement }> = []
const customDataDomKeys = new Set<string>()
const customDataDomAttributes = computed(() => Object.fromEntries(customDataItems.value.flatMap((entry) => {
  const key = getCustomDataKey(entry)
  const value = getCustomDataValue(entry)
  const writeToDom = entry.getWriteToDom?.() ?? entry.writeToDom ?? false
  return key && writeToDom && isValidCustomDataKey(key) && typeof value === 'string' ? [[`data-${key}`, value]] : []
})))
const ariaLabelledByOverride = ref<string[]>()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-select-${generatedId}`)
const pickerId = computed(() => `${controlId.value}-picker`)
const selectedTextId = computed(() => `${controlId.value}-selected-text`)
const ariaLabelledBy = computed(() => ariaLabelledByOverride.value ?? props.ariaLabelledBy)
const ariaLabelledByText = computed(() => ariaLabelledBy.value.filter(Boolean).join(' ') || undefined)
const requiredByLabel = ref(false)
const required = computed(() => Boolean(controlProps.required || requiredByLabel.value))
let requiredLabelObserver: MutationObserver | undefined
let observedRequiredLabels: HTMLElement[] = []
const isIconOnly = computed(() => controlProps.type === 'IconOnly')
const autoWidthEnabled = computed(() => controlProps.autoAdjustWidth || isIconOnly.value)
const iconName = computed(() => controlProps.icon.startsWith('sap-icon://') ? controlProps.icon.slice('sap-icon://'.length).split('/').at(-1) ?? '' : '')
const iconInfo = computed(() => iconName.value ? sapIconRegistry[iconName.value] : undefined)
const iconUrl = computed(() => controlProps.icon && !controlProps.icon.startsWith('sap-icon://') ? controlProps.icon : undefined)
const iconAccessibleText = computed(() => props.ariaLabel || controlProps.tooltip || iconName.value.replaceAll('-', ' ') || controlProps.icon)
const iconTitle = computed(() => controlProps.tooltip || (iconInfo.value && iconName.value.replaceAll('-', ' ')) || undefined)
const iconCode = computed(() => iconInfo.value?.content)
const iconClasses = computed(() => [
  'sapMSltIcon',
  'sapUiIcon',
  iconInfo.value && !iconInfo.value.suppressMirroring && 'sapUiIconMirrorInRTL',
])
const itemCollection = ref<Ui5SelectItem[]>([...props.items])
const modelContext = useUi5ModelContext()
interface SelectListBinding {
  attachChange?: (handler: () => void) => unknown
  detachChange?: (handler: () => void) => unknown
  setContext?: (context?: unknown) => unknown
  getContexts?: (start?: number, length?: number) => Array<{ getObject?: () => unknown } | undefined>
  getLength?: () => number
  requestContexts?: (start?: number, length?: number) => Promise<Array<{ getObject?: () => unknown }>>
  contexts?: { value?: Array<{ getObject?: () => unknown } | undefined> }
  filter?: (filters?: unknown, filterType?: 'Application' | 'ApplicationBound') => unknown
  applyQuery?: (sorters: unknown[], filters?: unknown, filterType?: 'Application' | 'Control' | 'ApplicationBound', boundFilters?: unknown) => Promise<Array<{ getObject?: () => unknown }>>
  destroy?: () => unknown
}
interface SelectBindingState {
  info: Ui5SelectBindingInfo
  binding?: SelectListBinding
  changeHandler?: () => void
  stopWatch?: () => void
  stopContextWatch?: () => void
  stopModelWatch?: () => void
}
interface SelectPropertyBindingState {
  info: Ui5SelectBindingInfo
  modelName: string
  path: string
  binding?: Ui5BindingHandle
  stopModelWatch?: () => void
  stopContextWatch?: () => void
  stopModelValueWatch?: () => void
  stopPropertyWatch?: () => void
  onChange: () => void
  updatingFromModel: boolean
}
interface SelectObjectBindingState {
  info: Ui5SelectBindingInfo
  modelName: string
  model?: unknown
  binding?: Ui5BindingHandle
  context: Ui5ModelBindingContext
  parentContext?: Ui5ModelBindingContext
  parentContextOverridden?: boolean
  path: string
  onChange?: () => void
  stopContextWatch?: () => void
  stopModelWatch?: () => void
}
let itemsBinding: SelectBindingState | undefined
let pendingItemsBinding: { info: Ui5SelectBindingInfo, template?: Ui5SelectItemTemplate } | undefined
const selectPropertyBindings = new Map<string, SelectPropertyBindingState>()
const selectObjectBindings = new Map<string, SelectObjectBindingState>()
const objectItems = itemCollection.value.filter((item): item is Exclude<Ui5SelectItem, string | Ui5SelectSeparatorItem> => typeof item !== 'string' && item.type !== 'Separator')
const open = ref(false)
const focused = ref(false)
const selectedItemId = ref(props.selectedItemId ?? (
  objectItems.find(item => item.key === props.modelValue && item.id)?.id ?? ''
))
const selectedKey = ref(props.selectedItemId
  ? objectItems.find(item => item.id === props.selectedItemId)?.key ?? props.modelValue
  : props.modelValue)
const selectionCleared = ref(false)
const selectionOnFocus = ref(selectedKey.value)
const selectionItemIdOnFocus = ref(selectedItemId.value)
const valueStateMessageOpen = ref(false)
const activeIndex = ref(-1)
const pickerPosition = ref({ left: 0, top: 0, width: 0, contentWidth: 0, maxHeight: 0, expandListToPickerEdges: false, rtl: false })
const valueStateMessagePosition = ref({ left: -10000, top: -10000 })
let valueStateMessageTimer: ReturnType<typeof setTimeout> | undefined
let overflowPreviousType: Ui5SelectType | undefined
let selectInOverflow = false

const normalizedItems = computed<Array<{ id: string, key: string, text: string, additionalText: string, disabled: boolean, separator: boolean, group: boolean, styleClass?: string }>>(() => itemCollection.value.map((item) => {
  if (typeof item === 'string')
    return { id: '', key: item, text: item, additionalText: '', disabled: false, separator: false, group: false }
  if (item.type === 'Separator')
    return { id: item.id ?? '', key: item.key ?? '', text: item.text, additionalText: '', disabled: true, separator: true, group: Boolean(item.text) }
  return { id: item.id ?? '', key: item.key, text: item.text, additionalText: item.additionalText ?? '', disabled: item.disabled ?? false, separator: false, group: false, styleClass: item.styleClass }
}))
const selectableItemCount = computed(() => normalizedItems.value.filter(item => !item.separator && !item.disabled).length)
const groupHeaderCount = computed(() => normalizedItems.value.filter(item => item.group).length)
const groupAccessibility = computed(() => {
  const language = (typeof document !== 'undefined' ? document.documentElement.lang : '').toLowerCase().split('-')[0]
  const groupRoleDescription = language === 'de' ? 'Gruppenkopf' : 'Group Header'
  if (!groupHeaderCount.value)
    return { groupRoleDescription, description: '' }
  const description = language === 'de'
    ? `${selectableItemCount.value} Ergebnisse in ${groupHeaderCount.value} Gruppen`
    : `${selectableItemCount.value} results are available in ${groupHeaderCount.value} groups`
  return { groupRoleDescription, description }
})
const selectedIndex = computed(() => {
  if (selectionCleared.value)
    return -1
  if (selectedItemId.value) {
    const selectedById = normalizedItems.value.findIndex(item => !item.separator && item.id === selectedItemId.value)
    if (selectedById >= 0)
      return selectedById
    return -1
  }
  const selected = normalizedItems.value.findIndex(item => !item.separator && item.key === selectedKey.value)
  if (selected >= 0)
    return selected
  const isDefaultKey = selectedKey.value === ''
  if (!isDefaultKey && !controlProps.resetOnMissingKey)
    return -1
  if (!controlProps.forceSelection)
    return -1
  return firstEnabledIndex()
})
const selectedItem = computed(() => normalizedItems.value[selectedIndex.value])
const selectedText = computed(() => selectedItem.value?.text ?? '')
const selectedDisplayText = computed(() => {
  const item = selectedItem.value
  if (controlProps.editable || !controlProps.showSecondaryValues || !item?.additionalText)
    return item?.text ?? ''

  const separator = ({
    Dash: '\u2013',
    Bullet: '\u2022',
    VerticalLine: '|',
  } satisfies Record<Ui5SelectTwoColumnSeparator, string>)[controlProps.twoColumnSeparator]
  return `${item.text} ${separator} ${item.additionalText}`
})
const activeDescendant = computed(() => activeIndex.value >= 0 ? `${pickerId.value}-option-${activeIndex.value}` : undefined)
const activeValueState = computed(() => controlProps.enabled && controlProps.editable && controlProps.valueState !== 'None')
const valueStateMessage = computed(() => {
  if (!activeValueState.value)
    return ''
  const stateText = controlProps.valueState === 'None' ? '' : controlProps.valueState
  return [stateText, controlProps.valueStateText].filter(Boolean).join(' ')
})
const valueStatePopupText = computed(() => controlProps.valueStateText || ({
  Error: 'Invalid entry',
  Warning: 'Warning issued',
  Information: 'Informative entry',
  Success: '',
  None: '',
}[controlProps.valueState]))
const rootClasses = computed(() => [
  'sapMSlt',
  { sapUiLocalBusy: busyIndicatorVisible.value },
  `sapMSlt${controlProps.type}`,
  'sapMSltWithArrow',
  {
    sapMSltWithIcon: Boolean(controlProps.icon),
    sapMSltMinWidth: !isIconOnly.value && (autoWidthEnabled.value || !controlProps.width || controlProps.width === 'auto' || controlProps.width.includes('%')),
    sapMSltAutoAdjustedWidth: autoWidthEnabled.value,
    sapMSltDisabled: !controlProps.enabled,
    sapMSltReadonly: !controlProps.editable,
    sapMSltFocused: focused.value,
    sapMSltExpanded: open.value,
    sapMSltHoverable: controlProps.enabled && controlProps.editable,
    sapMSltState: activeValueState.value,
    [`sapMSlt${controlProps.valueState}`]: activeValueState.value,
  },
  ...customStyleClasses.value,
])
const rootStyle = computed(() => ({
  // SelectRenderer writes the width ("auto" included) unless autoAdjustWidth is set.
  ...(!autoWidthEnabled.value ? { width: controlProps.width || 'auto' } : {}),
  maxWidth: controlProps.maxWidth,
}))
const labelStyle = computed(() => {
  const textAlign = ({
    Initial: undefined,
    Begin: 'start',
    Center: 'center',
    End: 'end',
    Left: 'left',
    Right: 'right',
  }[controlProps.textAlign] ?? undefined) as CSSProperties['textAlign']
  return textAlign ? { textAlign } : undefined
})
const pickerStyle = computed(() => ({
  left: `${pickerPosition.value.left}px`,
  top: `${pickerPosition.value.top}px`,
  width: controlProps.wrapItemsText ? 'max-content' : `${pickerPosition.value.width}px`,
  ...(controlProps.wrapItemsText ? { maxWidth: 'calc(100vw - 2px)' } : {}),
  maxHeight: `${pickerPosition.value.maxHeight}px`,
}))
const pickerContentStyle = computed(() => controlProps.wrapItemsText
  ? undefined
  : {
      minWidth: `${pickerPosition.value.rtl ? pickerPosition.value.width : pickerPosition.value.contentWidth}px`,
      maxWidth: 'calc(100vw - 2px)',
      marginInlineStart: `${pickerContentInset.value}px`,
    })
const listStyle = computed(() => ({
  maxHeight: `${pickerPosition.value.maxHeight}px`,
  ...(controlProps.wrapItemsText ? {} : { width: pickerPosition.value.expandListToPickerEdges ? 'calc(100% + 2px)' : '100%' }),
}))
const secondaryColumnWidths = computed(() => {
  const [first, second] = controlProps.columnRatio.split(':').map(Number)
  const total = first + second
  if (!Number.isFinite(total) || total <= 0)
    return { first: '60%', second: '40%' }
  const firstWidth = Math.round(first / total * 100)
  return { first: `${firstWidth}%`, second: `${100 - firstWidth}%` }
})

function firstEnabledIndex(from = 0, direction = 1) {
  const count = normalizedItems.value.length
  for (let offset = 0; offset < count; offset++) {
    const index = (from + offset * direction + count) % count
    if (!normalizedItems.value[index]?.disabled && !normalizedItems.value[index]?.separator)
      return index
  }
  return -1
}

function nextEnabledIndex(from: number, direction: 1 | -1) {
  for (let index = from + direction; index >= 0 && index < normalizedItems.value.length; index += direction) {
    if (!normalizedItems.value[index]?.disabled && !normalizedItems.value[index]?.separator)
      return index
  }
  return from
}

function setSelectedIndex(index: number) {
  const item = normalizedItems.value[index]
  if (!item || item.disabled || item.separator)
    return
  selectionCleared.value = false
  if (item.key === selectedKey.value && item.id === selectedItemId.value)
    return
  const keyChanged = item.key !== selectedKey.value
  const idChanged = item.id !== selectedItemId.value
  selectedKey.value = item.key
  selectedItemId.value = item.id
  if (keyChanged)
    emit('update:modelValue', item.key)
  if (idChanged)
    emit('update:selectedItemId', item.id)
}

function getEventItem(key: string, id: string) {
  const item = (id ? normalizedItems.value.find(candidate => candidate.id === id) : undefined)
    ?? normalizedItems.value.find(candidate => !candidate.separator && candidate.key === key)
  return item && !item.separator
    ? { ...(item.id ? { id: item.id } : {}), key: item.key, text: item.text }
    : undefined
}

function attachManagedEvent(eventId: string, args: unknown[], once = false) {
  const [dataOrHandler, handlerOrListener, listener] = args
  const hasData = typeof dataOrHandler !== 'function'
  const handler = (hasData ? handlerOrListener : dataOrHandler) as Ui5ManagedObjectEventHandler
  if (typeof handler !== 'function')
    return publicApi
  const registrations = managedEventHandlers.get(eventId) ?? []
  registrations.push({ handler, data: hasData ? dataOrHandler : undefined, listener: (hasData ? listener : handlerOrListener) ?? publicApi, once })
  managedEventHandlers.set(eventId, registrations)
  return publicApi
}
function detachManagedEvent(eventId: string, handler: Ui5ManagedObjectEventHandler, listener?: unknown) {
  const context = listener ?? publicApi
  const registrations = managedEventHandlers.get(eventId)
  if (!registrations)
    return publicApi
  for (let index = registrations.length - 1; index >= 0; index--) {
    if (registrations[index]?.handler === handler && registrations[index]?.listener === context)
      registrations.splice(index, 1)
  }
  if (!registrations.length)
    managedEventHandlers.delete(eventId)
  return publicApi
}
function fireManagedEvent(eventId: string, parameters: Record<string, unknown> = {}, allowPreventDefault = false, enableEventBubbling = false) {
  let defaultPrevented = false
  let propagationStopped = false
  const eventParameters = Object.freeze({ ...parameters })
  const event: Ui5ManagedObjectEvent = {
    type: eventId,
    target: publicApi as never,
    parameters: eventParameters,
    getId: () => eventId,
    getSource: () => publicApi as never,
    getParameter: name => eventParameters[name],
    getParameters: () => eventParameters,
    cancelBubble: () => { propagationStopped = true },
    preventDefault: () => { defaultPrevented = true },
    isDefaultPrevented: () => defaultPrevented,
  }
  const registrations = managedEventHandlers.get(eventId) ?? []
  for (const registration of [...registrations]) {
    try {
      registration.handler.call(registration.listener, event, registration.data)
    }
    catch (error) {
      console.error(`EventProvider.fireEvent: Event Listener for event '${eventId}' failed during execution.`, error)
    }
    if (registration.once) {
      const index = registrations.indexOf(registration)
      if (index >= 0)
        registrations.splice(index, 1)
      if (!registrations.length)
        managedEventHandlers.delete(eventId)
    }
  }
  if (enableEventBubbling && !propagationStopped) {
    const parent = getParent() as { fireEvent?: (name: string, parameters: Record<string, unknown>, allowPreventDefault?: boolean, enableEventBubbling?: boolean) => unknown } | null
    if (typeof parent?.fireEvent === 'function')
      parent.fireEvent(eventId, parameters, allowPreventDefault, true)
  }
  return allowPreventDefault ? !defaultPrevented : publicApi
}

function attachSelectEvent(eventId: SelectEventName, args: unknown[]) {
  const [dataOrHandler, handlerOrListener, listener] = args
  const hasData = typeof dataOrHandler !== 'function'
  const handler = (hasData ? handlerOrListener : dataOrHandler) as Ui5SelectEventHandler
  const data = hasData ? dataOrHandler : undefined
  const eventListener = (hasData ? listener : handlerOrListener) ?? publicApi
  if (typeof handler !== 'function')
    return publicApi
  const registrations = selectEventHandlers.get(eventId) ?? []
  registrations.push({ handler, data, listener: eventListener })
  selectEventHandlers.set(eventId, registrations)
  return publicApi
}

function detachSelectEvent(eventId: SelectEventName, handler: Ui5SelectEventHandler, listener?: unknown) {
  const registrations = selectEventHandlers.get(eventId)
  const context = listener ?? publicApi
  const index = registrations?.findIndex(registration => registration.handler === handler && registration.listener === context) ?? -1
  if (index >= 0) {
    registrations!.splice(index, 1)
    if (registrations!.length === 0)
      selectEventHandlers.delete(eventId)
  }
  return publicApi
}

function dispatchSelectEvent(eventId: SelectEventName, parameters: Record<string, unknown> = {}) {
  const eventParameters = Object.freeze({ ...parameters })
  const event: Ui5SelectEvent = {
    type: eventId,
    target: publicApi,
    parameters: eventParameters,
    getId: () => eventId,
    getSource: () => publicApi,
    getParameter: name => eventParameters[name],
    getParameters: () => eventParameters,
    preventDefault: () => {},
    isDefaultPrevented: () => false,
  }
  for (const registration of [...(selectEventHandlers.get(eventId) ?? [])]) {
    try {
      registration.handler.call(registration.listener ?? publicApi, event, registration.data)
    }
    catch (error) {
      console.error(`EventProvider.fireEvent: Event Listener for event '${eventId}' failed during execution.`, error)
    }
  }
  fireManagedEvent(eventId, eventParameters)
  const item = eventParameters.selectedItem as { id?: string, key?: string, text?: string } | undefined
  const previousItem = eventParameters.previousSelectedItem as { id?: string, key?: string, text?: string } | undefined
  if (eventId === 'change')
    emit('change', item?.key ?? '', item ? { ...item, key: item.key ?? '', text: item.text ?? '' } : { key: '', text: '' }, previousItem ? { ...previousItem, key: previousItem.key ?? '', text: previousItem.text ?? '' } : undefined)
  else if (eventId === 'liveChange')
    emit('liveChange', item ? { ...item, key: item.key ?? '', text: item.text ?? '' } : undefined)
  else if (eventId === 'beforeOpen')
    emit('beforeOpen')
  else
    emit('validateFieldGroup', [...(eventParameters.fieldGroupIds as string[] | undefined ?? [])])
  return publicApi
}

function getFieldGroupIds() {
  return [...controlProps.fieldGroupIds]
}
function getAssociatedLabels() {
  if (typeof document === 'undefined')
    return []
  const labels = ariaLabelledBy.value
    .map(id => document.getElementById(id))
    .filter((element): element is HTMLElement => element instanceof HTMLElement)
  labels.push(...Array.from(document.querySelectorAll('label')).filter(label => label.htmlFor === controlId.value))
  return [...new Set(labels)]
}
function refreshRequiredLabelObserver() {
  const labels = getAssociatedLabels()
  requiredByLabel.value = labels.some(label => label.classList.contains('sapMLabelRequired') || label.getAttribute('aria-required') === 'true')
  if (labels.length === observedRequiredLabels.length && labels.every((label, index) => label === observedRequiredLabels[index]))
    return

  requiredLabelObserver?.disconnect()
  requiredLabelObserver = undefined
  observedRequiredLabels = labels
  if (typeof MutationObserver === 'undefined' || labels.length === 0)
    return

  requiredLabelObserver = new MutationObserver(() => {
    requiredByLabel.value = getAssociatedLabels().some(label => label.classList.contains('sapMLabelRequired') || label.getAttribute('aria-required') === 'true')
  })
  for (const label of labels) {
    requiredLabelObserver.observe(label, {
      attributes: true,
      attributeFilter: ['aria-required', 'class', 'required'],
    })
  }
}
function setFieldGroupIds(ids: string[]) {
  setSelectProperty('fieldGroupIds', [...ids])
  return publicApi
}
function checkFieldGroupIds(value?: string | string[]) {
  const groups = controlProps.fieldGroupIds
  if (value == null)
    return groups.length > 0
  const requested = Array.isArray(value) ? value : value ? value.split(',') : []
  return requested.every(group => groups.includes(group))
}
function getControlsByFieldGroupId(value?: string | string[]) {
  return findAggregatedObjects(true, (object) => {
    const control = object as {
      isA?: (typeName: string) => boolean
      checkFieldGroupIds?: (ids?: string | string[]) => boolean
    }
    return control.isA?.('sap.ui.core.Control') === true
      && control.checkFieldGroupIds?.(value) === true
  }) as Ui5SelectPublicApi[]
}
function triggerValidateFieldGroup(fieldGroupIds: string[]) {
  dispatchSelectEvent('validateFieldGroup', { fieldGroupIds: [...fieldGroupIds] })
}

function commitSelection() {
  const item = getEventItem(selectedKey.value, selectedItemId.value)
  if (item && (item.key !== selectionOnFocus.value || item.id !== selectionItemIdOnFocus.value)) {
    dispatchSelectEvent('change', {
      selectedItem: item,
      previousSelectedItem: getEventItem(selectionOnFocus.value, selectionItemIdOnFocus.value),
    })
  }
  selectionOnFocus.value = selectedKey.value
  selectionItemIdOnFocus.value = selectedItemId.value
}

function revertSelection() {
  if (selectedKey.value !== selectionOnFocus.value || selectedItemId.value !== selectionItemIdOnFocus.value)
    dispatchSelectEvent('liveChange', { selectedItem: getEventItem(selectionOnFocus.value, selectionItemIdOnFocus.value) })
  if (selectedKey.value !== selectionOnFocus.value) {
    selectedKey.value = selectionOnFocus.value
    emit('update:modelValue', selectionOnFocus.value)
  }
  if (selectedItemId.value !== selectionItemIdOnFocus.value) {
    selectedItemId.value = selectionItemIdOnFocus.value
    emit('update:selectedItemId', selectionItemIdOnFocus.value)
  }
}

function updatePickerPosition() {
  const root = rootRef.value
  if (!root || typeof window === 'undefined')
    return

  const rect = root.getBoundingClientRect()
  const renderedPickerWidth = controlProps.wrapItemsText ? pickerRef.value?.getBoundingClientRect().width : undefined
  const pickerWidth = renderedPickerWidth || Math.min(rect.width, 600)
  const renderedRowHeight = pickerRef.value?.querySelector<HTMLElement>('.sapMSelectListItemBase')?.getBoundingClientRect().height
  const list = pickerRef.value?.querySelector<HTMLElement>('.sapMSelectList')
  const renderedContentHeight = list
    ? Array.from(list.children).reduce((height, item) => height + item.getBoundingClientRect().height, 0)
    : normalizedItems.value.length * (renderedRowHeight || 40)
  const groupFrameHeight = groupHeaderCount.value > 0 ? 2 : 0
  const desiredHeight = Math.min(320, Math.max(renderedContentHeight + groupFrameHeight, normalizedItems.value.length * (renderedRowHeight || 40)), window.innerHeight * 0.75)
  const below = window.innerHeight - rect.bottom
  const above = rect.top
  const placeBelow = below >= Math.min(desiredHeight, 160) || below >= above
  const availableHeight = Math.max(0, placeBelow ? below : above)
  const maxHeight = Math.min(desiredHeight, availableHeight)
  const minimumLeft = controlProps.wrapItemsText ? 1 : 0
  const rtl = root.closest('.sapUiRtl') !== null || getComputedStyle(root).direction === 'rtl'
  const anchoredLeft = rtl ? rect.right - pickerWidth : rect.left
  const left = Math.min(Math.max(minimumLeft, anchoredLeft), Math.max(minimumLeft, window.innerWidth - pickerWidth - minimumLeft))

  pickerPosition.value = {
    left,
    top: placeBelow ? rect.bottom + 1 : Math.max(0, rect.top - maxHeight - 1),
    width: pickerWidth,
    contentWidth: rect.width,
    maxHeight,
    expandListToPickerEdges: !controlProps.wrapItemsText && pickerWidth < rect.width,
    rtl,
  }
  nextTick(() => {
    const pickerWidth = pickerRef.value?.getBoundingClientRect().width
    const compactDensity = root.closest('.sapUiSizeCompact') !== null
    pickerContentInset.value = compactDensity && pickerWidth && pickerWidth < rect.width ? 1 : 0
  })
}

function onDocumentPointerDown(event: PointerEvent) {
  const target = event.target as Node | null
  if (target && (rootRef.value?.contains(target) || pickerRef.value?.contains(target)))
    return
  if (open.value)
    revertSelection()
  closePicker()
}

function onWindowScroll(event: Event) {
  closeValueStateMessage()
  const target = event.target as Node | null
  if (target && pickerRef.value?.contains(target))
    return
  closePicker()
}

function consumePickerWheel(event: WheelEvent) {
  event.stopPropagation()
  event.preventDefault()

  const list = pickerRef.value?.querySelector<HTMLElement>('.ui5-vue-select-list')
  if (!list || !event.deltaY)
    return

  const delta = event.deltaMode === WheelEvent.DOM_DELTA_LINE
    ? event.deltaY * 40
    : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
      ? event.deltaY * list.clientHeight
      : event.deltaY
  const maxScrollTop = Math.max(0, list.scrollHeight - list.clientHeight)
  list.scrollTop = Math.max(0, Math.min(maxScrollTop, list.scrollTop + delta))
}

function isWheelOverPicker(event: WheelEvent) {
  const picker = pickerRef.value
  if (!picker)
    return false
  if (event.target instanceof Node && picker.contains(event.target))
    return true

  const rect = picker.getBoundingClientRect()
  return rect.width > 0
    && rect.height > 0
    && event.clientX >= rect.left
    && event.clientX <= rect.right
    && event.clientY >= rect.top
    && event.clientY <= rect.bottom
}

function onWindowWheel(event: WheelEvent) {
  if (isWheelOverPicker(event))
    consumePickerWheel(event)
}

function onPickerWheel(event: WheelEvent) {
  consumePickerWheel(event)
}

function attachPickerListeners() {
  if (typeof document === 'undefined' || typeof window === 'undefined')
    return
  document.addEventListener('pointerdown', onDocumentPointerDown, true)
  window.addEventListener('resize', updatePickerPosition)
  window.addEventListener('scroll', onWindowScroll, true)
  window.addEventListener('wheel', onWindowWheel, { capture: true, passive: false })
}

function detachPickerListeners() {
  if (typeof document === 'undefined' || typeof window === 'undefined')
    return
  document.removeEventListener('pointerdown', onDocumentPointerDown, true)
  window.removeEventListener('resize', updatePickerPosition)
  window.removeEventListener('scroll', onWindowScroll, true)
  window.removeEventListener('wheel', onWindowWheel, true)
}

function openPicker() {
  if (!controlProps.enabled || !controlProps.editable || normalizedItems.value.length === 0)
    return

  closeValueStateMessage()
  // The native Select explicitly restores focus before opening its picker because
  // pointer activation does not focus the control consistently across browsers.
  rootRef.value?.focus()
  dispatchSelectEvent('beforeOpen')
  open.value = true
  activeIndex.value = selectedIndex.value >= 0
    ? selectedIndex.value
    : firstEnabledIndex()
  updatePickerPosition()
  attachPickerListeners()

  nextTick(() => {
    updatePickerPosition()
    scrollActiveOptionIntoView()
  })
}

function closePicker() {
  if (!open.value)
    return
  open.value = false
  detachPickerListeners()
}

function updateValueStateMessagePosition() {
  const root = rootRef.value
  const message = document.getElementById(`${controlId.value}-message`)
  if (!root || !message || typeof window === 'undefined')
    return

  const rootRect = root.getBoundingClientRect()
  const messageRect = message.getBoundingClientRect()
  const placeAbove = rootRect.bottom + messageRect.height > window.innerHeight && rootRect.top >= messageRect.height
  const left = Math.min(Math.max(0, rootRect.left), Math.max(0, window.innerWidth - messageRect.width))
  valueStateMessagePosition.value = {
    left,
    top: placeAbove ? rootRect.top - messageRect.height : rootRect.bottom,
  }
  message.classList.toggle('sapMValueStateMessageTop', placeAbove)
  message.classList.toggle('sapMValueStateMessageBottom', !placeAbove)
}

function openValueStateMessage() {
  if (!activeValueState.value || open.value || !focused.value)
    return
  valueStateMessageOpen.value = true
  window.addEventListener('scroll', closeValueStateMessage, true)
  window.addEventListener('resize', updateValueStateMessagePosition)
  nextTick(updateValueStateMessagePosition)
}

function closeValueStateMessage() {
  if (valueStateMessageTimer !== undefined) {
    clearTimeout(valueStateMessageTimer)
    valueStateMessageTimer = undefined
  }
  if (!valueStateMessageOpen.value)
    return
  valueStateMessageOpen.value = false
  window.removeEventListener('scroll', closeValueStateMessage, true)
  window.removeEventListener('resize', updateValueStateMessagePosition)
}

function scheduleValueStateMessage() {
  closeValueStateMessage()
  if (!activeValueState.value || open.value)
    return
  valueStateMessageTimer = setTimeout(() => {
    valueStateMessageTimer = undefined
    openValueStateMessage()
  }, 100)
}

function togglePicker() {
  if (open.value)
    closePicker()
  else
    openPicker()
}

function scrollActiveOptionIntoView() {
  if (activeIndex.value < 0)
    return
  pickerRef.value?.querySelector<HTMLElement>(`[data-ui5-select-index="${activeIndex.value}"]`)?.scrollIntoView?.({ block: 'nearest' })
}

function moveActive(direction: number) {
  const start = selectedIndex.value
  const nextIndex = start < 0
    ? (direction > 0 ? firstEnabledIndex() : -1)
    : nextEnabledIndex(start, direction > 0 ? 1 : -1)
  activeIndex.value = nextIndex
  if (nextIndex >= 0 && nextIndex !== start)
    selectKeyboardItem(nextIndex)
  if (open.value)
    nextTick(scrollActiveOptionIntoView)
}

function selectKeyboardItem(index: number) {
  const item = normalizedItems.value[index]
  if (!item || item.disabled || item.separator)
    return null

  if (item.key !== selectedKey.value || item.id !== selectedItemId.value) {
    const selectedItem = itemCollection.value[index]
    if (selectedItem && (typeof selectedItem === 'string' || selectedItem.type !== 'Separator')) {
      const eventItem: { id?: string, key: string, text: string } = typeof selectedItem === 'string'
        ? { key: selectedItem, text: selectedItem }
        : { ...(selectedItem.id ? { id: selectedItem.id } : {}), key: selectedItem.key, text: selectedItem.text }
      dispatchSelectEvent('liveChange', { selectedItem: eventItem })
    }
    setSelectedIndex(index)
  }

  if (open.value)
    nextTick(scrollActiveOptionIntoView)
  return itemCollection.value[index] ?? null
}

function selectItem(index: number) {
  const item = normalizedItems.value[index]
  if (!item || item.disabled)
    return
  const keyChanged = item.key !== selectedKey.value
  const idChanged = item.id !== selectedItemId.value
  if (keyChanged || idChanged) {
    const previousItem = getEventItem(selectedKey.value, selectedItemId.value)
    selectedKey.value = item.key
    selectedItemId.value = item.id
    if (keyChanged)
      emit('update:modelValue', item.key)
    if (idChanged)
      emit('update:selectedItemId', item.id)
    dispatchSelectEvent('change', {
      selectedItem: { ...(item.id ? { id: item.id } : {}), key: item.key, text: item.text },
      previousSelectedItem: previousItem,
    })
  }
  if (keyChanged || idChanged) {
    selectionOnFocus.value = item.key
    selectionItemIdOnFocus.value = item.id
  }
  closePicker()
  rootRef.value?.focus()
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && !event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey && controlProps.fieldGroupIds.length)
    triggerValidateFieldGroup(getFieldGroupIds())

  if (['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' ', 'F4'].includes(event.key)
    || (event.key === 'Escape' && open.value)) {
    event.stopPropagation()
  }

  const isPickerToggleKey = (event.key === 'F4' && !event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey)
    || ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && event.altKey && !event.shiftKey && !event.ctrlKey && !event.metaKey)
  if (isPickerToggleKey) {
    event.preventDefault()
    togglePicker()
    return
  }

  if ((event.key === 'Enter' || event.key === ' ') && !open.value) {
    event.preventDefault()
    openPicker()
    return
  }

  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    moveActive(event.key === 'ArrowDown' ? 1 : -1)
    return
  }

  if (event.key === 'Home' || event.key === 'End') {
    event.preventDefault()
    activeIndex.value = event.key === 'Home'
      ? firstEnabledIndex()
      : firstEnabledIndex(normalizedItems.value.length - 1, -1)
    if (activeIndex.value >= 0)
      selectKeyboardItem(activeIndex.value)
    if (open.value)
      nextTick(scrollActiveOptionIntoView)
    return
  }

  if ((event.key === 'Enter' || event.key === ' ') && open.value) {
    event.preventDefault()
    if (activeIndex.value >= 0)
      setSelectedIndex(activeIndex.value)
    commitSelection()
    closePicker()
    return
  }

  if (event.key === 'Escape') {
    if (open.value) {
      event.preventDefault()
      closePicker()
    }
    revertSelection()
    activeIndex.value = selectedIndex.value
    if (open.value === false && focused.value)
      rootRef.value?.focus()
  }
}

function onKeypress(event: KeyboardEvent) {
  if (!controlProps.editable || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || event.key.length !== 1)
    return

  const nextText = typeAheadText + event.key
  const firstCharacter = nextText[0]?.toLowerCase()
  typeAheadText = nextText.length > 1 && [...nextText].every(character => character.toLowerCase() === firstCharacter)
    ? event.key
    : nextText
  clearTimeout(typeAheadTimer)
  typeAheadTimer = setTimeout(() => {
    typeAheadText = ''
    typeAheadTimer = undefined
  }, 1000)

  const item = publicApi.searchNextItemByText(typeAheadText)
  if (item) {
    const index = itemIndexForPublicValue(item)
    if (index >= 0)
      selectKeyboardItem(index)
  }
  event.stopPropagation()
}

function onFocus() {
  if (!focused.value) {
    selectionOnFocus.value = selectedKey.value
    selectionItemIdOnFocus.value = selectedItemId.value
  }
  focused.value = true
  scheduleValueStateMessage()
}

function onBlur(event: FocusEvent) {
  if (open.value)
    closePicker()
  commitSelection()
  focused.value = false
  closeValueStateMessage()
  const fieldGroupIds = getFieldGroupIds()
  if (fieldGroupIds.length) {
    const target = typeof Element !== 'undefined' && event.relatedTarget instanceof Element
      ? event.relatedTarget.closest<HTMLElement>('[data-ui5-field-group-ids]')
      : null
    const targetGroups = target?.dataset.ui5FieldGroupIds?.split(',') ?? []
    const leavingGroups = fieldGroupIds.filter(group => !targetGroups.includes(group))
    if (leavingGroups.length)
      triggerValidateFieldGroup(leavingGroups)
  }
}

function itemIndexForPublicValue(value: string | Ui5SelectItem | null) {
  if (value === null)
    return controlProps.forceSelection ? firstEnabledIndex() : -1
  if (typeof value === 'string') {
    const byId = normalizedItems.value.findIndex(item => !item.separator && item.id === value)
    return byId >= 0 ? byId : normalizedItems.value.findIndex(item => !item.separator && item.key === value)
  }
  if (value.type === 'Separator')
    return -1
  const byIdentity = itemCollection.value.indexOf(value)
  if (byIdentity >= 0)
    return byIdentity
  if (value.id) {
    const byId = normalizedItems.value.findIndex(item => !item.separator && item.id === value.id)
    if (byId >= 0)
      return byId
  }
  return normalizedItems.value.findIndex(item => !item.separator && item.key === value.key)
}

function clearSelection(key = '', keepSelectionCleared = false) {
  selectionCleared.value = keepSelectionCleared
  const keyChanged = selectedKey.value !== key
  const idChanged = selectedItemId.value !== ''
  selectedKey.value = key
  selectedItemId.value = ''
  if (keyChanged)
    emit('update:modelValue', key)
  if (idChanged)
    emit('update:selectedItemId', '')
  selectionOnFocus.value = key
  selectionItemIdOnFocus.value = ''
}

function getSelectModelPath(value: string) {
  const trimmed = value.trim()
  const expression = trimmed.startsWith('{') && trimmed.endsWith('}') ? trimmed.slice(1, -1).trim() : trimmed
  const separator = expression.indexOf('>')
  return separator < 0
    ? { modelName: undefined as string | undefined, path: expression }
    : { modelName: expression.slice(0, separator) || undefined, path: expression.slice(separator + 1) }
}

function normalizeSelectBinding(input: Ui5SelectBindingInput): Ui5SelectBindingInfo {
  const info = (typeof input === 'string' ? { path: input } : { ...input }) as Ui5SelectBindingInfo
  if (info.path) {
    const resolved = getSelectModelPath(info.path)
    info.path = resolved.path
    info.model ??= resolved.modelName
  }
  return info
}
function selectBindingPath(modelName: string, path: string) {
  if (path.startsWith('/'))
    return path
  const contextPath = modelContext.getBindingContext(modelName)?.getPath()
  return contextPath ? `${contextPath.replace(/\/$/, '')}/${path}` : path
}
function readSelectModelPath(model: unknown, path: string): unknown {
  if (!model || typeof model !== 'object')
    return undefined
  const dataModel = model as { getProperty?: (path: string) => unknown, getObject?: (path?: string) => unknown }
  if (typeof dataModel.getProperty === 'function')
    return dataModel.getProperty(path)
  if (typeof dataModel.getObject === 'function')
    return dataModel.getObject(path)
  return path.split('/').filter(Boolean).reduce<unknown>((value, part) => value && typeof value === 'object' ? (value as Record<string, unknown>)[part] : undefined, model)
}
function writeSelectModelPath(model: unknown, path: string, value: unknown) {
  if (!model || typeof model !== 'object')
    return
  const dataModel = model as { setProperty?: (path: string, value: unknown) => unknown }
  if (typeof dataModel.setProperty === 'function') {
    dataModel.setProperty(path, value)
    return
  }
  const parts = path.split('/').filter(Boolean)
  const leaf = parts.pop()
  if (!leaf)
    return
  let current = model as Record<string, unknown>
  for (const part of parts) {
    const next = current[part]
    if (!next || typeof next !== 'object')
      return
    current = next as Record<string, unknown>
  }
  current[leaf] = value
}
function disposeSelectPropertyBinding(state: SelectPropertyBindingState) {
  state.stopModelWatch?.()
  state.stopContextWatch?.()
  state.stopModelValueWatch?.()
  state.stopPropertyWatch?.()
  state.binding?.detachChange?.(state.onChange)
  state.binding?.destroy?.()
  state.binding = undefined
}
function unbindSelectProperty(propertyName: string, suppressReset = false) {
  const state = selectPropertyBindings.get(propertyName)
  if (state) {
    disposeSelectPropertyBinding(state)
    selectPropertyBindings.delete(propertyName)
    if (!suppressReset) {
      const defaultValue = ui5SelectMetadata.getProperty(propertyName)?.defaultValue
      if (defaultValue !== undefined)
        publicApi.setProperty(propertyName as keyof Ui5SelectManagedPropertyValues, defaultValue as never)
    }
  }
  return publicApi
}
function bindSelectProperty(propertyName: string, input: Ui5SelectBindingInput) {
  if (!ui5SelectMetadata.hasProperty(propertyName))
    throw new Error(`Property "${propertyName}" does not exist in sap.m.Select.`)
  const info = normalizeSelectBinding(input)
  if (!info.path && !Object.hasOwn(info, 'value'))
    throw new TypeError('A property binding requires a path or a static value.')
  unbindSelectProperty(propertyName, true)
  const modelName = info.model ?? ''
  const path = info.path ?? ''
  const state: SelectPropertyBindingState = { info, modelName, path, updatingFromModel: false, onChange: () => {} }
  state.onChange = () => {
    const model = modelContext.getModel(modelName)
    let value = state.binding?.getValue?.() ?? (path ? readSelectModelPath(model, selectBindingPath(modelName, path)) : info.value)
    if (info.formatter)
      value = info.formatter.call(publicApi, value)
    state.updatingFromModel = true
    try {
      publicApi.setProperty(propertyName as keyof Ui5SelectManagedPropertyValues, value as never)
    }
    finally {
      state.updatingFromModel = false
    }
  }
  const bindToModel = (model: unknown) => {
    state.binding?.detachChange?.(state.onChange)
    state.binding?.destroy?.()
    state.binding = undefined
    if (!model || !path)
      return
    const bindable = model as { bindProperty?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle }
    const context = modelContext.getBindingContext(modelName) as Ui5ModelBindingContext & { getBoundContext?: () => unknown }
    const parameters: Record<string, unknown> = { ...info.parameters }
    if (info.mode !== undefined)
      parameters.mode = info.mode
    if (info.type !== undefined)
      parameters.type = info.type
    if (info.internalType !== undefined)
      parameters.internalType = info.internalType
    state.binding = bindable.bindProperty?.(path, context?.getBoundContext?.() ?? context, Object.keys(parameters).length ? parameters : undefined)
    state.binding?.attachChange?.(state.onChange)
    state.stopModelValueWatch?.()
    state.stopModelValueWatch = watch(
      () => state.binding?.getValue?.() ?? readSelectModelPath(model, selectBindingPath(modelName, path)),
      state.onChange,
      { immediate: true, flush: 'sync' },
    )
  }
  if (path) {
    state.stopModelWatch = watch(() => modelContext.getModel(modelName), bindToModel, { immediate: true, flush: 'sync' })
    state.stopContextWatch = watch(() => modelContext.getBindingContext(modelName), () => bindToModel(modelContext.getModel(modelName)), { flush: 'sync' })
    state.stopPropertyWatch = watch(
      () => publicApi.getProperty(propertyName as keyof Ui5SelectManagedPropertyValues),
      (value) => {
        if (state.updatingFromModel || info.mode === 'OneWay' || info.mode === 'OneTime')
          return
        const model = modelContext.getModel(modelName)
        const resolvedPath = selectBindingPath(modelName, path)
        if (state.binding?.setValue)
          state.binding.setValue(value)
        else writeSelectModelPath(model, resolvedPath, value)
      },
      { flush: 'sync' },
    )
  }
  else {
    publicApi.setProperty(propertyName as keyof Ui5SelectManagedPropertyValues, (info.formatter ? info.formatter.call(publicApi, info.value) : info.value) as never)
  }
  selectPropertyBindings.set(propertyName, state)
  return publicApi
}

function resolveSelectObjectPath(path: string, parentContext?: Ui5ModelBindingContext) {
  if (path.startsWith('/'))
    return path
  const parentPath = parentContext?.getPath()
  return parentPath ? `${parentPath.replace(/\/$/, '')}/${path.replace(/^\//, '')}` : path
}
function getInheritedSelectBindingContext(modelName: string) {
  const parent = (modelContext as typeof modelContext & { parent?: typeof modelContext }).parent
  return parent?.getBindingContext(modelName)
}
function bindSelectObjectToModel(state: SelectObjectBindingState, model: unknown) {
  if (state.onChange)
    state.binding?.detachChange?.(state.onChange)
  state.binding?.destroy?.()
  state.binding = undefined
  state.model = model
  state.path = resolveSelectObjectPath(state.info.path ?? '', state.parentContext)
  if (model && typeof model === 'object') {
    const bindable = model as {
      version?: string
      bindContext?: (path: string, contextOrParameters?: unknown, parametersOrParentContext?: unknown) => Ui5BindingHandle
      bindObject?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle
    }
    const parent = state.parentContext as (Ui5ModelBindingContext & { getBoundContext?: () => unknown }) | undefined
    const nativeParent = parent?.getBoundContext?.() ?? parent
    if (typeof bindable.bindContext === 'function' && (bindable.version === '2.0' || bindable.version === '4.0')) {
      state.binding = bindable.bindContext(state.info.path!, state.info.parameters ?? {}, nativeParent)
    }
    else {
      state.binding = bindable.bindContext?.(state.info.path!, nativeParent, state.info.parameters)
        ?? bindable.bindObject?.(state.info.path!, nativeParent, state.info.parameters)
    }
  }
  state.binding?.attachChange?.(state.onChange ?? (() => {}))
  state.onChange?.()
}
function updateSelectObjectParentContext(state: SelectObjectBindingState, nextParentContext?: Ui5ModelBindingContext | null) {
  const parentContext = nextParentContext ?? undefined
  state.parentContext = parentContext
  state.path = resolveSelectObjectPath(state.info.path ?? '', parentContext)
  const binding = state.binding as (Ui5BindingHandle & {
    setParentContext?: (context?: unknown) => Promise<unknown>
  }) | undefined
  if (binding?.setParentContext) {
    const parent = parentContext as (Ui5ModelBindingContext & { getBoundContext?: () => unknown }) | undefined
    void binding.setParentContext(parent?.getBoundContext?.() ?? parent).catch(() => undefined)
    state.onChange?.()
  }
  else {
    bindSelectObjectToModel(state, state.model)
  }
}
function bindSelectObject(input: Ui5SelectBindingInput) {
  const info = normalizeSelectBinding(input)
  if (!info.path)
    throw new TypeError('An object binding requires a path.')
  const modelName = info.model ?? ''
  const previous = selectObjectBindings.get(modelName)
  const parentContext = previous ? previous.parentContext : modelContext.getBindingContext(modelName) ?? undefined
  previous?.stopModelWatch?.()
  if (previous?.onChange)
    previous.binding?.detachChange?.(previous.onChange)
  previous?.binding?.destroy?.()
  const state: SelectObjectBindingState = {
    info,
    modelName,
    parentContext,
    parentContextOverridden: previous?.parentContextOverridden,
    path: resolveSelectObjectPath(info.path ?? '', parentContext),
    context: undefined as unknown as Ui5ModelBindingContext,
  }
  const getBoundContext = () => state.binding?.getBoundContext?.() as Ui5ModelBindingContext | undefined
  const getObject = (relativePath = '') => {
    const bound = getBoundContext()
    if (bound?.getObject)
      return bound.getObject(relativePath)
    if (state.binding?.getObject)
      return state.binding.getObject(relativePath)
    const path = relativePath ? `${state.path.replace(/\/$/, '')}/${relativePath.replace(/^\//, '')}` : state.path
    return readSelectModelPath(state.model, path)
  }
  state.context = {
    getPath: () => getBoundContext()?.getPath() ?? state.path,
    getObject,
    getProperty: (relativePath: string) => getBoundContext()?.getProperty?.(relativePath) ?? getObject(relativePath),
  }
  state.onChange = () => {
    const boundContext = getBoundContext()
    const currentContext = modelContext.getBindingContext(modelName)
    const effectiveContext = boundContext ?? state.context
    if (currentContext !== effectiveContext)
      modelContext.setBindingContext(effectiveContext, modelName)
    publicApi.fireEvent('modelContextChange', { modelName })
  }
  selectObjectBindings.set(modelName, state)
  modelContext.setBindingContext(state.context, modelName)
  state.stopContextWatch = watch(
    () => getInheritedSelectBindingContext(modelName),
    (context) => {
      if (!state.info.path?.startsWith('/') && !state.parentContextOverridden && context !== state.parentContext)
        updateSelectObjectParentContext(state, context)
    },
    { flush: 'sync' },
  )
  state.stopModelWatch = watch(
    () => modelContext.getModel(modelName),
    model => bindSelectObjectToModel(state, model),
    { immediate: true, flush: 'sync' },
  )
  return publicApi
}
function unbindSelectObject(modelName = '') {
  const state = selectObjectBindings.get(modelName)
  state?.stopContextWatch?.()
  state?.stopModelWatch?.()
  if (state?.onChange)
    state.binding?.detachChange?.(state.onChange)
  state?.binding?.destroy?.()
  selectObjectBindings.delete(modelName)
  modelContext.setBindingContext(undefined, modelName)
  publicApi.fireEvent('modelContextChange', { modelName })
  return publicApi
}
function getSelectObjectBinding(modelName = '') {
  const state = selectObjectBindings.get(modelName)
  if (!state)
    return undefined
  return state.binding ?? {
    getBoundContext: () => state.context,
    getObject: (path?: string) => state.context.getObject?.(path),
    getPath: () => state.context.getPath(),
    destroy: () => undefined,
  }
}

function readItemTemplateValue(row: Record<string, unknown>, value: string | ((row: Record<string, unknown>) => unknown)) {
  if (typeof value === 'function')
    return value(row)
  const path = getSelectModelPath(value).path.replace(/^\//, '')
  return path.split('/').filter(Boolean).reduce<unknown>((current, segment) => {
    if (!current || typeof current !== 'object')
      return undefined
    return (current as Record<string, unknown>)[segment]
  }, row)
}

function materializeSelectItem(value: unknown, state: SelectBindingState): Ui5SelectItem | undefined {
  const formatter = state.info.formatter
  const formatted = formatter ? formatter(value) : undefined
  if (formatted !== undefined)
    value = formatted
  if (typeof value === 'string')
    return value
  if (!value || typeof value !== 'object')
    return undefined
  const row = value as Record<string, unknown>

  const template = state.info.template as Ui5SelectItemTemplate | undefined
  if (typeof template === 'function')
    return template(value as Record<string, unknown>) ?? undefined
  if (!template)
    return 'text' in value && 'key' in value ? value as Ui5SelectItem : undefined
  if (!row)
    return undefined

  const item: Record<string, unknown> = {}
  for (const property of ['id', 'key', 'text', 'additionalText', 'disabled'] as const) {
    const field = template[property]
    if (field !== undefined)
      item[property] = readItemTemplateValue(row, field)
    else if (property in row)
      item[property] = row[property]
  }
  if (item.key === undefined && item.text !== undefined)
    item.key = item.text
  if (item.text === undefined && item.key !== undefined)
    item.text = item.key
  if (item.key === undefined || item.text === undefined)
    return undefined
  item.key = String(item.key)
  item.text = String(item.text)
  if (item.id !== undefined)
    item.id = String(item.id)
  if (item.additionalText !== undefined)
    item.additionalText = String(item.additionalText)
  return item as Ui5SelectItem
}

function publishBoundSelectItems(contexts: Array<{ getObject?: () => unknown } | undefined>, state: SelectBindingState) {
  if (itemsBinding !== state)
    return
  const items = contexts.flatMap((context) => {
    const value = context?.getObject?.()
    if (value === undefined)
      return []
    const item = materializeSelectItem(value, state)
    return item === undefined ? [] : [item]
  })
  replaceItems(items)
}

function bindSelectItems(
  bindingInput: Ui5SelectBindingInput,
  itemTemplate?: Ui5SelectItemTemplate,
  sorters?: unknown,
  filters?: unknown,
  bindingParameters?: Record<string, unknown>,
) {
  unbindSelectItems(true)
  const info = (typeof bindingInput === 'string'
    ? { path: bindingInput }
    : { ...bindingInput }) as Ui5SelectBindingInfo
  if (itemTemplate !== undefined)
    info.template = itemTemplate
  if (sorters !== undefined)
    info.sorter = sorters
  if (filters !== undefined)
    info.filters = filters
  if (bindingParameters !== undefined)
    info.parameters = bindingParameters
  const resolved = getSelectModelPath(String(info.path ?? ''))
  info.model ??= resolved.modelName
  info.path = resolved.path
  if (!info.path)
    throw new TypeError('Binding Select aggregation "items" requires a path.')
  const itemPath = info.path
  const configuredSorters = info.sorter ?? info.sorters

  const state: SelectBindingState = { info }
  itemsBinding = state
  const model = modelContext.getModel(info.model)
  if (!model) {
    pendingItemsBinding = { info, template: itemTemplate }
    return publicApi
  }
  if (typeof (model as { bindList?: unknown }).bindList !== 'function') {
    itemsBinding = undefined
    throw new Error('No list-binding model is available for sap.m.Select aggregation "items".')
  }
  pendingItemsBinding = undefined

  const listModel = model as {
    bindList: (...args: unknown[]) => SelectListBinding
  }
  const bindingContext = modelContext.getBindingContext(info.model)
  if (!(model instanceof JsonModel) && !itemPath.startsWith('/') && !bindingContext) {
    pendingItemsBinding = { info, template: itemTemplate }
    state.stopContextWatch = watch(
      () => modelContext.getBindingContext(info.model),
      (context) => {
        if (context)
          bindSelectItems(info, itemTemplate)
      },
      { flush: 'sync' },
    )
    return publicApi
  }
  const parameters = info.parameters ?? {}
  const requestedStartIndex = Number(info.startIndex ?? 0)
  const startIndex = Number.isFinite(requestedStartIndex) ? Math.max(0, Math.trunc(requestedStartIndex)) : 0
  const requestedBindingLength = info.length === undefined ? undefined : Number(info.length)
  const bindingLength = requestedBindingLength === undefined
    ? undefined
    : Number.isFinite(requestedBindingLength) ? Math.max(0, Math.trunc(requestedBindingLength)) : 0
  const requestedLength = bindingLength ?? Math.max(1, Number(parameters.$top ?? parameters.pageSize ?? 100))
  const odataPath = itemPath.startsWith('/') || !bindingContext
    ? itemPath
    : `${bindingContext.getPath().replace(/\/$/, '')}/${itemPath.replace(/^\/+/, '')}`
  const binding = model instanceof JsonModel
    ? listModel.bindList(
        itemPath,
        modelContext.getBindingContext(info.model) as never,
        configuredSorters as never,
        info.filters as never,
        parameters,
      )
    : listModel.bindList(odataPath, parameters)
  state.binding = binding
  if (model instanceof JsonModel && info.boundFilters !== undefined)
    binding.filter?.(info.boundFilters, 'ApplicationBound')

  const getContexts = () => binding.getContexts?.(startIndex, bindingLength ?? binding.getLength?.()) ?? binding.contexts?.value ?? []
  if (model instanceof JsonModel && binding.attachChange) {
    state.changeHandler = () => publishBoundSelectItems(getContexts(), state)
    binding.attachChange(state.changeHandler)
    publishBoundSelectItems(getContexts(), state)
  }
  else {
    state.stopWatch = watch(
      () => binding.contexts?.value,
      () => publishBoundSelectItems(getContexts(), state),
      { immediate: true },
    )
    const normalizedSorters = configuredSorters === undefined ? [] : Array.isArray(configuredSorters) ? configuredSorters : [configuredSorters]
    if (binding.applyQuery && (normalizedSorters.length > 0 || info.filters !== undefined || info.boundFilters !== undefined)) {
      void binding.applyQuery(normalizedSorters, info.filters, 'Application', info.boundFilters)
        .then((contexts) => {
          if (startIndex > 0 || bindingLength !== undefined)
            return binding.requestContexts?.(startIndex, requestedLength) ?? contexts
          return contexts
        })
        .then(contexts => publishBoundSelectItems(contexts, state))
        .catch(() => publishBoundSelectItems(getContexts(), state))
    }
    else {
      void binding.requestContexts?.(startIndex, requestedLength)
        .then(contexts => publishBoundSelectItems(contexts, state))
        .catch(() => publishBoundSelectItems(getContexts(), state))
    }
  }
  state.stopContextWatch = watch(
    () => modelContext.getBindingContext(info.model),
    (context) => {
      if (model instanceof JsonModel) {
        binding.setContext?.(context)
      }
      else if (!itemPath.startsWith('/')) {
        bindSelectItems(info, itemTemplate)
      }
    },
    { flush: 'sync' },
  )
  state.stopModelWatch = watch(
    () => modelContext.getModel(info.model),
    (nextModel) => {
      if (nextModel !== model)
        bindSelectItems(info, itemTemplate)
    },
    { flush: 'sync' },
  )
  return publicApi
}

function unbindSelectItems(suppressReset = false) {
  pendingItemsBinding = undefined
  const state = itemsBinding
  itemsBinding = undefined
  state?.stopWatch?.()
  state?.stopContextWatch?.()
  state?.stopModelWatch?.()
  if (state?.changeHandler)
    state.binding?.detachChange?.(state.changeHandler)
  state?.binding?.destroy?.()
  if (!suppressReset)
    replaceItems([])
  return publicApi
}

function replaceItems(items: Ui5SelectItem[]) {
  const previouslySelectedItem = selectedItem.value
  itemCollection.value = [...items]
  if (props.selectedItemId) {
    const item = normalizedItems.value.find(candidate => !candidate.separator && candidate.id === props.selectedItemId)
    if (item)
      selectedKey.value = item.key
  }
  else {
    const retainedItem = previouslySelectedItem && (previouslySelectedItem.id
      ? normalizedItems.value.find(item => !item.separator && item.id === previouslySelectedItem.id)
      : normalizedItems.value.find(item => !item.separator && item.key === previouslySelectedItem.key))
    if (retainedItem) {
      selectedKey.value = retainedItem.key
      selectedItemId.value = retainedItem.id
    }
    else if (previouslySelectedItem) {
      const fallbackIndex = firstEnabledIndex()
      if (fallbackIndex >= 0)
        setSelectedIndex(fallbackIndex)
      else
        clearSelection()
    }
    else {
      selectedItemId.value = normalizedItems.value.find(item => item.key === selectedKey.value)?.id ?? ''
    }
  }
}

function updateItems(items: Ui5SelectItem[]) {
  itemCollection.value = items
  emit('update:items', items)
}

function itemCollectionIndex(value: number | string | Ui5SelectItem) {
  if (typeof value === 'number') {
    const index = Math.trunc(value)
    return index >= 0 && index < itemCollection.value.length ? index : -1
  }
  if (typeof value === 'string') {
    const byId = itemCollection.value.findIndex(item => typeof item !== 'string' && item.id === value)
    if (byId >= 0)
      return byId
    return itemCollection.value.findIndex(item => item === value)
  }
  const byIdentity = itemCollection.value.indexOf(value)
  if (byIdentity >= 0)
    return byIdentity
  if (value.id) {
    const byId = itemCollection.value.findIndex(item => typeof item !== 'string' && item.id === value.id)
    if (byId >= 0)
      return byId
  }
  return itemCollection.value.findIndex(item => typeof item !== 'string' && item.type !== 'Separator' && item.key === value.key)
}

function groupOwnedItemIds(groupIndex: number) {
  const ownedItems: string[] = []
  for (let index = groupIndex + 1; index < normalizedItems.value.length && !normalizedItems.value[index]?.separator; index++) {
    const item = normalizedItems.value[index]
    if (item && !item.disabled)
      ownedItems.push(`${pickerId.value}-option-${index}`)
  }
  return ownedItems.length ? ownedItems.join(' ') : undefined
}

function itemSetPosition(index: number) {
  const item = normalizedItems.value[index]
  if (!item || item.separator || item.disabled)
    return undefined
  const position = normalizedItems.value.slice(0, index).filter(candidate => !candidate.separator && !candidate.disabled).length + 1
  return { 'aria-posinset': position, 'aria-setsize': selectableItemCount.value }
}

function getAriaLabelledBy() {
  return [...ariaLabelledBy.value]
}
function associationId(value: Ui5SelectAssociationValue) {
  return typeof value === 'string' ? value : value.getId()
}
function addAriaLabelledBy(value: Ui5SelectAssociationValue) {
  const id = associationId(value)
  if (id && !ariaLabelledBy.value.includes(id))
    ariaLabelledByOverride.value = [...ariaLabelledBy.value, id]
  return publicApi
}
function removeAriaLabelledBy(value: Ui5SelectAssociationValue | number) {
  const ids = ariaLabelledBy.value
  const index = typeof value === 'number' ? Math.trunc(value) : ids.indexOf(associationId(value))
  if (index < 0 || index >= ids.length)
    return null
  const removed = ids[index] ?? null
  ariaLabelledByOverride.value = ids.filter((_, candidate) => candidate !== index)
  return removed
}
function removeAllAriaLabelledBy() {
  const removed = getAriaLabelledBy()
  ariaLabelledByOverride.value = []
  return removed
}
function styleClassNames(styleClass: string) {
  if (typeof styleClass !== 'string' || /["']/.test(styleClass))
    return []
  return styleClass.trim().split(/\s+/).filter(Boolean)
}
function addStyleClass(styleClass: string, _suppressRerendering = false) {
  customStyleClasses.value = [...new Set([...customStyleClasses.value, ...styleClassNames(styleClass)])]
  return publicApi
}
function removeStyleClass(styleClass: string, _suppressRerendering = false) {
  const toRemove = new Set(styleClassNames(styleClass))
  customStyleClasses.value = customStyleClasses.value.filter(name => !toRemove.has(name))
  return publicApi
}
function toggleStyleClass(styleClass: string, add?: boolean) {
  for (const name of styleClassNames(styleClass)) {
    const exists = customStyleClasses.value.includes(name)
    if (add ?? !exists)
      addStyleClass(name)
    else
      removeStyleClass(name)
  }
  return publicApi
}
function hasStyleClass(styleClass: string) {
  const names = styleClassNames(styleClass)
  return names.length > 0 && names.every(name => customStyleClasses.value.includes(name))
}
function getControlFocusDomRef() {
  if (busyIndicatorVisible.value)
    return rootRef.value?.querySelector<HTMLElement>('.sapUiLocalBusyIndicator') ?? rootRef.value ?? null
  return rootRef.value ?? null
}

function getCustomDataKey(entry: Ui5SelectCustomData) {
  return typeof entry.getKey === 'function' ? entry.getKey() : entry.key
}
function getCustomDataValue(entry: Ui5SelectCustomData) {
  return typeof entry.getValue === 'function' ? entry.getValue() : entry.value
}
function isValidCustomDataKey(key: string) {
  return /^\w[\w.-]*$/.test(key) && !key.startsWith('sap-ui')
}
function customDataEntry(key: string, value: unknown, writeToDom = false): Ui5SelectCustomData {
  return {
    key,
    value,
    writeToDom,
    getKey() { return this.key ?? '' },
    getValue() { return this.value },
    getWriteToDom() { return this.writeToDom ?? false },
    setValue(nextValue) {
      this.value = nextValue
      return this
    },
    setWriteToDom(nextValue) {
      this.writeToDom = nextValue
      return this
    },
  }
}
function getCustomData() {
  return [...customDataItems.value]
}
function syncCustomDataDomAttributes() {
  const attributes = new Map<string, string>()
  for (const entry of customDataItems.value) {
    const key = getCustomDataKey(entry)
    const value = getCustomDataValue(entry)
    const writeToDom = entry.getWriteToDom?.() ?? entry.writeToDom ?? false
    if (key && writeToDom && isValidCustomDataKey(key) && typeof value === 'string')
      attributes.set(key, value)
  }
  for (const key of customDataDomKeys) {
    if (!attributes.has(key))
      rootRef.value?.removeAttribute(`data-${key}`)
  }
  customDataDomKeys.clear()
  for (const [key, value] of attributes) {
    rootRef.value?.setAttribute(`data-${key}`, value)
    customDataDomKeys.add(key)
  }
}
function addCustomData(value: Ui5SelectCustomData | null | undefined) {
  if (value) {
    const items = [...customDataItems.value]
    const existingIndex = items.indexOf(value)
    if (existingIndex >= 0)
      items.splice(existingIndex, 1)
    items.push(value)
    customDataItems.value = items
    syncCustomDataDomAttributes()
  }
  return publicApi
}
function insertCustomData(value: Ui5SelectCustomData | null | undefined, index: number) {
  if (value) {
    const existingIndex = customDataItems.value.indexOf(value)
    const items = [...customDataItems.value]
    if (existingIndex >= 0)
      items.splice(existingIndex, 1)
    items.splice(Math.max(0, Math.min(index, items.length)), 0, value)
    customDataItems.value = items
    syncCustomDataDomAttributes()
  }
  return publicApi
}
function removeCustomData(valueOrIndex: number | string | Ui5SelectCustomData) {
  const index = typeof valueOrIndex === 'number'
    ? valueOrIndex
    : typeof valueOrIndex === 'string'
      ? customDataItems.value.findIndex(entry => entry.getId?.() === valueOrIndex)
      : customDataItems.value.indexOf(valueOrIndex)
  if (index < 0 || index >= customDataItems.value.length)
    return null
  const items = [...customDataItems.value]
  const removed = items.splice(index, 1)[0] ?? null
  customDataItems.value = items
  syncCustomDataDomAttributes()
  return removed
}
function removeAllCustomData() {
  const removed = [...customDataItems.value]
  customDataItems.value = []
  syncCustomDataDomAttributes()
  return removed
}
function destroyCustomData() {
  for (const entry of removeAllCustomData())
    entry.destroy?.()
  return publicApi
}
function indexOfCustomData(value: Ui5SelectCustomData) {
  return customDataItems.value.indexOf(value)
}
function getLayoutData() {
  return layoutData.value
}
function setLayoutData(value: unknown | null) {
  layoutData.value = value
  return publicApi
}
function destroyLayoutData() {
  const value = layoutData.value as { destroy?: () => unknown } | null
  layoutData.value = null
  value?.destroy?.()
  return publicApi
}
function setCustomData(key: string, value: unknown, writeToDom = false) {
  const existing = customDataItems.value.find(entry => getCustomDataKey(entry) === key)
  if (value === null) {
    if (existing) {
      removeCustomData(existing)
      existing.destroy?.()
    }
    syncCustomDataDomAttributes()
    return publicApi
  }
  if (existing) {
    if (existing.setValue) {
      existing.setValue(value)
    }
    else {
      existing.value = value
    }
    if (existing.setWriteToDom)
      existing.setWriteToDom(writeToDom)
    else
      existing.writeToDom = writeToDom
    customDataItems.value = [...customDataItems.value]
  }
  else {
    customDataItems.value = [...customDataItems.value, customDataEntry(key, value, writeToDom)]
  }
  syncCustomDataDomAttributes()
  return publicApi
}
function data(): Record<string, unknown>
function data(key: string): unknown | null
function data(values: Record<string, unknown> | null): Ui5SelectPublicApi
function data(key: string, value: unknown, writeToDom?: boolean): Ui5SelectPublicApi
function data(...args: unknown[]): Record<string, unknown> | unknown | null | Ui5SelectPublicApi {
  if (args.length === 0) {
    return Object.fromEntries(customDataItems.value.flatMap((entry) => {
      const key = getCustomDataKey(entry)
      return key === undefined ? [] : [[key, getCustomDataValue(entry)]]
    }))
  }
  if (args.length === 1) {
    const [argument] = args
    if (argument === null) {
      destroyCustomData()
      return publicApi
    }
    if (typeof argument === 'string') {
      const entry = customDataItems.value.find(candidate => getCustomDataKey(candidate) === argument)
      return entry ? getCustomDataValue(entry) : null
    }
    if (argument && typeof argument === 'object') {
      for (const [key, value] of Object.entries(argument))
        setCustomData(key, value)
      return publicApi
    }
    throw new TypeError('data() expects a key, a key/value map, or null.')
  }
  if (args.length === 2 || args.length === 3) {
    const [key, value, writeToDom = false] = args
    if (typeof key !== 'string')
      throw new TypeError('data(key, value) requires a string key.')
    return setCustomData(key, value, Boolean(writeToDom))
  }
  throw new TypeError('data() accepts between zero and three arguments.')
}

function getOriginInfo(propertyName: string) {
  const value = publicApi.getProperty(propertyName as keyof Ui5SelectManagedPropertyValues)
  if (!(value instanceof String))
    return null
  const originInfo = (value as string & { originInfo?: unknown }).originInfo
  return originInfo && typeof originInfo === 'object'
    ? originInfo as { source: string, locale: string }
    : null
}
function getParent() {
  return componentInstance?.parent?.exposed ?? null
}
function getInterface() {
  return publicApi
}
function getDependentObjects() {
  return [...dependentValues.value]
}
function setDependentParent(value: unknown, parent: unknown) {
  if (!value || typeof value !== 'object')
    return
  const child = value as {
    setParent?: (parent: unknown) => unknown
    setModel?: (model: object, name?: string) => unknown
    setBindingContext?: (context: Ui5ModelBindingContext, name?: string) => unknown
  }
  if (typeof child.setParent === 'function')
    child.setParent(parent)
  if (parent === publicApi) {
    for (const [name, model] of modelContext.getOwnModels())
      child.setModel?.(model, name)
  }
}
function addManagedAggregation(values: Ref<unknown[]>, value: unknown, index?: number) {
  if (value == null)
    return publicApi
  const next = [...values.value]
  const existingIndex = next.indexOf(value)
  if (existingIndex >= 0)
    next.splice(existingIndex, 1)
  const position = index == null ? next.length : Math.max(0, Math.min(Math.trunc(index), next.length))
  next.splice(position, 0, value)
  values.value = next
  setDependentParent(value, publicApi)
  return publicApi
}
function removeManagedAggregation(values: Ref<unknown[]>, valueOrIndex: unknown) {
  const index = typeof valueOrIndex === 'number' ? Math.trunc(valueOrIndex) : values.value.indexOf(valueOrIndex)
  if (index < 0 || index >= values.value.length)
    return null
  const [removed] = values.value.splice(index, 1)
  if (removed && typeof removed === 'object')
    setDependentParent(removed, null)
  values.value = [...values.value]
  return removed ?? null
}
function findAggregatedObjects(recursive = false, predicate?: (object: unknown) => boolean, includeBindingTemplates = false) {
  const found: unknown[] = []
  const visited = new Set<unknown>([publicApi])
  function visitChild(child: unknown) {
    if (!child || (typeof child !== 'object' && typeof child !== 'function') || typeof (child as { getId?: unknown }).getId !== 'function')
      return
    if (!predicate || predicate(child))
      found.push(child)
    if (recursive && !visited.has(child)) {
      visited.add(child)
      visit(child as { getMetadata?: () => { getAllAggregations?: () => Record<string, { multiple?: boolean }> }, getAggregation?: (name: string) => unknown })
    }
  }
  function visit(owner: { getMetadata?: () => { getAllAggregations?: () => Record<string, { multiple?: boolean }> }, getAggregation?: (name: string) => unknown, getBindingInfo?: (name: string) => { template?: unknown } | undefined }) {
    const aggregations = owner.getMetadata?.().getAllAggregations?.() ?? {}
    for (const name of Object.keys(aggregations)) {
      if (includeBindingTemplates)
        visitChild(owner.getBindingInfo?.(name)?.template)
      const value = owner.getAggregation?.(name)
      for (const child of Array.isArray(value) ? value : [value])
        visitChild(child)
    }
  }
  visit(publicApi)
  return found
}
function placeAt(reference: string | Element, position: 'first' | 'last' | 'only' | number = 'last') {
  const root = rootRef.value
  const target = typeof reference === 'string' ? document.getElementById(reference) : reference
  if (!root || !target)
    return publicApi
  if (position === 'only')
    target.replaceChildren(root)
  else if (position === 'first')
    target.insertBefore(root, target.firstChild)
  else if (position === 'last')
    target.appendChild(root)
  else
    target.insertBefore(root, target.childNodes[position] ?? null)
  return publicApi
}
function attachBrowserEvent(eventType: string, handler: (event: Event) => unknown, listener?: unknown) {
  if (!eventType || typeof handler !== 'function')
    return publicApi
  const registration: typeof browserEventRegistrations[number] = { eventType, handler, listener: listener ?? publicApi, proxy: ((event: Event) => handler.call(listener ?? publicApi, event)) as EventListener }
  browserEventRegistrations.push(registration)
  if (rootRef.value) {
    registration.element = rootRef.value
    for (const type of eventType.trim().split(/\s+/).filter(Boolean))
      registration.element.addEventListener(type, registration.proxy)
  }
  return publicApi
}
function detachBrowserEvent(eventType: string, handler: (event: Event) => unknown, listener?: unknown) {
  for (let index = browserEventRegistrations.length - 1; index >= 0; index--) {
    const registration = browserEventRegistrations[index]!
    if (registration.eventType !== eventType || registration.handler !== handler || registration.listener !== (listener ?? publicApi))
      continue
    if (registration.element) {
      for (const type of eventType.trim().split(/\s+/).filter(Boolean))
        registration.element.removeEventListener(type, registration.proxy)
    }
    browserEventRegistrations.splice(index, 1)
  }
  return publicApi
}
function bindBrowserEvents() {
  for (const registration of browserEventRegistrations) {
    if (registration.element === rootRef.value || !rootRef.value)
      continue
    registration.element = rootRef.value
    for (const type of registration.eventType.trim().split(/\s+/).filter(Boolean))
      registration.element.addEventListener(type, registration.proxy)
  }
}
function bindEventDelegates() {
  const root = rootRef.value
  if (!root)
    return
  for (const registration of eventDelegates) {
    if (registration.nativeListeners.length)
      continue
    for (const eventName of Object.keys(registration.delegate)) {
      const callback = registration.delegate[eventName]
      if (!/^on[a-z]/.test(eventName) || typeof callback !== 'function')
        continue
      const type = eventName.slice(2).toLowerCase()
      const handler = ((event: Event) => (callback as (event: Event) => unknown).call(registration.listener, event)) as EventListener
      root.addEventListener(type, handler)
      registration.nativeListeners.push({ type, handler })
    }
  }
}
function addEventDelegate(delegate: Ui5EventDelegate, listener?: unknown) {
  if (!delegate || typeof delegate !== 'object')
    throw new TypeError('An event delegate object is required.')
  const registration = { delegate, listener: listener ?? delegate, nativeListeners: [] as Array<{ type: string, handler: EventListener }> }
  eventDelegates.push(registration)
  const root = rootRef.value
  if (root) {
    for (const eventName of Object.keys(delegate)) {
      const callback = delegate[eventName]
      if (!/^on[a-z]/.test(eventName) || typeof callback !== 'function')
        continue
      const type = eventName.slice(2).toLowerCase()
      const handler = ((event: Event) => (callback as (event: Event) => unknown).call(registration.listener, event)) as EventListener
      root.addEventListener(type, handler)
      registration.nativeListeners.push({ type, handler })
    }
  }
  return publicApi
}
function removeEventDelegate(delegate: Ui5EventDelegate) {
  for (let index = eventDelegates.length - 1; index >= 0; index--) {
    const registration = eventDelegates[index]!
    if (registration.delegate !== delegate)
      continue
    for (const listener of registration.nativeListeners)
      rootRef.value?.removeEventListener(listener.type, listener.handler)
    eventDelegates.splice(index, 1)
  }
  return publicApi
}
function notifyEventDelegates(methodName: 'onBeforeRendering' | 'onAfterRendering') {
  for (const registration of [...eventDelegates]) {
    const callback = registration.delegate[methodName]
    if (typeof callback === 'function')
      (callback as () => unknown).call(registration.listener)
  }
}
function applySettings(settings: Record<string, unknown>) {
  for (const [name, value] of Object.entries(settings)) {
    if (name === 'id') {
      if (value != null && String(value) !== controlId.value)
        throw new Error('The id setting cannot be changed after the Vue component is mounted.')
    }
    else if (ui5SelectMetadata.hasProperty(name)) {
      publicApi.setProperty(name as keyof Ui5SelectManagedPropertyValues, value as never)
    }
    else if (ui5SelectMetadata.hasAggregation(name)) {
      const aggregation = ui5SelectMetadata.getManagedAggregation(name)
      if (aggregation?.multiple) {
        for (const child of Array.isArray(value) ? value : [value])
          publicApi.addAggregation(name, child)
      }
      else {
        publicApi.setAggregation(name, value)
      }
    }
    else if (ui5SelectMetadata.hasAssociation(name)) {
      publicApi.setAssociation(name, value as string | { getId: () => string } | Array<string | { getId: () => string }> | null)
    }
    else if (ui5SelectMetadata.hasEvent(name) && typeof value === 'function') {
      publicApi.attachEvent(name, value as Ui5ManagedObjectEventHandler)
    }
    else if (name === 'models' && value && typeof value === 'object') {
      for (const [modelName, model] of Object.entries(value))
        modelContext.setModel(model, modelName)
    }
    else if (name === 'bindingContexts' && value && typeof value === 'object') {
      for (const [modelName, context] of Object.entries(value))
        publicApi.setBindingContext(context as Ui5ModelBindingContext, modelName)
    }
    else {
      throw new Error(`Unknown setting "${name}" on sap.m.Select.`)
    }
  }
  return publicApi
}
function clone(idSuffix?: string, _localIds?: string[], options: Record<string, unknown> = {}) {
  if (!componentInstance?.type)
    throw new Error('The Vue component type is unavailable for cloning.')
  const cloneId = props.id ? `${props.id}-${idSuffix || `clone-${generatedId}`}` : undefined
  return h(componentInstance.type, { ...props, ...options, id: cloneId, items: [...itemCollection.value] })
}
function destroyControl() {
  if (destroyed.value)
    return
  destroyed.value = true
  closePicker()
  clearTimeout(busyIndicatorTimer)
  unbindSelectItems(true)
  for (const state of selectPropertyBindings.values())
    disposeSelectPropertyBinding(state)
  selectPropertyBindings.clear()
  for (const [modelName, state] of selectObjectBindings) {
    state.stopContextWatch?.()
    state.stopModelWatch?.()
    if (state.onChange)
      state.binding?.detachChange?.(state.onChange)
    state.binding?.destroy?.()
    modelContext.setBindingContext(undefined, modelName)
  }
  selectObjectBindings.clear()
  for (const registration of browserEventRegistrations) {
    if (registration.element) {
      for (const type of registration.eventType.trim().split(/\s+/).filter(Boolean))
        registration.element.removeEventListener(type, registration.proxy)
    }
  }
  browserEventRegistrations.length = 0
  for (const registration of eventDelegates) {
    for (const listener of registration.nativeListeners)
      rootRef.value?.removeEventListener(listener.type, listener.handler)
  }
  eventDelegates.length = 0
  dependentValues.value = []
  dragDropConfigValues.value = []
  associationValues.clear()
  return undefined
}
function getAssociation(name: string, defaultForCreation?: null | string[]) {
  if (!ui5SelectMetadata.getAssociation(name))
    throw new Error(`Unknown association "${name}" on sap.m.Select.`)
  let value = associationValues.get(name)
  if (value == null && defaultForCreation !== undefined) {
    value = defaultForCreation
    associationValues.set(name, value)
  }
  return Array.isArray(value) ? [...value] : value ?? null
}
function normalizeAssociationValue(value: string | { getId: () => string }) {
  return typeof value === 'string' ? value : value.getId()
}
function setAssociation(name: string, value: string | { getId: () => string } | Array<string | { getId: () => string }> | null) {
  const metadata = ui5SelectMetadata.getAssociation(name)
  if (!metadata)
    throw new Error(`Unknown association "${name}" on sap.m.Select.`)
  if (metadata.multiple ? value != null && !Array.isArray(value) : Array.isArray(value))
    throw new TypeError(`Association "${name}" has invalid cardinality.`)
  const normalized = Array.isArray(value) ? value.map(normalizeAssociationValue) : value == null ? null : normalizeAssociationValue(value)
  associationValues.set(name, normalized)
  if (name === 'ariaLabelledBy')
    ariaLabelledByOverride.value = (normalized as string[] | null) ?? []
  else if (name === 'selectedItem')
    publicApi.setSelectedItem(normalized as string | null)
  return publicApi
}
function addAssociation(name: string, value: string | { getId: () => string }) {
  const metadata = ui5SelectMetadata.getAssociation(name)
  if (!metadata)
    throw new Error(`Unknown association "${name}" on sap.m.Select.`)
  if (!metadata.multiple)
    throw new Error(`Association "${name}" has cardinality 0..1.`)
  const values = getAssociation(name, []) as string[]
  values.push(normalizeAssociationValue(value))
  return setAssociation(name, values)
}
function removeAssociation(name: string, value: string | number | { getId: () => string }) {
  const metadata = ui5SelectMetadata.getAssociation(name)
  if (!metadata)
    throw new Error(`Unknown association "${name}" on sap.m.Select.`)
  if (!metadata.multiple)
    throw new Error(`Association "${name}" has cardinality 0..1.`)
  const values = getAssociation(name, []) as string[]
  const index = typeof value === 'number' ? Math.trunc(value) : values.indexOf(normalizeAssociationValue(value))
  if (index < 0 || index >= values.length)
    return null
  const [removed] = values.splice(index, 1)
  setAssociation(name, values)
  return removed ?? null
}
function removeAllAssociation(name: string) {
  const metadata = ui5SelectMetadata.getAssociation(name)
  if (!metadata)
    throw new Error(`Unknown association "${name}" on sap.m.Select.`)
  if (!metadata.multiple)
    throw new Error(`Association "${name}" has cardinality 0..1.`)
  const values = getAssociation(name, []) as string[]
  associationValues.delete(name)
  if (name === 'ariaLabelledBy')
    ariaLabelledByOverride.value = []
  return values
}
function getAggregation(name: string, defaultForCreation?: unknown): unknown {
  const metadata = ui5SelectMetadata.getAggregation(name)
  if (!metadata)
    throw new Error(`Unknown aggregation "${name}" on sap.m.Select.`)
  if (name === 'items')
    return [...itemCollection.value]
  if (name === 'layoutData')
    return layoutData.value
  if (name === 'dependents')
    return getDependentObjects()
  if (name === 'dragDropConfig')
    return [...dragDropConfigValues.value]
  if (aggregationValues.has(name))
    return aggregationValues.get(name)
  if (defaultForCreation !== undefined) {
    aggregationValues.set(name, defaultForCreation)
    return defaultForCreation
  }
  return metadata.multiple ? [] : null
}
function setAggregation(name: string, value: unknown) {
  const metadata = ui5SelectMetadata.getAggregation(name)
  if (!metadata)
    throw new Error(`Unknown aggregation "${name}" on sap.m.Select.`)
  if (metadata.multiple && value != null && !Array.isArray(value))
    throw new TypeError(`Aggregation "${name}" accepts an array.`)
  if (!metadata.multiple && Array.isArray(value))
    throw new TypeError(`Aggregation "${name}" has cardinality 0..1.`)
  if (name === 'items') {
    replaceItems((value as Ui5SelectItem[] | null) ?? [])
  }
  else if (name === 'layoutData') {
    layoutData.value = value ?? null
  }
  else if (name === 'dependents') {
    for (const child of dependentValues.value)
      setDependentParent(child, null)
    dependentValues.value = [...((value as unknown[] | null) ?? [])]
    dependentValues.value.forEach(child => setDependentParent(child, publicApi))
  }
  else if (name === 'dragDropConfig') {
    dragDropConfigValues.value = [...((value as unknown[] | null) ?? [])]
  }
  else {
    aggregationValues.set(name, value ?? (metadata.multiple ? [] : null))
  }
  return publicApi
}
function addAggregation(name: string, value: unknown) {
  if (name === 'items')
    return publicApi.addItem(value as Ui5SelectItem)
  if (name === 'dependents')
    return publicApi.addDependent(value)
  if (name === 'dragDropConfig')
    return publicApi.addDragDropConfig(value)
  const current = getAggregation(name, [])
  if (!Array.isArray(current))
    throw new Error(`Aggregation "${name}" is not multiple.`)
  return setAggregation(name, [...current, value])
}
function insertAggregation(name: string, value: unknown, index: number) {
  if (name === 'items')
    return publicApi.insertItem(value as Ui5SelectItem, index)
  if (name === 'dependents')
    return publicApi.insertDependent(value, index)
  if (name === 'dragDropConfig')
    return publicApi.insertDragDropConfig(value, index)
  const current = getAggregation(name, [])
  if (!Array.isArray(current))
    throw new Error(`Aggregation "${name}" is not multiple.`)
  const next = [...current]
  next.splice(Math.max(0, Math.min(Math.trunc(index), next.length)), 0, value)
  return setAggregation(name, next)
}
function removeAggregation(name: string, valueOrIndex: unknown) {
  if (name === 'items')
    return publicApi.removeItem(valueOrIndex as number | string | Ui5SelectItem)
  if (name === 'dependents')
    return publicApi.removeDependent(valueOrIndex)
  if (name === 'dragDropConfig')
    return publicApi.removeDragDropConfig(valueOrIndex)
  const current = getAggregation(name, [])
  if (!Array.isArray(current))
    throw new Error(`Aggregation "${name}" is not multiple.`)
  const index = typeof valueOrIndex === 'number' ? Math.trunc(valueOrIndex) : current.indexOf(valueOrIndex)
  if (index < 0 || index >= current.length)
    return null
  const next = [...current]
  const [removed] = next.splice(index, 1)
  setAggregation(name, next)
  return removed ?? null
}
function removeAllAggregation(name: string) {
  const current = getAggregation(name)
  if (!Array.isArray(current))
    throw new Error(`Aggregation "${name}" is not multiple.`)
  setAggregation(name, [])
  return current
}
function destroyAggregation(name: string) {
  const aggregation = getAggregation(name)
  const values = Array.isArray(aggregation) ? aggregation : [aggregation]
  for (const value of values) {
    if (value && typeof value === 'object' && typeof (value as { destroy?: unknown }).destroy === 'function')
      (value as { destroy: () => unknown }).destroy()
  }
  if (ui5SelectMetadata.getAggregation(name)?.multiple)
    setAggregation(name, [])
  else setAggregation(name, null)
  return publicApi
}
function getIndexInManagedAggregation(values: unknown[], value: unknown) {
  return values.indexOf(value)
}
function destroyManagedAggregation(values: Ref<unknown[]>) {
  for (const value of values.value) {
    if (value && typeof value === 'object' && typeof (value as { destroy?: unknown }).destroy === 'function')
      (value as { destroy: () => unknown }).destroy()
    else if (value && typeof value === 'object')
      setDependentParent(value, null)
  }
  values.value = []
  return publicApi
}
function handleSelectStart(event: Event) {
  if (!textSelectionAllowed.value) {
    event.preventDefault()
    event.stopPropagation()
  }
}
publicApi = {
  getMetadata: () => ui5SelectMetadata,
  isA: (typeName: string | string[]) => ui5SelectMetadata.isA(typeName),
  getOriginInfo,
  isDestroyed: () => destroyed.value,
  getInterface,
  getParent,
  toString: () => `Element ${ui5SelectMetadata.getName()}#${controlId.value}`,
  applySettings,
  clone,
  destroy: destroyControl,
  findElements: findAggregatedObjects,
  findAggregatedObjects,
  placeAt,
  allowTextSelection: (allow: boolean) => {
    textSelectionAllowed.value = Boolean(allow)
    return publicApi
  },
  isFocusable: () => controlProps.enabled && controlProps.visible && (busyIndicatorVisible.value || Number(rootRef.value?.getAttribute('tabindex') ?? -1) >= 0),
  addEventDelegate,
  removeEventDelegate,
  getControlsByFieldGroup: getControlsByFieldGroupId,
  getControlsByFieldGroupId,
  checkFieldGroupIds,
  getFieldHelpDisplay: () => getAssociation('fieldHelpDisplay') as string | null,
  setFieldHelpDisplay: (value: string | { getId: () => string } | null) => setAssociation('fieldHelpDisplay', value),
  getDependents: getDependentObjects,
  addDependent: (value: unknown) => addManagedAggregation(dependentValues, value),
  insertDependent: (value: unknown, index: number) => addManagedAggregation(dependentValues, value, index),
  removeDependent: (value: unknown) => removeManagedAggregation(dependentValues, value),
  removeAllDependents: () => {
    const removed = getDependentObjects()
    dependentValues.value = []
    removed.forEach(child => setDependentParent(child, null))
    return removed
  },
  indexOfDependent: (value: unknown) => getIndexInManagedAggregation(dependentValues.value, value),
  destroyDependents: () => destroyManagedAggregation(dependentValues),
  getDragDropConfig: () => [...dragDropConfigValues.value],
  addDragDropConfig: (value: unknown) => addManagedAggregation(dragDropConfigValues, value),
  insertDragDropConfig: (value: unknown, index: number) => addManagedAggregation(dragDropConfigValues, value, index),
  removeDragDropConfig: (value: unknown) => removeManagedAggregation(dragDropConfigValues, value),
  removeAllDragDropConfig: () => {
    const removed = [...dragDropConfigValues.value]
    dragDropConfigValues.value = []
    return removed
  },
  indexOfDragDropConfig: (value: unknown) => getIndexInManagedAggregation(dragDropConfigValues.value, value),
  destroyDragDropConfig: () => destroyManagedAggregation(dragDropConfigValues),
  getAssociation,
  setAssociation,
  addAssociation,
  removeAssociation,
  removeAllAssociation,
  getAggregation,
  setAggregation,
  addAggregation,
  insertAggregation,
  removeAggregation,
  removeAllAggregation,
  destroyAggregation,
  indexOfAggregation: (name: string, value: unknown) => {
    const aggregation = getAggregation(name)
    return Array.isArray(aggregation) ? aggregation.indexOf(value) : aggregation === value ? 0 : -1
  },
  prop(name: string, ...values: [unknown] | []) {
    if (!ui5SelectMetadata.hasProperty(name))
      return undefined
    if (values.length === 0)
      return publicApi.getProperty(name as keyof Ui5SelectManagedPropertyValues)
    return publicApi.setProperty(name as keyof Ui5SelectManagedPropertyValues, values[0] as never)
  },
  attachEvent: (...args: unknown[]) => attachManagedEvent(String(args[0] ?? ''), args.slice(1)),
  attachEventOnce: (...args: unknown[]) => attachManagedEvent(String(args[0] ?? ''), args.slice(1), true),
  detachEvent: (eventId: string, handler: Ui5ManagedObjectEventHandler, listener?: unknown) => detachManagedEvent(eventId, handler, listener),
  fireEvent(eventId: string, ...args: unknown[]) {
    const hasParameters = typeof args[0] !== 'boolean'
    const parameters = (hasParameters && args[0] && typeof args[0] === 'object' ? args[0] : {}) as Record<string, unknown>
    const allowPreventDefault = (hasParameters ? args[1] : args[0]) === true
    const enableEventBubbling = (hasParameters ? args[2] : args[1]) === true
    return fireManagedEvent(eventId, parameters, allowPreventDefault, enableEventBubbling)
  },
  attachFormatError: (...args: unknown[]) => attachManagedEvent('formatError', args),
  detachFormatError: (handler: Ui5ManagedObjectEventHandler, listener?: unknown) => detachManagedEvent('formatError', handler, listener),
  fireFormatError: (parameters: Record<string, unknown> = {}, allowPreventDefault = false, enableEventBubbling = false) => fireManagedEvent('formatError', parameters, allowPreventDefault, enableEventBubbling),
  attachModelContextChange: (...args: unknown[]) => attachManagedEvent('modelContextChange', args),
  detachModelContextChange: (handler: Ui5ManagedObjectEventHandler, listener?: unknown) => detachManagedEvent('modelContextChange', handler, listener),
  fireModelContextChange: (parameters: Record<string, unknown> = {}, allowPreventDefault = false, enableEventBubbling = false) => fireManagedEvent('modelContextChange', parameters, allowPreventDefault, enableEventBubbling),
  attachParseError: (...args: unknown[]) => attachManagedEvent('parseError', args),
  detachParseError: (handler: Ui5ManagedObjectEventHandler, listener?: unknown) => detachManagedEvent('parseError', handler, listener),
  fireParseError: (parameters: Record<string, unknown> = {}, allowPreventDefault = false, enableEventBubbling = false) => fireManagedEvent('parseError', parameters, allowPreventDefault, enableEventBubbling),
  attachValidationError: (...args: unknown[]) => attachManagedEvent('validationError', args),
  detachValidationError: (handler: Ui5ManagedObjectEventHandler, listener?: unknown) => detachManagedEvent('validationError', handler, listener),
  fireValidationError: (parameters: Record<string, unknown> = {}, allowPreventDefault = false, enableEventBubbling = false) => fireManagedEvent('validationError', parameters, allowPreventDefault, enableEventBubbling),
  attachValidationSuccess: (...args: unknown[]) => attachManagedEvent('validationSuccess', args),
  detachValidationSuccess: (handler: Ui5ManagedObjectEventHandler, listener?: unknown) => detachManagedEvent('validationSuccess', handler, listener),
  fireValidationSuccess: (parameters: Record<string, unknown> = {}, allowPreventDefault = false, enableEventBubbling = false) => fireManagedEvent('validationSuccess', parameters, allowPreventDefault, enableEventBubbling),
  getProperty: (name) => {
    const getterName = `get${name[0]?.toUpperCase()}${name.slice(1)}` as keyof Ui5SelectPublicApi
    const getter = (publicApi as unknown as Record<string, unknown>)[getterName]
    const propertyValue = (controlProps as unknown as Record<string, unknown>)[name]
    return (typeof getter === 'function' ? getter.call(publicApi) : propertyValue) as never
  },
  setProperty: (name, value) => {
    if (name === 'selectedKey')
      publicApi.setSelectedKey(value as string)
    else if (name === 'selectedItemId')
      publicApi.setSelectedItemId(value as string)
    else if (name === 'fieldGroupIds')
      publicApi.setFieldGroupIds(value as string[])
    else
      setSelectProperty(name as Exclude<keyof Ui5SelectPropertyValues, 'fieldGroupIds'>, value as never)
    return publicApi
  },
  addStyleClass,
  removeStyleClass,
  toggleStyleClass,
  hasStyleClass,
  getFieldGroupIds,
  setFieldGroupIds,
  triggerValidateFieldGroup,
  getAriaLabelledBy,
  addAriaLabelledBy,
  removeAriaLabelledBy,
  removeAllAriaLabelledBy,
  getCustomData,
  addCustomData,
  insertCustomData,
  removeCustomData,
  removeAllCustomData,
  indexOfCustomData,
  destroyCustomData,
  data,
  getLayoutData,
  setLayoutData,
  destroyLayoutData,
  attachBrowserEvent,
  detachBrowserEvent,
  attachChange: (...args: unknown[]) => attachSelectEvent('change', args),
  detachChange: (handler, listener) => detachSelectEvent('change', handler, listener),
  fireChange(parameters = {}) {
    const selectedItem = parameters.selectedItem
    const previousSelectedItem = parameters.previousSelectedItem
    const selected = typeof selectedItem === 'string'
      ? normalizedItems.value.find(item => !item.separator && item.key === selectedItem)
      : selectedItem && 'key' in selectedItem ? selectedItem : undefined
    const previous = typeof previousSelectedItem === 'string'
      ? normalizedItems.value.find(item => !item.separator && item.key === previousSelectedItem)
      : previousSelectedItem && 'key' in previousSelectedItem ? previousSelectedItem : undefined
    if (selected) {
      selectionOnFocus.value = selected.key ?? ''
      selectionItemIdOnFocus.value = selected.id ?? ''
    }
    dispatchSelectEvent('change', {
      selectedItem: selected ? { ...(selected.id ? { id: selected.id } : {}), key: selected.key, text: selected.text } : undefined,
      previousSelectedItem: previous ? { ...(previous.id ? { id: previous.id } : {}), key: previous.key, text: previous.text } : undefined,
    })
    return publicApi
  },
  attachLiveChange: (...args: unknown[]) => attachSelectEvent('liveChange', args),
  detachLiveChange: (handler, listener) => detachSelectEvent('liveChange', handler, listener),
  fireLiveChange(parameters = {}) {
    const selectedItem = parameters.selectedItem
    const selected = typeof selectedItem === 'string'
      ? normalizedItems.value.find(item => !item.separator && item.key === selectedItem)
      : selectedItem && 'key' in selectedItem ? selectedItem : undefined
    dispatchSelectEvent('liveChange', {
      selectedItem: selected ? { ...(selected.id ? { id: selected.id } : {}), key: selected.key, text: selected.text } : undefined,
    })
    return publicApi
  },
  attachBeforeOpen: (...args: unknown[]) => attachSelectEvent('beforeOpen', args),
  detachBeforeOpen: (handler, listener) => detachSelectEvent('beforeOpen', handler, listener),
  fireBeforeOpen: () => dispatchSelectEvent('beforeOpen'),
  attachValidateFieldGroup: (...args: unknown[]) => attachSelectEvent('validateFieldGroup', args),
  detachValidateFieldGroup: (handler, listener) => detachSelectEvent('validateFieldGroup', handler, listener),
  fireValidateFieldGroup: parameters => dispatchSelectEvent('validateFieldGroup', { fieldGroupIds: [...parameters.fieldGroupIds] }),
  getName: () => controlProps.name ?? '',
  setName(value) {
    setSelectProperty('name', value)
    return publicApi
  },
  getVisible: () => controlProps.visible,
  setVisible(value) {
    setSelectProperty('visible', value)
    return publicApi
  },
  getBlocked: () => controlProps.blocked,
  setBlocked(value) {
    setSelectProperty('blocked', value)
    return publicApi
  },
  getBusy: () => controlProps.busy,
  setBusy(value) {
    setSelectProperty('busy', value)
    return publicApi
  },
  isBusy: () => controlProps.busy,
  getBusyIndicatorDelay: () => controlProps.busyIndicatorDelay,
  setBusyIndicatorDelay(value) {
    setSelectProperty('busyIndicatorDelay', value)
    return publicApi
  },
  getBusyIndicatorSize: () => controlProps.busyIndicatorSize,
  setBusyIndicatorSize(value) {
    setSelectProperty('busyIndicatorSize', value)
    return publicApi
  },
  getEnabled: () => controlProps.enabled,
  setEnabled(value) {
    setSelectProperty('enabled', value)
    return publicApi
  },
  getEditable: () => controlProps.editable,
  setEditable(value) {
    setSelectProperty('editable', value)
    return publicApi
  },
  getWidth: () => controlProps.width ?? 'auto',
  setWidth(value) {
    setSelectProperty('width', value)
    return publicApi
  },
  getMaxWidth: () => controlProps.maxWidth,
  setMaxWidth(value) {
    setSelectProperty('maxWidth', value)
    return publicApi
  },
  getIcon: () => controlProps.icon,
  setIcon(value) {
    setSelectProperty('icon', value)
    return publicApi
  },
  getTooltip: () => controlProps.tooltip,
  setTooltip(value) {
    setSelectProperty('tooltip', value)
    return publicApi
  },
  getTooltip_AsString: () => controlProps.tooltip,
  getTooltip_Text: () => controlProps.tooltip || null,
  destroyTooltip() {
    setSelectProperty('tooltip', '')
    return publicApi
  },
  getType: () => controlProps.type,
  setType(value) {
    setSelectProperty('type', value)
    return publicApi
  },
  getAutoAdjustWidth: () => controlProps.autoAdjustWidth,
  setAutoAdjustWidth(value) {
    setSelectProperty('autoAdjustWidth', value)
    return publicApi
  },
  getTextAlign: () => controlProps.textAlign,
  setTextAlign(value) {
    setSelectProperty('textAlign', value)
    return publicApi
  },
  getTextDirection: () => controlProps.textDirection,
  setTextDirection(value) {
    setSelectProperty('textDirection', value)
    return publicApi
  },
  getValueState: () => controlProps.valueState,
  setValueState(value) {
    setSelectProperty('valueState', value)
    return publicApi
  },
  getValueStateText: () => controlProps.valueStateText,
  setValueStateText(value) {
    setSelectProperty('valueStateText', value)
    return publicApi
  },
  getShowSecondaryValues: () => controlProps.showSecondaryValues,
  setShowSecondaryValues(value) {
    setSelectProperty('showSecondaryValues', value)
    return publicApi
  },
  getResetOnMissingKey: () => controlProps.resetOnMissingKey,
  setResetOnMissingKey(value) {
    setSelectProperty('resetOnMissingKey', value)
    return publicApi
  },
  getForceSelection: () => controlProps.forceSelection,
  setForceSelection(value) {
    setSelectProperty('forceSelection', value)
    return publicApi
  },
  getWrapItemsText: () => controlProps.wrapItemsText,
  setWrapItemsText(value) {
    setSelectProperty('wrapItemsText', value)
    return publicApi
  },
  getColumnRatio: () => controlProps.columnRatio,
  setColumnRatio(value) {
    setSelectProperty('columnRatio', value)
    return publicApi
  },
  getRequired: () => controlProps.required,
  setRequired(value) {
    setSelectProperty('required', value)
    return publicApi
  },
  getTwoColumnSeparator: () => controlProps.twoColumnSeparator,
  setTwoColumnSeparator(value) {
    setSelectProperty('twoColumnSeparator', value)
    return publicApi
  },
  getOverflowToolbarConfig: () => {
    const config: Ui5SelectOverflowToolbarConfig = {
      canOverflow: true,
      autoCloseEvents: ['change'],
      invalidationEvents: ['_itemTextChange'],
      propsUnrelatedToSize: ['enabled', 'selectedKey'],
      onBeforeEnterOverflow(target) {
        if (selectInOverflow)
          return
        overflowPreviousType = target.getType()
        selectInOverflow = true
        if (overflowPreviousType !== 'Default')
          target.setType('Default')
      },
      onAfterExitOverflow(target) {
        selectInOverflow = false
        if (overflowPreviousType && overflowPreviousType !== target.getType())
          target.setType(overflowPreviousType)
        overflowPreviousType = undefined
      },
    }

    if (!controlProps.autoAdjustWidth || selectInOverflow)
      config.propsUnrelatedToSize.push('selectedItemId')
    return config
  },
  getId: () => controlId.value,
  getDomRef: () => rootRef.value ?? null,
  getFocusDomRef: getControlFocusDomRef,
  getPopupAnchorDomRef: () => rootRef.value ?? null,
  getDomRefForValueStateMessage: () => rootRef.value ?? null,
  getIdForLabel: () => controlId.value,
  getLabels: getAssociatedLabels,
  getAccessibilityInfo: () => {
    const iconOnly = isIconOnly.value
    const language = (typeof document !== 'undefined' ? document.documentElement.lang : '').toLowerCase().split('-')[0]
    const iconDescription = controlProps.tooltip || iconName.value.replaceAll('-', ' ')
    const descriptionParts = [iconOnly ? iconDescription : selectedText.value]
    if (required.value)
      descriptionParts.push(language === 'de' ? 'Erforderlich' : 'Required')
    const description = descriptionParts.filter(Boolean).join(' ').trim()
    return {
      role: iconOnly && !open.value ? 'button' : 'combobox',
      focusable: controlProps.enabled,
      enabled: controlProps.enabled,
      readonly: iconOnly ? undefined : controlProps.enabled && !controlProps.editable,
      type: iconOnly ? 'Button' : language === 'de' ? 'Listenfeld' : 'Listbox',
      ...(description ? { description } : {}),
    }
  },
  getItems: () => itemCollection.value,
  getModel: modelName => modelContext.getModel(modelName),
  setModel(model, modelName) {
    modelContext.setModel(model, modelName)
    if (model && pendingItemsBinding) {
      const assignedName = modelName && modelName !== 'default' ? modelName : ''
      const requestedName = pendingItemsBinding.info.model && pendingItemsBinding.info.model !== 'default' ? pendingItemsBinding.info.model : ''
      if (assignedName === requestedName) {
        const pending = pendingItemsBinding
        bindSelectItems(pending.info, pending.template)
      }
    }
    return publicApi
  },
  hasModel: modelName => modelContext.hasModel(modelName),
  getOwnModels: () => modelContext.getOwnModels(),
  getBindingContext: modelName => modelContext.getBindingContext(modelName),
  setBindingContext(context, modelName) {
    const normalizedName = modelName ?? ''
    const objectBinding = selectObjectBindings.get(normalizedName)
    if (objectBinding && !objectBinding.info.path?.startsWith('/')) {
      objectBinding.parentContextOverridden = context !== undefined
      updateSelectObjectParentContext(objectBinding, context ?? (context === undefined ? getInheritedSelectBindingContext(normalizedName) : undefined))
      return publicApi
    }
    if (objectBinding)
      unbindSelectObject(normalizedName)
    modelContext.setBindingContext(context, modelName)
    publicApi.fireEvent('modelContextChange', { modelName: modelName ?? '' })
    return publicApi
  },
  getBindingContextPath: modelName => modelContext.getBindingContext(modelName)?.getPath(),
  bindProperty: (name, info) => bindSelectProperty(name, info),
  unbindProperty: (name, suppressReset) => unbindSelectProperty(name, suppressReset),
  bindObject: info => bindSelectObject(info),
  unbindObject: modelName => unbindSelectObject(modelName),
  bindContext: info => bindSelectObject(info),
  unbindContext: modelName => unbindSelectObject(modelName),
  bindElement: info => bindSelectObject(info),
  unbindElement: modelName => unbindSelectObject(modelName),
  getObjectBinding: modelName => getSelectObjectBinding(modelName ?? ''),
  getElementBinding: modelName => getSelectObjectBinding(modelName ?? ''),
  getBinding: name => name === 'items' ? itemsBinding?.binding as Ui5BindingHandle | undefined : selectPropertyBindings.get(name)?.binding,
  getBindingInfo: name => name === 'items' && itemsBinding ? { ...itemsBinding.info } : selectPropertyBindings.get(name)?.info,
  isBound: name => name === 'items' ? Boolean(itemsBinding) : Boolean(selectPropertyBindings.has(name)),
  bindItems: (bindingInfo, template, sorters, filters, parameters) => bindSelectItems(bindingInfo, template, sorters, filters, parameters),
  bindAggregation(aggregationName, bindingInfo, template) {
    if (aggregationName !== 'items')
      throw new Error(`Aggregation "${aggregationName}" is not bindable on sap.m.Select.`)
    return bindSelectItems(bindingInfo, template)
  },
  unbindItems: suppressReset => unbindSelectItems(suppressReset),
  unbindAggregation(aggregationName, suppressReset) {
    if (aggregationName === 'items')
      return unbindSelectItems(suppressReset)
    return publicApi
  },
  hasContent: () => itemCollection.value.length > 0,
  getVisibleItems: () => [...itemCollection.value],
  getItemAt: index => itemCollection.value[index] ?? null,
  indexOfItem: item => itemCollection.value.findIndex(candidate => toRaw(candidate) === toRaw(item)),
  getItemByKey: key => itemCollection.value.find(item => (typeof item === 'string' ? item : item.key) === key) ?? null,
  getFirstItem: () => itemCollection.value[0] ?? null,
  getLastItem: () => itemCollection.value.at(-1) ?? null,
  getEnabledItems: items => (items ?? itemCollection.value).filter((item) => {
    if (typeof item === 'string')
      return true
    return item.type === 'Separator' || !item.disabled
  }),
  getSelectableItems: () => itemCollection.value.filter((item) => {
    if (typeof item === 'string')
      return true
    return item.type !== 'Separator' && !item.disabled
  }),
  searchNextItemByText: (text) => {
    if (!text)
      return null

    const query = text.toLowerCase()
    const currentItem = itemCollection.value[selectedIndex.value]
    const currentText = typeof currentItem === 'string' ? currentItem : currentItem?.text
    if (text.length > 1 && currentText?.toLowerCase().startsWith(query))
      return currentItem

    for (let offset = 1; offset <= itemCollection.value.length; offset++) {
      const index = (selectedIndex.value + offset + itemCollection.value.length) % itemCollection.value.length
      const item = itemCollection.value[index]
      if (!item || (typeof item !== 'string' && (item.type === 'Separator' || item.disabled)))
        continue
      const itemText = typeof item === 'string' ? item : item.text
      if (itemText.toLowerCase().startsWith(query))
        return item
    }

    return null
  },
  getDefaultSelectedItem: () => {
    if (!controlProps.forceSelection)
      return null
    return itemCollection.value[firstEnabledIndex()] ?? null
  },
  isItemSelected: item => item != null && itemIndexForPublicValue(item) === selectedIndex.value,
  selectNextSelectableItem: () => {
    const currentItem = itemCollection.value[selectedIndex.value]
    const selectableItems = itemCollection.value.filter((item) => {
      if (typeof item === 'string')
        return true
      return item.type !== 'Separator' && !item.disabled
    })
    const currentSelectableIndex = selectableItems.indexOf(currentItem as Ui5SelectItem)
    const nextItem = selectableItems[currentSelectableIndex + 1]
    if (!nextItem)
      return undefined

    // OpenUI5's shared keyboard-navigation handler leaves a closed IconOnly
    // Select unchanged; navigation is only applied after its picker is open.
    if (!isIconOnly.value || open.value)
      selectKeyboardItem(itemCollection.value.indexOf(nextItem))

    return nextItem
  },
  getSelectedItem: () => itemCollection.value[selectedIndex.value] ?? null,
  getSelectedKey: () => selectedItem.value?.key ?? selectedKey.value,
  getSelectedItemId: () => selectedItem.value?.id ?? selectedItemId.value,
  getSelectedIndex: () => selectedIndex.value,
  setSelectedItem: (item) => {
    const index = itemIndexForPublicValue(item)
    if (index >= 0)
      setSelectedIndex(index)
    else if (item === null)
      clearSelection()
    selectionOnFocus.value = selectedKey.value
    selectionItemIdOnFocus.value = selectedItemId.value
    return publicApi
  },
  setSelectedKey: (key) => {
    selectionCleared.value = false
    const normalizedKey = key || ''
    let index = normalizedItems.value.findIndex(item => !item.separator && item.key === normalizedKey)
    if (index < 0 && (!normalizedKey || controlProps.resetOnMissingKey))
      index = controlProps.forceSelection ? firstEnabledIndex() : -1
    if (index >= 0)
      setSelectedIndex(index)
    else
      clearSelection(normalizedKey)
    selectionOnFocus.value = selectedKey.value
    selectionItemIdOnFocus.value = selectedItemId.value
    return publicApi
  },
  setSelectedItemId: (id) => {
    selectionCleared.value = false
    if (!id) {
      const index = controlProps.forceSelection ? firstEnabledIndex() : -1
      if (index >= 0)
        setSelectedIndex(index)
      else
        clearSelection()
    }
    else {
      const index = normalizedItems.value.findIndex(item => !item.separator && item.id === id)
      if (index >= 0) {
        setSelectedIndex(index)
      }
      else {
        const keyChanged = selectedKey.value !== ''
        const idChanged = selectedItemId.value !== id
        selectedKey.value = ''
        selectedItemId.value = id
        if (keyChanged)
          emit('update:modelValue', '')
        if (idChanged)
          emit('update:selectedItemId', id)
      }
    }
    selectionOnFocus.value = selectedKey.value
    selectionItemIdOnFocus.value = selectedItemId.value
    return publicApi
  },
  findItem: (property, value) => {
    const normalizedProperty = property.charAt(0).toLowerCase() + property.slice(1)
    const index = itemCollection.value.findIndex((item) => {
      if (typeof item === 'string')
        return (normalizedProperty === 'key' || normalizedProperty === 'text') && item === value
      const itemValue = (item as unknown as Record<string, unknown>)[normalizedProperty]
      return itemValue === value
    })
    return itemCollection.value[index] ?? null
  },
  clearSelection: () => {
    clearSelection('', true)
    return publicApi
  },
  open: () => {
    openPicker()
    return publicApi
  },
  close: () => {
    closePicker()
    return publicApi
  },
  toggleOpenState: () => {
    if (open.value)
      closePicker()
    else
      openPicker()
    return publicApi
  },
  isOpen: () => open.value,
  focus: () => getControlFocusDomRef()?.focus(),
  getOpenArea: () => rootRef.value ?? null,
  isOpenArea: element => Boolean(element && rootRef.value?.contains(element)),
  getFormFormattedValue: () => selectedText.value,
  getFormValueProperty: () => 'selectedKey',
  getFormObservingProperties: () => ['selectedKey'],
  getFormRenderAsControl: () => false,
  hasLabelableHTMLElement: () => true,
  addItem: (item) => {
    if (item)
      updateItems([...itemCollection.value, item])
    return publicApi
  },
  insertItem: (item, index) => {
    if (!item)
      return publicApi
    const insertionIndex = Math.max(0, Math.min(itemCollection.value.length, Math.trunc(index)))
    const items = [...itemCollection.value]
    items.splice(insertionIndex, 0, item)
    updateItems(items)
    return publicApi
  },
  removeItem: (item) => {
    const index = itemCollectionIndex(item)
    if (index < 0)
      return null
    const removed = itemCollection.value[index]!
    const removedSelected = selectedIndex.value === index
    const items = [...itemCollection.value]
    items.splice(index, 1)
    updateItems(items)
    if (removedSelected) {
      const fallbackIndex = firstEnabledIndex()
      if (fallbackIndex >= 0)
        setSelectedIndex(fallbackIndex)
      else
        clearSelection()
      selectionOnFocus.value = selectedKey.value
      selectionItemIdOnFocus.value = selectedItemId.value
    }
    return removed
  },
  removeAllItems: () => {
    const removed = [...itemCollection.value]
    updateItems([])
    clearSelection()
    return removed
  },
  destroyItems: () => {
    updateItems([])
    clearSelection()
    return publicApi
  },
  addItemGroup: (group, header) => {
    const separator = header ?? {
      id: `${controlId.value}-group-${itemCollection.value.length}`,
      type: 'Separator' as const,
      text: group.text || group.key || '',
    }
    updateItems([...itemCollection.value, separator])
    return separator
  },
}

for (const eventName of Object.keys(ui5SelectMetadata.getAllEvents())) {
  const suffix = eventName[0]!.toUpperCase() + eventName.slice(1)
  const api = publicApi as Record<string, unknown>
  api[`attach${suffix}`] ??= (...args: unknown[]) => attachManagedEvent(eventName, args)
  api[`attach${suffix}Once`] ??= (...args: unknown[]) => attachManagedEvent(eventName, args, true)
  api[`detach${suffix}`] ??= (handler: Ui5ManagedObjectEventHandler, listener?: unknown) => detachManagedEvent(eventName, handler, listener)
  api[`fire${suffix}`] ??= (parameters: Record<string, unknown> = {}, allowPreventDefault = false, enableEventBubbling = false) => fireManagedEvent(eventName, parameters, allowPreventDefault, enableEventBubbling)
}

withUi5ManagedObjectFallbacks(publicApi, ui5SelectMetadata, { instance: getCurrentInstance() })
defineExpose<Ui5SelectPublicApi>(publicApi)

const accessorPropNames = [
  'visible',
  'name',
  'enabled',
  'editable',
  'width',
  'maxWidth',
  'icon',
  'tooltip',
  'type',
  'autoAdjustWidth',
  'textAlign',
  'textDirection',
  'valueState',
  'valueStateText',
  'showSecondaryValues',
  'resetOnMissingKey',
  'forceSelection',
  'wrapItemsText',
  'columnRatio',
  'required',
  'twoColumnSeparator',
  'fieldGroupIds',
  'blocked',
  'busy',
  'busyIndicatorDelay',
  'busyIndicatorSize',
] as const satisfies readonly (keyof Ui5SelectPropertyValues)[]
for (const property of accessorPropNames) {
  watch(() => props[property], () => {
    delete propertyOverrides[property]
  })
}

watch(() => props.modelValue, (value) => {
  if (!props.selectedItemId) {
    if (value !== '')
      selectionCleared.value = false
    selectedKey.value = value
    selectedItemId.value = normalizedItems.value.find(item => !item.separator && item.key === value)?.id ?? ''
  }
})

watch(() => props.selectedItemId, (id) => {
  if (id)
    selectionCleared.value = false
  selectedItemId.value = id ?? ''
  if (id) {
    const item = normalizedItems.value.find(candidate => !candidate.separator && candidate.id === id)
    if (item)
      selectedKey.value = item.key
  }
})

watch(() => props.items, (items) => {
  if (!itemsBinding)
    replaceItems(items)
})

watch(
  () => controlProps.busy,
  (busy) => {
    clearTimeout(busyIndicatorTimer)
    busyIndicatorTimer = undefined
    busyIndicatorVisible.value = false
    if (!busy)
      return
    const delay = controlProps.busyIndicatorDelay
    if (delay <= 0)
      busyIndicatorVisible.value = true
    else
      busyIndicatorTimer = setTimeout(() => busyIndicatorVisible.value = true, delay)
  },
  { immediate: true },
)

watch(() => controlProps.visible, (visible) => {
  if (!visible) {
    closePicker()
    closeValueStateMessage()
  }
})

onBeforeUnmount(() => {
  clearTimeout(busyIndicatorTimer)
  clearTimeout(typeAheadTimer)
  requiredLabelObserver?.disconnect()
  requiredLabelObserver = undefined
  observedRequiredLabels = []
  unbindSelectItems(true)
  for (const propertyName of [...selectPropertyBindings.keys()])
    unbindSelectProperty(propertyName, true)
  for (const modelName of [...selectObjectBindings.keys()])
    unbindSelectObject(modelName)
  detachPickerListeners()
  closeValueStateMessage()
  for (const registration of browserEventRegistrations) {
    if (!registration.element)
      continue
    for (const type of registration.eventType.trim().split(/\s+/).filter(Boolean))
      registration.element.removeEventListener(type, registration.proxy)
  }
  for (const registration of eventDelegates) {
    for (const listener of registration.nativeListeners)
      rootRef.value?.removeEventListener(listener.type, listener.handler)
  }
})
onMounted(() => {
  refreshRequiredLabelObserver()
  bindBrowserEvents()
  bindEventDelegates()
  notifyEventDelegates('onAfterRendering')
})
onBeforeUpdate(() => notifyEventDelegates('onBeforeRendering'))
onUpdated(() => {
  refreshRequiredLabelObserver()
  bindBrowserEvents()
  bindEventDelegates()
  notifyEventDelegates('onAfterRendering')
})
</script>

<template>
  <div
    v-show="controlProps.visible"
    v-bind="{ ...$attrs, ...customDataDomAttributes }"
    :id="controlId"
    ref="rootRef"
    :class="rootClasses"
    :style="rootStyle"
    :title="controlProps.tooltip || undefined"
    :aria-busy="busyIndicatorVisible || undefined"
    :role="isIconOnly && !open ? 'button' : 'combobox'"
    :tabindex="controlProps.enabled ? 0 : -1"
    :aria-label="ariaLabelledByText ? undefined : isIconOnly ? iconAccessibleText : ariaLabel"
    :aria-labelledby="ariaLabelledByText"
    :aria-disabled="!controlProps.enabled || undefined"
    :aria-readonly="!isIconOnly && !controlProps.editable ? 'true' : undefined"
    :aria-invalid="activeValueState && controlProps.valueState === 'Error' ? 'true' : undefined"
    :aria-required="required || undefined"
    :aria-describedby="[
      activeValueState ? `${controlId}-message-sr` : undefined,
      isIconOnly ? selectedTextId : undefined,
      groupHeaderCount ? `${controlId}-groupDesc` : undefined,
    ].filter(Boolean).join(' ') || undefined"
    :aria-haspopup="controlProps.editable ? 'listbox' : undefined"
    :aria-expanded="open"
    :aria-controls="open ? pickerId : undefined"
    :aria-activedescendant="open ? activeDescendant : undefined"
    :data-ui5-field-group-ids="controlProps.fieldGroupIds.length ? controlProps.fieldGroupIds.join(',') : undefined"
    @click="togglePicker"
    @selectstart="handleSelectStart"
    @keydown="onKeydown"
    @keypress="onKeypress"
    @focus="onFocus"
    @blur="onBlur"
  >
    <input v-if="controlProps.name" class="sapUiPseudoInvisibleText" type="hidden" :name="controlProps.name" :value="selectedItem?.key ?? ''" tabindex="-1" aria-hidden="true">
    <span class="sapMSltLabel" :class="[activeValueState ? ['sapMSltLabelState', `sapMSltLabel${controlProps.valueState}`] : undefined, { sapUiPseudoInvisibleText: isIconOnly }]" :dir="controlProps.textDirection === 'Inherit' ? undefined : controlProps.textDirection.toLowerCase()" :style="labelStyle" aria-hidden="true"><span v-if="!isIconOnly" class="sapMSelectListItemText">{{ selectedDisplayText }}</span></span>
    <img v-if="isIconOnly && iconUrl" class="sapMSltIcon sapMImg" aria-hidden="true" alt="" :src="iconUrl" :title="iconTitle">
    <span v-else-if="isIconOnly && iconCode" :class="iconClasses" :data-sap-ui-icon-content="iconCode" :title="iconTitle" aria-hidden="true" style="font-family: 'SAP-icons'" />
    <span v-if="isIconOnly" :id="selectedTextId" class="sapUiPseudoInvisibleText">{{ selectedText }}</span>
    <span v-if="groupAccessibility.description" :id="`${controlId}-groupDesc`" class="sapUiPseudoInvisibleText">{{ groupAccessibility.description }}</span>
    <span v-if="!isIconOnly" class="sapMSltArrow" :class="activeValueState ? 'sapMSltArrowState' : undefined" aria-hidden="true" />
    <span v-if="activeValueState" :id="`${controlId}-message-sr`" class="sapUiPseudoInvisibleText" aria-hidden="true">{{ valueStateMessage }}</span>
    <ul v-if="!autoWidthEnabled" class="sapMSelectList" aria-hidden="true">
      <li
        v-for="(item, index) in normalizedItems"
        :key="`shadow-${item.id || item.key}-${index}`"
        :class="item.group
          ? 'sapMSelectListGroupItem'
          : item.separator ? 'sapMSelectListSeparatorItem' : ['sapMSelectListItemBase', 'sapMSelectListItem', { sapMSelectListItemBaseSelected: normalizedItems[selectedIndex]?.key === item.key, sapMSelectListItemBaseDisabled: item.disabled }]"
      >
        {{ item.text }}
      </li>
    </ul>
    <div v-if="controlProps.blocked" class="sapUiBlockLayer sapUiBlockLayerOnly" aria-hidden="true" />
    <Ui5LocalBusyIndicator v-if="busyIndicatorVisible" :size="controlProps.busyIndicatorSize" />
  </div>

  <Ui5OverlayTeleport :compact="hasLocalUi5CompactDensity(rootRef)">
    <div
      v-if="valueStateMessageOpen && valueStatePopupText"
      :id="`${controlId}-message`"
      class="sapMValueStateMessage"
      :class="`sapMValueStateMessage${controlProps.valueState}`"
      :style="{ position: 'fixed', left: `${valueStateMessagePosition.left}px`, top: `${valueStateMessagePosition.top}px`, zIndex: 10000 }"
      role="presentation"
    >
      <span :id="`${controlId}-message-text`">{{ valueStatePopupText }}</span>
    </div>
    <div
      v-if="open"
      :id="pickerId"
      ref="pickerRef"
      class="sapUI5Scope sapMPopover sapMPopoverWithoutBar sapMPopoverWithoutSubHeader sapMPopoverWithoutFooter sapMPopoverVerScrollDisabled sapMPopoverHorScrollDisabled sapMPopup-CTX sapMSltPicker sapMSltPicker-CTX sapUiNoContentPadding sapUiShd ui5-vue-select-picker"
      :class="[{ sapMPickerWrappedItems: controlProps.wrapItemsText }, props.pickerClass]"
      :style="pickerStyle"
      role="presentation"
      @wheel="onPickerWheel"
      @touchmove.stop
    >
      <div class="sapMPopoverCont ui5-vue-select-popover-content" :style="pickerContentStyle">
        <div class="sapUiSimpleFixFlex">
          <div class="sapUiSimpleFixFlexFlexContent">
            <ul class="sapMSelectList sapMSltList-CTX ui5-vue-select-list" :class="{ sapMSelectListTableLayout: controlProps.showSecondaryValues, sapMSelectListWrappedItems: controlProps.wrapItemsText }" role="listbox" :aria-label="ariaLabelledByText ? undefined : props.ariaLabel || selectedText" :aria-labelledby="ariaLabelledByText" :style="listStyle">
              <li
                v-for="(item, index) in normalizedItems"
                :id="`${pickerId}-option-${index}`"
                :key="`${item.id || item.key}-${index}`"
                :data-ui5-select-index="index"
                :class="[item.styleClass, {
                  sapMSelectListItemBase: !item.separator,
                  sapMSelectListItemBaseHoverable: !item.separator,
                  sapMSelectListGroupItem: item.group,
                  sapMSelectListSeparatorItem: item.separator && !item.group,
                  sapMSelectListItem: !item.separator && !controlProps.showSecondaryValues,
                  sapMSelectListRow: !item.separator && controlProps.showSecondaryValues,
                  sapMSelectListItemBaseSelected: !item.separator && (selectedIndex === index || (open && activeIndex === index)),
                  sapMSelectListItemBaseDisabled: !item.separator && item.disabled,
                }]"
                :role="item.group ? 'group' : item.separator ? 'separator' : 'option'"
                :aria-label="item.group ? item.text : undefined"
                :aria-roledescription="item.group ? groupAccessibility.groupRoleDescription : undefined"
                :aria-owns="item.group ? groupOwnedItemIds(index) : undefined"
                :aria-selected="item.separator ? undefined : selectedIndex === index"
                :aria-disabled="!item.separator && item.disabled || undefined"
                v-bind="itemSetPosition(index)"
                @mouseenter="!item.separator && (activeIndex = index)"
                @mousedown.prevent
                @click="!item.separator && selectItem(index)"
              >
                <template v-if="item.separator">
                  {{ item.text }}
                </template>
                <template v-else-if="controlProps.showSecondaryValues">
                  <span class="sapMSelectListCell sapMSelectListFirstCell" :style="{ width: secondaryColumnWidths.first }" disabled="disabled">
                    <span class="sapMSelectListItemText">{{ item.text }}</span>
                  </span>
                  <span class="sapMSelectListCell sapMSelectListLastCell" :style="{ width: secondaryColumnWidths.second }" disabled="disabled">
                    {{ item.additionalText ?? '' }}
                  </span>
                </template>
                <span v-else class="sapMSelectListItemText">{{ item.text }}</span>
              </li>
            </ul>
            <slot name="pickerFooter" />
          </div>
        </div>
      </div>
    </div>
  </Ui5OverlayTeleport>
</template>

<style scoped>
.ui5-vue-select-picker {
  position: fixed;
  z-index: 10000;
  box-sizing: border-box;
  overflow: hidden;
  overscroll-behavior: contain;
}

.ui5-vue-select-popover-content,
.ui5-vue-select-list {
  max-height: inherit;
}

.ui5-vue-select-list {
  overflow-y: auto;
  overscroll-behavior-y: contain;
  -webkit-overflow-scrolling: touch;
}

.ui5-vue-select-list .sapMSelectListItemBaseSelected.sapMSelectListItemBaseHoverable:hover {
  background: var(--sapList_Hover_SelectionBackground, #dcf3ff);
}

.sapUiRtl .ui5-vue-select-picker .sapMSelectListFirstCell {
  padding-left: 0;
  padding-right: 1rem;
}
</style>
