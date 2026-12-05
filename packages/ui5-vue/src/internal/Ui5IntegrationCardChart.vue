<script setup lang="ts">
import type { Ui5ActionDefinition, Ui5CardExtension, Ui5CardModels } from '../ui5IntegrationCard'
import { computed, shallowRef, useId, watch } from 'vue'
import { resolveUi5CardBinding } from '../ui5IntegrationCard'
import { selectUi5ManifestAction, ui5CardActionStripItems, ui5CardRecord } from '../ui5IntegrationCardManifestActions'
import Ui5Popover from '../Ui5Popover.vue'
import Ui5IntegrationCardActionStrip from './Ui5IntegrationCardActionStrip.vue'
import { cartesianChart, chartHeight, chartWidth, circularChart, heatmapChart, integrationCardChart, isTimeChart, radarChart, scatterChart, treemapChart } from './ui5IntegrationCardChart'

const props = withDefaults(defineProps<{
  content: Record<string, unknown>
  data: readonly unknown[]
  models: Ui5CardModels
  formatters?: Ui5CardExtension['formatters']
  actionsEnabled?: boolean
}>(), { actionsEnabled: true })
const emit = defineEmits<{ action: [action: Ui5ActionDefinition] }>()
const titleId = `ui5-card-chart-${useId()}`
const chart = computed(() => integrationCardChart(props.content, props.data, props.models, props.formatters))
const circular = computed(() => chart.value.type === 'donut' || chart.value.type === 'pie')
const timed = computed(() => isTimeChart(chart.value.type))
const cartesianTypes = new Set([
  'bar',
  'column',
  'stacked_bar',
  'stacked_column',
  'line',
  'horizontal_line',
  'area',
  'waterfall',
  'horizontal_waterfall',
  '100_stacked_bar',
  '100_stacked_column',
  'dual_bar',
  'dual_column',
  'dual_line',
  'dual_horizontal_line',
  'dual_stacked_bar',
  'dual_stacked_column',
  '100_dual_stacked_bar',
  '100_dual_stacked_column',
  'timeseries_line',
  'timeseries_column',
  'combination',
  'horizontal_combination',
  'dual_combination',
  'dual_horizontal_combination',
  'stacked_combination',
  'horizontal_stacked_combination',
  'dual_stacked_combination',
  'dual_horizontal_stacked_combination',
  'timeseries_stacked_column',
  'timeseries_100_stacked_column',
  'timeseries_waterfall',
  'timeseries_combination',
  'timeseries_stacked_combination',
  'dual_timeseries_combination',
  'bullet',
  'vertical_bullet',
  'time_bullet',
  'timeseries_bullet',
])
const plot = computed(() => {
  const { type, points, axes, shapes } = chart.value
  return cartesianTypes.has(type) ? cartesianChart(type, points, axes, shapes) : undefined
})
const scatter = computed(() => {
  const { type, points } = chart.value
  return type.endsWith('scatter') || type.endsWith('bubble') ? scatterChart(points, type.endsWith('bubble'), timed.value) : undefined
})
const heatmap = computed(() => chart.value.type === 'heatmap' ? heatmapChart(chart.value.points) : undefined)
const treemap = computed(() => chart.value.type === 'treemap' ? treemapChart(chart.value.points) : undefined)
const radar = computed(() => chart.value.type === 'radar' ? radarChart(chart.value.points, chart.value.series) : undefined)
const slices = computed(() => circular.value ? circularChart(chart.value.points) : [])
const hasData = computed(() => chart.value.points.some(point => point.values.some(value => value !== null)))
const hasPlot = computed(() => Boolean(plot.value?.marks.length || scatter.value?.marks.length || heatmap.value?.marks.length
  || treemap.value?.marks.length || radar.value?.marks.length || slices.value.length))
