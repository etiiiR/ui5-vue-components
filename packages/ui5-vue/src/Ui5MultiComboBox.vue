<script setup lang="ts">
import type { Ui5ComboBoxFilterFunction, Ui5ComboBoxItem } from './ui5ComboBoxBase'
import type { Ui5ComboBoxTextFieldPublicApi } from './ui5ComboBoxTextField'
import type { Ui5InputBaseIconHandle, Ui5ValueState } from './ui5InputBase'
import type { Ui5MultiComboBoxProps, Ui5MultiComboBoxPublicApi, Ui5MultiComboBoxSelectionChangeEvent, Ui5MultiComboBoxSelectionFinishEvent } from './ui5MultiComboBox'
import type { Ui5TokenizerEvent, Ui5TokenizerPublicApi, Ui5TokenizerToken } from './ui5Tokenizer'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { useUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, shallowReactive, shallowRef, useId, watch } from 'vue'
import { createUi5ComboBoxBaseController } from './ui5ComboBoxBase'
import { ui5ComboBoxTextFieldMetadata } from './ui5ComboBoxTextField'
import Ui5ComboBoxTextField from './Ui5ComboBoxTextField.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { getUi5DeviceSystem } from './ui5DocumentEnvironment'
import { getUi5InputBaseMessage } from './ui5InputBaseMessages'
import { ui5MultiComboBoxLabelsMessages } from './ui5MultiComboBoxLabelsMessages'
import { getUi5MultiComboBoxMessage } from './ui5MultiComboBoxMessages'
import { ui5MultiComboBoxMetadata } from './ui5MultiComboBoxMetadata'
import Ui5MultiComboBoxPicker from './Ui5MultiComboBoxPicker.vue'
import Ui5Tokenizer from './Ui5Tokenizer.vue'
import { getUi5ValueStateMessage } from './ui5ValueStateMessages'
import { useUi5ComboBoxItemBinding } from './useUi5ComboBoxItemBinding'
import { readMultiComboBoxItem as read, useUi5MultiComboBoxSelection } from './useUi5MultiComboBoxSelection'

interface MultiComboBoxComponentProps extends Ui5MultiComboBoxProps {
  id?: Ui5MultiComboBoxProps['id']
  name?: Ui5MultiComboBoxProps['name']
  width?: Ui5MultiComboBoxProps['width']
  modelValue?: Ui5MultiComboBoxProps['modelValue']
  selectedKeys?: Ui5MultiComboBoxProps['selectedKeys']
  selectedItems?: Ui5MultiComboBoxProps['selectedItems']
  items?: Ui5MultiComboBoxProps['items']
  visible?: Ui5MultiComboBoxProps['visible']
  showButton?: Ui5MultiComboBoxProps['showButton']
  enabled?: Ui5MultiComboBoxProps['enabled']
  editable?: Ui5MultiComboBoxProps['editable']
  required?: Ui5MultiComboBoxProps['required']
  placeholder?: Ui5MultiComboBoxProps['placeholder']
  valueState?: Ui5MultiComboBoxProps['valueState']
  valueStateText?: Ui5MultiComboBoxProps['valueStateText']
  showValueStateMessage?: Ui5MultiComboBoxProps['showValueStateMessage']
  showSelectAll?: Ui5MultiComboBoxProps['showSelectAll']
  showSecondaryValues?: Ui5MultiComboBoxProps['showSecondaryValues']
  ariaLabel?: Ui5MultiComboBoxProps['ariaLabel']
  value?: Ui5MultiComboBoxProps['value']
  showClearIcon?: Ui5MultiComboBoxProps['showClearIcon']
  maxPickerHeight?: Ui5MultiComboBoxProps['maxPickerHeight']
}

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<MultiComboBoxComponentProps>(), {
  modelValue: undefined,
  selectedKeys: () => [],
  items: () => [],
  enabled: true,
  visible: true,
  showButton: true,
  showValueStateMessage: true,
  editable: true,
  required: false,
  showSelectAll: false,
  showSecondaryValues: false,
})
const emit = defineEmits<{
  'update:modelValue': [keys: string[]]
  'update:selectedKeys': [keys: string[]]
  'loadItems': [event: import('./ui5ControlBase').Ui5ControlEvent]
  'selectionChange': [event: Ui5MultiComboBoxSelectionChangeEvent]
  'selectionFinish': [event: Ui5MultiComboBoxSelectionFinishEvent]
  'open': []
  'close': []
}>()

