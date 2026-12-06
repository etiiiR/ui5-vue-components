<script setup lang="ts">
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5WheelSliderEvent, Ui5WheelSliderItem, Ui5WheelSliderProperty, Ui5WheelSliderProps, Ui5WheelSliderPublicApi, Ui5WheelSliderSelectionEvent } from './ui5WheelSlider'
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, reactive, ref, toRaw, useId, watch } from 'vue'
import { applyUi5PropChanges } from './internal/useUi5PropState'
import Ui5Button from './Ui5Button.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { getUi5TimePickerMessage } from './ui5TimePickerMessages'
import { ui5WheelSliderMetadata } from './ui5WheelSliderMetadata'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5WheelSliderProps & { timePicker?: boolean, timePickerEnabled?: boolean, timePickerLocale?: string }>(), {
  id: undefined,
  visible: true,
  selectedKey: null,
  isCyclic: true,
  label: null,
  isExpanded: false,
  items: () => [],
})
const emit = defineEmits<{
  'update:selectedKey': [value: string | null]
  'update:visible': [value: boolean]
  'update:isCyclic': [value: boolean]
  'update:label': [value: string | null]
  'update:isExpanded': [value: boolean]
  'update:items': [value: Ui5WheelSliderItem[]]
  'selectedKeyChange': [event: Ui5WheelSliderSelectionEvent]
  'expanded': [event: Ui5WheelSliderEvent]
  'collapsed': [event: Ui5WheelSliderEvent]
}>()

const values = reactive({ ...props })
const root = ref<HTMLDivElement | null>(null)
const inner = ref<HTMLDivElement | null>(null)
const selectionFrameTop = ref(0)
const listMargins = reactive({ top: 0, bottom: 0 })
const generatedId = useId()
const id = computed(() => values.id || `ui5-wheel-slider-${generatedId}`)
const expanded = ref<boolean | null>(null)
const items = computed(() => values.items ?? [])
const selectedItemIndex = computed(() => {
  if (!values.selectedKey)
    return 0
  return items.value.findIndex(item => item.key === values.selectedKey)
})
const effectiveSelectedIndex = computed(() => Math.max(0, selectedItemIndex.value))
const timePickerSelectionOffset = ref(0)
const renderedItems = computed(() => {
  const count = items.value.length
  if (!count)
    return []
  const selected = effectiveSelectedIndex.value
  if (props.timePicker) {
    const repeats = values.isCyclic ? Math.max(3, Math.ceil(50 / count)) : 1
    const selectedPosition = values.isCyclic ? count * (selected >= timePickerSelectionOffset.value ? Math.floor(repeats / 2) : Math.ceil(repeats / 2)) + selected : selected
    return Array.from({ length: count * repeats }, (_, position) => ({ item: items.value[position % count]!, index: position % count, offset: position - selectedPosition }))
  }
  const minimum = values.isCyclic ? selected - 60 : Math.max(selected - 60, 0)
  const maximum = values.isCyclic ? selected + 60 : Math.min(selected + 60, count - 1)
  const result: Array<{ item: Ui5WheelSliderItem, index: number, offset: number }> = []
  for (let renderedIndex = minimum; renderedIndex <= maximum; renderedIndex++) {
    let index = renderedIndex
    while (index < 0)
      index += count
    while (index >= count)
      index -= count
    result.push({ item: items.value[index]!, index, offset: renderedIndex - selected })
  }
  return result
})
const classes = computed(() => props.timePicker
  ? { root: 'sapMTPColumn', expanded: 'sapMTPSliderExpanded', short: 'sapMTimePickerSliderShort', label: 'sapMTimePickerLabel', arrows: 'sapMTimePickerItemArrows', inner: 'sapMTimePickerSlider', frame: 'sapMTPPickerSelectionFrame', item: 'sapMTimePickerItem', selected: 'sapMTimePickerItemSelected' }
  : { root: 'sapMWS', expanded: 'sapMWSExpanded', short: 'sapMWSShort', label: 'sapMWSLabel', arrows: 'sapMWSArrows', inner: 'sapMWSInner', frame: 'sapMWSSelectionFrame', item: 'sapMWSItem', selected: 'sapMWSItemSelected' })
