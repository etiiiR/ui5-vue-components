<script setup lang="ts">
import type { Ui5InputLiveChangeEvent, Ui5InputProperties, Ui5InputProperty, Ui5InputPublicApi, Ui5InputSubmitEvent, Ui5InputSuggestEvent, Ui5InputSuggestionItem, Ui5InputSuggestionItemSelectedEvent, Ui5InputTextFormatMode, Ui5InputType, Ui5InputValueHelpRequestEvent } from './ui5Input'
import type { Ui5BindingInput, Ui5BusyIndicatorSize, Ui5FocusFailEvent, Ui5InputBaseIconHandle, Ui5InputBaseIconSettings, Ui5InputBaseProperty, Ui5InputBasePublicApi, Ui5TextAlign, Ui5TextDirection, Ui5ValueState } from './ui5InputBase'
import { JsonModel } from '@ui5-vue/core/models/jsonModel'
import { ui5LocaleChunkVersion } from '@ui5-vue/core/ui5LazyLocaleMap'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, getCurrentInstance, h, nextTick, onBeforeUnmount, onMounted, onUnmounted, provide, ref, shallowReactive, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { ui5InputBaseManagedParentKey, ui5InputBaseShouldOpenValueStateMessageKey, ui5InputBaseShouldShowFocusKey, ui5InputBaseValueStateLinksKey } from './ui5InputBase'
import Ui5InputBase from './Ui5InputBase.vue'
import { ui5InputMetadata } from './ui5InputMetadata'
import { getSuggestionColumnLayout } from './ui5InputSuggestionLayout'
import { getUi5ObjectStatusMessage } from './ui5ObjectStatusLocale'

interface Ui5InputComponentProps {
  id?: string
  /**
   * Internal: accessibility state replaced by a composite owner, like DynamicDateRangeInputRenderer#getAccessibilityState
   * (aria-roledescription, aria-haspopup when enabled and editable; no aria-expanded/aria-controls).
   */
  // eslint-disable-next-line vue/prop-name-casing -- internal composite-owner hook, underscore like Popover _autoClose/_alignEnd
  _accessibilityState?: { roleDescription?: string, hasPopup?: 'listbox' | 'dialog' | 'menu' | 'tree' | 'grid' } | null
  modelValue?: string | number
  value?: string
  width?: string | null
  enabled?: boolean
  valueState?: Ui5ValueState
  name?: string | null
  placeholder?: string | null
  editable?: boolean
  valueStateText?: string | null
  formattedValueStateText?: string | null
  showValueStateMessage?: boolean
  textAlign?: Ui5TextAlign
  textDirection?: Ui5TextDirection
  required?: boolean
  ariaLabelledBy?: string | string[]
  ariaDescribedBy?: string | string[]
  ariaLabel?: string
  visible?: boolean
  busy?: boolean
  busyIndicatorDelay?: number
  busyIndicatorSize?: Ui5BusyIndicatorSize
  blocked?: boolean
  fieldGroupIds?: string[]
  tooltip?: string | null
  list?: string
  type?: Ui5InputType
  maxLength?: number
  dateFormat?: string
  showValueHelp?: boolean
  valueHelpIconSrc?: string
  showSuggestion?: boolean
  valueHelpOnly?: boolean
  filterSuggests?: boolean
  maxSuggestionWidth?: string | null
  startSuggestion?: number
  showTableSuggestionValueHelp?: boolean
  description?: string | null
  descriptionAlign?: 'Start' | 'End'
  fieldWidth?: string
  valueLiveUpdate?: boolean
  selectedKey?: string
  textFormatMode?: 'Value' | 'Key' | 'ValueKey' | 'KeyValue'
  textFormatter?: Ui5InputProperties['textFormatter']
  suggestionRowValidator?: Ui5InputProperties['suggestionRowValidator']
  enableSuggestionsHighlighting?: boolean
  enableTableAutoPopinMode?: boolean
  autocomplete?: boolean
  showClearIcon?: boolean
  /** Hidden OpenUI5 access-key integration property. */
  highlightAccKeysRef?: boolean
  /** Hidden OpenUI5 property rendered as the native input's accesskey. */
  accesskey?: string
  suggestionItems?: Ui5InputSuggestionItem[]
  suggestionColumns?: unknown[]
  suggestionRows?: unknown[]
}

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5InputComponentProps>(), {
  width: null,
  enabled: true,
  valueState: 'None',
  editable: true,
  showValueStateMessage: true,
  textAlign: 'Initial',
  textDirection: 'Inherit',
  required: false,
  formattedValueStateText: null,
  visible: true,
  busy: false,
  busyIndicatorDelay: 1000,
  busyIndicatorSize: 'Medium',
  blocked: false,
  fieldGroupIds: () => [],
  tooltip: null,
  type: 'Text',
  maxLength: 0,
  dateFormat: 'YYYY-MM-dd',
  showValueHelp: false,
  valueHelpIconSrc: 'sap-icon://value-help',
  showSuggestion: false,
  valueHelpOnly: false,
  filterSuggests: true,
  maxSuggestionWidth: null,
  startSuggestion: 1,
  showTableSuggestionValueHelp: true,
  description: null,
  descriptionAlign: 'Start',
  fieldWidth: '50%',
  valueLiveUpdate: false,
  selectedKey: '',
  textFormatMode: 'Value',
  textFormatter: null,
  suggestionRowValidator: null,
  enableSuggestionsHighlighting: true,
  enableTableAutoPopinMode: false,
  autocomplete: true,
  showClearIcon: false,
  highlightAccKeysRef: false,
  accesskey: '',
  suggestionItems: () => [],
  suggestionColumns: () => [],
  suggestionRows: () => [],
})
const emit = defineEmits<{
  'update:modelValue': [value: string]
  'update:value': [value: string]
  'input': [value: string, event: Event]
  'change': [value: string, event: Event]
  'focus': [event: FocusEvent]
  'blur': [event: FocusEvent]
  'focusfail': [event: Ui5FocusFailEvent]
  'propertyChange': [property: Ui5InputProperty, value: unknown]
  'validateFieldGroup': [fieldGroupIds: string[]]
  'liveChange': [event: { value: string, escPressed?: boolean, previousValue?: string }]
  'valueHelpRequest': [event: { fromSuggestions?: boolean, fromKeyboard?: boolean, _userInputValue?: string }]
  'suggest': [event: { suggestValue: string, suggestionColumns?: unknown }]
  'suggestionItemSelected': [event: { selectedItem?: unknown, selectedRow?: unknown }]
  'submit': [event: { value: string }]
  'update:suggestionItems': [items: Ui5InputSuggestionItem[]]
  'update:suggestionColumns': [columns: unknown[]]
  'update:suggestionRows': [rows: unknown[]]
}>()

let baseApi: Ui5InputPublicApi

const baseRef = ref<Ui5InputBasePublicApi>()
const destructionStarted = ref(false)
const destructionComplete = ref(false)
const vueInstance = getCurrentInstance()
const propertyOverrides = shallowReactive<Partial<Ui5InputProperties>>({})
const selectedItemId = ref<string | null>(null)
const selectedRowId = ref<string | null>(null)
const selectedItemValue = ref<unknown>(null)
const selectedRowValue = ref<unknown>(null)
const aggregationOverrides = shallowReactive(new Map<string, unknown[]>())
interface PendingSuggestionBinding { info: Record<string, unknown>, template?: unknown }
const pendingSuggestionBindings = new Map<string, PendingSuggestionBinding>()
interface SuggestionListBinding {
  attachChange?: (handler: () => void) => unknown
  detachChange?: (handler: () => void) => unknown
  getContexts?: (start?: number, length?: number) => Array<{ getObject?: () => unknown }>
  getLength?: () => number
  requestContexts?: (start?: number, length?: number) => Promise<Array<{ getObject?: () => unknown }>>
  contexts?: { value?: Array<{ getObject?: () => unknown }> }
  parameters?: Record<string, unknown>
  destroy?: () => unknown
}
const suggestionBindings = new Map<string, {
  info: Record<string, unknown>
  binding: SuggestionListBinding
  changeHandler?: () => void
  stopWatch?: () => void
}>()
const suggestionsOpen = ref(false)
const suggestionPopupRef = ref<HTMLElement>()
type SuggestionPopupWidthMode = 'default' | 'input' | 'custom'
const suggestionPopupPosition = ref({ left: 0, top: 0, anchorWidth: 0, maxWidth: '640px', maxHeight: 0, widthMode: 'default' as SuggestionPopupWidthMode, visible: false })
const suggestionTableContextWidth = ref(0)
let suggestionPopupResizeObserver: ResizeObserver | undefined
let suggestionPositionFrame: number | undefined
const activeSuggestionIndex = ref(-1)
const keyboardSuggestionQuery = ref<string | null>(null)
const showAllSuggestions = ref(false)
const customFilterFunction = ref<((value: string, item: unknown, filterAdditionalText?: boolean) => boolean) | null>(null)
const showItemsFilter = ref<((value: string, item: unknown, filterAdditionalText?: boolean) => boolean) | null>(null)
const rowResultFunction = ref<((row: unknown) => string) | null>(null)
const valueHelpIcon = ref<Ui5InputBaseIconHandle | null>(null)
const valueHelpRequested = ref(false)
const clearButtonPressed = ref(false)
const doTypeAhead = ref(false)
const backspaceOrDelete = ref(false)
const typedInValue = ref('')
const proposedSuggestionText = ref<string | null>(null)
const localeLanguage = useUi5LocaleLanguage()
let suggestTimer: ReturnType<typeof setTimeout> | undefined
let suggestRequest = 0
let inputCloneSequence = 0
const suggestionPopupId = computed(() => `${baseRef.value?.getId() ?? 'ui5-input'}-suggestions`)
const suggestionPopupLabelId = computed(() => `${suggestionPopupId.value}-label`)
const suggestionPopupLabel = computed(() => getUi5ObjectStatusMessage(localeLanguage.value, 'INPUT_AVALIABLE_VALUES'))
const suggestionListId = computed(() => `${suggestionPopupId.value}-list`)
const suggestionTableId = computed(() => `${suggestionPopupId.value}-table`)
const objectStatusDescription = computed(() => getUi5ObjectStatusMessage(localeLanguage.value, 'OBJECT_STATUS'))
const suggestionTableRoleDescription = computed(() => localeLanguage.value.toLowerCase().startsWith('de') ? 'Responsive Tabelle' : 'Responsive Table')
const suggestionPopupValueState = computed(() => (getOwnProperty('valueState') as Ui5ValueState | undefined) ?? 'None')
const suggestionPopupValueStateClass = computed(() => `sapMSuggestionsPopover${suggestionPopupValueState.value}State`)
const suggestionPopupValueStateVisible = computed(() => suggestionPopupValueState.value !== 'None' && Boolean(getOwnProperty('showValueStateMessage')))
const suggestionPopupHeaderValueState = computed(() => suggestionPopupValueStateVisible.value ? suggestionPopupValueState.value : 'None')
const suggestionPopupValueStateText = computed(() => {
  const formattedText = baseRef.value?.getFormattedValueStateText()
  if (typeof formattedText === 'string' && formattedText)
    return formattedText
  const valueStateText = baseRef.value?.getValueStateText()
  if (typeof valueStateText === 'string' && valueStateText)
    return valueStateText
  return ({
    Error: 'Invalid entry',
    Warning: 'Warning issued',
    Success: 'Entry successfully validated',
    Information: 'Informative entry',
    None: '',
  } satisfies Record<Ui5ValueState, string>)[suggestionPopupValueState.value]
})
const suggestionPopupStyle = computed(() => ({
  'left': `${suggestionPopupPosition.value.left}px`,
  'top': `${suggestionPopupPosition.value.top}px`,
  '--ui5-input-suggestion-anchor-width': `${suggestionPopupPosition.value.anchorWidth}px`,
  '--ui5-input-suggestion-max-width': suggestionPopupPosition.value.maxWidth,
  '--ui5-input-suggestion-max-height': `${suggestionPopupPosition.value.maxHeight}px`,
  'visibility': suggestionPopupPosition.value.visible ? 'visible' as const : 'hidden' as const,
}))
provide(ui5InputBaseValueStateLinksKey, true)
provide(ui5InputBaseShouldShowFocusKey, () => !suggestionsOpen.value || activeSuggestionIndex.value < 0)
provide(ui5InputBaseShouldOpenValueStateMessageKey, () => !suggestionsOpen.value)
provide(ui5InputBaseManagedParentKey, () => vueInstance?.parent?.exposed ?? null)

const ownPropertyNames = new Set([
  ...Object.keys(ui5InputMetadata.getProperties()),
  'highlightAccKeysRef',
  'accesskey',
])
const inputAggregationNames = new Set(['suggestionItems', 'suggestionColumns', 'suggestionRows'])
const inputEventNames = new Set(['liveChange', 'valueHelpRequest', 'suggest', 'suggestionItemSelected', 'submit'])
const suggestionNavigationKeys = new Set(['ArrowDown', 'ArrowUp', 'Home', 'End', 'PageDown', 'PageUp'])
function aggregationPropValues() {
  return {
    suggestionItems: props.suggestionItems,
    suggestionColumns: props.suggestionColumns,
    suggestionRows: props.suggestionRows,
  }
}
watch(
  () => Object.fromEntries([...ownPropertyNames].map(name => [name, props[name as keyof Ui5InputComponentProps]])),
  (next, previous) => {
    for (const name of ownPropertyNames) {
      if (!Object.is(next[name], previous[name]))
        delete (propertyOverrides as Record<string, unknown>)[name]
    }
  },
  { flush: 'sync' },
)
watch(aggregationPropValues, (next, previous) => {
  for (const name of inputAggregationNames) {
    if (!Object.is(next[name as keyof typeof next], previous[name as keyof typeof previous]))
      aggregationOverrides.delete(name)
  }
  synchronizeSelectedKey()
}, { flush: 'sync' })
function getOwnProperty(name: string): unknown {
  // Read the property even when absent so Vue tracks later imperative setters.
  const override = propertyOverrides[name as keyof Ui5InputProperties]
  return override !== undefined || Object.hasOwn(propertyOverrides, name) ? override : props[name as keyof Ui5InputComponentProps]
}

