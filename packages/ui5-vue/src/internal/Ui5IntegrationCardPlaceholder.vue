<script setup lang="ts">
import type { Ui5CardManifest } from '../ui5IntegrationCard'
import { computed, onBeforeUnmount, onMounted, shallowRef, useTemplateRef } from 'vue'
import { analyticalPlaceholderShape, genericPlaceholderPaths, genericPlaceholderRects } from './ui5IntegrationCardPlaceholderShapes'

/**
 * The loading placeholder of a card content (sap.f.cards.loading.*Placeholder, SAPUI5 1.153), shown while the content's
 * data loads: List, Table, Object, Timeline, Calendar and Analytical have their own shape, other types the generic one.
 * The markup and the sap.f theme classes follow the UI5 renderers; sizes follow each content's createLoadingPlaceholder.
 */
const props = defineProps<{
  type: Ui5CardManifest['sap.card']['type']
  /** The content configuration with bindings resolved. */
  content: Record<string, unknown>
  /** `minItems`, else the page size (`maxItems` or the paginator), like Card#getContentMinItems. */
  minItems: number | null
  /** `sap.ui.core` BUSY_TEXT. */
  busyText: string
}>()

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

// ListContentRenderer#getItemMinHeight and friends measure in the density of the surrounding page.
const root = useTemplateRef<HTMLElement>('root')
const compact = shallowRef(false)
// ObjectPlaceholder#_handleResize: as many pairs of rows as fit (3.25rem each), a second column above 400px.
const objectRows = shallowRef(0)
const objectColumns = shallowRef(1)
let observer: ResizeObserver | undefined
function measureObject(element: HTMLElement) {
  const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
  objectRows.value = Math.floor(element.clientHeight / (3.25 * rem))
  objectColumns.value = element.clientWidth > 400 ? 2 : 1
}
onMounted(() => {
  compact.value = Boolean(root.value?.closest('.sapUiSizeCompact'))
  if (props.type === 'Object' && root.value) {
    measureObject(root.value)
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => root.value && measureObject(root.value))
      observer.observe(root.value)
    }
  }
})
onBeforeUnmount(() => observer?.disconnect())

const items = computed(() => props.minItems ?? 2)
const item = computed(() => record(props.content.item))
const singleLine = computed(() => compact.value ? 2 : 2.75)

/** ListPlaceholderRenderer#renderAttributes: two attributes per row, a single one on the last row. */
function attributeRows(attributes: number) {
  if (attributes < 1)
    return []
  const rows = Math.floor(attributes / 2 + 1)
  return Array.from({ length: rows }, (_, row) => row === rows - 1 ? 1 : 2)
}
/** Visible unless the part sets `visible: false` (ListContentItem#getPlaceholderInfo). */
function visible(part: unknown) {
  return Boolean(part) && (record(part).visible === undefined || record(part).visible !== false)
}
/** ListContentItem#getPlaceholderInfo and #getLinesCount on the item template, resolved without data. */
const list = computed(() => {
  const attributes = Array.isArray(item.value.attributes) ? item.value.attributes.filter(attribute => record(attribute).visible !== false).length : 0
  const description = visible(item.value.description)
  const chart = visible(item.value.chart)
  const actionsStrip = Array.isArray(item.value.actionsStrip) && item.value.actionsStrip.some(action => record(action).visible !== false)
  const attributeLines = item.value.attributesLayoutType === 'OneColumn' ? attributes : Math.ceil(attributes / 2)
  const lines = 1 + Number(description) + attributeLines + Number(chart)
  // ListContentRenderer#getItemMinHeight
  let height = lines === 2 ? 5 : lines > 2 ? lines + (lines - 1) * 0.5 : singleLine.value
  let padding = lines > 2 ? 2 : 0
  if (actionsStrip) {
    height += singleLine.value
    padding = lines > 2 ? 1.5 : padding + 0.5
    if (lines > 2)
      height += 0.5
  }
  return {
    icon: record(item.value.icon).visible !== undefined ? record(item.value.icon).visible !== false : Boolean(item.value.icon),
    description: Boolean(item.value.description),
    attributes,
    attributeRows: attributeRows(attributes),
    chart: Boolean(item.value.chart),
    actionsStrip,
    height: `${props.content.item ? height + padding : 0}rem`,
  }
})
const tableColumns = computed(() => {
  const columns = record(props.content.row).columns
  return Array.isArray(columns) && columns.length ? columns.length : 2
})
const legendItems = computed(() => Number.parseInt(String(props.content.maxLegendItems ?? ''), 10) || 2)
const calendarItem = computed(() => props.content.item ? record(record(props.content.item).template) : undefined)
const calendarLegendItem = computed(() => props.content.legendItem ? record(record(props.content.legendItem).template) : undefined)
/** TimelineContentRenderer#getItemMinHeight. */
const timelineHeight = computed(() => props.content.item ? (item.value.ownerImage ? 7 : 5.625) : 0)
const shape = computed(() => analyticalPlaceholderShape(String(props.content.chartType ?? '')))
/** Object and generic placeholders fill the content area, which has BaseContentRenderer's minimum height (5rem). */
const fillsContent = computed(() => !['List', 'Table', 'Timeline', 'Calendar', 'Analytical'].includes(props.type))
</script>

