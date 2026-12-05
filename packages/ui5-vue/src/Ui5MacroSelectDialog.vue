<script setup lang="ts">
import type { ODataContext, ODataModel } from '@ui5-vue/odata'
import type { ODataControlMetadataRequest, ODataControlOverrides } from '@ui5-vue/odata/controlMetadata'
import type { Ui5MacroTableSelectionMode } from './ui5MacroTable'
import { computed, shallowRef, watch } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5Dialog from './Ui5Dialog.vue'
import Ui5MacroFilterBar from './Ui5MacroFilterBar.vue'
import Ui5MacroTable from './Ui5MacroTable.vue'
import { useODataTableMetadata } from './useODataTableMetadata'

/**
 * A selection dialog from annotations, as a fragment with sap.fe `macros:FilterBar` (`UI.SelectionFields`) and
 * `macros:Table` (`UI.LineItem`, ResponsiveTable) of one entity set: the filter bar searches the table (Go), the
 * table grows page by page, and the begin button hands the selected rows to `confirm`.
 */
const props = withDefaults(defineProps<{
  title: string
  metadata: ODataControlMetadataRequest
  model: ODataModel
  overrides?: ODataControlOverrides
  selectionMode?: Exclude<Ui5MacroTableSelectionMode, 'Auto' | 'None'>
  confirmText: string
  cancelText: string
  rowKey?: string
  pageSize?: number
  contentWidth?: string
  contentHeight?: string
  /** The table reads before the first Go (sap.fe initialLoad Auto without required filters). */
  initialLoad?: boolean
  busy?: boolean
}>(), { overrides: undefined, selectionMode: 'Multi', rowKey: 'id', pageSize: 20, contentWidth: '80%', contentHeight: '70%', initialLoad: true, busy: false })
const emit = defineEmits<{ confirm: [contexts: readonly ODataContext[]] }>()
const open = defineModel<boolean>('open', { default: false })

const tableMetadata = computed(() => ({ ...props.metadata, discoverActions: false }))
const { filterFields, availableFilterFields, settings, standardState, queryMetadataLoading, queryMetadataError, searchable } = useODataTableMetadata(
  tableMetadata,
  () => props.overrides,
  true,
  false,
  true,
)
const missingRequiredFilters = computed(() => settings.missingRequiredFilters.value)
const submitted = shallowRef<{ filters: typeof settings.filters.value, searchText?: string } | null>(null)
const resultSearch = computed(() => queryMetadataError.value || queryMetadataLoading.value ? null : submitted.value)
const selected = shallowRef<readonly ODataContext[]>([])

function search() {
  if (queryMetadataError.value || missingRequiredFilters.value.length)
    return
  submitted.value = { filters: settings.filters.value, searchText: searchable.value ? settings.searchText.value : undefined }
}

// Every opening starts without a selection; the first search runs once the annotations are read.
watch(open, (value) => {
  if (value)
    selected.value = []
})
watch(() => [open.value, queryMetadataLoading.value] as const, ([value, loading]) => {
  if (value && !loading && !submitted.value && props.initialLoad && !missingRequiredFilters.value.length)
    search()
}, { immediate: true })

function confirm() {
  emit('confirm', selected.value)
}
</script>

<template>
  <Ui5Dialog
    v-model:open="open"
    :title="title"
    :content-width="contentWidth"
    :content-height="contentHeight"
    resizable
    draggable
    :busy="busy"
  >
    <div class="ui5-macro-select-dialog">
      <div class="ui5-macro-select-dialog__filters">
        <Ui5MacroFilterBar
          :fields="filterFields"
          :available-fields="availableFilterFields"
          :settings="settings"
          :model="model"
          :basic-search="searchable === true"
          :busy="queryMetadataLoading"
          @search="search"
        />
      </div>
      <div class="ui5-macro-select-dialog__table">
        <Ui5MacroTable
          :metadata="tableMetadata"
          :model="model"
          :overrides="overrides"
          :settings="settings"
          :standard-state="standardState"
          renderer="responsive"
          :row-key="rowKey"
          :page-size="pageSize"
          :selection-mode="selectionMode"
          :result-search="resultSearch"
          :search-text="submitted?.searchText ?? ''"
          :show-filter-action="false"
          :enable-export="false"
          :annotation-actions="false"
          :draft-row-status="false"
          show-row-count
          @selection-change="selected = $event"
        />
      </div>
    </div>
    <template #beginButton>
      <Ui5Button :text="confirmText" type="Emphasized" :enabled="selected.length > 0 && !busy" @press="confirm" />
    </template>
    <template #endButton>
      <Ui5Button :text="cancelText" @press="open = false" />
    </template>
  </Ui5Dialog>
</template>

<style scoped>
/* VBox sapUiNoMargin height 100%: the filter bar (sapUiSmallMarginBegin/End/Top) above the table (sapUiSmallMargin). */
.ui5-macro-select-dialog {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}
.ui5-macro-select-dialog__filters {
  flex: none;
  margin: 1rem 1rem 0;
}
.ui5-macro-select-dialog__table {
  flex: 1 1 auto;
  min-height: 0;
  margin: 1rem;
}
</style>