/** Heatmaps and shaded treemaps explain their colours with a low-to-high scale instead of a legend. */
const shadeScale = computed(() => heatmap.value ?? (treemap.value?.shaded ? treemap.value : undefined))
const legend = computed(() => scatter.value?.legend ?? treemap.value?.legend ?? radar.value?.legend ?? (heatmap.value
  ? []
  : circular.value
    ? slices.value.map(slice => ({ name: slice.label, index: slice.index }))
    : chart.value.series.map((name, index) => ({ name, index })).filter(series => series.name)))
/** Shades of the first chart colour, from light (low) to full (high). */
function shade(intensity: number) {
  return 0.2 + 0.8 * intensity
}
function shortText(value: string, characters: number) {
  return value.length > characters ? `${value.slice(0, Math.max(1, characters - 1))}…` : value
}
const palette = ['#0070f2', '#c0399f', '#049f9a', '#e76500', '#7958d4', '#539611']
function color(index: number) {
  const slot = index % palette.length
  return `var(--sapChart_OrderedColor_${slot + 1}, ${palette[slot]})`
}

function pointDetails(index: number, series: number) {
  const values = chart.value.points[index]?.values ?? []
  return (scatter.value || treemap.value ? chart.value.series.map((name, index) => ({ name, value: values[index] })) : [{ name: chart.value.series[series], value: values[series] }])
    .filter(detail => detail.value != null)
}

function label(index: number, series: number) {
  return [chart.value.points[index]?.label, ...pointDetails(index, series).flatMap(({ name, value }) => [name, value])]
    .filter(value => value != null && value !== '')
    .join(', ')
}

function pointModels(index: number, series: number): Ui5CardModels {
  const point = chart.value.points[index]
  const measure = chart.value.series[series]
  const timeValues = timed.value ? { time: point?.time } : {}
  const scatterValues = scatter.value
    ? timed.value ? { x: point?.time, y: point?.values[0], size: point?.values[1] } : { x: point?.values[0], y: point?.values[1], size: point?.values[2] }
    : {}
  return {
    ...props.models,
    data: props.data[index],
    chartEventData: [{ measureNames: measure, measureName: measure, value: point?.values[series], category: point?.label, ...timeValues, ...scatterValues }],
  }
}

const pointActions = computed(() => {
  if (!props.actionsEnabled || props.content.actionableArea !== 'Chart' || !Array.isArray(props.content.actions))
    return []
  return chart.value.points.map((point, index) => point.values.map((value, series) =>
    value === null ? undefined : selectUi5ManifestAction(props.content.actions, pointModels(index, series), props.formatters)))
})
const fullAction = computed(() => props.actionsEnabled && props.content.actionableArea !== 'Chart'
  ? selectUi5ManifestAction(props.content.actions, { ...props.models, data: props.data }, props.formatters)
  : undefined)
const popoverDefinition = computed(() => ui5CardRecord(props.content.popover))
const popoverActive = computed(() => props.actionsEnabled
  && resolveUi5CardBinding(popoverDefinition.value.active, { ...props.models, data: props.data }, props.formatters) === true)
const tooltip = computed(() => chart.value.tooltips && !popoverActive.value)
const popoverOpen = shallowRef(false)
const selectedPoint = shallowRef<{ index: number, series: number } | null>(null)
const pointId = (index: number, series: number) => `${titleId}-point-${index}-${series}`
const pointOpensPopover = (index: number, series: number) => popoverActive.value && !pointActions.value[index]?.[series] && !fullAction.value
const pointInteractive = (index: number, series: number) => Boolean(pointActions.value[index]?.[series] || pointOpensPopover(index, series))
const interactive = computed(() => pointActions.value.some(actions => actions.some(Boolean)) || (popoverActive.value && !fullAction.value))
const popoverItems = computed(() => {
  if (!selectedPoint.value)
    return []
  const { index, series } = selectedPoint.value
  return ui5CardActionStripItems(popoverDefinition.value.actionsStrip, pointModels(index, series), props.formatters).slice(0, 1)
})
watch([() => props.data, () => props.content, popoverActive], () => {
  popoverOpen.value = false
})