let api!: Ui5MultiComboBoxPublicApi
const modelContext = useUi5ModelContext()
const filterFunction = ref<Ui5ComboBoxFilterFunction | null>(null)
const shownItemsFilter = ref<Ui5ComboBoxFilterFunction | null>(null)
const propertyOverrides = shallowReactive<Record<string, unknown>>({})
for (const name of Object.keys(ui5MultiComboBoxMetadata.getAllProperties())) {
  watch(() => (props as Record<string, unknown>)[name], () => {
    delete propertyOverrides[name]
  })
}
const fieldProps = computed(() => {
  const { modelValue: _model, selectedKeys: _keys, selectedItems: _selectedItems, items: _items, showSelectAll: _selectAll, showSecondaryValues: _secondary, ...base } = props
  return { ...base, ...propertyOverrides }
})
const generatedId = useId()
const root = ref<Ui5ComboBoxTextFieldPublicApi>()
const query = ref(props.value ?? '')
watch(() => props.value, value => query.value = value ?? '')
const openState = ref(false)
const pickerTitle = ref<string>()
let initiallySelectedItems: Ui5ComboBoxItem[] = []
const inputTerm = ref<string | null>(null)
const selectedTokenIds = ref<string[]>([])
const tokenizerMaxWidth = ref('100%')
const inputWidth = ref<string>()
const innerInputStyle = computed(() => ({ width: inputWidth.value }))
const clearIcon = shallowRef<Ui5InputBaseIconHandle>()
let traversalItem: Ui5ComboBoxItem | undefined
let openedByButton = false
let doTypeAhead = true
let validationBeforeInput: { state: Ui5ValueState, text: string | null } | undefined
const tokenizerRef = ref<Ui5TokenizerPublicApi>()
const picker = ref<InstanceType<typeof Ui5MultiComboBoxPicker>>()
const popupPosition = ref({ left: 0, top: 0, width: 0 })
const controlId = computed(() => props.id || `ui5-multicombobox-${generatedId}`)
const inputDescriptions = computed(() => [...(props.ariaDescribedBy ? (Array.isArray(props.ariaDescribedBy) ? props.ariaDescribedBy : props.ariaDescribedBy.split(' ')) : []), `${controlId.value}-tokens-tokensInfo`])
const popupId = computed(() => `${controlId.value}-picker`)
const selection = useUi5MultiComboBoxSelection(props.items, props.modelValue ?? props.selectedKeys, () => controlId.value)
const { selectedKeys: keys, selectedItems, items } = selection
if (props.selectedItems)
  selection.setSelectedItems(props.selectedItems)
watch(() => props.selectedItems, value => selection.setSelectedItems(value), { deep: true })
watch(() => props.modelValue ?? props.selectedKeys, value => selection.setSelectedKeys(value), { deep: true })
watch(() => props.items, (value) => {
  if (!itemBinding.getInfo())
    selection.replaceItems(value)
}, { deep: true })
const showSelectAll = computed(() => Boolean(propertyOverrides.showSelectAll ?? props.showSelectAll))
const showSecondaryValues = computed(() => Boolean(propertyOverrides.showSecondaryValues ?? props.showSecondaryValues))
const comboBase = createUi5ComboBoxBaseController({
  getItems: () => items.value,
  getControl: () => api,
  hasLoadItemsListeners: () => api.hasListeners('loadItems'),
  fireLoadItems: () => api.fireLoadItems(),
  getBusy: () => api.getBusy(),
  setBusy: value => api.setBusy(value),
  getBusyIndicatorDelay: () => api.getBusyIndicatorDelay(),
  setBusyIndicatorDelay: value => api.setBusyIndicatorDelay(value),
  isEnabled: () => api.getEnabled(),
  isEditable: () => api.getEditable(),
  openPicker: (filter) => {
    shownItemsFilter.value = filter
    open()
  },
})
const itemBinding = useUi5ComboBoxItemBinding({
  modelContext,
  getApi: () => api,
  getId: () => controlId.value,
  publish: value => selection.replaceItems(value),
  loaded: comboBase.onItemsLoaded,
})
watch(items, comboBase.onItemsLoaded, { flush: 'post' })
onBeforeUnmount(comboBase.cancelLoadItems)
const optionalString = (value: unknown) => value == null ? undefined : String(value)
const tokens = computed(() => selectedItems.value.filter(item => read(item, 'enabled') !== false).map(item => ({ id: selection.itemId(item), key: optionalString(read(item, 'key')), text: String(read(item, 'text') ?? ''), selected: selectedTokenIds.value.includes(selection.itemId(item)) })))
const visibleItems = computed(() => items.value.filter((item) => {
  if (read(item, 'enabled') === false || read(item, 'visible') === false)
    return false
  if (shownItemsFilter.value)
    return shownItemsFilter.value(undefined, item)
  if (filterFunction.value)
    return filterFunction.value(inputTerm.value ?? query.value, item)
  const value = (inputTerm.value ?? query.value).toLowerCase()
  return !value || String(read(item, 'text') ?? '').split(' ').some(word => word.toLowerCase().startsWith(value))
}))
const enabledVisibleItems = computed(() => visibleItems.value.filter(item => read(item, 'enabled') !== false))
const allVisibleSelected = computed(() => enabledVisibleItems.value.length > 0 && enabledVisibleItems.value.every(selection.isItemSelected))
const itemId = (item: Ui5ComboBoxItem) => `${controlId.value}-option-${selection.itemId(item)}`

