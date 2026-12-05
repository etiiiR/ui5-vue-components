<script setup lang="ts">
import type { ODataObjectPageAction } from '@ui5-vue/odata/controlMetadata'
import type { ODataFilterConditions } from '@ui5-vue/odata/filterConditions'
import type { ODataContext } from '@ui5-vue/odata/model'
import type { Ui5FioriAnalyticalViewMode, Ui5FioriListReportProps } from './ui5FioriFloorplans'
import type { Ui5MacroTableProps } from './ui5MacroTable'
import type { ODataTableVariantCollection, ODataTableVariantSelectEvent } from './ui5ODataTableVariants'
import type { ODataTableSettingsState } from './useODataTableSettings'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { formatUi5Message } from '@ui5-vue/core/ui5Messages'
import { ODataV4Model } from '@ui5-vue/odata/v4'
import { computed, ref, shallowRef, useTemplateRef, watch } from 'vue'
import Ui5DynamicPage from './Ui5DynamicPage.vue'
import Ui5DynamicPageHeader from './Ui5DynamicPageHeader.vue'
import Ui5DynamicPageTitle from './Ui5DynamicPageTitle.vue'
import { getUi5FilterBarMessage } from './ui5FilterBarMessages'
import { useUi5FioriFloorplanMessages } from './ui5FioriFloorplanMessages'
import { resolveAnalyticalViewMode } from './ui5FioriFloorplans'
import Ui5MacroFilterBar from './Ui5MacroFilterBar.vue'
import Ui5MacroTable from './Ui5MacroTable.vue'
import Ui5ODataDraftCreate from './Ui5ODataDraftCreate.vue'
import Ui5ODataTableVariants from './Ui5ODataTableVariants.vue'
import Ui5Text from './Ui5Text.vue'
import Ui5Title from './Ui5Title.vue'
import { useODataTableMetadata } from './useODataTableMetadata'

const props = withDefaults(defineProps<Ui5FioriListReportProps>(), { showFilters: true, showResults: true, adaptFilters: true, draftEditingStatus: true, basicSearch: undefined, useAnnotatedFilters: true, variantManagement: undefined, variantsReady: true, variantsPublic: false, createVariantKey: undefined })
const emit = defineEmits<{ open: [context: ODataContext], draftCreated: [context: ODataContext], search: [values: Readonly<Record<string, string>>], conditionsChange: [conditions: ODataFilterConditions], tableActionExecuted: [action: ODataObjectPageAction, context: ODataContext, result: unknown], error: [error: unknown] }>()
const variants = defineModel<ODataTableVariantCollection>('variants')
const variantViewMode = defineModel<Ui5FioriAnalyticalViewMode>('variantViewMode')
const initialViewMode = variantViewMode.value
const useVariants = computed(() => props.variantManagement ?? (props.table?.variantManagement !== true))
const useTableVariants = computed(() => !useVariants.value && props.table?.variantManagement === true)
const { fields, filterFields, availableFilterFields, settings: tableSettings, standardState: tableStandardState, queryMetadataLoading, queryMetadataError, searchable } = useODataTableMetadata(
  () => ({ ...props.metadata, discoverActions: false }),
  () => props.overrides,
  () => !(props.table?.listParameters?.$orderby ?? props.table?.listParameters?.orderby),
  () => props.showFilters && props.draftEditingStatus && !props.table?.listParameters?.$$aggregation,
  () => props.showFilters && props.useAnnotatedFilters,
)
const standardState = computed(() => initialViewMode === undefined ? tableStandardState.value : { ...tableStandardState.value, viewMode: initialViewMode })
const settings = initialViewMode === undefined
  ? tableSettings
  : {
      ...tableSettings,
      getState(): ODataTableSettingsState {
        return { ...tableSettings.getState(), viewMode: variantViewMode.value ?? initialViewMode }
      },
      applyState(state: ODataTableSettingsState) {
        variantViewMode.value = resolveAnalyticalViewMode(state.viewMode, initialViewMode)
        tableSettings.applyState(state)
      },
    }
