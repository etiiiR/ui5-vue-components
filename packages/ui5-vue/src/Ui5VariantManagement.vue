<script setup lang="ts">
import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { Ui5DialogPublicApi } from './ui5Dialog'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5BindingHandle, Ui5BindingInput } from './ui5InputBase'
import type { Ui5VariantManagementBindingInfo, Ui5VariantManagementBindingInput, Ui5VariantManagementEvent, Ui5VariantManagementEventHandler, Ui5VariantManagementItem, Ui5VariantManagementItemTemplate, Ui5VariantManagementManagedObjectEvent, Ui5VariantManagementManagedObjectEventHandler, Ui5VariantManagementProps, Ui5VariantManagementPublicApi, Ui5VariantManagementRolesComponentContainer, Ui5VariantManagementRolesContextAdapter, Ui5VariantManagementRolesInput, Ui5VariantManagementSaveParameters, Ui5VariantManagementValidateFieldGroupEvent, Ui5VariantManagementValidateFieldGroupEventHandler } from './ui5VariantManagement'
import { JsonModel } from '@ui5-vue/core/models/jsonModel'
import { formatUi5Message } from '@ui5-vue/core/ui5Messages'
import { useUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, ref, shallowRef, toRaw, useId, watch } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5CheckBox from './Ui5CheckBox.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { isUi5CssSize } from './ui5CssSize'
import Ui5Dialog from './Ui5Dialog.vue'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import { sapIconRegistry } from './ui5IconRegistry'
import Ui5Input from './Ui5Input.vue'
import Ui5Label from './Ui5Label.vue'
import Ui5LocalBusyIndicator from './Ui5LocalBusyIndicator.vue'
import Ui5Popover from './Ui5Popover.vue'
import Ui5RadioButton from './Ui5RadioButton.vue'
import Ui5SearchField from './Ui5SearchField.vue'
import Ui5Text from './Ui5Text.vue'
import Ui5Title from './Ui5Title.vue'
import Ui5Toolbar from './Ui5Toolbar.vue'
import { useUi5VariantManagementMessages } from './ui5VariantManagementMessages'
import { ui5VariantManagementMetadata } from './ui5VariantManagementMetadata'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5VariantManagementProps>(), {
  visible: true,
  blocked: false,
  busy: false,
  busyIndicatorDelay: 1000,
  busyIndicatorSize: 'Medium',
  fieldGroupIds: () => [],
  tooltip: null,
  supportDefault: true,
  supportFavorites: true,
  supportApplyAutomatically: true,
  supportPublic: true,
  supportContexts: false,
  selectedKey: '',
  defaultKey: '',
  showSaveAs: true,
  creationAllowed: true,
  showFooter: true,
  modified: false,
  popoverTitle: '',
  _displayTextForExecuteOnSelectionForStandardVariant: '',
  inErrorState: false,
  level: 'Auto',
  titleStyle: 'Auto',
  _showAsText: false,
  _selectStategyForSameItem: true,
  _standardKey: '',
  maxWidth: '100%',
  items: () => [],
})
const emit = defineEmits<{
  'update:visible': [value: boolean]
  'update:blocked': [value: boolean]
  'update:busy': [value: boolean]
  'update:busyIndicatorDelay': [value: number]
  'update:busyIndicatorSize': [value: Ui5VariantManagementProps['busyIndicatorSize']]
  'update:fieldGroupIds': [value: string[]]
  'update:tooltip': [value: Ui5VariantManagementProps['tooltip']]
  'update:layoutData': [value: unknown]
  'update:supportDefault': [value: boolean]
  'update:supportFavorites': [value: boolean]
  'update:supportApplyAutomatically': [value: boolean]
  'update:supportPublic': [value: boolean]
  'update:supportContexts': [value: boolean]
  'update:selectedKey': [key: string]
  'update:defaultKey': [key: string]
  'update:showSaveAs': [value: boolean]
  'update:creationAllowed': [value: boolean]
  'update:showFooter': [value: boolean]
  'update:modified': [modified: boolean]
  'update:popoverTitle': [value: string]
  'update:inErrorState': [value: boolean]
  'update:level': [value: NonNullable<Ui5VariantManagementProps['level']>]
  'update:titleStyle': [value: NonNullable<Ui5VariantManagementProps['titleStyle']>]
  'update:_showAsText': [value: boolean]
  'update:_selectStategyForSameItem': [value: boolean]
  'update:_displayTextForExecuteOnSelectionForStandardVariant': [value: string]
  'update:_standardKey': [value: string]
  'update:dynamicVariantsLoadedCallback': [value: Ui5VariantManagementProps['dynamicVariantsLoadedCallback']]
  'update:maxWidth': [value: string]
  'update:items': [items: Ui5VariantManagementItem[]]
  'save': [event: Ui5VariantManagementEvent<Ui5VariantManagementSaveParameters>]
  'cancel': [event: Ui5VariantManagementEvent<Record<string, never>>]
  'manageCancel': [event: Ui5VariantManagementEvent<Record<string, never>>]
  'manage': [event: Ui5VariantManagementEvent<Record<string, unknown>>]
  'select': [event: Ui5VariantManagementEvent<{ key: string }>]
  'validateFieldGroup': [event: Ui5VariantManagementValidateFieldGroupEvent]
}>()

