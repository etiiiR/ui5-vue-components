<script setup lang="ts">
import type { Ui5GanttChartProps, Ui5GanttRow, Ui5GanttShape } from './ui5GanttChartWithTable'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { useElementSize } from '@vueuse/core'
import { computed, ref, shallowRef, useId, useTemplateRef } from 'vue'
import Ui5SplitterBar from './internal/Ui5SplitterBar.vue'

const props = withDefaults(defineProps<Ui5GanttChartProps>(), {
  rows: () => [],
  relationships: () => [],
  shapeSelectionMode: 'Single',
  enableVerticalLine: true,
  showGanttHeader: true,
  height: '24rem',
  width: '100%',
})
const emit = defineEmits<{
  shapePress: [event: { row: Ui5GanttRow, shape: Ui5GanttShape }]
  shapeDoubleClick: [event: { row: Ui5GanttRow, shape: Ui5GanttShape }]
  shapeSelectionChange: [event: { selectedShapeIds: string[] }]
  shapeDrop: [event: { shape: Ui5GanttShape, row: Ui5GanttRow, newStartTime: Date, newEndTime: Date }]
  visibleHorizonUpdate: [event: { startTime: Date, endTime: Date }]
}>()

const locale = useUi5LocaleLanguage()
const timeline = useTemplateRef<HTMLElement>('timeline')
const table = useTemplateRef<HTMLElement>('table')
const { width: viewportWidth, height: viewportHeight } = useElementSize(timeline, { width: 704, height: 288 })
const { width: measuredTableWidth } = useElementSize(table)
const resizedTableWidth = ref<number>()
const separatorId = useId()
const collapsed = shallowRef(new Set<string>())
const selection = shallowRef(new Set<string>())
const drag = shallowRef<{ id: string, delta: number }>()
const day = 86_400_000
const rowHeight = 33
const headerHeight = 35
const splitterWidth = 16
let splitterDrag: { pointerId: number, clientX: number, tableWidth: number } | undefined
let pointer: { id: number, x: number, shape: Ui5GanttShape, row: Ui5GanttRow } | undefined

function timestamp(value?: Date | string | number) {
  return value === undefined ? Number.NaN : new Date(value).getTime()
}

function allShapes(rows: readonly Ui5GanttRow[]): Ui5GanttShape[] {
  return rows.flatMap(row => [...(row.shapes ?? []), ...allShapes(row.children ?? [])])
}

const horizon = computed(() => {
  const values = allShapes(props.rows).flatMap(shape => [timestamp(shape.startTime), timestamp(shape.endTime)]).filter(Number.isFinite)
  const today = Math.floor(Date.now() / day) * day
  const start = timestamp(props.startTime)
  const end = timestamp(props.endTime)
  const baseline = Number.isFinite(start) ? start : values.reduce((min, value) => Math.min(min, value), values[0] ?? today)
  const tail = Number.isFinite(end) ? end : values.reduce((max, value) => Math.max(max, value), values[0] ?? today)
  const from = Number.isFinite(start) ? baseline : Math.floor(baseline / day) * day
  return { from, to: Math.max(from + day, Number.isFinite(end) ? tail : Math.ceil(tail / day) * day + day) }
})

function flattenRows(rows: readonly Ui5GanttRow[], level = 0): { row: Ui5GanttRow, level: number }[] {
  return rows.flatMap(row => [
    { row, level },
    ...(collapsed.value.has(row.id) ? [] : flattenRows(row.children ?? [], level + 1)),
  ])
}

const rows = computed(() => flattenRows(props.rows))
const duration = computed(() => horizon.value.to - horizon.value.from)
const numberOfDays = computed(() => Math.max(1, Math.ceil(duration.value / day)))
const tableWidthFallback = computed(() => Math.max(0, viewportWidth.value - splitterWidth) * 0.3)
const tableWidthStyle = computed(() => resizedTableWidth.value !== undefined
  ? `${resizedTableWidth.value}px`
  : props.tableWidth || `${tableWidthFallback.value}px`)