function normalizeInputProperty(name: string, value: unknown): unknown {
  const property = ui5InputMetadata.getManagedProperty(name)
  if (!property)
    return value
  if (value == null)
    return ui5InputMetadata.getPropertyDefaults()[name]
  switch (property.type) {
    case 'boolean':
      if (typeof value !== 'boolean')
        throw new TypeError(`Property "${name}" of sap.m.Input must be a boolean`)
      break
    case 'int':
      if (typeof value !== 'number' || (!Number.isNaN(value) && !Number.isInteger(value)))
        throw new TypeError(`Property "${name}" of sap.m.Input must be an integer`)
      break
    case 'string':
      if (typeof value !== 'string')
        throw new TypeError(`Property "${name}" of sap.m.Input must be a string`)
      break
    case 'sap.ui.core.CSSSize':
      if (typeof value !== 'string' || value.trim() === '')
        throw new TypeError(`Property "${name}" of sap.m.Input must be a CSS size`)
      break
    case 'sap.ui.core.URI':
      if (typeof value !== 'string' || !isUi5Uri(value))
        throw new Error(`"${value}" is of type ${typeof value}, expected sap.ui.core.URI for property "${name}" of ${baseApi.toString()}`)
      break
    case 'sap.m.InputType':
      if (!['Text', 'Date', 'Datetime', 'DatetimeLocale', 'Email', 'Month', 'Number', 'Tel', 'Time', 'Url', 'Week', 'Password'].includes(String(value)))
        throw new TypeError(`Invalid sap.m.InputType: ${String(value)}`)
      break
    case 'sap.m.InputTextFormatMode':
      if (!['Value', 'Key', 'ValueKey', 'KeyValue'].includes(String(value)))
        throw new TypeError(`Invalid sap.m.InputTextFormatMode: ${String(value)}`)
      break
    case 'sap.m.InputDescriptionAlign':
      if (value !== 'Start' && value !== 'End')
        throw new TypeError(`Invalid sap.m.InputDescriptionAlign: ${String(value)}`)
      break
    case 'function':
      if (typeof value !== 'function')
        throw new TypeError(`Property "${name}" of sap.m.Input must be a function`)
      break
  }
  return value
}

function isUi5Uri(value: string): boolean {
  const fragmentIndex = value.indexOf('#')
  if (fragmentIndex < 0)
    return true
  const fragment = value.slice(fragmentIndex + 1)
  const hasTrailingLineTerminator = /[\r\n\u2028\u2029]$/.test(fragment)
  return !/[\r\n\u2028\u2029]/.test(hasTrailingLineTerminator ? fragment.slice(0, -1) : fragment)
}

function setOwnProperty(name: string, value: unknown) {
  const normalized = normalizeInputProperty(name, value)
  if (Object.is(getOwnProperty(name), normalized))
    return baseApi
  const overrides = propertyOverrides as Record<string, unknown>
  overrides[name] = normalized
  emit('propertyChange', name as Ui5InputProperty, normalized)
  return baseApi
}

function prop(propertyName: string, ...value: [unknown] | []) {
  if (!ui5InputMetadata.getManagedProperty(propertyName)) {
    if (value.length === 0)
      return baseRef.value?.prop(propertyName)
    baseRef.value?.prop(propertyName, value[0])
    return baseApi
  }

  const suffix = propertyName[0]!.toUpperCase() + propertyName.slice(1)
  const methodName = value.length === 0 ? `get${suffix}` : `set${suffix}`
  const method = (baseApi as unknown as Record<string, unknown>)[methodName]
  if (typeof method !== 'function')
    return undefined
  if (value.length === 0)
    return method.call(baseApi)

  method.call(baseApi, value[0])
  return baseApi
}

function associationId(value: unknown): string | null {
  if (typeof value === 'string')
    return value
  if (value && typeof value === 'object' && 'getId' in value && typeof (value as { getId?: unknown }).getId === 'function')
    return String((value as { getId: () => string }).getId())
  if (value && typeof value === 'object' && typeof (value as { id?: unknown }).id === 'string')
    return String((value as { id: string }).id)
  return null
}

function getInputAggregation(name: string, defaultValue?: unknown): unknown {
  const aggregationName = name || String(ui5InputMetadata.getDefaultAggregationName() ?? '')
  if (!inputAggregationNames.has(aggregationName))
    return baseRef.value?.getAggregation(aggregationName, defaultValue)
  if (aggregationOverrides.has(aggregationName))
    return [...aggregationOverrides.get(aggregationName)!]
  const value = props[aggregationName as keyof Ui5InputComponentProps]
  return Array.isArray(value) ? [...value] : []
}

function publishAggregation(name: string, value: unknown[]) {
  aggregationOverrides.set(name, value)
  if (name === 'suggestionItems')
    emit('update:suggestionItems', value as Ui5InputSuggestionItem[])
  else if (name === 'suggestionColumns')
    emit('update:suggestionColumns', value)
  else if (name === 'suggestionRows')
    emit('update:suggestionRows', value)
  synchronizeSelectedKey()
}

function fireInputEvent(name: string, parameters: Record<string, unknown>) {
  const eventApi = baseRef.value as unknown as { fireEvent: (...args: unknown[]) => unknown } | undefined
  eventApi?.fireEvent(name, parameters, false, false, baseApi)
  switch (name) {
    case 'liveChange':
      emit('liveChange', parameters as unknown as Ui5InputLiveChangeEvent)
      break
    case 'valueHelpRequest':
      emit('valueHelpRequest', parameters as unknown as Ui5InputValueHelpRequestEvent)
      break
    case 'suggest':
      emit('suggest', parameters as unknown as Ui5InputSuggestEvent)
      break
    case 'suggestionItemSelected':
      emit('suggestionItemSelected', parameters as unknown as Ui5InputSuggestionItemSelectedEvent)
      break
    case 'submit':
      emit('submit', parameters as unknown as Ui5InputSubmitEvent)
      break
  }
  return baseApi
}

function setInputAggregation(name: string, value: unknown) {
  if (!inputAggregationNames.has(name))
    return false
  if (value != null && !Array.isArray(value))
    throw new TypeError(`Aggregation "${name}" of sap.m.Input expects an array in Vue`)
  publishAggregation(name, value == null ? [] : [...value as unknown[]])
  return true
}

function addInputAggregation(name: string, value: unknown, index?: number) {
  if (!inputAggregationNames.has(name))
    return null
  if (!value)
    return baseApi
  const values = getInputAggregation(name) as unknown[]
  const insertionIndex = index === undefined ? values.length : Math.max(0, Math.min(values.length, Math.trunc(index)))
  values.splice(insertionIndex, 0, value)
  publishAggregation(name, values)
  return baseApi
}

function removeInputAggregation(name: string, valueOrIndex: unknown) {
  if (!inputAggregationNames.has(name))
    return null
  const values = getInputAggregation(name) as unknown[]
  const index = typeof valueOrIndex === 'number'
    ? Math.trunc(valueOrIndex)
    : findAggregationIndex(values, valueOrIndex)
  if (!(index >= 0 && index < values.length))
    return null
  const [removed] = values.splice(index, 1)
  publishAggregation(name, values)
  return removed ?? null
}

function removeAllInputAggregation(name: string) {
  if (!inputAggregationNames.has(name))
    return undefined
  const values = getInputAggregation(name) as unknown[]
  publishAggregation(name, [])
  return values
}

function destroyInputAggregation(name: string) {
  const values = removeAllInputAggregation(name)
  if (Array.isArray(values)) {
    for (const item of values) {
      if (item && typeof item === 'object' && 'destroy' in item && typeof item.destroy === 'function')
        item.destroy()
    }
    return baseApi
  }
  return undefined
}

function indexOfInputAggregation(name: string, value: unknown) {
  if (!inputAggregationNames.has(name))
    return -1
  return findAggregationIndex(getInputAggregation(name) as unknown[], value)
}

function findAggregationIndex(items: unknown[], value: unknown) {
  const id = associationId(value)
  return items.findIndex(item => item === value || (id !== null && associationId(item) === id))
}

function publishBoundSuggestionContexts(name: string, contexts: Array<{ getObject?: () => unknown }>, formatter?: (value: unknown) => unknown) {
  const values = contexts.flatMap((context) => {
    const object = context?.getObject?.()
    if (object === undefined)
      return []
    return [formatter ? formatter(object) : object]
  })
  setInputAggregation(name, values)
}

function getBoundSuggestionContexts(binding: SuggestionListBinding) {
  return binding.getContexts?.(0, binding.getLength?.()) ?? binding.contexts?.value ?? []
}

function bindInputAggregation(name: string, bindingInfo: Ui5BindingInput, template?: unknown) {
  if (!inputAggregationNames.has(name))
    return baseRef.value?.bindAggregation(name, bindingInfo, template) ?? baseApi

  unbindInputAggregation(name, true)
  const info = typeof bindingInfo === 'string' ? { path: bindingInfo } : { ...bindingInfo }
  if (template !== undefined)
    info.template = template
  let path = String(info.path ?? '')
  if (!path)
    throw new TypeError(`Binding suggestion aggregation "${name}" requires a path.`)
  const modelSeparator = path.indexOf('>')
  if (modelSeparator >= 0) {
    if (info.model === undefined)
      info.model = path.slice(0, modelSeparator)
    path = path.slice(modelSeparator + 1)
    info.path = path
  }

  const model = baseRef.value?.getModel(info.model) as {
    bindList?: (...args: unknown[]) => SuggestionListBinding
  } | undefined
  if (!model) {
    pendingSuggestionBindings.set(name, { info, template })
    return baseApi
  }
  if (!model.bindList)
    throw new Error(`No list-binding model is available for sap.m.Input aggregation "${name}".`)

  const parameters = (info.parameters ?? {}) as Record<string, unknown>
  const binding = model instanceof JsonModel
    ? model.bindList(
      path,
      baseRef.value?.getBindingContext(info.model) as never,
      (info as Record<string, unknown>).sorters as never,
      (info as Record<string, unknown>).filters as never,
      parameters,
    ) as unknown as SuggestionListBinding
    : model.bindList(path, parameters)
  const formatter = typeof info.formatter === 'function' ? info.formatter : undefined
  const loadedContexts = () => getBoundSuggestionContexts(binding)
  const state: { info: Record<string, unknown>, binding: SuggestionListBinding, changeHandler?: () => void, stopWatch?: () => void } = {
    info: { ...info },
    binding,
  }
  suggestionBindings.set(name, state)

  if (model instanceof JsonModel && binding.attachChange) {
    state.changeHandler = () => publishBoundSuggestionContexts(name, loadedContexts(), formatter)
    binding.attachChange(state.changeHandler)
    publishBoundSuggestionContexts(name, loadedContexts(), formatter)
  }
  else {
    state.stopWatch = watch(
      () => binding.contexts?.value,
      contexts => publishBoundSuggestionContexts(name, contexts ?? loadedContexts(), formatter),
      { immediate: true },
    )
    const requestedLength = Math.max(1, Number(parameters.$top ?? parameters.pageSize ?? 50))
    void binding.requestContexts?.(0, requestedLength)
      .then((contexts) => {
        if (suggestionBindings.get(name) === state)
          publishBoundSuggestionContexts(name, contexts, formatter)
      })
      .catch(() => {
        if (suggestionBindings.get(name) === state)
          publishBoundSuggestionContexts(name, loadedContexts(), formatter)
      })
  }
  return baseApi
}

function unbindInputAggregation(name: string, suppressReset = false) {
  pendingSuggestionBindings.delete(name)
  const state = suggestionBindings.get(name)
  if (state) {
    state.stopWatch?.()
    if (state.changeHandler)
      state.binding.detachChange?.(state.changeHandler)
    state.binding.destroy?.()
    suggestionBindings.delete(name)
  }
  if (!suppressReset && inputAggregationNames.has(name))
    setInputAggregation(name, [])
  return baseApi
}

function setInputModel(model: unknown, modelName?: string) {
  baseRef.value?.setModel(model as object | null | undefined, modelName)
  if (model == null)
    return baseApi

  const assignedModelName = modelName && modelName !== 'default' ? modelName : ''
  for (const [name, pending] of pendingSuggestionBindings) {
    const requestedModelName = typeof pending.info.model === 'string' && pending.info.model !== 'default'
      ? pending.info.model
      : ''
    if (requestedModelName !== assignedModelName)
      continue
    const availableModel = baseRef.value?.getModel(requestedModelName || undefined) as {
      bindList?: (...args: unknown[]) => SuggestionListBinding
    } | undefined
    if (availableModel?.bindList)
      bindInputAggregation(name, pending.info as Ui5BindingInput, pending.template)
  }
  return baseApi
}

const inputTypeMap: Record<Ui5InputType, string> = {
  Text: 'text',
  Date: 'date',
  Datetime: 'datetime-local',
  DatetimeLocale: 'datetime-local',
  Email: 'email',
  Month: 'month',
  Number: 'number',
  Tel: 'tel',
  Time: 'time',
  Url: 'url',
  Week: 'week',
  Password: 'password',
}
const inputValue = ref(String(props.modelValue ?? props.value ?? ''))
watch(
  () => props.modelValue ?? props.value ?? '',
  (value) => {
    inputValue.value = String(value)
  },
)
const suggestionItems = computed(() => getInputAggregation('suggestionItems') as Ui5InputSuggestionItem[])
const suggestionColumns = computed(() => getInputAggregation('suggestionColumns') as unknown[])
const suggestionRows = computed(() => getInputAggregation('suggestionRows') as unknown[])
const hasTabularSuggestions = computed(() => suggestionColumns.value.length > 0)
const canInteract = computed(() => {
  const base = baseRef.value
  return base ? base.getEnabled() && base.getEditable() && !base.getBlocked() : props.enabled && props.editable && !props.blocked
})
const valueHelpOnly = computed(() => Boolean(getOwnProperty('valueHelpOnly') && getOwnProperty('showValueHelp')))
const canUseSuggestions = computed(() => canInteract.value && !valueHelpOnly.value)
const canSuggest = computed(() => canUseSuggestions.value && Boolean(getOwnProperty('showSuggestion')))
const showTableSuggestionValueHelp = computed(() => Boolean(getOwnProperty('showTableSuggestionValueHelp')))
const showSuggestionValueHelpButton = computed(() => hasTabularSuggestions.value && showTableSuggestionValueHelp.value)
const suggestionColumnLayout = computed(() => {
  const autoPopinMode = Boolean(getOwnProperty('enableTableAutoPopinMode'))
  const availableWidth = autoPopinMode
    ? suggestionTableContextWidth.value || suggestionPopupPosition.value.anchorWidth || Number.POSITIVE_INFINITY
    : (typeof document !== 'undefined' ? document.documentElement.clientWidth : 0) || (typeof window !== 'undefined' ? window.innerWidth : Number.POSITIVE_INFINITY)
  const baseFontSize = typeof document !== 'undefined'
    ? Number.parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 16
    : 16
  return getSuggestionColumnLayout(suggestionColumns.value, { autoPopinMode, availableWidth, baseFontSize })
})
const visibleSuggestionColumns = computed(() => suggestionColumnLayout.value.filter(column => !column.hidden && !column.popin))
const popinSuggestionColumns = computed(() => suggestionColumnLayout.value.filter(column => column.popin))
const hasSuggestionPopin = computed(() => popinSuggestionColumns.value.length > 0)

