import type { ODataControlDescriptor, ODataControlMetadataRequest, ODataControlOverrides } from '@ui5-vue/odata/controlMetadata'
import type { ODataFilterCondition } from '@ui5-vue/odata/filterConditions'
import type { MaybeRefOrGetter } from 'vue'
import type { ODataTableSettingsState } from './useODataTableSettings'
import { useODataControlMetadata } from '@ui5-vue/odata/controlMetadata'
import { draftEditingStatusPath } from '@ui5-vue/odata/draftStatus'
import { simpleFilterCondition, validateFilterConditions } from '@ui5-vue/odata/filterConditions'
import { computed, toValue } from 'vue'
import { useUi5DraftStatusMessages } from './ui5DraftStatusMessages'
import { useODataTableSettings } from './useODataTableSettings'

export function useODataTableMetadata(
  request: MaybeRefOrGetter<ODataControlMetadataRequest>,
  options?: MaybeRefOrGetter<ODataControlOverrides | undefined>,
  useAnnotatedSort: MaybeRefOrGetter<boolean> = true,
  showDraftEditingStatus: MaybeRefOrGetter<boolean> = false,
  useAnnotatedFilters: MaybeRefOrGetter<boolean> = false,
) {
  const draftStatusMessages = useUi5DraftStatusMessages()
  const columns = useODataControlMetadata(request, () => toValue(options) ?? {})
  const selection = useODataControlMetadata(() => ({ ...toValue(request), term: 'SelectionFields', qualifier: undefined, properties: undefined, discoverProperties: false }))
  const additional = useODataControlMetadata(() => ({ ...toValue(request), properties: undefined, discoverProperties: true, discoverActions: false }))
  const requiredFields = computed(() => additional.fields.value.filter(field => field.filterRequired))
  const filterFields = computed<readonly ODataControlDescriptor[]>(() => {
    const fields = selection.fields.value.length ? selection.fields.value : columns.fields.value
    const paths = new Set(fields.map(field => field.path))
    const requiredPaths = new Set(requiredFields.value.map(field => field.path))
    const filters = [
      ...fields.map(field => !field.filterRequired && requiredPaths.has(field.path) ? { ...field, filterRequired: true } : field),
      ...requiredFields.value.filter(field => !paths.has(field.path)),
    ]
    const mode = (columns.draft.value ?? additional.draft.value)?.editingStatus
    return mode && toValue(showDraftEditingStatus)
      ? [{
          key: 'editingStatus',
          path: draftEditingStatusPath,
          // Keep filter metadata stable when only a display label changes.
          get label() { return draftStatusMessages.value.editingStatus },
          draftEditingStatus: mode,
        }, ...filters]
      : filters
  })
  const availableFilterFields = computed(() => {
    const byPath = new Map<string, typeof filterFields.value[number]>()
    const required = new Set(requiredFields.value.map(field => field.path))
    for (const field of [...columns.fields.value, ...filterFields.value, ...additional.fields.value]) {
      if (!byPath.has(field.path))
        byPath.set(field.path, !field.filterRequired && required.has(field.path) ? { ...field, filterRequired: true } : field)
    }
    return [...byPath.values()].filter(field => !field.hidden && !field.hiddenFilter && field.filterable !== false)
  })
  const standardSorters = computed(() => toValue(useAnnotatedSort)
    ? columns.defaultSorters.value.filter(sorter => !columns.fields.value.some(field => field.path === sorter.path && field.sortable === false))
    : [])
  const standardFilters = computed<Pick<ODataTableSettingsState, 'filters' | 'conditions'>>(() => {
    const defaults: Pick<ODataTableSettingsState, 'filters' | 'conditions'> = { filters: {} }
    if (!toValue(useAnnotatedFilters))
      return defaults

    const variant = additional.selectionVariantConditions.value
    const values: [string, string][] = []
    const conditions: [string, ODataFilterCondition[]][] = []
    for (const field of availableFilterFields.value) {
      const literal = field.filterDefaultValue
      const criteria: ODataFilterCondition[] | undefined = variant
        ? Object.hasOwn(variant, field.path) ? variant[field.path] : undefined
        : literal?.trim() ? [{ operator: 'EQ', value: literal }] : undefined
      if (!criteria?.length || validateFilterConditions(field, criteria))
        continue
      const first = criteria[0]!
      if (criteria.length === 1 && !first.exclude && simpleFilterCondition(field, first.value).operator === first.operator)
        values.push([field.path, first.value])
      else
        conditions.push([field.path, criteria])
    }
    return { filters: Object.fromEntries(values), ...(conditions.length ? { conditions: Object.fromEntries(conditions) } : {}) }
  })
  const standardState = computed<ODataTableSettingsState>(() => ({ columns: [], sorters: standardSorters.value, ...standardFilters.value }))
  const settings = useODataTableSettings(availableFilterFields, columns.fields, standardSorters, standardFilters)
  return {
    ...columns,
    searchable: additional.searchable,
    filterFields,
    availableFilterFields,
    settings,
    standardState,
    queryMetadataLoading: computed(() => columns.loading.value || selection.loading.value || additional.loading.value),
    queryMetadataError: computed(() => toValue(request).term === 'SelectionPresentationVariant' ? columns.error.value ?? additional.error.value : undefined),
  }
}