function publishKeys() {
  emit('update:modelValue', [...keys.value])
  emit('update:selectedKeys', [...keys.value])
}
function userSelection(item: Ui5ComboBoxItem, selected: boolean, changedItems = [item], selectAll = false) {
  const changed = selected ? selection.addSelectedItem(item) : selection.removeSelectedItem(item)
  if (!changed)
    return
  if (selected) {
    const term = inputTerm.value
    api.setValue('')
    inputTerm.value = term
  }
  publishKeys()
  api.fireSelectionChange({ changedItem: item, changedItems, selected, selectAll })
}

function updatePosition() {
  const rect = root.value?.getDomRef()?.getBoundingClientRect()
  if (rect)
    popupPosition.value = { left: rect.left, top: rect.bottom + 2, width: rect.width }
}

function open(): Ui5MultiComboBoxPublicApi {
  if (!api.getEnabled() || !api.getEditable() || openState.value)
    return api
  pickerTitle.value = root.value?.getLabels().map(label => label.textContent).join(' ') || undefined
  initiallySelectedItems = [...selectedItems.value]
  updatePosition()
  openState.value = true
  window.addEventListener('resize', updatePosition)
  nextTick(updatePosition)
  emit('open')
  return api
}

function close(): Ui5MultiComboBoxPublicApi {
  if (!openState.value)
    return api
  openState.value = false
  query.value = ''
  inputTerm.value = null
  shownItemsFilter.value = null
  window.removeEventListener('resize', updatePosition)
  emit('close')
  if (getUi5DeviceSystem(navigator.userAgent) !== 'phone')
    nextTick(() => root.value?.focus())
  api.fireSelectionFinish({ selectedItems: selectedItems.value })
  return api
}

function toggleAll() {
  const selected = !allVisibleSelected.value
  const changedItems = enabledVisibleItems.value.filter(item => selection.isItemSelected(item) !== selected)
  for (const item of changedItems)
    userSelection(item, selected, changedItems, true)
}

function onTokenDelete(event: Ui5TokenizerEvent) {
  if (!api.getEnabled() || !api.getEditable())
    return
  for (const token of event.tokens ?? []) {
    const item = selectedItems.value.find(item => selection.itemId(item) === token.id)
      ?? selectedItems.value.find(item => read(item, 'key') === token.key)
    if (item && read(item, 'enabled') !== false)
      userSelection(item, false)
  }
  if (!openState.value)
    api.fireSelectionFinish({ selectedItems: [...selectedItems.value] })
}