function getRowCells(row: unknown): unknown[] {
  if (!row || typeof row !== 'object')
    return []
  const source = row as Record<string, unknown>
  if (typeof source.getCells === 'function') {
    const cells = (source.getCells as () => unknown[]).call(row)
    return Array.isArray(cells) ? cells : []
  }
  return Array.isArray(source.cells) ? source.cells : []
}

function getColumnValue(row: unknown, column: unknown, index: number, cells?: unknown[]): unknown {
  const columnValue = column && typeof column === 'object' ? column as Record<string, unknown> : {}
  const property = String(columnValue.property ?? columnValue.path ?? '')
  if (property && row && typeof row === 'object') {
    const source = row as Record<string, unknown>
    if (typeof source.getProperty === 'function') {
      const propertyValue = (source.getProperty as (path: string) => unknown).call(row, property)
      if (propertyValue !== undefined)
        return propertyValue
    }
    const propertyValue = property.split(/[/.]/).filter(Boolean).reduce<unknown>((value, key) => value && typeof value === 'object' ? (value as Record<string, unknown>)[key] : undefined, row)
    if (propertyValue !== undefined)
      return propertyValue
  }
  const cell = (cells ?? getRowCells(row))[index]
  if (cell !== undefined)
    return getItemValue(cell, 'text') ?? cell
  return undefined
}

function getRowResult(row: unknown): string {
  if (rowResultFunction.value)
    return String(rowResultFunction.value(row) ?? '')
  const columns = suggestionColumns.value
  const cells = getRowCells(row)
  const columnCount = Math.max(columns.length, cells.length)
  for (let index = 0; index < columnCount; index++) {
    const value = getColumnValue(row, columns[index], index, cells)
    if (typeof value === 'string')
      return value
    if (value != null && typeof (value as { getText?: unknown }).getText === 'function')
      return String(((value as { getText: () => string }).getText()) ?? '')
  }
  return ''
}

function getItemValue(item: unknown, property: 'key' | 'text' | 'additionalText' | 'enabled' | 'visible') {
  if (!item || typeof item !== 'object')
    return property === 'text' ? String(item ?? '') : property === 'key' ? '' : undefined
  const source = item as Record<string, unknown>
  const methodName = `get${property[0]!.toUpperCase()}${property.slice(1)}`
  const method = source[methodName]
  if (typeof method === 'function')
    return (method as () => unknown).call(item)
  return source[property]
}

function getItemId(item: unknown) {
  return associationId(item)
}

function getDisplayText(item: unknown): string {
  const formatter = getOwnProperty('textFormatter') as Ui5InputProperties['textFormatter']
  if (formatter)
    return String(formatter(item) ?? '')
  const text = String(getItemValue(item, 'text') ?? '')
  const key = String(getItemValue(item, 'key') ?? '')
  const mode = getOwnProperty('textFormatMode') as Ui5InputTextFormatMode
  switch (mode) {
    case 'Key': return key
    case 'ValueKey': return `${text} (${key})`
    case 'KeyValue': return `(${key}) ${text}`
    default: return text
  }
}

function wordStartsWithValue(text: unknown, lowerQuery: string) {
  return typeof text === 'string' && (!lowerQuery || text.toLocaleLowerCase().split(' ').some(word => word.startsWith(lowerQuery)))
}

const filteredSuggestionItems = computed<unknown[]>(() => {
  const filterFunction = showItemsFilter.value ?? (showAllSuggestions.value ? null : customFilterFunction.value)
  const tabular = hasTabularSuggestions.value
  const sourceItems = tabular ? suggestionRows.value : suggestionItems.value
  if (!getOwnProperty('filterSuggests') || (showAllSuggestions.value && !filterFunction))
    return sourceItems.filter(item => getItemValue(item, 'visible') !== false)
  const filterValue = keyboardSuggestionQuery.value ?? (doTypeAhead.value ? typedInValue.value : inputValue.value)
  const lowerQuery = filterFunction ? '' : filterValue.toLocaleLowerCase()
  return sourceItems.filter((item) => {
    if (getItemValue(item, 'visible') === false)
      return false
    if (filterFunction)
      return Boolean(filterFunction(filterValue, item, true))
    if (tabular) {
      const cells = getRowCells(item)
      return cells.some(cell => wordStartsWithValue(getItemValue(cell, 'text') ?? cell, lowerQuery))
        || suggestionColumns.value.some((column, index) => wordStartsWithValue(getColumnValue(item, column, index, cells), lowerQuery))
    }
    return wordStartsWithValue(getItemValue(item, 'text'), lowerQuery)
      || wordStartsWithValue(getItemValue(item, 'additionalText'), lowerQuery)
  })
})

const inputBaseProps = computed(() => {
  const inheritedProps = { ...props } as Record<string, unknown>
  delete inheritedProps._accessibilityState
  for (const name of ownPropertyNames)
    delete inheritedProps[name]
  for (const name of inputAggregationNames)
    delete inheritedProps[name]
  const type = getOwnProperty('type') as Ui5InputType
  const maxLength = Number(getOwnProperty('maxLength'))
  const autocomplete = Boolean(getOwnProperty('autocomplete'))
  const showSuggestion = Boolean(getOwnProperty('showSuggestion'))
  const showValueStateMessage = Boolean(props.showValueStateMessage)
  const hasVisibleSuggestions = suggestionsOpen.value && filteredSuggestionItems.value.length > 0
  return {
    ...inheritedProps,
    // Input#onBeforeRendering: an empty width becomes "100%".
    width: (inheritedProps.width as string | null | undefined) || '100%',
    type: inputTypeMap[type],
    maxLength: maxLength > 0 ? maxLength : undefined,
    autocomplete: showSuggestion || showValueStateMessage || !autocomplete ? 'off' : 'on',
    nativeStep: type === 'Number' ? 'any' : undefined,
    nativeReadonly: valueHelpOnly.value,
    inputAriaHaspopup: canSuggest.value ? 'dialog' as const : undefined,
    inputAriaExpanded: canSuggest.value ? hasVisibleSuggestions : undefined,
    inputAriaControls: canSuggest.value && hasVisibleSuggestions ? suggestionPopupId.value : undefined,
    inputAriaActiveDescendant: canSuggest.value && hasVisibleSuggestions && activeSuggestionIndex.value >= 0
      ? `${baseRef.value?.getId() ?? 'ui5-input'}-suggestion-${activeSuggestionIndex.value}`
      : undefined,
    inputAccessKey: (getOwnProperty('accesskey') as string) || undefined,
    inputDescription: getOwnProperty('description') as string | null,
    inputDescriptionAlign: getOwnProperty('descriptionAlign') as 'Start' | 'End',
    inputFieldWidth: getOwnProperty('fieldWidth') as string,
    updateManagedValueOnInput: Boolean(getOwnProperty('valueLiveUpdate')),
    ...(props._accessibilityState
      ? {
          inputAriaRoleDescription: props._accessibilityState.roleDescription,
          inputAriaHaspopup: props.enabled && props.editable ? props._accessibilityState.hasPopup : undefined,
          inputAriaExpanded: undefined,
          inputAriaControls: undefined,
        }
      : {}),
  }
})

const suggestionHighlightItemCount = computed<number>(() => {
  if (hasTabularSuggestions.value)
    return filteredSuggestionItems.value.length * suggestionColumns.value.length
  return filteredSuggestionItems.value.reduce<number>((count, item) => count + 1 + (getItemValue(item, 'additionalText') ? 1 : 0), 0)
})

function escapeSuggestionHtml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll('\'', '&#39;')
}

function getHighlightedSuggestionHtml(value: unknown, query = keyboardSuggestionQuery.value ?? (doTypeAhead.value ? typedInValue.value : inputValue.value)) {
  const text = value == null ? '' : String(value)
  if (!getOwnProperty('enableSuggestionsHighlighting') || !query || suggestionHighlightItemCount.value > 200)
    return escapeSuggestionHtml(text)

  const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const matches = new RegExp(escapedQuery, 'gi')
  let result = ''
  let cursor = 0
  for (const match of text.matchAll(matches)) {
    const start = match.index ?? 0
    result += `${escapeSuggestionHtml(text.slice(cursor, start))}<span class="sapMInputHighlight">${escapeSuggestionHtml(match[0])}</span>`
    cursor = start + match[0].length
  }
  return cursor ? result + escapeSuggestionHtml(text.slice(cursor)) : escapeSuggestionHtml(text)
}

function setFilterFunction(filter: unknown) {
  if (filter == null) {
    customFilterFunction.value = null
  }
  else if (typeof filter === 'function') {
    customFilterFunction.value = filter as (value: string, item: unknown, filterAdditionalText?: boolean) => boolean
  }
  else {
    throw new TypeError('Input.setFilterFunction expects a function or null')
  }
  return baseApi
}

function setRowResultFunction(result: unknown) {
  if (result == null) {
    rowResultFunction.value = null
  }
  else if (typeof result === 'function') {
    rowResultFunction.value = result as (row: unknown) => string
    const selectedRow = suggestionRows.value.find(row => getItemId(row) === selectedRowId.value)
      ?? selectedRowValue.value
    if (selectedRowId.value && selectedRow)
      setSelectionRow(selectedRow)
  }
  else {
    throw new TypeError('Input.setRowResultFunction expects a function or null')
  }
  return baseApi
}

function getSuggestionItemByKey(key: string) {
  return suggestionItems.value.find(item => String(getItemValue(item, 'key') ?? '') === key)
}

function synchronizeSelectedKey() {
  const selectedKey = String(getOwnProperty('selectedKey') ?? '')
  if (!selectedKey || hasTabularSuggestions.value)
    return

  const hasSelection = selectedItemValue.value != null || selectedRowValue.value != null
  const currentValue = baseRef.value?.getValue() ?? inputValue.value
  if (currentValue && !hasSelection)
    return

  setSelectionItem(getSuggestionItemByKey(selectedKey) ?? null)
}

function setSelectionItem(item: unknown, interactionChange = false) {
  // SAP stores selectedItem and selectedRow as independent associations. A
  // selected-item update changes the active value but leaves selectedRow intact.
  selectedItemValue.value = item ?? null
  selectedItemId.value = item == null ? null : getItemId(item)
  if (item != null) {
    const key = String(getItemValue(item, 'key') ?? '')
    if (getOwnProperty('selectedKey') !== key)
      setOwnProperty('selectedKey', key)
    inputValue.value = getDisplayText(item)
    updateInputField(inputValue.value)
    if (interactionChange)
      fireInputEvent('suggestionItemSelected', { selectedItem: item })
  }
  else {
    inputValue.value = ''
    baseRef.value?.setValue('')
    return baseApi
  }
  closeSuggestions()
  resetTypeAhead()
  return baseApi
}

function setSelectionRow(row: unknown, interactionChange = false) {
  if (row == null) {
    selectedRowValue.value = null
    selectedRowId.value = null
    return baseApi
  }
  selectedRowValue.value = row
  selectedRowId.value = getItemId(row)
  // Keep selectedItem's association; SAP's row setter only writes selectedRow.
  const validation = getOwnProperty('suggestionRowValidator') as Ui5InputProperties['suggestionRowValidator']
  const selectedItem = validation?.(row)
  const key = selectedItem ? String(getItemValue(selectedItem, 'key') ?? '') : ''
  if (getOwnProperty('selectedKey') !== key)
    setOwnProperty('selectedKey', key)
  inputValue.value = selectedItem ? getDisplayText(selectedItem) : getRowResult(row)
  updateInputField(inputValue.value)
  if (interactionChange)
    fireInputEvent('suggestionItemSelected', { selectedRow: row })
  closeSuggestions()
  resetTypeAhead()
  return baseApi
}

function scheduleSuggest(value: string) {
  cancelPendingSuggest()
  const minimumLength = Number(getOwnProperty('startSuggestion'))
  if (!canSuggest.value || value.length < minimumLength) {
    if (suggestionsOpen.value && value.length < minimumLength)
      closeSuggestions()
    return
  }
  const request = suggestRequest
  suggestTimer = setTimeout(() => {
    suggestTimer = undefined
    if (!canSuggest.value)
      return
    showAllSuggestions.value = false
    fireInputEvent('suggest', { suggestValue: value, suggestionColumns: hasTabularSuggestions.value ? baseApi : undefined })
    const openIfItems = () => {
      if (request === suggestRequest && canSuggest.value && filteredSuggestionItems.value.length) {
        baseRef.value?.closeValueStateMessage()
        suggestionsOpen.value = true
      }
    }
    openIfItems()
    // A Vue parent answers `suggest` by updating the suggestionItems prop, which only arrives on the next render.
    if (!suggestionsOpen.value)
      void nextTick(openIfItems)
  }, 300)
}

watch([canUseSuggestions, () => Boolean(getOwnProperty('showSuggestion'))], ([canUse, showsSuggestions]) => {
  if (!canUse || !showsSuggestions)
    closeSuggestions()
})

