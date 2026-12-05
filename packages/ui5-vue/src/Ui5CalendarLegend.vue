<script setup lang="ts">
import type { Ui5CalendarDayType } from './ui5Calendar'
import type { Ui5CalendarLegendItem, Ui5CalendarLegendProps, Ui5CalendarLegendPublicApi, Ui5StandardCalendarLegendItem } from './ui5CalendarLegend'
import { computed, getCurrentInstance, onBeforeUnmount, onMounted, ref, shallowRef, useId, watch } from 'vue'
import { getUi5CalendarLegendTranslation } from './ui5CalendarLegendMessages'
import { ui5CalendarLegendMetadata } from './ui5CalendarLegendMetadata'
import { registerCalendarLegend, setCalendarLegendFilter, setCalendarLegendTypeLabels } from './ui5CalendarLegendRegistry'
import { withUi5ControlBase } from './ui5ControlBase'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5CalendarLegendProps>(), {
  items: () => [],
  standardItems: () => ['Today', 'Selected', 'WorkingDay', 'NonWorkingDay'],
  columnWidth: '120px',
})
const emit = defineEmits<{
  'update:items': [items: Ui5CalendarLegendItem[]]
  'update:standardItems': [items: Ui5StandardCalendarLegendItem[]]
  'update:columnWidth': [width: string]
}>()
let api!: Ui5CalendarLegendPublicApi

const standardItemNames: Ui5StandardCalendarLegendItem[] = ['Today', 'Selected', 'WorkingDay', 'NonWorkingDay']
const calendarDayTypes: Ui5CalendarDayType[] = ['Type01', 'Type02', 'Type03', 'Type04', 'Type05', 'Type06', 'Type07', 'Type08', 'Type09', 'Type10', 'Type11', 'Type12', 'Type13', 'Type14', 'Type15', 'Type16', 'Type17', 'Type18', 'Type19', 'Type20']
const id = useId()
const controlId = computed(() => props.id || `ui5-calendar-legend-${id}`)
const requestedLocale = computed(() => props.locale || (typeof navigator === 'undefined' ? 'en' : navigator.language) || 'en')
const translation = computed(() => getUi5CalendarLegendTranslation(requestedLocale.value))
const root = ref<HTMLElement | null>(null)
const items = shallowRef([...props.items])
const standardItems = ref([...props.standardItems])
const columnWidth = ref(props.columnWidth)
const activeFilter = ref<{ type: Ui5CalendarDayType, color: string } | null>(null)
let unregisterLegend: (() => void) | undefined

watch(() => props.items, value => items.value = [...value], { deep: true })
watch(() => props.standardItems, value => standardItems.value = [...value])
watch(() => props.columnWidth, value => columnWidth.value = value)

const customTypes = computed(() => {
  const assigned = new Set(items.value.map(item => item.type).filter((type): type is Ui5CalendarDayType => Boolean(type && type !== 'None')))
  const unused = calendarDayTypes.filter(type => !assigned.has(type))
  let noTypeIndex = 0
  return items.value.map((item) => {
    if (item.type && item.type !== 'None')
      return item.type
    return unused[noTypeIndex++] ?? 'None'
  })
})
const renderedItems = computed(() => {
  const standard = standardItems.value.map(name => ({
    id: `${controlId.value}-${name}`,
    label: translation.value.items[name],
    type: 'None' as Ui5CalendarDayType,
    color: null as string | null,
    tooltip: undefined as string | undefined,
    standardName: name,
    className: `sapUiUnifiedLegend${name}`,
  }))
  const custom = items.value.map((item, index) => {
    const type = customTypes.value[index]!
    const typeSuffix = type === 'NonWorking' ? type : type.slice(4)
    return {
      id: item.id || `${controlId.value}-item-${index}`,
      label: item.text,
      type,
      color: item.color ?? null,
      tooltip: item.tooltip ?? undefined,
      standardName: undefined,
      className: `sapUiCalLegDayType${typeSuffix}`,
    }
  })
  return [...standard, ...custom]
})
const ownedItemIds = computed(() => renderedItems.value.map(item => item.id).join(' '))

