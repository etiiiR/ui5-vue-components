<script setup lang="ts">
import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { Ui5ComboBoxChangeEventHandler, Ui5ComboBoxChangeManagedEvent, Ui5ComboBoxEventListeners, Ui5ComboBoxProperties, Ui5ComboBoxPublicApi, Ui5ComboBoxSelectionChangeEvent, Ui5ComboBoxSelectionChangeEventHandler, Ui5ComboBoxSelectionChangeEventParameters } from './ui5ComboBox'
import type { Ui5ComboBoxBindingInfo, Ui5ComboBoxBindingInput, Ui5ComboBoxFilterFunction, Ui5ComboBoxItem, Ui5ComboBoxItemTemplate } from './ui5ComboBoxBase'
import type { Ui5ComboBoxTextFieldPublicApi } from './ui5ComboBoxTextField'

import type { Ui5BindingHandle, Ui5BusyIndicatorSize, Ui5InputBaseIconHandle, Ui5ManagedObjectEvent, Ui5ManagedObjectEventHandler, Ui5ValueState } from './ui5InputBase'
import { JsonModel } from '@ui5-vue/core/models/jsonModel'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { useUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, toRaw, useAttrs, watch } from 'vue'
import { hasLocalUi5CompactDensity } from './internal/ui5OverlayDensity'
import Ui5OverlayTeleport from './internal/Ui5OverlayTeleport.vue'
import Ui5Button from './Ui5Button.vue'
import { ui5ComboBoxMetadata } from './ui5ComboBox'
import { createUi5ComboBoxBaseController } from './ui5ComboBoxBase'
import { ui5ComboBoxLabelsMessages } from './ui5ComboBoxLabelsMessages'
import { getUi5ComboBoxCloseButtonText } from './ui5ComboBoxMessages'
import Ui5ComboBoxTextField from './Ui5ComboBoxTextField.vue'
import Ui5Dialog from './Ui5Dialog.vue'
import { getUi5InputBaseMessage } from './ui5InputBaseMessages'

interface Ui5ComboBoxComponentProps extends Ui5ComboBoxProperties {
  id?: string
  items?: Ui5ComboBoxItem[]
  showSecondaryValues?: boolean
  showClearIcon?: boolean
  maxPickerHeight?: string | null
  enabled?: boolean
  editable?: boolean
  valueState?: Ui5ValueState
  placeholder?: string | null
  required?: boolean
  visible?: boolean
  showValueStateMessage?: boolean
  busy?: boolean
  busyIndicatorDelay?: number
  busyIndicatorSize?: Ui5BusyIndicatorSize
  fieldGroupIds?: string[]
  maxWidth?: string
  showButton?: boolean
  modelValue?: string
  value?: string
  ariaLabel?: string
  ariaLabelledBy?: string | string[]
  ariaDescribedBy?: string | string[]
  valueStateText?: string | null
}

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5ComboBoxComponentProps>(), {
  modelValue: undefined,
  value: undefined,
  selectedKey: '',
  selectedItemId: '',
  filterSecondaryValues: false,
  items: () => [],
  showSecondaryValues: false,
  showClearIcon: false,
  maxPickerHeight: null,
  enabled: true,
  editable: true,
  valueState: 'None',
  valueStateText: null,
  placeholder: null,
  required: false,
  visible: true,
  showValueStateMessage: true,
  busy: false,
  busyIndicatorDelay: 1000,
  busyIndicatorSize: 'Medium',
  fieldGroupIds: () => [],
  maxWidth: '100%',
  showButton: true,
})

const emit = defineEmits<Ui5ComboBoxEventListeners>()
let api: Ui5ComboBoxPublicApi
let exposedApi: Ui5ComboBoxPublicApi | undefined
const attrs = useAttrs()
const instance = getCurrentInstance()
const fieldRef = ref<Ui5ComboBoxTextFieldPublicApi>()
const arrowIcon = ref<Ui5InputBaseIconHandle>()
const clearIcon = ref<Ui5InputBaseIconHandle>()
const open = ref(false)
const viewportWidth = ref(typeof window === 'undefined' ? 1024 : window.innerWidth)
const phonePicker = ref(isPhoneDevice())
const dialogInput = ref<HTMLInputElement>()
const dialogValue = ref('')
const currentValue = ref(String(props.modelValue ?? props.value ?? ''))
const committedValue = ref(currentValue.value)
const itemCollection = shallowRef<Ui5ComboBoxItem[]>([...props.items])
const modelContext = useUi5ModelContext()
const initialSelectedItem = itemCollection.value.find(item => readItem(item, 'key') === props.selectedKey)
  ?? itemCollection.value.find(item => readItem(item, 'id') === props.selectedItemId)
  ?? itemCollection.value.find(item => getItemText(item) === currentValue.value)
if (props.modelValue == null && props.value == null && initialSelectedItem) {
  currentValue.value = getItemText(initialSelectedItem)
  committedValue.value = currentValue.value
}
const currentSelectedKey = ref(String(props.selectedKey || (initialSelectedItem ? readItem(initialSelectedItem, 'key') : '') || ''))
const currentSelectedItemId = ref(String(initialSelectedItem ? readItem(initialSelectedItem, 'id') ?? '' : props.selectedItemId || ''))
function normalizeFilterSecondaryValues(value: unknown, controlId = props.id ?? '') {
  const nextValue = value ?? false
  if (typeof nextValue !== 'boolean') {
    throw new Error(`"${String(nextValue)}" is of type ${typeof nextValue}, expected boolean for property "filterSecondaryValues" of Element sap.m.ComboBox#${controlId}`)
  }
  return nextValue
}
const filterSecondaryValuesState = ref(normalizeFilterSecondaryValues(props.filterSecondaryValues))
const showSecondaryValuesState = ref(props.showSecondaryValues)
const showClearIconState = ref(props.showClearIcon)
const effectiveShowClearIconState = ref(Boolean(currentValue.value))
const maxPickerHeightState = ref(props.maxPickerHeight)
const activeIndex = ref(-1)
const showAllItems = ref(false)
const showItemsFilter = ref<Ui5ComboBoxFilterFunction | null>(null)
const inputFilterQuery = ref<string | null>(null)
const typeAheadOnInput = ref(false)
const filterFunction = ref<Ui5ComboBoxFilterFunction | null>(null)
const popup = ref<HTMLElement>()
const popupStyle = ref<Record<string, string>>({ visibility: 'hidden' })
const valueAtFocus = ref(currentValue.value)
const popupId = computed(() => `${props.id || 'ui5-combobox'}-popup`)
const shouldShowClearIcon = computed(() => showClearIconState.value
  && effectiveShowClearIconState.value
  && Boolean(currentValue.value)
  && props.editable
  && props.enabled)
const selectedItem = computed(() => currentSelectedItemId.value
  ? itemCollection.value.find(item => readItem(item, 'id') === currentSelectedItemId.value) ?? null
  : itemCollection.value.find(item => readItem(item, 'key') === currentSelectedKey.value) ?? null)
const labels = useUi5Messages(ui5ComboBoxLabelsMessages)
const phoneDialogTitle = computed(() => {
  if (typeof document !== 'undefined') {
    const ids = Array.isArray(props.ariaLabelledBy) ? props.ariaLabelledBy : props.ariaLabelledBy ? [props.ariaLabelledBy] : []
    const labelText = ids.map(id => document.getElementById(id)?.textContent?.trim()).find(Boolean)
    if (labelText)
      return labelText
  }
  return labels.value.select
})
const phoneDialogConfirmText = computed(() => getUi5ComboBoxCloseButtonText())

