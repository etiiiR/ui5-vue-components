<script setup lang="ts">
import type { ODataControlDescriptor, ODataObjectPageAction } from '@ui5-vue/odata/controlMetadata'
import type { ODataListBinding } from '@ui5-vue/odata/model'
import type { Ui5ColumnPublicApi } from './ui5Column'
import type { Ui5GridTablePublicApi } from './ui5GridTable'
import type Ui5GridTableComponent from './Ui5GridTable.vue'
import type { Ui5IllustratedMessageSize } from './ui5IllustratedMessage'
import type { Ui5MacroColumnOverride, Ui5MacroTableProps } from './ui5MacroTable'
import type Ui5MetadataTableSettings from './Ui5MetadataTableSettings.vue'
import type { ODataTableVariantCollection } from './ui5ODataTableVariants'
import type { Ui5ResponsiveTableEvent, Ui5ResponsiveTablePublicApi } from './ui5ResponsiveTable'
import type { Ui5TableColumnDefinition, Ui5TableColumnMoveEvent } from './ui5Table'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { formatODataControlText } from '@ui5-vue/odata/controlMetadata'
import { withODataDraftRowParameters } from '@ui5-vue/odata/draftStatus'
import { formatODataSearchText, ODataContext, serializeODataFilterInput } from '@ui5-vue/odata/model'
import { computed, h, onScopeDispose, shallowRef, useId, useTemplateRef, watch } from 'vue'
import Ui5DraftRowStatus from './internal/Ui5DraftRowStatus.vue'
import Ui5ObjectActionParameters from './internal/Ui5ObjectActionParameters.vue'
import { toGridTableColumn, toResponsiveTableColumn } from './odataTableColumns'
import { exportODataTableCsv } from './odataTableExport'
import Ui5Button from './Ui5Button.vue'
import Ui5CheckBox from './Ui5CheckBox.vue'
import { getUi5FioriTableNoDataMessage } from './ui5FioriTableNoDataMessages'
import Ui5GroupHeaderListItem from './Ui5GroupHeaderListItem.vue'
import Ui5IllustratedMessage from './Ui5IllustratedMessage.vue'
import { Ui5GridTable, ui5MetadataTableSettings } from './ui5LazyComponents'
import Ui5Link from './Ui5Link.vue'
import Ui5MacroField from './Ui5MacroField.vue'
import { ui5MacroTableNoDataMessage } from './ui5MacroTable'
import { useUi5MacroTableMessages } from './ui5MacroTableMessages'
import Ui5MessageStrip from './Ui5MessageStrip.vue'
import Ui5ODataTableVariants from './Ui5ODataTableVariants.vue'
import Ui5OverflowToolbar from './Ui5OverflowToolbar.vue'
import Ui5ResponsiveTable from './Ui5ResponsiveTable.vue'
import Ui5SegmentedButton from './Ui5SegmentedButton.vue'
import Ui5Text from './Ui5Text.vue'
import Ui5Title from './Ui5Title.vue'
import Ui5ToolbarSpacer from './Ui5ToolbarSpacer.vue'
import { useFioriEntityActions } from './useFioriEntityActions'
import { useODataTableMetadata } from './useODataTableMetadata'
import { useUi5LazyComponent } from './useUi5LazyComponent'