function publishFilter(index: number) {
  const item = renderedItems.value[index]
  if (!item)
    return
  activeFilter.value = { type: item.type, color: item.color?.toLowerCase() ?? '' }
  setCalendarLegendFilter(controlId.value, activeFilter.value)
}
function publishTypeLabels() {
  const typeLabels: Record<string, string> = {}
  for (const item of renderedItems.value) {
    if (item.type !== 'None' && item.label && !typeLabels[item.type])
      typeLabels[item.type] = item.label
  }
  setCalendarLegendTypeLabels(controlId.value, typeLabels)
}
function clearFilter() {
  activeFilter.value = null
  setCalendarLegendFilter(controlId.value, null)
}
function focusItem(index: number) {
  root.value?.querySelector<HTMLElement>(`[data-item-index="${index}"]`)?.focus()
}
function onFocusin(event: FocusEvent) {
  const target = event.target
  if (!(target instanceof HTMLElement) || !target.dataset.itemIndex)
    return
  publishFilter(Number(target.dataset.itemIndex))
}
function onFocusout(event: FocusEvent) {
  if (event.relatedTarget instanceof Node && root.value?.contains(event.relatedTarget))
    return
  clearFilter()
}
function onKeydown(event: KeyboardEvent) {
  if (event.altKey || event.ctrlKey || event.metaKey)
    return
  const target = event.target
  if (!(target instanceof HTMLElement))
    return
  const current = Number(target.dataset.itemIndex)
  if (!Number.isInteger(current))
    return
  const last = renderedItems.value.length - 1
  let next = current
  if (event.key === 'ArrowDown' || event.key === 'ArrowRight')
    next = current + 1
  else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft')
    next = current - 1
  else if (event.key === 'Home' || event.key === 'PageUp')
    next = 0
  else if (event.key === 'End' || event.key === 'PageDown')
    next = last
  if (next === current)
    return
  event.preventDefault()
  focusItem(Math.max(0, Math.min(last, next)))
}

function setStandardItems(value: Ui5StandardCalendarLegendItem[]) {
  if (!Array.isArray(value) || value.some(item => !standardItemNames.includes(item)))
    throw new TypeError('sap.ui.unified.CalendarLegend standardItems must contain supported standard item names')
  standardItems.value = [...value]
  emit('update:standardItems', [...standardItems.value])
  return api
}
function setColumnWidth(value: string) {
  if (typeof value !== 'string')
    throw new TypeError('sap.ui.unified.CalendarLegend columnWidth must be a CSS size string')
  columnWidth.value = value
  emit('update:columnWidth', value)
  return api
}
function addItem(item: Ui5CalendarLegendItem) {
  items.value = [...items.value, item]
  emit('update:items', [...items.value])
  return api
}
function insertItem(item: Ui5CalendarLegendItem, index: number) {
  const position = Math.max(0, Math.min(items.value.length, Math.trunc(index) || 0))
  items.value.splice(position, 0, item)
  items.value = [...items.value]
  emit('update:items', [...items.value])
  return api
}
function removeItem(value: Ui5CalendarLegendItem | number) {
  const index = typeof value === 'number' ? Math.trunc(value) : items.value.indexOf(value)
  if (index < 0 || index >= items.value.length)
    return null
  const [removed] = items.value.splice(index, 1)
  items.value = [...items.value]
  emit('update:items', [...items.value])
  return removed ?? null
}

api = {
  getId: () => controlId.value,
  getMetadata: () => ui5CalendarLegendMetadata,
  isA: name => ui5CalendarLegendMetadata.isA(name),
  getStandardItems: () => [...standardItems.value],
  setStandardItems,
  getColumnWidth: () => columnWidth.value,
  setColumnWidth,
  getItems: () => [...items.value],
  addItem,
  insertItem,
  indexOfItem: item => items.value.indexOf(item),
  removeItem,
  removeAllItems: () => {
    const removed = [...items.value]
    items.value = []
    emit('update:items', [])
    return removed
  },
  destroyItems: () => {
    items.value = []
    emit('update:items', [])
    return api
  },
  getActiveFilter: () => activeFilter.value ? { ...activeFilter.value } : null,
  focusItem,
}

watch(renderedItems, publishTypeLabels)
onMounted(() => {
  unregisterLegend = registerCalendarLegend(controlId.value)
  publishTypeLabels()
})
onBeforeUnmount(() => {
  unregisterLegend?.()
  unregisterLegend = undefined
})
defineExpose(withUi5ControlBase(api, ui5CalendarLegendMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <div
    :id="controlId"
    ref="root"
    v-bind="$attrs"
    class="sapUiUnifiedLegend"
    role="list"
    :aria-label="translation.label"
    :aria-owns="ownedItemIds"
    @focusin="onFocusin"
    @focusout="onFocusout"
    @keydown="onKeydown"
  >
    <div class="sapUiUnifiedLegendItems" :style="{ columnWidth, MozColumnWidth: columnWidth, WebkitColumnWidth: columnWidth }">
      <div
        v-for="(item, index) in renderedItems"
        :id="item.id"
        :key="item.id"
        class="sapUiUnifiedLegendItem"
        :class="item.className"
        :title="item.tooltip"
        role="listitem"
        :aria-posinset="index + 1"
        :aria-setsize="renderedItems.length"
        :data-item-index="index"
        :tabindex="index === 0 ? 0 : -1"
      >
        <div class="sapUiUnifiedLegendSquare">
          <div class="sapUiUnifiedLegendSquareColor" :style="item.color ? { backgroundColor: item.color } : undefined" />
        </div>
        <div class="sapUiUnifiedLegendDescription">
          {{ item.label }}
        </div>
      </div>
    </div>
  </div>
</template>