interface ComboBoxListBinding {
  attachChange?: (handler: () => void) => unknown
  detachChange?: (handler: () => void) => unknown
  setContext?: (context?: unknown) => unknown
  getContexts?: (start?: number, length?: number) => Array<{ getObject?: () => unknown } | undefined>
  getLength?: () => number
  requestContexts?: (start?: number, length?: number) => Promise<Array<{ getObject?: () => unknown }>>
  contexts?: { value?: Array<{ getObject?: () => unknown } | undefined> }
  applyQuery?: (sorters: unknown[], filters?: unknown) => Promise<Array<{ getObject?: () => unknown }>>
  destroy?: () => unknown
}
interface ComboBoxBindingState {
  info: Ui5ComboBoxBindingInfo
  binding?: ComboBoxListBinding
  changeHandler?: () => void
  stopWatch?: () => void
  stopContextWatch?: () => void
  stopModelWatch?: () => void
}
let itemsBinding: ComboBoxBindingState | undefined
let pendingItemsBinding: { info: Ui5ComboBoxBindingInfo, template?: Ui5ComboBoxItemTemplate } | undefined
const selectionChangeHandlers: Array<{ handler: Ui5ComboBoxSelectionChangeEventHandler, data?: unknown, listener: unknown }> = []
const changeHandlers: Array<{ handler: Ui5ComboBoxChangeEventHandler, data?: unknown, listener: unknown }> = []
const loadItemsHandlers: Array<{ handler: Ui5ManagedObjectEventHandler, data?: unknown, listener: unknown }> = []

function readItem(item: Ui5ComboBoxItem, property: 'id' | 'key' | 'text' | 'additionalText' | 'enabled' | 'visible') {
  const getter = item[`get${property[0]!.toUpperCase()}${property.slice(1)}` as keyof Ui5ComboBoxItem]
  if (typeof getter === 'function')
    return (getter as () => unknown).call(item)
  return item[property]
}

function getItemText(item: Ui5ComboBoxItem) {
  return String(readItem(item, 'text') ?? '')
}

function wordStartsWith(value: string, query: string) {
  const normalizedQuery = query.toLocaleLowerCase()
  return !normalizedQuery || value.split(/\s+/u).some(word => word.toLocaleLowerCase().startsWith(normalizedQuery))
}

function isSeparatorItem(item: Ui5ComboBoxItem) {
  return item.separator === true
}
function isSelectableItem(item: Ui5ComboBoxItem) {
  return !isSeparatorItem(item) && readItem(item, 'enabled') !== false
}
// The shown items keep their SeparatorItems (group headers) only when at least one item of the group is shown.
const visibleItems = computed(() => {
  const shown = new Set(matchingItems.value)
  const result: Ui5ComboBoxItem[] = []
  let pendingSeparator: Ui5ComboBoxItem | null = null
  for (const item of itemCollection.value) {
    if (isSeparatorItem(item)) {
      pendingSeparator = readItem(item, 'visible') !== false ? item : null
    }
    else if (shown.has(item)) {
      if (pendingSeparator)
        result.push(pendingSeparator)
      pendingSeparator = null
      result.push(item)
    }
  }
  return result
})
const matchingItems = computed(() => {
  const all = itemCollection.value.filter(item => !isSeparatorItem(item) && readItem(item, 'visible') !== false && readItem(item, 'enabled') !== false)
  const query = phonePicker.value && open.value ? dialogValue.value : inputFilterQuery.value ?? currentValue.value
  const forcedFilter = phonePicker.value && open.value ? null : showItemsFilter.value
  const customFilter = filterFunction.value
  if (forcedFilter)
    return all.filter(item => forcedFilter(query, item))
  if (showAllItems.value)
    return all
  return all.filter((item) => {
    if (!query)
      return true
    if (customFilter)
      return customFilter(query, item)
    if (wordStartsWith(getItemText(item), query))
      return true
    return filterSecondaryValuesState.value && wordStartsWith(String(readItem(item, 'additionalText') ?? ''), query)
  })
})

const comboBase = createUi5ComboBoxBaseController({
  getItems: () => itemCollection.value,
  hasLoadItemsListeners: () => typeof instance?.vnode.props?.onLoadItems === 'function' || loadItemsHandlers.length > 0,
  fireLoadItems,
  getControl: () => api,
  getBusy: () => Boolean(fieldRef.value?.getProperty('busy') ?? props.busy),
  setBusy: (busy) => { fieldRef.value?.setProperty('busy', busy) },
  getBusyIndicatorDelay: () => Number(fieldRef.value?.getProperty('busyIndicatorDelay') ?? props.busyIndicatorDelay),
  setBusyIndicatorDelay: (delay) => { fieldRef.value?.setProperty('busyIndicatorDelay', delay) },
  isEnabled: () => props.enabled,
  isEditable: () => props.editable,
  openPicker: (filter) => {
    dialogValue.value = currentValue.value
    showItemsFilter.value = phonePicker.value ? null : filter
    showAllItems.value = true
    const items = visibleItems.value
    activeIndex.value = items.findIndex(item => item === selectedItem.value)
    if (activeIndex.value < 0)
      activeIndex.value = items.findIndex(item => isSelectableItem(item))
    open.value = visibleItems.value.length > 0
    fieldRef.value?.toggleIconPressedStyle(open.value)
    if (phonePicker.value) {
      void nextTick(() => dialogInput.value?.focus())
    }
    else {
      void positionPopup()
    }
  },
})

function setValue(value: string, notify = true, fireNativeSelectionChange = false, preserveInputFilter = false, preserveSelection = false) {
  if (!preserveInputFilter)
    inputFilterQuery.value = null
  currentValue.value = value
  effectiveShowClearIconState.value = Boolean(value)
  if (!preserveSelection && value !== getItemText(selectedItem.value ?? { text: '' }))
    setSelectedKey('', notify, undefined, fireNativeSelectionChange)
  if (notify) {
    emit('update:modelValue', value)
    emit('update:value', value)
  }
}

function attachSelectionChange(...args: unknown[]) {
  const [dataOrHandler, handlerOrListener, listener] = args
  const hasData = typeof dataOrHandler !== 'function'
  const handler = (hasData ? handlerOrListener : dataOrHandler) as Ui5ComboBoxSelectionChangeEventHandler
  const data = hasData ? dataOrHandler : undefined
  const eventListener = (hasData ? listener : handlerOrListener) ?? exposedApi ?? api
  if (typeof handler !== 'function')
    return exposedApi ?? api
  selectionChangeHandlers.push({ handler, data, listener: eventListener })
  return exposedApi ?? api
}

function detachSelectionChange(handler: Ui5ComboBoxSelectionChangeEventHandler, listener?: unknown) {
  const index = selectionChangeHandlers.findIndex(registration => registration.handler === handler && registration.listener === (listener ?? exposedApi ?? api))
  if (index >= 0)
    selectionChangeHandlers.splice(index, 1)
  return exposedApi ?? api
}

function attachChange(...args: unknown[]) {
  const [dataOrHandler, handlerOrListener, listener] = args
  const hasData = typeof dataOrHandler !== 'function'
  const handler = (hasData ? handlerOrListener : dataOrHandler) as Ui5ComboBoxChangeEventHandler
  const data = hasData ? dataOrHandler : undefined
  const eventListener = (hasData ? listener : handlerOrListener) ?? exposedApi ?? api
  if (typeof handler !== 'function')
    return exposedApi ?? api
  changeHandlers.push({ handler, data, listener: eventListener })
  return exposedApi ?? api
}

function detachChange(handler: Ui5ComboBoxChangeEventHandler, listener?: unknown) {
  const index = changeHandlers.findIndex(registration => registration.handler === handler && registration.listener === (listener ?? exposedApi ?? api))
  if (index >= 0)
    changeHandlers.splice(index, 1)
  return exposedApi ?? api
}