const props = withDefaults(defineProps<Ui5MacroTableProps>(), {
  renderer: 'grid',
  title: '',
  showFilterAction: true,
  rowKey: 'id',
  pageSize: 10,
  annotationActions: true,
  draftRowStatus: true,
  enableExport: true,
  refreshAfterAction: true,
  skeleton: true,
  selectionMode: 'Auto',
  showDetailsButton: true,
  detailsButtonSetting: () => ['Low', 'Medium', 'None'],
})
const emit = defineEmits<{ error: [error: unknown], open: [context: ODataContext], selectionChange: [contexts: readonly ODataContext[]], actionExecuted: [action: ODataObjectPageAction, context: ODataContext, result: unknown] }>()
const messages = useUi5MacroTableMessages()
const deferredText = computed(() => props.deferredSearchText ?? messages.value.deferredSearch)
const variants = defineModel<ODataTableVariantCollection>('variants')
const variantKey = defineModel<string>('variantKey')
const useVariants = computed(() => props.variantManagement || variants.value !== undefined)
const metadata = useODataTableMetadata(
  () => props.annotationActions ? props.metadata : { ...props.metadata, discoverActions: false },
  () => props.overrides,
  () => !(props.listParameters?.$orderby ?? props.listParameters?.orderby),
  false,
  () => props.metadata.term === 'SelectionPresentationVariant',
)
const { fields, filterFields, error: metadataError, loading, standardState } = metadata
const settings = computed(() => props.settings ?? metadata.settings)
const widthsByKey = computed(() => new Map(Object.entries(settings.value.widths.value)))
type TableSettingsApi = InstanceType<typeof Ui5MetadataTableSettings>
const tableSettings = useTemplateRef<TableSettingsApi>('tableSettings')
// Sort, filter, column and view settings load with the first press of their buttons or a column header.
const { component: tableSettingsComponent, mounted: onTableSettingsMounted, ready: tableSettingsReady, request: requestTableSettings } = useUi5LazyComponent(ui5MetadataTableSettings)
function withTableSettings(run: (api: TableSettingsApi) => unknown) {
  if (tableSettingsReady.value && tableSettings.value) {
    void run(tableSettings.value)
    return
  }
  requestTableSettings().then(() => tableSettings.value && run(tableSettings.value), (error: unknown) => console.error(error))
}
const gridTable = useTemplateRef<InstanceType<typeof Ui5GridTableComponent>>('gridTable')
const responsiveTable = useTemplateRef<InstanceType<typeof Ui5ResponsiveTable>>('responsiveTable')
const list = shallowRef<ODataListBinding>()
const selection = shallowRef<readonly ODataContext[]>([])
const selectedContexts = computed(() => {
  if (!selection.value.length)
    return selection.value
  const rows = list.value?.getAllCurrentContexts() ?? []
  return selection.value.filter(context => rows.includes(context))
})
watch(selectedContexts, contexts => emit('selectionChange', contexts))
const currentRow = computed(() => selectedContexts.value.length === 1 ? selectedContexts.value[0] : undefined)
const queryError = shallowRef<unknown>()
const titleId = useId()
const language = useUi5LocaleLanguage()
/** Metadata or rows are being read: the table shows the busy indicator right away (delay 0, as Fiori elements tables do). */
const isBusy = computed(() => loading.value || !!list.value?.loading.value)
const hasRows = computed(() => (list.value?.getAllCurrentContexts().length ?? 0) > 0)
/**
 * The empty table message: an sap.m.IllustratedMessage as in Fiori elements tables (ui5MacroTableNoDataMessage), or in
 * text mode the former texts. A deferred external binding (listBinding null) counts as "before the first search".
 */
const noDataMessage = computed(() => {
  const mode = props.noDataMessageMode ?? 'illustratedMessage-Auto'
  if (mode === 'text')
    return canRead.value ? undefined : deferredText.value
  const message = ui5MacroTableNoDataMessage({
    resultSearch: props.listBinding === null ? null : props.resultSearch,
    tableFiltered: !!props.searchText || Object.values(settings.value.filterConditions.value).some(conditions => conditions.length > 0),
  })
  const text = (key: Parameters<typeof getUi5FioriTableNoDataMessage>[0]) => getUi5FioriTableNoDataMessage(key, language.value)
  return h(Ui5IllustratedMessage, {
    illustrationType: message.illustrationType,
    illustrationSize: mode.slice('illustratedMessage-'.length) as Ui5IllustratedMessageSize,
    title: text(message.title),
    description: message.illustrationType === 'sapIllus-BeforeSearch' && props.deferredSearchText ? props.deferredSearchText : text(message.description),
    enableDefaultTitleAndDescription: false,
  })
})
/**
 * Nothing to show yet and a read is on its way (the first load, or Go in the filter bar): placeholder rows in the same
 * columns instead of an empty table with a spinner. A refresh of rows that are already shown keeps them.
 */