// Input#updateSuggestionItems / _refreshItemsDelayed: suggestions that arrive later (an OData read answering
// `suggest`) open the list while the user is still typing in the field.
watch(filteredSuggestionItems, (items, previous) => {
  const activeIndex = activeSuggestionIndex.value
  if (activeIndex >= 0 && items[activeIndex] !== previous[activeIndex])
    activeSuggestionIndex.value = -1
  if (!items.length || suggestionsOpen.value || !canSuggest.value)
    return
  const input = baseRef.value?.getFocusDomRef?.()
  if (typeof document === 'undefined' || !input || document.activeElement !== input)
    return
  if (String(inputValue.value ?? '').length < Number(getOwnProperty('startSuggestion')))
    return
  baseRef.value?.closeValueStateMessage()
  suggestionsOpen.value = true
})

function getTypeAheadText(item: unknown, tabular: boolean) {
  return tabular ? getRowResult(item) : String(getItemValue(item, 'text') ?? '')
}

function isSuggestionType(item: unknown, type: string) {
  if (!item || typeof item !== 'object')
    return false
  const isA = (item as { isA?: unknown }).isA
  return typeof isA === 'function' && Boolean((isA as (name: string) => boolean).call(item, type))
}

function isSelectableSuggestion(item: unknown) {
  return item != null
    && getItemValue(item, 'enabled') !== false
    && getItemValue(item, 'visible') !== false
    && !isSuggestionType(item, 'sap.ui.core.SeparatorItem')
    && !isSuggestionType(item, 'sap.m.GroupHeaderListItem')
}

function hasExactSuggestion(value: string, tabular = hasTabularSuggestions.value) {
  const lowerValue = value.toLowerCase()
  if (!tabular) {
    return suggestionItems.value.some(item => isSelectableSuggestion(item)
      && String(getItemValue(item, 'text') ?? '').toLowerCase() === lowerValue)
  }

  return suggestionRows.value.some((row) => {
    if (!isSelectableSuggestion(row))
      return false
    const firstCell = getRowCells(row)[0]
    const firstCellText = firstCell == null ? '' : String(getItemValue(firstCell, 'text') ?? firstCell)
    return firstCellText.toLowerCase() === lowerValue
  })
}

function handleTypeAhead() {
  const input = getInputDomElement()
  if (!input || !canUseSuggestions.value)
    return

  const currentValue = input.value
  const selectionStart = input.selectionStart ?? input.value.length
  typedInValue.value = input.selectionStart !== input.selectionEnd
    ? input.value.substring(0, selectionStart)
    : input.value

  if (proposedSuggestionText.value != null
    && currentValue.toLowerCase() === proposedSuggestionText.value.toLowerCase()) {
    return
  }

  proposedSuggestionText.value = null
  const tabular = hasTabularSuggestions.value
  const items = tabular ? suggestionRows.value : suggestionItems.value
  const searchValue = currentValue.toLowerCase()
  if (!searchValue || !items.length)
    return
  const isFocused = input.ownerDocument.activeElement === input
  if (!(doTypeAhead.value && isFocused) && !(backspaceOrDelete.value && hasExactSuggestion(currentValue)))
    return

  let bestMatch: string | undefined
  for (const item of items) {
    if (!isSelectableSuggestion(item))
      continue
    const text = getTypeAheadText(item, tabular)
    const lowerText = text.toLowerCase()
    if (lowerText === searchValue) {
      proposedSuggestionText.value = text
      return
    }
    if (bestMatch === undefined && lowerText.startsWith(searchValue))
      bestMatch = text
  }
  // Number and email inputs can offer a popup but cannot select an inline suffix.
  if (bestMatch === undefined || input.selectionStart === null || baseRef.value?.isComposingCharacter())
    return

  proposedSuggestionText.value = bestMatch
  const typedText = typedInValue.value
  const formattedText = bestMatch.toLowerCase().startsWith(typedText.toLowerCase())
    ? typedText.concat(bestMatch.slice(typedText.length))
    : bestMatch
  baseRef.value?.updateDomValue(formattedText)
  if (isFocused)
    input.setSelectionRange(typedText.length, formattedText.length)
}

function closeSuggestions() {
  keyboardSuggestionQuery.value = null
  cancelPendingSuggest()
  suggestionsOpen.value = false
  activeSuggestionIndex.value = -1
}

function resetTypeAhead() {
  typedInValue.value = ''
  proposedSuggestionText.value = null
}

function revertPopupSelection() {
  proposedSuggestionText.value = null
  const input = getInputDomElement()
  if (input && typedInValue.value !== input.value)
    baseRef.value?.updateDomValue(typedInValue.value)
  closeSuggestions()
}

function setInputValue(value: unknown) {
  const nextValue = value == null ? '' : String(value)
  getInputDomElement()?.setAttribute('type', inputTypeMap[getOwnProperty('type') as Ui5InputType])
  inputValue.value = nextValue
  doTypeAhead.value = false
  backspaceOrDelete.value = false
  typedInValue.value = ''
  proposedSuggestionText.value = null
  valueHelpRequested.value = false

  const selectedText = selectedItemValue.value
    ? getDisplayText(selectedItemValue.value)
    : selectedRowValue.value
      ? getRowResult(selectedRowValue.value)
      : null
  if (selectedText != null && selectedText !== nextValue) {
    selectedItemValue.value = null
    selectedItemId.value = null
    selectedRowValue.value = null
    selectedRowId.value = null
    if (getOwnProperty('selectedKey') !== '')
      setOwnProperty('selectedKey', '')
  }
  else if (selectedText == null && getOwnProperty('selectedKey') !== '') {
    // Input._onValueUpdated clears an unmatched selectedKey and both
    // associations when a new value is committed without a selected row/item.
    selectedItemValue.value = null
    selectedItemId.value = null
    selectedRowValue.value = null
    selectedRowId.value = null
    setOwnProperty('selectedKey', '')
  }

  baseRef.value?.setValue(nextValue)
  setInputDomValue(nextValue)
  setOwnProperty('effectiveShowClearIcon', Boolean(nextValue))
  return baseApi
}

function getInputDomElement() {
  return baseRef.value?.getFocusDomRef?.()
    ?? (typeof document === 'undefined' || !baseRef.value
      ? null
      : document.getElementById(`${baseRef.value.getId()}-inner`) as HTMLInputElement | null)
    ?? baseRef.value?.getDomRef()?.querySelector<HTMLInputElement>('input')
    ?? (vueInstance?.proxy?.$el instanceof HTMLElement
      ? vueInstance.proxy.$el.querySelector<HTMLInputElement>('input')
      : null)
}

function setInputDomValue(value: unknown) {
  const input = getInputDomElement()
  if (input)
    input.value = value == null ? '' : String(value)
}

function getInputDomValue() {
  return getInputDomElement()?.value
}

function getInputValue(value?: unknown) {
  return value === undefined ? getInputDomValue() || '' : String(value)
}

function updateInputField(value: unknown) {
  if (baseRef.value?.isMobileDevice() && suggestionsOpen.value)
    return updateInputFieldOnMobile(value)
  return updateInputFieldOnDesktop(value)
}

function updateInputFieldOnMobile(value: unknown) {
  const nextValue = getInputValue(value)
  setInputValue(nextValue)
  baseRef.value?.getFocusDomRef()?.select()
}

function updateInputFieldOnDesktop(value: unknown) {
  const nextValue = getInputValue(value)
  if (nextValue !== baseRef.value?.getValue() && nextValue === baseRef.value?.getLastValue())
    baseRef.value?.setValue(nextValue)
  setInputDomValue(nextValue)
  inputValue.value = nextValue
  baseRef.value?.onChange(undefined, undefined, nextValue)
}

function getInputAccessibilityInfo() {
  const info = baseRef.value?.getAccessibilityInfo()
  if (!info)
    return undefined
  return {
    ...info,
    role: '',
    description: `${info.description || ''} ${String(getOwnProperty('description') ?? '')}`.trim(),
  }
}

function getAccessKeysFocusTarget() {
  return baseRef.value?.getFocusDomRef() ?? null
}

function setAccessKeyLabelHighlight(highlight: boolean) {
  for (const label of baseRef.value?.getLabels() ?? []) {
    const labelElement = label as HTMLElement
    const textWrapper = labelElement.querySelector<HTMLElement>('.sapMLabelTextWrapper') ?? labelElement
    textWrapper.classList.toggle('sapUiAccKeysHighlighDom', highlight)
  }
}

function shouldSuggestionsOpenOnMobile(eventValue?: unknown) {
  const event = eventFromUi5(eventValue)
  const target = event?.target as HTMLElement | null | undefined
  return Boolean(
    baseRef.value?.isMobileDevice()
    && props.editable
    && props.enabled
    && getOwnProperty('showSuggestion')
    && !clearButtonPressed.value
    && target?.id !== `${baseRef.value?.getId()}-vhi`,
  )
}

function cloneInput(idSuffix?: string, _localIds?: string[], options: Record<string, unknown> = {}) {
  if (!vueInstance)
    throw new Error('The Vue component instance is unavailable for cloning.')
  const id = baseRef.value?.getId()
  const cloneId = id ? `${id}-${idSuffix || `clone-${++inputCloneSequence}`}` : undefined
  const clonedValue = inputValue.value
  return h(vueInstance.type, {
    ...vueInstance.attrs,
    ...props,
    ...propertyOverrides,
    ...options,
    id: cloneId,
    modelValue: clonedValue,
    value: clonedValue,
    suggestionItems: [...suggestionItems.value],
    suggestionColumns: [...suggestionColumns.value],
    suggestionRows: [...suggestionRows.value],
    onVnodeMounted: (vnode) => {
      if (rowResultFunction.value)
        (vnode.component?.exposed as unknown as Ui5InputPublicApi | null)?.setRowResultFunction(rowResultFunction.value)
    },
  })
}

function onKeydownApi(eventValue?: unknown) {
  const event = eventFromUi5(eventValue) as KeyboardEvent | undefined
  const key = event?.key
  const keyCode = event?.which || event?.keyCode
  const isBackspaceOrDelete = key === 'Backspace' || key === 'Delete' || keyCode === 8 || keyCode === 46
  const android = typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent)
  backspaceOrDelete.value = isBackspaceOrDelete
  doTypeAhead.value = !android && Boolean(getOwnProperty('autocomplete')) && !isBackspaceOrDelete
}

function onKeyupApi(eventValue?: unknown) {
  const event = eventFromUi5(eventValue) as KeyboardEvent | undefined
  const value = getInputDomValue() || ''
  inputValue.value = value
  if (!doTypeAhead.value && !value && getOwnProperty('showSuggestion')) {
    selectedItemValue.value = null
    selectedItemId.value = null
    selectedRowValue.value = null
    selectedRowId.value = null
    if (getOwnProperty('selectedKey') !== '')
      setOwnProperty('selectedKey', '')
  }
  else if (!doTypeAhead.value
    && value
    && event?.key !== 'ArrowDown'
    && event?.key !== 'ArrowUp'
    && event?.which !== 40
    && event?.which !== 38) {
    proposedSuggestionText.value = null
    if (suggestionsOpen.value)
      activeSuggestionIndex.value = -1
  }
  if (getOwnProperty('showClearIcon'))
    setOwnProperty('effectiveShowClearIcon', Boolean(value))
}

function onCompositionEndApi() {
  if (typeof navigator === 'undefined' || !/firefox/i.test(navigator.userAgent))
    handleTypeAhead()
}

function onSapRightApi() {
  const input = getInputDomElement()
  if (!getOwnProperty('autocomplete') || !doTypeAhead.value || !typedInValue.value || !input)
    return
  const value = input.value
  const typedValue = value.slice(0, input.selectionStart ?? value.length)
  if (typedValue === value)
    return
  typedInValue.value = typedValue
  fireInputEvent('liveChange', { value, previousValue: typedValue })
}

function updateSuggestionPopupPosition() {
  const anchor = baseRef.value?.getDomRef()
  const popup = suggestionPopupRef.value
  if (!anchor || !popup || typeof window === 'undefined')
    return

  const anchorRect = anchor.getBoundingClientRect()
  const viewport = window.visualViewport
  const viewportWidth = viewport?.width || document.documentElement.clientWidth || window.innerWidth
  const viewportHeight = viewport?.height || window.innerHeight
  const viewportLeft = viewport?.offsetLeft ?? 0
  const viewportTop = viewport?.offsetTop ?? 0
  const configuredMaxWidth = String(getOwnProperty('maxSuggestionWidth') ?? '').trim()
  const themeMaxWidth = Number.parseInt(window.getComputedStyle(anchor).getPropertyValue('--sPopoverMaxWidth'), 10) || 640
  const widthMode: SuggestionPopupWidthMode = configuredMaxWidth
    ? 'custom'
    : anchorRect.width <= themeMaxWidth && !baseRef.value?.isMobileDevice()
      ? 'default'
      : 'input'
  const maxWidth = configuredMaxWidth || `${widthMode === 'input' ? anchorRect.width : themeMaxWidth}px`
  suggestionPopupPosition.value = {
    left: suggestionPopupPosition.value.left,
    top: suggestionPopupPosition.value.top,
    anchorWidth: anchorRect.width,
    maxWidth,
    maxHeight: Math.max(1, viewportHeight - 16),
    widthMode,
    visible: suggestionPopupPosition.value.visible,
  }

  void nextTick(() => {
    if (!suggestionsOpen.value || !popup.isConnected)
      return

    const popupRect = popup.getBoundingClientRect()
    const popupWidth = popupRect.width || anchorRect.width
    const popupHeight = popup.scrollHeight || popupRect.height
    const measuredTableWidth = popup.clientWidth || popupRect.width || anchorRect.width
    if (Math.abs(suggestionTableContextWidth.value - measuredTableWidth) > 0.5)
      suggestionTableContextWidth.value = measuredTableWidth
    const roomBelow = Math.max(0, viewportTop + viewportHeight - anchorRect.bottom - 1)
    const roomAbove = Math.max(0, anchorRect.top - viewportTop - 1)
    const placeBelow = roomBelow >= Math.min(popupHeight, 160) || roomBelow >= roomAbove
    const availableHeight = placeBelow ? roomBelow : roomAbove
    const maxHeight = Math.max(1, Math.min(popupHeight || 1, availableHeight || viewportHeight - 8))
    const isRtl = window.getComputedStyle(anchor).direction === 'rtl'
    const preferredLeft = isRtl ? anchorRect.right - popupWidth : anchorRect.left
    const clampedLeft = Math.min(Math.max(viewportLeft + 1, preferredLeft), viewportLeft + Math.max(1, viewportWidth - popupWidth - 1))
    const clampedTop = placeBelow
      ? Math.min(anchorRect.bottom + 1, viewportTop + Math.max(1, viewportHeight - maxHeight - 1))
      : Math.max(viewportTop + 1, anchorRect.top - maxHeight - 1)
    const left = clampedLeft + window.scrollX
    const top = clampedTop + window.scrollY

    suggestionPopupPosition.value = { left, top, anchorWidth: anchorRect.width, maxWidth, maxHeight, widthMode, visible: true }
  })
}

