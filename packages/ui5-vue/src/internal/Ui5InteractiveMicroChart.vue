<script setup lang="ts" generic="Item extends Ui5InteractiveLineChartPoint">
import type { CSSProperties } from 'vue'
import type { Ui5InteractiveLineChartPoint, Ui5InteractiveMicroChartProps, Ui5MicroChartSelection } from '../ui5MicroChart'
import type { InteractiveMicroChartEntry, InteractiveMicroChartKind } from './ui5InteractiveMicroChart'
import { useUi5LocaleDirection, useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, shallowRef, useTemplateRef, watch } from 'vue'
import { ui5FioriAnalyticalChartLocaleMessages, ui5FioriAnalyticalChartMessages } from '../ui5FioriAnalyticalChartMessages'
import { interactiveMicroChartEntries, interactiveMicroChartMarks } from './ui5InteractiveMicroChart'
import { numberText } from './ui5MicroChartGeometry'
import Ui5MicroChartMarks from './Ui5MicroChartMarks.vue'

const props = defineProps<{
  config: Ui5InteractiveMicroChartProps
  items?: readonly Item[]
  kind: InteractiveMicroChartKind
  limit: number
  labelWidth?: string
  min?: number
  max?: number
  precedingPoint?: number
  succeedingPoint?: number
  filled?: boolean
}>()
const emit = defineEmits<{ change: [selection: Ui5MicroChartSelection<Item>] }>()
const locale = useUi5LocaleLanguage()
const rtl = useUi5LocaleDirection()
const messages = useUi5Messages(ui5FioriAnalyticalChartMessages, ui5FioriAnalyticalChartLocaleMessages)
const noData = computed(() => props.config.noDataText ?? messages.value.noData)
const entries = computed(() => interactiveMicroChartEntries(props.items ?? [], props.kind))
const visible = computed(() => entries.value.slice(0, Number.isSafeInteger(props.limit) ? Math.max(0, props.limit) : entries.value.length))
const marks = computed(() => interactiveMicroChartMarks(visible.value, props.kind, props))
const editable = computed(() => props.config.selectionEnabled !== false && !props.config.showError && visible.value.length > 0)
const passivePress = computed(() => !editable.value && !!props.config.onPress)
const activeKey = shallowRef<string>()
const overrides = shallowRef(new Map<string, boolean>())
const selection = computed(() => props.config.selectedKeys ?? entries.value.filter(({ key, item }) => overrides.value.get(key) ?? item.selected).map(item => item.key))
const tabKey = computed(() => visible.value.some(item => item.key === activeKey.value) ? activeKey.value : visible.value[0]?.key)
const buttons = useTemplateRef<HTMLButtonElement[]>('choices')

watch(entries, (updated) => {
  const valid = new Set(updated.map(item => item.key))
  const retained = new Map([...overrides.value].filter(([key]) => valid.has(key)))
  if (retained.size !== overrides.value.size)
    overrides.value = retained
})

function formatted(item: InteractiveMicroChartEntry<Item>) {
  return item.item.displayedValue ?? numberText(item.value, locale.value)
}
function itemLabel(item: InteractiveMicroChartEntry<Item>) {
  return [item.item.label, item.item.secondaryLabel, formatted(item)].filter(Boolean).join(', ')
}
const label = computed(() => {
  const title = props.config.ariaLabel
  if (props.config.showError)
    return [title, props.config.errorMessageTitle, props.config.errorMessage].filter(Boolean).join('. ')
  const detail = visible.value.length ? visible.value.map(itemLabel) : [noData.value]
  return [title, ...(editable.value && title ? [] : detail)].filter(Boolean).join('. ')
})
const sizing = computed<CSSProperties>(() => ({
  'inlineSize': props.config.width || undefined,
  'minBlockSize': props.config.height || undefined,
  '--chart-label-width': props.labelWidth || '37%',
}))