const skeleton = computed(() => props.skeleton && isBusy.value && !hasRows.value)
const skeletonRows = computed(() => Array.from({ length: Math.min(props.pageSize, 10) }, (_, index) => ({ [props.rowKey]: `skeleton-${index}` })))
/** Bars of different length, stable per cell. */
function skeletonWidth(row: number, column: string) {
  let hash = row * 7
  for (const character of column)
    hash = (hash * 31 + character.charCodeAt(0)) % 997
  return `${45 + hash % 5 * 11}%`
}
const rowCount = computed(() => list.value?.isLengthFinal() ? list.value.getCount() : undefined)
const titleText = computed(() => {
  const count = rowCount.value
  if (!props.title || !props.showRowCount || count === undefined)
    return props.title
  let formatted: string
  try {
    formatted = new Intl.NumberFormat(language.value.replaceAll('_', '-') || 'en').format(count)
  }
  catch {
    formatted = String(count)
  }
  return `${props.title} (${formatted})`
})
const editing = computed(() => props.draft?.state.value === 'editing')
const annotatedActions = computed(() => props.annotationActions ? metadata.actions.value : [])
const hasActions = computed(() => annotatedActions.value.some(action => !action.hidden && action.available !== false))
const rowSelection = computed<'None' | 'Single' | 'Multi'>(() => props.selectionMode === 'Auto' ? (hasActions.value ? 'Single' : 'None') : props.selectionMode)
const { actions, pending, isEnabled, canStart, invokeAction, actionError, parameterRequest, finishParameters } = useFioriEntityActions(
  props,
  () => currentRow.value,
  () => annotatedActions.value,
  (action, context, result) => emit('actionExecuted', action, context, result),
  error => emit('error', error),
  {
    blocked: () => editing.value || !!list.value?.loading.value,
    prepareRefresh: () => {
      const binding = list.value
      if (!binding)
        return
      const isCurrent = () => binding === list.value
      return {
        isCurrent,
        async run() {
          if (isCurrent()) {
            resetSelection()
            await binding.refresh()
          }
        },
      }
    },
  },
)
/** The error text without the class-name prefix of String(error), plus the service's error code to look it up in the backend logs. */
function describeFailure(error: unknown) {
  if (!(error instanceof Error))
    return error == null ? '' : String(error)
  const payload = (error as { payload?: unknown }).payload
  const serviceError = payload && typeof payload === 'object' ? (payload as { error?: { code?: unknown } }).error : undefined
  const code = typeof serviceError?.code === 'string' && serviceError.code && !error.message.includes(serviceError.code) ? serviceError.code : ''
  return code ? `${error.message} (${code})` : error.message
}
const readFailure = computed(() => queryError.value ?? metadataError.value ?? metadata.queryMetadataError.value ?? list.value?.error.value)
const failure = computed(() => actionError.value || describeFailure(readFailure.value))
/** A failed list read can be repeated; metadata and action failures need a change first. */
const canRetry = computed(() => !actionError.value && readFailure.value != null && readFailure.value === (queryError.value ?? list.value?.error.value) && Boolean(list.value) && props.listBinding === undefined)
async function retryRead() {
  const binding = list.value
  if (!binding)
    return
  queryError.value = undefined
  try {
    await binding.refresh()
  }
  catch (error) {
    if (list.value === binding)
      queryError.value = error
  }
}
const fieldsByPath = computed(() => new Map(fields.value.map(field => [field.path, field])))

const dataPath = computed(() => {
  if (props.path || props.metadata.path.startsWith('/'))
    return props.path ?? props.metadata.path
  const parent = props.metadata.context?.getPath().replace(/^\/+|\/+$/g, '')
  return parent ? `/${parent}/${props.metadata.path}` : undefined
})
const scope = computed(() => ({ fields: fields.value, binding: list.value, settings: settings.value, selectedContexts: selectedContexts.value, titleId, titleText: titleText.value, rowCount: rowCount.value, actions: actions.value, pendingAction: pending.value, isActionEnabled: isEnabled, invokeAction, canExport: canExport.value, exporting: exporting.value, downloadCsv }))
const canRead = computed(() => props.listBinding === undefined ? props.resultSearch !== null && !metadata.queryMetadataError.value : props.listBinding !== null)
const filters = computed(() => props.resultSearch?.filters ?? settings.value.filters.value)
const searchText = computed(() => props.searchText ?? (props.resultSearch === undefined ? settings.value.searchText.value : props.resultSearch?.searchText))
const listParameters = computed(() => withODataDraftRowParameters(props.listParameters, props.draftRowStatus ? metadata.draft.value : undefined))
const querySorters = computed(() => props.renderer === 'responsive' ? settings.value.querySorters.value : settings.value.appliedSorters.value)

function queryOptions() {
  const parameters = props.listParameters
  const baseFilter = parameters?.$filter ?? parameters?.filter
  const filter = serializeODataFilterInput(filters.value, props.model.version)
  const v2 = props.model.version === '2.0'
  const v2Search = v2 ? searchText.value?.trim() : undefined
  const search = v2 ? undefined : formatODataSearchText(searchText.value)
  const baseSearch = parameters?.$search
  const order = querySorters.value.map(sorter => `${sorter.path} ${sorter.descending ? 'desc' : 'asc'}`).join(',')
  return {
    $filter: baseFilter && filter ? `(${baseFilter}) and (${filter})` : baseFilter || filter || undefined,
    $orderby: order || parameters?.$orderby || parameters?.orderby,
    $search: baseSearch && search ? `(${baseSearch}) AND ${search}` : baseSearch || search,
    ...(v2 ? { custom: v2Search ? { ...parameters?.custom, search: v2Search } : parameters?.custom ?? {} } : {}),
  }
}

