<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5SegmentedButtonAssociationValue, Ui5SegmentedButtonItem, Ui5SegmentedButtonProps, Ui5SegmentedButtonPublicApi, Ui5SegmentedButtonSelectEvent, Ui5SegmentedButtonSelectionChangeEvent, Ui5SegmentedButtonValidateFieldGroupEvent } from './ui5SegmentedButton'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, onUpdated, ref, shallowRef, toRaw, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import { isUi5CssSize } from './ui5CssSize'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import { sapIconRegistry } from './ui5IconRegistry'
import Ui5LocalBusyIndicator from './Ui5LocalBusyIndicator.vue'
import { useUi5LocalBusyIndicatorTexts } from './ui5LocalBusyIndicatorMessages'
import { getUi5SegmentedButtonSelectionMessage } from './ui5SegmentedButtonMessages'
import { ui5SegmentedButtonMetadata } from './ui5SegmentedButtonMetadata'
import Ui5Select from './Ui5Select.vue'
import { ensureUi5StaticInvisibleText } from './ui5Token'

// The root renders next to an invisible selection description, so forward attrs explicitly.
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5SegmentedButtonProps>(), {
  width: null,
  enabled: true,
  visible: true,
  selectedKey: '',
  contentMode: 'EqualSized',
  items: () => [],
  buttons: () => [],
  tooltip: null,
  layoutData: null,
  ariaLabel: '',
  ariaLabelledBy: () => [],
  ariaDescribedBy: () => [],
  fieldGroupIds: () => [],
  busy: false,
  blocked: false,
  busyIndicatorDelay: 1000,
  busyIndicatorSize: 'Medium',
})

const emit = defineEmits<{
  'update:selectedKey': [key: string]
  'update:tooltip': [tooltip: Ui5ElementTooltip]
  'update:layoutData': [layoutData: unknown]
  'update:visible': [visible: boolean]
  'update:ariaLabelledBy': [value: string[]]
  'update:ariaDescribedBy': [value: string[]]
  'update:fieldGroupIds': [value: string[]]
  'update:busy': [value: boolean]
  'update:blocked': [value: boolean]
  'update:busyIndicatorDelay': [value: number]
  'update:busyIndicatorSize': [value: NonNullable<Ui5SegmentedButtonProps['busyIndicatorSize']>]
  'selectionChange': [event: Ui5SegmentedButtonSelectionChangeEvent]
  'select': [event: Ui5SegmentedButtonSelectEvent]
  'validateFieldGroup': [event: Ui5SegmentedButtonValidateFieldGroupEvent]
  'itemPress': [item: Ui5SegmentedButtonItem]
}>()

const { label: busyLabel, valueText: busyValueText } = useUi5LocalBusyIndicatorTexts()

const generatedId = useId()
const controlId = computed(() => props.id || `ui5-segmented-button-${generatedId}`)
const locale = useUi5LocaleLanguage()
const selectionDescription = computed(() => getUi5SegmentedButtonSelectionMessage(locale.value))
/** Like InvisibleText.getStaticId: one shared text in the static area for every SegmentedButton. */
const selectionDescriptionId = computed(() => ensureUi5StaticInvisibleText(`ui5-segmented-button-selection-description-${locale.value}`, selectionDescription.value))
const root = ref<HTMLElement | null>(null)
const styleClasses = ref<string[]>([])
const textSelectionAllowed = ref(false)
let api!: Ui5SegmentedButtonPublicApi
function normalizeWidth(value: unknown): string | null {
  const normalized = value ?? null
  if (normalized !== null && !isUi5CssSize(normalized as string))
    throw new Error(`"${String(normalized)}" is of type ${typeof normalized}, expected sap.ui.core.CSSSize for property "width" of Control sap.m.SegmentedButton#${controlId.value}`)
  return normalized as string | null
}
/**
 * Entries of the `buttons` aggregation (and buttons added through the button API) are sap.m.Buttons: their li
 * has the button's own id. SegmentedButtonItems render their internal button as `<item id>-button`.
 */
const plainButtons = new WeakSet<object>()
function markButtons(entries: readonly Ui5SegmentedButtonItem[]) {
  entries.forEach(entry => plainButtons.add(toRaw(entry)))
}
if (!props.items.length)
  markButtons(props.buttons)
const items = ref<Ui5SegmentedButtonItem[]>([...(props.items.length ? props.items : props.buttons)])
function resolveSelectedKey(availableItems: Ui5SegmentedButtonItem[], preferredKey: string, currentKey?: string) {
  const preferred = availableItems.find(item => (item.key ?? '') === preferredKey)
  const current = currentKey === undefined ? undefined : availableItems.find(item => (item.key ?? '') === currentKey)
  return preferred?.key ?? current?.key ?? availableItems.find(item => item.visible !== false)?.key ?? ''
}
const selectedKey = ref(resolveSelectedKey(items.value, props.selectedKey))
const tooltipValue = shallowRef<Ui5ElementTooltip>(typeof props.tooltip === 'object' && props.tooltip ? toRaw(props.tooltip) : props.tooltip ?? null)
const layoutDataValue = shallowRef(props.layoutData == null ? null : toRaw(props.layoutData))
const tooltipString = computed(() => getTooltipAsString(tooltipValue.value))
const ariaLabelledByIds = ref(associationIds(props.ariaLabelledBy))
const ariaDescribedByIds = ref(associationIds(props.ariaDescribedBy))
const fieldGroupIds = ref([...props.fieldGroupIds])
const widthValue = ref(normalizeWidth(props.width))
const enabledValue = ref(props.enabled)
const visibleValue = ref(props.visible)
const busyValue = ref(props.busy)
const blockedValue = ref(props.blocked)
const busyIndicatorDelayValue = ref(props.busyIndicatorDelay)
const busyIndicatorSizeValue = ref<NonNullable<Ui5SegmentedButtonProps['busyIndicatorSize']>>(props.busyIndicatorSize)
const busyIndicatorVisible = ref(false)
let busyIndicatorTimer: ReturnType<typeof setTimeout> | undefined
let focusBeforeBusy: HTMLElement | null = null
const contentModeValue = ref(props.contentMode)
const inOverflow = ref(false)
const focusedIndex = ref(-1)
const pointerFocusedIndex = ref(-1)
const visibleItems = computed(() => items.value.map((item, index) => ({ item, index })).filter(({ item }) => item.visible !== false))
const lastVisibleIndex = computed(() => visibleItems.value.at(-1)?.index)
const selectedItem = ref(items.value.find(item => (item.key ?? '') === selectedKey.value))
const allIcons = computed(() => items.value.length > 0 && items.value.every(item => Boolean(item.icon)))
const controlStyle = computed<CSSProperties>(() => {
  return contentModeValue.value === 'EqualSized' && widthValue.value ? { width: widthValue.value } : {}
})
const ariaLabelledBy = computed(() => ariaLabelledByIds.value.join(' '))
const ariaDescribedBy = computed(() => ariaDescribedByIds.value.join(' '))
const initializedAssociations = new Set<string>()
let autoWidthApplied = false
let pressedSpaceIndex: number | undefined
let pressedSpaceCancelled = false
const selectListeners: Array<{ handler: (event: Ui5SegmentedButtonSelectEvent, data?: unknown) => unknown, listener?: unknown }> = []
const selectionChangeListeners: Array<{ handler: (event: Ui5SegmentedButtonSelectionChangeEvent, data?: unknown) => unknown, listener?: unknown }> = []
const validateFieldGroupListeners: Array<{ handler: (event: Ui5SegmentedButtonValidateFieldGroupEvent, data?: unknown) => unknown, listener?: unknown, data?: unknown }> = []