const componentInstance = getCurrentInstance()
const modelContext = useUi5ModelContext()
const messages = useUi5VariantManagementMessages()
interface VariantObjectBinding {
  binding: Ui5BindingHandle
  context: Ui5ModelBindingContext
  onChange: () => void
}
interface VariantListContext {
  getObject?: () => unknown
}
// List bindings may return sparse context arrays (unloaded entries are undefined).
interface VariantListBinding extends Omit<Ui5BindingHandle, 'getContexts' | 'requestContexts'> {
  attachChange?: (handler: (...args: unknown[]) => void) => unknown
  detachChange?: (handler: (...args: unknown[]) => void) => unknown
  setContext?: (context?: unknown) => unknown
  getContexts?: (start?: number, length?: number) => Array<VariantListContext | undefined>
  getLength?: () => number
  requestContexts?: (start?: number, length?: number) => Promise<Array<VariantListContext | undefined>>
  applyQuery?: (sorters: unknown[], filters?: unknown) => Promise<Array<VariantListContext | undefined>>
  contexts?: { value?: Array<VariantListContext | undefined> }
  destroy?: () => unknown
}
interface VariantItemsBinding {
  info: Ui5VariantManagementBindingInfo
  binding?: VariantListBinding
  changeHandler?: () => void
  stopWatch?: () => void
  stopContextWatch?: () => void
  stopModelWatch?: () => void
}
const objectBindings = new Map<string, VariantObjectBinding>()
let itemsBinding: VariantItemsBinding | undefined
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-variant-management-${generatedId}`)
const openState = ref(false)
const designMode = ref(false)
const hasNoData = ref(false)
const saveAsOpen = ref(false)
const manageOpen = ref(false)
const manageDynamicBusy = ref(false)
const saveAsDynamicBusy = ref(false)
const manageDialogCreated = ref(false)
const manageDialogRevision = ref(0)
const saveAsDialogStyleClass = ref('')
const manageDialogStyleClass = ref('')
const manageOriginalSupportPublic = ref<boolean | null>(null)
const manageOriginalSupportContexts = ref<boolean | null>(null)
const rolesDialogOpen = ref(false)
const rolesDialogRevision = ref(0)
const rolesAdapter = shallowRef<Ui5VariantManagementRolesContextAdapter | null>(null)
const roleContexts = shallowRef<Record<string, unknown>>({ role: [] })
const roleTargetKey = ref('')
const saveAsName = ref('')
const saveAsNameError = ref('')
const saveAsDefaultError = ref('')
const saveAsDefault = ref(false)
const saveAsExecute = ref(false)
const saveAsPublic = ref(false)
const selectSaveAsNameOnOpen = ref(false)
const saveAsSupportPublicOverride = ref<boolean | null>(null)
const titleRefreshRevision = ref(0)
const selectedKey = ref(props.selectedKey)
const defaultKey = ref(props.defaultKey)
const modified = ref(props.modified)
const items = ref([...props.items])
const layoutData = shallowRef<unknown>(toRaw(props.layoutData ?? null))
const fieldGroupIds = ref([...(props.fieldGroupIds ?? [])])
const customDataEntries = shallowRef<Record<string, { value: unknown, writeToDom: boolean }>>({})
const customDataAttributes = computed(() => Object.fromEntries(Object.entries(customDataEntries.value)
  .filter(([, entry]) => entry.writeToDom && typeof entry.value === 'string')
  .map(([key, entry]) => [`data-${key}`, entry.value])))
const apiPropertyOverrides = shallowRef<Partial<Ui5VariantManagementProps>>({})
const effectiveProps = computed(() => ({ ...props, ...apiPropertyOverrides.value }))
const showSaveAsPublic = computed(() => saveAsSupportPublicOverride.value ?? effectiveProps.value.supportPublic)
const manageDraft = ref<Array<Ui5VariantManagementItem & { title: string }>>([])
const manageDeleted = ref<string[]>([])
const manageDefaultKey = ref(defaultKey.value)
const manageSearch = ref('')
const variantSearch = ref('')
const standardKeyOverride = ref(props._standardKey)
const variantRoot = ref<HTMLElement | null>(null)
const busyIndicatorVisible = ref(false)
const destroyed = ref(false)
const textSelectionAllowed = ref(false)
let busyIndicatorTimer: ReturnType<typeof setTimeout> | undefined
const styleClasses = ref<string[]>([])
const variantLayout = ref<HTMLElement | null>(null)
const trigger = ref<InstanceType<typeof Ui5Button> | null>(null)
const titleControl = ref<InstanceType<typeof Ui5Title> | InstanceType<typeof Ui5Text> | null>(null)
const popover = ref<InstanceType<typeof Ui5Popover> | null>(null)
const popoverAnchor = computed(() => trigger.value?.getDomRef()?.querySelector<HTMLElement>('.sapMBtnInner') ?? variantLayout.value ?? controlId.value)
const manageDialogRef = ref<InstanceType<typeof Ui5Dialog> | null>(null)
const selectedItem = computed(() => items.value.find(item => item.key === selectedKey.value) ?? null)
const triggerText = computed(() => {
  void titleRefreshRevision.value
  return selectedItem.value ? getVariantItemTitle(selectedItem.value) : ''
})
const filteredManageDraft = computed(() => manageDraft.value.filter(item => item.title.toLocaleLowerCase().includes(manageSearch.value.toLocaleLowerCase())))
const variantListItems = computed(() => items.value.filter(item => item.visible !== false && (!effectiveProps.value.supportFavorites || item.favorite !== false)))
const focusedVariantKey = ref<string | null>(null)
const filteredVariantListItems = computed(() => variantListItems.value.filter(item => getVariantItemTitle(item).toLocaleLowerCase().includes(variantSearch.value.toLocaleLowerCase())))
const selectedOptionKey = computed(() => selectedKey.value || filteredVariantListItems.value[0]?.key)
const tabbableVariantKey = computed(() => filteredVariantListItems.value.some(item => item.key === focusedVariantKey.value) ? focusedVariantKey.value : filteredVariantListItems.value.find(item => item.key === selectedOptionKey.value)?.key ?? filteredVariantListItems.value[0]?.key)
const canSaveCurrentVariant = computed(() => effectiveProps.value.creationAllowed && modified.value && Boolean(selectedItem.value?.changeable))
const canSaveVariantAs = computed(() => effectiveProps.value.creationAllowed && effectiveProps.value.showSaveAs)
const canManageVariants = computed(() => items.value.some(item => item.visible !== false))
const standardKey = computed(() => {
  if (standardKeyOverride.value)
    return standardKeyOverride.value
  const visibleItems = items.value.filter(item => item.visible !== false && !manageDeleted.value.includes(item.key))
  return effectiveProps.value.supportFavorites
    ? visibleItems.find(item => item.favorite !== false)?.key ?? ''
    : visibleItems[0]?.key ?? ''
})
let api!: Ui5VariantManagementPublicApi
type VariantManagementEventName = Ui5VariantManagementEvent['type']
interface VariantManagementEventRegistration {
  handler: Ui5VariantManagementEventHandler
  data: unknown
  listener: unknown
}
interface ManagedObjectEventRegistration {
  handler: Ui5VariantManagementManagedObjectEventHandler
  originalHandler: Ui5VariantManagementManagedObjectEventHandler
  data: unknown
  listener: unknown
  once: boolean
}
interface ValidateFieldGroupEventRegistration {
  handler: Ui5VariantManagementValidateFieldGroupEventHandler
  data: unknown
  listener: unknown
}
const variantEventHandlers = new Map<VariantManagementEventName, VariantManagementEventRegistration[]>()
const managedObjectEventHandlers = new Map<string, ManagedObjectEventRegistration[]>()
const validateFieldGroupHandlers: ValidateFieldGroupEventRegistration[] = []

watch(() => props.selectedKey, value => selectedKey.value = value)
watch(() => props.defaultKey, value => defaultKey.value = value)
watch(() => props.modified, value => modified.value = value)
watch(() => props.items, value => !itemsBinding && (items.value = [...value]))
watch(() => props.layoutData, value => layoutData.value = toRaw(value ?? null), { flush: 'sync' })
watch(() => props.fieldGroupIds, value => fieldGroupIds.value = [...(value ?? [])], { flush: 'sync' })
watch(() => props._standardKey, value => standardKeyOverride.value = value)
watch([() => effectiveProps.value.busy, () => effectiveProps.value.busyIndicatorDelay, () => effectiveProps.value.visible], scheduleBusyIndicator, { immediate: true })
watch(() => ({ ...props }), (value, previous) => {
  const nextOverrides = { ...apiPropertyOverrides.value }
  let changed = false
  for (const name of Object.keys(value) as Array<keyof Ui5VariantManagementProps>) {
    if (!Object.is(value[name], previous[name]) && Object.hasOwn(nextOverrides, name)) {
      delete nextOverrides[name]
      changed = true
    }
  }
  if (changed)
    apiPropertyOverrides.value = nextOverrides
}, { flush: 'sync' })
onBeforeUnmount(() => {
  destroyed.value = true
  managedObjectEventHandlers.clear()
  variantEventHandlers.clear()
  validateFieldGroupHandlers.splice(0)
  if (busyIndicatorTimer)
    clearTimeout(busyIndicatorTimer)
  for (const objectBinding of objectBindings.values()) {
    objectBinding.binding.detachChange?.(objectBinding.onChange)
    objectBinding.binding.destroy?.()
  }
  objectBindings.clear()
  unbindItems(true)
})

function scheduleBusyIndicator() {
  if (busyIndicatorTimer)
    clearTimeout(busyIndicatorTimer)
  busyIndicatorTimer = undefined
  busyIndicatorVisible.value = false
  if (!effectiveProps.value.visible || !effectiveProps.value.busy)
    return
  const delay = Math.max(0, effectiveProps.value.busyIndicatorDelay ?? 1000)
  busyIndicatorTimer = setTimeout(() => {
    busyIndicatorVisible.value = true
    busyIndicatorTimer = undefined
  }, delay)
}

interface Ui5VariantManagementEventingParent {
  getId?: () => string
  getParent?: () => unknown
  fireEvent?: (eventId: string, parameters: Record<string, unknown>, allowPreventDefault?: boolean, enableEventBubbling?: boolean) => unknown
}

function getParent() {
  return componentInstance?.parent?.exposed ?? null
}

function getEventingParent() {
  const visited = new Set<unknown>()
  let parent = getParent() as Ui5VariantManagementEventingParent | null
  const ownId = api.getId()
  while (parent && !visited.has(parent)) {
    visited.add(parent)
    if (parent.getId?.() === ownId) {
      parent = parent.getParent?.() as Ui5VariantManagementEventingParent | null ?? null
      continue
    }
    return typeof parent.fireEvent === 'function' ? parent : null
  }
  return null
}

function makeEvent<T extends Record<string, unknown>>(type: VariantManagementEventName, values: T, onCancelBubble: () => void): Ui5VariantManagementEvent<T> {
  const parameters = { ...values }
  let defaultPrevented = false
  return {
    type,
    target: api,
    parameters,
    getId: () => type,
    getSource: () => api,
    getParameter: name => parameters[name],
    getParameters: () => parameters,
    cancelBubble: onCancelBubble,
    preventDefault: () => { defaultPrevented = true },
    isDefaultPrevented: () => defaultPrevented,
  }
}
function makeManagedObjectEvent(eventId: string, parameters: Record<string, unknown>, onCancelBubble: () => void) {
  let defaultPrevented = false
  const event: Ui5VariantManagementManagedObjectEvent = {
    type: eventId,
    target: api,
    parameters,
    getId: () => eventId,
    getSource: () => api,
    getParameter: name => parameters[name],
    getParameters: () => parameters,
    cancelBubble: onCancelBubble,
    preventDefault: () => { defaultPrevented = true },
    isDefaultPrevented: () => defaultPrevented,
  }
  return event
}
function attachManagedObjectEvent(eventId: string, args: unknown[], once = false) {
  const [dataOrHandler, handlerOrListener, explicitListener] = args
  const hasData = typeof dataOrHandler !== 'function'
  const handler = (hasData ? handlerOrListener : dataOrHandler) as Ui5VariantManagementManagedObjectEventHandler
  const listener = (hasData ? explicitListener : handlerOrListener) ?? api
  if (typeof eventId !== 'string' || !eventId)
    throw new TypeError('EventProvider.attachEvent: sEventId must be a non-empty string')
  if (typeof handler !== 'function')
    throw new TypeError('EventProvider.attachEvent: fnFunction must be a function')
  if (listener !== api && (listener === null || typeof listener !== 'object'))
    throw new TypeError('EventProvider.attachEvent: oListener must be empty or an object')
  const registrations = managedObjectEventHandlers.get(eventId) ?? []
  registrations.push({ handler, originalHandler: handler, data: hasData ? dataOrHandler : undefined, listener, once })
  managedObjectEventHandlers.set(eventId, registrations)
  return api
}
function detachManagedObjectEvent(eventId: string, handler: Ui5VariantManagementManagedObjectEventHandler, listener?: unknown) {
  const context = listener ?? api
  const registrations = managedObjectEventHandlers.get(eventId)
  const index = registrations?.findIndex(registration => (registration.handler === handler || registration.originalHandler === handler) && registration.listener === context) ?? -1
  if (index >= 0) {
    registrations!.splice(index, 1)
    if (!registrations!.length)
      managedObjectEventHandlers.delete(eventId)
  }
  if (['select', 'save', 'cancel', 'manage', 'manageCancel'].includes(eventId)) {
    const variantRegistrations = variantEventHandlers.get(eventId as VariantManagementEventName)
    const variantIndex = variantRegistrations?.findIndex(registration => registration.handler === handler as unknown as Ui5VariantManagementEventHandler && registration.listener === context) ?? -1
    if (variantIndex >= 0) {
      variantRegistrations!.splice(variantIndex, 1)
      if (!variantRegistrations!.length)
        variantEventHandlers.delete(eventId as VariantManagementEventName)
    }
  }
  else if (eventId === 'validateFieldGroup') {
    const validationIndex = validateFieldGroupHandlers.findIndex(registration => registration.handler === handler as unknown as Ui5VariantManagementValidateFieldGroupEventHandler && registration.listener === context)
    if (validationIndex >= 0)
      validateFieldGroupHandlers.splice(validationIndex, 1)
  }
  return api
}
function notifyManagedObjectEvent(eventId: string, event: Ui5VariantManagementManagedObjectEvent) {
  const registrations = managedObjectEventHandlers.get(eventId)
  if (!registrations)
    return
  for (const registration of [...registrations]) {
    if (registration.once) {
      const index = registrations.indexOf(registration)
      if (index >= 0)
        registrations.splice(index, 1)
      if (!registrations.length)
        managedObjectEventHandlers.delete(eventId)
    }
    const result = registration.handler.call(registration.listener ?? api, event, registration.data)
    if (result && typeof (result as PromiseLike<unknown>).then === 'function') {
      void (result as PromiseLike<unknown>).then(undefined, (error) => {
        console.error(`EventProvider.fireEvent: Event Listener for event '${eventId}' failed during execution.`, error)
      })
    }
  }
}
function fireVariantEvent<T extends Record<string, unknown>>(type: VariantManagementEventName, values: T, allowPreventDefault = false, enableEventBubbling = false) {
  let propagationStopped = false
  const event = makeEvent(type, values, () => {
    propagationStopped = true
  })
  ;(emit as (event: string, payload: unknown) => void)(type, event)
  for (const registration of [...(variantEventHandlers.get(type) ?? [])]) {
    try {
      registration.handler.call(registration.listener ?? api, event, registration.data)
    }
    catch (error) {
      console.error(`EventProvider.fireEvent: Event Listener for event '${type}' failed during execution.`, error)
    }
  }
  notifyManagedObjectEvent(type, event)
  if (enableEventBubbling && !propagationStopped) {
    const parent = getEventingParent()
    if (typeof parent?.fireEvent === 'function') {
      const result = parent.fireEvent(type, event.parameters, allowPreventDefault, true)
      if (allowPreventDefault && result === false)
        event.preventDefault()
    }
  }
  return event
}
function attachVariantEvent(type: VariantManagementEventName, args: unknown[]) {
  const [dataOrHandler, handlerOrListener, explicitListener] = args
  const hasData = typeof dataOrHandler !== 'function'
  const handler = (hasData ? handlerOrListener : dataOrHandler) as Ui5VariantManagementEventHandler
  if (typeof handler !== 'function')
    return api
  const registrations = variantEventHandlers.get(type) ?? []
  registrations.push({ handler, data: hasData ? dataOrHandler : undefined, listener: (hasData ? explicitListener : handlerOrListener) ?? api })
  variantEventHandlers.set(type, registrations)
  return api
}
function detachVariantEvent(type: VariantManagementEventName, handler: Ui5VariantManagementEventHandler, listener: unknown = api) {
  const registrations = variantEventHandlers.get(type)
  const index = registrations?.findIndex(registration => registration.handler === handler && registration.listener === listener) ?? -1
  if (index >= 0) {
    registrations!.splice(index, 1)
    if (!registrations!.length)
      variantEventHandlers.delete(type)
  }
  return api
}
function attachValidateFieldGroup(dataOrHandler: unknown, handlerOrListener?: unknown, explicitListener?: unknown) {
  const hasData = typeof dataOrHandler !== 'function'
  const handler = (hasData ? handlerOrListener : dataOrHandler) as Ui5VariantManagementValidateFieldGroupEventHandler
  if (typeof handler !== 'function')
    return api
  validateFieldGroupHandlers.push({ handler, data: hasData ? dataOrHandler : undefined, listener: (hasData ? explicitListener : handlerOrListener) ?? api })
  return api
}
function detachValidateFieldGroup(handler: Ui5VariantManagementValidateFieldGroupEventHandler, listener: unknown = api) {
  const index = validateFieldGroupHandlers.findIndex(registration => registration.handler === handler && registration.listener === listener)
  if (index >= 0)
    validateFieldGroupHandlers.splice(index, 1)
  return api
}
function open() {
  if (designMode.value)
    return api
  if (openState.value)
    return api
  openState.value = true
  variantSearch.value = ''
  focusedVariantKey.value = null
  void popover.value?.openBy(popoverAnchor.value)
  if (effectiveProps.value.inErrorState)
    return api
  void nextTick(() => {
    const popoverRoot = popover.value?.getDomRef()
    const selectedOption = [...(popoverRoot?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])].find(option => option.getAttribute('aria-selected') === 'true')
    ;(selectedOption ?? popoverRoot?.querySelector<HTMLElement>('[role="listbox"]'))?.focus()
  })
  return api
}
function togglePopover() {
  if (designMode.value)
    return api
  if (openState.value)
    return close()
  trigger.value?.focus()
  return open()
}
function onVariantKeyup(event: KeyboardEvent) {
  if (designMode.value)
    return
  if (event.key !== 'F4' && event.key !== ' ' && !(event.altKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')))
    return
  open()
}
function onVariantKeydown(event: KeyboardEvent) {
  if (event.target === variantRoot.value && event.key === 'Enter' && fieldGroupIds.value.length)
    triggerValidateFieldGroup(fieldGroupIds.value)
}
function onFieldGroupFocusout(event: FocusEvent) {
  if (!fieldGroupIds.value.length)
    return
  const target = event.relatedTarget instanceof Element
    ? event.relatedTarget.closest<HTMLElement>('[data-ui5-field-group-ids]')
    : null
  const targetGroups = target?.dataset.ui5FieldGroupIds?.split(',') ?? []
  const leavingGroups = fieldGroupIds.value.filter(group => !targetGroups.includes(group))
  if (leavingGroups.length)
    triggerValidateFieldGroup(leavingGroups)
}
function setFieldGroupIds(ids: string[] = []) {
  fieldGroupIds.value = [...ids]
  emit('update:fieldGroupIds', [...fieldGroupIds.value])
  return api
}
function checkFieldGroupIds(value?: string | string[]) {
  const expected = typeof value === 'string' ? (value ? value.split(',') : []) : value
  if (Array.isArray(expected))
    return expected.every(id => fieldGroupIds.value.includes(id))
  return fieldGroupIds.value.length > 0
}
function triggerValidateFieldGroup(ids: string[]) {
  fireValidateFieldGroup({ fieldGroupIds: ids })
}
function fireValidateFieldGroupEvent(input: { fieldGroupIds: string[] }, allowPreventDefault = false, enableEventBubbling = false) {
  let propagationStopped = false
  const ids = Object.freeze([...input.fieldGroupIds])
  const parameters = Object.freeze({ fieldGroupIds: ids })
  let defaultPrevented = false
  const event: Ui5VariantManagementValidateFieldGroupEvent = {
    type: 'validateFieldGroup',
    target: api,
    parameters,
    getId: () => 'validateFieldGroup',
    getSource: () => api,
    getParameter: name => name === 'fieldGroupIds' ? ids : undefined,
    getParameters: () => parameters,
    cancelBubble: () => { propagationStopped = true },
    preventDefault: () => { defaultPrevented = true },
    isDefaultPrevented: () => defaultPrevented,
  }
  emit('validateFieldGroup', event)
  for (const registration of [...validateFieldGroupHandlers]) {
    try {
      registration.handler.call(registration.listener ?? api, event, registration.data)
    }
    catch (error) {
      console.error('EventProvider.fireEvent: Event Listener for event \'validateFieldGroup\' failed during execution.', error)
    }
  }
  notifyManagedObjectEvent('validateFieldGroup', event)
  if (enableEventBubbling && !propagationStopped) {
    const parent = getEventingParent()
    if (typeof parent?.fireEvent === 'function') {
      const result = parent.fireEvent('validateFieldGroup', parameters, allowPreventDefault, true)
      if (allowPreventDefault && result === false)
        event.preventDefault()
    }
  }
  return event
}
function fireValidateFieldGroup(input: { fieldGroupIds: string[] }) {
  fireValidateFieldGroupEvent(input)
  return api
}
function fireManagedObjectEvent(eventId: string, args: unknown[]) {
  if (typeof eventId !== 'string' || !eventId)
    throw new TypeError('EventProvider.fireEvent: sEventId must be a non-empty string')
  let parameters: Record<string, unknown> = {}
  let allowPreventDefault = false
  let enableEventBubbling = false
  if (typeof args[0] === 'boolean') {
    allowPreventDefault = args[0]
    enableEventBubbling = args[1] === true
  }
  else {
    if (args[0] != null) {
      if (typeof args[0] !== 'object')
        throw new TypeError('EventProvider.fireEvent: mParameters must be an object')
      parameters = args[0] as Record<string, unknown>
    }
    allowPreventDefault = args[1] === true
    enableEventBubbling = args[2] === true
  }

  let event: Ui5VariantManagementManagedObjectEvent
  if (['select', 'save', 'cancel', 'manage', 'manageCancel'].includes(eventId)) {
    event = fireVariantEvent(eventId as VariantManagementEventName, parameters, allowPreventDefault, enableEventBubbling)
  }
  else if (eventId === 'validateFieldGroup') {
    event = fireValidateFieldGroupEvent({ fieldGroupIds: Array.isArray(parameters.fieldGroupIds) ? parameters.fieldGroupIds as string[] : [] }, allowPreventDefault, enableEventBubbling)
  }
  else {
    let propagationStopped = false
    event = makeManagedObjectEvent(eventId, parameters, () => {
      propagationStopped = true
    })
    notifyManagedObjectEvent(eventId, event)
    if (enableEventBubbling && !propagationStopped) {
      const parent = getEventingParent()
      if (typeof parent?.fireEvent === 'function') {
        const result = parent.fireEvent(eventId, parameters, allowPreventDefault, true)
        if (allowPreventDefault && result === false)
          event.preventDefault()
      }
    }
  }
  return allowPreventDefault ? !event.isDefaultPrevented() : api
}
function getVariantItemTitle(item: Ui5VariantManagementItem) {
  return item.title ?? item.text ?? ''
}
function toggleFavorite(item: Ui5VariantManagementItem) {
  if (item.key === standardKey.value)
    return
  item.favorite = item.favorite === false
}
function onFavoriteKeydown(event: KeyboardEvent, item: Ui5VariantManagementItem) {
  if (event.key !== 'Enter' && event.key !== ' ')
    return
  event.preventDefault()
  toggleFavorite(item)
}
function close() {
  openState.value = false
  popover.value?.close()
  trigger.value?.focus()
  return api
}
function onVariantPopoverOpenChange(value: boolean) {
  openState.value = value
  if (!value) {
    void nextTick(() => trigger.value?.focus())
  }
}
function selectVariant(key: string) {
  const item = items.value.find(entry => entry.key === key)
  if (!item || item.visible === false)
    return
  setCurrentVariantKey(key)
  close()
}
function onVariantListKeydown(event: KeyboardEvent) {
  const currentOption = event.target instanceof Element ? event.target.closest<HTMLElement>('[role="option"]') : null
  const options = [...(event.currentTarget instanceof HTMLElement ? event.currentTarget.querySelectorAll<HTMLElement>('[role="option"]') : [])]
  const currentIndex = currentOption ? options.indexOf(currentOption) : -1

  const navigationOffsets: Record<string, number> = { ArrowDown: 1, ArrowUp: -1, PageDown: 10, PageUp: -10 }
  if (event.key in navigationOffsets || event.key === 'Home' || event.key === 'End') {
    const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1 : Math.max(0, currentIndex) + navigationOffsets[event.key]!
    const nextOption = options[Math.max(0, Math.min(options.length - 1, nextIndex))]
    if (nextOption) {
      event.preventDefault()
      nextOption.focus()
    }
    return
  }

  if ((event.key === 'Enter' || event.key === ' ') && currentOption?.dataset.variantKey) {
    event.preventDefault()
    selectVariant(currentOption.dataset.variantKey)
  }
}
// SAP uses Command on macOS and Control on other platforms for these dialog shortcuts.
function hasSaveModifier(event: KeyboardEvent) {
  return (/Mac/.test(navigator.platform) ? event.metaKey : event.ctrlKey) && !event.shiftKey && !event.altKey
}
function onVariantPopoverKeydown(event: KeyboardEvent) {
  if (event.key.toLowerCase() !== 's' || !hasSaveModifier(event) || !effectiveProps.value.showFooter || effectiveProps.value.inErrorState || !canSaveCurrentVariant.value)
    return
  event.preventDefault()
  event.stopPropagation()
  saveCurrent()
}
function onManageDialogKeydown(event: KeyboardEvent) {
  if (event.key !== 'Enter' || !hasSaveModifier(event) || manageDynamicBusy.value)
    return
  event.preventDefault()
  event.stopPropagation()
  saveManage()
}
function prepareSaveAsDialog(showPublic: boolean) {
  const wasOpen = saveAsOpen.value
  close()
  selectSaveAsNameOnOpen.value = showPublic
  saveAsName.value = getVariantItemTitle(selectedItem.value ?? { key: '', title: '' })
  saveAsNameError.value = ''
  saveAsDefaultError.value = ''
  saveAsDefault.value = false
  saveAsExecute.value = false
  saveAsPublic.value = false
  saveAsSupportPublicOverride.value = showPublic ? null : false
  if (rolesAdapter.value) {
    roleContexts.value = { role: [] }
    rolesAdapter.value.setSelectedContexts(roleContexts.value)
  }
  saveAsOpen.value = true
  if (!wasOpen)
    runDynamicVariantsLoadedCallback('saveAs')
  return api
}
function focusSaveAsName() {
  const input = document.getElementById(`${controlId.value}-save-as-name-inner`)
  if (input instanceof HTMLInputElement) {
    input.focus()
    input.setSelectionRange(0, selectSaveAsNameOnOpen.value ? input.value.length : 0)
  }
}
function normalizeRolesAdapter(value: Ui5VariantManagementRolesComponentContainer | Ui5VariantManagementRolesContextAdapter) {
  rolesAdapter.value = 'getComponentInstance' in value ? value.getComponentInstance() : value
}
function isRolesInputPromise(input: Ui5VariantManagementRolesInput): input is PromiseLike<Ui5VariantManagementRolesComponentContainer | Ui5VariantManagementRolesContextAdapter> {
  return 'then' in input && typeof input.then === 'function'
}
function openSaveAsDialog(styleClassName?: string, rolesComponentContainer?: Ui5VariantManagementRolesInput) {
  saveAsDialogStyleClass.value = styleClassName?.trim() ?? ''
  if (rolesComponentContainer && isRolesInputPromise(rolesComponentContainer)) {
    saveAsOpen.value = false
    void rolesComponentContainer.then((container) => {
      openSaveAsDialog(styleClassName, container)
    })
    return
  }
  if (rolesComponentContainer)
    normalizeRolesAdapter(rolesComponentContainer)
  if (rolesAdapter.value)
    setProperty('supportContexts', true)
  prepareSaveAsDialog(false)
  if (saveAsDialogStyleClass.value)
    saveAsSupportPublicOverride.value = false
}
function openSaveAsFromPopover() {
  return prepareSaveAsDialog(true)
}
function saveCurrent() {
  const item = selectedItem.value
  if (!item)
    return api
  fireVariantEvent<Ui5VariantManagementSaveParameters>('save', {
    name: getVariantItemTitle(item),
    overwrite: true,
    key: item.key,
    def: item.key === defaultKey.value,
  })
  modified.value = false
  emit('update:modified', false)
  close()
  return api
}
function confirmSaveAs() {
  saveAsDefaultError.value = ''
  const name = saveAsName.value.trim()
  validateSaveAsName(saveAsName.value)
  if (saveAsNameError.value) {
    document.getElementById(`${controlId.value}-save-as-name-inner`)?.focus()
    return
  }
  let contexts: Record<string, unknown> | undefined
  if (rolesAdapter.value) {
    try {
      if (!rolesAdapter.value.hasErrorsAndShowErrorMessage())
        contexts = rolesAdapter.value.getSelectedContexts()
    }
    catch {
      // SAP treats role context lookup failures as an undefined contexts value and still saves.
    }
    if (hasRestrictedContexts({ key: '', contexts }) && saveAsDefault.value) {
      saveAsDefaultError.value = messages.value.noDefaultOnRestricted
      return
    }
  }
  saveAsOpen.value = false
  fireVariantEvent<Ui5VariantManagementSaveParameters>('save', {
    key: null,
    name,
    overwrite: false,
    execute: saveAsExecute.value,
    def: saveAsDefault.value,
    public: showSaveAsPublic.value ? saveAsPublic.value : undefined,
    contexts,
  })
  saveAsSupportPublicOverride.value = null
}
/** sap.m.Input#getValue returns the live DOM text, so the dialog validates and saves what is typed. */
function onSaveAsNameInput(value: string) {
  saveAsName.value = value
  validateSaveAsName(value)
}
function validateSaveAsName(value: string) {
  const name = value.trim()
  const duplicate = items.value.some(item => getVariantItemTitle(item).toLocaleLowerCase() === name.toLocaleLowerCase())
  if (duplicate) {
    saveAsNameError.value = messages.value.duplicate
  }
  else if (!name) {
    saveAsNameError.value = messages.value.empty
  }
  else if (name.includes('{')) {
    saveAsNameError.value = formatUi5Message(messages.value.notAllowedCharacter, '{')
  }
  else if (name.length > 100) {
    saveAsNameError.value = formatUi5Message(messages.value.maxLength, 100)
  }
  else {
    saveAsNameError.value = ''
  }
  return !saveAsNameError.value
}
function cancelSaveAs() {
  if (!saveAsOpen.value)
    return
  saveAsOpen.value = false
  saveAsSupportPublicOverride.value = null
  fireVariantEvent('cancel', {})
}
function openManagementDialog(createAlways = false, styleClass?: string, rolesComponentContainer?: Ui5VariantManagementRolesInput) {
  if (createAlways)
    manageDialogRevision.value++
  if (styleClass) {
    manageDialogStyleClass.value = styleClass.trim()
    manageOriginalSupportPublic.value = effectiveProps.value.supportPublic
    manageOriginalSupportContexts.value = effectiveProps.value.supportContexts
    setProperty('supportPublic', false)
    setProperty('supportContexts', false)
  }
  else if (rolesComponentContainer && manageOriginalSupportContexts.value === null) {
    manageOriginalSupportContexts.value = effectiveProps.value.supportContexts
  }
  if (rolesComponentContainer && isRolesInputPromise(rolesComponentContainer)) {
    manageOpen.value = false
    void rolesComponentContainer.then((container) => {
      openManagementDialog(createAlways, styleClass, container)
    })
    return
  }
  if (rolesComponentContainer)
    normalizeRolesAdapter(rolesComponentContainer)
  if (rolesAdapter.value)
    setProperty('supportContexts', true)
  const wasOpen = manageOpen.value
  close()
  manageDialogCreated.value = true
  manageDraft.value = items.value.map(item => ({ ...item, title: getVariantItemTitle(item) }))
  manageDeleted.value = []
  manageDefaultKey.value = defaultKey.value
  manageSearch.value = ''
  manageOpen.value = true
  if (!wasOpen)
    runDynamicVariantsLoadedCallback('manage')
}
function runDynamicVariantsLoadedCallback(target: 'manage' | 'saveAs') {
  const callback = effectiveProps.value.dynamicVariantsLoadedCallback
  if (typeof callback !== 'function')
    return
  const result = callback()
  if (!result || typeof (result as Promise<unknown>).then !== 'function')
    return
  const busy = target === 'manage' ? manageDynamicBusy : saveAsDynamicBusy
  busy.value = true
  void Promise.resolve(result).finally(async () => {
    await nextTick()
    if (target === 'manage') {
      manageDraft.value = items.value.map(item => ({ ...item, title: getVariantItemTitle(item) }))
      manageDeleted.value = []
      manageDefaultKey.value = defaultKey.value
    }
    busy.value = false
  })
}
function hasRestrictedContexts(item: Ui5VariantManagementItem) {
  const roles = item.contexts?.role
  return Array.isArray(roles) && roles.length > 0
}
function getContextVisibilityText(item: Ui5VariantManagementItem) {
  if (item.key === standardKey.value)
    return ''
  return hasRestrictedContexts(item) ? messages.value.restricted : messages.value.allUsers
}
function cloneContexts(contexts: Record<string, unknown> | null | undefined) {
  return JSON.parse(JSON.stringify(toRaw(contexts ?? { role: [] }))) as Record<string, unknown>
}
function openRolesDialog(item: Ui5VariantManagementItem) {
  if (!rolesAdapter.value)
    return
  roleTargetKey.value = item.key
  roleContexts.value = cloneContexts(item.contexts)
  rolesAdapter.value.setSelectedContexts(roleContexts.value)
  rolesDialogRevision.value++
  rolesDialogOpen.value = true
}
function updateRoleContexts(value: Record<string, unknown>) {
  roleContexts.value = value
  rolesAdapter.value?.setSelectedContexts(value)
}
function saveRolesDialog() {
  const adapter = rolesAdapter.value
  if (!adapter || adapter.hasErrorsAndShowErrorMessage())
    return
  const contexts = cloneContexts(adapter.getSelectedContexts())
  roleContexts.value = contexts
  const item = manageDraft.value.find(entry => entry.key === roleTargetKey.value)
  if (!item)
    return
  item.contexts = contexts
  if (hasRestrictedContexts(item) && manageDefaultKey.value === item.key)
    manageDefaultKey.value = standardKey.value
  rolesDialogOpen.value = false
}
function cancelRolesDialog() {
  rolesDialogOpen.value = false
  const item = manageDraft.value.find(entry => entry.key === roleTargetKey.value)
  rolesAdapter.value?.setSelectedContexts(cloneContexts(item?.contexts))
}
function destroyManageDialog() {
  manageOpen.value = false
  manageDialogCreated.value = false
  restoreManageIntegration()
}
function deleteManagedVariant(key: string) {
  const item = manageDraft.value.find(entry => entry.key === key)
  if (!item?.remove)
    return
  manageDeleted.value.push(key)
  manageDraft.value = manageDraft.value.filter(entry => entry.key !== key)
  if (manageDefaultKey.value === key) {
    manageDefaultKey.value = standardKey.value
    if (effectiveProps.value.supportFavorites) {
      const newDefaultItem = manageDraft.value.find(entry => entry.key === manageDefaultKey.value)
      if (newDefaultItem && !newDefaultItem.favorite)
        newDefaultItem.favorite = true
    }
  }
}
function setManageDefault(key: string, selected: boolean) {
  if (selected)
    manageDefaultKey.value = key
}
function cancelManage() {
  if (!manageOpen.value)
    return
  manageOpen.value = false
  fireVariantEvent('manageCancel', {})
  restoreManageIntegration()
}
function restoreManageIntegration() {
  if (manageOriginalSupportPublic.value !== null) {
    setProperty('supportPublic', manageOriginalSupportPublic.value)
    setProperty('supportContexts', false)
    manageOriginalSupportPublic.value = null
    manageOriginalSupportContexts.value = null
    manageDialogStyleClass.value = ''
    rolesAdapter.value = null
  }
  else if (manageOriginalSupportContexts.value !== null) {
    setProperty('supportContexts', manageOriginalSupportContexts.value)
    manageOriginalSupportContexts.value = null
    rolesAdapter.value = null
  }
}
function onManageOpenChange(value: boolean) {
  if (!value) {
    cancelManage()
    return
  }
  manageOpen.value = true
}
function saveManage() {
  const invalidName = filteredManageDraft.value.find(item => getManageNameError(item))
  if (invalidName) {
    document.querySelector<HTMLElement>('.sapMVarMngmtManageDialog input[aria-invalid="true"]')?.focus()
    return
  }
  const renamed = manageDraft.value.flatMap((draft) => {
    const original = getItemByKey(draft.key)
    return original && getVariantItemTitle(original) !== draft.title ? [{ key: draft.key, name: draft.title }] : []
  })
  const favoriteChanges = manageDraft.value.flatMap((draft) => {
    const original = getItemByKey(draft.key)
    return original && original.favorite !== draft.favorite ? [{ key: draft.key, visible: draft.favorite ?? true }] : []
  })
  const executeChanges = manageDraft.value.flatMap((draft) => {
    const original = getItemByKey(draft.key)
    return original && original.executeOnSelect !== draft.executeOnSelect ? [{ key: draft.key, exe: draft.executeOnSelect ?? false }] : []
  })
  const contextChanges = manageDraft.value.flatMap((draft) => {
    const original = getItemByKey(draft.key)
    return original && JSON.stringify(original.contexts ?? { role: [] }) !== JSON.stringify(draft.contexts ?? { role: [] })
      ? [{ key: draft.key, contexts: cloneContexts(draft.contexts) }]
      : []
  })
  const parameters: Record<string, unknown> = {}
  if (renamed.length)
    parameters.renamed = renamed
  if (manageDeleted.value.length)
    parameters.deleted = [...manageDeleted.value]
  if (favoriteChanges.length)
    parameters.fav = favoriteChanges
  if (executeChanges.length)
    parameters.exe = executeChanges
  if (contextChanges.length)
    parameters.contexts = contextChanges
  if (manageDefaultKey.value !== defaultKey.value)
    parameters.def = manageDefaultKey.value
  fireVariantEvent('manage', parameters)
  items.value = manageDraft.value.map(item => ({ ...item, text: item.title }))
  emit('update:items', [...items.value])
  if (manageDefaultKey.value !== defaultKey.value)
    setDefaultKey(manageDefaultKey.value)
  if (manageDeleted.value.includes(selectedKey.value))
    setSelectedKey('')
  manageOpen.value = false
  restoreManageIntegration()
}
function getManageNameError(item: Ui5VariantManagementItem & { title: string }) {
  const name = item.title.trim()
  const duplicate = manageDraft.value.some(candidate => candidate.key !== item.key
    && candidate.visible !== false
    && getVariantItemTitle(candidate).toLowerCase() === name.toLowerCase())
  if (duplicate)
    return messages.value.duplicate
  if (!name)
    return messages.value.empty
  if (name.includes('{'))
    return formatUi5Message(messages.value.notAllowedCharacter, '{')
  if (name.length > 100)
    return formatUi5Message(messages.value.maxLength, 100)
  return ''
}
function onSaveAsOpenChange(value: boolean) {
  if (!value) {
    cancelSaveAs()
    return
  }
  saveAsOpen.value = true
}
function getItemByKey(key: string) {
  return items.value.find(item => item.key === key) ?? null
}
function addItem(item: Ui5VariantManagementItem) {
  items.value.push(item)
  emit('update:items', [...items.value])
  return api
}
function insertItem(item: Ui5VariantManagementItem, index: number) {
  items.value.splice(Math.max(0, Math.min(items.value.length, index)), 0, item)
  emit('update:items', [...items.value])
  return api
}
function removeItem(item: Ui5VariantManagementItem | string | number) {
  const index = typeof item === 'number' ? item : items.value.findIndex(entry => entry.key === (typeof item === 'string' ? item : item.key))
  if (index < 0 || index >= items.value.length)
    return null
  const removed = items.value.splice(index, 1)[0] ?? null
  if (removed?.key === selectedKey.value)
    setSelectedKey('')
  emit('update:items', [...items.value])
  return removed
}
function removeAllItems() {
  const removed = [...items.value]
  items.value = []
  setSelectedKey('')
  emit('update:items', [])
  return removed
}
function destroyItems() {
  removeAllItems()
  return api
}
function getVariantBindingPath(value: string) {
  const trimmed = value.trim()
  const expression = trimmed.startsWith('{') && trimmed.endsWith('}') ? trimmed.slice(1, -1).trim() : trimmed
  const separator = expression.indexOf('>')
  return separator < 0
    ? { modelName: undefined as string | undefined, path: expression }
    : { modelName: expression.slice(0, separator) || undefined, path: expression.slice(separator + 1) }
}
function readVariantTemplateValue(row: Record<string, unknown>, source: string | ((row: Record<string, unknown>) => unknown)) {
  if (typeof source === 'function')
    return source(row)
  const path = getVariantBindingPath(source).path.replace(/^\//, '')
  return path.split('/').filter(Boolean).reduce<unknown>((value, segment) => {
    if (!value || typeof value !== 'object')
      return undefined
    return (value as Record<string, unknown>)[segment]
  }, row)
}
function materializeVariantItem(value: unknown, info: Ui5VariantManagementBindingInfo): Ui5VariantManagementItem | undefined {
  const formatted = info.formatter?.(value)
  if (formatted !== undefined)
    value = formatted
  if (!value || typeof value !== 'object')
    return undefined
  const row = value as Record<string, unknown>
  const template = info.template as Ui5VariantManagementItemTemplate | undefined
  if (typeof template === 'function')
    return template(row) ?? undefined
  if (!template && typeof row.key === 'string')
    return row as unknown as Ui5VariantManagementItem
  const item: Record<string, unknown> = {}
  const properties = ['key', 'text', 'title', 'visible', 'favorite', 'executeOnSelect', 'remove', 'rename', 'changeable', 'author', 'sharing', 'contexts'] as const
  for (const property of properties) {
    const source = template?.[property]
    if (source !== undefined)
      item[property] = readVariantTemplateValue(row, source)
    else if (property in row)
      item[property] = row[property]
  }
  if (item.key === undefined)
    return undefined
  item.key = String(item.key)
  if (item.title === undefined && item.text !== undefined)
    item.title = item.text
  if (item.text === undefined && item.title !== undefined)
    item.text = item.title
  return item as unknown as Ui5VariantManagementItem
}
function publishBoundVariantItems(contexts: Array<VariantListContext | undefined>, state: VariantItemsBinding) {
  if (itemsBinding !== state)
    return
  items.value = contexts.flatMap((context) => {
    const value = context?.getObject?.()
    if (value === undefined)
      return []
    const item = materializeVariantItem(value, state.info)
    return item ? [item] : []
  })
}
function unbindItems(suppressReset = false) {
  const state = itemsBinding
  itemsBinding = undefined
  state?.stopWatch?.()
  state?.stopContextWatch?.()
  state?.stopModelWatch?.()
  if (state?.changeHandler)
    state.binding?.detachChange?.(state.changeHandler)
  state?.binding?.destroy?.()
  if (!suppressReset)
    items.value = [...props.items]
  return api
}
function bindItems(
  bindingInput: Ui5VariantManagementBindingInput,
  itemTemplate?: Ui5VariantManagementItemTemplate,
  sorters?: unknown,
  filters?: unknown,
  bindingParameters?: Record<string, unknown>,
) {
  unbindItems(true)
  const info = (typeof bindingInput === 'string' ? { path: bindingInput } : { ...bindingInput }) as Ui5VariantManagementBindingInfo
  if (itemTemplate !== undefined)
    info.template = itemTemplate
  if (sorters !== undefined)
    info.sorters = sorters
  if (filters !== undefined)
    info.filters = filters
  if (bindingParameters !== undefined)
    info.parameters = bindingParameters
  const resolved = getVariantBindingPath(String(info.path ?? ''))
  info.model ??= resolved.modelName
  info.path = resolved.path
  if (!info.path)
    throw new TypeError('Binding VariantManagement aggregation "items" requires a path.')
  const state: VariantItemsBinding = { info }
  itemsBinding = state
  const model = modelContext.getModel(info.model) as (Ui5ModelInstance & { bindList?: (...args: unknown[]) => VariantListBinding }) | undefined
  if (!model) {
    state.stopModelWatch = watch(() => modelContext.getModel(info.model), nextModel => nextModel && bindItems(info, itemTemplate), { flush: 'sync' })
    return api
  }
  if (typeof model.bindList !== 'function') {
    itemsBinding = undefined
    throw new Error('No list-binding model is available for sap.m.VariantManagement aggregation "items".')
  }
  const path = info.path
  const context = modelContext.getBindingContext(info.model)
  if (!(model instanceof JsonModel) && !path.startsWith('/') && !context) {
    state.stopContextWatch = watch(() => modelContext.getBindingContext(info.model), nextContext => nextContext && bindItems(info, itemTemplate), { flush: 'sync' })
    return api
  }
  const resolvedPath = path.startsWith('/') || !context ? path : `${context.getPath().replace(/\/$/, '')}/${path.replace(/^\/+/, '')}`
  const binding = model instanceof JsonModel
    ? model.bindList(path, context as never, info.sorters as never, info.filters as never, info.parameters)
    : model.bindList(resolvedPath, info.parameters ?? {})
  state.binding = binding
  const getContexts = () => binding.getContexts?.(0, binding.getLength?.()) ?? binding.contexts?.value ?? []
  const refresh = () => publishBoundVariantItems(getContexts(), state)
  state.changeHandler = refresh
  binding.attachChange?.(state.changeHandler)
  if (model instanceof JsonModel) {
    refresh()
  }
  else {
    const requestLength = Math.max(1, Number(info.parameters?.$top ?? info.parameters?.pageSize ?? 100))
    const sortersValue = info.sorters === undefined ? [] : Array.isArray(info.sorters) ? info.sorters : [info.sorters]
    const request = binding.applyQuery && (sortersValue.length > 0 || info.filters !== undefined)
      ? binding.applyQuery(sortersValue, info.filters)
      : binding.requestContexts?.(0, requestLength)
    void request?.then(contexts => publishBoundVariantItems(contexts, state)).catch(refresh)
  }
  state.stopWatch = watch(() => binding.contexts?.value, refresh)
  state.stopContextWatch = watch(() => modelContext.getBindingContext(info.model), (nextContext) => {
    if (model instanceof JsonModel)
      binding.setContext?.(nextContext)
    else if (!path.startsWith('/') && nextContext)
      bindItems(info, itemTemplate)
  }, { flush: 'sync' })
  state.stopModelWatch = watch(() => modelContext.getModel(info.model), nextModel => nextModel !== model && bindItems(info, itemTemplate), { flush: 'sync' })
  return api
}
function getBinding(name: string) {
  return name === 'items' ? itemsBinding?.binding : undefined
}
function getBindingInfo(name: string) {
  return name === 'items' && itemsBinding ? { ...itemsBinding.info } : undefined
}
function indexOfItem(item: Ui5VariantManagementItem) {
  return items.value.findIndex(entry => entry.key === item.key)
}
function setSelectedKey(value: string) {
  selectedKey.value = value
  emit('update:selectedKey', value)
  return api
}
function setCurrentVariantKey(value: string) {
  const item = getItemByKey(value)
  if (!item) {
    console.error(`setCurrentVariantKey called with unknown key:'${value}'`)
    return
  }
  const sameKey = selectedKey.value === value
  if (sameKey && effectiveProps.value._selectStategyForSameItem === false)
    return
  setSelectedKey(value)
  fireVariantEvent('select', { key: value })
}
function setDefaultKey(value: string) {
  defaultKey.value = value
  emit('update:defaultKey', value)
  return api
}
function setModified(value: boolean) {
  modified.value = value
  emit('update:modified', value)
  return api
}
function setTooltip(value: Ui5ElementTooltip) {
  const normalized = value ?? null
  apiPropertyOverrides.value = { ...apiPropertyOverrides.value, tooltip: normalized }
  emit('update:tooltip', normalized)
  return api
}
function setLayoutData(value: unknown) {
  layoutData.value = toRaw(value ?? null)
  emit('update:layoutData', layoutData.value)
  return api
}
function getAggregation(name: 'items' | 'tooltip' | 'layoutData') {
  if (name === 'items')
    return [...items.value]
  if (name === 'tooltip')
    return effectiveProps.value.tooltip ?? null
  return layoutData.value
}
function data(keyOrValues?: string | Record<string, unknown> | null, value?: unknown, writeToDom = false): unknown {
  if (arguments.length === 0)
    return Object.fromEntries(Object.entries(customDataEntries.value).map(([key, entry]) => [key, entry.value]))

  if (keyOrValues === null) {
    if (arguments.length !== 1)
      throw new TypeError('Removing all custom data does not accept additional arguments')
    customDataEntries.value = {}
    return api
  }

  if (typeof keyOrValues === 'string') {
    const key = keyOrValues
    if (arguments.length === 1)
      return Object.hasOwn(customDataEntries.value, key) ? customDataEntries.value[key]!.value : null

    if (writeToDom && (!/^[a-z_][\w.-]*$/i.test(key) || key.startsWith('sap-ui') || typeof value !== 'string'))
      throw new TypeError('DOM custom data requires a valid HTML attribute key and a string value')

    if (value === null) {
      const next = { ...customDataEntries.value }
      delete next[key]
      customDataEntries.value = next
    }
    else {
      customDataEntries.value = { ...customDataEntries.value, [key]: { value, writeToDom } }
    }
    return api
  }

  if (keyOrValues && typeof keyOrValues === 'object' && !Array.isArray(keyOrValues)) {
    for (const [key, entryValue] of Object.entries(keyOrValues))
      data(key, entryValue)
    return api
  }

  throw new TypeError('Custom data expects a key, a key/value pair, an object, or null')
}
function setAggregation(name: 'items' | 'tooltip' | 'layoutData', value: unknown) {
  if (name === 'tooltip')
    return setTooltip(value as Ui5ElementTooltip)
  if (name === 'layoutData')
    return setLayoutData(value)
  if (!Array.isArray(value))
    throw new TypeError('The items aggregation of sap.m.VariantManagement must be an array')
  items.value = [...value] as Ui5VariantManagementItem[]
  emit('update:items', [...items.value])
  if (selectedKey.value && !items.value.some(item => item.key === selectedKey.value))
    setSelectedKey('')
  return api
}
function destroyAggregation(name: 'items' | 'tooltip' | 'layoutData') {
  if (name === 'items')
    return destroyItems()
  if (name === 'tooltip')
    return setTooltip(null)
  return setLayoutData(null)
}
function refreshTitle() {
  titleRefreshRevision.value++
}
function addStyleClass(name: string) {
  if (!styleClasses.value.includes(name))
    styleClasses.value = [...styleClasses.value, name]
  return api
}
function removeStyleClass(name: string) {
  styleClasses.value = styleClasses.value.filter(value => value !== name)
  return api
}
function hasStyleClass(name: string) {
  return styleClasses.value.includes(name)
}
function toggleStyleClass(name: string, force?: boolean) {
  return (force ?? !hasStyleClass(name)) ? addStyleClass(name) : removeStyleClass(name)
}
function setProperty(name: string, value: unknown) {
  const property = ui5VariantManagementMetadata.getManagedProperty(name)
  if (!property)
    throw new Error(`Property "${name}" does not exist in sap.m.VariantManagement`)
  const defaultValue = ui5VariantManagementMetadata.getPropertyDefaults()[name]
  const normalized = value ?? defaultValue
  if (property.type === 'boolean' && typeof normalized !== 'boolean')
    throw new TypeError(`Property "${name}" of sap.m.VariantManagement must be a boolean`)
  if (name === 'busyIndicatorDelay' && !Number.isInteger(normalized))
    throw new TypeError('Property "busyIndicatorDelay" of sap.m.VariantManagement must be an integer')
  if (name === 'busyIndicatorSize' && !['Auto', 'Large', 'Medium', 'Small', 'Section'].includes(String(normalized)))
    throw new TypeError('Property "busyIndicatorSize" of sap.m.VariantManagement must be a valid sap.ui.core.BusyIndicatorSize')
  if (name === 'fieldGroupIds') {
    if (!Array.isArray(normalized) || !normalized.every(id => typeof id === 'string'))
      throw new TypeError('Property "fieldGroupIds" of sap.m.VariantManagement must be a string array')
    return setFieldGroupIds(normalized as string[])
  }
  if (property.type === 'string' && typeof normalized !== 'string')
    throw new TypeError(`Property "${name}" of sap.m.VariantManagement must be a string`)
  if (property.type === 'sap.ui.core.CSSSize' && (typeof normalized !== 'string' || !isUi5CssSize(normalized)))
    throw new TypeError(`Property "${name}" of sap.m.VariantManagement must be a valid sap.ui.core.CSSSize`)
  if (property.type === 'sap.ui.core.TitleLevel' && !['Auto', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6'].includes(normalized as string))
    throw new TypeError(`Property "${name}" of sap.m.VariantManagement must be a valid sap.ui.core.TitleLevel`)
  if (name === 'selectedKey')
    return setSelectedKey(normalized as string)
  if (name === 'defaultKey')
    return setDefaultKey(normalized as string)
  if (name === 'modified')
    return setModified(normalized as boolean)
  if (name === '_standardKey') {
    standardKeyOverride.value = normalized as string
    emit(`update:${name}` as never, normalized as never)
    return api
  }
  apiPropertyOverrides.value = { ...apiPropertyOverrides.value, [name]: normalized }
  emit(`update:${name}` as never, normalized as never)
  return api
}

/** Deprecated SAP Element convenience API: read a property or write it and return this. */
function prop(name: string, value?: unknown): unknown {
  if (arguments.length === 1)
    return api.getProperty(name)
  return api.setProperty(name, value)
}

function makePropertyAccessors(): Record<string, (...args: unknown[]) => unknown> {
  const accessors: Record<string, (...args: unknown[]) => unknown> = {}
  for (const name of Object.keys(ui5VariantManagementMetadata.getPropertyDefaults())) {
    const suffix = `${name[0]?.toUpperCase() ?? ''}${name.slice(1)}`
    accessors[`get${suffix}`] = () => api.getProperty(name)
    accessors[`set${suffix}`] = value => setProperty(name, value)
  }
  return accessors
}

function getObjectBinding(modelName?: string) {
  return objectBindings.get(modelName ?? '')?.binding
}
function bindObject(bindingInfo: Ui5BindingInput) {
  const info = typeof bindingInfo === 'string' ? { path: bindingInfo } : { ...bindingInfo }
  let modelName = info.model ?? ''
  if (info.path) {
    const separator = info.path.indexOf('>')
    if (separator >= 0) {
      if (info.model === undefined)
        modelName = info.path.slice(0, separator)
      info.path = info.path.slice(separator + 1)
    }
  }
  if (!info.path)
    throw new TypeError('An object binding requires a path.')

  const model = modelContext.getModel(modelName) as (Ui5ModelInstance & {
    bindContext?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle
    bindObject?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle
    getObject?: (path?: string) => unknown
    getProperty?: (path: string) => unknown
  }) | undefined
  const parentContext = objectBindings.get(modelName)?.binding.getBoundContext?.() as Ui5ModelBindingContext | undefined
    ?? modelContext.getBindingContext(modelName)
  const binding = model?.bindContext?.(info.path, parentContext, info.parameters)
    ?? model?.bindObject?.(info.path, parentContext, info.parameters)
  const previous = objectBindings.get(modelName)
  previous?.binding.detachChange?.(previous.onChange)
  previous?.binding.destroy?.()

  const path = info.path.startsWith('/')
    ? info.path
    : `${parentContext?.getPath().replace(/\/$/, '') ?? ''}/${info.path}`
  const getNativeContext = () => binding?.getBoundContext?.() as (Ui5ModelBindingContext & Ui5BindingHandle) | undefined
  const context: Ui5ModelBindingContext = {
    getPath: () => getNativeContext()?.getPath?.() ?? path,
    getObject: (relativePath = '') => {
      const nativeContext = getNativeContext()
      if (nativeContext?.getObject)
        return nativeContext.getObject(relativePath)
      const fullPath = relativePath ? `${path.replace(/\/$/, '')}/${relativePath.replace(/^\//, '')}` : path
      return model?.getProperty?.(fullPath) ?? model?.getObject?.(fullPath)
    },
    getProperty: (relativePath: string) => {
      const nativeContext = getNativeContext()
      if (nativeContext?.getProperty)
        return nativeContext.getProperty(relativePath)
      return context.getObject?.(relativePath)
    },
  }
  const adapter: Ui5BindingHandle = binding ?? {
    getPath: () => path,
    getBoundContext: () => context,
    getObject: relativePath => context.getObject?.(relativePath),
    getValue: () => context.getObject?.(),
    destroy: () => undefined,
  }
  const onChange = () => modelContext.setBindingContext(context, modelName)
  adapter.attachChange?.(onChange)
  objectBindings.set(modelName, { binding: adapter, context, onChange })
  modelContext.setBindingContext(context, modelName)
  return api
}
function unbindObject(modelName?: string) {
  const key = modelName ?? ''
  const objectBinding = objectBindings.get(key)
  objectBinding?.binding.detachChange?.(objectBinding.onChange)
  objectBinding?.binding.destroy?.()
  objectBindings.delete(key)
  modelContext.setBindingContext(undefined, key)
  return api
}
function setBindingContext(context: Ui5ModelBindingContext | null | undefined, modelName?: string) {
  const key = modelName ?? ''
  const currentBinding = objectBindings.get(key)
  if (currentBinding && currentBinding.context !== context)
    unbindObject(key)
  modelContext.setBindingContext(context, key)
  return api
}

