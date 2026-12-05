<script setup lang="ts">
import { formatUi5Message, useUi5Messages } from '@ui5-vue/core/ui5Messages'
/**
 * The footer paginator of Ui5DataTable's paginated mode: rows-per-page selector, "26–50 of 240", first/previous,
 * numbered page buttons with ellipses (1 … 4 5 6 … 20) and next/last. Built from sap.m Buttons, Select and Label so it
 * follows the active SAP theme; below 36rem it collapses to previous / "Page 4 of 20" / next.
 */
import { computed, onBeforeUnmount, onMounted, ref, useId } from 'vue'
import Ui5Button from '../Ui5Button.vue'
import { getUi5DataTablePageItems } from '../ui5DataTable'
import { ui5DataTableMessages } from '../ui5DataTableMessages'
import Ui5Select from '../Ui5Select.vue'

const props = withDefaults(defineProps<{
  id?: string
  page: number
  pageCount: number
  pageSize: number
  pageSizes?: readonly number[]
  total: number
  from: number
  to: number
}>(), { id: undefined, pageSizes: () => [10, 25, 50, 100] })
const emit = defineEmits<{
  'update:page': [page: number]
  'update:pageSize': [pageSize: number]
}>()

const messages = useUi5Messages(ui5DataTableMessages)
const generatedId = useId()
const baseId = computed(() => props.id ?? `ui5-data-table-paginator-${generatedId}`)
const root = ref<HTMLElement | null>(null)
const compact = ref(false)
// Below 36rem (576px at 16px) the numbered buttons do not fit next to the selector: show "Page 4 of 20" instead.
let observer: ResizeObserver | undefined
onMounted(() => {
  if (typeof ResizeObserver === 'undefined' || !root.value)
    return
  observer = new ResizeObserver(([entry]) => {
    const width = entry?.contentRect.width ?? 0
    compact.value = width > 0 && width < 576
  })
  observer.observe(root.value)
})
onBeforeUnmount(() => observer?.disconnect())

const items = computed(() => getUi5DataTablePageItems(props.page, props.pageCount))
const sizeItems = computed(() => [...new Set([...props.pageSizes, props.pageSize])].sort((a, b) => a - b).map(size => ({ key: String(size), text: String(size) })))
const rangeText = computed(() => props.total ? formatUi5Message(messages.value.range, props.from, props.to, props.total) : messages.value.emptyRange)
const first = computed(() => props.page <= 1)
const last = computed(() => props.page >= props.pageCount)

function go(page: number) {
  const target = Math.min(Math.max(1, page), Math.max(1, props.pageCount))
  if (target !== props.page)
    emit('update:page', target)
}
function changeSize(key: string) {
  const size = Number(key)
  if (Number.isSafeInteger(size) && size > 0 && size !== props.pageSize)
    emit('update:pageSize', size)
}
</script>

<template>
  <nav :id="baseId" ref="root" class="ui5-data-table-paginator" :class="{ 'ui5-data-table-paginator-compact': compact }" :aria-label="messages.pagination">
    <div class="ui5-data-table-paginator-size">
      <span :id="`${baseId}-sizeLabel`" class="sapMLabel ui5-data-table-paginator-label">{{ messages.rowsPerPage }}</span>
      <Ui5Select
        :id="`${baseId}-size`"
        class="ui5-data-table-paginator-select"
        :model-value="String(pageSize)"
        :items="sizeItems"
        :aria-labelled-by="[`${baseId}-sizeLabel`]"
        auto-adjust-width
        @update:model-value="changeSize"
      />
    </div>
    <span :id="`${baseId}-range`" class="ui5-data-table-paginator-range" role="status" aria-live="polite">{{ rangeText }}</span>
    <div class="ui5-data-table-paginator-pages">
      <Ui5Button :id="`${baseId}-first`" type="Transparent" icon="sap-icon://close-command-field" :tooltip="messages.firstPage" :enabled="!first" @press="go(1)" />
      <Ui5Button :id="`${baseId}-previous`" type="Transparent" icon="sap-icon://navigation-left-arrow" :tooltip="messages.previousPage" :enabled="!first" @press="go(page - 1)" />
      <span v-if="compact" class="ui5-data-table-paginator-position">{{ formatUi5Message(messages.pageOfPages, page, pageCount) }}</span>
      <template v-for="item in compact ? [] : items" :key="item">
        <span v-if="typeof item !== 'number'" class="ui5-data-table-paginator-ellipsis" :title="messages.morePages" aria-hidden="true">…</span>
        <Ui5Button
          v-else
          :id="`${baseId}-page-${item}`"
          class="ui5-data-table-paginator-page"
          :type="item === page ? 'Emphasized' : 'Transparent'"
          :text="String(item)"
          :tooltip="formatUi5Message(messages.page, item)"
          :aria-current="item === page ? 'page' : undefined"
          @press="go(item)"
        />
      </template>
      <Ui5Button :id="`${baseId}-next`" type="Transparent" icon="sap-icon://navigation-right-arrow" :tooltip="messages.nextPage" :enabled="!last" @press="go(page + 1)" />
      <Ui5Button :id="`${baseId}-last`" type="Transparent" icon="sap-icon://open-command-field" :tooltip="messages.lastPage" :enabled="!last" @press="go(pageCount)" />
    </div>
  </nav>
</template>

<style scoped>
.ui5-data-table-paginator {
  display: flex;
  flex: 1 1 auto;
  flex-wrap: wrap;
  gap: 0.25rem 1rem;
  align-items: center;
  justify-content: flex-end;
  min-inline-size: 0;
  padding-inline: 0.5rem;
}
.ui5-data-table-paginator-size,
.ui5-data-table-paginator-pages {
  display: flex;
  gap: 0.25rem;
  align-items: center;
}
.ui5-data-table-paginator-label,
.ui5-data-table-paginator-range,
.ui5-data-table-paginator-position,
.ui5-data-table-paginator-ellipsis {
  color: var(--sapContent_LabelColor);
  font-family: var(--sapFontFamily);
  font-size: var(--sapFontSize);
  white-space: nowrap;
}
.ui5-data-table-paginator-ellipsis {
  min-inline-size: 1.5rem;
  text-align: center;
}
.ui5-data-table-paginator-page {
  min-inline-size: 2.25rem;
}
.ui5-data-table-paginator-compact {
  justify-content: space-between;
}
</style>
