import type { ODataControlDescriptor } from '@ui5-vue/odata/controlMetadata'
import type { ODataFilterConditions } from '@ui5-vue/odata/filterConditions'
import type { ODataFilterDescriptor, ODataSorter } from '@ui5-vue/odata/model'
import type { MaybeRefOrGetter } from 'vue'
import type { Ui5ColumnMenuSortOrder } from './ui5ColumnMenu'
import type { Ui5DataTableSectionPreferences } from './ui5DataTable'
import type { Ui5FioriAnalyticalViewMode } from './ui5FioriFloorplans'
import { draftEditingStatusFilter, draftEditingStatusPath } from '@ui5-vue/odata/draftStatus'
import { buildFilterConditions, copyFilterConditions, getFilterFieldConditions, validateFilterConditions } from '@ui5-vue/odata/filterConditions'
import { computed, ref, toValue, watch } from 'vue'

export interface ODataTableColumnPreference {
  key: string
  visible: boolean
}

export interface ODataTableSettingsState {
  columns: ODataTableColumnPreference[]
  sorters: ODataSorter[]
  /** The responsive table group property. */
  groupPath?: string
  /** Personalized widths in pixels, keyed by metadata column key. */
  widths?: Record<string, string>
  filters: Record<string, string>
  conditions?: ODataFilterConditions
  filterFieldPaths?: string[]
  searchText?: string
  viewMode?: Ui5FioriAnalyticalViewMode
  /** Rows per page of a paginated table (Ui5DataTable). */
  pageSize?: number
  /** Scrolling or paginated row navigation (Ui5DataTable). */
  navigationMode?: 'Scroll' | 'Paginated'
  /** Nested grid preferences keyed by the stable section key (Ui5DataTable). */
  sectionPreferences?: Readonly<Record<string, Ui5DataTableSectionPreferences>>
}