api = Object.assign({
  getId: () => controlId.value,
  getParent,
  getIdForLabel: () => controlId.value,
  getDomRef: () => variantRoot.value,
  getFocusDomRef: () => trigger.value?.getFocusDomRef() ?? null,
  focus: (options?: { preventScroll?: boolean }) => {
    api.getFocusDomRef()?.focus({ preventScroll: options?.preventScroll ?? false })
  },
  isFocusable: () => {
    const focusDomRef = api.getFocusDomRef()
    if (!focusDomRef || !variantRoot.value?.isConnected || effectiveProps.value.blocked || busyIndicatorVisible.value || focusDomRef.hasAttribute('disabled'))
      return false
    const isNativelyFocusable = focusDomRef.matches('input, button, select, textarea, a[href], area[href], iframe, object, embed, summary, [contenteditable="true"]')
    return isNativelyFocusable || focusDomRef.tabIndex >= 0
  },
  data,
  prop,
  getInterface: () => api,
  isDestroyed: () => destroyed.value,
  toString: () => `Element sap.m.VariantManagement#${controlId.value}`,
  allowTextSelection: (allow: boolean) => {
    textSelectionAllowed.value = allow
    return api
  },
  getMetadata: () => ui5VariantManagementMetadata,
  isA: (name: string | string[]) => ui5VariantManagementMetadata.isA(name),
  isBusy: () => Boolean(effectiveProps.value.busy),
  getFieldGroupIds: () => [...fieldGroupIds.value],
  setFieldGroupIds,
  addStyleClass,
  removeStyleClass,
  hasStyleClass,
  toggleStyleClass,
  checkFieldGroupIds,
  triggerValidateFieldGroup,
  fireValidateFieldGroup,
  attachValidateFieldGroup,
  detachValidateFieldGroup,
  attachEvent: (...args: unknown[]) => attachManagedObjectEvent(args[0] as string, args.slice(1)),
  attachEventOnce: (...args: unknown[]) => attachManagedObjectEvent(args[0] as string, args.slice(1), true),
  detachEvent: (eventId: string, handler: Ui5VariantManagementManagedObjectEventHandler, listener?: unknown) => detachManagedObjectEvent(eventId, handler, listener),
  fireEvent: (eventId: string, ...args: unknown[]) => fireManagedObjectEvent(eventId, args),
  hasListeners: (eventId: string) => Boolean(
    managedObjectEventHandlers.get(eventId)?.length
    || variantEventHandlers.get(eventId as VariantManagementEventName)?.length
    || (eventId === 'validateFieldGroup' && validateFieldGroupHandlers.length),
  ),
  getItems: () => [...items.value],
  getBinding,
  getBindingInfo,
  bindItems,
  bindAggregation: (name: string, binding: Ui5VariantManagementBindingInput, template?: Ui5VariantManagementItemTemplate) => name === 'items' ? bindItems(binding, template) : api,
  unbindItems,
  unbindAggregation: (name: string, suppressReset?: boolean) => name === 'items' ? unbindItems(suppressReset) : api,
  addItem,
  insertItem,
  removeItem,
  removeAllItems,
  destroyItems,
  indexOfItem,
  getItemByKey,
  getSelectedKey: () => selectedKey.value,
  setSelectedKey,
  getCurrentVariantKey: () => selectedKey.value,
  setCurrentVariantKey,
  getSelectedVariantText: (key: string) => {
    const item = getItemByKey(key)
    return item ? getVariantItemTitle(item) : ''
  },
  getDesignMode: () => designMode.value,
  setDesignMode: (value: boolean) => {
    designMode.value = value
  },
  setHasNoData: (value: boolean) => {
    hasNoData.value = value
  },
  getTitle: () => titleControl.value as unknown as { getText?: () => string } | null,
  refreshTitle,
  getStandardVariantKey: () => standardKey.value || null,
  setStandardVariantKey: (key: string) => {
    standardKeyOverride.value = key
  },
  getDefaultKey: () => defaultKey.value,
  setDefaultKey,
  getModified: () => modified.value,
  setModified,
  isOpen: () => openState.value,
  open,
  openSaveAsDialog,
  setShowAsText: (value: boolean) => setProperty('_showAsText', value),
  getShowAsText: () => Boolean(api.getProperty('_showAsText')),
  setShowFooter: (value: boolean) => setProperty('showFooter', value),
  setPopoverTitle: (value: string) => setProperty('popoverTitle', value),
  setDisplayTextForExecuteOnSelectionForStandardVariant: (value: string) => setProperty('_displayTextForExecuteOnSelectionForStandardVariant', value),
  getDisplayTextForExecuteOnSelectionForStandardVariant: () => String(api.getProperty('_displayTextForExecuteOnSelectionForStandardVariant') ?? ''),
  openManagementDialog,
  getManageDialog: () => manageDialogCreated.value ? manageDialogRef.value as unknown as Ui5DialogPublicApi : null,
  destroyManageDialog,
  saveCurrent,
  close,
  getOverflowToolbarConfig: () => ({ canOverflow: false, invalidationEvents: ['save', 'manage', 'select'] }),
  getProperty: (name: keyof Ui5VariantManagementProps) => name === 'selectedKey' ? selectedKey.value : name === 'defaultKey' ? defaultKey.value : name === 'modified' ? modified.value : name === 'fieldGroupIds' ? [...fieldGroupIds.value] : name === '_standardKey' ? standardKeyOverride.value : (effectiveProps.value as Record<string, unknown>)[name],
  getTooltip: () => effectiveProps.value.tooltip ?? null,
  getModel: (modelName?: string) => modelContext.getModel(modelName),
  setModel(model: Ui5ModelInstance | null | undefined, modelName?: string) {
    modelContext.setModel(model, modelName)
    return api
  },
  hasModel: (modelName?: string) => modelContext.hasModel(modelName),
  getOwnModels: () => modelContext.getOwnModels(),
  getBindingContext: (modelName?: string) => modelContext.getBindingContext(modelName),
  setBindingContext,
  getBindingContextPath: (modelName?: string) => modelContext.getBindingContext(modelName)?.getPath(),
  bindObject,
  unbindObject,
  bindContext: bindObject,
  unbindContext: unbindObject,
  bindElement: bindObject,
  unbindElement: unbindObject,
  getObjectBinding,
  getElementBinding: getObjectBinding,
  isBound: (name?: string) => name === undefined ? objectBindings.size > 0 || Boolean(itemsBinding) : name === 'items' ? Boolean(itemsBinding) : objectBindings.has(name),
  getTooltip_AsString: () => getTooltipAsString(effectiveProps.value.tooltip ?? null),
  getTooltip_Text: () => getTooltipText(effectiveProps.value.tooltip ?? null),
  setTooltip,
  destroyTooltip: () => setTooltip(null),
  getLayoutData: () => layoutData.value,
  setLayoutData,
  destroyLayoutData: () => setLayoutData(null),
  getAggregation,
  setAggregation,
  destroyAggregation,
  setProperty,
  attachSave: (...args: unknown[]) => attachVariantEvent('save', args),
  detachSave: (handler: Ui5VariantManagementEventHandler, listener?: unknown) => detachVariantEvent('save', handler, listener),
  fireSave: (parameters: Partial<Ui5VariantManagementSaveParameters> = {}) => {
    fireVariantEvent('save', parameters)
    return api
  },
  attachCancel: (...args: unknown[]) => attachVariantEvent('cancel', args),
  detachCancel: (handler: Ui5VariantManagementEventHandler, listener?: unknown) => detachVariantEvent('cancel', handler, listener),
  fireCancel: (parameters: Record<string, never> = {}) => {
    fireVariantEvent('cancel', parameters)
    return api
  },
  attachManageCancel: (...args: unknown[]) => attachVariantEvent('manageCancel', args),
  detachManageCancel: (handler: Ui5VariantManagementEventHandler, listener?: unknown) => detachVariantEvent('manageCancel', handler, listener),
  fireManageCancel: (parameters: Record<string, never> = {}) => {
    fireVariantEvent('manageCancel', parameters)
    return api
  },
  attachManage: (...args: unknown[]) => attachVariantEvent('manage', args),
  detachManage: (handler: Ui5VariantManagementEventHandler, listener?: unknown) => detachVariantEvent('manage', handler, listener),
  fireManage: (parameters: Record<string, unknown> = {}) => {
    fireVariantEvent('manage', parameters)
    return api
  },
  attachSelect: (...args: unknown[]) => attachVariantEvent('select', args),
  detachSelect: (handler: Ui5VariantManagementEventHandler, listener?: unknown) => detachVariantEvent('select', handler, listener),
  fireSelect: (parameters: { key?: string } = {}) => {
    fireVariantEvent('select', parameters)
    return api
  },
}, makePropertyAccessors()) as unknown as Ui5VariantManagementPublicApi
defineExpose(withUi5ControlBase(api, ui5VariantManagementMetadata, { instance: getCurrentInstance(), modelContext }))
</script>