const resultTable = useTemplateRef('result-table')
// The page title renders through the DynamicPage title part, which does not pass later prop changes on to the views
// in its content slot: views that arrive or change after the first render (a back end persistence) refresh it.
const pageTitle = useTemplateRef<{ $forceUpdate: () => void }>('page-title')
watch(() => [variants.value, props.variantsReady, props.variantsPublic] as const, () => pageTitle.value?.$forceUpdate(), { flush: 'post' })
/** The rows selected in the result table, for the footer actions. */
const selectedContexts = shallowRef<readonly ODataContext[]>([])
const draftModel = computed(() => props.model instanceof ODataV4Model ? props.model : undefined)
const messages = useUi5FioriFloorplanMessages()
const language = useUi5LocaleLanguage()
const submittedSearch = shallowRef<{
  query: NonNullable<Ui5MacroTableProps['resultSearch']>
  filterPaths: ReadonlySet<string>
} | null>(null)
const manualSearch = computed(() => props.showFilters && !props.liveMode)
const showBasicSearch = computed(() => props.showFilters && (props.basicSearch ?? (searchable.value === true && !props.table?.listParameters?.$$aggregation)))
const missingRequiredFilters = computed(() => props.showFilters ? settings.missingRequiredFilters.value : [])
const resultSearch = computed<Ui5MacroTableProps['resultSearch']>(() => {
  if (queryMetadataError.value)
    return null
  if (manualSearch.value)
    return submittedSearch.value?.query ?? null
  if (!props.showFilters)
    return undefined
  if (queryMetadataLoading.value || missingRequiredFilters.value.length)
    return null
  return { filters: settings.filters.value, searchText: showBasicSearch.value ? settings.searchText.value : undefined, live: true }
})
const resultSearchText = computed(() => showBasicSearch.value ? resultSearch.value?.searchText : undefined)
const resultsReady = computed(() => !queryMetadataLoading.value && resultSearch.value !== null)
const appliedFilterLabels = computed(() => {
  if (!props.showFilters || !resultsReady.value)
    return []
  const paths = manualSearch.value ? submittedSearch.value?.filterPaths : settings.filteredPaths.value
  return [...new Map(availableFilterFields.value
    .filter(field => paths?.has(field.path))
    .map(field => [field.path, field.label])).values()]
})
const filterSummary = computed(() => {
  const count = appliedFilterLabels.value.length + Number(Boolean(resultSearchText.value))
  return count ? formatUi5Message(getUi5FilterBarMessage('FILTER_BAR_ACTIVE_FILTERS', language.value), count) : ''
})

watch(
  [manualSearch, () => props.model, () => props.metadata.path, () => props.metadata.context, () => props.metadata.term, () => props.metadata.qualifier, () => props.metadata.selectionVariant],
  () => submittedSearch.value = null,
  { flush: 'sync' },
)
watch(queryMetadataError, (error) => {
  if (error)
    emit('error', error)
})

function search(values: Readonly<Record<string, string>> = settings.filterValues.value) {
  if (queryMetadataError.value || missingRequiredFilters.value.length)
    return
  if (manualSearch.value) {
    submittedSearch.value = {
      query: { filters: settings.filters.value, searchText: showBasicSearch.value ? settings.searchText.value : undefined },
      filterPaths: new Set(settings.filteredPaths.value),
    }
  }
  emit('search', values)
}

async function refresh() {
  await resultTable.value?.binding?.refresh()
}

defineExpose({ refresh, selectedContexts, standardState, fields, availableFilterFields, currentContexts: () => resultTable.value?.binding?.getAllCurrentContexts() ?? [] })
/** The filter bar of the page (the default filters slot content). */
const macroFilterBar = ref<InstanceType<typeof Ui5MacroFilterBar> | null>(null)

function macroFieldSlot(name: string) {
  return `field-${name.slice('filterField-'.length)}`
}
/**
 * The page variant (SmartVariantManagement of a list report): the table settings with the filter bar values
 * (FilterBar#fetchVariant), so a changed filter marks the view modified and Save View stores it.
 */