watch(() => props.items, (value) => {
  const currentSelection = selectedItem.value
  items.value = [...(value.length ? value : props.buttons)]
  selectedItem.value = currentSelection && items.value.includes(currentSelection)
    ? currentSelection
    : items.value.find(item => (item.key ?? '') === selectedKey.value) ?? items.value.find(item => item.visible !== false)
  selectedKey.value = selectedItem.value?.key ?? ''
}, { deep: true })
watch(() => props.buttons, (value) => {
  markButtons(value)
  if (!props.items.length) {
    const currentSelection = selectedItem.value
    items.value = [...value]
    selectedItem.value = currentSelection && items.value.includes(currentSelection)
      ? currentSelection
      : items.value.find(item => (item.key ?? '') === selectedKey.value) ?? items.value.find(item => item.visible !== false)
    selectedKey.value = selectedItem.value?.key ?? ''
  }
}, { deep: true })
watch(() => props.selectedKey, (value) => {
  const nextSelection = items.value.find(item => (item.key ?? '') === value)
  if (nextSelection)
    selectedItem.value = nextSelection
  selectedKey.value = selectedItem.value?.key ?? ''
})
watch(() => props.width, (value) => {
  widthValue.value = normalizeWidth(value)
})
watch(() => props.enabled, (value) => {
  enabledValue.value = value
})
watch(() => props.visible, (value) => {
  visibleValue.value = value
})
watch(() => props.busy, value => busyValue.value = value)
watch(() => props.blocked, value => blockedValue.value = value)
watch(() => props.busyIndicatorDelay, value => busyIndicatorDelayValue.value = value)
watch(() => props.busyIndicatorSize, value => busyIndicatorSizeValue.value = value)
watch(() => props.contentMode, (value) => {
  contentModeValue.value = value
})
watch(() => props.tooltip, (value) => {
  tooltipValue.value = typeof value === 'object' && value ? toRaw(value) : value ?? null
})
watch(() => props.layoutData, value => layoutDataValue.value = value == null ? null : toRaw(value))
watch(() => props.ariaLabelledBy, value => ariaLabelledByIds.value = associationIds(value))
watch(() => props.ariaDescribedBy, value => ariaDescribedByIds.value = associationIds(value))
watch(() => props.fieldGroupIds, value => fieldGroupIds.value = [...value])
watch([busyValue, busyIndicatorDelayValue], ([busy, delay]) => {
  if (busyIndicatorTimer) {
    clearTimeout(busyIndicatorTimer)
    busyIndicatorTimer = undefined
  }
  if (!busy) {
    busyIndicatorVisible.value = false
    return
  }
  if (busyIndicatorVisible.value)
    return
  if (delay <= 0) {
    busyIndicatorVisible.value = true
    return
  }
  busyIndicatorTimer = setTimeout(() => {
    busyIndicatorTimer = undefined
    if (busyValue.value)
      busyIndicatorVisible.value = true
  }, delay)
}, { immediate: true })
watch(busyIndicatorVisible, async (visible) => {
  const document = root.value?.ownerDocument
  const activeElement = document?.activeElement
  const hadFocusInside = Boolean(activeElement && root.value?.contains(activeElement))
  await nextTick()
  if (visible && hadFocusInside) {
    focusBeforeBusy = activeElement instanceof HTMLElement ? activeElement : null
    root.value?.querySelector<HTMLElement>('.sapUiLocalBusyIndicator')?.focus({ preventScroll: true })
  }
  else if (!visible && activeElement?.classList.contains('sapUiLocalBusyIndicator')) {
    if (focusBeforeBusy?.isConnected)
      focusBeforeBusy.focus({ preventScroll: true })
    else
      root.value?.querySelector<HTMLElement>('[tabindex="0"]')?.focus({ preventScroll: true })
    focusBeforeBusy = null
  }
})

function updateNaturalWidth() {
  const element = root.value
  if (!element || inOverflow.value || element.classList.contains('sapMSegmentedButtonNoAutoWidth'))
    return
  const buttonElements = [...element.querySelectorAll<HTMLElement>('.sapMSegBBtn')]
  if (autoWidthApplied || element.classList.contains('sapMSegBFit')) {
    element.style.width = ''
    buttonElements.forEach(button => button.style.width = '')
    element.classList.remove('sapMSegBFit')
    autoWidthApplied = false
  }
  if (contentModeValue.value !== 'EqualSized')
    return
  if (widthValue.value) {
    element.style.width = widthValue.value
    buttonElements.forEach((button, index) => button.style.width = visibleItems.value[index]?.item.width || `${100 / buttonElements.length}%`)
    return
  }
  if (visibleItems.value.some(({ item }) => item.width)) {
    visibleItems.value.forEach(({ item, index }) => {
      const button = getButtonElement(index)
      if (button)
        button.style.width = item.width || ''
    })
    return
  }
  if (!buttonElements.length)
    return
  const maxButtonWidth = Math.max(...buttonElements.map(button => button.getBoundingClientRect().width))
  const naturalWidth = maxButtonWidth * buttonElements.length + 1
  const parentWidth = element.parentElement?.clientWidth ?? Number.POSITIVE_INFINITY
  if (naturalWidth > parentWidth) {
    element.classList.add('sapMSegBFit')
    buttonElements.forEach(button => button.style.width = `${100 / buttonElements.length}%`)
    return
  }
  element.classList.remove('sapMSegBFit')
  element.style.width = `${naturalWidth}px`
  buttonElements.forEach(button => button.style.width = `${100 / buttonElements.length}%`)
  autoWidthApplied = true
}