function toggle(item: InteractiveMicroChartEntry<Item>) {
  if (!editable.value)
    return
  activeKey.value = item.key
  const keys = new Set(selection.value)
  const selected = !keys.has(item.key)
  if (selected)
    keys.add(item.key)
  else
    keys.delete(item.key)
  if (props.config.selectedKeys === undefined)
    overrides.value = new Map(overrides.value).set(item.key, selected)
  emit('change', {
    key: item.key,
    item: item.item,
    selected,
    selectedItems: entries.value.filter(entry => keys.has(entry.key)).map(entry => entry.item),
    selectedKeys: [...keys],
  })
}
function clickChoice(item: InteractiveMicroChartEntry<Item>, event: MouseEvent) {
  toggle(item)
  props.config.onPress?.(event)
}

function keydown(event: KeyboardEvent, item: InteractiveMicroChartEntry<Item>) {
  if (event.altKey || event.ctrlKey || event.metaKey)
    return
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    if (!event.repeat)
      (event.currentTarget as HTMLButtonElement).click()
    return
  }
  const index = visible.value.findIndex(entry => entry.key === item.key)
  const offset: Partial<Record<string, number>> = {
    ArrowDown: 1,
    ArrowUp: -1,
    ArrowLeft: rtl.value ? 1 : -1,
    ArrowRight: rtl.value ? -1 : 1,
  }
  const shift = offset[event.key]
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? visible.value.length - 1 : shift !== undefined ? (index + shift + visible.value.length) % visible.value.length : undefined
  if (next === undefined)
    return
  event.preventDefault()
  activeKey.value = visible.value[next]?.key
  buttons.value?.find(button => button.dataset.key === activeKey.value)?.focus()
}
</script>

<template>
  <component
    :is="passivePress ? 'button' : 'div'"
    v-if="visible.length || config.showError || !config.hideOnNoData"
    class="ui5-interactive-microchart"
    :class="[
      `ui5-interactive-microchart--${kind}`, `ui5-interactive-microchart--${config.size ?? 'Auto'}`,
      { 'ui5-interactive-microchart--responsive': config.isResponsive || config.size === 'Responsive' },
    ]"
    :data-chart="`interactive-${kind}`"
    :type="passivePress ? 'button' : undefined"
    :role="passivePress ? undefined : editable ? 'group' : 'img'"
    :aria-label="label"
    :style="sizing"
    @click="passivePress && config.onPress?.($event)"
  >
    <span v-if="config.showError" class="ui5-interactive-microchart__error">
      <strong v-if="config.errorMessageTitle">{{ config.errorMessageTitle }}</strong>
      <span>{{ config.errorMessage }}</span>
    </span>
    <span v-else-if="!visible.length" class="ui5-interactive-microchart__empty">{{ noData }}</span>
    <template v-else>
      <svg
        v-if="kind !== 'bar'" class="ui5-interactive-microchart__plot"
        :viewBox="`0 0 ${marks.width} ${marks.height}`" aria-hidden="true" focusable="false"
      >
        <Ui5MicroChartMarks :marks="marks.base" />
        <g
          v-for="entry in visible" :key="entry.key" :data-mark="entry.key"
          :class="{ 'is-selectable': editable, 'is-selected': selection.includes(entry.key) }"
          @click="editable && clickChoice(entry, $event)"
        >
          <Ui5MicroChartMarks :marks="marks.groups[entry.key] ?? []" />
        </g>
      </svg>
      <span class="ui5-interactive-microchart__choices">
        <component
          :is="editable ? 'button' : 'span'" v-for="entry in visible" :key="entry.key" ref="choices"
          class="ui5-interactive-microchart__item"
          :type="editable ? 'button' : undefined"
          :data-key="entry.key"
          :tabindex="editable ? (entry.key === tabKey ? 0 : -1) : undefined"
          :aria-label="editable ? itemLabel(entry) : undefined"
          :aria-pressed="editable ? selection.includes(entry.key) : undefined"
          @focus="activeKey = entry.key"
          @keydown="editable && keydown($event, entry)"
          @click="editable && clickChoice(entry, $event)"
        >
          <span v-if="kind !== 'bar'" class="ui5-interactive-microchart__swatch" :style="{ backgroundColor: marks.colors[entry.key] }" />
          <span class="ui5-interactive-microchart__label">
            <span v-if="entry.item.label">{{ entry.item.label }}</span>
            <small v-if="entry.item.secondaryLabel">{{ entry.item.secondaryLabel }}</small>
          </span>
          <svg v-if="kind === 'bar'" viewBox="0 0 240 20" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <Ui5MicroChartMarks :marks="marks.groups[entry.key] ?? []" />
          </svg>
          <span class="ui5-interactive-microchart__value">{{ formatted(entry) }}</span>
        </component>
      </span>
    </template>
  </component>
