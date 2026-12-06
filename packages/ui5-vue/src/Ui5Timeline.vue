<script setup lang="ts">
import type { Ui5TimelineEntry, Ui5TimelineProps } from './ui5Timeline'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { cloneVNode, Fragment, h, ref, watch } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import { getTimelineDate } from './ui5Timeline'
import Ui5TimelineItem from './Ui5TimelineItem.vue'

const props = withDefaults(defineProps<Ui5TimelineProps>(), {
  alignment: 'Right',
  axisOrientation: 'Vertical',
  enableScroll: true,
  growing: true,
  growingThreshold: 5,
  groupByType: 'None',
  noDataText: 'No timeline entries',
  showHeaderBar: true,
  showIcons: true,
  showItemFilter: true,
  showSearch: true,
  showSort: true,
  sort: true,
  width: '100%',
})
const emit = defineEmits<{
  'grow': []
  'select': [event: { selectedItem: Ui5TimelineEntry, userAction: true }]
  'filterSelectionChange': [event: { type: 'Search' | 'Item', searchTerm: string, selectedItem: string }]
  'update:sortOldestFirst': [value: boolean]
}>()
const slots = defineSlots<{ default?: () => unknown, customFilter?: () => unknown }>()
const locale = useUi5LocaleLanguage()
const search = ref('')
const filter = ref('')
const oldestFirst = ref(props.sortOldestFirst)
const page = ref(1)
watch(() => props.sortOldestFirst, value => oldestFirst.value = value)
watch([search, filter, oldestFirst], () => page.value = 1)

function entries() {
  const children = ui5SlotChildren(slots.default?.())
  if (children.length)
    return children.map((node, index) => ({ node, entry: (node.props ?? {}) as Ui5TimelineEntry, index }))
  return (props.data ?? []).map((entry, index) => ({ node: null, entry, index }))
}

function filterOptions() {
  return [...new Set(entries().flatMap(({ entry }) => entry.filterValue ? [entry.filterValue] : []))]
}

function onFilter(type: 'Search' | 'Item') {
  emit('filterSelectionChange', { type, searchTerm: search.value, selectedItem: filter.value })
}

function changeSort() {
  oldestFirst.value = !oldestFirst.value
  emit('update:sortOldestFirst', oldestFirst.value)
}

function grow() {
  page.value++
  emit('grow')
}

function dateGroup(entry: Ui5TimelineEntry) {
  const date = getTimelineDate(entry.dateTime)
  if (!date || props.groupByType === 'None')
    return ''
  const options: Intl.DateTimeFormatOptions = { year: 'numeric' }
  if (props.groupByType !== 'Year')
    options.month = 'long'
  if (props.groupByType === 'Day')
    options.day = 'numeric'
  return new Intl.DateTimeFormat(locale.value, options).format(date)
}

function Content() {
  const term = search.value.trim().toLocaleLowerCase(locale.value)
  const matching = entries().filter(({ entry }) => {
    const matchesFilter = !filter.value || entry.filterValue === filter.value
    const searchable = [entry.title, entry.text, entry.userName, entry.status].join(' ').toLocaleLowerCase(locale.value)
    return matchesFilter && (!term || searchable.includes(term))
  })
  if (props.sort) {
    matching.sort(({ entry: left }, { entry: right }) => {
      const leftDate = getTimelineDate(left.dateTime)?.getTime()
      const rightDate = getTimelineDate(right.dateTime)?.getTime()
      if (leftDate === undefined || rightDate === undefined)
        return Number(leftDate === undefined) - Number(rightDate === undefined)
      return (oldestFirst.value ? 1 : -1) * (leftDate - rightDate)
    })
  }

  if (!matching.length)
    return h('p', { class: 'ui5-timeline__empty', role: 'status' }, props.noDataText)

  const limit = props.growing ? page.value * Math.max(1, props.growingThreshold) : matching.length
  let previousGroup = ''
  const children = matching.slice(0, limit).flatMap(({ node, entry, index }) => {
    const group = dateGroup(entry)
    const heading = group && group !== previousGroup ? h('li', { class: 'ui5-timeline__group', key: `group-${index}` }, group) : null
    previousGroup = group
    const itemProps = {
      key: node?.key ?? entry.id ?? index,
      showIcon: props.showIcons,
      onSelect: () => emit('select', { selectedItem: entry, userAction: true }),
    }
    const item = node ? cloneVNode(node, itemProps) : h(Ui5TimelineItem, { ...entry, ...itemProps })
    return heading ? [heading, item] : [item]
  })
  return h(Fragment, null, [
    h('ol', { class: 'ui5-timeline__entries' }, children),
    limit < matching.length ? h('button', { type: 'button', class: 'ui5-timeline__more', onClick: grow }, 'Show more') : null,
  ])
}
</script>