function restoreValidation() {
  if (!validationBeforeInput)
    return
  api.setValueState(validationBeforeInput.state)
  api.setValueStateText(validationBeforeInput.text)
  validationBeforeInput = undefined
}
function invalidInput(alreadySelected = false) {
  validationBeforeInput ??= { state: api.getValueState(), text: api.getValueStateText() }
  api.setValueState('Error')
  api.setValueStateText(alreadySelected ? getUi5MultiComboBoxMessage('VALUE_STATE_ERROR_ALREADY_SELECTED') : getUi5ValueStateMessage('Error'))
}
function focusLastToken() {
  const elements = root.value?.getDomRef()?.querySelectorAll<HTMLElement>('.sapMToken')
  elements?.[elements.length - 1]?.focus()
}
function updateTokens(value: Ui5TokenizerToken[]) {
  selectedTokenIds.value = value.filter(token => token.selected).map(token => token.id!).filter(Boolean)
}
function selectTypedValue() {
  const value = query.value.toLowerCase()
  const matching = items.value.filter(item => read(item, 'enabled') !== false && String(read(item, 'text') ?? '').toLowerCase() === value)
  const match = matching.find(item => !selection.isItemSelected(item) && read(item, 'key') != null)
  if (match) {
    restoreValidation()
    userSelection(match, true)
    if (!openState.value)
      api.fireSelectionFinish({ selectedItems: [...selectedItems.value] })
  }
  else {
    invalidInput(matching.some(selection.isItemSelected))
  }
  close()
}
function onKeydown(event: KeyboardEvent) {
  doTypeAhead = !/android/i.test(navigator.userAgent) && event.key !== 'Backspace' && event.key !== 'Delete'
  if (event.isComposing)
    return
  const input = root.value?.getFocusDomRef()
  if (input && event.target !== input)
    return
  if (!api.getEnabled())
    return
  if (!api.getEditable()) {
    if (event.key === 'Enter' && tokenizerRef.value?.getHiddenTokensCount())
      tokenizerRef.value.handleNMoreIndicatorPress()
    return
  }
  if (event.key === 'F4' || (event.altKey && (event.key === 'ArrowDown' || event.key === 'ArrowUp'))) {
    event.preventDefault()
    onArrowPress()
  }
  else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    if (openState.value) {
      if (event.key === 'ArrowDown')
        picker.value?.focusFirstItem()
      return
    }
    const unselected = items.value.filter(item => read(item, 'enabled') !== false && !selection.isItemSelected(item))
    const text = query.value.toLowerCase()
    const matching = unselected.filter(item => String(read(item, 'text') ?? '').toLowerCase().includes(text))
    const index = traversalItem && String(read(traversalItem, 'text')) === query.value ? unselected.indexOf(traversalItem) : -1
    const next = index >= 0 ? unselected[index + (event.key === 'ArrowDown' ? 1 : -1)] : event.key === 'ArrowDown' ? matching[0] : matching.at(-1)
    if (next) {
      traversalItem = next
      api.setValue(String(read(next, 'text') ?? ''))
      nextTick(() => root.value?.selectText(0, query.value.length))
    }
  }
  else if ((event.key === 'Enter' || event.key === 'Tab') && query.value) {
    if (event.key === 'Enter')
      event.preventDefault()
    selectTypedValue()
  }
  else if (event.key === 'Escape' && openState.value) {
    event.preventDefault()
    close()
  }
  else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'a' && !query.value && tokens.value.length) {
    event.preventDefault()
    selectedTokenIds.value = tokens.value.map(token => token.id)
  }
  else if ((event.key === 'Backspace' || event.key === 'Delete') && !query.value) {
    event.preventDefault()
    if (selectedTokenIds.value.length)
      onTokenDelete({ tokens: tokens.value.filter(token => token.selected) })
    else
      focusLastToken()
  }
  else if (event.key === 'ArrowLeft' && input?.selectionStart === 0 && input.selectionEnd === 0) {
    event.preventDefault()
    focusLastToken()
  }
}

function onQuery(value: string, event?: Event) {
  query.value = value
  inputTerm.value = value
  shownItemsFilter.value = null
  traversalItem = undefined
  restoreValidation()
  const composing = event instanceof InputEvent && event.isComposing
  const deleting = event instanceof InputEvent && event.inputType.startsWith('delete')
  if (!openState.value)
    comboBase.loadItems(open, { name: 'input' })
  if (composing || deleting || !value)
    return
  const match = visibleItems.value.find(item => !selection.isItemSelected(item) && String(read(item, 'text') ?? '').toLowerCase().startsWith(value.toLowerCase()))
  if (match && doTypeAhead) {
    query.value = String(read(match, 'text') ?? '')
    const target = event?.target
    if (target instanceof HTMLInputElement)
      target.value = query.value
    nextTick(() => {
      if (target instanceof HTMLInputElement)
        target.setSelectionRange(value.length, query.value.length)
      else
        root.value?.selectText(value.length, query.value.length)
    })
  }
  else if (!visibleItems.value.length) {
    invalidInput()
    if (!openedByButton)
      close()
  }
}
function onPickerClosed() {
  if (getUi5DeviceSystem(navigator.userAgent) === 'phone')
    root.value?.getFocusDomRef()?.blur()
}
function onBlur() {
  if (!openState.value) {
    api.setValue('')
    restoreValidation()
    selectedTokenIds.value = []
  }
}

