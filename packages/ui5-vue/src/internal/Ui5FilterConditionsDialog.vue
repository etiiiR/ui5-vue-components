<script setup lang="ts">
import type { ODataControlDescriptor } from '@ui5-vue/odata/controlMetadata'
import type { ODataControlValueHelpOption, ODataValueHelpLocalValue } from '@ui5-vue/odata/controlValueHelp'
import type { ODataFilterCondition, ODataFilterConditionOperator } from '@ui5-vue/odata/filterConditions'
import type { ODataModel } from '@ui5-vue/odata/model'
import type { ODataV2Model } from '@ui5-vue/odata/v2'
import type { ODataV4Model } from '@ui5-vue/odata/v4'
import type { Ui5ResponsiveTableColumn } from '../ui5ResponsiveTable'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { formatUi5Message, useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { resolveODataControlMetadata } from '@ui5-vue/odata/controlMetadata'
import { requestODataControlValueHelpPage, resolveODataControlValueHelp } from '@ui5-vue/odata/controlValueHelp'
import { filterConditionOptions, formatFilterConditionToken, validateFilterConditions } from '@ui5-vue/odata/filterConditions'
import { ui5FilterConditionsLocaleMessages, ui5FilterConditionsMessages } from '@ui5-vue/odata/ui5FilterConditionsMessages'
import { computed, ref, shallowRef, useId, watch } from 'vue'
import Ui5Button from '../Ui5Button.vue'
import Ui5ComboBox from '../Ui5ComboBox.vue'
import Ui5DatePicker from '../Ui5DatePicker.vue'
import Ui5Dialog from '../Ui5Dialog.vue'
import Ui5IconTabBar from '../Ui5IconTabBar.vue'
import Ui5Input from '../Ui5Input.vue'
import Ui5List from '../Ui5List.vue'
import Ui5MdcValueHelp from '../Ui5MdcValueHelp.vue'
import Ui5MessageStrip from '../Ui5MessageStrip.vue'
import Ui5ResponsiveTable from '../Ui5ResponsiveTable.vue'
import Ui5SearchField from '../Ui5SearchField.vue'
import Ui5Select from '../Ui5Select.vue'
import Ui5Tokenizer from '../Ui5Tokenizer.vue'

const props = defineProps<{
  field: ODataControlDescriptor
  conditions: readonly ODataFilterCondition[]
  model?: ODataModel
  getLocalValue?: (path: string) => ODataValueHelpLocalValue | undefined
  showValueHelpTable?: boolean
}>()
const emit = defineEmits<{ apply: [conditions: ODataFilterCondition[]] }>()
const open = defineModel<boolean>('open', { default: false })
const rows = ref<(ODataFilterCondition & { key: number })[]>([])
const error = ref<string>()
const activeTab = ref('items')
const id = useId()
const dialogId = `ui5-filter-conditions-${id}`
const messages = useUi5Messages(ui5FilterConditionsMessages, ui5FilterConditionsLocaleMessages)
const language = useUi5LocaleLanguage()
const t = (key: keyof typeof ui5FilterConditionsMessages.en, ...values: string[]) => formatUi5Message(messages.value[key], ...values)
let nextKey = 0
const options = computed(() => filterConditionOptions(props.field))
const valueHelp = computed(() => props.model && options.value.operators.includes('EQ') ? resolveODataControlValueHelp(props.field) : undefined)
const lookupFields = shallowRef<readonly ODataControlDescriptor[]>([])
watch([open, () => props.model, valueHelp, () => props.showValueHelpTable], async ([shown, model, lookup, table], _, onCleanup) => {
  lookupFields.value = []
  if (!shown || !table || !model || !lookup)
    return
  let current = true
  onCleanup(() => {
    current = false
  })
  const source = model.version === '2.0'
    ? { version: 2 as const, model: model as ODataV2Model }
    : { version: 4 as const, model: model as ODataV4Model }
  const metadata = await resolveODataControlMetadata({ ...source, path: `/${lookup.collection}`, properties: lookup.columns, discoverActions: false })
    .catch(() => undefined)
  if (current && metadata)
    lookupFields.value = metadata.fields
})
const lookupColumns = computed<Ui5ResponsiveTableColumn[]>(() => (valueHelp.value?.columns ?? []).map((path, index) => {
  const field = lookupFields.value.find(field => field.path === path)
  const numericOrDate = /^(?:Edm\.)?(?:Byte|SByte|Int\d+|Decimal|Double|Single|Date(?:Time(?:Offset)?)?|Time(?:OfDay)?)$/.test(field?.edmType ?? '')
  return { key: String(index), header: field?.label ?? path, hAlign: numericOrDate ? 'End' : 'Begin' }
}))

function lookupRows(options: readonly ODataControlValueHelpOption[]) {
  const paths = valueHelp.value?.columns ?? []
  return options.map(option => ({ id: option.key, ...Object.fromEntries(paths.map((path, index) => [index, option.cells?.[path] ?? ''])) }))
}

const showTabs = computed(() => !!valueHelp.value && options.value.exclude)
const tabs = computed(() => [{ key: 'items', text: messages.value.searchAndSelect }, { key: 'conditions', text: messages.value.defineConditions }])
const tabProps = computed(() => showTabs.value ? { items: tabs.value, selectedKey: activeTab.value, expandable: false, expanded: true } : {})
const valueHelpDelegate = {
  fetchPage({ query, signal }: { query: string, signal: AbortSignal }) {
    if (!props.model)
      return { options: [] }
    return requestODataControlValueHelpPage(props.model, props.field, {
      query,
      signal,
      getLocalValue: props.getLocalValue,
      includeDisplayColumns: props.showValueHelpTable,
    })
  },
}
const selectedRows = computed(() => rows.value.filter(row => row.operator === 'EQ' && !row.exclude && row.value))
type OperatorLabel = keyof typeof ui5FilterConditionsMessages.en
/** The operators of the operator field; Empty has no mdc label in the message bundles yet and is kept, not offered. */
type ListedOperator = Exclude<ODataFilterConditionOperator, 'Empty'>
/** operators.<op>.longText of sap.ui.mdc (date fields use the before / after wording), and the negated Exclude texts. */
const operatorLabels = computed(() => {
  const date = props.field.edmType === 'Edm.Date' || props.field.edmType === 'Edm.DateTimeOffset'
  const include: Record<ListedOperator, OperatorLabel> = { EQ: 'equals', BT: 'between', LT: date ? 'before' : 'lessThan', LE: date ? 'beforeOrOn' : 'atMost', GT: date ? 'after' : 'greaterThan', GE: date ? 'onOrAfter' : 'atLeast', Contains: 'contains', StartsWith: 'startsWith', EndsWith: 'endsWith' }
  const exclude: Record<ListedOperator, OperatorLabel> = { EQ: 'notEquals', BT: 'notBetween', LT: date ? 'notBefore' : 'notLessThan', LE: date ? 'notBeforeOrOn' : 'notAtMost', GT: date ? 'notAfter' : 'notGreaterThan', GE: date ? 'notOnOrAfter' : 'notAtLeast', Contains: 'notContains', StartsWith: 'notStartsWith', EndsWith: 'notEndsWith' }
  return { include, exclude }
})
/** The mdc operator order (equal to, between, less than, ... greater than or equal to, then the string operators). */
const operatorOrder: ListedOperator[] = ['EQ', 'BT', 'LT', 'LE', 'GT', 'GE', 'Contains', 'StartsWith', 'EndsWith']
/** The operator field items: the VALUEHELP.OPERATOR.GROUP1 (Include) and GROUP2 (Exclude) groups; an exclude key is `!<op>`. */
const operatorItems = computed(() => {
  const available = operatorOrder.filter(operator => options.value.operators.includes(operator))
  const text = (key: OperatorLabel) => messages.value[key]
  return [
    { key: '', text: messages.value.include, separator: true },
    ...available.map(operator => ({ key: operator, text: text(operatorLabels.value.include[operator]) })),
    ...(options.value.exclude
      ? [{ key: '', text: messages.value.exclude, separator: true }, ...available.map(operator => ({ key: `!${operator}`, text: text(operatorLabels.value.exclude[operator]) }))]
      : []),
  ]
})
const booleans = computed(() => [{ key: 'true', text: messages.value.yes }, { key: 'false', text: messages.value.no }])
/** A condition with its value(s) entered: a token in the token panel (empty rows are not conditions yet). */
function isComplete(row: ODataFilterCondition) {
  return row.operator === 'Empty' || (row.value !== '' && (row.operator !== 'BT' || !!row.endValue))
}
const tokens = computed(() => rows.value.filter(isComplete).map(row => ({ key: String(row.key), text: formatFilterConditionToken(row) })))
/** The token panel title: valuehelp.TOKENIZERTITLE with both tabs, SELECTFROMLIST.TokenizerTitle for a list only, DEFINECONDITIONS.TokenizerTitle otherwise. */
const tokenPanelHeader = computed(() => {
  const count = tokens.value.length
  if (showTabs.value)
    return count ? t('itemsAndConditions', String(count)) : messages.value.noItemsOrConditions
  if (valueHelp.value)
    return count ? t('selectedItems', String(count)) : messages.value.noItemsSelected
  return count ? t('conditionsCount', String(count)) : messages.value.noConditions
})
const conditionsPanel = computed(() => !valueHelp.value || activeTab.value === 'conditions')
watch(() => [open.value, props.field.path] as const, ([shown]) => {
  if (shown) {
    rows.value = props.conditions.map(condition => ({ ...condition, key: nextKey++ }))
    activeTab.value = valueHelp.value ? 'items' : 'conditions'
    ensureEmptyRow()
    error.value = undefined
  }
}, { immediate: true })
/** DefineConditionPanel: without conditions the panel shows one empty condition row. */
function ensureEmptyRow() {
  if (conditionsPanel.value && !rows.value.length)
    add()
}
watch(activeTab, ensureEmptyRow)

function add() {
  const operator = options.value.operators[0]
  if (operator && (options.value.multiple || !rows.value.length))
    rows.value.push({ key: nextKey++, operator, value: '' })
}

function remove(key: number) {
  rows.value = rows.value.filter(row => row.key !== key)
  ensureEmptyRow()
}

/** A token deleted in the token panel removes its condition. */
function removeTokens(deleted?: ReadonlyArray<{ key?: string }>) {
  rows.value = rows.value.filter(row => !deleted?.some(token => token.key === String(row.key)))
  ensureEmptyRow()
}

/** The remove-all button of the token panel (valuehelp.REMOVEALLTOKEN). */
function removeAll() {
  rows.value = []
  ensureEmptyRow()
}

function apply() {
  const conditions = rows.value.filter(isComplete).map(({ key: _key, ...condition }) => condition)
  const incomplete = rows.value.filter(row => !isComplete(row) && (row.value !== '' || !!row.endValue))
  error.value = incomplete.length ? messages.value.errorEnterValue : validateFilterConditions(props.field, conditions, language.value)
  if (error.value)
    return
  emit('apply', conditions)
  open.value = false
}

function operatorKey(row: ODataFilterCondition) {
  return `${row.exclude ? '!' : ''}${row.operator}`
}
function setOperator(row: ODataFilterCondition, key: string) {
  const exclude = key.startsWith('!')
  const operator = options.value.operators.find(item => item === key.replace(/^!/, ''))
  if (operator && (row.operator !== operator || !!row.exclude !== exclude)) {
    row.operator = operator
    row.exclude = exclude || undefined
    if (!row.exclude)
      delete row.exclude
    delete row.label
  }
}

function setValue(row: ODataFilterCondition, value: string) {
  if (row.value !== value) {
    row.value = value
    delete row.label
  }
}

function selectValues(keys: string[], visible: readonly Pick<ODataControlValueHelpOption, 'key' | 'label'>[]) {
  const byKey = new Map(visible.map(option => [option.key, option]))
  const selected = new Set(keys)
  const retained = options.value.multiple ? rows.value.filter(row => row.operator !== 'EQ' || row.exclude || !byKey.has(row.value) || selected.has(row.value)) : []
  const retainedKeys = new Set(retained.filter(row => row.operator === 'EQ' && !row.exclude).map(row => row.value))
  const added = keys.flatMap((key) => {
    const option = byKey.get(key)
    return option && !retainedKeys.has(key) ? [{ key: nextKey++, operator: 'EQ' as const, value: key, label: option.label }] : []
  })
  rows.value = [...retained, ...added]
  error.value = undefined
}
</script>

<template>
  <Ui5Dialog
    :id="showValueHelpTable ? dialogId : undefined" v-model:open="open" :title="valueHelp ? t('selectTitle', valueHelp.labelText) : t('defineConditionsTitle', field.label)"
    content-width="1080px" content-height="700px" :vertical-scrolling="false" resizable draggable class="ui5-filter-conditions-dialog"
  >
    <Ui5MessageStrip v-if="error" role="alert" type="Error" :text="error" show-icon />
    <div class="ui5-filter-conditions-dialog__content">
      <component :is="showTabs ? Ui5IconTabBar : 'div'" v-bind="tabProps" class="ui5-filter-conditions-dialog__main" @update:selected-key="activeTab = $event">
        <Ui5MdcValueHelp
          v-if="valueHelp && activeTab === 'items'"
          :open="open"
          :title="valueHelp.labelText"
          :field="field"
          :delegate="valueHelpDelegate"
        >
          <template #default="lookup">
            <div class="ui5-filter-conditions sapUiContentPadding">
              <Ui5SearchField :placeholder="messages.search" @search="lookup.search($event.query)" />
              <Ui5MessageStrip v-if="lookup.error" role="alert" type="Error" :text="lookup.error" show-icon />
              <Ui5ResponsiveTable
                v-if="showValueHelpTable"
                :aria-labelled-by="[`${dialogId}-title`]"
                :columns="lookupColumns"
                :rows="lookupRows(lookup.options)"
                :busy="lookup.loading"
                :selected-keys="selectedRows.map(row => row.value)"
                :mode="options.multiple ? 'MultiSelect' : 'SingleSelectLeft'"
                include-item-in-selection
                @update:selected-keys="selectValues($event, lookup.options)"
              />
              <Ui5List
                v-else
                :busy="lookup.loading"
                :items="lookup.options.map(option => ({ id: option.key, title: option.label, description: option.description }))"
                :selected-keys="selectedRows.map(row => row.value)"
                :mode="options.multiple ? 'MultiSelect' : 'SingleSelectLeft'"
                include-item-in-selection
                @update:selected-keys="selectValues($event, lookup.options)"
              />
              <Ui5Button v-if="lookup.hasMore" :text="messages.more" type="Transparent" :enabled="!lookup.loading" @press="lookup.loadMore" />
            </div>
          </template>
        </Ui5MdcValueHelp>
        <!-- sap.ui.mdc.field.DefineConditionPanel: operator (3) / value(s) (8) / remove (1) columns, Add Condition under the values.
             A value is taken over on change (Enter or leaving the field), which updates the token panel; Enter does not confirm the dialog. -->
        <form v-else :id="`${id}-DCP`" class="sapUiMdcDefineConditionPanel" @submit.prevent="apply">
          <div class="sapUiMdcDefineConditionGrid">
            <template v-for="(row, index) in rows" :key="row.key">
              <div class="sapUiMdcDefineConditionGrid__operator">
                <Ui5ComboBox
                  :selected-key="operatorKey(row)"
                  :items="operatorItems"
                  :aria-label="t('operator', String(index + 1))"
                  width="100%"
                  @update:selected-key="setOperator(row, $event)"
                />
              </div>
              <div v-if="row.operator === 'Empty'" class="sapUiMdcDefineConditionGrid__values" />
              <div v-else class="sapUiMdcDefineConditionGrid__values" :class="{ 'sapUiMdcDefineConditionGrid__values--range': row.operator === 'BT' }">
                <Ui5DatePicker v-if="field.edmType === 'Edm.Date'" :model-value="row.value" :aria-label="t('value', String(index + 1))" value-format="yyyy-MM-dd" width="100%" @update:model-value="setValue(row, $event)" />
                <Ui5Select v-else-if="field.edmType === 'Edm.Boolean'" :model-value="row.value" :items="booleans" :aria-label="t('value', String(index + 1))" width="100%" @update:model-value="setValue(row, $event)" />
                <Ui5Input v-else :value="row.value" :placeholder="row.operator === 'BT' ? messages.from : messages.valuePlaceholder" :aria-label="t('value', String(index + 1))" width="100%" @update:value="setValue(row, $event)" />
                <template v-if="row.operator === 'BT'">
                  <Ui5DatePicker v-if="field.edmType === 'Edm.Date'" v-model="row.endValue" :aria-label="t('endValue', String(index + 1))" value-format="yyyy-MM-dd" width="100%" />
                  <Ui5Input v-else v-model:value="row.endValue" :placeholder="messages.to" :aria-label="t('endValue', String(index + 1))" width="100%" />
                </template>
              </div>
              <div class="sapUiMdcDefineConditionGrid__remove">
                <!-- The click of the button (mouse, Enter or Space) bubbles to this wrapper, which knows the row. -->
                <span class="ui5-filter-conditions-dialog__remove" @click="remove(row.key)">
                  <Ui5Button icon="sap-icon://decline" :tooltip="messages.removeCondition" type="Transparent" />
                </span>
              </div>
            </template>
            <div v-if="options.multiple || !rows.length" class="sapUiMdcDefineConditionGrid__add">
              <Ui5Button :id="`${id}-addBtn`" :text="messages.addCondition" @press="add" />
            </div>
          </div>
        </form>
      </component>
      <!-- The token panel of the mdc value help dialog: the entered conditions / selected items and Remove All. -->
      <div class="ui5-filter-conditions-dialog__tokens">
        <span class="sapMText sapUiSelectable sapMTextMaxWidth sapMdcTokenizerPanelHeader">{{ tokenPanelHeader }}</span>
        <div class="ui5-filter-conditions-dialog__token-box">
          <Ui5Tokenizer
            :tokens="tokens"
            class="ui5-filter-conditions-dialog__tokenizer"
            @token-delete="removeTokens($event.tokens)"
          />
          <Ui5Button icon="sap-icon://decline" type="Transparent" :tooltip="messages.removeAll" :enabled="tokens.length > 0" class="sapMdcTokenRemoveAll" @press="removeAll" />
        </div>
      </div>
    </div>
    <template #beginButton>
      <Ui5Button :text="messages.ok" type="Emphasized" @press="apply" />
    </template>
    <template #endButton>
      <Ui5Button :text="messages.cancel" @press="open = false" />
    </template>
  </Ui5Dialog>
</template>

<style scoped>
.ui5-filter-conditions {
  display: grid;
  gap: 0.5rem;
}
.ui5-filter-conditions-dialog__content {
  display: flex;
  flex-direction: column;
  height: 100%;
}
.ui5-filter-conditions-dialog__main {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
}
/* DefineConditionPanel: margin 0 1rem 0 1.75rem, a 12-column responsive grid without spacing, 0.25rem cell padding. */
.sapUiMdcDefineConditionPanel {
  margin: 1rem 1rem 0 1.75rem;
}
.sapUiMdcDefineConditionGrid {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  align-items: center;
}
.sapUiMdcDefineConditionGrid > div {
  box-sizing: border-box;
  min-width: 0;
  padding: 0 0.25rem;
}
.sapUiMdcDefineConditionGrid__operator {
  grid-column: 1 / span 3;
}
.sapUiMdcDefineConditionGrid__values {
  grid-column: 4 / span 8;
}
.sapUiMdcDefineConditionGrid__values--range {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.5rem;
}
.sapUiMdcDefineConditionGrid__remove {
  grid-column: 12 / span 1;
}
.ui5-filter-conditions-dialog__remove {
  display: inline-flex;
}
.sapUiMdcDefineConditionGrid__add {
  display: flex;
  grid-column: 9 / span 3;
  justify-content: flex-end;
}
/* The token panel: padding 0.5rem 2rem 1rem, a 72-Bold 1rem header and the field-like tokenizer box with Remove All. */
.ui5-filter-conditions-dialog__tokens {
  flex: 0 0 auto;
  padding: 0.5rem 2rem 1rem;
}
.sapMdcTokenizerPanelHeader {
  display: block;
  font-family: var(--sapFontBoldFamily);
  font-size: var(--sapFontLargeSize);
  line-height: 2rem;
}
.ui5-filter-conditions-dialog__token-box {
  display: flex;
  align-items: stretch;
}
.ui5-filter-conditions-dialog__tokenizer {
  box-sizing: border-box;
  flex: 1 1 auto;
  min-width: 0;
  min-height: 2rem;
  padding: 0.25rem 0.125rem 0 0.3125rem;
  border-bottom: 1px solid var(--sapField_BorderColor);
  border-radius: var(--sapField_BorderCornerRadius);
  background: var(--sapField_Background);
  box-shadow: inset 0 0 0 1px rgb(85 107 129 / 25%);
}
.sapMdcTokenRemoveAll {
  margin-left: 0.5rem;
}
</style>