function activate(index: number, series: number) {
  const action = pointActions.value[index]?.[series]
  if (action) {
    emit('action', action)
  }
  else if (pointOpensPopover(index, series)) {
    const current = selectedPoint.value
    if (popoverOpen.value && current?.index === index && current.series === series) {
      popoverOpen.value = false
    }
    else {
      selectedPoint.value = { index, series }
      popoverOpen.value = true
    }
  }
}
function dispatchPopoverAction(action: Ui5ActionDefinition) {
  popoverOpen.value = false
  emit('action', action)
}
</script>

<template>
  <figure
    class="ui5-integration-card-chart"
    :data-chart-type="chart.type"
    :aria-labelledby="titleId"
    :class="{ 'ui5-card-chart-actionable': fullAction }"
    @click="fullAction && emit('action', fullAction)"
  >
    <figcaption :id="titleId" :class="{ sapUiInvisibleText: !chart.titleVisible }">
      {{ chart.title }}
    </figcaption>
    <svg
      v-if="hasPlot"
      :viewBox="`0 0 ${chartWidth} ${chartHeight}`"
      :style="{ minHeight: chart.minHeight }"
      :role="interactive ? 'group' : undefined"
      :aria-hidden="interactive ? undefined : true"
      :aria-label="interactive ? chart.title : undefined"
      class="ui5-card-chart-plot"
    >
      <template v-if="plot">
        <line
          class="ui5-card-chart-axis"
          :x1="plot.horizontal ? plot.zero : plot.frame.left"
          :x2="plot.horizontal ? plot.zero : plot.frame.right"
          :y1="plot.horizontal ? plot.frame.top : plot.zero"
          :y2="plot.horizontal ? plot.frame.bottom : plot.zero"
        />
        <template v-if="chart.categoryLabels">
          <text
            v-for="(entry, index) in plot.labels" :key="index" class="ui5-card-chart-label"
            :x="plot.horizontal ? plot.frame.left - 8 : entry.position"
            :y="plot.horizontal ? entry.position + 4 : plot.frame.bottom + 17"
            :text-anchor="plot.horizontal ? 'end' : 'middle'"
          >{{ entry.text.length > 14 ? `${entry.text.slice(0, 13)}…` : entry.text }}</text>
        </template>
        <template v-if="chart.valueLabels">
          <text
            v-for="tick in plot.ticks" :key="tick.value" class="ui5-card-chart-label"
            :x="plot.horizontal ? tick.position : plot.frame.left - 6"
            :y="plot.horizontal ? plot.frame.bottom + 17 : tick.position + 4"
            :text-anchor="plot.horizontal ? 'middle' : 'end'"
          >{{ tick.value }}{{ plot.normalized ? '%' : '' }}</text>
        </template>
        <template v-if="chart.secondaryLabels">
          <text
            v-for="tick in plot.secondaryTicks" :key="tick.value" class="ui5-card-chart-label ui5-card-chart-secondary-scale"
            :x="plot.horizontal ? tick.position : plot.frame.right + 6"
            :y="plot.horizontal ? plot.frame.top - 10 : tick.position + 4"
            :text-anchor="plot.horizontal ? 'middle' : 'start'"
          >{{ tick.value }}{{ plot.normalized ? '%' : '' }}</text>
        </template>
        <line v-for="(connector, index) in plot.connectors" :key="index" class="ui5-card-chart-connector" v-bind="connector" />
        <g v-for="(path, index) in plot.paths" :key="index">
          <path v-if="path.area" :d="path.area" :fill="color(path.series)" opacity="0.22" />
          <path :d="path.line" :stroke="color(path.series)" fill="none" stroke-width="2" />
        </g>
        <g
          v-for="mark in plot.marks"
          :id="pointId(mark.index, mark.series)"
          :key="`${mark.index}/${mark.series}`"
          class="ui5-card-chart-mark"
          :role="pointInteractive(mark.index, mark.series) ? 'button' : undefined"
          :tabindex="pointInteractive(mark.index, mark.series) ? 0 : undefined"
          :aria-haspopup="pointOpensPopover(mark.index, mark.series) ? 'dialog' : undefined"
          :aria-expanded="pointOpensPopover(mark.index, mark.series) ? popoverOpen && selectedPoint?.index === mark.index && selectedPoint?.series === mark.series : undefined"
          :aria-label="pointInteractive(mark.index, mark.series) ? label(mark.index, mark.series) : undefined"
          @click="activate(mark.index, mark.series)"
          @keydown.enter="activate(mark.index, mark.series)"
          @keydown.space.prevent="activate(mark.index, mark.series)"
        >
          <title v-if="tooltip">{{ label(mark.index, mark.series) }}</title>
          <circle v-if="mark.shape === 'line'" :cx="mark.x" :cy="mark.y" r="4" :fill="color(mark.series)" />
          <rect v-else v-bind="mark.box" :fill="color(mark.series)" :fill-opacity="mark.shape === 'forecast' ? 0.3 : undefined" />
          <text
            v-if="chart.dataLabels && (mark.shape === 'bar' || mark.shape === 'line')"
            class="ui5-card-chart-label"
            :x="mark.shape === 'line' ? mark.x : mark.box.x + mark.box.width / 2"
            :y="mark.shape === 'line' ? mark.y - 7 : mark.box.y + Math.min(mark.box.height / 2 + 4, 15)"
            text-anchor="middle"
          >{{ mark.value }}</text>
        </g>
        <template v-if="chart.showTotal">
          <text
            v-for="(total, index) in plot.totals" :key="index" class="ui5-card-chart-label"
            :x="plot.horizontal ? total.position + 4 : total.category"
            :y="plot.horizontal ? total.category + 4 : total.position - 4"
            :text-anchor="plot.horizontal ? 'start' : 'middle'"
          >{{ total.value }}</text>
        </template>
      </template>
      <template v-else-if="scatter">
        <path class="ui5-card-chart-axis" fill="none" :d="`M${scatter.frame.left} ${scatter.frame.top} V${scatter.frame.bottom} H${scatter.frame.right}`" />
        <template v-if="chart.valueLabels">
          <text v-for="tick in scatter.xTicks" :key="tick.value" class="ui5-card-chart-label" :x="tick.position" :y="scatter.frame.bottom + 16" text-anchor="middle">{{ tick.value }}</text>
          <text v-for="tick in scatter.yTicks" :key="tick.value" class="ui5-card-chart-label" :x="scatter.frame.left - 6" :y="tick.position + 4" text-anchor="end">{{ tick.value }}</text>
          <text class="ui5-card-chart-label" :x="scatter.frame.right" :y="scatter.frame.bottom + 32" text-anchor="end">{{ timed ? '' : chart.series[0] }}</text>
          <text class="ui5-card-chart-label" :x="scatter.frame.left" :y="scatter.frame.top - 4">{{ chart.series[timed ? 0 : 1] }}</text>
        </template>
        <g
          v-for="mark in scatter.marks"
          :id="pointId(mark.index, 0)"
          :key="mark.index"
          class="ui5-card-chart-mark"
          :role="pointInteractive(mark.index, 0) ? 'button' : undefined"
          :tabindex="pointInteractive(mark.index, 0) ? 0 : undefined"
          :aria-haspopup="pointOpensPopover(mark.index, 0) ? 'dialog' : undefined"
          :aria-expanded="pointOpensPopover(mark.index, 0) ? popoverOpen && selectedPoint?.index === mark.index : undefined"
          :aria-label="pointInteractive(mark.index, 0) ? label(mark.index, 0) : undefined"
          @click="activate(mark.index, 0)"
          @keydown.enter="activate(mark.index, 0)"
          @keydown.space.prevent="activate(mark.index, 0)"
        >
          <title v-if="tooltip">{{ label(mark.index, 0) }}</title>
          <circle :cx="mark.x" :cy="mark.y" :r="mark.radius" :fill="color(mark.color)" fill-opacity="0.75" :stroke="color(mark.color)" />
          <text v-if="chart.dataLabels" class="ui5-card-chart-label" :x="mark.x" :y="mark.y - mark.radius - 2" text-anchor="middle">{{ chart.points[mark.index]?.label }}</text>
        </g>
      </template>
      <template v-else-if="heatmap">
        <template v-if="chart.categoryLabels">
          <text v-for="(entry, index) in heatmap.columns" :key="`c${index}`" class="ui5-card-chart-label" :x="entry.position" :y="heatmap.frame.bottom + 17" text-anchor="middle">
            {{ shortText(entry.text, 12) }}
          </text>
          <text v-for="(entry, index) in heatmap.rows" :key="`r${index}`" class="ui5-card-chart-label" :x="heatmap.frame.left - 8" :y="entry.position + 4" text-anchor="end">
            {{ shortText(entry.text, 14) }}
          </text>
        </template>
        <g
          v-for="mark in heatmap.marks"
          :id="pointId(mark.index, 0)"
          :key="mark.index"
          class="ui5-card-chart-mark"
          :role="pointInteractive(mark.index, 0) ? 'button' : undefined"
          :tabindex="pointInteractive(mark.index, 0) ? 0 : undefined"
          :aria-haspopup="pointOpensPopover(mark.index, 0) ? 'dialog' : undefined"
          :aria-expanded="pointOpensPopover(mark.index, 0) ? popoverOpen && selectedPoint?.index === mark.index : undefined"
          :aria-label="pointInteractive(mark.index, 0) ? label(mark.index, 0) : undefined"
          @click="activate(mark.index, 0)"
          @keydown.enter="activate(mark.index, 0)"
          @keydown.space.prevent="activate(mark.index, 0)"
        >
          <title v-if="tooltip">{{ label(mark.index, 0) }}</title>
          <rect v-bind="mark.box" :fill="color(0)" :fill-opacity="shade(mark.intensity)" />
          <text v-if="chart.dataLabels" class="ui5-card-chart-label" :x="mark.box.x + mark.box.width / 2" :y="mark.box.y + mark.box.height / 2 + 4" text-anchor="middle">{{ mark.value }}</text>
        </g>
      </template>
      <template v-else-if="treemap">
        <g
          v-for="mark in treemap.marks"
          :id="pointId(mark.index, 0)"
          :key="mark.index"
          class="ui5-card-chart-mark"
          :role="pointInteractive(mark.index, 0) ? 'button' : undefined"
          :tabindex="pointInteractive(mark.index, 0) ? 0 : undefined"
          :aria-haspopup="pointOpensPopover(mark.index, 0) ? 'dialog' : undefined"
          :aria-expanded="pointOpensPopover(mark.index, 0) ? popoverOpen && selectedPoint?.index === mark.index : undefined"
          :aria-label="pointInteractive(mark.index, 0) ? label(mark.index, 0) : undefined"
          @click="activate(mark.index, 0)"
          @keydown.enter="activate(mark.index, 0)"
          @keydown.space.prevent="activate(mark.index, 0)"
        >
          <title v-if="tooltip">{{ label(mark.index, 0) }}</title>
          <rect
            v-bind="mark.box" rx="2"
            :fill="color(mark.intensity === undefined ? mark.color : 0)"
            :fill-opacity="mark.intensity === undefined ? 0.85 : shade(mark.intensity)"
          />
          <text
            v-if="chart.categoryLabels && mark.characters > 1"
            class="ui5-card-chart-label ui5-card-chart-tile-label"
            :x="mark.box.x + 4" :y="mark.box.y + 14"
          >{{ shortText(chart.points[mark.index]?.label ?? '', mark.characters) }}</text>
        </g>
      </template>
      <template v-else-if="radar">
        <path v-for="(ring, index) in radar.rings" :key="`ring${index}`" class="ui5-card-chart-axis" fill="none" :d="ring" />
        <line v-for="(spoke, index) in radar.spokes" :key="`spoke${index}`" class="ui5-card-chart-axis" :x1="radar.center.x" :y1="radar.center.y" :x2="spoke.end.x" :y2="spoke.end.y" />
        <template v-if="chart.categoryLabels">
          <text v-for="(spoke, index) in radar.spokes" :key="`label${index}`" class="ui5-card-chart-label" :x="spoke.label.x" :y="spoke.label.y + 4" :text-anchor="spoke.anchor">
            {{ shortText(spoke.text, 14) }}
          </text>
        </template>
        <text v-if="chart.valueLabels" class="ui5-card-chart-label" :x="radar.center.x + 4" :y="radar.center.y - 84 + 10">{{ radar.high }}</text>
        <path v-for="polygon in radar.polygons" :key="`polygon${polygon.key}`" :d="polygon.path" :fill="color(polygon.key)" fill-opacity="0.18" :stroke="color(polygon.key)" stroke-width="2" />
        <g
          v-for="mark in radar.marks"
          :id="pointId(mark.index, mark.series)"
          :key="`${mark.index}/${mark.series}`"
          class="ui5-card-chart-mark"
          :role="pointInteractive(mark.index, mark.series) ? 'button' : undefined"
          :tabindex="pointInteractive(mark.index, mark.series) ? 0 : undefined"
          :aria-haspopup="pointOpensPopover(mark.index, mark.series) ? 'dialog' : undefined"
          :aria-expanded="pointOpensPopover(mark.index, mark.series) ? popoverOpen && selectedPoint?.index === mark.index && selectedPoint?.series === mark.series : undefined"
          :aria-label="pointInteractive(mark.index, mark.series) ? label(mark.index, mark.series) : undefined"
          @click="activate(mark.index, mark.series)"
          @keydown.enter="activate(mark.index, mark.series)"
          @keydown.space.prevent="activate(mark.index, mark.series)"
        >
          <title v-if="tooltip">{{ label(mark.index, mark.series) }}</title>
          <circle :cx="mark.x" :cy="mark.y" r="3.5" :fill="color(mark.color)" />
          <text v-if="chart.dataLabels" class="ui5-card-chart-label" :x="mark.x" :y="mark.y - 7" text-anchor="middle">{{ mark.value }}</text>
        </g>
      </template>
      <template v-else>
        <g
          v-for="slice in slices"
          :id="pointId(slice.index, 0)"
          :key="slice.index"
          class="ui5-card-chart-mark"
          :role="pointInteractive(slice.index, 0) ? 'button' : undefined"
          :tabindex="pointInteractive(slice.index, 0) ? 0 : undefined"
          :aria-haspopup="pointOpensPopover(slice.index, 0) ? 'dialog' : undefined"
          :aria-expanded="pointOpensPopover(slice.index, 0) ? popoverOpen && selectedPoint?.index === slice.index && selectedPoint?.series === 0 : undefined"
          :aria-label="pointInteractive(slice.index, 0) ? label(slice.index, 0) : undefined"
          @click="activate(slice.index, 0)"
          @keydown.enter="activate(slice.index, 0)"
          @keydown.space.prevent="activate(slice.index, 0)"
        >
          <title v-if="tooltip">{{ label(slice.index, 0) }}</title>
          <circle
            cx="200" cy="112" :r="chart.type === 'donut' ? 66 : 47" pathLength="100" fill="none"
            :stroke="color(slice.index)" :stroke-width="chart.type === 'donut' ? 32 : 94"
            :stroke-dasharray="`${slice.size} ${100 - slice.size}`" :stroke-dashoffset="-slice.offset"
            transform="rotate(-90 200 112)"
          />
          <text
            v-if="chart.dataLabels"
            class="ui5-card-chart-label"
            :x="200 + 102 * Math.cos(slice.angle)"
            :y="116 + 102 * Math.sin(slice.angle)"
            text-anchor="middle"
          >{{ slice.value }}</text>
        </g>
      </template>
    </svg>
    <Ui5Popover
      v-if="selectedPoint"
      :key="pointId(selectedPoint.index, selectedPoint.series)"
      v-model:open="popoverOpen"
      :open-by="pointId(selectedPoint.index, selectedPoint.series)"
      :title="chart.points[selectedPoint.index]?.label"
      placement="VerticalPreferredBottom"
      @after-close="!popoverOpen && (selectedPoint = null)"
    >
      <dl class="ui5-card-chart-popover-value">
        <template v-for="detail in pointDetails(selectedPoint.index, selectedPoint.series)" :key="detail.name">
          <dt v-if="detail.name">
            {{ detail.name }}
          </dt>
          <dd>{{ detail.value }}</dd>
        </template>
      </dl>
      <Ui5IntegrationCardActionStrip :items="popoverItems" @action="dispatchPopoverAction" />
    </Ui5Popover>
    <div v-if="hasPlot && chart.legendVisible && shadeScale" class="ui5-card-chart-scale" aria-hidden="true">
      <span>{{ shadeScale.low }}</span>
      <span class="ui5-card-chart-scale-bar" :style="{ backgroundColor: color(0) }" />
      <span>{{ shadeScale.high }}</span>
    </div>
    <ul v-if="hasPlot && chart.legendVisible && legend.length" class="ui5-card-chart-legend">
      <li v-for="item in legend" :key="item.index">
        <span :style="{ backgroundColor: color(item.index) }" aria-hidden="true" />
        {{ item.name }}
      </li>
    </ul>
    <dl v-if="hasData" :class="{ sapUiInvisibleText: hasPlot }">
      <template v-for="(point, index) in chart.points" :key="index">
        <dt v-if="point.values.some(value => value !== null)">
          {{ point.label }}
        </dt>
        <template v-for="(value, series) in point.values" :key="series">
          <dd v-if="value !== null">
            {{ chart.series[series] }} {{ value }}
          </dd>
        </template>
      </template>
    </dl>
  </figure>