function onSuggestionPointerDown(event: PointerEvent) {
  const target = event.target as Node | null
  const anchor = baseRef.value?.getDomRef()
  if (target && (anchor?.contains(target) || suggestionPopupRef.value?.contains(target)))
    return
  closeSuggestions()
}

function onSuggestionViewportChange() {
  suggestionPositionFrame ??= window.requestAnimationFrame(() => {
    suggestionPositionFrame = undefined
    updateSuggestionPopupPosition()
  })
}

function attachSuggestionListeners() {
  if (typeof document === 'undefined' || typeof window === 'undefined')
    return
  document.addEventListener('pointerdown', onSuggestionPointerDown, true)
  window.addEventListener('resize', onSuggestionViewportChange)
  window.addEventListener('scroll', onSuggestionViewportChange, true)
  window.visualViewport?.addEventListener('resize', onSuggestionViewportChange)
  window.visualViewport?.addEventListener('scroll', onSuggestionViewportChange)
  const popup = suggestionPopupRef.value
  if (popup && !suggestionPopupResizeObserver && typeof ResizeObserver !== 'undefined') {
    suggestionPopupResizeObserver = new ResizeObserver(([entry]) => {
      const width = entry?.contentRect.width ?? 0
      if (width > 0 && Math.abs(suggestionTableContextWidth.value - width) > 0.5)
        suggestionTableContextWidth.value = width
    })
    suggestionPopupResizeObserver.observe(popup)
  }
}

function detachSuggestionListeners() {
  suggestionPopupResizeObserver?.disconnect()
  suggestionPopupResizeObserver = undefined
  if (typeof document === 'undefined' || typeof window === 'undefined')
    return
  document.removeEventListener('pointerdown', onSuggestionPointerDown, true)
  window.removeEventListener('resize', onSuggestionViewportChange)
  window.removeEventListener('scroll', onSuggestionViewportChange, true)
  window.visualViewport?.removeEventListener('resize', onSuggestionViewportChange)
  window.visualViewport?.removeEventListener('scroll', onSuggestionViewportChange)
  if (suggestionPositionFrame !== undefined) {
    window.cancelAnimationFrame(suggestionPositionFrame)
    suggestionPositionFrame = undefined
  }
}

watch(
  () => [suggestionsOpen.value, filteredSuggestionItems.value.length, hasTabularSuggestions.value, suggestionColumns.value, getOwnProperty('maxSuggestionWidth')] as const,
  async ([open, itemCount], previous, onCleanup) => {
    let stale = false
    onCleanup(() => stale = true)
    await nextTick()
    if (stale)
      return
    if (open && itemCount) {
      attachSuggestionListeners()
      updateSuggestionPopupPosition()
      if (!previous?.[0])
        baseRef.value?.focus()
    }
    else {
      detachSuggestionListeners()
      suggestionPopupPosition.value = { ...suggestionPopupPosition.value, visible: false }
    }
  },
  { flush: 'post' },
)

function showItems(filter?: unknown) {
  if (!baseRef.value || !canUseSuggestions.value)
    return
  if (filter && typeof filter !== 'function')
    throw new TypeError('Input.showItems expects a filter function or a falsy value')
  showAllSuggestions.value = !filter
  showItemsFilter.value = typeof filter === 'function'
    ? filter as (value: string, item: unknown, filterAdditionalText?: boolean) => boolean
    : null
  const hasSuggestions = filteredSuggestionItems.value.length > 0
  if (hasSuggestions)
    baseRef.value?.closeValueStateMessage()
  suggestionsOpen.value = hasSuggestions
  activeSuggestionIndex.value = -1
}

function fireValueHelpRequest(fromSuggestions = false, fromKeyboard = false) {
  valueHelpRequested.value = true
  const params = { fromSuggestions, fromKeyboard, _userInputValue: inputValue.value }
  fireInputEvent('valueHelpRequest', params)
}

function onSuggestionValueHelpPress() {
  if (!showSuggestionValueHelpButton.value)
    return
  fireValueHelpRequest(true, false)
  closeSuggestions()
}

function getShowAllSuggestionsText() {
  return getUi5ObjectStatusMessage(localeLanguage.value, 'INPUT_SUGGESTIONS_SHOW_ALL')
}

function onValueHelpIconPress() {
  if (!canInteract.value)
    return
  baseRef.value?.focus()
  fireValueHelpRequest()
}

function syncValueHelpIcon() {
  if (!baseRef.value)
    return
  const visible = Boolean(getOwnProperty('showValueHelp') && props.enabled && props.editable)
  if (!valueHelpIcon.value) {
    const id = `${baseRef.value.getId()}-vhi`
    const settings: Ui5InputBaseIconSettings = {
      id,
      src: String(getOwnProperty('valueHelpIconSrc') ?? 'sap-icon://value-help'),
      useIconTooltip: false,
      alt: getUi5ObjectStatusMessage(localeLanguage.value, 'INPUT_VALUEHELP_BUTTON'),
      decorative: false,
      noTabStop: true,
      visible,
      enabled: visible,
      press: onValueHelpIconPress,
    }
    valueHelpIcon.value = baseRef.value.addEndIcon(settings)
  }
  else {
    valueHelpIcon.value.setSrc(String(getOwnProperty('valueHelpIconSrc') ?? 'sap-icon://value-help'))
    valueHelpIcon.value.setAlt(getUi5ObjectStatusMessage(localeLanguage.value, 'INPUT_VALUEHELP_BUTTON'))
    valueHelpIcon.value.setVisible(visible)
    valueHelpIcon.value.setEnabled(visible)
  }
}

onMounted(() => {
  syncValueHelpIcon()
  synchronizeSelectedKey()
})
// The language and its chunk (ui5LocaleChunkVersion) give the icon text (sap.m.Input INPUT_VALUEHELP_BUTTON).
watch(() => [getOwnProperty('showValueHelp'), getOwnProperty('valueHelpIconSrc'), props.enabled, props.editable, localeLanguage.value, ui5LocaleChunkVersion()], syncValueHelpIcon, { flush: 'post' })
onBeforeUnmount(() => {
  destructionStarted.value = true
  cancelPendingSuggest()
  detachSuggestionListeners()
  valueHelpIcon.value?.destroy()
  for (const name of [...suggestionBindings.keys()])
    unbindInputAggregation(name, true)
  pendingSuggestionBindings.clear()
})
onUnmounted(() => destructionComplete.value = true)

function onSuggestionKeydown(event: KeyboardEvent) {
  if (event.defaultPrevented || !canInteract.value || event.isComposing || event.keyCode === 229 || baseRef.value?.isComposingCharacter())
    return
  const noModifiers = !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey
  const altArrow = event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey
    && (event.key === 'ArrowDown' || event.key === 'ArrowUp')
  const valueHelpShortcut = (event.key === 'F4' && noModifiers) || altArrow
  if (valueHelpShortcut) {
    if (getOwnProperty('showValueHelp')) {
      event.preventDefault()
      event.stopPropagation()
      fireValueHelpRequest(false, true)
    }
    return
  }
  const isNavigation = suggestionNavigationKeys.has(event.key)
  if (valueHelpOnly.value || (!noModifiers && isNavigation))
    return
  const items = suggestionsOpen.value ? filteredSuggestionItems.value : []
  if (items.length) {
    if (isNavigation) {
      event.preventDefault()
      event.stopPropagation()
      keyboardSuggestionQuery.value ??= proposedSuggestionText.value !== null ? typedInValue.value : inputValue.value
      const current = activeSuggestionIndex.value
      const last = items.length - 1
      const input = getInputDomElement()
      const typedValue = keyboardSuggestionQuery.value ?? typedInValue.value
      let next = current
      switch (event.key) {
        case 'ArrowDown':
          next = Math.min(last, current + 1)
          break
        case 'ArrowUp':
          next = current - 1
          break
        case 'Home':
          next = 0
          break
        case 'End':
          next = last
          break
        case 'PageDown':
          next = Math.min(last, current + 10)
          break
        case 'PageUp':
          next = Math.max(0, current - 10)
          break
      }
      // Continue past disabled options and group headings in the direction of travel.
      const backwards = event.key === 'ArrowUp' || event.key === 'End' || event.key === 'PageUp'
      while (next >= 0 && next <= last && !isSelectableSuggestion(items[next]))
        next += backwards ? -1 : 1
      if (next >= 0 && next <= last)
        activeSuggestionIndex.value = next
      else if (event.key === 'ArrowUp')
        activeSuggestionIndex.value = -1
      const item = items[activeSuggestionIndex.value]
      if (!item) {
        baseRef.value?.updateDomValue(typedValue)
      }
      else if (input && input.selectionStart !== null) {
        const text = getTypeAheadText(item, hasTabularSuggestions.value)
        baseRef.value?.updateDomValue(text)
        input.setSelectionRange(text.startsWith(typedValue) ? typedValue.length : 0, text.length)
      }
      void nextTick(() => suggestionPopupRef.value?.querySelector<HTMLElement>(`[data-ui5-suggestion-index="${activeSuggestionIndex.value}"]`)?.scrollIntoView?.({ block: 'nearest' }))
      return
    }
    if (event.key === 'Enter' && activeSuggestionIndex.value >= 0) {
      event.preventDefault()
      onEnterApi(event)
      return
    }
    if (event.key === 'Enter')
      closeSuggestions()
    if (event.key === 'Escape') {
      event.preventDefault()
      revertPopupSelection()
      return
    }
  }
  if (event.key === 'ArrowDown' && !items.length && canSuggest.value) {
    showItems()
    if (suggestionsOpen.value)
      event.preventDefault()
    return
  }
  if (event.key === 'Enter' && !event.isComposing)
    onEnterApi(event)
}

function onInputKeydown(event: KeyboardEvent) {
  onKeydownApi(event)
  onSuggestionKeydown(event)
  if (event.key === 'ArrowRight' && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.defaultPrevented)
    onSapRightApi()
}

function onSuggestionItemClick(item: Ui5InputSuggestionItem) {
  if (!canUseSuggestions.value || !isSelectableSuggestion(item))
    return
  if (hasTabularSuggestions.value)
    setSelectionRow(item, true)
  else
    setSelectionItem(item, true)
}

