<script setup lang="ts">
import { useElementSize } from '@vueuse/core'
import { computed, onMounted, ref, useId, useTemplateRef } from 'vue'

const props = defineProps<{
  title?: string
  categoryTitle: string
  valueTitle: string
  series: readonly string[]
  palette?: readonly string[]
  categories: readonly { key: string, label: string, values: readonly number[], selected: boolean }[]
  selectionEnabled: boolean
}>()
const emit = defineEmits<{ select: [index: number] }>()
const plot = useTemplateRef<HTMLElement>('plot')
const clipId = useId()
const axisClipId = useId()
const { width, height } = useElementSize(plot, { width: 576, height: 320 })
const canvasContext = ref<CanvasRenderingContext2D>()
onMounted(async () => {
  if (typeof CanvasRenderingContext2D !== 'function')
    return
  await document.fonts.ready
  const context = document.createElement('canvas').getContext('2d')
  if (context) {
    context.font = '12px "72", "72full", Arial, Helvetica, sans-serif'
    canvasContext.value = context
  }
})

const tickInfo = computed(() => {
  const data = props.categories.flatMap(category => category.values).filter(Number.isFinite)
  const minimum = Math.min(0, ...data)
  const maximum = Math.max(0, ...data)
  const roughStep = (maximum - minimum || 1) / Math.max(2, Math.ceil(height.value / 80))
  const unit = 10 ** Math.floor(Math.log10(roughStep))
  const step = ([1, 2, 5, 10].find(value => value * unit >= roughStep) ?? 10) * unit
  const low = Math.floor(minimum / step)
  const high = Math.max(low + 1, Math.ceil(maximum / step))
  const ticks = Array.from({ length: high - low + 1 }, (_, index) => Number(((low + index) * step).toPrecision(12)))
  return { ticks, low: low * step, range: (high - low) * step }
})

const defaultPalette = ['#168eff', '#f58b00', '#00a896', '#a17ed0', '#f04889', '#4d76d0', '#757575']
const left = computed(() => {
  const widths = tickInfo.value.ticks.map(tick => labelWidth(String(tick)))
  return (props.valueTitle ? 38 : 16) + Math.max(0, ...widths) + 11
})
const right = computed(() => Math.max(left.value + 1, width.value - 16))
const upper = computed(() => props.title ? 49 : 16)
const gridInset = 0.328125
const lower = computed(() => Math.max(upper.value + 1, height.value - (props.categoryTitle ? 75.4 : 47.4)))
const categoryWidth = computed(() => (right.value - left.value) / Math.max(1, props.categories.length))
const columnWidth = computed(() => Math.min(96, categoryWidth.value * 0.7 / Math.max(1, props.series.length)))
const center = computed(() => (left.value + right.value) / 2)
const zero = computed(() => gridY(0))
const top = computed(() => gridY(tickInfo.value.low + tickInfo.value.range))
const plotWidth = computed(() => right.value - left.value)
const plotHeight = computed(() => lower.value - top.value)

function labelWidth(label: string) {
  return canvasContext.value?.measureText(label).width ?? label.length * 6.674
}
function gridY(value: number) {
  const y = rowY(value)
  return y + (lower.value - y) / (lower.value - upper.value) * gridInset
}
function rowY(value: number) {
  const { low, range } = tickInfo.value
  return lower.value - (value - low) / range * (lower.value - upper.value)
}
function columnCenter(index: number) {
  return left.value + (index + 0.5) * categoryWidth.value
}
function columnX(index: number, measure: number) {
  return columnCenter(index) + (measure - props.series.length / 2) * columnWidth.value
}
function color(index: number) {
  return props.palette?.[index % props.palette.length] || defaultPalette[index % defaultPalette.length]
}
</script>