export function useODataTableSettings(
  fields: MaybeRefOrGetter<readonly ODataControlDescriptor[]>,
  columnFields: MaybeRefOrGetter<readonly ODataControlDescriptor[]> = fields,
  standardSorters?: MaybeRefOrGetter<readonly ODataSorter[]>,
  standardFilters?: MaybeRefOrGetter<Pick<ODataTableSettingsState, 'filters' | 'conditions'>>,
) {
  const preferences = ref<ODataTableColumnPreference[]>([])
  const sorters = ref<ODataSorter[]>([])
  let customizedSort = false
  let applyingStandardSort = false
  if (standardSorters) {
    watch(sorters, () => {
      if (!applyingStandardSort)
        customizedSort = true
    }, { deep: true, flush: 'sync' })
    watch(() => toValue(standardSorters), (value) => {
      if (!customizedSort) {
        applyingStandardSort = true
        sorters.value = value.map(sorter => ({ ...sorter }))
        applyingStandardSort = false
      }
    }, { immediate: true, flush: 'sync' })
  }
  const filterValues = ref<Record<string, string>>({})
  const filterConditions = ref<ODataFilterConditions>({})
  let customizedFilters = false
  if (standardFilters) {
    watch(() => toValue(standardFilters), (value) => {
      if (!customizedFilters) {
        filterValues.value = { ...value.filters }
        filterConditions.value = copyFilterConditions(value.conditions ?? {})
      }
    }, { immediate: true, flush: 'sync' })
  }
  const filterFieldPaths = ref<string[]>()
  const searchText = ref('')
  const available = computed(() => toValue(fields).filter(field => !field.hidden && !field.hiddenFilter))
  const defaultColumns = computed(() => toValue(columnFields).filter(field => !field.hidden))
  const defaultHiddenColumns = ref<ReadonlySet<string>>(new Set())
  const defaultColumnPreferences = computed(() => defaultColumns.value.map(field => ({ key: field.key, visible: !defaultHiddenColumns.value.has(field.key) })))
  function setDefaultHiddenColumns(keys: readonly string[]) {
    defaultHiddenColumns.value = new Set(keys)
  }
  const sortablePaths = computed(() => new Set([
    ...(toValue(standardSorters)?.map(sorter => sorter.path) ?? []),
    ...toValue(columnFields).filter(field => !field.hidden && field.sortable !== false).map(field => field.path),
  ]))
  const appliedSorters = computed(() => sorters.value.filter(sorter => sortablePaths.value.has(sorter.path)))
  const columns = computed(() => {
    const byKey = new Map(defaultColumns.value.map(field => [field.key, field]))
    const ordered = preferences.value.flatMap((item) => {
      const field = byKey.get(item.key)
      byKey.delete(item.key)
      return field ? [{ field, visible: item.visible }] : []
    })
    return [...ordered, ...Array.from(byKey.values(), field => ({ field, visible: !defaultHiddenColumns.value.has(field.key) }))]
  })
  const filters = computed(() => {
    const paths = new Set<string>()
    return available.value.flatMap((field): ODataFilterDescriptor[] => {
      if (field.filterable === false || paths.has(field.path))
        return []
      paths.add(field.path)
      if (field.draftEditingStatus)
        return [draftEditingStatusFilter(filterValues.value[field.path] ?? '', field.draftEditingStatus)]
      const conditions = getFilterFieldConditions(field, filterValues.value, filterConditions.value)
      return validateFilterConditions(field, conditions) ? [] : buildFilterConditions(field, conditions)
    })
  })
  const filteredPaths = computed(() => {
    const paths = new Set(filters.value.flatMap(pathsOf))
    if (filterValues.value[draftEditingStatusPath] && available.value.some(field => field.draftEditingStatus))
      paths.add(draftEditingStatusPath)
    return paths
  })
  const missingRequiredFilters = computed(() =>
    available.value.filter(field => field.filterable !== false && field.filterRequired && !filteredPaths.value.has(field.path)),
  )
  function pathsOf(filter: ODataFilterDescriptor): string[] {
    return filter.path ? [filter.path] : (filter.filters ?? []).flatMap(pathsOf)
  }

  function sort(field: ODataControlDescriptor, descending: boolean | undefined) {
    if (field.sortable !== false) {
      sorters.value = descending === undefined
        ? sorters.value.filter(sorter => sorter.path !== field.path)
        : [{ path: field.path, descending }]
    }
  }

  function clearSort() {
    sorters.value = []
  }

  /** Column menu "Group By": the rows are grouped by one property at a time (sap.m.Table grouping). */
  const selectedGroupPath = ref<string>()
  const groupPath = computed(() => defaultColumns.value.find(field => field.path === selectedGroupPath.value && field.sortable !== false)?.path)
  function group(field: ODataControlDescriptor, grouped: boolean) {
    if (grouped && field.sortable !== false)
      selectedGroupPath.value = field.path
    else if (selectedGroupPath.value === field.path)
      selectedGroupPath.value = undefined
  }

  /** The sorters of the query: the group property first (rows of a group must be adjacent), then the applied sorters. */
  const querySorters = computed<ODataSorter[]>(() => {
    const grouping = groupPath.value
    if (!grouping)
      return appliedSorters.value
    const own = appliedSorters.value.find(sorter => sorter.path === grouping)
    return [{ path: grouping, descending: own?.descending ?? false }, ...appliedSorters.value.filter(sorter => sorter.path !== grouping)]
  })

  /** Column menu "Resize Column Width (Pixel)": the width chosen per column key, as a CSS width. */
  const widths = ref<Record<string, string>>({})
  function setWidth(field: ODataControlDescriptor, pixels: number) {
    const width = Math.round(pixels)
    if (Number.isSafeInteger(width) && width > 0)
      widths.value = { ...widths.value, [field.key]: `${width}px` }
  }

  function filter(field: ODataControlDescriptor, value: string) {
    if (field.filterable !== false) {
      const conditions = { ...filterConditions.value }
      delete conditions[field.path]
      setFilters({ ...filterValues.value, [field.path]: value }, conditions)
    }
  }

  function sortOrder(field: ODataControlDescriptor): Ui5ColumnMenuSortOrder {
    const sorter = appliedSorters.value.find(sorter => sorter.path === field.path)
    return sorter ? sorter.descending ? 'Descending' : 'Ascending' : 'None'
  }

  function setPreferences(value: ODataTableColumnPreference[]) {
    preferences.value = value.map(column => ({ ...column }))
  }

  function setFilters(value: Record<string, string>, conditions: ODataFilterConditions = {}) {
    customizedFilters = true
    filterValues.value = { ...value }
    filterConditions.value = copyFilterConditions(conditions)
  }

  function setFilterConditions(value: ODataFilterConditions) {
    setFilters(filterValues.value, value)
  }

  function setFilterFieldPaths(paths: readonly string[] | undefined) {
    filterFieldPaths.value = paths === undefined ? undefined : [...new Set(paths)]
  }

  function setSearchText(text: string) {
    searchText.value = text.trim()
  }

  /** Rows per page and row navigation of a paginated table; undefined keeps the table's own defaults. */
  const pageSize = ref<number>()
  const navigationMode = ref<'Scroll' | 'Paginated'>()
  function setPageSize(value: number | undefined) {
    pageSize.value = value !== undefined && Number.isSafeInteger(value) && value > 0 ? value : undefined
  }
  function setNavigationMode(value: 'Scroll' | 'Paginated' | undefined) {
    navigationMode.value = value === 'Scroll' || value === 'Paginated' ? value : undefined
  }

  function getState(): ODataTableSettingsState {
    const conditions = copyFilterConditions(filterConditions.value)
    return {
      ...(filterFieldPaths.value ? { filterFieldPaths: [...filterFieldPaths.value] } : {}),
      ...(Object.keys(conditions).length ? { conditions } : {}),
      ...(searchText.value ? { searchText: searchText.value } : {}),
      ...(selectedGroupPath.value ? { groupPath: selectedGroupPath.value } : {}),
      ...(Object.keys(widths.value).length ? { widths: { ...widths.value } } : {}),
      ...(pageSize.value ? { pageSize: pageSize.value } : {}),
      ...(navigationMode.value ? { navigationMode: navigationMode.value } : {}),
      columns: preferences.value.map(column => ({ ...column })),
      sorters: sorters.value.map(sorter => ({ path: sorter.path, descending: !!sorter.descending })),
      filters: Object.fromEntries(Object.entries(filterValues.value).filter(([, value]) => value.trim()).sort(([a], [b]) => a.localeCompare(b))),
    }
  }

  function applyState(value: ODataTableSettingsState) {
    const columnKeys = new Set<string>()
    const sorterPaths = new Set<string>()
    setPreferences(value.columns.filter((column) => {
      const exists = columnKeys.has(column.key)
      columnKeys.add(column.key)
      return !exists
    }))
    sorters.value = value.sorters.flatMap((sorter) => {
      if (sorterPaths.has(sorter.path))
        return []
      sorterPaths.add(sorter.path)
      return [{ path: sorter.path, descending: !!sorter.descending }]
    })
    selectedGroupPath.value = value.groupPath || undefined
    widths.value = Object.fromEntries(Object.entries(value.widths ?? {}).filter(([, width]) => /^[1-9]\d*px$/.test(width) && Number.isSafeInteger(Number.parseInt(width, 10))))
    setFilters(value.filters, value.conditions ?? {})
    setSearchText(value.searchText ?? '')
    setFilterFieldPaths(value.filterFieldPaths)
    setPageSize(value.pageSize)
    setNavigationMode(value.navigationMode)
  }

  return { columns, defaultColumns, defaultColumnPreferences, setDefaultHiddenColumns, preferences, sorters, appliedSorters, filters, filteredPaths, missingRequiredFilters, filterFieldPaths, setFilterFieldPaths, filterValues, filterConditions, setFilterConditions, searchText, setSearchText, sort, clearSort, filter, sortOrder, setPreferences, setFilters, getState, applyState, groupPath, group, querySorters, widths, setWidth, pageSize, setPageSize, navigationMode, setNavigationMode }
}