const apiMethodNames: readonly string[] = [...new Set([
  '_getIsSuggestionPopupOpen',
  'getId',
  'getMetadata',
  'getProperty',
  'setProperty',
  'prop',
  'getDomRef',
  'getLayoutData',
  'setLayoutData',
  'destroyLayoutData',
  'getAggregation',
  'setAggregation',
  'addAggregation',
  'insertAggregation',
  'removeAggregation',
  'removeAllAggregation',
  'destroyAggregation',
  'indexOfAggregation',
  'updateAggregation',
  'refreshAggregation',
  'getAssociation',
  'setAssociation',
  'addAssociation',
  'removeAssociation',
  'removeAllAssociation',
  'attachEvent',
  'attachEventOnce',
  'detachEvent',
  'fireEvent',
  'allowTextSelection',
  'addStyleClass',
  'removeStyleClass',
  'toggleStyleClass',
  'hasStyleClass',
  'isFocusable',
  'data',
  'addEventDelegate',
  'removeEventDelegate',
  'getInterface',
  'getParent',
  'applySettings',
  'toString',
  'oncompositionend',
  'isDestroyStarted',
  'clone',
  'destroy',
  'findElements',
  'getBinding',
  'getBindingInfo',
  'isBound',
  'getFocusInfo',
  'applyFocusInfo',
  'getSelectedText',
  'updateDomValue',
  'isComposingCharacter',
  'preventChangeOnFocusLeave',
  'onValueRevertedByEscape',
  'onChange',
  'getChangeEventParams',
  'isMobileDevice',
  'fireChangeEvent',
  'invalidate',
  'rerender',
  'findAggregatedObjects',
  'attachBrowserEvent',
  'detachBrowserEvent',
  'getValue',
  'setValue',
  'getWidth',
  'setWidth',
  'getEnabled',
  'setEnabled',
  'useEnabledPropagator',
  'getValueState',
  'setValueState',
  'getName',
  'setName',
  'getPlaceholder',
  'setPlaceholder',
  'getEditable',
  'setEditable',
  'getValueStateText',
  'setValueStateText',
  'getFormattedValueStateText',
  'setFormattedValueStateText',
  'destroyFormattedValueStateText',
  'getShowValueStateMessage',
  'setShowValueStateMessage',
  'getTextAlign',
  'setTextAlign',
  'getTextDirection',
  'setTextDirection',
  'getRequired',
  'setRequired',
  'getAriaLabelledBy',
  'addAriaLabelledBy',
  'removeAriaLabelledBy',
  'removeAllAriaLabelledBy',
  'getAriaDescribedBy',
  'addAriaDescribedBy',
  'removeAriaDescribedBy',
  'removeAllAriaDescribedBy',
  'getFocusDomRef',
  'getVisible',
  'setVisible',
  'getBusy',
  'setBusy',
  'isBusy',
  'getBusyIndicatorDelay',
  'setBusyIndicatorDelay',
  'getBusyIndicatorSize',
  'setBusyIndicatorSize',
  'getBlocked',
  'setBlocked',
  'getTooltip_AsString',
  'getTooltip_Text',
  'setTooltip',
  'getFieldGroupIds',
  'setFieldGroupIds',
  'checkFieldGroupIds',
  'getControlsByFieldGroupId',
  'getControlsByFieldGroup',
  'triggerValidateFieldGroup',
  'getModel',
  'setModel',
  'hasModel',
  'getOwnModels',
  'bindProperty',
  'unbindProperty',
  'bindSuggestionItems',
  'unbindSuggestionItems',
  'bindAggregation',
  'unbindAggregation',
  'bindObject',
  'unbindObject',
  'bindElement',
  'unbindElement',
  'getObjectBinding',
  'getElementBinding',
  'getBindingContext',
  'getBindingContextPath',
  'setBindingContext',
  ...([
    'getOriginInfo',
    'isDestroyed',
    'onBeforeRendering',
    'onAfterRendering',
    'exit',
    'isA',
    'placeAt',
    'focus',
    'getTooltip',
    'destroyTooltip',
    'getCustomData',
    'addCustomData',
    'insertCustomData',
    'removeCustomData',
    'removeAllCustomData',
    'indexOfCustomData',
    'destroyCustomData',
    'getDependents',
    'addDependent',
    'insertDependent',
    'removeDependent',
    'removeAllDependents',
    'indexOfDependent',
    'destroyDependents',
    'getDragDropConfig',
    'addDragDropConfig',
    'insertDragDropConfig',
    'removeDragDropConfig',
    'removeAllDragDropConfig',
    'indexOfDragDropConfig',
    'destroyDragDropConfig',
    'getFieldHelpDisplay',
    'setFieldHelpDisplay',
    'bindContext',
    'unbindContext',
    'getLabels',
    '_calculateIconsSpace',
    'addBeginIcon',
    'addEndIcon',
    'getIdForLabel',
    'hasLabelableHTMLElement',
    'setPreferUserInteraction',
    'getLastValue',
    'setLastValue',
    'getDomRefForValueStateMessage',
    'getPopupAnchorDomRef',
    'getValueStateLinksForAcc',
    'getValueStateLinksShortcutsId',
    'getValueStateLinksShortcutsTextAcc',
    'areHotKeysPressed',
    'getErrorMessageAnnouncementState',
    'setErrorMessageAnnouncementState',
    'getLastValueStateText',
    'setLastValueStateText',
    'shouldValueStateMessageBeOpened',
    'openValueStateMessage',
    'closeValueStateMessage',
    'getFormFormattedValue',
    'getFormValueProperty',
    'getFormObservingProperties',
    'getFormRenderAsControl',
    'getValueStateMessageId',
    'getValueDescriptionInfo',
    'getAccessibilityInfo',
    'blur',
    'selectText',
  ] as const),
  ...ui5InputMetadata.getAllPublicMethods(),
  'getAccessKeysFocusTarget',
  'onAccKeysHighlightStart',
  'onAccKeysHighlightEnd',
])]

baseApi = Object.fromEntries(apiMethodNames.map((name) => {
  return [name, (...args: unknown[]) => {
    if (name === 'getMetadata')
      return ui5InputMetadata
    if (name === 'isDestroyStarted')
      return destructionStarted.value
    if (name === 'isDestroyed')
      return destructionComplete.value
    if (name === 'destroy') {
      if (destructionStarted.value)
        return undefined
      destructionStarted.value = true
      const result = baseRef.value?.destroy(...args as Parameters<Ui5InputBasePublicApi['destroy']>)
      destructionComplete.value = true
      return result
    }
    if (name === 'isA')
      return ui5InputMetadata.isA(args[0] as string | string[])
    if (name === 'toString')
      return `Element ${ui5InputMetadata.getName()}#${baseApi.getId()}`
    if (name === 'getProperty') {
      const propertyName = String(args[0] ?? '')
      return ownPropertyNames.has(propertyName) ? getOwnProperty(propertyName) : baseRef.value?.getProperty(propertyName)
    }
    if (name === 'setProperty') {
      const propertyName = String(args[0] ?? '')
      if (ownPropertyNames.has(propertyName))
        return setOwnProperty(propertyName, args[1])
      const result = baseRef.value?.setProperty(propertyName, args[1])
      return result && typeof result === 'object' && 'getId' in result ? baseApi : result ?? baseApi
    }
    if (name === 'bindAggregation')
      return bindInputAggregation(String(args[0] ?? ''), args[1] as Ui5BindingInput, args[2])
    if (name === 'bindSuggestionItems' || name === 'bindSuggestionColumns' || name === 'bindSuggestionRows') {
      const aggregationName = name === 'bindSuggestionItems' ? 'suggestionItems' : name === 'bindSuggestionColumns' ? 'suggestionColumns' : 'suggestionRows'
      return bindInputAggregation(aggregationName, args[0] as Ui5BindingInput, args[1])
    }
    if (name === 'setModel')
      return setInputModel(args[0], args[1] as string | undefined)
    if (name === 'unbindAggregation') {
      const aggregationName = String(args[0] ?? '')
      if (inputAggregationNames.has(aggregationName))
        return unbindInputAggregation(aggregationName, Boolean(args[1]))
    }
    if (name === 'unbindSuggestionItems' || name === 'unbindSuggestionColumns' || name === 'unbindSuggestionRows') {
      const aggregationName = name === 'unbindSuggestionItems' ? 'suggestionItems' : name === 'unbindSuggestionColumns' ? 'suggestionColumns' : 'suggestionRows'
      return unbindInputAggregation(aggregationName, Boolean(args[0]))
    }
    if (name === 'getBinding') {
      const aggregationName = String(args[0] ?? '')
      if (suggestionBindings.has(aggregationName))
        return suggestionBindings.get(aggregationName)?.binding
      if (pendingSuggestionBindings.has(aggregationName))
        return undefined
    }
    if (name === 'getBindingInfo') {
      const aggregationName = String(args[0] ?? '')
      if (suggestionBindings.has(aggregationName))
        return { ...suggestionBindings.get(aggregationName)!.info }
      if (pendingSuggestionBindings.has(aggregationName))
        return { ...pendingSuggestionBindings.get(aggregationName)!.info }
    }
    if (name === 'isBound') {
      const aggregationName = String(args[0] ?? '')
      return aggregationName
        ? suggestionBindings.has(aggregationName) || pendingSuggestionBindings.has(aggregationName) || baseRef.value?.isBound(aggregationName)
        : suggestionBindings.size > 0 || pendingSuggestionBindings.size > 0 || baseRef.value?.isBound()
    }
    const inputEventMethod = /^(attach|detach|fire)(LiveChange|ValueHelpRequest|Suggest|SuggestionItemSelected|Submit)$/.exec(name)
    if (inputEventMethod) {
      const eventName = `${inputEventMethod[2]![0]!.toLowerCase()}${inputEventMethod[2]!.slice(1)}`
      if (inputEventMethod[1] === 'fire')
        return fireInputEvent(eventName, (args[0] ?? {}) as Record<string, unknown>)
      const methodName = inputEventMethod[1] === 'attach' ? 'attachEvent' : 'detachEvent'
      const api = baseRef.value as unknown as Record<string, (...methodArgs: unknown[]) => unknown> | undefined
      return api?.[methodName]?.(eventName, ...args) ?? baseApi
    }
    if (name === 'fireEvent' && inputEventNames.has(String(args[0] ?? '')))
      return fireInputEvent(String(args[0]), (args[1] ?? {}) as Record<string, unknown>)
    if (name === 'setValue')
      return setInputValue(args[0])
    if (name === 'getValue')
      return getInputDomValue() ?? baseRef.value?.getValue() ?? inputValue.value
    if (name === 'getFormFormattedValue') {
      const value = getInputDomValue() ?? baseRef.value?.getValue() ?? inputValue.value
      const description = getOwnProperty('description') as string | null
      return value && description ? `${value} ${description}` : description || value
    }
    if (name === 'getFormObservingProperties')
      return ['value', 'description'] as const
    if (name === 'setDOMValue')
      return setInputDomValue(args[0])
    if (name === 'getDOMValue')
      return getInputDomValue()
    if (name === '_getIsSuggestionPopupOpen')
      return suggestionsOpen.value
    if (name === '_getInputValue')
      return getInputValue(args[0])
    if (name === 'updateInputField')
      return updateInputField(args[0])
    if (name === 'updateInputFieldOnMobile')
      return updateInputFieldOnMobile(args[0])
    if (name === 'updateInputFieldOnDesktop')
      return updateInputFieldOnDesktop(args[0])
    if (name === 'getAccessibilityInfo')
      return getInputAccessibilityInfo()
    if (name === 'getValueStateLinksForAcc' && suggestionsOpen.value)
      return [...(suggestionPopupRef.value?.querySelectorAll('.sapMValueStateHeaderText a') ?? [])]
    if (name === 'getAccessKeysFocusTarget')
      return getAccessKeysFocusTarget()
    if (name === 'onAccKeysHighlightStart')
      return setAccessKeyLabelHighlight(true)
    if (name === 'onAccKeysHighlightEnd')
      return setAccessKeyLabelHighlight(false)
    if (name === 'preventChangeOnFocusLeave')
      return Boolean(baseRef.value?.preventChangeOnFocusLeave(args[0] as FocusEvent | undefined) || valueHelpRequested.value)
    if (name === 'shouldSuggetionsPopoverOpenOnMobile')
      return shouldSuggestionsOpenOnMobile(args[0])
    if (name === 'isValueHelpOnlyOpener')
      return true
    if (name === 'clone')
      return cloneInput(args[0] as string | undefined, args[1] as string[] | undefined, args[2] as Record<string, unknown> | undefined)
    if (name === 'prop') {
      const propertyName = String(args[0] ?? '')
      return args.length > 1 ? prop(propertyName, args[1]) : prop(propertyName)
    }
    if (name === 'getAggregation')
      return getInputAggregation(String(args[0] ?? ''), args[1])
    if (name === 'setAggregation') {
      const aggregationName = String(args[0] ?? '')
      if (inputAggregationNames.has(aggregationName)) {
        const aggregation = ui5InputMetadata.getAggregation(aggregationName)
        if (aggregation?.multiple) {
          throw new Error(`Aggregation '${aggregationName}' of Element sap.m.Input#${baseRef.value?.getId()} used with wrong cardinality (declared as 0..n)`)
        }
        setInputAggregation(aggregationName, args[1])
        return baseApi
      }
      return baseRef.value?.setAggregation(aggregationName, args[1]) ?? baseApi
    }
    if (name === 'addAggregation' || name === 'insertAggregation') {
      const aggregationName = String(args[0] ?? '')
      if (inputAggregationNames.has(aggregationName))
        return addInputAggregation(aggregationName, name === 'addAggregation' ? args[1] : args[1], name === 'insertAggregation' ? Number(args[2]) : undefined)
    }
    if (name === 'removeAggregation') {
      const aggregationName = String(args[0] ?? '')
      if (inputAggregationNames.has(aggregationName))
        return removeInputAggregation(aggregationName, args[1])
    }
    if (name === 'removeAllAggregation') {
      const aggregationName = String(args[0] ?? '')
      if (inputAggregationNames.has(aggregationName))
        return removeAllInputAggregation(aggregationName)
    }
    if (name === 'destroyAggregation') {
      const aggregationName = String(args[0] ?? '')
      if (inputAggregationNames.has(aggregationName))
        return destroyInputAggregation(aggregationName)
    }
    if (name === 'indexOfAggregation') {
      const aggregationName = String(args[0] ?? '')
      if (inputAggregationNames.has(aggregationName))
        return indexOfInputAggregation(aggregationName, args[1])
    }
    if (name === 'getAssociation') {
      const associationName = String(args[0] ?? '')
      if (associationName === 'selectedItem')
        return selectedItemId.value ?? args[1] ?? null
      if (associationName === 'selectedRow')
        return selectedRowId.value ?? args[1] ?? null
    }
    if (name === 'setAssociation') {
      const associationName = String(args[0] ?? '')
      if (associationName === 'selectedItem') {
        const value = args[1]
        const managedObject = value && typeof value === 'object' && 'getId' in value && typeof value.getId === 'function'
        if (value != null && typeof value !== 'string' && !managedObject)
          return baseApi
        selectedItemId.value = value == null ? null : typeof value === 'string' ? value : String((value as { getId: () => string }).getId())
        return baseApi
      }
      if (associationName === 'selectedRow') {
        const value = args[1]
        const managedObject = value && typeof value === 'object' && 'getId' in value && typeof value.getId === 'function'
        if (value != null && typeof value !== 'string' && !managedObject)
          return baseApi
        selectedRowId.value = value == null ? null : typeof value === 'string' ? value : String((value as { getId: () => string }).getId())
        return baseApi
      }
    }
    if (name === 'setSelectedKey') {
      const key = String(normalizeInputProperty('selectedKey', args[0]) ?? '')
      if (getOwnProperty('selectedKey') !== key)
        setOwnProperty('selectedKey', key)
      if (hasTabularSuggestions.value)
        return baseApi
      return setSelectionItem(key ? getSuggestionItemByKey(key) ?? null : null)
    }
    if (name === 'getSuggestionItemByKey')
      return typeof args[0] === 'string' ? getSuggestionItemByKey(args[0]) : undefined
    if (name === 'setFilterFunction')
      return setFilterFunction(args[0])
    if (name === 'setRowResultFunction')
      return setRowResultFunction(args[0])
    if (name === 'closeSuggestions') {
      closeSuggestions()
      return undefined
    }
    if (name === 'cancelPendingSuggest') {
      cancelPendingSuggest()
      return undefined
    }
    if (name === 'updateSuggestionItems')
      return updateSuggestionAggregation('suggestionItems')
    if (name === 'updateSuggestionRows')
      return updateSuggestionAggregation('suggestionRows')
    if (name === 'oninput')
      return onInputApi(args[0])
    if (name === 'oncompositionend')
      return onCompositionEndApi()
    if (name === 'onchange')
      return onChangeApi(args[0])
    if (name === 'onfocusin')
      return onFocusInApi(args[0])
    if (name === 'onmousedown')
      return onMouseDownApi(args[0])
    if (name === 'onsapenter')
      return onEnterApi(args[0])
    if (name === 'onsapescape') {
      if (suggestionsOpen.value)
        revertPopupSelection()
      else
        dispatchSuggestionKey(args[0], 'Escape')
      return undefined
    }
    if (name === 'onsapfocusleave')
      return onFocusLeaveApi(args[0])
    if (name === 'onkeydown')
      return onKeydownApi(args[0])
    if (name === 'onkeyup')
      return onKeyupApi(args[0])
    if (name === 'onsapright')
      return onSapRightApi()
    if (name === 'ontap')
      return onTapApi(args[0])
    if (name === 'showItems') {
      showItems(args[0])
      return undefined
    }
    const suggestionAggregationMethod = /^(get|add|insert|remove|removeAll|destroy|indexOf)(SuggestionItems|SuggestionColumns|SuggestionRows|SuggestionItem|SuggestionColumn|SuggestionRow)$/.exec(name)
    if (suggestionAggregationMethod) {
      const operation = suggestionAggregationMethod[1]!
      const suffix = suggestionAggregationMethod[2]!
      const aggregationName = suffix === 'SuggestionItems' || suffix === 'SuggestionItem' ? 'suggestionItems' : suffix === 'SuggestionColumns' || suffix === 'SuggestionColumn' ? 'suggestionColumns' : 'suggestionRows'
      if (operation === 'get')
        return getInputAggregation(aggregationName)
      if (operation === 'add')
        return addInputAggregation(aggregationName, args[0])
      if (operation === 'insert')
        return addInputAggregation(aggregationName, args[0], Number(args[1]))
      if (operation === 'remove')
        return removeInputAggregation(aggregationName, args[0])
      if (operation === 'removeAll')
        return removeAllInputAggregation(aggregationName)
      if (operation === 'destroy')
        return destroyInputAggregation(aggregationName)
      if (operation === 'indexOf')
        return indexOfInputAggregation(aggregationName, args[0])
    }
    const propertyAccessor = /^(get|set)([A-Z].+)$/.exec(name)
    if (propertyAccessor) {
      const propertyName = `${propertyAccessor[2]![0]!.toLowerCase()}${propertyAccessor[2]!.slice(1)}`
      if (ownPropertyNames.has(propertyName))
        return propertyAccessor[1] === 'get' ? getOwnProperty(propertyName) : setOwnProperty(propertyName, args[0])
    }
    if (name === 'getSelectedItem')
      return selectedItemId.value
    if (name === 'setSelectedItem') {
      if (args[0] === null)
        return setSelectionItem(null)
      const id = associationId(args[0])
      const item = args[0] && typeof args[0] === 'object'
        ? args[0]
        : suggestionItems.value.find(candidate => associationId(candidate) === id)
      return item == null ? baseApi : setSelectionItem(item)
    }
    if (name === 'getSelectedRow')
      return selectedRowId.value
    if (name === 'setSelectedRow') {
      if (args[0] === null)
        return setSelectionRow(null)
      const id = associationId(args[0])
      const row = args[0] && typeof args[0] === 'object'
        ? args[0]
        : suggestionRows.value.find(candidate => associationId(candidate) === id)
      return row == null ? baseApi : setSelectionRow(row)
    }
    const method = (baseRef.value as unknown as Record<string, unknown> | undefined)?.[name]
    if (typeof method !== 'function')
      return undefined
    const result = (method as (...methodArgs: unknown[]) => unknown)(...args)
    return result && typeof result === 'object' && 'getId' in result && 'getMetadata' in result ? baseApi : result
  }]
})) as unknown as Ui5InputPublicApi
baseApi.getParent = () => vueInstance?.parent?.exposed ?? null
defineExpose<Ui5InputPublicApi>(withUi5ControlBase(baseApi, ui5InputMetadata, { instance: getCurrentInstance() }))