<template>
  <div ref="plot" class="ui5-viz-columns">
    <svg class="ui5-viz-columns__svg" :width="width" :height="height" :aria-label="title || 'Column chart'" role="group">
      <rect width="100%" height="100%" fill="var(--sapGroup_ContentBackground, white)" />
      <text v-if="title" :x="center" y="30" class="ui5-viz-columns__title" text-anchor="middle">{{ title }}</text>
      <defs>
        <clipPath :id="clipId"><rect y="-1" :width="plotWidth + 1" :height="plotHeight + 1.5" /></clipPath>
        <clipPath :id="axisClipId"><rect x="-1" y="-1" :width="plotWidth + 2" height="27.9" /></clipPath>
      </defs>
      <g :transform="`translate(${left},${top})`" :clip-path="`url(#${clipId})`">
        <line
          v-for="tick in tickInfo.ticks" :key="tick" x1="0" :x2="plotWidth"
          :y1="gridY(tick) - top" :y2="gridY(tick) - top" class="ui5-viz-columns__grid"
        />
      </g>
      <text
        v-for="tick in tickInfo.ticks" :key="tick" :x="left - 11 - labelWidth(String(tick))" :y="gridY(tick) + 4.2" class="ui5-viz-columns__tick"
      >{{ tick }}</text>
      <g v-for="(category, index) in categories" :key="category.key">
        <template v-for="(value, measure) in category.values" :key="measure">
          <rect
            v-if="Number.isFinite(value)" :x="columnX(index, measure)" :y="Math.min(zero, gridY(value))"
            :width="columnWidth" :height="Math.abs(gridY(value) - zero)" :fill="color(measure)"
            :stroke="category.selected ? 'var(--sapList_SelectionBorderColor, #0064d9)' : 'var(--sapGroup_ContentBackground, white)'"
            :tabindex="selectionEnabled ? 0 : undefined" :role="selectionEnabled ? 'button' : undefined"
            :aria-label="`${category.label}, ${series[measure]}: ${value}`" :aria-pressed="selectionEnabled ? category.selected : undefined"
            @click="selectionEnabled && emit('select', index)" @keydown.enter.prevent="selectionEnabled && emit('select', index)"
            @keydown.space.prevent="selectionEnabled && emit('select', index)"
          >
            <title>{{ category.label }}, {{ series[measure] }}: {{ value }}</title>
          </rect>
        </template>
        <text
          :x="columnCenter(index) - labelWidth(category.label) / 2" :y="lower + 17.4"
          class="mdc-chart__label" :class="{ 'ui5-viz-columns__category--interactive': selectionEnabled }"
          @click="selectionEnabled && emit('select', index)"
        >{{ category.label }}</text>
      </g>
      <g :transform="`translate(${left},${lower})`" class="ui5-viz-columns__axis" :clip-path="`url(#${axisClipId})`">
        <line v-for="index in categories.length + 1" :key="index" :x1="categoryWidth * (index - 1)" :x2="categoryWidth * (index - 1)" y1="0" y2="5" />
        <line x1="-0.5" :x2="right - left + 0.5" y1="0" y2="0" />
      </g>
      <text v-if="categoryTitle" :x="center" :y="height - 19" class="ui5-viz-columns__axis-title" text-anchor="middle">{{ categoryTitle }}</text>
      <text v-if="valueTitle" :transform="`translate(27,${(top + lower) / 2}) rotate(-90)`" class="ui5-viz-columns__axis-title" text-anchor="middle">{{ valueTitle }}</text>
    </svg>
  </div>
</template>

<style>
.ui5-viz-columns {
  position: relative;
  flex: 1;
  min-height: 12rem;
}

.ui5-viz-columns__svg {
  position: absolute;
  top: 0;
  left: 0;
  display: block;
  font:
    12px '72',
    '72full',
    Arial,
    Helvetica,
    sans-serif;
  fill: var(--sapTextColor, #131e29);
}

.ui5-viz-columns__title {
  font-size: 16px;
  font-weight: bold;
}

.ui5-viz-columns__grid {
  stroke: var(--sapChart_LineColor_1, #e1e6eb);
}

.ui5-viz-columns__axis {
  fill: none;
  stroke: var(--sapContent_ForegroundBorderColor, #758ca4);
}

.ui5-viz-columns__axis-title {
  letter-spacing: 0.5px;
}

.ui5-viz-columns__tick {
  fill: var(--sapContent_LabelColor, #556b82);
}

.ui5-viz-columns__category--interactive,
.ui5-viz-columns__svg [role='button'] {
  cursor: pointer;
}
</style>