const availableChartWidth = computed(() => viewportWidth.value - (measuredTableWidth.value || tableWidthFallback.value) - splitterWidth)
const chartWidth = computed(() => Math.max(320, availableChartWidth.value - 1, Math.min(1920, numberOfDays.value * 64)))
const axisWidth = computed(() => {
  // Round the base four-day axis before applying the proportional zoom.
  const unzoomed = duration.value / (4 * day) * 90
  const visibleWidth = Math.max(1, Math.floor(availableChartWidth.value) - 2)
  const viewport = chartWidth.value > availableChartWidth.value ? chartWidth.value : visibleWidth
  return Math.max(1, Math.round(unzoomed)) * (viewport / unzoomed)
})
const visibleRowCount = computed(() => Math.max(0, Math.floor((viewportHeight.value - (props.showGanttHeader ? headerHeight : 0)) / rowHeight)))
const renderedRowCount = computed(() => Math.max(rows.value.length, visibleRowCount.value))
const monthFormatter = computed(() => new Intl.DateTimeFormat(locale.value, { month: 'long', year: 'numeric', timeZone: 'UTC' }))
const ticks = computed(() => {
  const capacity = Math.max(1, Math.floor(chartWidth.value / 112))
  const step = Math.max(1, Math.ceil(numberOfDays.value / capacity)) * day
  const { from, to } = horizon.value
  const dates: number[] = []
  for (let time = from; time < to; time += step)
    dates.push(time)
  return dates
})
const tickPositions = computed(() => ticks.value.map(tick => Math.round(xFor(tick)) - 0.5))
const months = computed(() => {
  const { from, to } = horizon.value
  const values = [from]
  const start = new Date(from)
  for (let offset = 1; ; offset++) {
    const boundary = Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + offset, 1)
    if (boundary >= to)
      break
    values.push(boundary)
  }
  return values
})

function dayLabel(time: number) {
  const date = new Date(time)
  return `${date.getUTCDate()}.${date.getUTCMonth() + 1}.`
}

function resizeTable(width: number) {
  resizedTableWidth.value = Math.round(Math.max(96, Math.min(width, viewportWidth.value - 160 - splitterWidth)))
}

function startSplitterDrag(event: PointerEvent) {
  if (event.button !== 0)
    return
  splitterDrag = { pointerId: event.pointerId, clientX: event.clientX, tableWidth: measuredTableWidth.value || tableWidthFallback.value }
  ;(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId)
}

function moveSplitter(event: PointerEvent) {
  if (splitterDrag?.pointerId !== event.pointerId)
    return
  const direction = getComputedStyle(event.currentTarget as HTMLElement).direction === 'rtl' ? -1 : 1
  resizeTable(splitterDrag.tableWidth + direction * (event.clientX - splitterDrag.clientX))
}

function resizeWithKey(event: KeyboardEvent) {
  const direction = getComputedStyle(event.currentTarget as HTMLElement).direction === 'rtl' ? -1 : 1
  const step = event.shiftKey ? 48 : 12
  resizeTable((measuredTableWidth.value || tableWidthFallback.value) + (event.key === 'ArrowLeft' ? -step : step) * direction)
}

function xFor(time: number) {
  return Math.min(axisWidth.value, Math.max(0, (time - horizon.value.from) / duration.value * axisWidth.value))
}

function visibleShapes(row: Ui5GanttRow) {
  return (row.shapes ?? []).filter((shape) => {
    const start = timestamp(shape.startTime)
    const end = timestamp(shape.endTime)
    return Number.isFinite(start) && Number.isFinite(end) && start <= end && start <= horizon.value.to && end >= horizon.value.from
  })
}

function shapeBounds(shape: Ui5GanttShape) {
  const offset = drag.value?.id === shape.id ? drag.value.delta : 0
  const left = xFor(timestamp(shape.startTime) + offset)
  const right = xFor(timestamp(shape.endTime) + offset)
  return { x: left, width: Math.max(1, right - left), color: shape.color ?? '#000' }
}

function placement(shape: Ui5GanttShape) {
  const { x, width } = shapeBounds(shape)
  return { left: `${x}px`, width: `${width}px` }
}

const dependencies = computed(() => {
  const shapes = new Map(rows.value.flatMap(({ row }, index) => visibleShapes(row).map(shape => [shape.id, { shape, y: index * rowHeight + rowHeight / 2 }] as const)))
  return props.relationships.flatMap((relationship) => {
    const from = shapes.get(relationship.predecessor)
    const to = shapes.get(relationship.successor)
    if (!from || !to)
      return []
    const startAtStart = relationship.type === 'StartToFinish' || relationship.type === 'StartToStart'
    const endAtEnd = relationship.type === 'StartToFinish' || relationship.type === 'FinishToFinish'
    const x1 = xFor(timestamp(startAtStart ? from.shape.startTime : from.shape.endTime))
    const x2 = xFor(timestamp(endAtEnd ? to.shape.endTime : to.shape.startTime))
    const mid = (x1 + x2) / 2
    return [{ relationship, path: `M${x1} ${from.y} H${mid} V${to.y} H${x2}` }]
  })
})