function forwardModelValue(value: string) {
  emit('update:modelValue', value)
}
function forwardValue(value: string) {
  emit('update:value', value)
}
function forwardInput(value: string, event: Event) {
  if (Reflect.get(event, '_sapui_invalid') === true) {
    emit('input', value, event)
    return
  }
  const previousValue = inputValue.value
  keyboardSuggestionQuery.value = null
  activeSuggestionIndex.value = -1
  inputValue.value = value
  valueHelpRequested.value = false
  showAllSuggestions.value = false
  showItemsFilter.value = null
  if (selectedItemValue.value && getDisplayText(selectedItemValue.value) !== value) {
    selectedItemValue.value = null
    selectedItemId.value = null
    selectedRowValue.value = null
    selectedRowId.value = null
    if (getOwnProperty('selectedKey') !== '')
      setOwnProperty('selectedKey', '')
  }
  emit('input', value, event)
  fireInputEvent('liveChange', { value, ...(previousValue !== value ? { previousValue } : {}) })
  scheduleSuggest(value)
  handleTypeAhead()
}
function forwardValueRevertedByEscape(value: string, previousValue: string) {
  emit('liveChange', { value, escPressed: true, previousValue })
}
function forwardChange(value: string, event: Event) {
  inputValue.value = value
  emit('change', value, event)
}
function forwardFocus(event: FocusEvent) {
  baseRef.value?.addStyleClass('sapMInputFocused')
  emit('focus', event)
  if (getOwnProperty('showSuggestion') && Number(getOwnProperty('startSuggestion')) === 0 && !inputValue.value)
    scheduleSuggest('')
}
function forwardBlur(event: FocusEvent) {
  valueHelpRequested.value = false
  const nextTarget = event.relatedTarget as Node | null
  if (!nextTarget || !baseRef.value?.getDomRef()?.contains(nextTarget))
    baseRef.value?.removeStyleClass('sapMInputFocused')
  emit('blur', event)
  closeSuggestions()
}
function forwardFocusfail(event: Ui5FocusFailEvent) {
  emit('focusfail', { ...event, srcControl: baseApi } as unknown as Ui5FocusFailEvent)
}
function forwardPropertyChange(property: Ui5InputBaseProperty, value: unknown) {
  emit('propertyChange', property, value)
}
function forwardValidateFieldGroup(fieldGroupIds: string[]) {
  emit('validateFieldGroup', fieldGroupIds)
}
function onInputTap(eventValue?: unknown) {
  const event = eventFromUi5(eventValue)
  const target = event?.target as HTMLElement | null | undefined
  clearButtonPressed.value = Boolean(target?.id.endsWith('-clear') || target?.closest('[data-ui5-clear-icon]'))
  if (getOwnProperty('valueHelpOnly') && getOwnProperty('showValueHelp') && props.enabled && props.editable)
    fireValueHelpRequest(false, false)
  if (shouldSuggestionsOpenOnMobile(eventValue))
    showItems()
  clearButtonPressed.value = false
}

function cancelPendingSuggest() {
  suggestRequest++
  if (suggestTimer !== undefined)
    clearTimeout(suggestTimer)
  suggestTimer = undefined
}

function updateSuggestionAggregation(name: 'suggestionItems' | 'suggestionRows') {
  const state = suggestionBindings.get(name)
  if (state) {
    const formatter = typeof state.info.formatter === 'function'
      ? state.info.formatter as (value: unknown) => unknown
      : undefined
    publishBoundSuggestionContexts(name, getBoundSuggestionContexts(state.binding), formatter)
  }
  const currentValue = getInputDomValue() ?? inputValue.value
  if (suggestionsOpen.value && hasExactSuggestion(currentValue))
    handleTypeAhead()
  if (!filteredSuggestionItems.value.length)
    closeSuggestions()
  else if (suggestionsOpen.value)
    updateSuggestionPopupPosition()
  return baseApi
}

function eventFromUi5(value: unknown): Event | undefined {
  if (!value || typeof value !== 'object')
    return undefined
  const candidate = value as { originalEvent?: unknown }
  const event = candidate.originalEvent && typeof candidate.originalEvent === 'object'
    ? candidate.originalEvent
    : value
  return typeof (event as { preventDefault?: unknown }).preventDefault === 'function'
    ? event as Event
    : undefined
}

function onInputApi(eventValue?: unknown) {
  const event = eventFromUi5(eventValue)
  if (event && Reflect.get(event, '_sapui_invalid') === true)
    return
  const target = event?.target as HTMLInputElement | null | undefined
  const value = typeof target?.value === 'string' ? target.value : baseRef.value?.getValue()
  if (typeof value !== 'string')
    return
  valueHelpRequested.value = false
  if (getOwnProperty('valueLiveUpdate'))
    baseRef.value?.setValue(value)
  forwardInput(value, event ?? new Event('input'))
}

function onChangeApi(eventValue?: unknown) {
  if (getOwnProperty('showValueHelp') || getOwnProperty('showSuggestion') || getOwnProperty('effectiveShowClearIcon'))
    return
  baseRef.value?.onChange(eventFromUi5(eventValue))
}

function onFocusInApi(eventValue?: unknown) {
  baseRef.value?.addStyleClass('sapMInputFocused')
  const event = eventFromUi5(eventValue)
  if (event)
    forwardFocus(event as FocusEvent)
  else if (getOwnProperty('showSuggestion') && Number(getOwnProperty('startSuggestion')) === 0 && !inputValue.value)
    scheduleSuggest('')
}

function dispatchSuggestionKey(eventValue: unknown, fallbackKey: 'Enter' | 'Escape') {
  const input = baseRef.value?.getFocusDomRef()
  if (!input || typeof KeyboardEvent === 'undefined')
    return
  const source = eventFromUi5(eventValue) as KeyboardEvent | undefined
  const event = new KeyboardEvent('keydown', {
    key: source?.key || fallbackKey,
    bubbles: true,
    cancelable: true,
    composed: true,
    altKey: source?.altKey,
    ctrlKey: source?.ctrlKey,
    metaKey: source?.metaKey,
    shiftKey: source?.shiftKey,
    isComposing: source?.isComposing,
  })
  onSuggestionKeydown(event)
  if (!event.defaultPrevented && event.key === 'Enter') {
    baseRef.value?.onChange(event)
  }
  else if (!event.defaultPrevented && event.key === 'Escape') {
    const value = input.value ?? ''
    const lastValue = baseRef.value?.getLastValue() ?? ''
    if (value !== lastValue) {
      event.preventDefault()
      baseRef.value?.setValue(lastValue)
      baseRef.value?.onValueRevertedByEscape(lastValue, value)
    }
  }
}

function onEnterApi(eventValue?: unknown) {
  const event = eventFromUi5(eventValue) as (KeyboardEvent & { _sapui_invalid?: boolean }) | undefined
  if (!canUseSuggestions.value || event?._sapui_invalid || event?.isComposing || event?.keyCode === 229 || baseRef.value?.isComposingCharacter())
    return
  cancelPendingSuggest()
  const activeIndex = activeSuggestionIndex.value
  let selectedValue: string | undefined
  if (suggestionsOpen.value && activeIndex >= 0) {
    const selected = filteredSuggestionItems.value[activeIndex]
    if (isSelectableSuggestion(selected)) {
      if (hasTabularSuggestions.value)
        setSelectionRow(selected, true)
      else
        setSelectionItem(selected, true)
      selectedValue = inputValue.value
    }
  }
  else if (suggestionsOpen.value) {
    closeSuggestions()
  }

  baseRef.value?.onChange(event, undefined, selectedValue)
  fireInputEvent('submit', { value: baseRef.value?.getValue() ?? inputValue.value })
}

function onMouseDownApi(eventValue?: unknown) {
  if (suggestionsOpen.value)
    eventFromUi5(eventValue)?.stopPropagation()
}

function onFocusLeaveApi(eventValue?: unknown) {
  const event = eventFromUi5(eventValue) as FocusEvent | undefined
  const target = event?.relatedTarget as Node | null | undefined
  if (target && (baseRef.value?.getDomRef()?.contains(target) || suggestionPopupRef.value?.contains(target)))
    return
  const activeSuggestion = suggestionsOpen.value ? filteredSuggestionItems.value[activeSuggestionIndex.value] : undefined
  const proposedText = proposedSuggestionText.value
  const isMobile = baseRef.value?.isMobileDevice() ?? false
  closeSuggestions()
  if (!baseApi.preventChangeOnFocusLeave(event))
    baseRef.value?.onChange(event)
  valueHelpRequested.value = false
  if (isSelectableSuggestion(activeSuggestion) && canUseSuggestions.value && !isMobile) {
    if (hasTabularSuggestions.value)
      setSelectionRow(activeSuggestion, true)
    else
      setSelectionItem(activeSuggestion, true)
    return
  }
  if (!proposedText || !canUseSuggestions.value || isMobile || hasTabularSuggestions.value)
    return

  const proposedItem = suggestionItems.value.find(item => isSelectableSuggestion(item) && getDisplayText(item) === proposedText)
  if (proposedItem) {
    setSelectionItem(proposedItem, true)
    baseRef.value?.selectText(0, 0)
  }
}

function onTapApi(eventValue?: unknown) {
  baseRef.value?.openValueStateMessage()
  onInputTap(eventValue)
}
</script>