let requestedQuery: ReturnType<typeof queryOptions> | undefined
watch(() => [props.model, dataPath.value, props.pageSize, listParameters.value, metadata.queryMetadataLoading.value, canRead.value, props.listBinding] as const, ([model, path, pageSize, parameters, pendingMetadata, ready, external], _, onCleanup) => {
  resetSelection()
  list.value = external ?? undefined
  requestedQuery = undefined
  if (external !== undefined || !path || pendingMetadata || !ready)
    return
  let query
  try {
    query = queryOptions()
  }
  catch (error) {
    queryError.value = error
  }
  const binding = model.bindList(path, {
    $count: model.version === '4.0' ? true : undefined,
    ...parameters,
    ...(query ? { filter: undefined, orderby: undefined, ...query } : {}),
    pageSize,
  })
  requestedQuery = query
  list.value = binding
  onCleanup(() => binding.destroy())
}, { immediate: true })

watch(() => [list.value, querySorters.value, filters.value, props.resultSearch, searchText.value] as const, async ([binding, , , search], previous, onCleanup) => {
  let current = true
  onCleanup(() => {
    current = false
  })
  queryError.value = undefined
  if (!binding || !canRead.value || props.listBinding !== undefined)
    return
  try {
    const query = queryOptions()
    const sameQuery = requestedQuery?.$filter === query.$filter && requestedQuery?.$orderby === query.$orderby && requestedQuery?.$search === query.$search && requestedQuery?.custom?.search === query.custom?.search
    const repeatedSearch = search && !search.live && previous?.[0] === binding && previous[3] !== search
    if (sameQuery && !repeatedSearch)
      return
    requestedQuery = query
    resetSelection()
    const refresh = sameQuery ? binding.refresh() : binding.changeParameters(query)
    gridTable.value?.setFirstVisibleRow(0)
    await refresh
  }
  catch (error) {
    if (current) {
      requestedQuery = undefined
      queryError.value = error
    }
  }
}, { immediate: true })

function columnMenu(field: ODataControlDescriptor) {
  const resizable = props.renderer === 'responsive' || columnOverride(field)?.grid?.resizable !== false
  const filterable = !props.settings && field.filterable !== false && !field.hiddenFilter
  if (!resizable && field.sortable === false && !filterable)
    return undefined
  return {
    getAriaHasPopupType: () => 'Dialog',
    openBy: (anchor: HTMLElement | Ui5ColumnPublicApi) => {
      const opener = anchor instanceof HTMLElement ? anchor : anchor.getDomRef()
      if (opener)
        withTableSettings(api => api.openColumn(field, opener, resizable))
    },
  }
}

function columnOverride(field: ODataControlDescriptor): Ui5MacroColumnOverride | undefined {
  return props.columnOverrides && Object.hasOwn(props.columnOverrides, field.key) ? props.columnOverrides[field.key] : undefined
}

const gridColumns = computed(() => settings.value.columns.value.map(({ field, visible }) => {
  const override = columnOverride(field)?.grid
  return toGridTableColumn(field, {
    visible,
    headerMenu: columnMenu(field),
    sortOrder: settings.value.sortOrder(field),
    filtered: settings.value.filteredPaths.value.has(field.path),
    ...override,
    width: widthsByKey.value.get(field.key) ?? override?.width ?? '10rem',
  })
}))

function moveGridColumn(event: Ui5TableColumnMoveEvent) {
  const source = gridColumns.value.findIndex(column => column.property === event.column.property)
  const preferences = settings.value.columns.value.map(({ field, visible }) => ({ key: field.key, visible }))
  const column = preferences[source]
  if (!column)
    return
  event.preventDefault()
  preferences.splice(source, 1)
  preferences.splice(event.newPos, 0, column)
  settings.value.setPreferences(preferences)
}

function resizeGridColumn(event: { column: Ui5TableColumnDefinition, width: string, defaultPrevented: boolean }) {
  if (event.defaultPrevented || !/^\d+(?:\.\d+)?px$/.test(event.width))
    return
  const index = gridColumns.value.findIndex(column => column.property === event.column.property)
  const field = settings.value.columns.value[index]?.field
  if (field)
    settings.value.setWidth(field, Number.parseFloat(event.width))
}