<template>
  <!-- The content wrapper (BaseContentRenderer): full width, and the minimum height the Object placeholder fills. -->
  <div class="sapFCardBaseContent ui5-integration-card-placeholder" :style="{ minHeight: fillsContent ? String(content.minHeight ?? '5rem') : undefined }">
    <div
      ref="root"
      class="sapFCardContentPlaceholder"
      :class="{
        sapFCardContentListPlaceholder: type === 'List',
        sapFCardContentTablePlaceholder: type === 'Table',
        sapFCardContentObjectPlaceholder: type === 'Object',
        sapFCardContentTimelinePlaceholder: type === 'Timeline',
        sapFCardContentCalendarPlaceholder: type === 'Calendar',
        sapFCardContentAnalyticalPlaceholder: type === 'Analytical',
        sapFCardContentGenericPlaceholder: !['List', 'Table', 'Object', 'Timeline', 'Calendar', 'Analytical'].includes(type),
      }"
      :style="type === 'Analytical' ? { minHeight: String(content.minHeight ?? '14rem') } : undefined"
      tabindex="0"
      :title="busyText"
      role="progressbar"
      aria-valuemin="0"
      aria-valuemax="100"
    >
      <template v-if="type === 'List'">
        <div v-for="index in items" :key="index" class="sapFCardListPlaceholderItem" :style="{ height: list.height }">
          <div v-if="list.icon" class="sapFCardListPlaceholderImg sapFCardLoadingShimmer" />
          <div class="sapFCardListPlaceholderRows">
            <div v-if="list.attributes > 0 && list.description" class="sapFCardListPlaceholderRow sapFCardLoadingShimmer sapFCardListPlaceholderRowCombined" />
            <template v-else>
              <div class="sapFCardListPlaceholderRow sapFCardLoadingShimmer" />
              <div v-if="list.description" class="sapFCardListPlaceholderRow sapFCardLoadingShimmer" />
            </template>
            <div v-for="(count, row) in list.attributeRows" :key="row" class="sapFCardListPlaceholderRow">
              <div v-for="attribute in count" :key="attribute" class="sapFCardListPlaceholderAttr sapFCardLoadingShimmer" />
            </div>
            <div v-if="list.chart" class="sapFCardListPlaceholderRow sapFCardLoadingShimmer" />
            <div v-if="list.actionsStrip" class="sapFCardListPlaceholderRow sapFCardLoadingShimmer" />
          </div>
        </div>
      </template>
      <template v-else-if="type === 'Table'">
        <!-- the rows and the header row -->
        <div v-for="index in items + 1" :key="index" class="sapFCardTablePlaceholderItem" :style="{ height: content.row ? `${singleLine}rem` : '0rem' }">
          <div class="sapFCardTablePlaceholderRows">
            <template v-if="tableColumns > 1">
              <div v-for="column in tableColumns" :key="column" class="sapFCardTablePlaceholderColumns sapFCardLoadingShimmer" />
            </template>
          </div>
        </div>
      </template>
      <template v-else-if="type === 'Object'">
        <div v-for="column in objectColumns" :key="column" class="sapFCardObjectPlaceholderColumn">
          <template v-for="row in objectRows" :key="row">
            <div class="sapFCardLoadingShimmer sapFCardObjectPlaceholderGroupFirstRow" />
            <div class="sapFCardLoadingShimmer sapFCardObjectPlaceholderGroupSecondRow" />
          </template>
        </div>
      </template>
      <template v-else-if="type === 'Timeline'">
        <div v-for="index in items" :key="index" class="sapFCardTimelinePlaceholderItem" :style="{ height: `${timelineHeight}rem` }">
          <div v-if="content.item" class="sapFCardTimelineNavGroup">
            <div class="sapFCardTimelinePlaceholderImg sapFCardLoadingShimmer" />
            <div v-if="index !== items" class="sapFCardTimelinePlaceholderLine sapFCardLoadingShimmer" />
          </div>
          <div class="sapFCardTimelinePlaceholderRows">
            <template v-if="content.item">
              <div class="sapFCardTimelinePlaceholderRow sapFCardTimelinePlaceholderRow100 sapFCardLoadingShimmer" />
              <div class="sapFCardTimelinePlaceholderRow sapFCardTimelinePlaceholderRow40 sapFCardLoadingShimmer" />
              <div class="sapFCardTimelinePlaceholderRow sapFCardTimelinePlaceholderRow60 sapFCardLoadingShimmer" />
            </template>
          </div>
        </div>
      </template>
      <template v-else-if="type === 'Calendar'">
        <div class="sapFCalCardPlaceholderLeftSide" tabindex="0">
          <div class="sapFCardContentCalendarPartPlaceholder sapFCardLoadingShimmer" tabindex="0" />
          <div class="sapFCardContentListPlaceholder sapFCardContentLegendItemsListPlaceholder" tabindex="0">
            <div v-for="index in legendItems" :key="index" class="sapFCardListPlaceholderLegendItem sapFCardListPlaceholderItem">
              <template v-if="calendarLegendItem">
                <div class="sapFCardListPlaceholderImg sapFCardLoadingShimmer" />
                <div class="sapFCardListPlaceholderRows">
                  <div class="sapFCardListPlaceholderRow sapFCardLoadingShimmer" />
                </div>
              </template>
            </div>
          </div>
        </div>
        <div class="sapFCardContentListPlaceholder sapFCardContentItemsListPlaceholder sapFCalCardPlaceholderRightSide" tabindex="0">
          <div v-for="index in items" :key="index" class="sapFCardListPlaceholderItem">
            <div class="sapFCardListPlaceholderFromTo sapFCardLoadingShimmer" />
            <div class="sapFCardListPlaceholderRows">
              <div v-if="calendarItem?.title" class="sapFCardListPlaceholderRow sapFCardLoadingShimmer" />
              <div v-if="calendarItem?.text" class="sapFCardListPlaceholderRow sapFCardListPlaceholderTextRow sapFCardLoadingShimmer" />
            </div>
          </div>
        </div>
      </template>
      <div v-else-if="type === 'Analytical'">
        <svg class="sapFCardLoadingShimmer sapFCardSVG" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" version="1.1" :viewBox="shape.viewBox">
          <path :d="shape.path" fill-rule="evenodd" clip-rule="evenodd" />
        </svg>
      </div>
      <div v-else class="sapFCardLoadingShimmer">
        <svg height="100%" xmlns="http://www.w3.org/2000/svg" version="1.1" viewBox="0 0 144 144" class="sapFCardSVG">
          <g>
            <path :d="genericPlaceholderPaths[0]" />
            <path :d="genericPlaceholderPaths[1]" />
            <rect v-bind="genericPlaceholderRects[0]" />
            <rect v-bind="genericPlaceholderRects[1]" />
            <path :d="genericPlaceholderPaths[2]" />
            <rect v-bind="genericPlaceholderRects[2]" />
          </g>
        </svg>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* The card content is a flex row: the placeholder takes its full width like the content it stands for,
   and its full height, so the theme's `height: 100%` shapes have a size to fill. */
.ui5-integration-card-placeholder {
  position: relative;
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-inline-size: 0;
}
.ui5-integration-card-placeholder > .sapFCardContentPlaceholder {
  flex: 1 1 auto;
}
</style>