<template>
  <span
    v-if="!effectiveProps.visible"
    :id="`sap-ui-invisible-${controlId}`"
    ref="variantRoot"
    :data-sap-ui="`sap-ui-invisible-${controlId}`"
    class="sapUiHiddenPlaceholder"
    aria-hidden="true"
  />
  <div v-else :id="controlId" ref="variantRoot" v-bind="customDataAttributes" class="sapMVarMngmt" :class="[styleClasses, textSelectionAllowed && 'sapUiSelectable', busyIndicatorVisible && 'sapUiLocalBusy']" :title="getTooltipAsString(effectiveProps.tooltip) || undefined" :aria-busy="busyIndicatorVisible ? 'true' : undefined" :data-ui5-field-group-ids="fieldGroupIds.length ? fieldGroupIds.join(',') : undefined" :style="{ maxWidth: effectiveProps.maxWidth, position: busyIndicatorVisible || effectiveProps.blocked ? 'relative' : undefined }" @keyup="onVariantKeyup" @keydown="onVariantKeydown" @focusout="onFieldGroupFocusout">
    <span :id="`${controlId}-invText`" class="sapUiInvisibleText">{{ modified ? formatUi5Message(messages.modified, triggerText) : triggerText }}</span>
    <div ref="variantLayout" class="sapUiHLayout sapMVarMngmtLayout" :class="{ sapMVarMngmtLayoutModifiedHidden: !modified }" :inert="busyIndicatorVisible || effectiveProps.blocked" @click="togglePopover">
      <div class="sapUiHLayoutChildWrapper">
        <Ui5Title v-if="!effectiveProps._showAsText" ref="titleControl" :text="triggerText" :level="effectiveProps.level" :title-style="effectiveProps.titleStyle" class="sapMVarMngmtTitle sapMVarMngmtClickable" />
        <Ui5Text v-else ref="titleControl" :text="triggerText" class="sapMVarMngmtTitle sapMVarMngmtClickable" />
      </div>
      <div class="sapUiHLayoutChildWrapper">
        <Ui5Text text="*" class="sapMVarMngmtModified sapMVarMngmtClickable" :visible="modified" />
      </div>
      <div class="sapUiHLayoutChildWrapper">
        <Ui5Button
          ref="trigger" icon="sap-icon://slim-arrow-down" type="Transparent" :tooltip="messages.selectView"
          :enabled="!designMode"
          :aria-labelled-by="[`${controlId}-invText`]" aria-has-popup="Dialog" :aria-expanded="openState"
          class="sapMVarMngmtClickable" :class="{ sapMVarMngmtError: effectiveProps.inErrorState }"
        />
      </div>
    </div>
    <Ui5Popover
      :id="`${controlId}-popover`" ref="popover" class="sapMVarMngmtPopover sapMPopoverWithArrow sapMPopoverResizeHandleBottomRight" :class="{ sapMVarMngmtErrorContent: effectiveProps.inErrorState }" :open="openState" :open-by="popoverAnchor"
      placement="VerticalPreferredBottom" :show-arrow="true" :resizable="!effectiveProps.inErrorState" :offset-x="0" :offset-y="-1" content-width="400px" content-height="300px" max-height="28rem"
      @update:open="onVariantPopoverOpenChange" @keydown="onVariantPopoverKeydown"
    >
      <template #header>
        <div class="sapMVarMngmtPopoverHeader">
          {{ effectiveProps.popoverTitle }}
        </div>
      </template>
      <template v-if="!effectiveProps.inErrorState" #resizeHandle>
        <span class="sapMPopoverResizeHandleIcon sapUiIcon" :data-sap-ui-icon-content="sapIconRegistry['resize-corner'].content" aria-hidden="true" style="font-family: 'SAP-icons'" />
      </template>
      <template v-if="!effectiveProps.inErrorState && variantListItems.length > 9" #subHeader>
        <Ui5Toolbar>
          <Ui5SearchField v-model="variantSearch" :aria-label="messages.searchViews" />
        </Ui5Toolbar>
      </template>
      <div v-if="effectiveProps.inErrorState" class="sapMVarMngmtErrorPopover sapMFlexBox sapMVBox">
        <div><span class="sapUiIcon sapUiIconWithoutText" :data-sap-ui-icon-content="sapIconRegistry['message-error'].content" aria-hidden="true" style="font-family: 'SAP-icons'; font-size: 4rem; color: lightgray" /></div>
        <div><Ui5Title title-style="H2" level="H2" :text="messages.errorTitle" /></div>
        <div><Ui5Text text-align="Center" :text="messages.errorDescription" /></div>
      </div>
      <ul v-else class="sapMSelectList sapMVarMngmtItems" role="listbox" :aria-label="messages.views" :tabindex="filteredVariantListItems.length ? -1 : 0" @keydown="onVariantListKeydown">
        <li
          v-for="(item, index) in filteredVariantListItems" :key="item.key" :data-variant-key="item.key" role="option"
          class="sapMSelectListItemBase sapMSelectListItem sapMSelectListItemBaseHoverable sapMVarMngmtItem"
          :class="{ sapMSelectListItemBaseSelected: selectedOptionKey === item.key, sapMVarMngmtItemSelected: selectedOptionKey === item.key }"
          :aria-selected="selectedOptionKey === item.key" :aria-posinset="index + 1" :aria-setsize="filteredVariantListItems.length" :tabindex="tabbableVariantKey === item.key ? 0 : -1" @focus="focusedVariantKey = item.key" @click="selectVariant(item.key)"
        >
          {{ getVariantItemTitle(item) }}
        </li>
      </ul>
      <p v-if="!effectiveProps.inErrorState && !filteredVariantListItems.length" class="sapMVarMngmtNoVariants">
        {{ messages.noViewsAvailable }}
      </p>
      <div v-if="!effectiveProps.inErrorState && effectiveProps.showFooter && (canSaveCurrentVariant || canSaveVariantAs || canManageVariants)" class="sapMVarMngmtFooter sapMIBar sapMIBar-CTX sapMFooter-CTX sapContrast sapContrastPlus" role="toolbar" :aria-label="messages.footerActions">
        <Ui5Button v-if="canSaveCurrentVariant" class="sapMBarChild" :text="messages.save" type="Emphasized" @press="saveCurrent" />
        <Ui5Button v-if="canSaveVariantAs" class="sapMBarChild" :text="messages.saveAs" :type="canSaveCurrentVariant ? 'Default' : 'Emphasized'" @press="openSaveAsFromPopover" />
        <Ui5Button v-if="canManageVariants" class="sapMBarChild" :text="messages.manage" type="Transparent" @press="() => openManagementDialog()" />
      </div>
    </Ui5Popover>
    <Ui5Dialog :id="`${controlId}-save-as-dialog`" class="sapUiContentPadding sapMVarMngmtSaveDialog" :class="[saveAsDialogStyleClass, { sapMVarMngmtSaveDialogWithPublic: showSaveAsPublic }]" :open="saveAsOpen" :busy="saveAsDynamicBusy" :initial-focus="`${controlId}-save-as-name-inner`" :title="messages.saveView" @after-open="focusSaveAsName" @update:open="onSaveAsOpenChange">
      <Ui5Label :id="`${controlId}-save-as-label`" :text="messages.view" :label-for="`${controlId}-save-as-name-inner`" class="sapMVarMngmtSaveDialogLabel" />
      <Ui5Input :id="`${controlId}-save-as-name`" v-model="saveAsName" width="100%" :value-state="saveAsNameError ? 'Error' : 'None'" :value-state-text="saveAsNameError" @input="onSaveAsNameInput" @submit="confirmSaveAs" />
      <div class="sapUiRespGrid sapUiRespGridMedia-Std-Tablet sapUiRespGridHSpace1 sapUiRespGridVSpace1 sapMVarMngmtSaveAsGrid" :class="{ sapMVarMngmtSaveAsGridWithPublic: showSaveAsPublic }">
        <div v-if="effectiveProps.supportDefault" class="sapUiRespGridSpanXL12 sapUiRespGridSpanL12 sapUiRespGridSpanM12 sapUiRespGridSpanS12">
          <Ui5CheckBox :selected="saveAsDefault" :text="messages.setAsDefault" @update:selected="saveAsDefault = $event" />
          <p v-if="saveAsDefaultError" class="sapMVarMngmtRestrictedDefaultError" role="alert">
            {{ saveAsDefaultError }}
          </p>
        </div>
        <div v-if="showSaveAsPublic" class="sapUiRespGridSpanXL12 sapUiRespGridSpanL12 sapUiRespGridSpanM12 sapUiRespGridSpanS12">
          <Ui5CheckBox :selected="saveAsPublic" :text="messages.public" @update:selected="saveAsPublic = $event" />
        </div>
        <div v-if="effectiveProps.supportApplyAutomatically" class="sapUiRespGridSpanXL12 sapUiRespGridSpanL12 sapUiRespGridSpanM12 sapUiRespGridSpanS12">
          <Ui5CheckBox :selected="saveAsExecute" :text="messages.applyAutomatically" @update:selected="saveAsExecute = $event" />
        </div>
      </div>
      <div v-if="rolesAdapter" class="sapMVarMngmtRolesContent">
        <slot name="roles" :contexts="roleContexts" :update-contexts="updateRoleContexts" purpose="saveAs" />
      </div>
      <template #beginButton>
        <Ui5Button :text="messages.save" type="Emphasized" @press="confirmSaveAs" />
      </template>
      <template #endButton>
        <Ui5Button :text="messages.cancel" @press="cancelSaveAs" />
      </template>
    </Ui5Dialog>
    <Ui5Dialog :id="`${controlId}-manage-dialog`" :key="manageDialogRevision" ref="manageDialogRef" class="sapMVarMngmtManageDialog sapUiContentPadding" :class="manageDialogStyleClass" :open="manageOpen" :initial-focus="`${controlId}-manage-search-I`" :title="messages.manageViews" content-width="64%" :resizable="true" :draggable="true" @keydown.capture="onManageDialogKeydown" @update:open="onManageOpenChange">
      <template #subHeader>
        <Ui5Toolbar>
          <Ui5SearchField :id="`${controlId}-manage-search`" v-model="manageSearch" :placeholder="messages.search" :aria-label="messages.searchViews" />
        </Ui5Toolbar>
      </template>
      <div class="sapMList sapMTable sapMListBGSolid sapMListTblCnt sapMVarMngmtManageList" :class="{ sapUiLocalBusy: manageDynamicBusy, sapMVarMngmtManageListKeyUser: Boolean(manageDialogStyleClass && rolesAdapter) }" :aria-busy="manageDynamicBusy ? 'true' : undefined" :inert="manageDynamicBusy || undefined">
        <table class="sapMListTbl sapMListUl sapMListShowSeparatorsAll sapMListModeNone" role="grid" :aria-label="messages.manageViews">
          <colgroup>
            <col v-if="effectiveProps.supportFavorites" class="sapMVarMngmtManageFavoriteColumn">
            <col class="sapMVarMngmtManageNameColumn">
            <col v-if="effectiveProps.supportPublic" class="sapMVarMngmtManageSharingColumn">
            <col v-if="effectiveProps.supportDefault" class="sapMVarMngmtManageDefaultColumn">
            <col v-if="effectiveProps.supportApplyAutomatically" class="sapMVarMngmtManageExecuteColumn">
            <col v-if="effectiveProps.supportContexts" class="sapMVarMngmtManageContextsColumn">
            <col class="sapMVarMngmtManageAuthorColumn">
            <col v-if="manageDraft.some(item => item.remove)" class="sapMVarMngmtManageActionColumn">
          </colgroup>
          <thead>
            <tr class="sapMListTblRow sapMListTblHeader" role="row">
              <th v-if="effectiveProps.supportFavorites" class="sapMTableTH sapMListTblCell sapMListTblHeaderCell" role="columnheader">
                <div class="sapMColumnHeader">
                  <span class="sapMText sapUiInvisibleText">{{ messages.favorite }}</span>
                </div>
              </th>
              <th class="sapMTableTH sapMListTblCell sapMListTblHeaderCell sapMVarMngmtManageNameHeader" role="columnheader">
                <div class="sapMColumnHeader">
                  <Ui5Text :text="messages.view" class="sapMColumnHeaderContent" />
                </div>
              </th>
              <th v-if="effectiveProps.supportPublic" class="sapMTableTH sapMListTblCell sapMListTblHeaderCell sapMVarMngmtManageSharingHeader" role="columnheader">
                <div class="sapMColumnHeader">
                  <Ui5Text :text="messages.sharingHeader" class="sapMColumnHeaderContent" />
                </div>
              </th>
              <th v-if="effectiveProps.supportDefault" class="sapMTableTH sapMListTblCell sapMListTblHeaderCell sapMListTblCellNoData sapMVarMngmtManageDefaultHeader" role="columnheader">
                <div class="sapMColumnHeader">
                  <Ui5Text :text="messages.default" class="sapMColumnHeaderContent" />
                </div>
              </th>
              <th v-if="effectiveProps.supportApplyAutomatically" class="sapMTableTH sapMListTblCell sapMListTblHeaderCell sapMVarMngmtManageExecuteHeader" role="columnheader">
                <div class="sapMColumnHeader">
                  <Ui5Text :text="messages.applyAutomaticallyHeader" class="sapMColumnHeaderContent" />
                </div>
              </th>
              <th v-if="effectiveProps.supportContexts" class="sapMTableTH sapMListTblCell sapMListTblHeaderCell" role="columnheader">
                <div class="sapMColumnHeader">
                  <Ui5Text :text="messages.visibilityHeader" class="sapMColumnHeaderContent" />
                </div>
              </th>
              <th class="sapMTableTH sapMListTblCell sapMListTblHeaderCell sapMVarMngmtManageAuthorHeader" role="columnheader">
                <div class="sapMColumnHeader">
                  <Ui5Text :text="messages.createdByHeader" class="sapMColumnHeaderContent" />
                </div>
              </th>
              <th v-if="manageDraft.some(item => item.remove)" class="sapMTableTH sapMListTblCell sapMListTblHeaderCell" role="columnheader">
                <div class="sapMColumnHeader">
                  <span class="sapMText sapUiInvisibleText">{{ messages.action }}</span>
                </div>
              </th>
            </tr>
          </thead>
          <tbody class="sapMListItems sapMTableTBody">
            <tr v-for="(item, index) in filteredManageDraft" :key="item.key" class="sapMLIB sapMLIBShowSeparator sapMLIBTypeInactive sapMListTblRow sapMListTblRowMiddle" role="row" :aria-rowindex="index + 2">
              <td v-if="effectiveProps.supportFavorites" class="sapMListTblCell sapMVarMngmtManageFavoriteCell" role="gridcell">
                <span
                  class="sapUiIcon sapUiIconMirrorInRTL sapUiIconPointer" :class="item.key === standardKey ? 'sapMVarMngmtFavNonInteractiveColor' : 'sapMVarMngmtFavColor'"
                  :data-sap-ui-icon-content="sapIconRegistry[item.favorite !== false ? 'favorite' : 'unfavorite'].content"
                  :role="item.key === standardKey ? 'img' : 'button'"
                  :tabindex="item.key === standardKey ? undefined : 0"
                  :aria-label="item.favorite !== false ? messages.favoriteChecked : messages.favoriteNotChecked"
                  :title="item.favorite !== false ? messages.selectedAsFavorite : messages.unselectedAsFavorite"
                  @click="toggleFavorite(item)"
                  @keydown="onFavoriteKeydown($event, item)"
                />
              </td>
              <td class="sapMListTblCell sapMVarMngmtManageNameCell" role="gridcell">
                <Ui5Input v-model="item.title" width="100%" :enabled="item.rename !== false" :value-state="getManageNameError(item) ? 'Error' : 'None'" :value-state-text="getManageNameError(item)" :aria-label="messages.viewName" @input="(value: string) => item.title = value" />
              </td>
              <td v-if="effectiveProps.supportPublic" class="sapMListTblCell sapMVarMngmtManagePopinCell sapMVarMngmtManageSharingCell" :data-popin-label="messages.sharing" data-popin-mode="Inline" role="gridcell">
                <Ui5Text :text="item.sharing || messages.private" text-align="Center" />
              </td>
              <td v-if="effectiveProps.supportDefault" class="sapMListTblCell sapMVarMngmtManagePopinCell sapMVarMngmtManageDefaultCell" :data-popin-label="messages.default" data-popin-mode="Block" role="gridcell">
                <Ui5RadioButton :selected="manageDefaultKey === item.key" :enabled="item.key === standardKey || !hasRestrictedContexts(item)" :group-name="`${controlId}-default-view`" :aria-label="formatUi5Message(messages.setItemAsDefault, item.title)" @update:selected="setManageDefault(item.key, $event)" />
              </td>
              <td v-if="effectiveProps.supportApplyAutomatically" class="sapMListTblCell sapMVarMngmtManagePopinCell sapMVarMngmtManageExecuteCell" :data-popin-label="messages.applyAutomatically" data-popin-mode="Block" role="gridcell">
                <Ui5CheckBox :selected="item.executeOnSelect ?? false" :text="item.key === standardKey ? effectiveProps._displayTextForExecuteOnSelectionForStandardVariant : ''" :aria-label="messages.applyAutomaticallyLabel" @update:selected="item.executeOnSelect = $event" />
              </td>
              <td v-if="effectiveProps.supportContexts" class="sapMListTblCell sapMVarMngmtManagePopinCell" :data-popin-label="messages.visibility" data-popin-mode="Inline" role="gridcell">
                <div class="sapMFlexBox sapMHBox sapMVarMngmtRolesCell">
                  <Ui5Text :text="getContextVisibilityText(item)" text-align="Center" />
                  <span
                    v-if="rolesAdapter && manageDialogStyleClass && item.key !== standardKey"
                    class="sapUiIcon sapUiIconPointer sapMVarMngmtRolesEdit"
                    :data-sap-ui-icon-content="sapIconRegistry.edit.content"
                    role="button" tabindex="0" :title="messages.changeVisibilityHint"
                    :aria-label="formatUi5Message(messages.editVisibilityFor, item.title)"
                    @click="openRolesDialog(item)"
                    @keydown="(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openRolesDialog(item) } }"
                  />
                </div>
              </td>
              <td class="sapMListTblCell sapMVarMngmtManagePopinCell sapMVarMngmtManageAuthorCell" :data-popin-label="messages.createdBy" data-popin-mode="Block" role="gridcell">
                <Ui5Text :text="item.author || ''" wrapping-type="Hyphenated" />
              </td>
              <td v-if="manageDraft.some(entry => entry.remove)" class="sapMListTblCell sapMVarMngmtManageActionCell" role="gridcell">
                <Ui5Button v-if="item.remove" icon="sap-icon://decline" type="Transparent" :tooltip="messages.deleteView" :aria-label="formatUi5Message(messages.removeItem, item.title)" @press="deleteManagedVariant(item.key)" />
              </td>
            </tr>
            <tr v-if="!filteredManageDraft.length" class="sapMLIB sapMLIBShowSeparator sapMListTblRow" role="row">
              <td class="sapMListTblCell" :colspan="7" role="gridcell">
                {{ messages.noViewsFound }}
              </td>
            </tr>
          </tbody>
        </table>
        <Ui5LocalBusyIndicator v-if="manageDynamicBusy" :id="`${controlId}-manage-busy-indicator`" size="Medium" :label="messages.busy" :value-text="messages.pleaseWait" />
      </div>
      <template #beginButton>
        <Ui5Button :text="messages.save" type="Emphasized" @press="saveManage" />
      </template>
      <template #endButton>
        <Ui5Button :text="messages.cancel" @press="cancelManage" />
      </template>
    </Ui5Dialog>
    <Ui5Dialog :id="`${controlId}-roledialog`" :key="rolesDialogRevision" class="sapUiContentPadding sapMVarMngmtRolesDialog" :class="manageDialogStyleClass" :open="rolesDialogOpen" :title="messages.rolesDialogTitle" content-width="40%" :resizable="true" :draggable="true" @update:open="value => !value && cancelRolesDialog()">
      <div class="sapMVarMngmtRolesContent">
        <slot name="roles" :contexts="roleContexts" :update-contexts="updateRoleContexts" purpose="manage" :variant-key="roleTargetKey" />
      </div>
      <template #beginButton>
        <Ui5Button :text="messages.save" type="Emphasized" @press="saveRolesDialog" />
      </template>
      <template #endButton>
        <Ui5Button :text="messages.cancel" @press="cancelRolesDialog" />
      </template>
    </Ui5Dialog>
    <Ui5LocalBusyIndicator
      v-if="busyIndicatorVisible"
      :id="`${controlId}-busyIndicator`"
      class="sapUiBlockLayer"
      :size="effectiveProps.busyIndicatorSize"
      :label="messages.busy"
      :value-text="messages.pleaseWait"
    />
    <div v-else-if="effectiveProps.blocked" :id="`${controlId}-blockedLayer`" class="sapUiBlockLayer sapUiBlockLayerOnly" tabindex="0" />
  </div>