const responsiveColumns = computed(() => settings.value.columns.value.map(({ field, visible }) => {
  const override = columnOverride(field)?.responsive
  return toResponsiveTableColumn(field, {
    visible,
    headerMenu: columnMenu(field),
    sortIndicator: settings.value.sortOrder(field),
    ...override,
    width: widthsByKey.value.get(field.key) ?? override?.width,
  })
}))
const exportColumns = computed(() => settings.value.columns.value.flatMap(({ field }, index) => {
  const grid = props.renderer === 'grid' ? gridColumns.value[index] : undefined
  const responsive = props.renderer === 'responsive' ? responsiveColumns.value[index] : undefined
  const column = grid ?? responsive
  if (!column || column.visible === false)
    return []
  const path = grid?.property ?? responsive?.path ?? field.path
  const label = grid?.label ?? responsive?.header
  return [{ ...field, path, label: typeof label === 'string' ? label : field.label }]
}))
const exporting = shallowRef(false)
const canExport = computed(() => canRead.value && !!list.value && !listParameters.value?.$$aggregation && !!exportColumns.value.length && !exporting.value)
let exportController: AbortController | undefined
onScopeDispose(() => exportController?.abort())

async function createCsv() {
  const binding = list.value
  if (!canExport.value || !binding)
    throw new Error(messages.value.exportUnavailable)
  const controller = new AbortController()
  exportController = controller
  exporting.value = true
  try {
    return await exportODataTableCsv(props.model, binding, exportColumns.value, controller.signal)
  }
  finally {
    exportController = undefined
    exporting.value = false
  }
}

async function downloadCsv(fileName = props.exportFileName ?? props.title) {
  if (!canExport.value)
    return
  try {
    const csv = await createCsv()
    const name = fileName.trim() || messages.value.exportFileName
    const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    try {
      const link = document.createElement('a')
      link.href = url
      link.download = /\.csv$/i.test(name) ? name : `${name}.csv`
      link.click()
    }
    finally {
      setTimeout(() => URL.revokeObjectURL(url), 0)
    }
  }
  catch (error) {
    if (!(error instanceof DOMException && error.name === 'AbortError'))
      emit('error', error)
  }
}
const statusColumn = computed(() => {
  if (!props.draftRowStatus)
    return undefined
  const visible = settings.value.columns.value.filter(({ field, visible }) => columnOverride(field)?.[props.renderer]?.visible ?? visible)
  const preferred = [props.draftStatusColumn, props.navigationProperty, metadata.draft.value?.titlePath]
  for (const path of preferred) {
    if (path && visible.some(({ field }) => field.path === path))
      return path
  }
  return (visible.find(({ field }) => field.edmType === 'Edm.String') ?? visible[0])?.field.path
})

const groupField = computed(() => {
  const path = settings.value.groupPath.value
  return path ? fields.value.find(field => field.path === path) : undefined
})
// One group header (sap.m.GroupHeaderListItem "<label>: <value>") before every row whose group value differs from the
// previous row; the rows arrive sorted by the group property first (settings.querySorters), so each group is one block.
const groupHeaderTitles = computed(() => {
  const field = groupField.value
  if (!field)
    return []
  let previous: unknown = Symbol('no group yet')
  return (list.value?.getAllCurrentContexts() ?? []).map((context) => {
    const value = context.getProperty(field.path)
    const title = value !== previous ? `${field.label}: ${formatODataControlText(field, value, context, language.value)}` : undefined
    previous = value
    return title
  })
})

function fieldAt(path?: string) {
  return path ? fieldsByPath.value.get(path) : undefined
}

/** A boolean is shown as a read-only checkbox, not as the text `true` / `false`. */
const isBoolean = (field: ODataControlDescriptor | undefined) => field?.edmType === 'Edm.Boolean' && !field.valueList
const isTrue = (value: unknown) => value === true || value === 'X' || (typeof value === 'string' && value.toLowerCase() === 'true')

function canEdit(field: ODataControlDescriptor | undefined, context: ODataContext | undefined) {
  return !!(field && context && !field.readonly && (props.editable?.(field, context) ?? editing.value))
}

function odataContext(value: unknown) {
  return value instanceof ODataContext ? value : undefined
}