</template>

<style scoped>
.ui5-interactive-microchart {
  display: inline-grid;
  vertical-align: middle;
  align-items: center;
  max-inline-size: 100%;
  inline-size: var(--chart-size, 16rem);
  gap: 0.3rem;
  margin: 0;
  box-sizing: border-box;
  text-align: start;
  color: var(--sapTextColor, #131e29);
  font: inherit;
}
button.ui5-interactive-microchart {
  border: 1px solid transparent;
  border-radius: 0.25rem;
  padding: 0.15rem;
  background: transparent;
  cursor: pointer;
}
.ui5-interactive-microchart--XS {
  --chart-size: 9rem;
}
.ui5-interactive-microchart--S {
  --chart-size: 12rem;
}
.ui5-interactive-microchart--L {
  --chart-size: 22rem;
}
.ui5-interactive-microchart--responsive {
  --chart-size: 100%;
}
.ui5-interactive-microchart--donut:not(:has(.ui5-interactive-microchart__error, .ui5-interactive-microchart__empty)) {
  grid-template-columns: minmax(2.5rem, 31%) minmax(0, 1fr);
}
.ui5-interactive-microchart__plot {
  width: 100%;
  overflow: visible;
}
.ui5-interactive-microchart__choices {
  display: grid;
  gap: 0.15rem;
  min-width: 0;
}
.ui5-interactive-microchart__item {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 0.35rem;
  min-inline-size: 0;
  min-block-size: 1.35rem;
  padding: 0.15rem 0.3rem;
  border: 1px solid transparent;
  border-radius: 0.2rem;
  color: inherit;
  text-align: inherit;
  font: inherit;
  font-size: 0.76em;
  background: transparent;
}
.ui5-interactive-microchart--bar .ui5-interactive-microchart__item {
  grid-template-columns: minmax(0, var(--chart-label-width)) minmax(0, 1fr) auto;
}
.ui5-interactive-microchart__item > svg {
  width: 100%;
  height: 0.9rem;
}
button.ui5-interactive-microchart__item {
  cursor: pointer;
}
button.ui5-interactive-microchart__item:hover {
  background: var(--sapList_Hover_Background, #eef2f5);
}
.ui5-interactive-microchart__item[aria-pressed='true'] {
  border-color: var(--sapSelectedColor, #0064d9);
  background: var(--sapList_SelectionBackgroundColor, #e8f3ff);
}
button.ui5-interactive-microchart:focus-visible,
button.ui5-interactive-microchart__item:focus-visible {
  outline: 2px solid var(--sapContent_FocusColor, #0064d9);
  outline-offset: 1px;
}
.ui5-interactive-microchart__label {
  display: grid;
  gap: 0.1rem;
  overflow: hidden;
}
.ui5-interactive-microchart__label > * {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ui5-interactive-microchart__value {
  font-variant-numeric: tabular-nums;
}
.ui5-interactive-microchart__swatch {
  inline-size: 0.55rem;
  block-size: 0.55rem;
  border-radius: 50%;
}
.ui5-interactive-microchart__empty {
  font-size: 0.75em;
  color: var(--sapContent_LabelColor, #556b82);
}
.ui5-interactive-microchart__error {
  display: grid;
  gap: 0.15rem;
  color: var(--sapNegativeTextColor, #aa0808);
}
.is-selectable {
  cursor: pointer;
}
.is-selectable:hover,
.is-selected {
  filter: drop-shadow(0 0 2px var(--sapContent_ContrastShadowColor, #34455d));
}
</style>