const frameTop = ref(0)
const enabled = computed(() => !props.timePicker || props.timePickerEnabled !== false)
const valuesClass = computed(() => items.value.length > 2 && items.value.length < 13 ? `SliderValues${items.value.length}` : undefined)
const isPhone = () => document.documentElement.classList.contains('sap-phone') || (!props.timePicker && window.matchMedia?.('(max-width: 599px)').matches === true)
const listeners = {
  expanded: new Set<(event: Ui5WheelSliderEvent) => void>(),
  collapsed: new Set<(event: Ui5WheelSliderEvent) => void>(),
  selectedKeyChange: new Set<(event: Ui5WheelSliderSelectionEvent) => void>(),
}
let scrollTimer: ReturnType<typeof setTimeout> | undefined
let suppressScrollUntil = 0
let dragStartY: number | null = null
let dragStartTop = 0
let dragMoved = false
let typeBuffer = ''
let typeBufferTimer: ReturnType<typeof setTimeout> | undefined
let api!: Ui5WheelSliderPublicApi

watch(() => ({ ...props }), (next, previous) => {
  const previousExpanded = values.isExpanded
  applyUi5PropChanges(next, previous, values)
  if (expanded.value !== null && previousExpanded !== values.isExpanded)
    dispatchExpandedEvent(values.isExpanded)
})
watch(() => [values.selectedKey, values.isCyclic, values.isExpanded, values.items] as const, async () => {
  await updateScrollPosition()
})