let densityObserver: MutationObserver | undefined
let parentResizeObserver: ResizeObserver | undefined
onMounted(() => {
  updateNaturalWidth()
  void document.fonts?.ready.then(updateNaturalWidth)
  if (root.value?.parentElement && typeof ResizeObserver !== 'undefined') {
    parentResizeObserver = new ResizeObserver(updateNaturalWidth)
    parentResizeObserver.observe(root.value.parentElement)
  }
  densityObserver = new MutationObserver(updateNaturalWidth)
  densityObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  if (document.body)
    densityObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] })
})
onUpdated(updateNaturalWidth)
onBeforeUnmount(() => {
  if (busyIndicatorTimer)
    clearTimeout(busyIndicatorTimer)
  densityObserver?.disconnect()
  parentResizeObserver?.disconnect()
})

// ItemNavigation items are the enabled, rendered buttons; SAP seeds its focused index with the
// selected button's position among *all* buttons (_focusSelectedButton), clamped to the item range.
const tabStopIndex = computed(() => {
  const navigable = visibleItems.value.filter(({ item }) => enabledValue.value && item.enabled !== false)
  if (!navigable.length)
    return -1
  if (focusedIndex.value >= 0)
    return focusedIndex.value
  const selectedPosition = selectedItem.value ? items.value.indexOf(selectedItem.value) : 0
  return navigable[Math.max(0, Math.min(selectedPosition, navigable.length - 1))]!.index
})

function focusItem(index: number) {
  const tabbable = visibleItems.value.filter(({ item }) => enabledValue.value && item.enabled !== false)
  if (!tabbable.length)
    return
  const target = tabbable.find(({ index: itemIndex }) => itemIndex === index) ?? tabbable[0]!
  focusedIndex.value = target.index
  getButtonElement(target.index)?.focus()
}
function onKeydown(event: KeyboardEvent, item: Ui5SegmentedButtonItem, index: number) {
  pointerFocusedIndex.value = -1
  if (pressedSpaceIndex !== undefined && (event.key === 'Escape' || event.key === 'Shift'))
    pressedSpaceCancelled = true
  if (event.altKey || event.metaKey || (event.ctrlKey && ['Home', 'End', 'PageUp', 'PageDown'].includes(event.key)))
    return
  if (event.key === ' ') {
    if (!event.ctrlKey && !event.metaKey) {
      event.preventDefault()
      pressedSpaceIndex = index
      pressedSpaceCancelled = false
    }
    return
  }
  if (event.key === 'Enter') {
    if (event.ctrlKey)
      return
    event.preventDefault()
    selectItem(item)
    return
  }
  const navigableItems = visibleItems.value.filter(({ item: candidate }) => enabledValue.value && candidate.enabled !== false)
  const current = navigableItems.findIndex(({ index: itemIndex }) => itemIndex === index)
  const rtl = getComputedStyle(root.value ?? document.documentElement).direction === 'rtl'
  const next = event.key === 'ArrowRight' ? current + (rtl ? -1 : 1) : event.key === 'ArrowLeft' ? current + (rtl ? 1 : -1) : event.key === 'Home' || event.key === 'PageUp' ? 0 : event.key === 'End' || event.key === 'PageDown' ? navigableItems.length - 1 : -1
  if (next >= 0 && next < navigableItems.length) {
    event.preventDefault()
    const candidate = navigableItems[next]
    if (candidate)
      focusItem(candidate.index)
  }
}
function onKeyup(event: KeyboardEvent, item: Ui5SegmentedButtonItem, index: number) {
  if (event.key === 'Escape') {
    pressedSpaceIndex = undefined
    pressedSpaceCancelled = false
    return
  }
  if (event.key !== ' ' || pressedSpaceIndex !== index)
    return
  if (!pressedSpaceCancelled)
    selectItem(item)
  pressedSpaceIndex = undefined
  pressedSpaceCancelled = false
}
function makeSelectionEvent(item: Ui5SegmentedButtonItem, previousItem?: Ui5SegmentedButtonItem): Ui5SegmentedButtonSelectionChangeEvent {
  const parameters = Object.freeze({ item, previousItem, selectedKey: item.key ?? '', previousKey: previousItem?.key ?? '' })
  return { type: 'selectionChange', target: api, parameters, getId: () => 'selectionChange', getSource: () => api, getParameter: name => parameters[name], getParameters: () => parameters }
}
function makeSelectEvent(item: Ui5SegmentedButtonItem): Ui5SegmentedButtonSelectEvent {
  const id = item.id || `${controlId.value}-item-${items.value.indexOf(item)}`
  const parameters = Object.freeze({ button: item, id, key: item.key ?? '' })
  return { type: 'select', target: api, parameters, getId: () => 'select', getSource: () => api, getParameter: name => parameters[name], getParameters: () => parameters }
}
function attachSelect(handler: (event: Ui5SegmentedButtonSelectEvent, data?: unknown) => unknown, listener?: unknown) {
  selectListeners.push({ handler, listener })
  return api
}
function detachSelect(handler: (event: Ui5SegmentedButtonSelectEvent, data?: unknown) => unknown, listener?: unknown) {
  const index = selectListeners.findIndex(entry => entry.handler === handler && (listener === undefined || entry.listener === listener))
  if (index >= 0)
    selectListeners.splice(index, 1)
  return api
}
function attachSelectionChange(handler: (event: Ui5SegmentedButtonSelectionChangeEvent, data?: unknown) => unknown, listener?: unknown) {
  selectionChangeListeners.push({ handler, listener })
  return api
}
function detachSelectionChange(handler: (event: Ui5SegmentedButtonSelectionChangeEvent, data?: unknown) => unknown, listener?: unknown) {
  const index = selectionChangeListeners.findIndex(entry => entry.handler === handler && (listener === undefined || entry.listener === listener))
  if (index >= 0)
    selectionChangeListeners.splice(index, 1)
  return api
}
function selectItem(item: Ui5SegmentedButtonItem) {
  if (!enabledValue.value || item.enabled === false)
    return
  const previousItem = selectedItem.value
  const previousKey = selectedKey.value
  const key = item.key ?? ''
  selectedItem.value = item
  selectedKey.value = key
  focusItem(items.value.indexOf(item))
  if (previousKey !== key)
    emit('update:selectedKey', key)
  if (previousItem !== item) {
    const event = makeSelectionEvent(item, previousItem)
    emit('selectionChange', event)
    for (const entry of [...selectionChangeListeners])
      entry.handler.call(entry.listener ?? api, event)
    const selectEvent = makeSelectEvent(item)
    emit('select', selectEvent)
    for (const entry of [...selectListeners])
      entry.handler.call(entry.listener ?? api, selectEvent)
  }
  emit('itemPress', item)
}
function getIndex(item: Ui5SegmentedButtonItem | string) {
  return typeof item === 'string'
    ? items.value.findIndex((entry, index) => entry.id === item || entry.key === item || `${controlId.value}-item-${index}` === item)
    : items.value.indexOf(item)
}
function getItems() {
  return [...items.value]
}
function associationId(value: Ui5SegmentedButtonAssociationValue): string {
  if (typeof value === 'string')
    return value
  if (value && typeof value.getId === 'function')
    return value.getId()
  throw new TypeError('Association values must be strings or controls with getId().')
}
function associationIds(value: Ui5SegmentedButtonProps['ariaLabelledBy']): string[] {
  if (value == null)
    return []
  return (Array.isArray(value) ? value : [value]).map(associationId)
}
function getItemAssociationId(item: Ui5SegmentedButtonItem | undefined): string | null {
  if (!item)
    return null
  const index = items.value.indexOf(item)
  return item.id || (index < 0 ? null : `${controlId.value}-item-${index}`)
}