function toggleRow(id: string) {
  const next = new Set(collapsed.value)
  if (next.has(id))
    next.delete(id)
  else
    next.add(id)
  collapsed.value = next
}

function select(row: Ui5GanttRow, shape: Ui5GanttShape, event: MouseEvent) {
  emit('shapePress', { row, shape })
  if (props.shapeSelectionMode === 'None')
    return
  const next = props.shapeSelectionMode === 'Multiple' && (event.ctrlKey || event.metaKey || event.shiftKey) ? new Set(selection.value) : new Set<string>()
  if (next.has(shape.id))
    next.delete(shape.id)
  else
    next.add(shape.id)
  selection.value = next
  emit('shapeSelectionChange', { selectedShapeIds: [...next] })
}

function startDrag(row: Ui5GanttRow, shape: Ui5GanttShape, event: PointerEvent) {
  if ((!props.enableSelectAndDrag && !shape.draggable) || event.button !== 0)
    return
  pointer = { id: event.pointerId, x: event.clientX, row, shape }
  const target = event.currentTarget as HTMLElement
  target.setPointerCapture?.(event.pointerId)
}

function moveDrag(event: PointerEvent) {
  if (!pointer || pointer.id !== event.pointerId)
    return
  const pixels = event.clientX - pointer.x
  if (!drag.value && Math.abs(pixels) < 4)
    return
  const step = Math.max(1, (props.snapTimeInterval || 1) * 60_000)
  const delta = Math.round(pixels / axisWidth.value * duration.value / step) * step
  drag.value = { id: pointer.shape.id, delta }
}

function endDrag(commit: boolean) {
  if (commit && pointer && drag.value?.delta) {
    const { row, shape } = pointer
    emit('shapeDrop', {
      row,
      shape,
      newStartTime: new Date(timestamp(shape.startTime) + drag.value.delta),
      newEndTime: new Date(timestamp(shape.endTime) + drag.value.delta),
    })
  }
  drag.value = undefined
  pointer = undefined
}

function jumpTo(time: Date | string | number) {
  const value = timestamp(time)
  if (!Number.isFinite(value))
    return
  timeline.value?.scrollTo({ left: xFor(value) })
}

function visibleHorizon() {
  const element = timeline.value
  if (!element)
    return
  const tableWidth = element.querySelector('.ui5-gantt__table')?.getBoundingClientRect().width ?? 0
  const from = horizon.value.from + element.scrollLeft / axisWidth.value * duration.value
  const to = Math.min(horizon.value.to, from + Math.max(0, element.clientWidth - tableWidth - splitterWidth) / axisWidth.value * duration.value)
  emit('visibleHorizonUpdate', { startTime: new Date(from), endTime: new Date(to) })
}

defineExpose({ jumpTo, getSelectedShapeIds: () => [...selection.value], getVisibleHorizon: () => ({ startTime: new Date(horizon.value.from), endTime: new Date(horizon.value.to) }) })
</script>