function getItemHeight() {
  const first = inner.value?.querySelector<HTMLElement>(`.${classes.value.item}`)
  const height = first?.getBoundingClientRect().height
  if (height)
    return height
  return root.value?.closest('.sapUiSizeCompact') || document.documentElement.classList.contains('sapUiSizeCompact') ? 32 : 48
}
function getContainerBorder() {
  const container = props.timePicker ? root.value?.closest('.sapMTimePickerContainer') : null
  return container ? Number.parseFloat(getComputedStyle(container).borderTopWidth) || 0 : 0
}
function getSelectionOffset() {
  if (!values.isCyclic || !values.isExpanded || !root.value)
    return 0
  const rootTop = root.value.getBoundingClientRect().top
  const innerTop = inner.value?.getBoundingClientRect().top ?? rootTop + 32
  return Math.max(0, selectionFrameTop.value + getContainerBorder() - (innerTop - rootTop))
}
async function updateScrollPosition() {
  await nextTick()
  if (!inner.value || !items.value.length)
    return
  const itemHeight = getItemHeight()
  const rootHeight = root.value?.getBoundingClientRect().height ?? 0
  selectionFrameTop.value = values.isExpanded ? (rootHeight - itemHeight + 32) / 2 : 0
  const rootTop = root.value?.getBoundingClientRect().top ?? 0
  const containerTop = root.value?.closest('.sapMTimePickerContainer')?.getBoundingClientRect().top ?? rootTop
  frameTop.value = selectionFrameTop.value + (props.timePicker ? rootTop - containerTop : 0)
  const expandedInnerTop = values.isExpanded ? (inner.value.getBoundingClientRect().top - rootTop) : 0
  listMargins.top = values.isCyclic || !values.isExpanded ? 0 : Math.max(0, selectionFrameTop.value + getContainerBorder() - expandedInnerTop)
  listMargins.bottom = values.isCyclic ? 0 : Math.max(0, inner.value.clientHeight - listMargins.top - itemHeight)
  const selected = effectiveSelectedIndex.value
  const repeats = Math.max(3, Math.ceil(50 / items.value.length))
  const renderedSelected = props.timePicker
    ? values.isCyclic
      ? items.value.length * (selected * itemHeight >= getSelectionOffset() ? Math.floor(repeats / 2) : Math.ceil(repeats / 2)) + selected
      : selected
    : values.isCyclic ? 60 : selected - Math.max(selected - 60, 0)
  timePickerSelectionOffset.value = getSelectionOffset() / itemHeight
  suppressScrollUntil = Date.now() + 150
  const scrollTop = renderedSelected * itemHeight - getSelectionOffset()
  inner.value.scrollTop = scrollTop
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => {
      if (!inner.value || effectiveSelectedIndex.value !== selected)
        return
      inner.value.scrollTop = scrollTop
      suppressScrollUntil = Date.now() + 150
    })
  }
  updateSelectionAnnouncement()
}
function updateSelectionAnnouncement() {
  const text = items.value[effectiveSelectedIndex.value]?.text ?? ''
  const announcement = text.length > 1 && text.startsWith('0') ? text.slice(1) : text
  const description = root.value?.querySelector<HTMLElement>('.sapUiInvisibleText')
  if (description)
    description.textContent = announcement
}
function makeSelectionEvent(newKey: string): Ui5WheelSliderSelectionEvent {
  const parameters = Object.freeze({ newKey })
  return {
    type: 'selectedKeyChange',
    target: api,
    parameters,
    getId: () => 'selectedKeyChange',
    getSource: () => api,
    getParameter: name => parameters[name],
    getParameters: () => parameters,
  }
}
function makeSliderEvent(type: Ui5WheelSliderEvent['type']): Ui5WheelSliderEvent {
  const parameters = Object.freeze({})
  return {
    type,
    target: api,
    parameters,
    getId: () => type,
    getSource: () => api,
    getParameter: () => undefined,
    getParameters: () => parameters,
  }
}
function notifySelectionChange(newKey: string) {
  const event = makeSelectionEvent(newKey)
  emit('selectedKeyChange', event)
  for (const listener of listeners.selectedKeyChange)
    listener(event)
}
function selectItem(index: number, notify = true) {
  if (!enabled.value || !items.value.length)
    return
  const nextIndex = values.isCyclic
    ? (index % items.value.length + items.value.length) % items.value.length
    : Math.max(0, Math.min(items.value.length - 1, index))
  const nextKey = items.value[nextIndex]?.key ?? ''
  if (nextKey === values.selectedKey)
    return
  values.selectedKey = nextKey
  emit('update:selectedKey', nextKey)
  if (notify)
    notifySelectionChange(nextKey)
  void updateScrollPosition()
}
function setProperty(name: Ui5WheelSliderProperty, value: string | boolean | null) {
  switch (name) {
    case 'visible':
      values.visible = value == null ? true : Boolean(value)
      emit('update:visible', values.visible)
      if (values.visible)
        void updateScrollPosition()
      break
    case 'selectedKey':
      setSelectedKey(value as string | null)
      break
    case 'isCyclic':
      setIsCyclic(Boolean(value))
      break
    case 'label':
      setLabel(value as string | null)
      break
    case 'isExpanded':
      setIsExpanded(Boolean(value))
      break
  }
  return api
}
function setVisible(value: boolean) {
  return setProperty('visible', value)
}
function setSelectedKey(value: string | null, _rerender = false) {
  values.selectedKey = value
  emit('update:selectedKey', value)
  void updateScrollPosition()
  return api
}
function dispatchExpandedEvent(expand: boolean, suppressEvent = false) {
  if (expanded.value === expand)
    return
  expanded.value = expand
  values.isExpanded = expand
  emit('update:isExpanded', expand)
  if (suppressEvent || !root.value)
    return
  const event = new Event(expand ? 'expanded' : 'collapsed', { bubbles: true })
  root.value.dispatchEvent(event)
  const apiEvent = makeSliderEvent(expand ? 'expanded' : 'collapsed')
  if (expand)
    emit('expanded', apiEvent)
  else
    emit('collapsed', apiEvent)
  for (const listener of listeners[expand ? 'expanded' : 'collapsed'])
    listener(apiEvent)
  void updateScrollPosition()
}
function setIsExpanded(value: boolean, suppressEvent = false) {
  values.isExpanded = value
  dispatchExpandedEvent(value, suppressEvent)
  return api
}
function setIsCyclic(value: boolean) {
  values.isCyclic = value
  emit('update:isCyclic', value)
  void updateScrollPosition()
  return api
}
function setLabel(value: string | null) {
  values.label = value
  emit('update:label', value)
  return api
}
function getItems() {
  return items.value.map(item => toRaw(item))
}
function setItems(next: Ui5WheelSliderItem[]) {
  values.items = [...next]
  emit('update:items', [...next])
  return api
}
function updateItems(update: (current: Ui5WheelSliderItem[]) => Ui5WheelSliderItem[]) {
  return setItems(update(getItems()))
}
function attach(name: 'expanded' | 'collapsed', handler: (event: Ui5WheelSliderEvent) => void) {
  listeners[name].add(handler as never)
  return api
}
function detach(name: 'expanded' | 'collapsed', handler: (event: Ui5WheelSliderEvent) => void) {
  listeners[name].delete(handler as never)
  return api
}
function attachSelection(handler: (event: Ui5WheelSliderSelectionEvent) => void) {
  listeners.selectedKeyChange.add(handler)
  return api
}
function detachSelection(handler: (event: Ui5WheelSliderSelectionEvent) => void) {
  listeners.selectedKeyChange.delete(handler)
  return api
}
function handleFocusIn() {
  if (enabled.value && (props.timePicker || !isPhone()) && !values.isExpanded)
    setIsExpanded(true)
}
function handleFocusOut(event: FocusEvent) {
  const related = event.relatedTarget
  if (related instanceof Element && related.closest(`.${classes.value.arrows}`))
    return
  if (!isPhone() && values.isExpanded)
    setIsExpanded(false)
}
function handleRootClick(event: MouseEvent) {
  if (!values.isExpanded) {
    if (isPhone())
      setIsExpanded(true)
    else
      root.value?.focus()
    return
  }
  if (!(event.target instanceof Element) || !event.target.closest(`.${classes.value.item}`)) {
    root.value?.focus()
    updateSelectionAnnouncement()
  }
}
function handleItemClick(item: Ui5WheelSliderItem, event: MouseEvent) {
  event.stopPropagation()
  if (!enabled.value || dragMoved)
    return
  if (!values.isExpanded) {
    if (props.timePicker) {
      setIsExpanded(true)
      root.value?.focus()
    }
    return
  }
  const key = item.key ?? ''
  const index = items.value.findIndex(candidate => toRaw(candidate) === toRaw(item))
  if (index >= 0) {
    values.selectedKey = key
    emit('update:selectedKey', key)
    notifySelectionChange(key)
    void updateScrollPosition()
  }
}
function handleScroll() {
  if (!values.isExpanded || !inner.value || Date.now() < suppressScrollUntil)
    return
  if (scrollTimer)
    clearTimeout(scrollTimer)
  scrollTimer = setTimeout(() => {
    if (!inner.value || !items.value.length)
      return
    const renderedIndex = Math.round((inner.value.scrollTop + getSelectionOffset()) / getItemHeight())
    const entry = renderedItems.value[Math.max(0, Math.min(renderedItems.value.length - 1, renderedIndex))]
    if (entry)
      selectItem(entry.index)
  }, 100)
}
function handleWheel(event: WheelEvent) {
  event.preventDefault()
  event.stopPropagation()
  if (!values.isExpanded || !event.deltaY)
    return
  const unit = props.timePicker ? event.deltaMode === 1 ? 3 : 120 : getItemHeight()
  const amount = Math.max(1, props.timePicker ? Math.ceil(Math.abs(event.deltaY) / unit) : Math.round(Math.abs(event.deltaY) / unit))
  selectItem(effectiveSelectedIndex.value + Math.sign(event.deltaY) * amount)
}
function handleKeydown(event: KeyboardEvent) {
  if (!enabled.value || !values.isExpanded || !items.value.length)
    return
  if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    event.preventDefault()
    selectItem(effectiveSelectedIndex.value + (event.key === 'ArrowUp' ? -1 : 1))
  }
  else if (event.key === 'PageUp' || event.key === 'PageDown') {
    event.preventDefault()
    const index = event.key === 'PageUp' ? 0 : items.value.length - 1
    selectItem(index)
  }
  else if (event.key.length === 1 && /[\p{L}\p{N}]/u.test(event.key)) {
    typeBuffer += event.key.toLocaleLowerCase()
    if (typeBufferTimer)
      clearTimeout(typeBufferTimer)
    if (!props.timePicker) {
      typeBufferTimer = setTimeout(() => {
        typeBuffer = ''
      }, 1000)
    }
    if (props.timePicker) {
      const matching = items.value.map((item, index) => ({ item, index })).filter(({ item }) => (item.key ?? '').toLocaleLowerCase().startsWith(typeBuffer))
      if (matching.length === 1) {
        selectItem(matching[0]!.index)
        typeBuffer = ''
      }
      else if (matching.length > 1) {
        typeBufferTimer = setTimeout(() => {
          const exact = items.value.findIndex(item => item.key === typeBuffer)
          if (exact >= 0)
            selectItem(exact)
          typeBuffer = ''
        }, 1000)
      }
      else {
        typeBuffer = ''
      }
    }
    else {
      const match = items.value.findIndex(item => (item.text ?? '').toLocaleLowerCase().startsWith(typeBuffer))
      if (match >= 0)
        selectItem(match)
    }
  }
}
function beginPointer(event: PointerEvent) {
  if (!enabled.value || !values.isExpanded || event.button > 0)
    return
  dragStartY = event.clientY
  dragStartTop = inner.value?.scrollTop ?? 0
  dragMoved = false
  ;(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId)
}
function movePointer(event: PointerEvent) {
  if (dragStartY === null || !inner.value)
    return
  const distance = event.clientY - dragStartY
  if (Math.abs(distance) > 5)
    dragMoved = true
  if (dragMoved) {
    event.preventDefault()
    inner.value.scrollTop = dragStartTop - distance
  }
}
function endPointer() {
  dragStartY = null
  setTimeout(() => {
    dragMoved = false
  }, 0)
  handleScroll()
}
function handleContainerCollapse() {
  setIsExpanded(false)
}
function handleContainerLayout() {
  void updateScrollPosition()
}
function handleResize() {
  void updateScrollPosition()
}
function focus() {
  root.value?.focus()
  return api
}