</template>

<style scoped>
.ui5-integration-card-chart {
  margin: 0;
  padding: 0.5rem 1rem;
}
.ui5-card-chart-plot {
  display: block;
  width: 100%;
}
.ui5-card-chart-axis,
.ui5-card-chart-connector {
  stroke: var(--sapList_BorderColor, currentColor);
}
.ui5-card-chart-connector {
  stroke-dasharray: 3 2;
}
.ui5-card-chart-label {
  fill: var(--sapTextColor, currentColor);
  font-size: 11px;
}
.ui5-card-chart-actionable,
.ui5-card-chart-mark[role='button'] {
  cursor: pointer;
}
.ui5-card-chart-mark:focus-visible {
  outline: 2px solid var(--sapContent_FocusColor, currentColor);
  outline-offset: 2px;
}
.ui5-card-chart-popover-value {
  margin: 0.5rem 1rem;
}
.ui5-card-chart-popover-value dd {
  margin: 0;
  font-weight: bold;
}
.ui5-card-chart-tile-label {
  fill: var(--sapContent_ContrastTextColor, #fff);
  pointer-events: none;
}
.ui5-card-chart-scale {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: var(--sapFontSmallSize, 0.75rem);
}
/* Fades the first chart colour from the low shade to the full colour, like the cells it explains. */
.ui5-card-chart-scale-bar {
  inline-size: 6rem;
  block-size: 0.5rem;
  border-radius: 0.25rem;
  mask-image: linear-gradient(to right, rgb(0 0 0 / 20%), #000);
}
.ui5-card-chart-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1rem;
  padding: 0;
  margin: 0;
  list-style: none;
}
.ui5-card-chart-legend span {
  display: inline-block;
  inline-size: 0.625rem;
  block-size: 0.625rem;
  margin-inline-end: 0.25rem;
  border-radius: 0.125rem;
}
</style>