function selectGridRows(_rows: unknown, indices: number[]) {
  selection.value = indices.flatMap((index) => {
    const context = odataContext(gridTable.value?.getContextByIndex(index))
    return context ? [context] : []
  })
}

function selectResponsiveRows() {
  selection.value = responsiveTable.value?.getSelectedBindingContexts() ?? []
}

function resetSelection() {
  if (rowSelection.value !== 'None' && selection.value.length) {
    responsiveTable.value?.removeSelections(true)
    if (!props.gridOptions?.plugins && !props.gridOptions?.dependents)
      gridTable.value?.clearSelection()
  }
  selection.value = []
}

watch(() => props.renderer, resetSelection)

/** A pressed responsive row (row type `Navigation`) opens its context. */
function pressResponsiveRow(event: Ui5ResponsiveTableEvent) {
  const index = (event.getParameter('listItem') as { __rowIndex?: number } | undefined)?.__rowIndex
  openRow(index === undefined ? undefined : list.value?.getAllCurrentContexts()[index])
}

// sap.ui.mdc ResponsiveTableType: hidden details hide the detailsButtonSetting importances from the pop-in; the
// toggle shows while rows are visible and a column is hidden, or the pop-in is open with details shown.
const showDetails = shallowRef(false)
const popinState = shallowRef({ hasPopin: false, hidden: 0 })
const hiddenInPopin = computed(() => props.showDetailsButton && !showDetails.value ? [...props.detailsButtonSetting] : [])
const detailsButtonVisible = computed(() => props.showDetailsButton && hasRows.value && (popinState.value.hidden > 0 || (popinState.value.hasPopin && showDetails.value)))
const detailsItems = computed(() => [
  { key: 'showDetails', icon: 'sap-icon://detail-more', tooltip: messages.value.showDetails },
  { key: 'hideDetails', icon: 'sap-icon://detail-less', tooltip: messages.value.hideDetails },
])
function changePopin(event: { hasPopin: boolean, hiddenInPopin: readonly unknown[] }) {
  popinState.value = { hasPopin: event.hasPopin, hidden: event.hiddenInPopin.length }
}

function openRow(context: ODataContext | undefined) {
  if (context)
    emit('open', context)
}

defineExpose({ binding: list, settings, fields, createCsv, downloadCsv, getTable: (): Ui5GridTablePublicApi | Ui5ResponsiveTablePublicApi | null => gridTable.value ?? responsiveTable.value ?? null })
</script>