function getItemDomId(item: Ui5SegmentedButtonItem, index: number) {
  return item.id || `${controlId.value}-item-${index}`
}
/** SegmentedButtonItem#getButton: the li of an item has the id `<item id>-button`. */
function getButtonDomId(item: Ui5SegmentedButtonItem, index: number) {
  return plainButtons.has(toRaw(item)) ? getItemDomId(item, index) : `${getItemDomId(item, index)}-button`
}
function getButtonElement(index: number) {
  const item = items.value[index]
  return item ? root.value?.querySelector<HTMLElement>(`[id="${getButtonDomId(item, index)}"]`) ?? null : null
}

function getVisibleIndex(item: Ui5SegmentedButtonItem) {
  return visibleItems.value.findIndex(({ item: visibleItem }) => visibleItem === item)
}
function getAssociationValue(name: string): string | string[] | null {
  if (name === 'ariaLabelledBy')
    return [...ariaLabelledByIds.value]
  if (name === 'ariaDescribedBy')
    return [...ariaDescribedByIds.value]
  if (name === 'selectedItem' || name === 'selectedButton')
    return getItemAssociationId(selectedItem.value)
  return null
}
function updateAssociationList(name: 'ariaLabelledBy' | 'ariaDescribedBy', value: string[]) {
  const target = name === 'ariaLabelledBy' ? ariaLabelledByIds : ariaDescribedByIds
  const changed = target.value.length !== value.length || value.some((id, index) => id !== target.value[index])
  if (!changed)
    return
  target.value = [...value]
  if (name === 'ariaLabelledBy')
    emit('update:ariaLabelledBy', [...value])
  else
    emit('update:ariaDescribedBy', [...value])
}
function getAssociation(name: string, defaultForCreation?: null | string[]) {
  const metadata = ui5SegmentedButtonMetadata.getManagedAssociation(name)
  if (!metadata)
    throw new Error(`Association "${name}" does not exist in ${api}.`)
  const currentValue = getAssociationValue(name)
  const empty = currentValue == null || (Array.isArray(currentValue) && currentValue.length === 0)
  if (empty && defaultForCreation !== undefined) {
    if (metadata.multiple) {
      if (defaultForCreation !== null && (!Array.isArray(defaultForCreation) || defaultForCreation.length !== 0))
        throw new TypeError(`Default for multiple association "${name}" must be null or an empty array.`)
      if (name === 'ariaLabelledBy')
        updateAssociationList(name, defaultForCreation ?? [])
      else if (name === 'ariaDescribedBy')
        updateAssociationList(name, defaultForCreation ?? [])
    }
    else if (defaultForCreation !== null) {
      throw new TypeError(`Default for single association "${name}" must be null or undefined.`)
    }
    initializedAssociations.add(name)
    return defaultForCreation
  }
  if (empty && !initializedAssociations.has(name))
    return null
  return Array.isArray(currentValue) ? [...currentValue] : currentValue
}
function setAssociation(name: string, value: Ui5SegmentedButtonAssociationValue | null, _suppressInvalidate?: boolean) {
  const metadata = ui5SegmentedButtonMetadata.getManagedAssociation(name)
  if (!metadata)
    throw new Error(`Association "${name}" does not exist in ${api}.`)
  if (metadata.multiple) {
    const ids = value == null ? [] : [associationId(value)]
    if (name === 'ariaLabelledBy' || name === 'ariaDescribedBy')
      updateAssociationList(name, ids)
    initializedAssociations.add(name)
    return api
  }
  if (name === 'selectedItem' || name === 'selectedButton') {
    const id = value == null ? null : associationId(value)
    setSelectedItem(id)
    initializedAssociations.add(name)
    return api
  }
  throw new Error(`Association "${name}" is not supported by ${api}.`)
}
function addAssociation(name: string, value: Ui5SegmentedButtonAssociationValue, _suppressInvalidate?: boolean) {
  const metadata = ui5SegmentedButtonMetadata.getManagedAssociation(name)
  if (!metadata)
    throw new Error(`Association "${name}" does not exist in ${api}.`)
  if (!metadata.multiple)
    throw new Error(`Association '${name}' of ${api} used with wrong cardinality (declared as 0..1).`)
  if (name !== 'ariaLabelledBy' && name !== 'ariaDescribedBy')
    throw new Error(`Association "${name}" is not supported by ${api}.`)
  const target = name === 'ariaLabelledBy' ? ariaLabelledByIds : ariaDescribedByIds
  updateAssociationList(name, [...target.value, associationId(value)])
  initializedAssociations.add(name)
  return api
}
function removeAssociation(name: string, valueOrIndex: Ui5SegmentedButtonAssociationValue | number, _suppressInvalidate?: boolean) {
  const metadata = ui5SegmentedButtonMetadata.getManagedAssociation(name)
  if (!metadata)
    throw new Error(`Association "${name}" does not exist in ${api}.`)
  if (!metadata.multiple)
    throw new Error(`Association '${name}' of ${api} used with wrong cardinality (declared as 0..1).`)
  if (name !== 'ariaLabelledBy' && name !== 'ariaDescribedBy')
    throw new Error(`Association "${name}" is not supported by ${api}.`)
  const target = name === 'ariaLabelledBy' ? ariaLabelledByIds : ariaDescribedByIds
  const candidate = typeof valueOrIndex === 'number' ? valueOrIndex : associationId(valueOrIndex)
  const index = typeof candidate === 'number' ? candidate : target.value.indexOf(candidate)
  if (!Number.isInteger(index) || index < 0 || index >= target.value.length)
    return null
  const [removed] = target.value.splice(index, 1)
  if (name === 'ariaLabelledBy')
    emit('update:ariaLabelledBy', [...target.value])
  else
    emit('update:ariaDescribedBy', [...target.value])
  initializedAssociations.add(name)
  return removed ?? null
}
function removeAllAssociation(name: string, _suppressInvalidate?: boolean) {
  const metadata = ui5SegmentedButtonMetadata.getManagedAssociation(name)
  if (!metadata)
    throw new Error(`Association "${name}" does not exist in ${api}.`)
  if (!metadata.multiple)
    throw new Error(`Association '${name}' of ${api} used with wrong cardinality (declared as 0..1).`)
  if (name !== 'ariaLabelledBy' && name !== 'ariaDescribedBy')
    throw new Error(`Association "${name}" is not supported by ${api}.`)
  const target = name === 'ariaLabelledBy' ? ariaLabelledByIds : ariaDescribedByIds
  const removed = [...target.value]
  updateAssociationList(name, [])
  initializedAssociations.add(name)
  return removed
}
function getAriaLabelledBy() {
  return [...ariaLabelledByIds.value]
}
function addAriaLabelledBy(value: Ui5SegmentedButtonAssociationValue) {
  return addAssociation('ariaLabelledBy', value)
}
function removeAriaLabelledBy(valueOrIndex: Ui5SegmentedButtonAssociationValue | number) {
  return removeAssociation('ariaLabelledBy', valueOrIndex)
}
function removeAllAriaLabelledBy() {
  return removeAllAssociation('ariaLabelledBy')
}
function getAriaDescribedBy() {
  return [...ariaDescribedByIds.value]
}
function addAriaDescribedBy(value: Ui5SegmentedButtonAssociationValue) {
  return addAssociation('ariaDescribedBy', value)
}
function removeAriaDescribedBy(valueOrIndex: Ui5SegmentedButtonAssociationValue | number) {
  return removeAssociation('ariaDescribedBy', valueOrIndex)
}
function removeAllAriaDescribedBy() {
  return removeAllAssociation('ariaDescribedBy')
}
function setTooltip(value: Ui5ElementTooltip) {
  tooltipValue.value = value ?? null
  emit('update:tooltip', tooltipValue.value)
  return api
}
function destroyTooltip() {
  const value = tooltipValue.value
  if (value && typeof value !== 'string')
    value.destroy?.()
  return setTooltip(null)
}