function fireChange(parameters: Partial<{ value: string, itemPressed: boolean }> = {}) {
  const eventParameters = Object.freeze({
    ...(Object.hasOwn(parameters, 'value') ? { value: parameters.value } : {}),
    ...(Object.hasOwn(parameters, 'itemPressed') ? { itemPressed: parameters.itemPressed } : {}),
  }) as Readonly<Record<string, unknown>>
  const source = exposedApi ?? api
  const event: Ui5ComboBoxChangeManagedEvent = {
    type: 'change',
    target: source,
    parameters: eventParameters,
    getId: () => 'change',
    getSource: () => source,
    getParameter: name => eventParameters[name],
    getParameters: () => eventParameters,
    cancelBubble: () => {},
    preventDefault: () => {},
    isDefaultPrevented: () => false,
  }
  for (const registration of [...changeHandlers]) {
    try {
      registration.handler.call(registration.listener, event, registration.data)
    }
    catch (error) {
      console.error('EventProvider.fireEvent: Event Listener for event \'change\' failed during execution.', error)
    }
  }
  emit('change', {
    value: parameters.value ?? currentValue.value,
    itemPressed: parameters.itemPressed ?? false,
  })
  return source
}

function fireSelectionChange(parameters: Ui5ComboBoxSelectionChangeEventParameters = {}) {
  const eventParameters = Object.freeze(Object.hasOwn(parameters, 'selectedItem') ? { selectedItem: parameters.selectedItem } : {}) as Readonly<Record<string, unknown>>
  const source = exposedApi ?? api
  const event: Ui5ComboBoxSelectionChangeEvent = {
    type: 'selectionChange',
    target: source,
    parameters: eventParameters,
    getId: () => 'selectionChange',
    getSource: () => source,
    getParameter: name => eventParameters[name],
    getParameters: () => eventParameters,
    cancelBubble: () => {},
    preventDefault: () => {},
    isDefaultPrevented: () => false,
  }
  for (const registration of [...selectionChangeHandlers]) {
    try {
      registration.handler.call(registration.listener, event, registration.data)
    }
    catch (error) {
      console.error('EventProvider.fireEvent: Event Listener for event \'selectionChange\' failed during execution.', error)
    }
  }
  emit('selectionChange', parameters.selectedItem ?? null)
  return source
}

function setSelectedKey(key: string, notify = true, selectedItemId?: string, fireNativeSelectionChange = false, preserveInputFilter = false) {
  if (!preserveInputFilter)
    inputFilterQuery.value = null
  const previousValue = currentValue.value
  const previousItemId = currentSelectedItemId.value
  currentSelectedKey.value = key
  let item: Ui5ComboBoxItem | null = selectedItemId
    ? itemCollection.value.find(candidate => readItem(candidate, 'id') === selectedItemId && readItem(candidate, 'key') === key) ?? null
    : null
  item ??= key ? itemCollection.value.find(candidate => readItem(candidate, 'key') === key) ?? null : null
  if (item)
    currentSelectedItemId.value = String(readItem(item, 'id') ?? '')
  else if (!key)
    currentSelectedItemId.value = ''
  const selectionChanged = previousItemId !== currentSelectedItemId.value
  if (item)
    currentValue.value = getItemText(item)
  if (item)
    effectiveShowClearIconState.value = Boolean(currentValue.value)
  if (notify) {
    emit('update:selectedKey', key)
    if (previousItemId !== currentSelectedItemId.value)
      emit('update:selectedItemId', currentSelectedItemId.value)
    emit('propertyChange', 'selectedKey', key)
    if (currentValue.value !== previousValue) {
      emit('update:modelValue', currentValue.value)
      emit('update:value', currentValue.value)
    }
  }
  if (selectionChanged && fireNativeSelectionChange)
    fireSelectionChange({ selectedItem: item })
}

function setSelectedKeyFromManagedProperty(key: string, notify = true) {
  if (!key) {
    setSelectedKey('', notify)
    setValue('', notify)
    return
  }
  const item = itemCollection.value.find(candidate => readItem(candidate, 'key') === key)
  if (item) {
    setSelectedKey(key, notify, item ? String(readItem(item, 'id') ?? '') : undefined)
    return
  }

  if (currentSelectedKey.value === key)
    return

  currentSelectedKey.value = key
  if (notify) {
    emit('update:selectedKey', key)
    emit('propertyChange', 'selectedKey', key)
  }
}

function close() {
  open.value = false
  showAllItems.value = false
  showItemsFilter.value = null
  inputFilterQuery.value = null
  fieldRef.value?.toggleIconPressedStyle(false)
  return api
}

function moveActiveItem(direction: -1 | 1) {
  const items = visibleItems.value
  const start = activeIndex.value < 0 ? (direction > 0 ? -1 : items.length) : activeIndex.value
  for (let index = start + direction; index >= 0 && index < items.length; index += direction) {
    if (isSelectableItem(items[index]!)) {
      activeIndex.value = index
      return
    }
  }
}

function isOpen() {
  return open.value
}

function showItems(filter?: Ui5ComboBoxFilterFunction) {
  comboBase.showItems(filter)
}

function selectItem(item: Ui5ComboBoxItem, itemPressed: boolean) {
  const key = String(readItem(item, 'key') ?? '')
  setSelectedKey(key, true, String(readItem(item, 'id') ?? ''), true)
  fieldRef.value?.setProperty('value', currentValue.value)
  close()
  if (itemPressed)
    commitValue(true)
}

function onDialogInput(event: Event) {
  const input = event.target as HTMLInputElement
  dialogValue.value = input.value
  inputFilterQuery.value = input.value
  showItemsFilter.value = null
  showAllItems.value = false
  comboBase.loadItems(() => {
    const items = visibleItems.value
    activeIndex.value = items.findIndex(item => item === selectedItem.value)
    if (activeIndex.value < 0)
      activeIndex.value = items.findIndex(item => isSelectableItem(item))
  }, { name: 'input', busyIndicator: false })
}

function confirmDialogInput() {
  setValue(dialogValue.value)
  close()
  commitValue(false)
  void nextTick(() => fieldRef.value?.getFocusDomRef()?.focus())
}

function cancelDialog() {
  close()
  void nextTick(() => fieldRef.value?.getFocusDomRef()?.focus())
}

function onDialogOpenChange(value: boolean) {
  if (!value)
    cancelDialog()
}

function onDialogKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    cancelDialog()
    return
  }
  if (event.key === 'Enter' && activeIndex.value < 0) {
    event.preventDefault()
    confirmDialogInput()
    return
  }
  onKeydown(event)
}

function isPhoneDevice() {
  if (typeof navigator === 'undefined')
    return false
  const userAgent = navigator.userAgent
  if (/iPad|Tablet|PlayBook|Silk/i.test(userAgent) || (/Android/i.test(userAgent) && !/Mobile/i.test(userAgent)))
    return false
  return /iPhone|iPod|Windows Phone|IEMobile|Android.*Mobile|Mobile/i.test(userAgent)
}

function commitValue(itemPressed: boolean) {
  const matchingItem = itemPressed
    ? selectedItem.value
    : itemCollection.value.find(item => getItemText(item) === currentValue.value) ?? null
  if (matchingItem)
    setSelectedKey(String(readItem(matchingItem, 'key') ?? ''), true, String(readItem(matchingItem, 'id') ?? ''))
  else if (currentSelectedKey.value)
    setSelectedKey('')
  if (currentValue.value === committedValue.value && !itemPressed)
    return
  committedValue.value = currentValue.value
  fireChange({ value: currentValue.value, itemPressed })
}

function onBlur(event: FocusEvent) {
  commitValue(false)
  emit('blur', event)
}

function onInput(value: string, event: Event) {
  inputFilterQuery.value = value
  setValue(value, true, false, true, true)
  const previousSelectedKey = currentSelectedKey.value
  const exactMatch = itemCollection.value.find(item => getItemText(item) === value)
  const prefixMatch = !exactMatch && typeAheadOnInput.value
    ? itemCollection.value.find((item) => {
        if (readItem(item, 'visible') === false || readItem(item, 'enabled') === false)
          return false
        return getItemText(item).toLocaleLowerCase().startsWith(value.toLocaleLowerCase())
      })
    : undefined
  const selection = exactMatch ?? prefixMatch
  if (selection)
    setSelectedKey(String(readItem(selection, 'key') ?? ''), true, String(readItem(selection, 'id') ?? ''), previousSelectedKey !== String(readItem(selection, 'key') ?? ''), true)
  else if (previousSelectedKey)
    setSelectedKey('', true, undefined, true, true)
  typeAheadOnInput.value = false
  showAllItems.value = false
  showItemsFilter.value = null
  emit('input', value, event)
  comboBase.loadItems(() => {
    const nextItems = visibleItems.value
    if (props.enabled !== false && props.editable !== false && nextItems.length) {
      activeIndex.value = nextItems.findIndex(item => readItem(item, 'key') === currentSelectedKey.value)
      if (activeIndex.value < 0)
        activeIndex.value = nextItems.findIndex(item => isSelectableItem(item))
      open.value = true
      fieldRef.value?.toggleIconPressedStyle(false)
      void positionPopup()
    }
    else {
      open.value = false
    }
  }, { name: 'input', busyIndicator: false })
}