<template>
  <section
    class="ui5-timeline"
    :class="[axisOrientation === 'Horizontal' && 'ui5-timeline--horizontal', alignment === 'Left' && 'ui5-timeline--left', enableDoubleSided && 'ui5-timeline--two-sided']"
    :style="{ width, height, overflow: enableScroll ? 'auto' : undefined }"
    aria-label="Timeline"
  >
    <div v-if="showHeaderBar" class="ui5-timeline__toolbar">
      <label v-if="showSearch">
        Search
        <input v-model="search" type="search" @input="onFilter('Search')">
      </label>
      <label v-if="showItemFilter && filterOptions().length">
        Filter
        <select v-model="filter" @change="onFilter('Item')">
          <option value="">All</option>
          <option v-for="option in filterOptions()" :key="option" :value="option">{{ option }}</option>
        </select>
      </label>
      <button v-if="sort && showSort" type="button" @click="changeSort">
        {{ oldestFirst ? 'Oldest first' : 'Newest first' }}
      </button>
      <slot name="customFilter" />
    </div>
    <div class="ui5-timeline__viewport">
      <Content />
    </div>
  </section>
</template>

<style>
.ui5-timeline {
  box-sizing: border-box;
  max-width: 100%;
}

.ui5-timeline__viewport {
  position: relative;
  z-index: 0;
  will-change: transform;
}

.ui5-timeline__toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
  padding: 0.5rem 0.75rem;
  border-block-end: 1px solid var(--sapList_BorderColor, #d9d9d9);
}

.ui5-timeline__toolbar input,
.ui5-timeline__toolbar select,
.ui5-timeline__toolbar button,
.ui5-timeline__more {
  font: inherit;
  color: var(--sapTextColor, #1d2d3e);
  background: var(--sapGroup_ContentBackground, white);
  border: 1px solid var(--sapField_BorderColor, #89919a);
  border-radius: 0.25rem;
  padding: 0.25rem 0.5rem;
}

.ui5-timeline__entries {
  margin: 0;
  padding: 0 10px 19px;
  list-style: none;
}

.ui5-timeline__more,
.ui5-timeline__empty,
.ui5-timeline__group {
  margin: 0.75rem;
}

.ui5-timeline__group {
  font-weight: 600;
}

.ui5-timeline--horizontal .ui5-timeline__entries {
  display: flex;
  align-items: start;
  width: max-content;
}

.ui5-timeline--horizontal .ui5-timeline-entry {
  display: block;
  width: 14rem;
}

.ui5-timeline--horizontal .ui5-timeline-entry__marker {
  margin: 0 0.75rem;
}

.ui5-timeline--left:not(.ui5-timeline--horizontal) .ui5-timeline-entry,
.ui5-timeline--two-sided:not(.ui5-timeline--left, .ui5-timeline--horizontal) .ui5-timeline-entry:nth-child(even) {
  grid-template-columns: minmax(0, 1fr) 26px;
}

.ui5-timeline--left:not(.ui5-timeline--horizontal) .ui5-timeline-entry__marker,
.ui5-timeline--two-sided:not(.ui5-timeline--left, .ui5-timeline--horizontal)
  .ui5-timeline-entry:nth-child(even)
  .ui5-timeline-entry__marker {
  grid-column: 2;
  grid-row: 1;
}

.ui5-timeline--left:not(.ui5-timeline--horizontal) .ui5-timeline-entry__content,
.ui5-timeline--two-sided:not(.ui5-timeline--left, .ui5-timeline--horizontal)
  .ui5-timeline-entry:nth-child(even)
  .ui5-timeline-entry__content {
  grid-column: 1;
  grid-row: 1;
  margin-inline: 3px 15px;
}

.ui5-timeline--left:not(.ui5-timeline--horizontal) .ui5-timeline-entry__content::before,
.ui5-timeline--two-sided:not(.ui5-timeline--left, .ui5-timeline--horizontal)
  .ui5-timeline-entry:nth-child(even)
  .ui5-timeline-entry__content::before {
  inset-inline: auto -7px;
  transform: rotate(225deg);
}

.ui5-timeline--left:not(.ui5-timeline--horizontal) .ui5-timeline-entry::before,
.ui5-timeline--two-sided:not(.ui5-timeline--left, .ui5-timeline--horizontal)
  .ui5-timeline-entry:nth-child(even)::before {
  inset-inline: auto 13px;
}

.ui5-timeline--horizontal .ui5-timeline-entry::before {
  content: none;
}

.ui5-timeline--horizontal .ui5-timeline-entry__content::before {
  inset-block-start: -7px;
  inset-inline-start: calc(50% - 6px);
  transform: rotate(135deg);
}
</style>