function captureVariantState(): ODataTableSettingsState {
  const state = settings.getState()
  const filterBar = macroFilterBar.value
  if (!filterBar || !props.showFilters)
    return state
  const staged = filterBar.fetchFilterData()
  const { conditions: _conditions, searchText: appliedText, ...rest } = state
  // The basic search term belongs to the filter bar when it shows the search field.
  const searchText = showBasicSearch.value ? staged.searchText : appliedText
  return { ...rest, filters: staged.filters, ...(staged.conditions ? { conditions: staged.conditions } : {}), ...(searchText ? { searchText } : {}) }
}
/** A view with Apply Automatically runs the search when it is selected (or is the initial default view). */
function onVariantSelect(event: ODataTableVariantSelectEvent) {
  if (!event.executeOnSelect)
    return
  if (macroFilterBar.value)
    macroFilterBar.value.apply()
  else
    search()
}

const scope = computed(() => ({ fields: fields.value, filterFields: filterFields.value, availableFilterFields: availableFilterFields.value, settings, variants: variants.value, resultSearch: resultSearch.value, resultSearchText: resultSearchText.value, resultsReady: resultsReady.value, missingRequiredFilters: missingRequiredFilters.value, filterSummary: filterSummary.value, appliedFilterLabels: appliedFilterLabels.value, search, refresh, selectedContexts: selectedContexts.value, currentContexts: () => resultTable.value?.binding?.getAllCurrentContexts() ?? [] }))
</script>