<template>
  <Ui5InputBase
    ref="baseRef"
    v-bind="{ ...$attrs, ...inputBaseProps }"
    class="sapMInput"
    @update:model-value="forwardModelValue"
    @update:value="forwardValue"
    @input="forwardInput"
    @value-reverted-by-escape="forwardValueRevertedByEscape"
    @change="forwardChange"
    @focus="forwardFocus"
    @blur="forwardBlur"
    @focusfail="forwardFocusfail"
    @property-change="forwardPropertyChange"
    @validate-field-group="forwardValidateFieldGroup"
    @keydown="onInputKeydown"
    @keyup="onKeyupApi"
    @compositionend="onCompositionEndApi"
    @tap="onInputTap"
  >
    <template v-if="$slots.beginIcon" #beginIcon>
      <slot name="beginIcon" />
    </template>
    <template v-if="$slots.beforeInput" #beforeInput>
      <slot name="beforeInput" />
    </template>
    <template v-if="$slots.endIcon" #endIcon>
      <slot name="endIcon" />
    </template>
    <template v-if="$slots.formattedValueStateText" #formattedValueStateText>
      <slot name="formattedValueStateText" />
    </template>
    <template #overlay>
      <Teleport to="body">
        <div
          v-if="suggestionsOpen && filteredSuggestionItems.length"
          :id="suggestionPopupId"
          ref="suggestionPopupRef"
          class="sapMPopover sapMPopoverWithBar sapMPopoverWithoutSubHeader sapMPopup-CTX sapUiShd sapUiSmallMarginEnd sapMSuggestionsPopover sapMSuggestionsPopoverValueState sapUiNoContentPadding ui5-input-suggestions"
          :class="[suggestionPopupValueStateClass, {
            'sapMPopoverWithFooter': showSuggestionValueHelpButton,
            'sapMPopoverWithoutFooter': !showSuggestionValueHelpButton,
            'ui5-input-suggestions--list': !hasTabularSuggestions,
            'sapMSuggestionPopoverDefaultWidth': suggestionPopupPosition.widthMode === 'default',
            'sapMSuggestionPopoverInputWidth': suggestionPopupPosition.widthMode === 'input',
          }]"
          :style="suggestionPopupStyle"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="suggestionPopupLabelId"
          @mousedown.prevent
          @wheel.stop
          @touchmove.stop
        >
          <span :id="suggestionPopupLabelId" class="sapUiInvisibleText" aria-hidden="true">{{ suggestionPopupLabel }}</span>
          <div class="sapMPopoverWrapper">
            <header class="sapMPopoverHeader" :role="suggestionPopupValueStateVisible ? undefined : 'presentation'">
              <div class="sapMValueStateHeaderRoot" :class="`sapMValueStateHeader${suggestionPopupHeaderValueState}`">
                <span class="sapMValueStateHeaderText">
                  <div v-if="$slots.formattedValueStateText" class="sapMFT"><slot name="formattedValueStateText" /></div>
                  <template v-else>{{ suggestionPopupValueStateText }}</template>
                </span>
              </div>
            </header>
            <div class="sapMPopoverCont sapUiScrollDelegate">
              <div class="sapMPopoverScroll">
                <div v-if="!hasTabularSuggestions" :id="suggestionListId" class="sapMList sapMListBGSolid" :class="{ sapMListFocus: activeSuggestionIndex >= 0 }" data-sap-ui-fastnavgroup="true" style="width: 100%">
                  <div :id="`${suggestionListId}-before`" role="none" tabindex="-1" class="sapMListDummyArea" />
                  <ul :id="`${suggestionListId}-listUl`" class="sapMListItems sapMListUl sapMListShowSeparatorsNone sapMListModeSingleSelectMaster" role="listbox" aria-multiselectable="false" tabindex="0">
                    <li
                      v-for="(item, index) in filteredSuggestionItems"
                      :id="`${baseRef?.getId() ?? 'ui5-input'}-suggestion-${index}`"
                      :key="getItemId(item) || `${getItemValue(item, 'key')}-${index}`"
                      :data-ui5-suggestion-index="index"
                      tabindex="-1"
                      class="sapMLIB sapMLIB-CTX sapMLIBShowSeparator sapMLIBTypeActive sapMLIBActionable sapMLIBHoverable sapMLIBFocusable sapMSLI sapMSLIWrapping"
                      :class="{ sapMLIBSelected: activeSuggestionIndex === index, sapMLIBFocused: activeSuggestionIndex === index, sapMLIBDisabled: getItemValue(item, 'enabled') === false }"
                      role="option"
                      :aria-selected="activeSuggestionIndex === index"
                      :aria-setsize="filteredSuggestionItems.length"
                      :aria-posinset="index + 1"
                      :aria-disabled="getItemValue(item, 'enabled') === false || undefined"
                      @click="onSuggestionItemClick(item as Ui5InputSuggestionItem)"
                    >
                      <div class="sapMLIBContent">
                        <div class="sapMSLIDiv sapMSLIInfoMiddle">
                          <div class="sapMSLITitleOnly">
                            <span :id="`${baseRef?.getId() ?? 'ui5-input'}-suggestion-${index}-titleText`" aria-live="polite" v-html="getHighlightedSuggestionHtml(getDisplayText(item))" />
                            <div v-if="getItemValue(item, 'additionalText')" class="sapMSLIInfo">
                              <div class="sapMObjStatus sapMObjStatusNone">
                                <span class="sapMObjStatusWrapper"><span class="sapMObjStatusText" dir="ltr" v-html="getHighlightedSuggestionHtml(getItemValue(item, 'additionalText'))" /></span>
                                <span class="sapUiPseudoInvisibleText">{{ objectStatusDescription }}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </li>
                  </ul>
                  <div :id="`${suggestionListId}-after`" role="none" tabindex="0" class="sapMListDummyArea sapMListDummyAreaSticky" />
                </div>
                <div v-else :id="suggestionTableId" class="sapMList sapMListBGTranslucent sapMSticky sapMSticky4 sapMListTblCnt" :class="{ sapMListFocus: activeSuggestionIndex >= 0 }" data-sap-ui-fastnavgroup="true" data-sap-ui-pasteregion="true" style="width: 100%">
                  <div :id="`${suggestionTableId}-before`" role="none" tabindex="-1" class="sapMListDummyArea" />
                  <table :id="`${suggestionTableId}-listUl`" class="sapMListTbl sapMListUl sapMListShowSeparatorsInner sapMListModeSingleSelectMaster" role="grid" aria-multiselectable="false" :aria-roledescription="suggestionTableRoleDescription" tabindex="0" :aria-colcount="suggestionColumns.length" :aria-rowcount="filteredSuggestionItems.length + 1">
                    <thead class="sapMTableTHead">
                      <tr :id="`${suggestionTableId}-tblHeader`" role="row" tabindex="-1" aria-rowindex="1" class="sapMListTblRow sapMListTblHeader sapMLIBFocusable sapMTableRowCustomFocus">
                        <th :id="`${suggestionTableId}-tblHeadHighlight`" role="none" class="sapMTableTH sapMListTblHighlightCol" />
                        <th
                          v-for="column in visibleSuggestionColumns"
                          :id="String((column.source as Record<string, unknown>).id ?? `${suggestionTableId}-column${column.index}`)"
                          :key="column.index"
                          class="sapMListTblCell sapMTblCellFocusable sapMTableTH sapMListTblHeaderCell"
                          :data-sap-ui-column="(column.source as Record<string, unknown>).id"
                          :aria-colindex="column.index + 1"
                          tabindex="-1"
                          :style="column.width ? { width: column.width } : undefined"
                          role="columnheader"
                        >
                          <div class="sapMColumnHeader" style="justify-content: flex-start; text-align: left">
                            <span class="sapMLabel sapMLabelMaxWidth sapMColumnHeaderContent" style="text-align: left">
                              <div class="sapMLabelInner" style="justify-content: flex-start">
                                <span class="sapMLabelTextWrapper"><bdi class="sapUiSelectable">{{ column.label }}</bdi></span>
                                <span class="sapMLabelColonAndRequired" data-colon=":" aria-hidden="true" />
                              </div>
                            </span>
                          </div>
                        </th>
                        <th :id="`${suggestionTableId}-tblHeadNavigated`" role="none" class="sapMTableTH sapMListTblNavigatedCol" />
                      </tr>
                    </thead>
                    <tbody :id="`${suggestionTableId}-tblBody`" class="sapMListItems sapMTableTBody" :class="{ sapMListTblHasPopin: hasSuggestionPopin }">
                      <template v-for="(row, rowIndex) in filteredSuggestionItems" :key="getItemId(row) || `row-${rowIndex}`">
                        <tr
                          :id="`${baseRef?.getId() ?? 'ui5-input'}-suggestion-${rowIndex}`"
                          :data-ui5-suggestion-index="rowIndex"
                          tabindex="-1"
                          class="sapMLIB sapMLIB-CTX sapMLIBShowSeparator sapMLIBTypeActive sapMLIBActionable sapMLIBHoverable sapMLIBFocusable sapMListTblRow"
                          :class="{ sapMLIBSelected: activeSuggestionIndex === rowIndex, sapMLIBFocused: activeSuggestionIndex === rowIndex }"
                          role="row"
                          :aria-selected="activeSuggestionIndex === rowIndex"
                          :aria-rowindex="rowIndex + 2"
                          @click="onSuggestionItemClick(row as Ui5InputSuggestionItem)"
                        >
                          <td role="none" class="sapMListTblHighlightCell" />
                          <td
                            v-for="column in visibleSuggestionColumns"
                            :id="`${baseRef?.getId() ?? 'ui5-input'}-suggestion-${rowIndex}-cell${column.index}`"
                            :key="column.index"
                            class="sapMListTblCell sapMTblCellFocusable"
                            :data-sap-ui-column="(column.source as Record<string, unknown>).id"
                            :aria-colindex="column.index + 1"
                            :aria-selected="false"
                            tabindex="-1"
                            style="text-align: left"
                            role="gridcell"
                          >
                            <span class="sapMText sapUiSelectable sapMTextMaxWidth" dir="auto" style="text-align: left" v-html="getHighlightedSuggestionHtml(getColumnValue(row, column.source, column.index), typedInValue)" />
                          </td>
                          <td role="none" class="sapMListTblNavigatedCell" />
                        </tr>
                        <tr
                          v-if="hasSuggestionPopin"
                          class="sapMListTblSubRow"
                          role="none"
                          :data-sap-ui-related="`${baseRef?.getId() ?? 'ui5-input'}-suggestion-${rowIndex}`"
                          @click="onSuggestionItemClick(row as Ui5InputSuggestionItem)"
                        >
                          <td class="sapMListTblSubRowCell" role="none" :colspan="Math.max(visibleSuggestionColumns.length, 1)">
                            <div class="sapMListTblSubCnt">
                              <div
                                v-for="column in popinSuggestionColumns"
                                :key="column.index"
                                class="sapMListTblSubCntRow"
                                :class="{ sapMListTblSubCntRowInline: column.popinDisplay === 'Inline' }"
                              >
                                <div v-if="column.popinDisplay !== 'WithoutHeader'" class="sapMListTblSubCntHdr">
                                  <span class="sapMLabel">{{ column.label }}</span><span class="sapMListTblSubCntSpr" data-popin-colon=":" />
                                </div>
                                <div class="sapMListTblSubCntVal sapMListTblSubCntValBlock">
                                  <span class="sapMText" v-html="getHighlightedSuggestionHtml(getColumnValue(row, column.source, column.index), typedInValue)" />
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      </template>
                    </tbody>
                  </table>
                  <div :id="`${suggestionTableId}-after`" role="none" tabindex="0" class="sapMListDummyArea sapMListDummyAreaSticky" />
                </div>
              </div>
            </div>
            <footer v-if="showSuggestionValueHelpButton" class="sapMPopoverFooter">
              <div class="sapMIBar sapMTBInactive sapMTB sapMTBNewFlex sapMTBStandard sapMTB-Auto-CTX sapMIBar-CTX sapMFooter-CTX sapContrast sapContrastPlus sapMTBNoBorders">
                <div class="sapMTBSpacer sapMTBSpacerFlex sapMBarChild sapMBarChildFirstChild" />
                <button class="sapMBarChild sapMBtnBase sapMBtn" type="button" @click="onSuggestionValueHelpPress">
                  <span class="sapMBtnInner sapMBtnHoverable sapMFocusable sapMBtnText sapMBtnDefault">
                    <span class="sapMBtnContent"><bdi>{{ getShowAllSuggestionsText() }}</bdi></span>
                  </span>
                </button>
              </div>
            </footer>
          </div>
        </div>
      </Teleport>
    </template>
  </Ui5InputBase>
</template>

<style scoped>
.ui5-input-suggestions {
  display: flex;
  flex-direction: column;
  position: absolute;
  z-index: 10000;
  box-sizing: border-box;
  width: auto;
  min-width: var(--ui5-input-suggestion-anchor-width, 0px);
  max-width: min(var(--ui5-input-suggestion-max-width, 40rem), calc(100vw - 1rem));
  max-height: min(var(--ui5-input-suggestion-max-height, calc(100vh - 1rem)), calc(100vh - 1rem));
  overflow: hidden;
  background: var(--sapPopover_Background, var(--sapGroup_ContentBackground));
  border: none;
  border-radius: var(--sapPopover_BorderCornerRadius, var(--sapElement_BorderCornerRadius));
  box-shadow: var(--sapContent_Shadow1);
}

.ui5-input-suggestions .sapMPopoverCont {
  overflow-x: auto;
  overflow-y: auto;
  max-width: 100%;
}

.ui5-input-suggestions .sapMPopoverScroll {
  display: block;
}

.ui5-input-suggestions .sapMPopoverWrapper {
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

.ui5-input-suggestions .sapMListUl {
  margin: 0;
  padding: 0;
  list-style: none;
}

.ui5-input-suggestions .sapMListTbl {
  width: 100%;
  table-layout: fixed;
}

.ui5-input-suggestions .sapMListTblCell,
.ui5-input-suggestions .sapMListTblHeaderCell {
  white-space: normal;
}

.ui5-input-suggestions .sapMListTblRow:not(.sapMListTblHeader) > .sapMListTblCell {
  padding-inline: 0.5rem;
}

.ui5-input-suggestions .sapMListTblRow:not(.sapMListTblHeader) > .sapMListTblHighlightCell + .sapMListTblCell {
  padding-inline-start: 1rem;
}

.ui5-input-suggestions .sapMTableTH {
  text-align: left;
}

.ui5-input-suggestions .sapMListTblHighlightCol + .sapMListTblHeaderCell {
  padding-inline-start: 0.5rem;
}

.ui5-input-suggestions .sapMPopoverFooter .sapMTB {
  padding: 0 0.5rem;
  min-height: 2.75rem;
}

.ui5-input-suggestions .sapMLIB {
  cursor: pointer;
}

.ui5-input-suggestions--list {
  width: var(--ui5-input-suggestion-anchor-width, auto);
}

.ui5-input-suggestions .sapMLIBDisabled {
  opacity: var(--sapContent_DisabledOpacity);
  cursor: default;
}
</style>