function getLayoutData() {
  return layoutDataValue.value
}

function setLayoutData(value: unknown) {
  layoutDataValue.value = value == null ? null : toRaw(value)
  emit('update:layoutData', layoutDataValue.value)
  return api
}

function destroyLayoutData() {
  const value = layoutDataValue.value as { destroy?: () => unknown } | null
  value?.destroy?.()
  return setLayoutData(null)
}

function getAggregation(name: string, defaultForCreation?: unknown) {
  const metadata = ui5SegmentedButtonMetadata.getManagedAggregation(name)
  if (!metadata)
    throw new Error(`Aggregation "${name}" does not exist in ${api}.`)
  if (name === 'items' || name === 'buttons')
    return items.value
  if (name === 'tooltip')
    return tooltipValue.value
  if (name === 'layoutData')
    return layoutDataValue.value
  return metadata.multiple ? [] : defaultForCreation ?? null
}

function setAggregation(name: string, value: unknown, _suppressInvalidate?: boolean) {
  const metadata = ui5SegmentedButtonMetadata.getManagedAggregation(name)
  if (!metadata)
    throw new Error(`Aggregation "${name}" does not exist in ${api}.`)
  if (metadata.multiple)
    throw new Error(`Aggregation '${name}' of ${api} used with wrong cardinality (declared as 0..n).`)
  if (name === 'tooltip')
    return setTooltip(value as Ui5ElementTooltip)
  if (name === 'layoutData')
    return setLayoutData(value)
  throw new Error(`Aggregation "${name}" is not supported by ${api}.`)
}
function iconGlyph(uri?: string) {
  if (!uri?.startsWith('sap-icon://'))
    return ''
  return sapIconRegistry[uri.slice('sap-icon://'.length)]?.content ?? ''
}

function iconSuppressesMirroring(uri?: string) {
  if (!uri?.startsWith('sap-icon://'))
    return false
  return sapIconRegistry[uri.slice('sap-icon://'.length)]?.suppressMirroring ?? false
}
function iconStyle(uri?: string) {
  return iconGlyph(uri) ? { fontFamily: 'SAP-icons' } : undefined
}
function iconAccessibleName(uri?: string) {
  const iconName = uri?.startsWith('sap-icon://') ? uri.slice('sap-icon://'.length) : ''
  return iconName ? iconName.split('-').map(word => `${word.charAt(0).toUpperCase()}${word.slice(1)}`).join(' ') : undefined
}
function setSelectedKey(key: string) {
  const candidate = items.value.find(item => (item.key ?? '') === key)
  if (!candidate || candidate === selectedItem.value)
    return api
  selectedItem.value = candidate
  selectedKey.value = candidate.key ?? ''
  emit('update:selectedKey', selectedKey.value)
  return api
}
function setSelectedItem(item: Ui5SegmentedButtonItem | string | null) {
  if (item == null || item === '') {
    const defaultItem = items.value.length > 1 ? visibleItems.value[0]?.item : undefined
    selectedItem.value = defaultItem
    const key = defaultItem?.key ?? ''
    if (selectedKey.value !== key)
      emit('update:selectedKey', key)
    selectedKey.value = key
    return api
  }
  const candidate = items.value[getIndex(item)]
  if (candidate) {
    selectedItem.value = candidate
    const key = candidate.key ?? ''
    if (selectedKey.value !== key)
      emit('update:selectedKey', key)
    selectedKey.value = key
  }
  if (!candidate) {
    selectedItem.value = undefined
    selectedKey.value = ''
  }
  return api
}
function selectDefaultItemIfNeeded() {
  if (selectedItem.value)
    return
  const firstVisibleItem = visibleItems.value[0]?.item
  if (firstVisibleItem) {
    selectedItem.value = firstVisibleItem
    selectedKey.value = firstVisibleItem.key ?? ''
  }
}
function addItem(item: Ui5SegmentedButtonItem) {
  items.value.push(item)
  selectDefaultItemIfNeeded()
  return api
}
function insertItem(item: Ui5SegmentedButtonItem, index: number) {
  items.value.splice(Math.max(0, Math.min(index, items.value.length)), 0, item)
  selectDefaultItemIfNeeded()
  return api
}
function removeItem(item: Ui5SegmentedButtonItem | string | number) {
  const index = typeof item === 'number' ? item : getIndex(item)
  if (index < 0 || index >= items.value.length)
    return undefined
  const [removed] = items.value.splice(index, 1)
  if (removed === selectedItem.value) {
    const nextSelection = items.value[0]
    const key = nextSelection?.key ?? ''
    selectedItem.value = nextSelection
    if (selectedKey.value !== key)
      emit('update:selectedKey', key)
    selectedKey.value = key
  }
  return removed
}
function removeAllItems() {
  const removed = items.value.splice(0)
  selectedItem.value = undefined
  selectedKey.value = ''
  emit('update:selectedKey', '')
  return removed
}
function createButton(text: string | null, icon: string | null = null, enabled = true, textDirection: 'Inherit' | 'LTR' | 'RTL' = 'Inherit') {
  const item: Ui5SegmentedButtonItem = { enabled, textDirection }
  if (text !== null)
    item.text = text
  if (icon !== null)
    item.icon = icon
  markButtons([item])
  addItem(item)
  return item
}
function getButtons() {
  return getItems()
}
function getAccessibilityInfo() {
  return {
    role: 'listbox' as const,
    type: 'Segmented Button' as const,
    description: selectedItem.value?.text || getTooltipAsString(selectedItem.value?.tooltip) || '',
    focusable: enabledValue.value && visibleValue.value,
    enabled: enabledValue.value,
  }
}
function isFocusable() {
  const focusDomRef = api.getFocusDomRef()
  const document = focusDomRef?.ownerDocument
  const view = document?.defaultView
  if (!focusDomRef || !document || !view || focusDomRef.tabIndex < 0 || focusDomRef.getClientRects().length === 0)
    return false

  let current: Element | null = focusDomRef
  let visibleIntersection: [number, number, number, number] | undefined
  while (!visibleIntersection && current) {
    const rect = current.getBoundingClientRect()
    const left = Math.max(0, rect.left)
    const top = Math.max(0, rect.top)
    const right = Math.min(view.innerWidth, rect.right)
    const bottom = Math.min(view.innerHeight, rect.bottom)
    if (left < right && top < bottom)
      visibleIntersection = [left, top, right, bottom]
    current = current.parentElement ?? (current.getRootNode() instanceof ShadowRoot ? (current.getRootNode() as ShadowRoot).host : null)
  }
  if (!visibleIntersection)
    return false

  const [left, top, right, bottom] = visibleIntersection
  const elements = document.elementsFromPoint(Math.floor((left + right) / 2), Math.floor((top + bottom) / 2))
  const focusIndex = elements.findIndex(element => element.contains(focusDomRef))
  const blockLayerIndex = elements.findIndex(element => element.classList.contains('sapUiBLy') || element.classList.contains('sapUiBlockLayer'))
  return blockLayerIndex === -1 || focusIndex < blockLayerIndex
}
function setVisible(value: boolean | null) {
  const next = value ?? true
  if (typeof next !== 'boolean')
    throw new TypeError('Property "visible" of sap.m.SegmentedButton must be a boolean')
  if (visibleValue.value === next)
    return api
  visibleValue.value = next
  emit('update:visible', next)
  return api
}