<template>
  <slot v-bind="scope">
    <Ui5DynamicPage :show-footer="!!$slots.footer" :header-pinnable="(table?.renderer ?? 'grid') === 'responsive'" v-bind="pageOptions">
      <template #title>
        <slot name="title" v-bind="scope">
          <Ui5DynamicPageTitle ref="page-title">
            <template v-if="$slots.breadcrumbs" #breadcrumbs>
              <slot name="breadcrumbs" />
            </template>
            <template #heading>
              <Ui5Title :text="title" level="H1" />
            </template>
            <template v-if="useVariants || $slots.variants" #content>
              <slot name="variants" v-bind="scope" :set-variants="(value: ODataTableVariantCollection) => variants = value">
                <Ui5ODataTableVariants
                  v-model="variants"
                  :settings="settings"
                  :standard-state="standardState"
                  :capture-state="captureVariantState"
                  :ready="variantsReady"
                  :support-public="variantsPublic"
                  :create-key="createVariantKey"
                  support-apply-automatically
                  @select="onVariantSelect"
                />
              </slot>
            </template>
            <template v-if="subtitle" #expandedContent>
              <Ui5Text :text="subtitle" />
            </template>
            <template v-if="filterSummary || $slots.filterSummary" #snappedContent>
              <slot name="filterSummary" v-bind="scope">
                <Ui5Text :text="filterSummary" />
                <Ui5Text v-if="appliedFilterLabels.length" class="sapUiTinyMarginBegin" :text="appliedFilterLabels.join(', ')" :wrapping="false" />
              </slot>
            </template>
            <template v-if="$slots.actions" #actions>
              <slot name="actions" v-bind="scope" />
            </template>
          </Ui5DynamicPageTitle>
        </slot>
      </template>

      <template v-if="showFilters || $slots.header" #header>
        <slot name="header" v-bind="scope">
          <Ui5DynamicPageHeader>
            <slot name="beforeFilters" v-bind="scope" />
            <slot name="filters" v-bind="scope">
              <Ui5MacroFilterBar
                ref="macroFilterBar"
                :fields="filterFields"
                :available-fields="availableFilterFields"
                :adapt-filters="adaptFilters"
                :settings="settings"
                :model="model"
                :live-mode="liveMode"
                :basic-search="showBasicSearch"
                :busy="queryMetadataLoading"
                @search="search"
                @conditions-change="emit('conditionsChange', $event)"
              >
                <template v-if="$slots.basicSearch" #basicSearch="searchScope">
                  <slot name="basicSearch" v-bind="searchScope" />
                </template>
                <template v-if="$slots.editingStatus" #field-editingStatus="status">
                  <slot name="editingStatus" v-bind="status" />
                </template>
                <template v-if="$slots.filterValueHelp" #valueHelp="valueHelp">
                  <slot name="filterValueHelp" v-bind="valueHelp" />
                </template>
                <template v-for="name in Object.keys($slots).filter(name => name.startsWith('filterField-'))" #[macroFieldSlot(name)]="fieldScope">
                  <slot :name="name" v-bind="fieldScope" />
                </template>
                <template v-if="$slots.filterActions" #actions="actionsScope">
                  <slot name="filterActions" v-bind="actionsScope" />
                </template>
                <template v-if="$slots.adaptFiltersDialog" #adaptFilters="dialogScope">
                  <slot name="adaptFiltersDialog" v-bind="dialogScope" />
                </template>
              </Ui5MacroFilterBar>
            </slot>
            <slot name="afterFilters" v-bind="scope" />
          </Ui5DynamicPageHeader>
        </slot>
      </template>

      <template #default>
        <slot name="beforeResults" v-bind="scope" />
        <slot v-if="showResults || !$slots.results" name="results" v-bind="scope">
          <div v-show="showResults">
            <Ui5MacroTable
              ref="result-table"
              :metadata="metadata"
              :model="model"
              :overrides="overrides"
              :settings="settings"
              :standard-state="standardState"
              :title="title"
              v-bind="table"
              :show-filter-action="table?.showFilterAction ?? !showFilters"
              :show-row-count="table?.showRowCount ?? true"
              :result-search="showResults ? resultSearch : null"
              :deferred-search-text="missingRequiredFilters.length ? messages.enterRequiredFilters : table?.deferredSearchText"
              :search-text="resultSearchText ?? ''"
              :variant-management="useTableVariants && !$slots.variants"
              :variants="useTableVariants && !$slots.variants ? variants : undefined"
              @update:variants="variants = $event"
              @open="emit('open', $event)"
              @selection-change="selectedContexts = $event"
              @action-executed="(action, context, result) => emit('tableActionExecuted', action, context, result)"
              @error="emit('error', $event)"
            >
              <template v-if="$slots.tableToolbar" #toolbar="tableScope">
                <slot name="tableToolbar" v-bind="{ ...scope, ...tableScope }" />
              </template>
              <template v-if="$slots.tableAnnotationActions" #annotationActions="tableScope">
                <slot name="tableAnnotationActions" v-bind="tableScope" />
              </template>
              <template v-if="$slots.tableDraftStatus" #draftStatus="status">
                <slot name="tableDraftStatus" v-bind="status" />
              </template>
              <template v-if="$slots.tableActions || (createDraft && draftModel)" #actions="tableScope">
                <Ui5ODataDraftCreate
                  v-if="createDraft && draftModel"
                  :model="draftModel"
                  :config="createDraft"
                  @created="emit('draftCreated', $event)"
                  @error="emit('error', $event)"
                >
                  <template v-if="$slots.draftCreate" #default="creator">
                    <slot name="draftCreate" v-bind="{ ...scope, ...creator }" />
                  </template>
                  <template v-if="$slots.draftCreateParameters" #parameters="parameters">
                    <slot name="draftCreateParameters" v-bind="{ ...scope, ...parameters }" />
                  </template>
                </Ui5ODataDraftCreate>
                <slot name="tableActions" v-bind="{ ...scope, ...tableScope }" />
              </template>
              <template v-if="$slots.cell" #cell="cell">
                <slot name="cell" v-bind="cell" />
              </template>
            </Ui5MacroTable>
          </div>
        </slot>
        <slot name="afterResults" v-bind="scope" />
      </template>

      <template v-if="$slots.footer" #footer>
        <slot name="footer" v-bind="scope" />
      </template>
    </Ui5DynamicPage>
  </slot>
</template>