</template>

<style>
.sapMVarMngmt {
  display: inline-block;
  text-align: center;
}
.sapMVarMngmt .sapMVarMngmtLayout > .sapUiHLayoutChildWrapper:first-child,
.sapMVarMngmt .sapMVarMngmtLayout > .sapUiHLayoutChildWrapper:first-child > div {
  min-width: 0;
}
.sapMVarMngmt .sapMVarMngmtClickable:hover {
  color: var(--sapLink_Hover_Color);
  cursor: pointer;
}
.sapMVarMngmt .sapMVarMngmtClickable:active {
  color: var(--sapLink_Active_Color);
  cursor: pointer;
}
.sapMVarMngmt .sapMVarMngmtTitle.sapMTitle,
.sapMVarMngmt .sapMVarMngmtTitle.sapMText {
  color: var(--sapLinkColor);
  text-shadow: var(--sapContent_TextShadow);
}
.sapMVarMngmt .sapMVarMngmtModified {
  color: var(--sapLinkColor);
  font-weight: bold;
  padding: 0 0.125rem;
}

.sapMVarMngmtErrorPopover > div {
  display: block;
  padding-top: 1rem;
}
.sapMVarMngmtErrorPopover > div:first-child {
  width: 64px;
  height: 65px;
}
.sapMVarMngmtErrorPopover > div:last-child {
  width: 100%;
  box-sizing: border-box;
}
.sapMVarMngmtErrorPopover {
  display: flex;
  flex-direction: column;
  align-items: center;
  height: 100%;
}
.sapMVarMngmtErrorPopover > div:last-child {
  padding-inline: 4rem;
  padding-top: 1rem;
}
.sapMVarMngmtErrorPopover .sapMText {
  display: inline-block;
  width: 100%;
  text-align: center;
}
.sapMVarMngmtErrorPopover .sapMTitle {
  display: inline-block;
}
.sapMVarMngmtErrorContent .sapMPopoverCont {
  background: var(--sapBackgroundColor, #f5f6f7);
}
.sapMVarMngmtError {
  color: var(--sapNegativeTextColor);
}
.sapMVarMngmtPopoverHeader {
  height: 2.75rem;
  min-height: 2.75rem;
  box-sizing: border-box;
  padding: 0 1rem;
  border-bottom: 1px solid var(--sapGroup_ContentBorderColor);
}
.sapUiSizeCompact .sapMVarMngmtPopoverHeader {
  height: 2.5rem;
  min-height: 2.5rem;
}
.sapMVarMngmtItems {
  display: flex;
  min-height: 0;
  flex: 0 1 auto;
  flex-direction: column;
  overflow: auto;
}
.sapMVarMngmtPopover .sapMPopoverCont,
.sapMVarMngmtPopover .sapMPopoverScroll {
  display: flex;
  min-height: 0;
  flex-direction: column;
}
.sapMVarMngmtPopover .sapMPopoverCont {
  background: var(--sapBackgroundColor);
  flex: 1 1 auto;
}
.sapMVarMngmtPopover .sapMPopoverScroll {
  background: var(--sapBackgroundColor);
  display: flex !important;
  height: 100%;
  flex: 1 1 auto !important;
  width: 100%;
  padding: 0 !important;
}
.sapMVarMngmtDefault {
  color: var(--sapContent_LabelColor);
  font-size: 0.75rem;
}
.sapMVarMngmtFavorite {
  color: var(--sapWarningColor);
}
.sapMVarMngmtNoVariants {
  margin: 0;
  padding: 1rem;
  color: var(--sapContent_LabelColor);
}
.sapMVarMngmtPopover .sapMVarMngmtFooter {
  background: var(--sapPageFooter_Background);
  display: flex;
  height: 2.75rem;
  min-height: 2.75rem;
  box-sizing: border-box;
  flex: 0 0 auto;
  align-items: center;
  justify-content: flex-end;
  margin-top: auto !important;
  gap: 0;
  padding: 0 0.5rem;
  border-top: 1px solid var(--sapGroup_ContentBorderColor);
}
.sapMVarMngmtFooter > .sapMBarChild {
  margin-inline-start: 0.5rem;
}
.sapUiSizeCompact .sapMVarMngmtFooter {
  height: 2.5rem;
  min-height: 2.5rem;
}
.sapMDialog.sapMVarMngmtSaveDialog.sapUiContentPadding
  > .sapMDialogSection
  > .sapMDialogScroll
  > .sapMDialogScrollCont {
  padding: 1rem;
  box-sizing: border-box;
}
.sapMDialog.sapMVarMngmtSaveDialog > .sapMDialogSection {
  overflow: auto;
}
.sapMVarMngmtSaveDialogLabel {
  display: inline-block;
  box-sizing: border-box;
  vertical-align: middle;
  white-space: nowrap;
  overflow: hidden;
  text-align: left;
  height: 16px;
  margin: 0;
  color: var(--sapContent_LabelColor);
  font-size: 0.875rem;
}
.sapMDialog.sapMVarMngmtSaveDialog .sapMInput {
  display: inline-block;
  vertical-align: middle;
}
.sapMVarMngmtSaveAsGrid {
  display: block;
  padding: 0 0.5rem;
}
.sapMVarMngmtSaveAsGrid::after {
  clear: both;
  content: '';
  display: block;
  font-size: 0;
  height: 0;
  visibility: hidden;
}
.sapMVarMngmtSaveAsGrid > div {
  box-sizing: content-box;
  display: block;
  float: left;
  min-height: 1px;
  width: calc(100% - 1rem);
  margin: 0;
}
.sapUiRtl .sapMVarMngmtSaveAsGrid > div {
  float: right;
}
.sapMVarMngmtSaveAsGrid .sapMCb {
  display: inline-block;
  vertical-align: top;
}
.sapMVarMngmtSaveAsGrid .sapMCbLabel {
  max-width: none;
  text-overflow: clip;
}
.sapMVarMngmtSaveAsGrid > div + div > .sapMCb {
  margin-top: 1px;
}
.sapMVarMngmtSaveAsGridWithPublic {
  padding-bottom: 1px;
}
.sapMVarMngmtSaveAsGridWithPublic > div + div > .sapMCb {
  margin-top: 0;
}
.sapMVarMngmtSaveDialog .sapMInputBaseInner::selection {
  background: color-mix(in srgb, var(--sapSelectedColor) 99%, transparent);
  color: color-mix(in srgb, var(--sapContent_ContrastTextColor) 99%, transparent);
}
.sapMVarMngmtSaveDialog .sapMInputBaseInner::-moz-selection {
  background: color-mix(in srgb, var(--sapSelectedColor) 99%, transparent);
  color: color-mix(in srgb, var(--sapContent_ContrastTextColor) 99%, transparent);
}
.sapMDialog.sapMVarMngmtSaveDialog {
  box-sizing: content-box !important;
  width: calc(22.1875rem - 0.0625px) !important;
  min-height: 14.25rem;
}
.sapMDialog.sapMVarMngmtSaveDialogWithPublic {
  width: calc(27.625rem + 0.203125px) !important;
}
.sapUiSizeCompact .sapMDialog.sapMVarMngmtSaveDialog {
  width: calc(20.6875rem - 0.0625px) !important;
  min-height: 11.75rem;
}
.sapUiSizeCompact .sapMDialog.sapMVarMngmtSaveDialogWithPublic {
  width: calc(25.375rem + 0.203125px) !important;
}
.sapMVarMngmtManageList {
  position: relative;
  max-height: 26rem;
  overflow: auto;
}
.sapMVarMngmtManageList::after {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 1px;
  background: #a8b3bd;
  content: '';
  pointer-events: none;
}
.sapMVarMngmtManageList > table.sapMListTbl {
  width: 100%;
  table-layout: auto;
  border-collapse: separate;
  border-spacing: 0;
  border-bottom: 1px solid transparent !important;
  box-shadow: 0 1px 0 #d9d9d9;
}
.sapMVarMngmtManageFavoriteColumn {
  width: 3.5rem;
}
.sapMVarMngmtManageNameColumn {
  width: 16rem;
}
@media (max-width: 1100px) {
  .sapMVarMngmtManageSharingColumn {
    width: 55.59375px;
  }
  .sapMVarMngmtManageDefaultColumn {
    width: 60.53125px;
  }
  .sapMVarMngmtManageExecuteColumn {
    width: 96.9375px;
  }
  .sapMVarMngmtManageAuthorColumn {
    width: 62.90625px;
  }
  .sapMVarMngmtManageActionColumn {
    width: 52.03125px;
  }
  .sapUiSizeCompact .sapMVarMngmtManageSharingColumn {
    width: 56.421875px;
  }
  .sapUiSizeCompact .sapMVarMngmtManageDefaultColumn {
    width: 60.53125px;
  }
  .sapUiSizeCompact .sapMVarMngmtManageExecuteColumn {
    width: 97.609375px;
  }
  .sapUiSizeCompact .sapMVarMngmtManageAuthorColumn {
    width: 65.421875px;
  }
  .sapUiSizeCompact .sapMVarMngmtManageActionColumn {
    width: 48.015625px;
  }
}
.sapMVarMngmtManageContextsColumn {
  width: 8rem;
}
.sapMVarMngmtManageListKeyUser > .sapMListTbl {
  table-layout: fixed;
}
.sapMVarMngmtManageListKeyUser > .sapMListTbl > tbody > .sapMListTblRow:first-child > .sapMListTblCell {
  border-top-color: transparent;
}
.sapMVarMngmtManageListKeyUser > .sapMListTbl > thead th:nth-child(n + 2),
.sapMVarMngmtManageListKeyUser > .sapMListTbl > tbody td:nth-child(n + 2) {
  position: relative;
  left: 0.015625px;
}
.sapUiSizeCompact .sapMVarMngmtManageListKeyUser > .sapMListTbl > thead th:nth-child(n + 2),
.sapUiSizeCompact .sapMVarMngmtManageListKeyUser > .sapMListTbl > tbody td:nth-child(n + 2) {
  left: 0;
}
.sapMVarMngmtManageListKeyUser .sapMVarMngmtManageFavoriteColumn {
  width: 8.625%;
}
.sapMVarMngmtManageListKeyUser .sapMVarMngmtManageNameColumn {
  width: 37.966%;
}
.sapMVarMngmtManageListKeyUser .sapMVarMngmtManageDefaultColumn {
  width: 9.458%;
}
.sapMVarMngmtManageListKeyUser .sapMVarMngmtManageExecuteColumn {
  width: 9.375%;
}
.sapMVarMngmtManageListKeyUser .sapMVarMngmtManageContextsColumn {
  width: 19.6875%;
}
.sapMVarMngmtManageListKeyUser .sapMVarMngmtManageAuthorColumn {
  width: 6.76%;
}
.sapMVarMngmtManageListKeyUser .sapMVarMngmtManageActionColumn {
  width: 8.125%;
}
.sapUiSizeCompact .sapMVarMngmtManageListKeyUser .sapMVarMngmtManageFavoriteColumn {
  width: 8.7256%;
}
.sapUiSizeCompact .sapMVarMngmtManageListKeyUser .sapMVarMngmtManageNameColumn {
  width: 39.5898%;
}
.sapUiSizeCompact .sapMVarMngmtManageListKeyUser .sapMVarMngmtManageExecuteColumn {
  width: 8.0225%;
}
.sapUiSizeCompact .sapMVarMngmtManageListKeyUser .sapMVarMngmtManageContextsColumn {
  width: 19.939%;
}
.sapUiSizeCompact .sapMVarMngmtManageListKeyUser .sapMVarMngmtManageActionColumn {
  width: 7.5%;
}
.sapMVarMngmtManageList .sapMTableTH {
  text-align: start;
  height: 2.875rem;
  white-space: normal;
}
.sapUiSizeCompact .sapMVarMngmtManageList .sapMTableTH {
  height: 3rem;
}
.sapMVarMngmtManageNameHeader {
  padding-inline: 0.5rem;
}
.sapMVarMngmtManageAuthorHeader {
  padding-inline-start: 0.5rem;
}
.sapMVarMngmtManageList .sapMListTblCell {
  overflow: hidden;
}
.sapMVarMngmtManageList tbody .sapMListTblCell {
  padding-block: 0.125rem;
}
.sapMVarMngmtManageList tbody .sapMListTblRow {
  height: 3.3125rem;
}
.sapMVarMngmtManageList tbody .sapMListTblRow:last-child > .sapMListTblCell {
  border-bottom-color: transparent !important;
}
.sapUiSizeCompact .sapMVarMngmtManageList .sapMListTblHeader,
.sapUiSizeCompact .sapMVarMngmtManageList .sapMListTblHeaderCell,
.sapUiSizeCompact .sapMVarMngmtManageList .sapMColumnHeader {
  box-sizing: border-box;
  height: 2rem;
  min-height: 2rem;
}
.sapUiSizeCompact .sapMVarMngmtManageList tbody .sapMListTblCell {
  padding-block: 0.21875rem;
}
.sapUiSizeCompact .sapMVarMngmtManageList tbody .sapMListTblRow {
  height: 2.5625rem;
}
.sapMVarMngmtManageList .sapUiIcon {
  margin-inline-start: 0.5rem;
  width: 1rem;
  font-family: SAP-icons;
  font-size: 1rem;
}
.sapMVarMngmtManageList .sapMVarMngmtRolesEdit {
  margin-inline-start: 0;
}
.sapMVarMngmtManageList .sapUiIcon::before {
  content: attr(data-sap-ui-icon-content);
  font-family: var(--sapContent_IconFontFamily, 'SAP-icons');
}
.sapMVarMngmtManageList .sapMListTblCell:nth-child(3) {
  overflow-wrap: anywhere;
}
.sapMVarMngmtManageNameCell {
  padding-inline: 0.5rem;
}
.sapMVarMngmtManageDefaultHeader,
.sapMVarMngmtManageExecuteHeader {
  text-align: center !important;
}
.sapMVarMngmtManageDefaultHeader .sapMColumnHeader,
.sapMVarMngmtManageExecuteHeader .sapMColumnHeader {
  justify-content: center;
}
.sapMVarMngmtManageDefaultHeader .sapMColumnHeaderContent {
  white-space: nowrap;
}
.sapMVarMngmtManageDefaultCell > .sapMRb {
  margin-inline: auto;
}
.sapMVarMngmtManageDefaultCell {
  text-align: center;
}
.sapMVarMngmtManageDefaultHeader {
  text-align: center;
}
.sapMVarMngmtManageExecuteCell > .sapMCb {
  margin-inline-start: calc(50% - 22px);
}
.sapUiSizeCompact .sapMVarMngmtManageExecuteCell > .sapMCb {
  margin-inline-start: calc(50% - 16px);
}
.sapMVarMngmtManageSharingHeader {
  overflow-wrap: anywhere;
  hyphens: manual;
}
.sapUiRtl
  .sapMVarMngmtManageList
  .sapMListTblHeaderCell:not(.sapMVarMngmtManageDefaultHeader):not(.sapMVarMngmtManageExecuteHeader)
  .sapMColumnHeaderContent,
.sapUiRtl .sapMVarMngmtManageList tbody .sapMText {
  text-align: right !important;
}
.sapMVarMngmtManageList .sapMListTblCellNoData {
  text-align: center;
}
.sapMVarMngmtManageList .sapMListTblCellNoData > .sapMRb {
  margin-inline: auto;
}
.sapMDialog.sapMVarMngmtManageDialog .sapMDialogSubHeader > .sapMIBar {
  align-items: flex-start;
  box-shadow: none;
}
.sapMDialog.sapMVarMngmtManageDialog.sapUiContentPadding
  > .sapMDialogSection
  > .sapMDialogScroll
  > .sapMDialogScrollCont {
  padding: 0;
}
.sapUiSizeCompact .sapMDialog.sapMVarMngmtSaveDialog .sapMDialogTitleGroup .sapMDialogTitle {
  transform: translateY(4px);
}
.sapMVarMngmtFavColor {
  color: var(--sapContent_MarkerIconColor);
}
.sapMVarMngmtFavNonInteractiveColor {
  color: var(--sapContent_NonInteractiveIconColor);
}
@media (max-width: 600px) {
  .sapMDialog.sapMVarMngmtManageDialog .sapMVarMngmtManageList {
    max-height: none;
  }
  .sapMVarMngmtManageList > table.sapMListTbl,
  .sapMVarMngmtManageList > table.sapMListTbl > thead,
  .sapMVarMngmtManageList > table.sapMListTbl > tbody {
    display: block;
  }
  .sapMVarMngmtManageList > table.sapMListTbl > colgroup {
    display: none;
  }
  .sapMVarMngmtManageList > table.sapMListTbl > thead > tr,
  .sapMVarMngmtManageList > table.sapMListTbl > tbody > .sapMListTblRow {
    display: grid;
    grid-template-columns: calc(3.25rem + 0.59375px) minmax(0, 1fr) calc(3.25rem + 0.015625px);
    width: 100%;
    box-sizing: border-box;
  }
  .sapMVarMngmtManageList > table.sapMListTbl > thead > tr {
    min-height: 2.875rem;
  }
  .sapMVarMngmtManageList > table.sapMListTbl > thead .sapMTableTH:not(.sapMVarMngmtManageNameHeader) {
    display: none;
  }
  .sapMVarMngmtManageList > table.sapMListTbl > thead .sapMVarMngmtManageNameHeader {
    display: flex;
    grid-column: 2 / 4;
    align-items: stretch;
  }
  .sapMVarMngmtManageList > table.sapMListTbl > tbody > .sapMListTblRow {
    height: auto;
    min-height: 3.3125rem;
    margin: 0;
    padding: 0;
    padding-bottom: 0.5625rem;
    border-top: 1px solid var(--sapList_BorderColor);
  }
  .sapMVarMngmtManageList > table.sapMListTbl > tbody > .sapMListTblRow > .sapMVarMngmtManageFavoriteCell {
    grid-column: 1;
    grid-row: 1;
    display: flex;
    align-items: center;
    padding: 0.25rem 0.5rem;
  }
  .sapMVarMngmtManageList > table.sapMListTbl > tbody > .sapMListTblRow > .sapMVarMngmtManageNameCell {
    grid-column: 2;
    grid-row: 1;
    display: block;
    padding: 0.25rem 0.5rem;
  }
  .sapMVarMngmtManageList > table.sapMListTbl > tbody > .sapMListTblRow > .sapMVarMngmtManageActionCell {
    grid-column: 3;
    grid-row: 1;
    display: flex;
    align-items: center;
    padding: 0.25rem;
  }
  html:not(.sapUiSizeCompact)
    .sapMVarMngmtManageList
    > table.sapMListTbl
    > tbody
    > .sapMListTblRow:nth-child(1)
    > .sapMVarMngmtManageFavoriteCell
    .sapUiIcon {
    transform: translateY(0.65625px);
  }
  html:not(.sapUiSizeCompact)
    .sapMVarMngmtManageList
    > table.sapMListTbl
    > tbody
    > .sapMListTblRow:nth-child(2)
    > .sapMVarMngmtManageFavoriteCell
    .sapUiIcon {
    transform: translateY(-1px);
  }
  html:not(.sapUiSizeCompact)
    .sapMVarMngmtManageList
    > table.sapMListTbl
    > tbody
    > .sapMListTblRow:nth-child(3)
    > .sapMVarMngmtManageFavoriteCell
    .sapUiIcon {
    transform: translateY(-2px);
  }
  html:not(.sapUiSizeCompact)
    .sapMVarMngmtManageList
    > table.sapMListTbl
    > tbody
    > .sapMListTblRow:nth-child(2)
    > .sapMVarMngmtManageActionCell
    .sapUiIcon {
    transform: translate(4px, -1px);
  }
  .sapMVarMngmtManageList > table.sapMListTbl > tbody > .sapMListTblRow > .sapMVarMngmtManagePopinCell {
    display: flex;
    grid-column: 1 / 4;
    align-items: center;
    overflow: visible;
    padding: 0 17px;
    line-height: normal;
    border: 0;
    color: var(--sapList_TextColor);
  }
  .sapMVarMngmtManageList > table.sapMListTbl > tbody > .sapMListTblRow > .sapMVarMngmtManagePopinCell::before {
    flex: 0 0 auto;
    margin-inline-end: 0.5rem;
    color: var(--sapContent_LabelColor);
    content: attr(data-popin-label) ':';
    line-height: normal;
  }
  html:not(.sapUiSizeCompact)
    .sapMVarMngmtManageList
    > table.sapMListTbl
    > tbody
    > .sapMListTblRow:nth-child(2)
    > .sapMVarMngmtManageSharingCell
    .sapMText {
    transform: translateY(-1px);
  }
  html:not(.sapUiSizeCompact)
    .sapMVarMngmtManageList
    > table.sapMListTbl
    > tbody
    > .sapMListTblRow:nth-child(2)
    > .sapMVarMngmtManageSharingCell::before {
    transform: translateY(-1px);
  }
  html:not(.sapUiSizeCompact)
    .sapMVarMngmtManageList
    > table.sapMListTbl
    > tbody
    > .sapMListTblRow:nth-child(2)
    > .sapMVarMngmtManageNameCell
    .sapMInputBase {
    transform: translateY(-1px);
  }
  html:not(.sapUiSizeCompact)
    .sapMVarMngmtManageList
    > table.sapMListTbl
    > tbody
    > .sapMListTblRow:nth-child(3)
    > .sapMVarMngmtManageNameCell
    .sapMInputBase {
    transform: translateY(-2px);
  }
  .sapMVarMngmtManageList
    > table.sapMListTbl
    > tbody
    > .sapMListTblRow:nth-child(2)
    > .sapMVarMngmtManagePopinCell[data-popin-mode='Block']::before {
    transform: translateY(-0.5px);
  }
  .sapMVarMngmtManageList
    > table.sapMListTbl
    > tbody
    > .sapMListTblRow:nth-child(3)
    > .sapMVarMngmtManagePopinCell[data-popin-mode='Block']::before {
    transform: translateY(-2.5px);
  }
  .sapMVarMngmtManageList
    > table.sapMListTbl
    > tbody
    > .sapMListTblRow:nth-child(2)
    > .sapMVarMngmtManageDefaultCell
    > .sapMRb,
  .sapMVarMngmtManageList
    > table.sapMListTbl
    > tbody
    > .sapMListTblRow:nth-child(2)
    > .sapMVarMngmtManageExecuteCell
    > .sapMCb {
    transform: translateY(-1px);
  }
  .sapMVarMngmtManageList
    > table.sapMListTbl
    > tbody
    > .sapMListTblRow:nth-child(3)
    > .sapMVarMngmtManageDefaultCell
    > .sapMRb,
  .sapMVarMngmtManageList
    > table.sapMListTbl
    > tbody
    > .sapMListTblRow:nth-child(3)
    > .sapMVarMngmtManageExecuteCell
    > .sapMCb {
    transform: translateY(-3px);
  }
  .sapMVarMngmtManageList
    > table.sapMListTbl
    > tbody
    > .sapMListTblRow
    > .sapMVarMngmtManagePopinCell[data-popin-mode='Block'] {
    flex-direction: column;
    align-items: flex-start;
    margin-top: 0.5rem;
    row-gap: 0.3125rem;
  }
  .sapMVarMngmtManageList
    > table.sapMListTbl
    > tbody
    > .sapMListTblRow
    > .sapMVarMngmtManagePopinCell[data-popin-mode='Block']::before {
    align-self: flex-start;
    margin: 0;
    transform: translateY(0.5px);
  }
  .sapMVarMngmtManageList > table.sapMListTbl > tbody > .sapMListTblRow > .sapMVarMngmtManageDefaultCell > .sapMRb,
  .sapMVarMngmtManageList > table.sapMListTbl > tbody > .sapMListTblRow > .sapMVarMngmtManageExecuteCell > .sapMCb {
    margin-inline-start: 0;
  }
  .sapMVarMngmtManageList > table.sapMListTbl > tbody > .sapMListTblRow > .sapMVarMngmtManageSharingCell {
    height: 1.0625rem;
    margin-top: 0.5625rem;
    padding-bottom: 0;
  }
  .sapMVarMngmtManageList > table.sapMListTbl > tbody > .sapMListTblRow > .sapMVarMngmtManageSharingCell .sapMText {
    line-height: normal;
    text-align: center !important;
  }
  .sapMVarMngmtManageList > table.sapMListTbl > tbody > .sapMListTblRow > .sapMVarMngmtManageAuthorCell {
    min-height: 2.3125rem;
  }
  .sapMVarMngmtManageList > table.sapMListTbl > tbody > .sapMListTblRow:last-child {
    padding-bottom: calc(0.5625rem - 3px);
  }
  .sapUiSizeCompact .sapMVarMngmtManageList > table.sapMListTbl > thead > tr {
    min-height: 2.0625rem;
  }
  .sapUiSizeCompact .sapMVarMngmtManageList > table.sapMListTbl > thead .sapMVarMngmtManageNameHeader {
    height: 2.0625rem;
    min-height: 2.0625rem;
  }
  .sapUiSizeCompact .sapMVarMngmtManageNameHeader .sapMColumnHeaderContent {
    transform: translateY(-0.5px);
  }
  .sapUiSizeCompact .sapMVarMngmtManageList > table.sapMListTbl > tbody > .sapMListTblRow {
    grid-template-columns: 3.3125rem minmax(0, 1fr) 3rem;
    padding-bottom: 0.3125rem;
  }
  .sapUiSizeCompact .sapMVarMngmtManageNameCell .sapMInputBase {
    transform: translateY(-1px);
  }
  .sapUiSizeCompact .sapMVarMngmtManageNameHeader .sapMColumnHeaderContent {
    position: relative;
    left: 0.40625px;
    top: -0.5px;
    transform: none;
  }
  .sapUiSizeCompact
    .sapMVarMngmtManageList
    > table.sapMListTbl
    > tbody
    > .sapMListTblRow:nth-child(1)
    > .sapMVarMngmtManageFavoriteCell
    .sapUiIcon {
    transform: translateY(-0.34375px);
  }
  .sapUiSizeCompact
    .sapMVarMngmtManageList
    > table.sapMListTbl
    > tbody
    > .sapMListTblRow:nth-child(2)
    > .sapMVarMngmtManageFavoriteCell
    .sapUiIcon,
  .sapUiSizeCompact
    .sapMVarMngmtManageList
    > table.sapMListTbl
    > tbody
    > .sapMListTblRow:nth-child(3)
    > .sapMVarMngmtManageFavoriteCell
    .sapUiIcon {
    transform: translateY(-1px);
  }
  .sapUiSizeCompact
    .sapMVarMngmtManageList
    > table.sapMListTbl
    > tbody
    > .sapMListTblRow:nth-child(2)
    > .sapMVarMngmtManageActionCell
    .sapUiIcon {
    transform: translate(4px, -1px);
  }
  .sapUiSizeCompact
    .sapMVarMngmtManageList
    > table.sapMListTbl
    > tbody
    > .sapMListTblRow:nth-child(2)
    > .sapMVarMngmtManageDefaultCell
    > .sapMRb {
    transform: translateY(0);
  }
  .sapUiSizeCompact
    .sapMVarMngmtManageList
    > table.sapMListTbl
    > tbody
    > .sapMListTblRow:nth-child(3)
    > .sapMVarMngmtManageDefaultCell
    > .sapMRb {
    transform: translateY(-1px);
  }
  .sapUiSizeCompact
    .sapMVarMngmtManageList
    > table.sapMListTbl
    > tbody
    > .sapMListTblRow
    > .sapMVarMngmtManageSharingCell {
    margin-top: 0.25rem;
  }
  .sapUiSizeCompact
    .sapMVarMngmtManageList
    > table.sapMListTbl
    > tbody
    > .sapMListTblRow:nth-child(2)
    > .sapMVarMngmtManagePopinCell[data-popin-mode='Block']::before,
  .sapUiSizeCompact
    .sapMVarMngmtManageList
    > table.sapMListTbl
    > tbody
    > .sapMListTblRow:nth-child(3)
    > .sapMVarMngmtManagePopinCell[data-popin-mode='Block']::before {
    transform: translateY(0.5px);
  }
  .sapUiSizeCompact
    .sapMVarMngmtManageList
    > table.sapMListTbl
    > tbody
    > .sapMListTblRow:nth-child(2)
    > .sapMVarMngmtManageExecuteCell
    > .sapMCb {
    transform: translateY(0);
  }
  .sapUiSizeCompact
    .sapMVarMngmtManageList
    > table.sapMListTbl
    > tbody
    > .sapMListTblRow:nth-child(3)
    > .sapMVarMngmtManageExecuteCell
    > .sapMCb {
    transform: translateY(-1px);
  }
  .sapUiSizeCompact
    .sapMVarMngmtManageList
    > table.sapMListTbl
    > tbody
    > .sapMListTblRow:nth-child(3)
    > .sapMVarMngmtManageSharingCell {
    align-items: flex-start;
  }
  .sapUiSizeCompact
    .sapMVarMngmtManageList
    > table.sapMListTbl
    > tbody
    > .sapMListTblRow:nth-child(3)
    > .sapMVarMngmtManageDefaultCell[data-popin-mode='Block']::before {
    transform: none;
  }
  html.sapUiRtl
    .sapMVarMngmtManageList
    > table.sapMListTbl
    > tbody
    > .sapMListTblRow:nth-child(2)
    > .sapMVarMngmtManageActionCell
    .sapUiIcon {
    transform: translate(-4px, -1px);
  }
  .sapUiRtl.sapUiSizeCompact .sapMVarMngmtManageNameHeader .sapMColumnHeaderContent {
    left: auto;
    right: 0.40625px;
  }
}
</style>