api = {
  getId: () => id.value,
  getDomRef: () => root.value,
  getVisible: () => values.visible ?? true,
  setVisible,
  focus,
  getMetadata: () => ui5WheelSliderMetadata as Ui5ManagedObjectMetadata,
  isA: name => ui5WheelSliderMetadata.isA(name),
  toString: () => `Element sap.m.WheelSlider#${id.value}`,
  getProperty: name => values[name] ?? null,
  setProperty,
  getSelectedKey: () => values.selectedKey,
  setSelectedKey,
  getIsCyclic: () => values.isCyclic,
  setIsCyclic,
  getLabel: () => values.label,
  setLabel,
  getIsExpanded: () => values.isExpanded,
  setIsExpanded,
  getItems,
  addItem: item => updateItems(current => [...current, item]),
  insertItem: (item, index) => updateItems((current) => {
    current.splice(Math.max(0, Math.min(current.length, Math.trunc(index))), 0, item)
    return current
  }),
  removeItem: (item) => {
    const current = getItems()
    const index = typeof item === 'number' ? item : current.findIndex(candidate => toRaw(candidate) === toRaw(item))
    if (index < 0 || index >= current.length)
      return null
    const [removed] = current.splice(index, 1)
    setItems(current)
    return removed ?? null
  },
  removeAllItems: () => {
    const current = getItems()
    setItems([])
    return current
  },
  destroyItems: () => setItems([]),
  indexOfItem: item => getItems().findIndex(candidate => toRaw(candidate) === toRaw(item)),
  getSelectedItemIndex: () => selectedItemIndex.value,
  attachExpanded: handler => attach('expanded', handler),
  detachExpanded: handler => detach('expanded', handler),
  attachCollapsed: handler => attach('collapsed', handler),
  detachCollapsed: handler => detach('collapsed', handler),
  attachSelectedKeyChange: attachSelection,
  detachSelectedKeyChange: detachSelection,
}

