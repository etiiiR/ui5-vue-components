<script setup lang="ts">
import type { ODataControlDescriptor } from '@ui5-vue/odata/controlMetadata'
import type { ODataFilterCondition, ODataFilterConditionOperator } from '@ui5-vue/odata/filterConditions'
import type { ODataListBinding } from '@ui5-vue/odata/model'
import type { ODataV2Model } from '@ui5-vue/odata/v2'
import type { ODataV4Model } from '@ui5-vue/odata/v4'
import type { Ui5SmartFilterBarField } from '../ui5SmartFilterBar'
import type { Ui5TableColumnDefinition } from '../ui5Table'
import type { Ui5ValueHelpOkEvent, Ui5ValueHelpRange, Ui5ValueHelpRangeKeyField, Ui5ValueHelpToken } from '../ui5ValueHelpDialog'
import { useODataControlMetadata } from '@ui5-vue/odata/controlMetadata'
import { resolveODataControlValueHelp } from '@ui5-vue/odata/controlValueHelp'
import { computed, defineAsyncComponent, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { getUi5HistoryValuesStore } from '../ui5HistoryValues'
import Ui5ValueHelpDialog from '../Ui5ValueHelpDialog.vue'

/**
 * The value help of a SmartFilterBar filter (sap.ui.comp.providers.ValueHelpProvider): a ValueHelpDialog
 * `${controlId}-valueHelpDialog` with the value list table (the value list parameters as columns), a SmartFilterBar
 * of the value list entity set with the basic search (SearchSupported), and the conditions of the filter
 * (rangeKeyFields of the field type); without a value list only the conditions (supportRangesOnly).
 */
const props = defineProps<{
  open: boolean
  field: ODataControlDescriptor
  smartField?: Ui5SmartFilterBarField
  model?: ODataV2Model | ODataV4Model
  conditions: readonly ODataFilterCondition[]
  controlId: string
  apply: (next: ODataFilterCondition[]) => string | undefined
  close: () => void
  /** The key of the field's recently used values (the selected items are recorded). */
  historyKey?: string
}>()

// The nested SmartFilterBar of the value list entity set (ValueHelpProvider): imported lazily, it is recursive.
const Ui5SmartFilterBar = defineAsyncComponent(() => import('../Ui5SmartFilterBar.vue'))

const valueList = computed(() => resolveODataControlValueHelp(props.field))
const restriction = computed(() => props.smartField?.filterRestriction ?? 'auto')
const type = computed(() => props.smartField?.type ?? props.field.edmType ?? 'Edm.String')
const isDate = computed(() => props.smartField?.controlType === 'date' || type.value === 'Edm.Date' || (type.value === 'Edm.DateTime' && props.field.displayFormat === 'Date'))

/** The key field type of the conditions (P13nConditionPanel types). */
const keyField = computed<Ui5ValueHelpRangeKeyField>(() => {
  const edm = type.value
  const kind = isDate.value
    ? 'date'
    : edm === 'Edm.Time' || edm === 'Edm.TimeOfDay'
      ? 'time'
      : edm === 'Edm.DateTime' || edm === 'Edm.DateTimeOffset'
        ? 'datetime'
        : edm === 'Edm.Boolean'
          ? 'boolean'
          : ['Edm.Byte', 'Edm.SByte', 'Edm.Int16', 'Edm.Int32', 'Edm.Int64', 'Edm.Decimal', 'Edm.Double', 'Edm.Single'].includes(edm)
              ? 'numeric'
              : 'string'
  const facets = props.field.facets as { maxLength?: number, precision?: number, scale?: number } | undefined
  return { key: props.field.path, label: props.field.label, type: kind, ...(facets?.maxLength ? { maxLength: facets.maxLength } : {}), ...(kind === 'numeric' && facets?.precision ? { precision: facets.precision } : {}), ...(kind === 'numeric' && facets?.scale ? { scale: facets.scale } : {}) }
})

// The value list entity set: its property labels (the column headers) and the search support.
const collectionPath = computed(() => valueList.value ? `/${valueList.value.collection}` : '')
const metadata = useODataControlMetadata(() => {
  if (!props.model || !collectionPath.value)
    return undefined
  return props.model.version === '2.0'
    ? { version: 2 as const, model: props.model as ODataV2Model, path: collectionPath.value, discoverProperties: true, discoverActions: false }
    : { version: 4 as const, model: props.model as ODataV4Model, path: collectionPath.value, discoverProperties: true, discoverActions: false }
})
/** The value list columns: the InOut / Out / DisplayOnly ValueListProperty parameters. */
const columns = computed<Ui5TableColumnDefinition[]>(() => {
  const list = valueList.value
  if (!list)
    return []
  const properties = [...new Set(list.parameters.flatMap((parameter) => {
    const kind = String(parameter.$Type ?? parameter.RecordType)
    const path = typeof parameter.ValueListProperty === 'string' ? parameter.ValueListProperty : ''
    return path && /ValueListParameter(?:InOut|Out|DisplayOnly)$/.test(kind) ? [path] : []
  }))]
  return properties.map(property => ({ property, label: metadata.fields.value.find(field => field.path === property)?.label ?? property }))
})
const searchSupported = computed(() => (props.field.valueList as { SearchSupported?: unknown } | undefined)?.SearchSupported === true)

// The table rows: a list binding of the value list entity set, filtered by the nested SmartFilterBar.
const binding = shallowRef<ODataListBinding | null>(null)
function createBinding(search = '') {
  binding.value?.destroy?.()
  if (!props.model || !valueList.value) {
    binding.value = null
    return null
  }
  const text = search.trim()
  const parameters = props.model.version === '2.0'
    ? { $count: true, ...(text ? { custom: { search: text } } : {}) }
    : { $count: true, ...(text ? { $search: text } : {}) }
  binding.value = props.model.bindList(collectionPath.value, parameters) as ODataListBinding
  return binding.value
}
onBeforeUnmount(() => binding.value?.destroy?.())
// ControlConfiguration preventInitialDataFetchInValueHelpDialog: the table loads on the first search.
watch(() => props.open, (open) => {
  if (open && valueList.value && !props.smartField?.preventInitialDataFetchInValueHelpDialog)
    createBinding()
  else if (open)
    binding.value = null
}, { immediate: true })
const filterBar = ref<{ getFilters: () => unknown[], getBasicSearchValue: () => string } | null>(null)
/** The nested SmartFilterBar search: the value list rows of its filters and basic search. */
function onFilterBarSearch() {
  const next = createBinding(filterBar.value?.getBasicSearchValue() ?? '')
  const filters = filterBar.value?.getFilters() ?? []
  if (next && filters.length)
    void next.filter(filters as Parameters<ODataListBinding['filter']>[0])
}

// Conditions <-> tokens: EQ conditions are the selected items (with a value list), the others the conditions.
function isoDate(value: unknown): string {
  if (value instanceof Date) {
    const pad = (part: number) => String(part).padStart(2, '0')
    return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`
  }
  return value === null || value === undefined ? '' : String(value)
}
function rangeValue(value: string | undefined): unknown {
  if (value === undefined)
    return null
  if (isDate.value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)
    if (match)
      return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  }
  if (keyField.value.type === 'boolean')
    return value === 'true'
  if (keyField.value.type === 'numeric' && value !== '' && !Number.isNaN(Number(value)))
    return Number(value)
  return value
}
const tokens = computed<Ui5ValueHelpToken[]>(() => props.conditions.map((condition, index) => {
  if (valueList.value && condition.operator === 'EQ' && !condition.exclude && condition.value !== '' && (condition.item || restriction.value === 'multiple'))
    return { key: condition.value, text: condition.label ?? condition.value }
  const empty = condition.operator === 'EQ' && condition.value === ''
  const range: Ui5ValueHelpRange = { exclude: Boolean(condition.exclude), operation: empty ? 'Empty' : condition.operator, keyField: props.field.path, value1: empty ? null : rangeValue(condition.value), value2: condition.operator === 'BT' ? rangeValue(condition.endValue) : null }
  return { key: `range_${index}`, text: condition.label ?? condition.value, range }
}))
function onOk(event: Ui5ValueHelpOkEvent) {
  const next: ODataFilterCondition[] = event.tokens.map((token) => {
    if (!token.range)
      return { operator: 'EQ', value: token.key, label: token.text, item: true }
    const range = token.range
    // Empty is an EQ '' condition (FilterProvider: the empty value).
    if (range.operation === 'Empty')
      return { operator: 'EQ', value: '', label: token.text, ...(range.exclude ? { exclude: true } : {}) }
    return {
      operator: range.operation as ODataFilterConditionOperator,
      value: isoDate(range.value1),
      ...(range.operation === 'BT' ? { endValue: isoDate(range.value2) } : {}),
      ...(range.exclude ? { exclude: true } : {}),
      label: token.text,
    }
  })
  props.apply(next)
  const items = event.tokens.filter(token => !token.range).map(token => ({ key: token.key, text: token.text }))
  if (items.length && props.historyKey && props.smartField?.historyEnabled)
    getUi5HistoryValuesStore()?.setFieldData(props.historyKey, items)
}
function onOpenChange(open: boolean) {
  if (!open)
    props.close()
}
</script>

<template>
  <Ui5ValueHelpDialog
    :id="`${controlId}-valueHelpDialog`"
    :open="open"
    :title="field.label"
    :item-key="valueList?.key ?? ''"
    :description-key="valueList && valueList.label !== valueList.key ? valueList.label : ''"
    :support-multiselect="restriction !== 'single'"
    :support-ranges="!valueList || restriction !== 'multiple'"
    :support-ranges-only="!valueList"
    :max-include-ranges="restriction === 'interval' || restriction === 'single' ? '1' : '-1'"
    :max-exclude-ranges="restriction === 'interval' || restriction === 'single' ? '0' : '-1'"
    :range-key-fields="[keyField]"
    :token-display-behaviour="smartField && smartField.displayBehaviour !== 'auto' ? smartField.displayBehaviour : 'descriptionAndId'"
    :condition-panel-default-operation="smartField?.conditionPanelDefaultOperation ?? null"
    :binding="binding"
    :rows="valueList && !binding ? [] : null"
    :columns="valueList ? columns : null"
    :tokens="tokens"
    @ok="onOk"
    @update:open="onOpenChange"
  >
    <template v-if="valueList && model" #filterBar>
      <Ui5SmartFilterBar
        :id="`${controlId}-valueHelpDialog-smartFilterBar`"
        ref="filterBar"
        :model="model"
        :entity-set="valueList.collection"
        advanced-mode
        is-running-in-value-help-dialog
        :filter-bar-expanded="false"
        :enable-basic-search="searchSupported"
        persistency-key=""
        @search="onFilterBarSearch"
      />
    </template>
  </Ui5ValueHelpDialog>
</template>