function getProperty(name: string) {
  if (!ui5SegmentedButtonMetadata.getManagedProperty(name))
    throw new Error(`Property "${name}" does not exist in ${api}.`)
  switch (name) {
    case 'width': return widthValue.value
    case 'enabled': return enabledValue.value
    case 'visible': return visibleValue.value
    case 'fieldGroupIds': return [...fieldGroupIds.value]
    case 'busy': return busyValue.value
    case 'blocked': return blockedValue.value
    case 'busyIndicatorDelay': return busyIndicatorDelayValue.value
    case 'busyIndicatorSize': return busyIndicatorSizeValue.value
    case 'selectedKey': return selectedKey.value
    case 'contentMode': return contentModeValue.value
    default: return ui5SegmentedButtonMetadata.getPropertyDefaults()[name]
  }
}

function setProperty(name: string, value: unknown, _suppressInvalidate?: boolean) {
  if (!ui5SegmentedButtonMetadata.getManagedProperty(name))
    throw new Error(`Property "${name}" does not exist in ${api}.`)
  switch (name) {
    case 'width':
      widthValue.value = normalizeWidth(value)
      return api
    case 'enabled':
      if (typeof value !== 'boolean')
        throw new TypeError('Property "enabled" of sap.m.SegmentedButton must be a boolean')
      enabledValue.value = value
      return api
    case 'visible': return setVisible(value as boolean | null)
    case 'selectedKey':
      if (typeof value !== 'string')
        throw new TypeError('Property "selectedKey" of sap.m.SegmentedButton must be a string')
      return setSelectedKey(value)
    case 'contentMode':
      if (value !== 'EqualSized' && value !== 'ContentFit')
        throw new TypeError('Property "contentMode" of sap.m.SegmentedButton must be "EqualSized" or "ContentFit"')
      contentModeValue.value = value
      return api
    case 'fieldGroupIds':
      return setFieldGroupIds(value as string[])
    case 'busy':
      return setBusy(value as boolean)
    case 'blocked':
      return setBlocked(value as boolean)
    case 'busyIndicatorDelay':
      return setBusyIndicatorDelay(value as number)
    case 'busyIndicatorSize':
      return setBusyIndicatorSize(value as Ui5SegmentedButtonProps['busyIndicatorSize'])
    default:
      throw new Error(`Property "${name}" is not supported by ${api}.`)
  }
}

function setFieldGroupIds(value: string[]) {
  if (!Array.isArray(value) || value.some(id => typeof id !== 'string'))
    throw new TypeError('Property "fieldGroupIds" of sap.m.SegmentedButton must be an array of strings')
  fieldGroupIds.value = [...value]
  emit('update:fieldGroupIds', [...value])
  return api
}

function setBusy(value: boolean) {
  if (typeof value !== 'boolean')
    throw new TypeError('Property "busy" of sap.m.SegmentedButton must be a boolean')
  busyValue.value = value
  emit('update:busy', value)
  return api
}

function setBlocked(value: boolean) {
  if (typeof value !== 'boolean')
    throw new TypeError('Property "blocked" of sap.m.SegmentedButton must be a boolean')
  blockedValue.value = value
  emit('update:blocked', value)
  return api
}

function setBusyIndicatorDelay(value: number) {
  if (!Number.isInteger(value))
    throw new TypeError('Property "busyIndicatorDelay" of sap.m.SegmentedButton must be an integer')
  busyIndicatorDelayValue.value = value
  emit('update:busyIndicatorDelay', value)
  return api
}

function setBusyIndicatorSize(value: Ui5SegmentedButtonProps['busyIndicatorSize']) {
  const accepted: NonNullable<Ui5SegmentedButtonProps['busyIndicatorSize']>[] = ['Auto', 'Small', 'Medium', 'Large', 'Section']
  if (!accepted.includes(value as NonNullable<Ui5SegmentedButtonProps['busyIndicatorSize']>))
    throw new TypeError(`Property "busyIndicatorSize" of sap.m.SegmentedButton must be one of: ${accepted.join(', ')}`)
  busyIndicatorSizeValue.value = value as NonNullable<Ui5SegmentedButtonProps['busyIndicatorSize']>
  emit('update:busyIndicatorSize', busyIndicatorSizeValue.value)
  return api
}

function checkFieldGroupIds(value?: string | string[]) {
  const requested = typeof value === 'string' ? (value ? value.split(',') : []) : value
  if (requested === undefined || requested === null)
    return fieldGroupIds.value.length > 0
  if (!Array.isArray(requested))
    return false
  return requested.every(id => fieldGroupIds.value.includes(id))
}

