<script setup lang="ts">
import type { VNodeChild } from 'vue'
import type { Ui5DataTableSection } from '../ui5DataTable'
import type { Ui5DataTableSectionMatch } from './ui5DataTableSections'

defineProps<{
  matches: readonly Ui5DataTableSectionMatch[]
  expandedKeys: ReadonlySet<string>
  level: number
  idPrefix: string
}>()

const emit = defineEmits<{ toggle: [key: string] }>()

defineSlots<{
  header?: (scope: { section: Ui5DataTableSection, matchCount: number, countKnown: boolean, level: number, expanded: boolean }) => VNodeChild
  table?: (scope: { section: Ui5DataTableSection, rows: Ui5DataTableSectionMatch['rows'], labelledBy: string }) => VNodeChild
}>()

function sectionId(prefix: string, key: string) {
  return `${prefix}-section-${encodeURIComponent(key)}`
}
</script>

<template>
  <ul class="ui5-data-table-section-list">
    <li v-for="match in matches" :key="match.section.key" class="ui5-data-table-section">
      <button
        :id="sectionId(idPrefix, match.section.key)"
        type="button"
        class="ui5-data-table-section-header"
        :class="{ 'ui5-data-table-section-header-root': level === 1 }"
        :style="{ '--ui5-data-table-section-indent': `${level - 1}rem` }"
        :aria-expanded="expandedKeys.has(match.section.key)"
        :aria-controls="expandedKeys.has(match.section.key) ? `${sectionId(idPrefix, match.section.key)}-content` : undefined"
        @click="emit('toggle', match.section.key)"
      >
        <span class="ui5-data-table-section-chevron" aria-hidden="true" />
        <span class="ui5-data-table-section-label">
          <slot name="header" :section="match.section" :match-count="match.matchCount" :count-known="match.countKnown" :level="level" :expanded="expandedKeys.has(match.section.key)">
            <strong>{{ match.section.title }}</strong>
            <span v-if="match.section.subtitle" class="ui5-data-table-section-subtitle">{{ match.section.subtitle }}</span>
          </slot>
        </span>
      </button>
      <div v-if="expandedKeys.has(match.section.key)" :id="`${sectionId(idPrefix, match.section.key)}-content`">
        <slot
          v-if="match.remote || match.rows.length || !match.children.length"
          name="table"
          :section="match.section"
          :rows="match.rows"
          :labelled-by="sectionId(idPrefix, match.section.key)"
        />
        <Ui5DataTableSections
          v-if="match.children.length"
          :matches="match.children"
          :expanded-keys="expandedKeys"
          :level="level + 1"
          :id-prefix="idPrefix"
          @toggle="emit('toggle', $event)"
        >
          <template v-if="$slots.header" #header="scope">
            <slot name="header" v-bind="scope" />
          </template>
          <template #table="scope">
            <slot name="table" v-bind="scope" />
          </template>
        </Ui5DataTableSections>
      </div>
    </li>
  </ul>
</template>

<style scoped>
.ui5-data-table-section-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.ui5-data-table-section-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  box-sizing: border-box;
  width: 100%;
  min-height: 2.75rem;
  padding: 0.375rem 1rem;
  padding-inline-start: calc(1rem + var(--ui5-data-table-section-indent));
  border: 0;
  border-block-end: 1px solid var(--sapList_TableGroupHeaderBorderColor, var(--sapList_BorderColor));
  background: var(--sapList_TableGroupHeaderBackground, var(--sapList_Background));
  color: var(--sapList_TextColor);
  font: inherit;
  text-align: start;
  cursor: pointer;
}

.ui5-data-table-section-header-root {
  background: var(--sapList_Background);
}

.ui5-data-table-section-header:is(.sapUiSizeCompact *, .sapUiSizeCondensed *) {
  min-height: 2rem;
  padding-block: 0.125rem;
}

.ui5-data-table-section-header:hover {
  background: var(--sapList_Hover_Background);
}

.ui5-data-table-section-header:focus-visible {
  outline: var(--sapContent_FocusWidth, 2px) solid var(--sapContent_FocusColor);
  outline-offset: -2px;
}

.ui5-data-table-section-chevron {
  flex: 0 0 auto;
  width: 0.45rem;
  height: 0.45rem;
  border-block-start: 2px solid currentColor;
  border-inline-end: 2px solid currentColor;
  transform: rotate(45deg);
}

.ui5-data-table-section-chevron:dir(rtl) {
  transform: rotate(-45deg);
}

[aria-expanded='true'] > .ui5-data-table-section-chevron {
  transform: rotate(135deg);
}

[aria-expanded='true'] > .ui5-data-table-section-chevron:dir(rtl) {
  transform: rotate(-135deg);
}

.ui5-data-table-section-subtitle {
  display: block;
  color: var(--sapContent_LabelColor);
  font-size: var(--sapFontSmallSize, 0.75rem);
}
</style>