onBeforeUnmount(() => {
  window.removeEventListener('resize', updatePosition)
})

const ownApi: Partial<Ui5MultiComboBoxPublicApi> = {
  getMetadata: () => ui5MultiComboBoxMetadata,
  getFormFormattedValue: () => selectedItems.value.map(item => String(read(item, 'text') ?? '')).join(', '),
  getFormObservingProperties: () => ['value', 'selectedKeys'],
  getAccessibilityInfo: () => {
    const base = root.value?.getAccessibilityInfo()
    return base ? { ...base, type: getUi5MultiComboBoxMessage('ACC_CTR_TYPE_MULTICOMBO'), description: [query.value || (selectedItems.value.length ? '' : getUi5InputBaseMessage('INPUTBASE_VALUE_EMPTY')), ...selectedItems.value.map(item => String(read(item, 'text') ?? ''))].join(' ').trim() } : { type: getUi5MultiComboBoxMessage('ACC_CTR_TYPE_MULTICOMBO'), description: '', focusable: api.getEnabled(), enabled: api.getEnabled(), editable: api.getEditable() }
  },
  loadItems: comboBase.loadItems,
  showItems: comboBase.showItems,
  setFilterFunction: (filter) => {
    comboBase.setFilterFunction(filter)
    filterFunction.value = comboBase.getFilterFunction()
    return api
  },
  bindItems: itemBinding.bindItems,
  unbindItems: (suppressReset) => {
    itemBinding.unbindItems(suppressReset)
    if (!suppressReset) {
      selection.setSelectedKeys([])
      publishKeys()
    }
    return api
  },
  getBindingContextPath: name => modelContext.getBindingContext(name)?.getPath(),
  getProperty: (name: string) => {
    if (!ui5MultiComboBoxMetadata.getManagedProperty(name))
      throw new Error(`Unknown MultiComboBox property: ${name}`)
    const method = Reflect.get(api, `get${name[0]!.toUpperCase()}${name.slice(1)}`)
    return typeof method === 'function' ? Reflect.apply(method, api, []) : undefined
  },
  setProperty: (name: string, value: unknown) => {
    if (!ui5MultiComboBoxMetadata.getManagedProperty(name))
      throw new Error(`Unknown MultiComboBox property: ${name}`)
    const method = Reflect.get(api, `set${name[0]!.toUpperCase()}${name.slice(1)}`)
    if (typeof method === 'function')
      Reflect.apply(method, api, [value])
    return api
  },
  getWidth: () => root.value?.getWidth() || props.width || '100%',
  getValue: () => query.value,
  setValue: (value: string | null | undefined) => {
    query.value = value ?? ''
    inputTerm.value = null
    root.value?.setValue(query.value)
    return api
  },
  getId: () => controlId.value,
  getDomRef: () => root.value?.getDomRef() ?? null,
  getSelectedKeys: () => [...keys.value],
  setSelectedKeys: (value) => {
    selection.setSelectedKeys(value)
    if (selectedItems.value.length)
      api.setValue('')
    publishKeys()
    return api
  },
  addSelectedKeys: (value) => {
    const count = selectedItems.value.length
    selection.addSelectedKeys(value)
    if (selectedItems.value.length > count)
      api.setValue('')
    publishKeys()
    return api
  },
  removeSelectedKeys: (value) => {
    const removed = selection.removeSelectedKeys(value)
    publishKeys()
    return removed
  },
  getSelectedItems: () => [...selectedItems.value],
  setSelectedItems: (value) => {
    selection.setSelectedItems(value)
    if (selectedItems.value.length)
      api.setValue('')
    publishKeys()
    return api
  },
  addSelectedItem: (value) => {
    if (selection.addSelectedItem(value))
      api.setValue('')
    publishKeys()
    return api
  },
  removeSelectedItem: (value) => {
    const removed = selection.removeSelectedItem(value)
    publishKeys()
    return removed
  },
  removeAllSelectedItems: () => {
    const removed = selection.removeAllSelectedItems()
    publishKeys()
    return removed
  },
  isItemSelected: selection.isItemSelected,
  getItems: () => [...items.value],
  getItemByKey: selection.getItemByKey,
  getItemAt: index => items.value[index] ?? null,
  getFirstItem: () => items.value[0] ?? null,
  getLastItem: () => items.value.at(-1) ?? null,
  getEnabledItems: (values = items.value) => values.filter(item => read(item, 'enabled') !== false),
  indexOfItem: item => items.value.indexOf(item),
  addItem: (item) => {
    selection.insertItem(item, items.value.length)
    publishKeys()
    return api
  },
  insertItem: (item, index) => {
    selection.insertItem(item, index)
    publishKeys()
    return api
  },
  removeItem: (value) => {
    const removed = selection.removeItem(value)
    publishKeys()
    return removed
  },
  removeAllItems: () => {
    const removed = selection.removeAllItems()
    publishKeys()
    return removed
  },
  destroyItems: () => {
    const removed = selection.removeAllItems()
    selection.setSelectedKeys([])
    for (const item of removed) {
      const destroy = (item as Ui5ComboBoxItem & { destroy?: () => unknown }).destroy
      destroy?.call(item)
    }
    publishKeys()
    return api
  },
  isOpen: () => openState.value,
  open,
  close,
  focus: () => root.value?.focus(),
  onsapenter: (event) => {
    if (event)
      onKeydown(event)
    else if (query.value)
      selectTypedValue()
  },
}
for (const name of Object.keys(ui5ComboBoxTextFieldMetadata.getAllProperties())) {
  const suffix = name[0]!.toUpperCase() + name.slice(1)
  for (const prefix of ['get', 'set']) {
    const method = `${prefix}${suffix}`
    if (Object.hasOwn(ownApi, method))
      continue
    Object.defineProperty(ownApi, method, { enumerable: true, value: (...args: unknown[]) => {
      const target = root.value
      const handler = target?.[method as keyof Ui5ComboBoxTextFieldPublicApi]
      if (prefix === 'set')
        propertyOverrides[name] = args[0] ?? ui5ComboBoxTextFieldMetadata.getPropertyDefaults()[name]
      const result = typeof handler === 'function' ? Reflect.apply(handler, target, args) : undefined
      return prefix === 'set' ? api : result ?? (props as Record<string, unknown>)[name] ?? ui5ComboBoxTextFieldMetadata.getPropertyDefaults()[name]
    } })
  }
}
for (const name of ['showSelectAll', 'showSecondaryValues', 'showClearIcon', 'maxPickerHeight'] as const) {
  const suffix = name[0]!.toUpperCase() + name.slice(1)
  Object.defineProperty(ownApi, `get${suffix}`, { enumerable: true, value: () => propertyOverrides[name] ?? props[name] ?? ui5MultiComboBoxMetadata.getPropertyDefaults()[name] })
  Object.defineProperty(ownApi, `set${suffix}`, { enumerable: true, value: (value: unknown) => {
    propertyOverrides[name] = value ?? ui5MultiComboBoxMetadata.getPropertyDefaults()[name]
    return api
  } })
}
for (const method of ['setPreferUserInteraction', 'useEnabledPropagator', 'getTooltip', 'getTooltip_AsString', 'getTooltip_Text', 'setTooltip', 'destroyTooltip', 'getFormattedValueStateText', 'setFormattedValueStateText', 'destroyFormattedValueStateText', 'getAriaLabelledBy', 'addAriaLabelledBy', 'removeAriaLabelledBy', 'removeAllAriaLabelledBy', 'getAriaDescribedBy', 'addAriaDescribedBy', 'removeAriaDescribedBy', 'removeAllAriaDescribedBy', 'getLabels', 'getFocusDomRef', 'getInputDomRef', 'getArrowIcon', 'getIcon', 'getOpenArea', 'getDomRefForValueStateMessage', 'getAccessibilityInfo', 'toggleIconPressedStyle', 'selectText', 'getSelectedText'] as const) {
  if (Object.hasOwn(ownApi, method))
    continue
  Object.defineProperty(ownApi, method, { enumerable: true, value: (...args: unknown[]) => {
    const target = root.value
    const handler = target?.[method as keyof Ui5ComboBoxTextFieldPublicApi]
    const result = typeof handler === 'function' ? Reflect.apply(handler, target, args) : undefined
    return result === target ? api : result
  } })
}
api = withUi5ControlBase(ownApi, ui5MultiComboBoxMetadata, {
  instance: getCurrentInstance(),
  modelContext,
  emitEvent: (event) => {
    if (event.getId() === 'loadItems') {
      emit('loadItems', event)
      return true
    }
    if (event.getId() === 'selectionChange') {
      emit('selectionChange', event as Ui5MultiComboBoxSelectionChangeEvent)
      return true
    }
    if (event.getId() === 'selectionFinish') {
      emit('selectionFinish', event as Ui5MultiComboBoxSelectionFinishEvent)
      return true
    }
    return false
  },
}) as Ui5MultiComboBoxPublicApi
const baseGetBinding = api.getBinding
const baseGetBindingInfo = api.getBindingInfo
const baseIsBound = api.isBound
const labelMessages = useUi5Messages(ui5MultiComboBoxLabelsMessages)
const baseBindAggregation = api.bindAggregation
const baseUnbindAggregation = api.unbindAggregation
api.getBinding = name => name === 'items' ? itemBinding.getBinding() : baseGetBinding(name)
api.getBindingInfo = name => name === 'items' ? itemBinding.getInfo() : baseGetBindingInfo(name)
api.isBound = name => name === 'items' || name === undefined ? Boolean(itemBinding.getInfo()) || (name === undefined && baseIsBound()) : baseIsBound(name)
api.bindAggregation = (name, info, template) => name === 'items' ? itemBinding.bindItems(info, template) : baseBindAggregation(name, info, template)
api.unbindAggregation = (name, suppressReset) => name === 'items' ? api.unbindItems(suppressReset) : baseUnbindAggregation(name, suppressReset)
const baseGetAssociation = api.getAssociation
api.getAssociation = (name, defaultForCreation) => name === 'selectedItems'
  ? selectedItems.value.map(selection.itemId)
  : baseGetAssociation(name, defaultForCreation)