onMounted(() => {
  expanded.value = values.isExpanded
  root.value?.addEventListener('ui5-wheel-slider-collapse', handleContainerCollapse)
  root.value?.addEventListener('ui5-wheel-slider-layout', handleContainerLayout)
  void updateScrollPosition().then(() => {
    if (values.selectedKey == null && items.value.length) {
      const firstKey = items.value[0]?.key ?? ''
      values.selectedKey = firstKey
      emit('update:selectedKey', firstKey)
    }
  })
  window.addEventListener('resize', handleResize)
})
onBeforeUnmount(() => {
  if (scrollTimer)
    clearTimeout(scrollTimer)
  if (typeBufferTimer)
    clearTimeout(typeBufferTimer)
  root.value?.removeEventListener('ui5-wheel-slider-collapse', handleContainerCollapse)
  root.value?.removeEventListener('ui5-wheel-slider-layout', handleContainerLayout)
  window.removeEventListener('resize', handleResize)
})
defineExpose(withUi5ControlBase(api, ui5WheelSliderMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <span
    v-if="!values.visible"
    :id="`sap-ui-invisible-${id}`"
    :data-sap-ui="`sap-ui-invisible-${id}`"
    aria-hidden="true"
    class="sapUiHiddenPlaceholder"
  />
  <div
    v-else
    v-bind="$attrs"
    :id="id"
    ref="root"
    :class="[classes.root, { [classes.expanded]: values.isExpanded, [classes.short]: !values.isCyclic, sapMTPDisabled: !enabled }]"
    :tabindex="enabled ? 0 : -1"
    role="list"
    :aria-labelledby="`${id}-label`"
    :aria-describedby="`${id}-valDescription`"
    :aria-expanded="props.timePicker ? undefined : values.isExpanded"
    @focusin="handleFocusIn"
    @focusout="handleFocusOut"
    @click="handleRootClick"
    @keydown="handleKeydown"
  >
    <div :id="`${id}-label`" :class="classes.label">
      {{ values.label }}
    </div>
    <div :id="`${id}-valDescription`" class="sapUiInvisibleText" aria-hidden="false" aria-live="assertive" />
    <div :class="classes.arrows">
      <Ui5Button :id="`${id}-arrow-up`" :tooltip="props.timePicker ? getUi5TimePickerMessage(props.timePickerLocale, 'TIMEPICKER_TOOLTIP_UP') : undefined" icon="sap-icon://slim-arrow-up" type="Transparent" :tabindex="-1" @press="selectItem(effectiveSelectedIndex - 1)" />
    </div>
    <div
      ref="inner"
      :class="[classes.inner, valuesClass]"
      :role="props.timePicker ? 'listitem' : undefined"
      unselectable="on"
      @scroll.passive="handleScroll"
      @wheel="handleWheel"
      @pointerdown="beginPointer"
      @pointermove="movePointer"
      @pointerup="endPointer"
      @pointercancel="endPointer"
    >
      <div :class="classes.frame" :style="{ top: `${frameTop}px` }" />
      <ul :id="`${id}-content`" unselectable="on" :style="{ marginTop: `${listMargins.top}px`, marginBottom: `${listMargins.bottom}px` }">
        <li
          v-for="entry in renderedItems"
          :key="`${entry.item.id ?? entry.index}-${entry.offset}`"
          :class="[classes.item, { [classes.selected]: entry.offset === 0 }]"
          :data-sap-ui-index="entry.index"
          unselectable="on"
          @click="handleItemClick(entry.item, $event)"
        >
          {{ entry.item.text }}
        </li>
      </ul>
    </div>
    <div :class="classes.arrows">
      <Ui5Button :id="`${id}-arrow-down`" :class="props.timePicker ? 'sapMTimePickerItemArrowDown' : undefined" :tooltip="props.timePicker ? getUi5TimePickerMessage(props.timePickerLocale, 'TIMEPICKER_TOOLTIP_DOWN') : undefined" icon="sap-icon://slim-arrow-down" type="Transparent" :tabindex="-1" @press="selectItem(effectiveSelectedIndex + 1)" />
    </div>
  </div>
</template>

<style scoped>
.sapMWS {
  box-sizing: border-box;
  display: inline-block;
  height: 3rem;
  margin-top: 2rem;
  overflow: hidden;
  text-align: center;
  vertical-align: middle;
  cursor: pointer;
  position: relative;
}
.sapMWS:focus {
  outline: none;
}
.sapMWSLabel {
  box-sizing: border-box;
  display: none;
  height: 2rem;
  line-height: 2rem;
  width: 4.5rem;
  color: var(--sapContent_LabelColor);
  font-size: var(--sapFontSmallSize);
  text-align: center;
  vertical-align: middle;
}
.sapMWSArrows {
  box-sizing: border-box;
  display: none;
}
.sapMWSInner {
  box-sizing: border-box;
  height: 100%;
  width: max-content;
  margin-inline: auto;
  overflow: hidden;
  -webkit-user-select: none;
  user-select: none;
  touch-action: none;
}
.sapMWSInner > ul {
  list-style: none;
  margin: 0;
  padding: 0;
}
.sapMWSItem {
  box-sizing: border-box;
  width: 4.5rem;
  height: 3rem;
  border: 1px solid var(--sapList_BorderColor);
  background: var(--sapSelectedColor);
  color: var(--sapContent_ContrastTextColor);
  font-size: var(--sapFontMediumSize);
  line-height: 3rem;
  text-align: center;
}
.sapMWSItem:hover,
.sapMWSItem:active {
  background: var(--sapHighlightColor);
  color: var(--sapContent_ContrastTextColor);
}
.sapMWSItem:focus {
  outline: 1px dotted var(--sapContent_ContrastFocusColor);
  outline-offset: -3px;
}
.sapMWSSelectionFrame {
  box-sizing: border-box;
  display: none;
  position: absolute;
  width: 4.5rem;
  height: 3rem;
}
.sapMWSExpanded {
  height: 100%;
  margin: 0;
  cursor: default;
}
.sapMWSExpanded .sapMWSLabel {
  display: block;
}
.sapMWSExpanded .sapMWSInner {
  height: calc(100% - 2rem);
  max-height: 100%;
}
.sapMWSExpanded .sapMWSItem {
  background: var(--sapList_Background);
  color: var(--sapTextColor);
}
.sapMWSExpanded .sapMWSItem:hover {
  background: var(--sapHighlightColor);
}
.sapMWSExpanded .sapMWSItem:active {
  background: var(--sapHighlightColor);
  color: var(--sapContent_ContrastTextColor);
}
.sapMWSExpanded .sapMWSItem:focus {
  outline-color: var(--sapContent_FocusColor);
}
.sapMWSExpanded .sapMWSSelectionFrame {
  display: block;
  outline: 0.125rem solid var(--sapContent_ForegroundBorderColor);
  outline-offset: -0.313rem;
}
.sapMWSExpanded .sapMWSSelectionFrame:hover + ul > .sapMWSItemSelected {
  background: var(--sapHighlightColor);
}
.sapMWSExpanded .sapMWSSelectionFrame:active + ul > .sapMWSItemSelected {
  background: var(--sapSelectedColor);
  color: var(--sapContent_ContrastTextColor);
}
.sapUiSizeCompact .sapMWS {
  height: 2rem;
}
.sapUiSizeCompact .sapMWSExpanded {
  height: 100%;
  margin: 0;
  cursor: default;
}
.sapUiSizeCompact .sapMWSLabel {
  width: 4rem;
}
.sapUiSizeCompact .sapMWSItem {
  width: 4rem;
  height: 2rem;
  line-height: 2rem;
}
.sapUiSizeCompact .sapMWSSelectionFrame {
  width: 4rem;
  height: 2rem;
}
.sapUiSizeCompact .sapMWSExpanded .sapMWSArrows {
  display: block;
}
.sapUiSizeCompact .sapMWSExpanded .sapMWSArrows:last-of-type {
  transform: translateY(0.5rem);
}
.sapUiSizeCompact .sapMWSExpanded .sapMWSInner {
  height: calc(100% - 6rem);
  max-height: calc(100% - 6rem);
}
.sap-phone .sapMWS {
  display: inline-block;
  height: 3rem;
  overflow: hidden;
  text-align: center;
  vertical-align: middle;
  cursor: pointer;
}
.sap-phone .sapMWSExpanded {
  height: 100%;
  cursor: default;
}
.sap-phone .sapMWSExpanded .sapMWSInner {
  height: calc(100% - 2rem);
  max-height: 100%;
}
.sapMWSExpanded .sapMWSInner.SliderValues3 {
  height: 9rem;
}
.sapMWSExpanded .sapMWSInner.SliderValues4 {
  height: 12rem;
}
.sapMWSExpanded .sapMWSInner.SliderValues5 {
  height: 15rem;
}
.sapMWSExpanded .sapMWSInner.SliderValues6 {
  height: 18rem;
}
.sapMWSExpanded .sapMWSInner.SliderValues7 {
  height: 21rem;
}
.sapMWSExpanded .sapMWSInner.SliderValues8 {
  height: 24rem;
}
.sapMWSExpanded .sapMWSInner.SliderValues9 {
  height: 27rem;
}
.sapMWSExpanded .sapMWSInner.SliderValues10 {
  height: 30rem;
}
.sapMWSExpanded .sapMWSInner.SliderValues11 {
  height: 33rem;
}
.sapMWSExpanded .sapMWSInner.SliderValues12 {
  height: 36rem;
}
.sapUiSizeCompact .sapMWSExpanded .sapMWSInner.SliderValues3 {
  height: 6rem;
}
.sapUiSizeCompact .sapMWSExpanded .sapMWSInner.SliderValues4 {
  height: 8rem;
}
.sapUiSizeCompact .sapMWSExpanded .sapMWSInner.SliderValues5 {
  height: 10rem;
}
.sapUiSizeCompact .sapMWSExpanded .sapMWSInner.SliderValues6 {
  height: 12rem;
}
.sapUiSizeCompact .sapMWSExpanded .sapMWSInner.SliderValues7 {
  height: 14rem;
}
.sapUiSizeCompact .sapMWSExpanded .sapMWSInner.SliderValues8 {
  height: 16rem;
}
.sapUiSizeCompact .sapMWSExpanded .sapMWSInner.SliderValues9 {
  height: 18rem;
}
.sapUiSizeCompact .sapMWSExpanded .sapMWSInner.SliderValues10 {
  height: 20rem;
}
.sapUiSizeCompact .sapMWSExpanded .sapMWSInner.SliderValues11 {
  height: 22rem;
}
.sapUiSizeCompact .sapMWSExpanded .sapMWSInner.SliderValues12 {
  height: 24rem;
}
.sapUiInvisibleText {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
}
</style>