function attachLoadItems(...args: unknown[]) {
  const [dataOrHandler, handlerOrListener, listener] = args
  const hasData = typeof dataOrHandler !== 'function'
  const handler = (hasData ? handlerOrListener : dataOrHandler) as Ui5ManagedObjectEventHandler
  if (typeof handler === 'function') {
    loadItemsHandlers.push({
      handler,
      data: hasData ? dataOrHandler : undefined,
      listener: (hasData ? listener : handlerOrListener) ?? exposedApi ?? api,
    })
  }
  return exposedApi ?? api
}

function detachLoadItems(handler: Ui5ManagedObjectEventHandler, listener?: unknown) {
  const index = loadItemsHandlers.findIndex(registration => registration.handler === handler && registration.listener === (listener ?? exposedApi ?? api))
  if (index >= 0)
    loadItemsHandlers.splice(index, 1)
  return exposedApi ?? api
}

function fireLoadItems() {
  emit('loadItems')
  const source = exposedApi ?? api
  const event: Ui5ManagedObjectEvent = {
    type: 'loadItems',
    target: source,
    parameters: Object.freeze({}),
    getId: () => 'loadItems',
    getSource: () => source,
    getParameter: () => undefined,
    getParameters: () => Object.freeze({}),
    cancelBubble: () => {},
    preventDefault: () => {},
    isDefaultPrevented: () => false,
  }
  for (const registration of [...loadItemsHandlers]) {
    registration.handler.call(registration.listener, event, registration.data)
  }
  return source
}

function onKeydown(event: KeyboardEvent) {
  emit('keydown', event)
  if (props.enabled === false)
    return
  if (props.editable === false && event.key !== 'Escape')
    return
  typeAheadOnInput.value = event.key !== 'Backspace' && event.key !== 'Delete' && !event.altKey && !event.ctrlKey && !event.metaKey
  const items = visibleItems.value
  if ((event.key === 'F4' || (event.altKey && event.key === 'ArrowDown')) && props.editable !== false) {
    event.preventDefault()
    if (!open.value) {
      getInputDomRef()?.setSelectionRange(0, currentValue.value.length)
      showItems()
    }
    else {
      close()
    }
    return
  }
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    if (!open.value)
      selectAdjacentItem(1)
    else if (items.length)
      moveActiveItem(1)
    return
  }
  if (event.key === 'ArrowUp') {
    event.preventDefault()
    if (!open.value)
      selectAdjacentItem(-1)
    else if (items.length)
      moveActiveItem(-1)
    return
  }
  if (event.key === 'Enter') {
    if (open.value && items[activeIndex.value] && readItem(items[activeIndex.value]!, 'enabled') !== false) {
      event.preventDefault()
      selectItem(items[activeIndex.value]!, true)
    }
    else {
      close()
      commitValue(false)
    }
    return
  }
  if (event.key === 'Escape' && open.value) {
    if (props.editable !== false) {
      event.preventDefault()
      close()
    }
    return
  }
  if (event.key === 'Escape' && !open.value && currentValue.value !== valueAtFocus.value) {
    event.preventDefault()
    setValue(valueAtFocus.value)
    commitValue(false)
    return
  }
  if (open.value && (event.key === 'Home' || event.key === 'End') && items.length) {
    event.preventDefault()
    const enabledIndexes = items.map((item, index) => isSelectableItem(item) ? index : -1).filter(index => index >= 0)
    activeIndex.value = event.key === 'Home' ? enabledIndexes[0] ?? -1 : enabledIndexes.at(-1) ?? -1
  }
}

function selectAdjacentItem(direction: -1 | 1) {
  const availableItems = itemCollection.value.filter(item => readItem(item, 'visible') !== false)
  if (!availableItems.length)
    return
  const selectableItems = availableItems.filter(item => isSelectableItem(item))
  const selectedIndex = selectableItems.findIndex(item => readItem(item, 'key') === currentSelectedKey.value)
  const nextIndex = selectedIndex < 0
    ? direction > 0 ? 0 : selectableItems.length - 1
    : Math.max(0, Math.min(selectableItems.length - 1, selectedIndex + direction))
  if (selectableItems[nextIndex])
    selectItem(selectableItems[nextIndex]!, false)
}

function onArrowPress() {
  if (props.enabled === false || props.editable === false)
    return
  if (open.value) {
    close()
  }
  else {
    showItems()
  }
  void nextTick(() => fieldRef.value?.getFocusDomRef()?.focus())
}

async function positionPopup() {
  await nextTick()
  if (phonePicker.value)
    return
  const anchor = fieldRef.value?.getDomRef()
  const element = popup.value
  if (!anchor || !element || !open.value)
    return
  const rect = anchor.getBoundingClientRect()
  const margin = 8
  const maxHeight = maxPickerHeightState.value ? cssSizeToPixels(maxPickerHeightState.value) : Math.max(160, window.innerHeight * 0.5)
  const roomBelow = window.innerHeight - rect.bottom - margin
  const roomAbove = rect.top - margin
  const height = Math.min(maxHeight, Math.max(roomBelow, roomAbove))
  const top = roomBelow >= Math.min(maxHeight, 160) || roomBelow >= roomAbove
    ? rect.bottom + 1
    : Math.max(margin, rect.top - height - 1)
  popupStyle.value = {
    position: 'fixed',
    left: `${Math.max(margin, Math.min(rect.left, window.innerWidth - rect.width - margin))}px`,
    top: `${top}px`,
    width: `${rect.width}px`,
    maxHeight: `${height}px`,
    visibility: 'visible',
  }
}

function cssSizeToPixels(value: string) {
  const measurement = document.createElement('div')
  measurement.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;box-sizing:border-box;width:0;'
  measurement.style.height = value
  if (!measurement.style.height)
    return Math.max(160, window.innerHeight * 0.5)

  document.body.append(measurement)
  const height = measurement.getBoundingClientRect().height
  measurement.remove()
  if (height === 0) {
    const pixelValue = /^(-?(?:\d+(?:\.\d*)?|\.\d+))px$/.exec(value.trim())
    if (pixelValue)
      return Number(pixelValue[1])
  }
  return height > 0 ? height : Math.max(160, window.innerHeight * 0.5)
}

function onOutsidePointer(event: PointerEvent) {
  if (phonePicker.value)
    return
  const target = event.target
  if (!(target instanceof Node))
    return
  if (!fieldRef.value?.getDomRef()?.contains(target) && !popup.value?.contains(target))
    close()
}

function onViewportChange() {
  viewportWidth.value = window.innerWidth
  if (open.value)
    void positionPopup()
}