Object.defineProperty(ownApi, 'getHasSelection', { value: () => selectedItems.value.length > 0 })
Object.defineProperty(ownApi, 'getEffectiveShowClearIcon', { value: () => Boolean(query.value) })
defineExpose(api)
function onArrowPress() {
  openedByButton = true
  inputTerm.value = null
  if (openState.value && shownItemsFilter.value) {
    shownItemsFilter.value = null
    api.setValue('')
  }
  else if (openState.value) {
    close()
  }
  else {
    comboBase.loadItems(open, { name: 'open' })
  }
}
let layoutObserver: ResizeObserver | undefined
function refreshLayout() {
  const element = root.value?.getDomRef()
  const input = element?.querySelector<HTMLInputElement>('input.sapMInputBaseInner')
  const tokenizer = element?.querySelector<HTMLElement>('.sapMTokenizer')
  if (!element || !input || !tokenizer)
    return
  const iconsWidth = [...element.querySelectorAll<HTMLElement>('.sapMInputBaseIconContainer > .sapMInputBaseIcon')].reduce((sum, icon) => sum + icon.offsetWidth + (Number.parseFloat(getComputedStyle(icon).marginRight) || 0), 0)
  const style = getComputedStyle(input)
  const minimum = ['minWidth', 'paddingRight', 'paddingLeft'].reduce((sum, name) => sum + (Number.parseInt(style[name as 'minWidth']) || 0), 0)
  tokenizerMaxWidth.value = `${Math.max(0, element.getBoundingClientRect().width - iconsWidth - minimum)}px`
  inputWidth.value = `calc(100% - ${Number((iconsWidth + tokenizer.getBoundingClientRect().width).toFixed(2))}px)`
}
watch([tokens, query], () => nextTick(refreshLayout), { flush: 'post' })
onBeforeUnmount(() => layoutObserver?.disconnect())
// The picker mirrors the value state of the text field. Each getter reads the InputBase `state` object, which is
// rebuilt whenever the text field receives new attrs, i.e. on every render of this component. Reading it directly
// in the template would make this render depend on its own child update and loop; a computed per value only
// re-renders when the value itself changes.
const pickerValueState = computed(() => api.getValueState())
const pickerValueStateText = computed(() => api.getValueStateText())
const pickerShowValueStateMessage = computed(() => api.getShowValueStateMessage())
const pickerFormattedValueStateText = computed(() => api.getFormattedValueStateText())
const clearVisible = computed(() => Boolean((propertyOverrides.showClearIcon ?? props.showClearIcon) && query.value && fieldProps.value.enabled && fieldProps.value.editable))
onMounted(() => {
  root.value?.getArrowIcon().attachPress(onArrowPress)
  const element = root.value?.getDomRef()
  if (element && typeof ResizeObserver !== 'undefined') {
    layoutObserver = new ResizeObserver(refreshLayout)
    layoutObserver.observe(element)
    const tokenizer = element.querySelector('.sapMTokenizer')
    if (tokenizer)
      layoutObserver.observe(tokenizer)
  }
  nextTick(refreshLayout)
  clearIcon.value = root.value?.addEndIcon({
    id: `${controlId.value}-clear`,
    src: 'sap-icon://decline',
    noTabStop: true,
    alt: getUi5InputBaseMessage('INPUT_CLEAR_ICON_ALT'),
    useIconTooltip: false,
    decorative: false,
    visible: clearVisible.value,
    press: () => {
      if (!api.getEnabled() || !api.getEditable())
        return
      api.setValue('')
      restoreValidation()
      if (!openedByButton)
        close()
    },
  }, 0) ?? undefined
  clearIcon.value?.addStyleClass('sapMComboBoxBaseClearIcon')
})
watch(clearVisible, value => clearIcon.value?.setVisible(value))
onBeforeUnmount(() => clearIcon.value?.destroy())
onBeforeUnmount(() => root.value?.getArrowIcon().detachPress(onArrowPress))
</script>

