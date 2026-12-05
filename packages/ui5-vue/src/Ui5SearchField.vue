<script setup lang="ts">
import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { Ui5CustomDataSettings } from './ui5CustomData'
import type { Ui5SearchFieldProps, Ui5SearchFieldPublicApi, Ui5SearchFieldSearchEvent, Ui5SearchFieldSuggestionItem } from './ui5SearchField'
import { getUi5SearchPlaceholderText, useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { useUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import { computed, getCurrentInstance, h, nextTick, onBeforeUnmount, reactive, ref, shallowRef, toRaw, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import { Ui5CustomData } from './ui5CustomData'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import { getUi5InputBaseMessage } from './ui5InputBaseMessages'
import { ui5SearchFieldMetadata } from './ui5SearchFieldMetadata'
import { ui5StandaloneMessages } from './ui5StandaloneMessages'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5SearchFieldProps>(), {
  width: null,
  enabled: true,
  visible: true,
  maxLength: 0,
  placeholder: null,
  showMagnifier: true,
  showRefreshButton: false,
  refreshButtonTooltip: null,
  showSearchButton: true,
  enableSuggestions: false,
  selectOnFocus: true,
  ariaDescribedBy: () => [],
  ariaLabelledBy: () => [],
  ariaControls: () => [],
  tooltip: null,
  suggestionItems: () => [],
  customData: () => [],
})
const emit = defineEmits<{
  'update:modelValue': [value: string]
  'update:value': [value: string]
  'update:width': [value: string | null]
  'update:enabled': [value: boolean]
  'update:visible': [value: boolean]
  'update:maxLength': [value: number]
  'update:placeholder': [value: string | null]
  'update:showMagnifier': [value: boolean]
  'update:showRefreshButton': [value: boolean]
  'update:refreshButtonTooltip': [value: string | null]
  'update:showSearchButton': [value: boolean]
  'update:enableSuggestions': [value: boolean]
  'update:selectOnFocus': [value: boolean]
  'update:ariaDescribedBy': [value: string[]]
  'update:ariaLabelledBy': [value: string[]]
  'update:ariaControls': [value: string[]]
  'update:suggestionItems': [value: Ui5SearchFieldSuggestionItem[]]
  'search': [event: Ui5SearchFieldSearchEvent]
  'change': [event: { value: string }]
  'liveChange': [event: { newValue: string }]
  'suggest': [event: { suggestValue: string }]
}>()

const standaloneMessages = useUi5Messages(ui5StandaloneMessages)

const componentType = getCurrentInstance()?.type
const generatedId = useId()
const localeLanguage = useUi5LocaleLanguage()
const state = reactive({ ...props })
watch(() => ({ ...props }), value => Object.assign(state, value))
const modelContext = useUi5ModelContext()
const styleClasses = ref<string[]>([])
const customDataItems = shallowRef<Ui5CustomData[]>([])
const root = ref<HTMLElement | null>(null)
const input = ref<HTMLInputElement | null>(null)
const suggestionsOpen = ref(false)
const activeSuggestion = ref(-1)
const focusValue = ref('')
const suggestionSuppressed = ref(false)
const lastChangedValue = ref<string | null>(null)
const suggestTimer = ref<ReturnType<typeof setTimeout>>()
const id = computed(() => state.id || `ui5-search-field-${generatedId}`)
const fieldValue = computed(() => state.value ?? state.modelValue ?? '')
const showRightButton = computed(() => state.showSearchButton && (state.showMagnifier || state.showRefreshButton))
const placeholderValue = computed(() => state.placeholder || getUi5SearchPlaceholderText(localeLanguage.value))
const listId = computed(() => `${id.value}-suggestions`)
const associationText = (value: string | string[] | undefined) => (Array.isArray(value) ? value : value ? [value] : []).join(' ') || undefined
const describedBy = computed(() => [
  associationText(state.ariaDescribedBy),
  `${id.value}-description`,
  state.enabled && state.showRefreshButton ? `${id.value}-f5-description` : undefined,
].filter(Boolean).join(' '))
const matchingSuggestions = computed(() => state.suggestionItems ?? [])
const rootStyle = computed(() => ({ width: state.width || undefined }))
const customDataAttributes = computed(() => {
  return Object.fromEntries(customDataItems.value.flatMap((item) => {
    const key = item.getKey()
    const value = item.getValue()
    if (!item.getWriteToDom() || typeof key !== 'string' || typeof value !== 'string' || !/^[\w.-]+$/.test(key) || key.includes(':') || key.startsWith('sap-ui'))
      return []
    return [[`data-${key}`, value]]
  }))
})

let publicApi!: Ui5SearchFieldPublicApi
const searchListeners = new Set<(event: Ui5SearchFieldSearchEvent) => void>()
const changeListeners = new Set<(event: { value: string }) => void>()
const liveChangeListeners = new Set<(event: { newValue: string }) => void>()
const suggestListeners = new Set<(event: { suggestValue: string }) => void>()
const customDataUnsubscribers = new Map<Ui5CustomData, () => void>()

function emitProperty<K extends keyof Ui5SearchFieldProps>(name: K, value: Ui5SearchFieldProps[K]) {
  Object.assign(state, { [name]: value })
  emit(`update:${name}` as never, value as never)
  return publicApi
}

function setValue(value: string | null) {
  const nextValue = value ?? ''
  if (fieldValue.value === nextValue)
    return publicApi
  Object.assign(state, { value: nextValue, modelValue: nextValue })
  emit('update:value', nextValue)
  emit('update:modelValue', nextValue)
  return publicApi
}

function fireChange(value = input.value?.value ?? '') {
  if (lastChangedValue.value === value)
    return
  lastChangedValue.value = value
  const event = { value }
  emit('change', event)
  for (const handler of [...changeListeners])
    handler(event)
}

function fireLiveChange(value: string) {
  const event = { newValue: value }
  emit('liveChange', event)
  for (const handler of [...liveChangeListeners])
    handler(event)
}

function fireSuggest(value: string) {
  const event = { suggestValue: value }
  emit('suggest', event)
  for (const handler of [...suggestListeners])
    handler(event)
}

function fireSearch(event: Ui5SearchFieldSearchEvent) {
  emit('search', event)
  for (const handler of [...searchListeners])
    handler(event)
}

function normalizeCustomData(value: Ui5CustomData | Ui5CustomDataSettings) {
  if (value instanceof Ui5CustomData)
    return value
  if (!value || typeof value !== 'object' || typeof value.key !== 'string')
    throw new TypeError('CustomData requires a string key.')
  return new Ui5CustomData(value)
}

function setCustomData(items: Ui5CustomData[]) {
  const uniqueItems = [...new Set(items)]
  for (const item of customDataItems.value) {
    if (uniqueItems.includes(item))
      continue
    customDataUnsubscribers.get(item)?.()
    customDataUnsubscribers.delete(item)
    item.setParent(null)
  }
  for (const item of uniqueItems) {
    item.setParent(publicApi)
    if (!customDataUnsubscribers.has(item))
      customDataUnsubscribers.set(item, item.onChange(() => customDataItems.value = [...customDataItems.value]))
  }
  customDataItems.value = uniqueItems
}

function getCustomData() {
  return customDataItems.value
}

function addCustomData(value: Ui5CustomData | Ui5CustomDataSettings) {
  return insertCustomData(value, customDataItems.value.length)
}

function insertCustomData(value: Ui5CustomData | Ui5CustomDataSettings, index: number) {
  if (!Number.isInteger(index) || index < 0 || index > customDataItems.value.length)
    throw new RangeError(`Index ${index} is out of range for aggregation "customData".`)
  const items = [...customDataItems.value]
  items.splice(index, 0, normalizeCustomData(value))
  setCustomData(items)
  return publicApi
}

function indexOfCustomData(value: Ui5CustomData | string) {
  return customDataItems.value.findIndex(item => item === value || item.getKey() === value)
}

function removeCustomData(value: Ui5CustomData | string | number) {
  const index = typeof value === 'number' ? value : indexOfCustomData(value)
  if (!Number.isInteger(index) || index < 0 || index >= customDataItems.value.length)
    return null
  const items = [...customDataItems.value]
  const [removed] = items.splice(index, 1)
  setCustomData(items)
  return removed ?? null
}

function removeAllCustomData() {
  const items = [...customDataItems.value]
  setCustomData([])
  return items
}

function destroyCustomData() {
  for (const item of removeAllCustomData())
    item.destroy()
  return publicApi
}

function setCustomDataValue(key: string, value: unknown, writeToDom = false) {
  const existing = customDataItems.value.find(item => item.getKey() === key)
  if (value === null) {
    if (existing) {
      removeCustomData(existing)
      existing.destroy()
    }
    return
  }
  if (existing) {
    existing.setValue(value)
    existing.setWriteToDom(writeToDom)
  }
  else {
    addCustomData({ key, value, writeToDom })
  }
}

function data(): Record<string, unknown>
function data(key: string): unknown | null
function data(values: Record<string, unknown> | null): Ui5SearchFieldPublicApi
function data(key: string, value: unknown, writeToDom?: boolean): Ui5SearchFieldPublicApi
function data(keyOrValues?: string | Record<string, unknown> | null, value?: unknown, writeToDom = false): Record<string, unknown> | unknown | null | Ui5SearchFieldPublicApi {
  if (arguments.length === 0)
    return Object.fromEntries(customDataItems.value.map(item => [item.getKey(), item.getValue()]))
  if (arguments.length === 1) {
    if (keyOrValues === null) {
      destroyCustomData()
      return publicApi
    }
    if (typeof keyOrValues === 'string')
      return customDataItems.value.find(item => item.getKey() === keyOrValues)?.getValue() ?? null
    if (typeof keyOrValues === 'object') {
      for (const [key, nextValue] of Object.entries(keyOrValues))
        setCustomDataValue(key, nextValue)
      return publicApi
    }
    throw new TypeError('data() expects a string, object, or null.')
  }
  if (arguments.length > 3 || typeof keyOrValues !== 'string')
    throw new TypeError('data() accepts a key, value, and optional writeToDom flag.')
  setCustomDataValue(keyOrValues, value, writeToDom)
  return publicApi
}

function closeSuggestions() {
  suggestionsOpen.value = false
  activeSuggestion.value = -1
}

function requestSuggestions(value = fieldValue.value, immediate = false) {
  if (!state.enableSuggestions)
    return
  if (suggestTimer.value)
    clearTimeout(suggestTimer.value)
  const fire = () => {
    suggestTimer.value = undefined
    fireSuggest(value)
    suggestionsOpen.value = matchingSuggestions.value.length > 0
  }
  if (immediate)
    fire()
  else
    suggestTimer.value = setTimeout(fire, 400)
}

function setSuggestionItems(items: Ui5SearchFieldSuggestionItem[]) {
  emitProperty('suggestionItems', [...items])
  if (suggestionsOpen.value)
    suggestionsOpen.value = items.length > 0
  return publicApi
}

function runSearch(options: Partial<Ui5SearchFieldSearchEvent> = {}) {
  const query = input.value?.value ?? fieldValue.value
  setValue(query)
  fireChange(query)
  closeSuggestions()
  fireSearch({
    query,
    refreshButtonPressed: false,
    clearButtonPressed: false,
    searchButtonPressed: false,
    ...options,
  })
}

function clear(options: { value?: string, clearButton?: boolean } = {}) {
  const value = options.value || ''
  if (!input.value || fieldValue.value === value)
    return publicApi
  setValue(value)
  fireLiveChange(value)
  fireChange(value)
  fireSearch({ query: value, refreshButtonPressed: false, clearButtonPressed: Boolean(options.clearButton), searchButtonPressed: false, ...(!options.clearButton ? { escPressed: true } : {}) })
  closeSuggestions()
  return publicApi
}

function onInput(event: Event) {
  const value = (event.target as HTMLInputElement).value
  setValue(value)
  fireLiveChange(value)
  requestSuggestions(value)
}

function onFocus() {
  root.value?.classList.add('sapMFocus')
  focusValue.value = fieldValue.value
  if (suggestionSuppressed.value) {
    suggestionSuppressed.value = false
    return
  }
  requestSuggestions(fieldValue.value, true)
}

function onBlur() {
  root.value?.classList.remove('sapMFocus')
  fireChange(input.value?.value ?? '')
  closeSuggestions()
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' || event.key === 'F5') {
    event.preventDefault()
    event.stopPropagation()
    const selected = suggestionsOpen.value ? matchingSuggestions.value[activeSuggestion.value] : undefined
    if (selected) {
      setValue(selected.text)
      if (input.value)
        input.value.value = selected.text
    }
    const refreshButtonPressed = event.key === 'F5' && state.showRefreshButton
    runSearch({ ...(selected ? { suggestionItem: selected } : {}), refreshButtonPressed, searchButtonPressed: false })
  }
  else if (event.key === 'Escape') {
    if (suggestionsOpen.value) {
      closeSuggestions()
      event.preventDefault()
    }
    else {
      const current = fieldValue.value
      const restored = current === focusValue.value ? '' : focusValue.value
      if (current !== restored) {
        clear({ value: restored })
        event.preventDefault()
      }
    }
  }
  else if (state.enableSuggestions && suggestionsOpen.value && event.key === 'ArrowDown') {
    event.preventDefault()
    activeSuggestion.value = Math.min(activeSuggestion.value + 1, matchingSuggestions.value.length - 1)
  }
  else if (state.enableSuggestions && suggestionsOpen.value && event.key === 'ArrowUp') {
    event.preventDefault()
    activeSuggestion.value = Math.max(activeSuggestion.value - 1, -1)
  }
}

function onFormSubmit(event: Event) {
  event.preventDefault()
  runSearch()
}

function pressReset() {
  closeSuggestions()
  suggestionSuppressed.value = true
  clear({ clearButton: true })
  input.value?.focus()
}

function pressSearch() {
  if (!state.enabled)
    return
  fireChange(input.value?.value ?? '')
  const refreshButtonPressed = state.showRefreshButton && !root.value?.classList.contains('sapMFocus')
  runSearch({ refreshButtonPressed, searchButtonPressed: !refreshButtonPressed })
  if (!refreshButtonPressed)
    input.value?.focus()
}

function getAssociation(name: 'ariaDescribedBy' | 'ariaLabelledBy' | 'ariaControls') {
  const value = state[name]
  return Array.isArray(value) ? [...value] : value ? [value] : []
}

function setAssociation(name: 'ariaDescribedBy' | 'ariaLabelledBy' | 'ariaControls', ids: string | string[]) {
  return emitProperty(name, Array.isArray(ids) ? [...ids] : [ids])
}

function addAssociation(name: 'ariaDescribedBy' | 'ariaLabelledBy' | 'ariaControls', id: string) {
  const ids = getAssociation(name)
  if (!ids.includes(id))
    ids.push(id)
  return setAssociation(name, ids)
}

function removeAssociation(name: 'ariaDescribedBy' | 'ariaLabelledBy' | 'ariaControls', idOrIndex: string | number) {
  const ids = getAssociation(name)
  const index = typeof idOrIndex === 'number' ? idOrIndex : ids.indexOf(idOrIndex)
  if (index < 0 || index >= ids.length)
    return null
  const [removed] = ids.splice(index, 1)
  setAssociation(name, ids)
  return removed ?? null
}

function focus(options?: FocusOptions) {
  input.value?.focus(options)
  return publicApi
}

function blur() {
  input.value?.blur()
  return publicApi
}

function prop(propertyName: string): unknown
function prop(propertyName: string, value: unknown): Ui5SearchFieldPublicApi | undefined
function prop(propertyName: string, value?: unknown): unknown {
  if (!ui5SearchFieldMetadata.getAllProperties()[propertyName]) {
    return undefined
  }
  const suffix = propertyName[0]!.toUpperCase() + propertyName.slice(1)
  const getter = (publicApi as unknown as Record<string, unknown>)[`get${suffix}`]
  if (arguments.length === 1)
    return typeof getter === 'function' ? (getter as () => unknown).call(publicApi) : undefined
  const setter = (publicApi as unknown as Record<string, unknown>)[`set${suffix}`]
  if (typeof setter !== 'function') {
    return undefined
  }
  ;(setter as (next: unknown) => unknown).call(publicApi, value)
  return publicApi
}

let cloneSequence = 0
function clone(idSuffix?: string, _localIds?: string[], options: Record<string, unknown> = {}) {
  if (!componentType)
    throw new Error('The Vue component type is unavailable for cloning.')
  const cloneChildren = options.cloneChildren !== false
  const clonedProps: Record<string, unknown> = { id: `${id.value}-${idSuffix || `clone-${++cloneSequence}`}` }
  for (const name of Object.keys(ui5SearchFieldMetadata.getAllProperties())) {
    const getter = (publicApi as unknown as Record<string, unknown>)[`get${name[0]!.toUpperCase()}${name.slice(1)}`]
    if (typeof getter === 'function')
      clonedProps[name === 'value' ? 'modelValue' : name] = (getter as () => unknown).call(publicApi)
  }
  clonedProps.suggestionItems = cloneChildren ? publicApi.getSuggestionItems().map(item => ({ ...item })) : []
  clonedProps.customData = cloneChildren ? publicApi.getCustomData().map(item => ({ key: item.getKey(), value: item.getValue(), writeToDom: item.getWriteToDom() })) : []
  return h(componentType, { ...clonedProps, ...Object.fromEntries(Object.entries(options).filter(([key]) => key !== 'cloneChildren' && key !== 'cloneBindings')) })
}

function placeAt(reference: string | Element | { getDomRef: () => Element | null }, position: 'first' | 'last' | 'only' | number = 'last') {
  let target: Element | null
  if (typeof reference === 'string')
    target = typeof document === 'undefined' ? null : document.getElementById(reference)
  else if ('getDomRef' in reference && typeof reference.getDomRef === 'function')
    target = reference.getDomRef()
  else
    target = reference as Element
  const element = root.value
  if (!target || !element)
    throw new Error(`placeAt() requires a mounted SearchField and an existing DOM target for Control ${id.value}`)
  if (target === element || element.contains(target))
    throw new Error(`placeAt() target must not be the SearchField or its descendant for Control ${id.value}`)
  void nextTick(() => {
    const placed = root.value
    if (!placed)
      return
    if (position === 'only') {
      for (const child of [...target.children]) {
        if (child !== placed)
          child.remove()
      }
      target.appendChild(placed)
    }
    else if (position === 'first') {
      target.insertBefore(placed, [...target.children].find(child => child !== placed) ?? null)
    }
    else if (typeof position === 'number' && Number.isInteger(position)) {
      const siblings = [...target.children].filter(child => child !== placed)
      target.insertBefore(placed, siblings[Math.max(0, Math.min(position, siblings.length))] ?? null)
    }
    else {
      target.appendChild(placed)
    }
  })
  return publicApi
}

function getFocusInfo() {
  const cursorPos = input.value?.selectionStart
  return { id: id.value, ...(cursorPos == null ? {} : { cursorPos }) }
}

function applyFocusInfo(info: { cursorPos?: number, preventScroll?: boolean }) {
  focus({ preventScroll: info.preventScroll })
  if (typeof info.cursorPos === 'number') {
    try {
      input.value?.setSelectionRange(info.cursorPos, info.cursorPos)
    }
    catch {
      // Native search inputs can reject selection ranges in some browsers.
    }
  }
  return publicApi
}

function getAccessibilityInfo(): Ui5SearchFieldPublicApi['getAccessibilityInfo'] extends () => infer T ? T : never {
  return {
    role: 'textbox',
    type: getUi5InputBaseMessage('ACC_CTR_TYPE_INPUT'),
    description: fieldValue.value || getUi5InputBaseMessage('INPUTBASE_VALUE_EMPTY'),
    focusable: state.enabled,
    enabled: state.enabled,
    editable: state.enabled,
  }
}

function isFocusable() {
  const focusDomRef = input.value
  if (!focusDomRef || !state.enabled || !state.visible || focusDomRef.disabled)
    return false
  for (let element: HTMLElement | null = focusDomRef; element; element = element.parentElement) {
    const style = typeof getComputedStyle === 'function' ? getComputedStyle(element) : undefined
    if (element.hidden || element.hasAttribute('inert') || style?.display === 'none' || style?.visibility === 'hidden')
      return false
  }
  if (typeof window === 'undefined' || typeof document === 'undefined' || typeof document.elementsFromPoint !== 'function')
    return true

  const intersection = (start: number, end: number, elementStart: number, elementEnd: number) => {
    if (elementStart > end || start > elementEnd)
      return undefined
    return [Math.max(start, elementStart), Math.min(end, elementEnd)] as const
  }
  let currentDomRef: HTMLElement = focusDomRef
  let intersectionX: readonly [number, number] | undefined
  let intersectionY: readonly [number, number] | undefined
  while (!intersectionX || !intersectionY) {
    const rect = currentDomRef.getBoundingClientRect()
    intersectionX = intersectionX ?? intersection(0, window.innerWidth, rect.x, rect.x + rect.width)
    intersectionY = intersectionY ?? intersection(0, window.innerHeight, rect.y, rect.y + rect.height)
    if (currentDomRef.assignedSlot)
      currentDomRef = currentDomRef.assignedSlot as HTMLElement
    if (currentDomRef.parentElement)
      currentDomRef = currentDomRef.parentElement
    else if (currentDomRef.parentNode?.nodeType === Node.DOCUMENT_FRAGMENT_NODE)
      currentDomRef = (currentDomRef.parentNode as ShadowRoot).host as HTMLElement
    else
      break
  }
  if (!intersectionX || !intersectionY)
    return false
  const x = Math.floor((intersectionX[0] + intersectionX[1]) / 2)
  const y = Math.floor((intersectionY[0] + intersectionY[1]) / 2)
  const elements = document.elementsFromPoint(x, y)
  const focusIndex = elements.findIndex(element => element.contains(focusDomRef))
  const blockLayerIndex = elements.findIndex(element => element.classList.contains('sapUiBLy') || element.classList.contains('sapUiBlockLayer'))
  return !(blockLayerIndex !== -1 && focusIndex >= blockLayerIndex)
}

const styleClassApi = createUi5ControlStyleClassApi(
  () => styleClasses.value,
  value => styleClasses.value = value,
  () => root.value,
  () => publicApi,
)

publicApi = {
  clone,
  placeAt,
  prop,
  getId: () => id.value,
  getTooltip: () => toRaw(state.tooltip ?? null),
  setTooltip: value => emitProperty('tooltip', value),
  getTooltip_AsString: () => getTooltipAsString(state.tooltip ?? null),
  getTooltip_Text: () => getTooltipText(state.tooltip ?? null),
  destroyTooltip() {
    const tooltip = toRaw(state.tooltip ?? null)
    if (tooltip && typeof tooltip !== 'string')
      tooltip.destroy?.()
    return emitProperty('tooltip', null)
  },
  getCustomData,
  addCustomData,
  insertCustomData,
  indexOfCustomData,
  removeCustomData,
  removeAllCustomData,
  destroyCustomData,
  data,
  getMetadata: () => ui5SearchFieldMetadata,
  getModel: (modelName?: string) => modelContext.getModel(modelName),
  setModel(model: Ui5ModelInstance | null | undefined, modelName?: string) {
    modelContext.setModel(model, modelName)
    return publicApi
  },
  hasModel: (modelName?: string) => modelContext.hasModel(modelName),
  getOwnModels: () => modelContext.getOwnModels(),
  getBindingContext: (modelName?: string) => modelContext.getBindingContext(modelName),
  setBindingContext(context: Ui5ModelBindingContext | null | undefined, modelName?: string) {
    modelContext.setBindingContext(context, modelName)
    return publicApi
  },
  getBindingContextPath: (modelName?: string) => modelContext.getBindingContext(modelName)?.getPath(),
  isA: type => ui5SearchFieldMetadata.isA(type),
  toString: () => `Element sap.m.SearchField#${id.value}`,
  getDomRef: () => root.value,
  getFocusDomRef: () => input.value,
  getInputElement: () => input.value,
  getFocusInfo,
  applyFocusInfo,
  isFocusable,
  getAccessibilityInfo,
  getPopupAnchorDomRef: () => root.value?.querySelector<HTMLFormElement>('.sapMSFF') ?? null,
  getOverflowToolbarConfig: () => ({ canOverflow: true, autoCloseEvents: ['search'], propsUnrelatedToSize: ['enabled', 'value', 'selectOnFocus'] }),
  /** SearchField#_getToolbarInteractive (sap.m.IToolbarInteractiveControl): counts for the Toolbar role. */
  _getToolbarInteractive: () => true,
  getFormDoNotAdjustWidth: () => false,
  getFormFormattedValue: () => fieldValue.value,
  getFormValueProperty: () => 'value',
  getFormObservingProperties: () => ['value'],
  getFormRenderAsControl: () => false,
  hasLabelableHTMLElement: () => true,
  getProperty: name => state[name],
  setProperty(name, value) {
    return emitProperty(name, value as Ui5SearchFieldProps[typeof name])
  },
  getValue: () => fieldValue.value,
  setValue,
  clear,
  getWidth: () => state.width || '100%',
  setWidth: value => emitProperty('width', value),
  getEnabled: () => state.enabled,
  setEnabled: value => emitProperty('enabled', value),
  getVisible: () => state.visible,
  setVisible: value => emitProperty('visible', value),
  getMaxLength: () => state.maxLength,
  setMaxLength: value => emitProperty('maxLength', value),
  getPlaceholder: () => state.placeholder ?? null,
  setPlaceholder: value => emitProperty('placeholder', value),
  getShowMagnifier: () => state.showMagnifier,
  setShowMagnifier: value => emitProperty('showMagnifier', value),
  getShowRefreshButton: () => state.showRefreshButton,
  setShowRefreshButton: value => emitProperty('showRefreshButton', value),
  getRefreshButtonTooltip: () => state.refreshButtonTooltip ?? null,
  setRefreshButtonTooltip: value => emitProperty('refreshButtonTooltip', value),
  getShowSearchButton: () => state.showSearchButton,
  setShowSearchButton: value => emitProperty('showSearchButton', value),
  getEnableSuggestions: () => state.enableSuggestions,
  setEnableSuggestions: value => emitProperty('enableSuggestions', value),
  getSelectOnFocus: () => state.selectOnFocus,
  setSelectOnFocus: value => emitProperty('selectOnFocus', value),
  getAriaDescribedBy: () => getAssociation('ariaDescribedBy'),
  setAriaDescribedBy: ids => setAssociation('ariaDescribedBy', ids),
  addAriaDescribedBy: id => addAssociation('ariaDescribedBy', id),
  removeAriaDescribedBy: idOrIndex => removeAssociation('ariaDescribedBy', idOrIndex),
  removeAllAriaDescribedBy() {
    const removed = getAssociation('ariaDescribedBy')
    setAssociation('ariaDescribedBy', [])
    return removed
  },
  getAriaLabelledBy: () => getAssociation('ariaLabelledBy'),
  setAriaLabelledBy: ids => setAssociation('ariaLabelledBy', ids),
  addAriaLabelledBy: id => addAssociation('ariaLabelledBy', id),
  removeAriaLabelledBy: idOrIndex => removeAssociation('ariaLabelledBy', idOrIndex),
  removeAllAriaLabelledBy() {
    const removed = getAssociation('ariaLabelledBy')
    setAssociation('ariaLabelledBy', [])
    return removed
  },
  getAriaControls: () => getAssociation('ariaControls'),
  setAriaControls: ids => setAssociation('ariaControls', ids),
  addAriaControls: id => addAssociation('ariaControls', id),
  removeAriaControls: idOrIndex => removeAssociation('ariaControls', idOrIndex),
  // SAPUI5 names (singular "ariaControl"); the plural forms above stay for existing callers.
  addAriaControl: id => addAssociation('ariaControls', id),
  removeAriaControl: idOrIndex => removeAssociation('ariaControls', idOrIndex),
  removeAllAriaControls() {
    const removed = getAssociation('ariaControls')
    setAssociation('ariaControls', [])
    return removed
  },
  getSuggestionItems: () => [...matchingSuggestions.value],
  setSuggestionItems,
  addSuggestionItem(item) {
    setSuggestionItems([...matchingSuggestions.value, item])
    return publicApi
  },
  insertSuggestionItem(item, index) {
    const items = [...matchingSuggestions.value]
    items.splice(Math.max(0, Math.min(index, items.length)), 0, item)
    setSuggestionItems(items)
    return publicApi
  },
  removeSuggestionItem(itemOrIndex) {
    const items = [...matchingSuggestions.value]
    const index = typeof itemOrIndex === 'number' ? itemOrIndex : items.indexOf(itemOrIndex)
    if (index < 0 || index >= items.length)
      return null
    setSuggestionItems(items.filter((_item, current) => current !== index))
    return items[index] ?? null
  },
  removeAllSuggestionItems() {
    const items = [...matchingSuggestions.value]
    setSuggestionItems([])
    return items
  },
  destroySuggestionItems() {
    setSuggestionItems([])
    return publicApi
  },
  indexOfSuggestionItem: item => matchingSuggestions.value.indexOf(item),
  suggest(show = true) {
    suggestionsOpen.value = show && state.enableSuggestions && matchingSuggestions.value.length > 0
    activeSuggestion.value = -1
    return publicApi
  },
  isSuggestionOpen: () => suggestionsOpen.value,
  focus,
  blur,
  ...styleClassApi,
  attachSearch(handler) {
    searchListeners.add(handler)
    return publicApi
  },
  detachSearch(handler) {
    searchListeners.delete(handler)
    return publicApi
  },
  attachChange(handler) {
    changeListeners.add(handler)
    return publicApi
  },
  detachChange(handler) {
    changeListeners.delete(handler)
    return publicApi
  },
  attachLiveChange(handler) {
    liveChangeListeners.add(handler)
    return publicApi
  },
  detachLiveChange(handler) {
    liveChangeListeners.delete(handler)
    return publicApi
  },
  attachSuggest(handler) {
    suggestListeners.add(handler)
    return publicApi
  },
  detachSuggest(handler) {
    suggestListeners.delete(handler)
    return publicApi
  },
}

watch(matchingSuggestions, (items) => {
  if (!items.length)
    closeSuggestions()
})
watch(() => props.customData, items => setCustomData(items.map(normalizeCustomData)))
setCustomData(props.customData.map(normalizeCustomData))

onBeforeUnmount(() => {
  if (suggestTimer.value)
    clearTimeout(suggestTimer.value)
  for (const unsubscribe of customDataUnsubscribers.values())
    unsubscribe()
  customDataUnsubscribers.clear()
  for (const item of customDataItems.value) {
    item.setParent(null)
    item.destroy()
  }
  customDataItems.value = []
})

defineExpose(withUi5ControlBase(publicApi, ui5SearchFieldMetadata, { instance: getCurrentInstance(), modelContext }))
</script>

<template>
  <div
    v-if="state.visible"
    :id="id"
    ref="root"
    class="sapMSF"
    :class="[styleClasses, { sapMSFVal: fieldValue, sapMSFDisabled: !state.enabled, sapMSFReload: state.showRefreshButton }]"
    :style="rootStyle"
    v-bind="{ ...$attrs, ...customDataAttributes }"
  >
    <form :id="`${id}-F`" class="sapMSFF" :class="{ sapMSFNS: !showRightButton }" @submit="onFormSubmit" @click.self="() => focus()">
      <span :id="`${id}-staticSearchIcon`" class="sapMSFStaticIcon" aria-hidden="true" />
      <input
        :id="`${id}-I`"
        ref="input"
        class="sapMSFI"
        type="search"
        autocomplete="off"
        :value="fieldValue"
        :placeholder="placeholderValue"
        :maxlength="state.maxLength > 0 ? state.maxLength : undefined"
        :disabled="!state.enabled"
        :title="getTooltipAsString(state.tooltip ?? null)"
        :aria-label="associationText(state.ariaLabelledBy) ? undefined : placeholderValue"
        :aria-labelledby="associationText(state.ariaLabelledBy)"
        :aria-describedby="describedBy"
        :aria-controls="[associationText(state.ariaControls), state.enableSuggestions ? listId : undefined].filter(Boolean).join(' ') || undefined"
        :aria-haspopup="state.enableSuggestions ? 'listbox' : undefined"
        :aria-autocomplete="state.enableSuggestions ? 'list' : undefined"
        :aria-expanded="state.enableSuggestions ? suggestionsOpen : undefined"
        :aria-activedescendant="activeSuggestion >= 0 ? `${listId}-${activeSuggestion}` : undefined"
        :role="state.enableSuggestions ? 'combobox' : 'searchbox'"
        @input="onInput"
        @change="fireChange(($event.target as HTMLInputElement).value)"
        @focus="onFocus"
        @blur="onBlur"
        @keydown="onKeydown"
      >
      <div :id="`${id}-reset`" class="sapMSFR sapMSFB" :class="{ sapMSFBA: false }" aria-hidden="true" @mousedown.prevent @click="pressReset" />
      <div v-if="showRightButton" :id="`${id}-search`" class="sapMSFS sapMSFB" aria-hidden="true" @mousedown.prevent @click="pressSearch" />
    </form>
    <span :id="`${id}-description`" class="sapUiPseudoInvisibleText">{{ standaloneMessages.searchFieldRole }}</span>
    <span v-if="state.enabled && state.showRefreshButton" :id="`${id}-f5-description`" class="sapUiPseudoInvisibleText">{{ standaloneMessages.searchRefreshHint }}</span>
    <span v-if="state.enableSuggestions" :id="`${id}-SuggDescr`" class="sapUiPseudoInvisibleText" role="status" aria-live="polite" />
    <ul v-if="state.enableSuggestions && suggestionsOpen" :id="listId" class="sapMSearchFieldSuggestionList" role="listbox">
      <li
        v-for="(item, index) in matchingSuggestions"
        :id="`${listId}-${index}`"
        :key="item.key ?? `${item.text}-${index}`"
        class="sapMSearchFieldSuggestionItem"
        :class="{ sapMSearchFieldSuggestionItemSelected: index === activeSuggestion }"
        role="option"
        :aria-selected="index === activeSuggestion"
        @mousedown.prevent
        @click="input && (input.value = item.text); runSearch({ suggestionItem: item }); focus()"
      >
        <span>{{ item.text }}</span><span v-if="item.description" class="sapMSFSItemDescr">{{ item.description }}</span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.sapMSF {
  position: relative;
  box-sizing: border-box;
  width: 100%;
  min-width: 7rem;
  height: 2.75rem;
  padding: 0.25rem 0;
  background: transparent;
}
.sapMSFF {
  display: flex;
  position: relative;
  box-sizing: border-box;
  width: 100%;
  height: var(--sapElement_Height, 2.75rem);
  padding-inline-start: 0.625rem;
  overflow: hidden;
  border: none;
  border-radius: var(--sapField_BorderCornerRadius);
  box-shadow: var(--sapField_Shadow, none);
  background: var(--sapField_BackgroundStyle, var(--sapField_Background, #fff));
  background-color: var(--sapField_Background, #fff);
  vertical-align: top;
}
.sapMSFStaticIcon {
  display: none;
}
.sapMSFI {
  flex: 1;
  min-width: 0;
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--sapField_TextColor, #1d2d3e);
  font: inherit;
  font-size: 0.875rem;
  text-indent: 0.125rem;
  text-overflow: ellipsis;
}
.sapMSFI::-webkit-search-cancel-button {
  display: none;
  -webkit-appearance: none;
}
.sapMSFI::placeholder {
  color: var(--sapField_PlaceholderTextColor, #6a6d70);
  font-style: italic;
  opacity: 1;
}
.sapMSFB {
  flex: 0 0 2.25rem;
  width: 2.25rem;
  height: 100%;
  box-sizing: border-box;
  padding: 0;
  color: var(--sapContent_IconColor, #475e75);
  text-align: center;
  cursor: pointer;
}
.sapMSFB::after {
  font-family: var(--sapContent_IconFontFamily, 'SAP-icons');
  font-size: 1rem;
  line-height: 2.25rem;
  font-weight: normal;
  -webkit-font-smoothing: antialiased;
}
.sapMSFB:active {
  background: var(--sapButton_Active_Background, transparent);
  color: var(--sapButton_Active_TextColor, var(--sapContent_IconColor, #475e75));
}
.sapMSFR {
  visibility: hidden;
  background: transparent;
}
.sapMSFR::after {
  content: '\e03e';
}
.sapMSFVal > .sapMSFF .sapMSFR,
:not(.sapMSFVal):not(.sapMFocus) > .sapMSFReload .sapMSFR {
  visibility: visible;
}
.sapMSFReload:not(.sapMSFVal) > .sapMSFF .sapMSFR::after {
  content: '\e00d';
}
.sapMSFS::after {
  content: '\e00d';
}
.sapMSFReload:not(.sapMFocus) > .sapMSFF .sapMSFS::after {
  content: '\e010';
}
.sapMSF:not(.sapMSFVal) .sapMSFNS {
  padding-right: 0.625rem;
}
.sapMSF:not(.sapMSFDisabled):hover .sapMSFF {
  background-color: var(--sapField_Hover_Background);
}
.sapMSF.sapMFocus .sapMSFF {
  background-color: var(--sapField_Focus_Background);
}
.sapMSFF:active {
  background: var(--sapField_BackgroundStyle);
}
.sapMSFDisabled {
  opacity: var(--sapContent_DisabledOpacity, 0.4);
}
.sapMSFB:first-of-type {
  margin-inline-start: 0.25rem;
}
.sapMSFB:hover {
  box-shadow: var(--sapField_Hover_Shadow);
  background: var(--sapField_BackgroundStyle);
  background-color: var(--sapField_Hover_Background);
}
.sapMSFB:active {
  box-shadow: var(--sapField_Hover_Shadow);
  color: var(--sapButton_Selected_TextColor);
  background-color: var(--sapButton_Lite_Active_Background);
}
.sapMSearchFieldSuggestionList {
  position: absolute;
  z-index: 20;
  top: calc(100% - 0.25rem);
  left: 0;
  right: 0;
  box-sizing: border-box;
  margin: 0;
  padding: 0.25rem 0;
  list-style: none;
  border: 1px solid var(--sapList_BorderColor, #d9d9d9);
  background: var(--sapList_Background, #fff);
  box-shadow: var(--sapContent_Shadow0, 0 0.25rem 0.5rem #0002);
}
.sapMSearchFieldSuggestionItem {
  display: flex;
  justify-content: space-between;
  min-height: 2.5rem;
  padding: 0.5rem 0.75rem;
  cursor: pointer;
}
.sapMSearchFieldSuggestionItemSelected,
.sapMSearchFieldSuggestionItem:hover {
  background: var(--sapList_Hover_Background, #f5f6f7);
}
.sapMSFSItemDescr {
  padding-inline-start: 0.5rem;
  color: var(--sapContent_LabelColor, #556b82);
}
:global(.sapUiSizeCompact .sapMSF) {
  height: 2rem;
  min-width: 6rem;
  padding: 0.1875rem 0;
}
:global(.sapUiSizeCompact .sapMSFF) {
  height: var(--sapElement_Compact_Height, 1.625rem);
  padding-inline-start: 0.5rem;
}
:global(.sapUiRtl .sapMSFF) {
  padding-left: 0;
  padding-right: 0.625rem;
}
:global(.sapUiRtl.sapUiSizeCompact .sapMSFF),
:global(.sapUiRtl .sapUiSizeCompact .sapMSFF) {
  padding-left: 0;
  padding-right: 0.5rem;
}
:global(.sapUiSizeCompact .sapMSFB) {
  flex-basis: 2rem;
  width: 2rem;
  font-size: 1rem;
}
:global(.sapUiSizeCompact .sapMSFB::after) {
  line-height: 1.625rem;
}
:global(.sapUiSizeCompact .sapMSF:not(.sapMSFVal) .sapMSFNS) {
  padding-right: 0.5rem;
}
</style>