function getSelectedKey() {
  return currentSelectedKey.value
}
function getSelectedItemId() {
  return currentSelectedItemId.value
}
function getSelectedItem() {
  return selectedItem.value
}
function getFilterSecondaryValues() {
  return filterSecondaryValuesState.value
}
function setFilterSecondaryValues(enabled: boolean) {
  const nextValue = normalizeFilterSecondaryValues(enabled, api.getId())
  if (filterSecondaryValuesState.value === nextValue)
    return api
  filterSecondaryValuesState.value = nextValue
  emit('update:filterSecondaryValues', nextValue)
  emit('propertyChange', 'filterSecondaryValues', nextValue)
  return api
}
function updateClearIconVisibility() {
  clearIcon.value?.setVisible(shouldShowClearIcon.value)
}
function onClearIconPress() {
  if (!props.enabled || !props.editable || !currentValue.value)
    return
  const hadSelection = Boolean(selectedItem.value)
  setValue('', true, true)
  close()
  if (hadSelection)
    fireChange({ value: '', itemPressed: false })
}
function ensureClearIcon() {
  if (clearIcon.value || !fieldRef.value)
    return
  clearIcon.value = fieldRef.value.addEndIcon({
    id: `${props.id || 'ui5-combobox'}-clear`,
    src: 'sap-icon://decline',
    noTabStop: true,
    alt: getUi5InputBaseMessage('INPUT_CLEAR_ICON_ALT'),
    useIconTooltip: false,
    decorative: false,
    visible: shouldShowClearIcon.value,
    press: onClearIconPress,
  }, 0) ?? undefined
  clearIcon.value?.addStyleClass('sapMComboBoxBaseClearIcon')
}
function getShowClearIcon() {
  return showClearIconState.value
}
function setShowClearIcon(value: boolean) {
  if (showClearIconState.value === value)
    return api
  showClearIconState.value = value
  emit('update:showClearIcon', value)
  emit('propertyChange', 'showClearIcon', value)
  if (value)
    void nextTick(ensureClearIcon)
  else
    clearIcon.value?.setVisible(false)
  return api
}
function getMaxPickerHeight() {
  return maxPickerHeightState.value
}
function setMaxPickerHeight(value: string | null) {
  if (maxPickerHeightState.value === value)
    return api
  maxPickerHeightState.value = value
  emit('update:maxPickerHeight', value)
  emit('propertyChange', 'maxPickerHeight', value)
  if (open.value)
    void positionPopup()
  return api
}
function getItemAt(index: number) {
  return itemCollection.value[Number(index)] ?? null
}
function getFirstItem() {
  return itemCollection.value[0] ?? null
}
function getLastItem() {
  return itemCollection.value.at(-1) ?? null
}
function getItems() {
  return itemCollection.value
}
function indexOfItem(item: Ui5ComboBoxItem) {
  const target = toRaw(item)
  return itemCollection.value.findIndex(candidate => toRaw(candidate) === target)
}
function getItemByKey(key: string) {
  return itemCollection.value.find(item => readItem(item, 'key') === key) ?? null
}
function getItemByText(text: string) {
  return itemCollection.value.find(item => getItemText(item) === text) ?? null
}
function getVisibleItems() {
  return visibleItems.value
}
function getEnabledItems(items: Ui5ComboBoxItem[] = itemCollection.value) {
  return items.filter(item => isSelectableItem(item))
}
function updateItems(items: Ui5ComboBoxItem[]) {
  itemCollection.value = items
  emit('update:items', items)
}
function itemCollectionIndex(value: number | string | Ui5ComboBoxItem) {
  if (typeof value === 'number') {
    const index = Math.trunc(value)
    return index >= 0 && index < itemCollection.value.length ? index : -1
  }
  if (typeof value === 'string') {
    const byId = itemCollection.value.findIndex(item => readItem(item, 'id') === value)
    if (byId >= 0)
      return byId
    return itemCollection.value.indexOf(value as unknown as Ui5ComboBoxItem)
  }
  const byIdentity = itemCollection.value.indexOf(value)
  if (byIdentity >= 0)
    return byIdentity
  const itemId = readItem(value, 'id')
  if (itemId) {
    const byId = itemCollection.value.findIndex(item => readItem(item, 'id') === itemId)
    if (byId >= 0)
      return byId
  }
  const key = readItem(value, 'key')
  return itemCollection.value.findIndex(item => readItem(item, 'key') === key)
}
function addItem(item: Ui5ComboBoxItem | null | undefined) {
  if (item)
    updateItems([...itemCollection.value, item])
  return api
}
function insertItem(item: Ui5ComboBoxItem | null | undefined, index: number) {
  if (!item)
    return api
  const insertionIndex = Math.max(0, Math.min(itemCollection.value.length, Math.trunc(index)))
  const items = [...itemCollection.value]
  items.splice(insertionIndex, 0, item)
  updateItems(items)
  return api
}
function removeItem(item: number | string | Ui5ComboBoxItem) {
  const index = itemCollectionIndex(item)
  if (index < 0)
    return null
  const removed = itemCollection.value[index]!
  updateItems(itemCollection.value.filter((_, itemIndex) => itemIndex !== index))
  return removed
}
function removeAllItems() {
  const removed = [...itemCollection.value]
  updateItems([])
  return removed
}
function destroyItems() {
  updateItems([])
  return api
}
function getComboBoxModelPath(value: string) {
  const trimmed = value.trim()
  const expression = trimmed.startsWith('{') && trimmed.endsWith('}') ? trimmed.slice(1, -1).trim() : trimmed
  const separator = expression.indexOf('>')
  return separator < 0
    ? { modelName: undefined as string | undefined, path: expression }
    : { modelName: expression.slice(0, separator) || undefined, path: expression.slice(separator + 1) }
}
function readItemTemplateValue(row: Record<string, unknown>, value: string | ((row: Record<string, unknown>) => unknown)) {
  if (typeof value === 'function')
    return value(row)
  const path = getComboBoxModelPath(value).path.replace(/^\//, '')
  return path.split('/').filter(Boolean).reduce<unknown>((current, segment) => {
    if (!current || typeof current !== 'object')
      return undefined
    return (current as Record<string, unknown>)[segment]
  }, row)
}
function materializeBoundItem(value: unknown, state: ComboBoxBindingState): Ui5ComboBoxItem | undefined {
  const formatter = state.info.formatter
  const formatted = formatter ? formatter(value) : undefined
  if (formatted !== undefined)
    value = formatted
  if (!value || typeof value !== 'object')
    return undefined
  const row = value as Record<string, unknown>
  const template = state.info.template as Ui5ComboBoxItemTemplate | undefined
  if (typeof template === 'function')
    return template(row) ?? undefined
  if (!template)
    return 'text' in row && 'key' in row ? row as Ui5ComboBoxItem : undefined

  const item: Record<string, unknown> = {}
  for (const property of ['id', 'key', 'text', 'additionalText', 'enabled', 'visible'] as const) {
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
  return item as Ui5ComboBoxItem
}
function publishBoundItems(contexts: Array<{ getObject?: () => unknown } | undefined>, state: ComboBoxBindingState) {
  if (itemsBinding !== state)
    return
  const items = contexts.flatMap((context) => {
    const value = context?.getObject?.()
    if (value === undefined)
      return []
    const item = materializeBoundItem(value, state)
    return item === undefined ? [] : [item]
  })
  updateItems(items)
  comboBase.onItemsLoaded()
  const selected = items.find(item => readItem(item, 'key') === currentSelectedKey.value)
  if (selected)
    currentValue.value = getItemText(selected)
}
function bindItems(
  bindingInput: Ui5ComboBoxBindingInput,
  itemTemplate?: Ui5ComboBoxItemTemplate,
  sorters?: unknown,
  filters?: unknown,
  bindingParameters?: Record<string, unknown>,
) {
  unbindItems(true)
  const info = (typeof bindingInput === 'string' ? { path: bindingInput } : { ...bindingInput }) as Ui5ComboBoxBindingInfo
  if (itemTemplate !== undefined)
    info.template = itemTemplate
  if (sorters !== undefined)
    info.sorters = sorters
  if (filters !== undefined)
    info.filters = filters
  if (bindingParameters !== undefined)
    info.parameters = bindingParameters
  const resolved = getComboBoxModelPath(String(info.path ?? ''))
  info.model ??= resolved.modelName
  info.path = resolved.path
  if (!info.path)
    throw new TypeError('Binding ComboBox aggregation "items" requires a path.')
  const itemPath = info.path
  const state: ComboBoxBindingState = { info }
  itemsBinding = state
  const model = modelContext.getModel(info.model)
  if (!model) {
    pendingItemsBinding = { info, template: itemTemplate }
    return api
  }
  if (typeof (model as { bindList?: unknown }).bindList !== 'function') {
    itemsBinding = undefined
    throw new Error('No list-binding model is available for sap.m.ComboBox aggregation "items".')
  }
  pendingItemsBinding = undefined
  const listModel = model as { bindList: (...args: unknown[]) => ComboBoxListBinding }
  const bindingContext = modelContext.getBindingContext(info.model)
  if (!(model instanceof JsonModel) && !itemPath.startsWith('/') && !bindingContext) {
    if (itemCollection.value.length)
      updateItems([])
    comboBase.onItemsLoaded()
    pendingItemsBinding = { info, template: itemTemplate }
    state.stopContextWatch = watch(
      () => modelContext.getBindingContext(info.model),
      (context) => {
        if (context)
          bindItems(info, itemTemplate)
      },
      { flush: 'sync' },
    )
    return api
  }
  const parameters = info.parameters ?? {}
  const odataPath = itemPath.startsWith('/') || !bindingContext
    ? itemPath
    : `${bindingContext.getPath().replace(/\/$/, '')}/${itemPath.replace(/^\/+/, '')}`
  const binding = model instanceof JsonModel
    ? listModel.bindList(
        itemPath,
        bindingContext as never,
        info.sorters as never,
        info.filters as never,
        parameters,
      )
    : listModel.bindList(odataPath, parameters)
  state.binding = binding
  const getContexts = () => binding.getContexts?.(0, binding.getLength?.()) ?? binding.contexts?.value ?? []
  if (model instanceof JsonModel && binding.attachChange) {
    state.changeHandler = () => publishBoundItems(getContexts(), state)
    binding.attachChange(state.changeHandler)
    publishBoundItems(getContexts(), state)
  }
  else {
    state.stopWatch = watch(
      () => binding.contexts?.value,
      contexts => publishBoundItems(contexts ?? getContexts(), state),
      { immediate: true },
    )
    const bindingSorters = info.sorters === undefined ? [] : Array.isArray(info.sorters) ? info.sorters : [info.sorters]
    if (binding.applyQuery && (bindingSorters.length > 0 || info.filters !== undefined)) {
      void binding.applyQuery(bindingSorters, info.filters)
        .then(contexts => publishBoundItems(contexts, state))
        .catch(() => publishBoundItems(getContexts(), state))
    }
    else {
      const requestedLength = Math.max(1, Number(parameters.$top ?? parameters.pageSize ?? 100))
      void binding.requestContexts?.(0, requestedLength)
        .then(contexts => publishBoundItems(contexts, state))
        .catch(() => publishBoundItems(getContexts(), state))
    }
  }
  state.stopContextWatch = watch(
    () => modelContext.getBindingContext(info.model),
    (context) => {
      if (model instanceof JsonModel) {
        binding.setContext?.(context)
      }
      else if (!itemPath.startsWith('/')) {
        bindItems(info, itemTemplate)
      }
    },
    { flush: 'sync' },
  )
  state.stopModelWatch = watch(
    () => modelContext.getModel(info.model),
    nextModel => nextModel !== model && bindItems(info, itemTemplate),
    { flush: 'sync' },
  )
  return api
}
function unbindItems(suppressReset = false) {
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
    updateItems([])
  return api
}
function getInputBaseBindingApi(method: 'getBinding' | 'getBindingInfo', name: string) {
  const invoke = (fieldRef.value as unknown as { __invokeInputBaseApi?: (method: string, args: unknown[]) => unknown } | undefined)?.__invokeInputBaseApi
  return typeof invoke === 'function' ? invoke(method, [name]) : undefined
}
function getBinding(name: string) {
  return name === 'items'
    ? itemsBinding?.binding as unknown as Ui5BindingHandle | undefined
    : getInputBaseBindingApi('getBinding', name) as Ui5BindingHandle | undefined
}
function getBindingInfo(name: string) {
  if (name === 'items' && itemsBinding)
    return { ...itemsBinding.info }
  return getInputBaseBindingApi('getBindingInfo', name) as Ui5ComboBoxBindingInfo | undefined
}
function isBound(name?: string) {
  if (name === undefined)
    return false
  return Boolean(getBindingInfo(name))
}
function bindAggregation(name: string, binding: Ui5ComboBoxBindingInput, template?: Ui5ComboBoxItemTemplate) {
  return name === 'items' ? bindItems(binding, template) : api
}
function unbindAggregation(name: string, suppressReset?: boolean) {
  return name === 'items' ? unbindItems(suppressReset) : api
}
function setSelectedItem(item: Ui5ComboBoxItem | string | null) {
  if (typeof item === 'string') {
    const match = itemCollection.value.find(candidate => readItem(candidate, 'id') === item)
    if (match)
      setSelectedItem(match)
    else
      setSelectedItem(null)
    return api
  }
  if (!item) {
    setSelectedKey('')
    setValue('')
    return api
  }
  const itemId = readItem(item, 'id')
  const match = itemCollection.value.find(candidate => candidate === item || (itemId && readItem(candidate, 'id') === itemId))
  if (match) {
    currentSelectedItemId.value = String(readItem(match, 'id') ?? '')
    setSelectedKey(String(readItem(match, 'key') ?? ''), true, String(readItem(match, 'id') ?? ''))
  }
  return api
}
function setSelectedItemId(id: string | undefined, notify = true) {
  if (!id) {
    setSelectedItem(null)
    return api
  }
  const item = itemCollection.value.find(candidate => readItem(candidate, 'id') === id)
  if (item) {
    setSelectedItem(item)
    return api
  }

  const previousId = currentSelectedItemId.value
  const previousKey = currentSelectedKey.value
  const previousValue = currentValue.value
  currentSelectedItemId.value = id
  currentSelectedKey.value = ''
  currentValue.value = ''
  committedValue.value = ''
  effectiveShowClearIconState.value = false
  inputFilterQuery.value = null
  if (notify) {
    if (previousId !== id)
      emit('update:selectedItemId', id)
    if (previousKey) {
      emit('update:selectedKey', '')
      emit('propertyChange', 'selectedKey', '')
    }
    if (previousValue) {
      emit('update:modelValue', '')
      emit('update:value', '')
    }
  }
  return api
}
function getDomRef() {
  return fieldRef.value?.getDomRef() ?? null
}
function getInputDomRef() {
  return fieldRef.value?.getFocusDomRef() ?? null
}
function getAccessibilityInfo() {
  return fieldRef.value?.getAccessibilityInfo() ?? {
    role: 'textbox' as const,
    type: 'ComboBox',
    description: '',
    focusable: true,
    enabled: props.enabled,
    editable: props.editable,
  }
}
function onFocus(event: FocusEvent) {
  valueAtFocus.value = currentValue.value
  emit('focus', event)
}

watch(() => props.modelValue ?? props.value, (value) => {
  if (value != null && value !== currentValue.value) {
    currentValue.value = String(value)
    committedValue.value = currentValue.value
    const matchingItem = itemCollection.value.find(item => getItemText(item) === currentValue.value)
    currentSelectedKey.value = String(matchingItem ? readItem(matchingItem, 'key') ?? '' : '')
  }
})
watch(() => props.selectedKey, (key) => {
  if (key !== currentSelectedKey.value)
    setSelectedKeyFromManagedProperty(key, false)
})
watch(() => props.selectedItemId, (id) => {
  if (id !== currentSelectedItemId.value)
    setSelectedItemId(id, false)
})
watch(() => props.filterSecondaryValues, value => filterSecondaryValuesState.value = normalizeFilterSecondaryValues(value, api.getId()))
watch(() => props.showSecondaryValues, value => showSecondaryValuesState.value = value)
watch(() => props.showClearIcon, (value) => {
  showClearIconState.value = value
  if (value)
    void nextTick(ensureClearIcon)
  else
    clearIcon.value?.setVisible(false)
})
watch(() => props.maxPickerHeight, (value) => {
  maxPickerHeightState.value = value
  if (open.value)
    void positionPopup()
})
watch(shouldShowClearIcon, updateClearIconVisibility)
watch(currentValue, value => effectiveShowClearIconState.value = Boolean(value))
watch(() => props.items, (items) => {
  if (!itemsBinding)
    itemCollection.value = [...items]
  comboBase.onItemsLoaded()
  if (currentSelectedKey.value) {
    const item = getItemByKey(currentSelectedKey.value)
    if (item)
      currentValue.value = getItemText(item)
  }
  else {
    const matchingItem = itemCollection.value.find(item => getItemText(item) === currentValue.value)
    if (matchingItem)
      currentSelectedKey.value = String(readItem(matchingItem, 'key') ?? '')
  }
  if (open.value)
    void positionPopup()
}, { deep: true, flush: 'sync' })
watch(open, (isOpen) => {
  if (isOpen)
    void positionPopup()
})

let arrowPressHandler: (() => void) | undefined
onMounted(() => {
  arrowPressHandler = onArrowPress
  arrowIcon.value = fieldRef.value?.getArrowIcon()
  arrowIcon.value?.attachPress(arrowPressHandler)
  ensureClearIcon()
  window.addEventListener('resize', onViewportChange)
  window.addEventListener('scroll', onViewportChange, true)
  document.addEventListener('pointerdown', onOutsidePointer)
})
onBeforeUnmount(() => {
  comboBase.cancelLoadItems()
  selectionChangeHandlers.length = 0
  changeHandlers.length = 0
  loadItemsHandlers.length = 0
  unbindItems(true)
  if (arrowPressHandler)
    arrowIcon.value?.detachPress(arrowPressHandler)
  clearIcon.value?.destroy()
  window.removeEventListener('resize', onViewportChange)
  window.removeEventListener('scroll', onViewportChange, true)
  document.removeEventListener('pointerdown', onOutsidePointer)
})

const fieldApi = () => fieldRef.value
api = {
  getSelectedKey,
  setSelectedKey: (key: string) => {
    setSelectedKeyFromManagedProperty(key)
    return api
  },
  getSelectedItemId,
  setSelectedItemId: (id: string | undefined) => setSelectedItemId(id),
  getSelectedItem,
  setSelectedItem,
  attachChange,
  detachChange,
  fireChange,
  attachSelectionChange,
  detachSelectionChange,
  fireSelectionChange,
  getFilterSecondaryValues,
  setFilterSecondaryValues,
  getItemByText,
  getVisibleItems,
  getDomRef,
  getInputDomRef,
  getAccessibilityInfo,
  getMetadata: () => ui5ComboBoxMetadata,
  getShowSecondaryValues: () => showSecondaryValuesState.value,
  setShowSecondaryValues: (value: boolean) => {
    if (showSecondaryValuesState.value === value)
      return api
    showSecondaryValuesState.value = value
    emit('update:showSecondaryValues', value)
    emit('propertyChange', 'showSecondaryValues', value)
    return api
  },
  getShowClearIcon,
  setShowClearIcon,
  getMaxPickerHeight,
  setMaxPickerHeight,
  getItems,
  indexOfItem,
  addItem,
  insertItem,
  removeItem,
  removeAllItems,
  destroyItems,
  getModel: (modelName?: string) => modelContext.getModel(modelName),
  setModel(model: Ui5ModelInstance | null | undefined, modelName?: string) {
    modelContext.setModel(model, modelName)
    if (model && pendingItemsBinding) {
      const assignedName = modelName && modelName !== 'default' ? modelName : ''
      const requestedName = pendingItemsBinding.info.model && pendingItemsBinding.info.model !== 'default' ? pendingItemsBinding.info.model : ''
      if (assignedName === requestedName) {
        const pending = pendingItemsBinding
        bindItems(pending.info, pending.template)
      }
    }
    return api
  },
  hasModel: (modelName?: string) => modelContext.hasModel(modelName),
  getOwnModels: () => modelContext.getOwnModels(),
  getBindingContext: (modelName?: string) => modelContext.getBindingContext(modelName),
  setBindingContext(context: Ui5ModelBindingContext | null | undefined, modelName?: string) {
    modelContext.setBindingContext(context, modelName)
    return api
  },
  getBindingContextPath: (modelName?: string) => modelContext.getBindingContext(modelName)?.getPath(),
  getBinding,
  getBindingInfo,
  isBound,
  bindItems,
  bindAggregation,
  unbindItems,
  unbindAggregation,
  getItemAt,
  getFirstItem,
  getLastItem,
  getEnabledItems,
  getItemByKey,
  isOpen,
  close,
  showItems,
  loadItems: comboBase.loadItems,
  attachLoadItems,
  detachLoadItems,
  fireLoadItems,
  setFilterFunction: (filter?: Ui5ComboBoxFilterFunction | null) => {
    filterFunction.value = typeof filter === 'function' ? filter : null
    comboBase.setFilterFunction(filter)
    return api
  },
  getValue: () => currentValue.value,
  setValue: (value: string) => {
    setValue(value)
    return api
  },
} as unknown as Ui5ComboBoxPublicApi

for (const methodName of ui5ComboBoxMetadata.getAllPublicMethods()) {
  if (Object.hasOwn(api, methodName))
    continue
  Object.defineProperty(api, methodName, {
    configurable: true,
    enumerable: true,
    value: (...args: unknown[]) => {
      const target = fieldApi()
      const method = target?.[methodName as keyof Ui5ComboBoxTextFieldPublicApi]
      if (typeof method === 'function') {
        const result = Reflect.apply(method, target, args)
        const resultName = (result as { getMetadata?: () => { getName?: () => string } } | null)?.getMetadata?.().getName?.()
        return result === target || ['sap.m.ComboBoxTextField', 'sap.m.InputBase', 'sap.ui.core.Control', 'sap.ui.core.Element', 'sap.ui.base.ManagedObject'].includes(resultName ?? '')
          ? api
          : result
      }
      const invokeBaseApi = (target as unknown as { __invokeInputBaseApi?: (name: string, args: unknown[]) => unknown } | undefined)?.__invokeInputBaseApi
      if (typeof invokeBaseApi !== 'function')
        return undefined
      const result = invokeBaseApi(methodName, args)
      const resultName = (result as { getMetadata?: () => { getName?: () => string } } | null)?.getMetadata?.().getName?.()
      return result === target || ['sap.m.ComboBoxTextField', 'sap.m.InputBase', 'sap.ui.core.Control', 'sap.ui.core.Element', 'sap.ui.base.ManagedObject'].includes(resultName ?? '')
        ? api
        : result
    },
  })
}
exposedApi = api
defineExpose(api)

const itemId = (item: Ui5ComboBoxItem, index: number) => String(readItem(item, 'id') || `${props.id || 'ui5-combobox'}-item-${index}`)
const effectiveAriaLabel = computed(() => props.ariaLabel || attrs['aria-label']?.toString() || labels.value.options)
</script>

<template>
  <Ui5ComboBoxTextField
    v-bind="attrs"
    :id="props.id"
    ref="fieldRef"
    :model-value="currentValue"
    :enabled="props.enabled"
    :editable="props.editable"
    :required="props.required"
    :placeholder="props.placeholder"
    :value-state="props.valueState"
    :value-state-text="props.valueStateText"
    :show-value-state-message="props.showValueStateMessage"
    :show-button="props.showButton"
    :max-width="props.maxWidth"
    :aria-label="props.ariaLabel"
    :aria-labelled-by="props.ariaLabelledBy"
    :aria-describedby="props.ariaDescribedBy"
    input-role="combobox"
    input-aria-haspopup="dialog"
    input-aria-autocomplete="both"
    :input-aria-controls="open ? popupId : undefined"
    :input-aria-active-descendant="open && visibleItems[activeIndex] ? itemId(visibleItems[activeIndex]!, activeIndex) : undefined"
    :input-aria-expanded="open"
    class="sapMComboBoxBase sapMComboBox"
    @input="onInput"
    @keydown="onKeydown"
    @change="commitValue(false)"
    @blur="onBlur"
    @focus="onFocus"
  />
  <Ui5Dialog
    v-if="phonePicker"
    :id="popupId"
    class="sapMSuggestionsPopover sapMComboBoxBasePicker"
    :class="{ sapUiSizeCompact: hasLocalUi5CompactDensity(fieldRef?.getDomRef()) }"
    :open="open"
    :title="phoneDialogTitle"
    :stretch="true"
    :initial-focus="`${popupId}-input`"
    @update:open="onDialogOpenChange"
  >
    <template #subHeader>
      <div class="sapMIBar sapMIBar-CTX sapMTB ui5-combobox-dialog-subheader">
        <div class="sapMInputBase sapMInputBaseHeightMargin sapMInputBaseWidthPadding sapMComboBoxBasePickerInput">
          <div class="sapMInputBaseContentWrapper">
            <input
              :id="`${popupId}-input`"
              ref="dialogInput"
              class="sapMInputBaseInner"
              type="text"
              :value="dialogValue"
              :aria-label="effectiveAriaLabel"
              :aria-controls="`${popupId}-list`"
              :aria-activedescendant="visibleItems[activeIndex] ? itemId(visibleItems[activeIndex]!, activeIndex) : undefined"
              @input="onDialogInput"
              @keydown="onDialogKeydown"
            >
          </div>
        </div>
      </div>
    </template>
    <template #default>
      <ul :id="`${popupId}-list`" class="sapMList sapMListUl sapMListModeSingleSelectMaster sapMComboBoxBaseList sapMComboBoxList" role="listbox" :aria-label="effectiveAriaLabel">
        <template v-for="(item, index) in visibleItems" :key="itemId(item, index)">
          <li
            v-if="isSeparatorItem(item)"
            :id="itemId(item, index)"
            role="group"
            :aria-label="getItemText(item)"
            aria-roledescription="Group Header"
            :aria-owns="visibleItems[index + 1] ? itemId(visibleItems[index + 1]!, index + 1) : undefined"
            tabindex="-1"
            class="sapMLIB sapMLIBTypeInactive sapMLIBFocusable sapMGHLI sapMComboBoxBaseNonInteractiveItem"
          >
            <div class="sapMLIBContent">
              <span class="sapMGHLITitle">{{ getItemText(item) }}</span>
            </div>
          </li>
          <li
            v-else
            :id="itemId(item, index)"
            class="sapMLIB sapMLIBActionable sapMLIBTypeActive sapMSLI sapMSLIWrapping sapMComboBoxBaseNonInteractiveItem"
            :class="{ sapMLIBSelected: item === selectedItem, sapMLIBFocused: index === activeIndex }"
            role="option"
            :aria-selected="item === selectedItem"
            @mouseenter="activeIndex = index"
            @click="selectItem(item, true)"
          >
            <div class="sapMLIBContent">
              <div class="sapMSLIDiv">
                <div class="sapMSLITitleOnly">
                  <span class="sapMSLITitle">{{ getItemText(item) }}</span>
                  <div v-if="showSecondaryValuesState && readItem(item, 'additionalText')" class="sapMSLIInfo">
                    {{ readItem(item, 'additionalText') }}
                  </div>
                </div>
              </div>
            </div>
          </li>
        </template>
      </ul>
    </template>
    <template #beginButton>
      <Ui5Button :text="phoneDialogConfirmText" @press="confirmDialogInput" />
    </template>
  </Ui5Dialog>
  <Ui5OverlayTeleport :compact="hasLocalUi5CompactDensity(fieldRef?.getDomRef())">
    <div
      v-if="open && !phonePicker && visibleItems.length"
      :id="popupId"
      ref="popup"
      class="sapMPopover sapMPopoverWithBar sapMPopoverWithoutSubHeader sapMPopoverWithoutFooter sapMPopup-CTX sapUiShd sapUiSmallMarginEnd sapUiNoContentPadding sapMSuggestionsPopover sapMComboBoxBasePicker sapMComboBoxBasePicker-CTX ui5-combobox-picker"
      :style="popupStyle"
      role="presentation"
      @mousedown.prevent
    >
      <div class="sapMPopoverCont">
        <ul class="sapMList sapMListUl sapMListModeSingleSelectMaster sapMComboBoxBaseList sapMComboBoxList" role="listbox" :aria-label="effectiveAriaLabel">
          <template v-for="(item, index) in visibleItems" :key="itemId(item, index)">
            <li
              v-if="isSeparatorItem(item)"
              :id="itemId(item, index)"
              role="group"
              :aria-label="getItemText(item)"
              aria-roledescription="Group Header"
              :aria-owns="visibleItems[index + 1] ? itemId(visibleItems[index + 1]!, index + 1) : undefined"
              tabindex="-1"
              class="sapMLIB sapMLIBTypeInactive sapMLIBFocusable sapMGHLI sapMComboBoxBaseNonInteractiveItem"
            >
              <div class="sapMLIBContent">
                <span class="sapMGHLITitle">{{ getItemText(item) }}</span>
              </div>
            </li>
            <li
              v-else
              :id="itemId(item, index)"
              class="sapMLIB sapMLIBActionable sapMLIBTypeActive sapMSLI sapMSLIWrapping sapMComboBoxBaseNonInteractiveItem"
              :class="{ sapMLIBSelected: item === selectedItem, sapMLIBFocused: index === activeIndex }"
              role="option"
              :aria-selected="item === selectedItem"
              @mouseenter="activeIndex = index"
              @click="selectItem(item, true)"
            >
              <div class="sapMLIBContent">
                <div class="sapMSLIDiv">
                  <div class="sapMSLITitleOnly">
                    <span class="sapMSLITitle">{{ getItemText(item) }}</span>
                    <div v-if="showSecondaryValuesState && readItem(item, 'additionalText')" class="sapMSLIInfo">
                      {{ readItem(item, 'additionalText') }}
                    </div>
                  </div>
                </div>
              </div>
            </li>
          </template>
        </ul>
      </div>
    </div>
  </Ui5OverlayTeleport>
</template>

<style>
.ui5-combobox-picker {
  position: fixed;
  z-index: 1000;
  overflow: auto;
  box-sizing: border-box;
  background: var(--sapGroup_ContentBackground, #fff);
  border: 1px solid var(--sapPopover_BorderColor, var(--sapContent_ForegroundBorderColor));
  border-radius: var(--sapPopover_BorderCornerRadius, var(--sapElement_BorderCornerRadius));
  box-shadow: var(--sapContent_Shadow1);
  overscroll-behavior: contain;
}

.ui5-combobox-dialog-subheader {
  padding: 0.5rem 1rem;
}

.ui5-combobox-dialog-subheader .sapMInputBase {
  width: 100%;
}

.ui5-combobox-picker .sapMPopoverCont,
.ui5-combobox-picker .sapMComboBoxBaseList {
  max-height: inherit;
}

/* sap.m.Popover's ScrollEnablement scrolls the content element (overflow-y: auto), which the theme sets to hidden. */
.ui5-combobox-picker .sapMPopoverCont {
  overflow-y: auto;
}

.ui5-combobox-picker .sapMComboBoxBaseList {
  margin: 0;
  padding: 0;
  overflow: visible;
  list-style: none;
}

.ui5-combobox-picker .sapMLIB {
  box-sizing: border-box;
  cursor: pointer;
}

.ui5-combobox-picker .sapMLIBSelected {
  background: var(--sapList_SelectionBackgroundColor);
}

.ui5-combobox-picker .sapMLIB:hover {
  background: var(--sapList_Hover_Background);
}

.ui5-combobox-picker .sapMLIBDisabled {
  opacity: var(--sapContent_DisabledOpacity);
  cursor: default;
}

.ui5-combobox-picker .sapMLIBFocused {
  outline: var(--sapContent_FocusWidth, 0.125rem) var(--sapContent_FocusStyle, solid)
    var(--sapContent_FocusColor, #0057d2);
  outline-offset: -0.125rem;
}
</style>