function makeValidateFieldGroupEvent(ids: string[]): Ui5SegmentedButtonValidateFieldGroupEvent {
  const parameters = Object.freeze({ fieldGroupIds: [...ids] })
  return { type: 'validateFieldGroup', target: api, parameters, getId: () => 'validateFieldGroup', getSource: () => api, getParameter: () => [...parameters.fieldGroupIds], getParameters: () => parameters }
}

function triggerValidateFieldGroup(ids: string[]) {
  if (!Array.isArray(ids) || ids.some(id => typeof id !== 'string'))
    throw new TypeError('fieldGroupIds must be an array of strings')
  const event = makeValidateFieldGroupEvent(ids)
  emit('validateFieldGroup', event)
  for (const entry of [...validateFieldGroupListeners])
    entry.handler.call(entry.listener ?? api, event, entry.data)
}

function attachValidateFieldGroup(handler: (event: Ui5SegmentedButtonValidateFieldGroupEvent, data?: unknown) => unknown, listener?: unknown, data?: unknown) {
  validateFieldGroupListeners.push({ handler, listener, data })
  return api
}

function detachValidateFieldGroup(handler: (event: Ui5SegmentedButtonValidateFieldGroupEvent, data?: unknown) => unknown, listener?: unknown) {
  const index = validateFieldGroupListeners.findIndex(entry => entry.handler === handler && (listener === undefined || entry.listener === listener))
  if (index >= 0)
    validateFieldGroupListeners.splice(index, 1)
  return api
}

function prop(name: string): unknown
function prop(name: string, value: unknown): unknown
function prop(name: string, value?: unknown) {
  return arguments.length === 1 ? getProperty(name) : setProperty(name, value)
}

function allowTextSelection(value: boolean) {
  textSelectionAllowed.value = value
  root.value?.classList.toggle('sapUiSelectable', value)
  return api
}
function getOverflowToolbarConfig() {
  return {
    canOverflow: true as const,
    listenForEvents: ['selectionChange'] as ['selectionChange'],
    autoCloseEvents: ['selectionChange'] as ['selectionChange'],
    propsUnrelatedToSize: ['enabled', 'selectedKey'] as ['enabled', 'selectedKey'],
    invalidationEvents: ['_containerWidthChanged'] as ['_containerWidthChanged'],
    onBeforeEnterOverflow: () => setInOverflow(true),
    onAfterExitOverflow: () => setInOverflow(false),
  }
}

function setInOverflow(value: boolean) {
  inOverflow.value = value || Boolean(props._forcedSelectMode)
  return api
}
watch(() => props._forcedSelectMode, value => inOverflow.value = Boolean(value), { immediate: true })

const overflowSelectedKey = computed(() => {
  const index = visibleItems.value.findIndex(({ item }) => item === selectedItem.value)
  return String(Math.max(index, 0))
})

function onOverflowChange(key: string) {
  const item = visibleItems.value[Number(key)]?.item
  if (item)
    selectItem(item)
}