<template>
  <section ref="timeline" class="ui5-gantt" :style="{ width, height, '--table-width': tableWidthStyle, '--chart-width': `${chartWidth}px`, '--row-height': `${rowHeight}px`, '--chart-height': `${renderedRowCount * rowHeight}px` }" aria-label="Gantt chart" @scroll.passive="visibleHorizon">
    <div v-if="showGanttHeader" class="ui5-gantt__header">
      <div class="ui5-gantt__table-heading">
        <slot name="tableHeader">
          Tasks
        </slot>
      </div>
      <div class="ui5-gantt__axis">
        <svg :width="chartWidth" :height="headerHeight" aria-label="Time axis">
          <text v-for="month in months" :key="month" class="ui5-gantt__month" :x="Math.round(xFor(month)) + 5" y="13.6">{{ monthFormatter.format(month) }}</text>
          <path class="ui5-gantt__vertical" :d="tickPositions.map(x => `M ${x} 27.2 L ${x} 34`).join(' ')" fill="none" />
          <g v-for="tick in ticks" :key="tick" :transform="`translate(${Math.round(xFor(tick))},0)`">
            <text x="5" y="27.2">{{ dayLabel(tick) }}</text>
          </g>
        </svg>
      </div>
    </div>
    <Ui5SplitterBar
      :id="separatorId" horizontal bar-class="ui5-gantt__splitter" aria-label="Resize task table"
      @pointerdown="startSplitterDrag" @pointermove="moveSplitter" @pointerup="splitterDrag = undefined" @pointercancel="splitterDrag = undefined"
      @keydown.left.prevent="resizeWithKey" @keydown.right.prevent="resizeWithKey"
    />
    <div class="ui5-gantt__body">
      <ol ref="table" class="ui5-gantt__table">
        <li v-for="{ row, level } in rows" :key="row.id" :style="{ paddingInlineStart: `${1 + level}rem` }">
          <button v-if="row.children?.length" type="button" :aria-expanded="!collapsed.has(row.id)" :aria-label="`${collapsed.has(row.id) ? 'Expand' : 'Collapse'} ${row.title}`" @click="toggleRow(row.id)">
            {{ collapsed.has(row.id) ? '+' : '−' }}
          </button>
          <slot name="tableCell" :row="row" :level="level">
            {{ row.title }}
          </slot>
        </li>
      </ol>
      <div class="ui5-gantt__chart">
        <svg class="ui5-gantt__lines" :width="chartWidth" :height="renderedRowCount * rowHeight" aria-hidden="true" focusable="false">
          <template v-if="enableVerticalLine">
            <line v-for="tick in ticks.slice(1)" :key="tick" :x1="Math.round(xFor(tick)) - 0.5" :x2="Math.round(xFor(tick)) - 0.5" y1="0" :y2="renderedRowCount * rowHeight" class="ui5-gantt__vertical" />
          </template>
          <line v-if="enableNowLine && Date.now() >= horizon.from && Date.now() <= horizon.to" :x1="xFor(Date.now())" :x2="xFor(Date.now())" y1="0" :y2="renderedRowCount * rowHeight" class="ui5-gantt__now" />
          <path v-for="({ relationship, path }, index) in dependencies" :key="`${relationship.predecessor}-${relationship.successor}-${index}`" :d="path" fill="none" stroke="currentColor" />
          <g v-for="({ row }, index) in rows" :key="row.id" :transform="`translate(0,${index * rowHeight})`">
            <g v-for="shape in visibleShapes(row)" :key="shape.id">
              <rect :x="shapeBounds(shape).x" :width="shapeBounds(shape).width" y="7" height="20" :fill="shapeBounds(shape).color" />
              <rect
                v-if="shape.progress !== undefined" :x="shapeBounds(shape).x" :width="shapeBounds(shape).width * Math.max(0, Math.min(100, shape.progress)) / 100"
                y="23" height="4" fill="white" fill-opacity="0.4"
              />
              <text :x="shapeBounds(shape).x + 4" y="22.2" class="ui5-gantt__shape-label">{{ shape.title }}</text>
            </g>
          </g>
        </svg>
        <div v-for="{ row } in rows" :key="row.id" class="ui5-gantt__row">
          <button
            v-for="shape in visibleShapes(row)" :key="shape.id" type="button" class="ui5-gantt__shape" :style="placement(shape)" :title="shape.title"
            :aria-pressed="shapeSelectionMode === 'None' ? undefined : selection.has(shape.id)"
            @click="select(row, shape, $event)" @dblclick="emit('shapeDoubleClick', { row, shape })"
            @pointerdown="startDrag(row, shape, $event)" @pointermove="moveDrag" @pointerup="endDrag(true)" @pointercancel="endDrag(false)"
          >
            <span>{{ shape.title }}</span>
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<style>
.ui5-gantt {
  position: relative;
  overflow: auto;
  max-width: 100%;
  color: var(--sapTextColor, #131e29);
  background: var(--sapBackgroundColor, #f5f6f7);
  font-size: 0.875rem;
}

.ui5-gantt__header,
.ui5-gantt__body {
  display: grid;
  grid-template-columns: var(--table-width) 16px var(--chart-width);
  width: max-content;
}

.ui5-gantt__header {
  position: sticky;
  top: 0;
  z-index: 3;
}

.ui5-gantt__table-heading,
.ui5-gantt__table {
  position: sticky;
  inset-inline-start: 0;
  z-index: 2;
}

.ui5-gantt__table-heading,
.ui5-gantt__axis {
  box-sizing: border-box;
  height: 35px;
  border-block-end: 1px solid #a8b3bd;
  background: var(--sapGroup_ContentBackground, white);
}

.ui5-gantt__table-heading {
  display: flex;
  align-items: flex-start;
  padding: 8.5px 16px 0;
  line-height: 16px;
  height: 34px;
  font-family: '72-SemiboldDuplex', '72-SemiboldDuplexfull', '72', '72full', Arial, Helvetica, sans-serif;
}

.ui5-gantt__axis {
  grid-column: 3;
  border: 1px solid var(--sapList_BorderColor, #e5e5e5);
  border-inline-start: 0;
  border-inline-end-width: 2px;
  font-size: 12px;
  fill: var(--sapTextColor, #131e29);
}

.ui5-gantt__axis svg {
  display: block;
  height: 33px;
}

.ui5-gantt__month {
  fill: #046c7a;
}

.ui5-gantt__splitter {
  position: absolute;
  inset-block: 0;
  inset-inline-start: var(--table-width);
  z-index: 4;
  box-sizing: border-box;
  width: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  border-inline: 1px solid var(--sapGroup_ContentBorderColor, #d9d9d9);
  background: #eff1f2;
  color: var(--sapLinkColor, #0064d9);
  cursor: col-resize;
  touch-action: none;
}

.ui5-gantt__splitter .sapUiLoSplitterBarGrip {
  display: grid;
  place-items: center;
  height: 32px;
}

.ui5-gantt__splitter .sapUiLoSplitterBarDecorationBefore,
.ui5-gantt__splitter .sapUiLoSplitterBarDecorationAfter {
  flex: 0 0 64px;
  width: 16px;
  background-image: linear-gradient(transparent, var(--sapGroup_ContentBorderColor, #d9d9d9));
  background-size: 1px 100%;
  background-repeat: no-repeat;
  background-position: center;
}

.ui5-gantt__splitter .sapUiLoSplitterBarDecorationAfter {
  background-image: linear-gradient(var(--sapGroup_ContentBorderColor, #d9d9d9), transparent);
}

.ui5-gantt__splitter .sapUiIcon {
  font: 16px/26px SAP-icons;
}

.ui5-gantt__table,
.ui5-gantt__chart {
  background: repeating-linear-gradient(
    var(--sapGroup_ContentBackground, white) 0 calc(var(--row-height) - 1px),
    var(--sapList_BorderColor, #e5e5e5) calc(var(--row-height) - 1px) var(--row-height)
  );
}

.ui5-gantt__table {
  list-style: none;
  margin: 0;
  padding: 0;
  height: var(--chart-height);
  margin-top: -1px;
  border-bottom: 1px solid #a8b3bd;
}

.ui5-gantt__chart {
  grid-column: 3;
  position: relative;
  height: var(--chart-height);
  box-shadow: inset -2px 0 var(--sapList_BorderColor, #e5e5e5);
}

.ui5-gantt__chart::after {
  position: absolute;
  inset-inline: 0;
  top: 100%;
  box-sizing: border-box;
  height: 17px;
  pointer-events: none;
  border-top: 1px solid var(--sapList_BorderColor, #e5e5e5);
  border-inline-end: 2px solid var(--sapList_BorderColor, #e5e5e5);
  background: var(--sapGroup_ContentBackground, white);
  content: '';
}

.ui5-gantt__table li,
.ui5-gantt__row {
  position: relative;
  box-sizing: border-box;
  height: var(--row-height);
}

.ui5-gantt__table li {
  display: flex;
  align-items: center;
  gap: 0.375rem;
}

.ui5-gantt__lines {
  position: absolute;
  color: var(--sapContent_NonInteractiveIconColor, #6a6d70);
  pointer-events: none;
}

.ui5-gantt__vertical {
  stroke: var(--sapList_BorderColor, #e5e5e5);
}

.ui5-gantt__axis .ui5-gantt__vertical {
  stroke: #d3d3d3;
}

.ui5-gantt__now {
  stroke: var(--sapCriticalColor, #e76500);
  stroke-width: 2;
}

.ui5-gantt__shape {
  position: absolute;
  top: 7px;
  height: 20px;
  padding-inline: 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  box-sizing: border-box;
  color: transparent;
  background: transparent;
  border: 0;
  font:
    13px/20px '72',
    '72full',
    Arial,
    Helvetica,
    sans-serif;
  text-align: start;
  cursor: pointer;
}

.ui5-gantt__shape-label {
  fill: var(--sapTextColor, #131e29);
  font-size: 13px;
}

.ui5-gantt__shape[aria-pressed='true'] {
  outline: 2px solid var(--sapContent_FocusColor, #0057d2);
  outline-offset: 1px;
}
</style>