<template>
  <Ui5ComboBoxTextField
    v-bind="{ ...fieldProps, ...$attrs }"
    :id="controlId"
    ref="root"
    class="sapMComboBoxTextField sapMComboBoxBase sapMMultiComboBox" :class="[{ sapMComboBoxBaseDisabled: fieldProps.enabled === false, sapMComboBoxBaseReadonly: fieldProps.editable === false, sapMMultiComboBoxHasToken: selectedItems.length > 0 }]"
    :width="String(fieldProps.width || '100%')"
    :model-value="query"
    :inner-input-style="innerInputStyle"
    :enabled="fieldProps.enabled"
    :editable="fieldProps.editable"
    :required="fieldProps.required"
    :value-state="fieldProps.valueState"
    :value-state-text="fieldProps.valueStateText"
    :show-value-state-message="fieldProps.showValueStateMessage"
    :placeholder="fieldProps.placeholder"
    :aria-label="ariaLabel"
    :aria-described-by="inputDescriptions"
    input-role="combobox"
    input-aria-haspopup="dialog"
    input-aria-autocomplete="both"
    :input-aria-role-description="getUi5MultiComboBoxMessage('MULTICOMBOBOX_ARIA_ROLE_DESCRIPTION')"
    :input-aria-controls="openState ? popupId : undefined"
    :input-aria-expanded="openState"
    autocomplete="off"
    @input="onQuery"
    @keydown="onKeydown"
    @blur="onBlur"
  >
    <template #beforeInput>
      <Ui5Tokenizer :id="`${controlId}-tokens`" ref="tokenizerRef" :max-width="tokenizerMaxWidth" :class="{ sapMTokenizerIndicatorDisabled: fieldProps.editable }" :opener="controlId" :use-popover-arrow="false" :tokens="tokens" :enabled="fieldProps.enabled" :editable="fieldProps.editable" :aria-label="labelMessages.selectedValues" @update:tokens="updateTokens" @token-delete="onTokenDelete" />
    </template>
    <template v-if="$slots.formattedValueStateText" #formattedValueStateText>
      <slot name="formattedValueStateText" />
    </template>
  </Ui5ComboBoxTextField>
  <Ui5MultiComboBoxPicker
    :id="popupId"
    ref="picker"
    :open="openState"
    :anchor="root?.getDomRef() ?? null"
    :width="popupPosition.width"
    :query="query"
    :highlight-query="inputTerm || ''"
    :value-state="pickerValueState"
    :value-state-text="pickerValueStateText"
    :show-value-state-message="pickerShowValueStateMessage"
    :max-height="api.getMaxPickerHeight()"
    :title="pickerTitle"
    :formatted-value-state-text="pickerFormattedValueStateText"
    :items="visibleItems"
    :selected-items="selectedItems"
    :item-id="itemId"
    :show-select-all="showSelectAll"
    :show-secondary-values="showSecondaryValues"
    :all-selected="allVisibleSelected"
    :total-count="items.filter(item => read(item, 'enabled') !== false).length"
    @update:open="!$event && close()"
    @query-change="onQuery"
    @after-close="onPickerClosed()"
    @cancel="api.setSelectedItems(initiallySelectedItems); close()"
    @select="userSelection"
    @select-all="toggleAll"
  >
    <template v-if="$slots.formattedValueStateText" #valueState>
      <slot name="formattedValueStateText" />
    </template>
  </Ui5MultiComboBoxPicker>
</template>