<template>
  <slot name="before" v-bind="scope" />
  <slot v-if="failure" name="error" :message="failure">
    <Ui5MessageStrip class="sapUiTinyMarginBottom" :text="failure" type="Error" show-icon>
      <template v-if="canRetry" #link>
        <Ui5Link class="ui5-macro-table-retry" :text="messages.retry" @press="retryRead" />
      </template>
    </Ui5MessageStrip>
  </slot>
  <component
    :is="tableSettingsComponent"
    v-if="tableSettingsComponent"
    ref="tableSettings"
    :settings="settings"
    :filter-fields="filterFields"
    :model="model"
    :groupable="renderer === 'responsive'"
    :column-filter="!props.settings"
    @vue:mounted="onTableSettingsMounted"
  />
  <Ui5GridTable
    v-if="renderer === 'grid'"
    ref="gridTable"
    :aria-labelled-by="title ? [titleId] : undefined"
    :binding="list"
    :column-definitions="gridColumns"
    :no-data="noDataMessage"
    :visible-row-count="pageSize"
    :threshold="pageSize"
    :row-key="rowKey"
    :selection-mode="rowSelection === 'Multi' ? 'MultiToggle' : rowSelection"
    :selection-behavior="rowSelection !== 'None' ? 'RowSelector' : undefined"
    v-bind="gridOptions"
    @column-move="moveGridColumn"
    @column-resize="resizeGridColumn"
    @selection-change="selectGridRows"
  >
    <template #extension>
      <slot name="toolbar" v-bind="scope">
        <Ui5OverflowToolbar>
          <Ui5Title v-if="titleText" :id="titleId" :text="titleText" />
          <slot name="variants" :settings="settings" :variants="variants" :set-variants="(value: ODataTableVariantCollection) => variants = value">
            <Ui5ODataTableVariants v-if="useVariants" v-model="variants" v-model:selected-key="variantKey" :settings="settings" :standard-state="props.standardState ?? (props.settings ? undefined : standardState)" />
          </slot>
          <Ui5ToolbarSpacer />
          <slot name="annotationActions" v-bind="scope">
            <Ui5Button v-for="action in actions" :key="action.key" :text="action.label" :enabled="canStart(action)" @press="invokeAction(action.key, undefined)" />
          </slot>
          <slot name="actions" v-bind="scope" />
          <Ui5Button v-if="showFilterAction" icon="sap-icon://filter" :tooltip="messages.filter" type="Transparent" :enabled="filterFields.some(field => field.filterable !== false)" @press="withTableSettings(api => api.openFilters($event))" />
          <Ui5Button icon="sap-icon://sort" :tooltip="messages.sort" type="Transparent" :enabled="fields.some(field => field.sortable !== false)" @press="withTableSettings(api => api.openSort($event))" />
          <Ui5Button icon="sap-icon://action-settings" :tooltip="messages.columns" type="Transparent" :enabled="settings.columns.value.length > 0" @press="withTableSettings(api => api.openColumns())" />
          <Ui5Button v-if="enableExport && !listParameters?.$$aggregation" icon="sap-icon://excel-attachment" :tooltip="messages.exportCsv" type="Transparent" :enabled="canExport" @press="downloadCsv()" />
        </Ui5OverflowToolbar>
      </slot>
    </template>
    <template #cell="{ column, value, bindingContext }">
      <slot name="cell" :field="fieldAt(column.property)" :context="odataContext(bindingContext)" :value="value">
        <Ui5MacroField
          v-if="canEdit(fieldAt(column.property), odataContext(bindingContext))"
          :key="odataContext(bindingContext)?.getPath()"
          :field="fieldAt(column.property)"
          :context="odataContext(bindingContext)"
          :draft="draft"
          hide-label
          @error="emit('error', $event)"
        />
        <Ui5Link v-else-if="navigationProperty && column.property === navigationProperty && odataContext(bindingContext)" :text="formatODataControlText(fieldAt(column.property), value, odataContext(bindingContext), language)" @press="openRow(odataContext(bindingContext))" />
        <Ui5CheckBox v-else-if="isBoolean(fieldAt(column.property))" :selected="isTrue(value)" :editable="false" :aria-label="fieldAt(column.property)?.label" />
        <Ui5Text v-else :text="formatODataControlText(fieldAt(column.property), value, odataContext(bindingContext), language)" :wrapping="false" />
        <Ui5DraftRowStatus v-if="statusColumn && column.property === statusColumn" :context="odataContext(bindingContext)" inline>
          <template v-if="$slots.draftStatus" #default="status">
            <slot name="draftStatus" v-bind="status" />
          </template>
        </Ui5DraftRowStatus>
      </slot>
    </template>
  </Ui5GridTable>

  <Ui5ResponsiveTable
    v-else
    ref="responsiveTable"
    :truncate-column-headers="truncateColumnHeaders"
    :busy="isBusy && !skeleton"
    :busy-indicator-delay="0"
    :class="{ 'ui5-macro-table--busy': isBusy && !skeleton }"
    :aria-busy="isBusy || undefined"
    :aria-labelled-by="title ? [titleId] : undefined"
    :binding="skeleton ? undefined : list"
    :rows="skeleton ? skeletonRows : undefined"
    :columns="responsiveColumns"
    :no-data-text="typeof noDataMessage === 'string' ? noDataMessage : undefined"
    :row-key="rowKey"
    :mode="skeleton || rowSelection === 'None' ? undefined : rowSelection === 'Multi' ? 'MultiSelect' : 'SingleSelectLeft'"
    :row-type="navigationProperty && !skeleton ? 'Navigation' : undefined"
    auto-popin-mode
    growing
    :growing-threshold="pageSize"
    :sticky="['ColumnHeaders']"
    :hidden-in-popin="hiddenInPopin"
    v-bind="responsiveOptions"
    @popin-changed="changePopin"
    @selection-change="selectResponsiveRows"
    @item-press="pressResponsiveRow"
  >
    <template v-if="groupField" #groupHeader="{ index }">
      <Ui5GroupHeaderListItem v-if="groupHeaderTitles[index]" :title="groupHeaderTitles[index]" />
    </template>
    <template v-if="noDataMessage && typeof noDataMessage !== 'string'" #noData>
      <component :is="noDataMessage" />
    </template>
    <template #headerToolbar>
      <slot name="toolbar" v-bind="scope">
        <Ui5OverflowToolbar>
          <Ui5Title v-if="titleText" :id="titleId" :text="titleText" />
          <slot name="variants" :settings="settings" :variants="variants" :set-variants="(value: ODataTableVariantCollection) => variants = value">
            <Ui5ODataTableVariants v-if="useVariants" v-model="variants" v-model:selected-key="variantKey" :settings="settings" :standard-state="props.standardState ?? (props.settings ? undefined : standardState)" />
          </slot>
          <Ui5ToolbarSpacer />
          <slot name="annotationActions" v-bind="scope">
            <Ui5Button v-for="action in actions" :key="action.key" :text="action.label" :enabled="canStart(action)" @press="invokeAction(action.key, undefined)" />
          </slot>
          <slot name="actions" v-bind="scope" />
          <Ui5SegmentedButton v-if="detailsButtonVisible" :id="`${titleId}-showHideDetails`" :items="detailsItems" :selected-key="showDetails ? 'showDetails' : 'hideDetails'" :aria-label="messages.toggleDetails" @selection-change="showDetails = $event.parameters.selectedKey === 'showDetails'" />
          <Ui5Button v-if="showFilterAction" icon="sap-icon://filter" :tooltip="messages.filter" type="Transparent" :enabled="filterFields.some(field => field.filterable !== false)" @press="withTableSettings(api => api.openFilters($event))" />
          <Ui5Button icon="sap-icon://sort" :tooltip="messages.sort" type="Transparent" :enabled="fields.some(field => field.sortable !== false)" @press="withTableSettings(api => api.openSort($event))" />
          <Ui5Button icon="sap-icon://action-settings" :tooltip="messages.columns" type="Transparent" :enabled="settings.columns.value.length > 0" @press="withTableSettings(api => api.openColumns())" />
          <Ui5Button v-if="enableExport && !listParameters?.$$aggregation" icon="sap-icon://excel-attachment" :tooltip="messages.exportCsv" type="Transparent" :enabled="canExport" @press="downloadCsv()" />
        </Ui5OverflowToolbar>
      </slot>
    </template>
    <template #cell="{ column, value, bindingContext, index }">
      <span v-if="skeleton" class="ui5-skeleton-bar" :style="{ width: skeletonWidth(index, column.key) }" aria-hidden="true" />
      <slot v-else name="cell" :field="fieldAt(column.path)" :context="bindingContext" :value="value">
        <Ui5MacroField
          v-if="canEdit(fieldAt(column.path), bindingContext)"
          :key="bindingContext?.getPath()"
          :field="fieldAt(column.path)"
          :context="bindingContext"
          :draft="draft"
          hide-label
          @error="emit('error', $event)"
        />
        <Ui5CheckBox v-else-if="isBoolean(fieldAt(column.path))" :selected="isTrue(value)" :editable="false" :aria-label="fieldAt(column.path)?.label" />
        <Ui5Text v-else :text="formatODataControlText(fieldAt(column.path), value, bindingContext, language)" />
        <Ui5DraftRowStatus v-if="statusColumn && column.path === statusColumn" :context="bindingContext">
          <template v-if="$slots.draftStatus" #default="status">
            <slot name="draftStatus" v-bind="status" />
          </template>
        </Ui5DraftRowStatus>
      </slot>
    </template>
  </Ui5ResponsiveTable>
  <slot name="after" v-bind="scope" />
  <Ui5ObjectActionParameters
    v-if="parameterRequest"
    :action="parameterRequest.action"
    :context="parameterRequest.context"
    :defaults="parameterRequest.defaults"
    :get-visible-parameters="parameterRequest.getVisibleParameters"
    @confirm="finishParameters"
    @cancel="finishParameters(null)"
  />
</template>

<style scoped>
/* A busy table without rows is only as tall as its header; keep room for the busy indicator. */
:global(.ui5-macro-table--busy) {
  min-height: 8rem;
}

/* The placeholder rows of a table that is waiting for its first rows. */
:global(.ui5-skeleton-bar) {
  display: block;
  height: 0.875rem;
  border-radius: 0.25rem;
  background: linear-gradient(
    90deg,
    rgba(128, 128, 128, 0.14) 25%,
    rgba(128, 128, 128, 0.26) 37%,
    rgba(128, 128, 128, 0.14) 63%
  );
  background-size: 400% 100%;
  animation: ui5-skeleton-shimmer 1.4s ease infinite;
}
@keyframes ui5-skeleton-shimmer {
  0% {
    background-position: 100% 50%;
  }
  100% {
    background-position: 0 50%;
  }
}
@media (prefers-reduced-motion: reduce) {
  :global(.ui5-skeleton-bar) {
    animation: none;
  }
}
</style>