const controlStyleClassApi = createUi5ControlStyleClassApi(
  () => styleClasses.value,
  (value) => { styleClasses.value = value },
  () => root.value,
  () => api,
)
api = {
  getId: () => controlId.value,
  getIdForLabel: () => controlId.value,
  getDomRef: () => root.value,
  getFocusDomRef: () => root.value?.querySelector<HTMLElement>('[tabindex="0"]') ?? null,
  isFocusable,
  getMetadata: () => ui5SegmentedButtonMetadata,
  isA: name => ui5SegmentedButtonMetadata.isA(name),
  toString: () => `Control sap.m.SegmentedButton#${controlId.value}`,
  focus: () => {
    pointerFocusedIndex.value = -1
    focusItem(selectedItem.value ? items.value.indexOf(selectedItem.value) : visibleItems.value[0]?.index ?? -1)
  },
  allowTextSelection,
  ...controlStyleClassApi,
  getItems,
  getSelectedKey: () => selectedKey.value,
  setSelectedKey,
  getSelectedItem: () => getItemAssociationId(selectedItem.value),
  setSelectedItem,
  getWidth: () => widthValue.value,
  setWidth: (value) => {
    widthValue.value = normalizeWidth(value)
    return api
  },
  getEnabled: () => enabledValue.value,
  setEnabled: (value) => {
    enabledValue.value = value
    return api
  },
  getVisible: () => visibleValue.value,
  setVisible,
  getBusy: () => busyValue.value,
  setBusy,
  isBusy: () => busyValue.value,
  getBlocked: () => blockedValue.value,
  setBlocked,
  getBusyIndicatorDelay: () => busyIndicatorDelayValue.value,
  setBusyIndicatorDelay,
  getBusyIndicatorSize: () => busyIndicatorSizeValue.value,
  setBusyIndicatorSize,
  getFieldGroupIds: () => [...fieldGroupIds.value],
  setFieldGroupIds,
  checkFieldGroupIds,
  getControlsByFieldGroupId: () => [],
  triggerValidateFieldGroup,
  attachValidateFieldGroup,
  detachValidateFieldGroup,
  getProperty,
  setProperty,
  prop,
  attachSelect,
  detachSelect,
  attachSelectionChange,
  detachSelectionChange,
  getTooltip: () => tooltipValue.value,
  getTooltip_AsString: () => getTooltipAsString(tooltipValue.value),
  getTooltip_Text: () => getTooltipText(tooltipValue.value),
  setTooltip,
  destroyTooltip,
  getLayoutData,
  setLayoutData,
  destroyLayoutData,
  getAggregation,
  setAggregation,
  getContentMode: () => contentModeValue.value,
  setContentMode: (value) => {
    contentModeValue.value = value
    return api
  },
  addItem,
  insertItem,
  removeItem,
  removeAllItems,
  indexOfItem: getIndex,
  createButton,
  getButtons,
  addButton: (item: Ui5SegmentedButtonItem) => {
    markButtons([item])
    return addItem(item)
  },
  insertButton: (item: Ui5SegmentedButtonItem, index: number) => {
    markButtons([item])
    return insertItem(item, index)
  },
  removeButton: removeItem,
  removeAllButtons: removeAllItems,
  getSelectedButton: () => getItemAssociationId(selectedItem.value),
  setSelectedButton: setSelectedItem,
  getAssociation,
  setAssociation,
  addAssociation,
  removeAssociation,
  removeAllAssociation,
  getAriaLabelledBy,
  addAriaLabelledBy,
  removeAriaLabelledBy,
  removeAllAriaLabelledBy,
  getAriaDescribedBy,
  addAriaDescribedBy,
  removeAriaDescribedBy,
  removeAllAriaDescribedBy,
  getAccessibilityInfo,
  getFormFormattedValue: () => selectedItem.value?.text,
  getFormValueProperty: () => 'selectedKey',
  getFormObservingProperties: () => ['selectedKey'],
  getFormRenderAsControl: () => false,
  getFormDoNotAdjustWidth: () => true,
  _getToolbarInteractive: () => true,
  getOverflowToolbarConfig,
}
defineExpose(withUi5ControlBase(api, ui5SegmentedButtonMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <div
    v-if="visibleValue && inOverflow"
    v-bind="$attrs"
    :id="controlId"
    ref="root"
    class="sapMSegBSelectWrapper"
    :class="[styleClasses, { sapUiSelectable: textSelectionAllowed, sapUiLocalBusy: busyIndicatorVisible }]"
    :style="busyIndicatorVisible || blockedValue ? { position: 'relative' } : undefined"
    :title="tooltipString || undefined"
    :aria-busy="busyIndicatorVisible ? 'true' : undefined"
  >
    <Ui5Select
      :id="`${controlId}-select`"
      :items="visibleItems.map(({ item }, index) => ({ key: String(index), text: item.text || getTooltipText(item.tooltip) || '', disabled: !enabledValue || item.enabled === false }))"
      :model-value="overflowSelectedKey"
      :enabled="enabledValue"
      :inert="busyIndicatorVisible || blockedValue || undefined"
      class="sapMSegBSelectWrapper"
      :tooltip="tooltipString || ''"
      :aria-label="ariaLabel || undefined"
      :aria-labelled-by="[...ariaLabelledByIds, ...ariaDescribedByIds]"
      @change="onOverflowChange"
    />
    <Ui5LocalBusyIndicator v-if="busyIndicatorVisible" :id="`${controlId}-busyIndicator`" class="sapUiBlockLayer" :size="busyIndicatorSizeValue" :label="busyLabel" :value-text="busyValueText" />
    <div v-else-if="blockedValue" :id="`${controlId}-blockedLayer`" class="sapUiBlockLayer sapUiBlockLayerOnly" tabindex="0" />
  </div>
  <span
    v-else-if="!visibleValue"
    :id="`sap-ui-invisible-${controlId}`"
    :data-sap-ui="`sap-ui-invisible-${controlId}`"
    aria-hidden="true"
    class="sapUiHiddenPlaceholder"
  />
  <ul
    v-else
    v-bind="$attrs"
    :id="controlId" ref="root" class="sapMSegB" :class="[styleClasses, `sapMSegB${contentModeValue}`, { sapMSegBIcons: allIcons, sapUiSelectable: textSelectionAllowed, sapUiLocalBusy: busyIndicatorVisible }]"
    :style="controlStyle" :title="tooltipString || undefined" :aria-busy="busyIndicatorVisible ? 'true' : undefined"
    role="listbox" aria-orientation="horizontal" aria-multiselectable="false" :aria-label="ariaLabel || undefined"
    :aria-labelledby="ariaLabelledBy || undefined" :aria-describedby="ariaDescribedBy || undefined" :aria-disabled="enabledValue ? undefined : 'true'" tabindex="-1"
  >
    <template v-for="(item, index) in items" :key="item.id || `${item.key ?? 'segment'}-${index}`">
      <li
        v-if="item.visible !== false"
        :id="getButtonDomId(item, index)"
        class="sapMSegBBtn" :class="[
          item.class,
          { sapMSegBBtnFocusable: enabledValue && item.enabled !== false,
            sapMBtnFocusFromTouch: pointerFocusedIndex === index,
            sapMSegBBtnDis: !enabledValue || item.enabled === false,
            sapMSegBBtnSel: selectedItem === item,
            sapMSegBBtnMixed: Boolean(item.icon && item.text),
            sapMSegBBtnIcon: Boolean(item.icon && !item.text),
            sapMSegBtnLastVisibleButton: lastVisibleIndex === index },
        ]"
        :style="contentModeValue === 'EqualSized' && (item.width || widthValue) ? { width: item.width || `${100 / visibleItems.length}%` } : undefined"
        :tabindex="enabledValue && item.enabled !== false && !busyIndicatorVisible && !blockedValue && tabStopIndex === index ? 0 : -1"
        :inert="busyIndicatorVisible || blockedValue || undefined"
        :dir="item.textDirection && item.textDirection !== 'Inherit' ? item.textDirection.toLowerCase() : undefined"
        :title="getTooltipText(item.tooltip) || (item.icon && !item.text ? item.icon : undefined)" :aria-label="item.text ? undefined : getTooltipText(item.tooltip) || iconAccessibleName(item.icon)" :aria-describedby="selectionDescriptionId" role="option"
        :aria-selected="selectedItem === item ? 'true' : 'false'" :aria-disabled="!enabledValue || item.enabled === false ? 'true' : undefined"
        :aria-posinset="getVisibleIndex(item) + 1" :aria-setsize="visibleItems.length"
        @mousedown="focusItem(index); pointerFocusedIndex = index" @focusout="pointerFocusedIndex === index && (pointerFocusedIndex = -1)" @click="selectItem(item)" @keydown="onKeydown($event, item, index)" @keyup="onKeyup($event, item, index)"
      >
        <div class="sapMSegBBtnInnerWrapper">
          <div class="sapMSegBBtnInner">
            <img v-if="item.icon && !iconGlyph(item.icon)" class="sapMImg" :src="item.icon" alt="" aria-hidden="true"><span v-else-if="item.icon" class="sapUiIcon sapMBtnCustomIcon sapMBtnIcon sapMBtnIconLeft" :class="{ sapUiIconMirrorInRTL: !iconSuppressesMirroring(item.icon) }" :style="iconStyle(item.icon)" :data-sap-ui-icon-content="iconGlyph(item.icon)" aria-hidden="true" />{{ item.text }}
          </div>
        </div>
      </li>
      <li v-else :id="`sap-ui-invisible-${getItemDomId(item, index)}`" :data-sap-ui="`sap-ui-invisible-${getItemDomId(item, index)}`" aria-hidden="true" class="sapUiHiddenPlaceholder" />
    </template>
    <Ui5LocalBusyIndicator v-if="busyIndicatorVisible" :id="`${controlId}-busyIndicator`" class="sapUiBlockLayer" :size="busyIndicatorSizeValue" :label="busyLabel" :value-text="busyValueText" />
    <div v-else-if="blockedValue" :id="`${controlId}-blockedLayer`" class="sapUiBlockLayer sapUiBlockLayerOnly" tabindex="0" />
  </ul>
</template>

<style scoped>
/* SAP pads the icon of an icon-only button (7px each side) on a 1rem wide icon: that needs content-box, which a global
   border-box reset (Tailwind/UnoCSS) overrides, collapsing the buttons to ~19px. */
.sapMSegBIcons .sapUiIcon {
  box-sizing: content-box;
}
</style>
