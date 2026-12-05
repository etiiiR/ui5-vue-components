<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { Ui5MicroChartBaseProps } from '../ui5MicroChart'
import type { MicroChartScene } from './ui5MicroChartGeometry'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed } from 'vue'
import { ui5FioriAnalyticalChartLocaleMessages, ui5FioriAnalyticalChartMessages } from '../ui5FioriAnalyticalChartMessages'
import Ui5MicroChartMarks from './Ui5MicroChartMarks.vue'

const props = defineProps<{
  config: Ui5MicroChartBaseProps
  scene: MicroChartScene
  variant: string
  align?: 'Left' | 'Center' | 'Right'
  narrow?: boolean
  responsive?: boolean
  shrinkable?: boolean
}>()
const messages = useUi5Messages(ui5FioriAnalyticalChartMessages, ui5FioriAnalyticalChartLocaleMessages)
const noData = computed(() => props.config.noDataText ?? messages.value.noData)
const summary = computed(() => {
  const { summary, top, bottom } = props.scene
  const labels = [...top ?? [], ...bottom ?? []].map(label => label?.text)
  return [...new Set([props.config.ariaLabel, ...(summary.length ? summary : [noData.value]), ...labels])].filter(Boolean).join('. ')
})
const sizing = computed<CSSProperties>(() => ({
  'inlineSize': props.config.width || undefined,
  'minBlockSize': props.config.height || undefined,
  'justifyItems': props.align === 'Right' ? 'end' : props.align === 'Center' ? 'center' : 'start',
  '--chart-ratio': `${props.scene.width ?? 240} / ${props.scene.height ?? 64}`,
}))
const responsive = computed(() => props.responsive || props.config.isResponsive || props.config.size === 'Responsive')
</script>

<template>
  <component
    :is="config.onPress ? 'button' : 'div'"
    v-if="scene.summary.length || !config.hideOnNoData"
    class="ui5-microchart"
    :class="[
      `ui5-microchart--${config.size ?? 'Auto'}`,
      { 'ui5-microchart--responsive': responsive, 'ui5-microchart--radial': variant === 'radial', 'ui5-microchart--narrow': narrow, 'ui5-microchart--shrinkable': shrinkable },
    ]"
    :data-chart="variant"
    :type="config.onPress ? 'button' : undefined"
    :role="config.onPress ? undefined : 'img'"
    :aria-label="summary"
    :style="sizing"
    @click="config.onPress?.($event)"
  >
    <span v-if="!scene.summary.length" class="ui5-microchart__empty" aria-hidden="true">{{ noData }}</span>
    <template v-else>
      <span v-if="scene.top?.some(Boolean)" class="ui5-microchart__labels" aria-hidden="true">
        <span v-for="(label, index) in scene.top" :key="index" :style="{ color: label?.color }">{{ label?.text }}</span>
      </span>
      <span v-if="scene.rows" class="ui5-microchart__rows" aria-hidden="true">
        <span v-for="(row, index) in scene.rows" :key="index" class="ui5-microchart__row">
          <span v-if="row.label">{{ row.label }}</span>
          <svg :viewBox="`0 0 ${scene.width ?? 240} ${scene.height ?? 16}`" preserveAspectRatio="none" focusable="false">
            <Ui5MicroChartMarks :marks="row.marks" />
          </svg>
          <span v-if="row.value">{{ row.value }}</span>
        </span>
      </span>
      <svg
        v-else class="ui5-microchart__plot" :viewBox="`0 0 ${scene.width ?? 240} ${scene.height ?? 64}`"
        aria-hidden="true" focusable="false"
      >
        <Ui5MicroChartMarks :marks="scene.marks" />
      </svg>
      <span v-if="scene.bottom?.some(Boolean)" class="ui5-microchart__labels" aria-hidden="true">
        <span v-for="(label, index) in scene.bottom" :key="index" :style="{ color: label?.color }">{{ label?.text }}</span>
      </span>
    </template>
  </component>
</template>

<style scoped>
.ui5-microchart {
  box-sizing: border-box;
  display: inline-grid;
  gap: 0.15rem;
  align-content: center;
  max-inline-size: 100%;
  inline-size: var(--chart-size, 10rem);
  margin: 0;
  color: var(--sapTextColor, #131e29);
  vertical-align: middle;
  text-align: start;
  font: inherit;
}
button.ui5-microchart {
  border: 1px solid transparent;
  border-radius: 0.25rem;
  background: transparent;
  cursor: pointer;
  padding: 0.15rem;
}
button.ui5-microchart:hover {
  background: var(--sapList_Hover_Background, #eef2f5);
}
button.ui5-microchart:focus-visible {
  outline: 2px solid var(--sapContent_FocusColor, #0064d9);
  outline-offset: 1px;
}
.ui5-microchart--XS {
  --chart-size: 5.5rem;
}
.ui5-microchart--S {
  --chart-size: 7.5rem;
}
.ui5-microchart--M {
  --chart-size: 11rem;
}
.ui5-microchart--L {
  --chart-size: 15rem;
}
.ui5-microchart--radial {
  --chart-size: 3.75rem;
}
.ui5-microchart--narrow {
  --chart-size: 6rem;
}
.ui5-microchart--responsive {
  --chart-size: 100%;
}
.ui5-microchart--shrinkable {
  min-inline-size: 0;
}
.ui5-microchart__plot {
  display: block;
  inline-size: 100%;
  aspect-ratio: var(--chart-ratio);
  overflow: visible;
}
.ui5-microchart--radial .ui5-microchart__plot {
  inline-size: min(100%, 3.75rem);
}
.ui5-microchart__labels,
.ui5-microchart__rows {
  inline-size: 100%;
  min-inline-size: 0;
}
.ui5-microchart__labels {
  display: flex;
  gap: 0.25rem;
  font-size: 0.72em;
  font-variant-numeric: tabular-nums;
}
.ui5-microchart__labels > span {
  flex: 1 1 0;
  min-inline-size: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: center;
}
.ui5-microchart__labels > span:first-child:not(:only-child) {
  text-align: start;
}
.ui5-microchart__labels > span:last-child:not(:only-child) {
  text-align: end;
}
.ui5-microchart__row {
  display: grid;
  grid-template-columns: minmax(0, 34%) minmax(0, 1fr) auto;
  align-items: center;
  gap: 0.3rem;
  font-size: 0.72em;
}
.ui5-microchart__row > span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ui5-microchart__row > svg {
  grid-column: 2;
  display: block;
  width: 100%;
  height: 0.9rem;
}
.ui5-microchart__empty {
  font-size: 0.75em;
  color: var(--sapContent_LabelColor, #556b82);
}
</style>
