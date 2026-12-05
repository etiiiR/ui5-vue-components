<script setup lang="ts">
import type { ODataControlDescriptor } from '@ui5-vue/odata/controlMetadata'
import type { ODataValueHelpLocalValue } from '@ui5-vue/odata/controlValueHelp'
import type { ODataFilterCondition } from '@ui5-vue/odata/filterConditions'
import type { ODataModel } from '@ui5-vue/odata/model'
/**
 * A filter cell of Ui5DataTable's filter row, under its column header. Typed text becomes condition tokens like the
 * sap.ui.mdc FilterField / ValueHelpDialog conditions (`=A`, `>10`, `1...5`, `!=x`, `*abc*`, `<empty>`); the value
 * help opens the Define Conditions / Search and Select dialog. MultiInput keeps the tokens in the field.
 * Boolean columns use a select (All, Yes, No), columns with a fixed value list a multi-selection combo box.
 */
import type { Ui5DataTableFilterControl } from '../ui5DataTable'
import type { Ui5MultiInputTokenUpdateEvent } from '../ui5MultiInput'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { formatUi5Message, useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { filterConditionOptions, formatFilterConditionToken, parseFilterConditionText, validateFilterConditions } from '@ui5-vue/odata/filterConditions'
import { computed, ref, watch } from 'vue'
import { ui5DataTableMessages } from '../ui5DataTableMessages'
import Ui5MultiComboBox from '../Ui5MultiComboBox.vue'
import Ui5MultiInput from '../Ui5MultiInput.vue'
import Ui5Select from '../Ui5Select.vue'
import Ui5FilterConditionsDialog from './Ui5FilterConditionsDialog.vue'

const props = withDefaults(defineProps<{
  id: string
  field: ODataControlDescriptor
  conditions: readonly ODataFilterCondition[]
  /** The column header text, for the accessible name ("Filter Price"). */
  label: string
  control?: Exclude<Ui5DataTableFilterControl, 'none'>
  /** The most conditions kept; a further token replaces the last one. */
  maxConditions?: number
  /** The values of a fixed value list (`select`). */
  options?: readonly { key: string, text: string }[]
  model?: ODataModel
  getLocalValue?: (path: string) => ODataValueHelpLocalValue | undefined
}>(), { control: 'tokens', maxConditions: undefined, options: () => [], model: undefined, getLocalValue: undefined })
const emit = defineEmits<{ 'update:conditions': [conditions: ODataFilterCondition[]] }>()

const messages = useUi5Messages(ui5DataTableMessages)
const language = useUi5LocaleLanguage()
const text = ref('')
const error = ref<string>()
const dialogOpen = ref(false)
const accessibleName = computed(() => formatUi5Message(messages.value.filterColumn, props.label))
const multiple = computed(() => (props.maxConditions ?? (filterConditionOptions(props.field).multiple ? Number.POSITIVE_INFINITY : 1)) > 1)
const tokens = computed(() => props.conditions.map((condition, index) => ({ key: String(index), text: formatFilterConditionToken(condition) })))

watch(() => props.conditions, () => error.value = undefined)

function update(next: ODataFilterCondition[]) {
  const limit = props.maxConditions ?? Number.POSITIVE_INFINITY
  emit('update:conditions', next.length > limit ? next.slice(next.length - limit) : next)
}

/** Enter or leaving the field: the typed text becomes a token, or the field shows why it cannot. */
function commit(value: string) {
  const typed = value.trim()
  if (!typed)
    return
  const parsed = parseFilterConditionText(props.field, typed, language.value)
  if (!parsed.condition) {
    error.value = parsed.error
    return
  }
  const next = multiple.value ? [...props.conditions, parsed.condition] : [parsed.condition]
  const invalid = validateFilterConditions(props.field, next, language.value)
  if (invalid) {
    error.value = invalid
    return
  }
  text.value = ''
  error.value = undefined
  update(next)
}

function removeTokens(event: Ui5MultiInputTokenUpdateEvent) {
  if (event.type !== 'removed')
    return
  const keys = new Set(event.removedTokens.map(token => token.key))
  update(props.conditions.filter((_, index) => !keys.has(String(index))))
}

function setText(value: string) {
  text.value = value
  error.value = undefined
}

const booleanItems = computed(() => [
  { key: '', text: messages.value.all },
  { key: 'true', text: messages.value.yes },
  { key: 'false', text: messages.value.no },
])
const booleanKey = computed(() => {
  const condition = props.conditions[0]
  return props.conditions.length === 1 && condition?.operator === 'EQ' && !condition.exclude ? condition.value : ''
})
function setBoolean(key: string) {
  update(key ? [{ operator: 'EQ', value: key }] : [])
}

const selectedKeys = computed(() => props.conditions.filter(condition => condition.operator === 'EQ' && !condition.exclude).map(condition => condition.value))
function setSelectedKeys(keys: string[]) {
  update(keys.map(key => ({ operator: 'EQ', value: key, label: props.options.find(option => option.key === key)?.text })))
}
</script>

<template>
  <div class="ui5-data-table-filter-field">
    <Ui5Select
      v-if="control === 'boolean'"
      :id="id"
      :model-value="booleanKey"
      :items="booleanItems"
      :aria-label="accessibleName"
      width="100%"
      @update:model-value="setBoolean"
    />
    <Ui5MultiComboBox
      v-else-if="control === 'select'"
      :id="id"
      :selected-keys="selectedKeys"
      :items="[...options]"
      :aria-label="accessibleName"
      width="100%"
      @update:selected-keys="setSelectedKeys"
    />
    <Ui5MultiInput
      v-else
      :id="id"
      :value="text"
      :tokens="tokens"
      :aria-label="accessibleName"
      :value-state="error ? 'Error' : 'None'"
      :value-state-text="error"
      :show-suggestion="false"
      width="100%"
      @input="setText"
      @update:value="setText"
      @submit="commit($event.value)"
      @focusout="commit(text)"
      @token-update="removeTokens"
      @value-help-request="dialogOpen = true"
    />
    <Ui5FilterConditionsDialog
      v-if="control === 'tokens'"
      v-model:open="dialogOpen"
      :field="field"
      :model="model"
      :get-local-value="getLocalValue"
      show-value-help-table
      :conditions="conditions"
      @apply="update"
    />
  </div>
</template>

<style scoped>
.ui5-data-table-filter-field {
  box-sizing: border-box;
  inline-size: 100%;
  min-inline-size: 0;
}

/* The SAP theme gives condensed sizes to body cells. Filter inputs live in the header. */
:global(.sapUiSizeCondensed .ui5-data-table-filter-field .sapMMultiInput .sapMInputBaseContentWrapper) {
  display: flex;
  inline-size: 100%;
  min-inline-size: 0;
}

:global(.sapUiSizeCondensed .ui5-data-table-filter-field .sapMMultiInput .sapMInputBaseInner) {
  flex: 1 1 0;
  min-inline-size: 2rem;
}

:global(.sapUiSizeCondensed .ui5-data-table-filter-field .sapMInputBaseIconContainer > .sapMInputBaseIcon) {
  inline-size: 1.375rem;
  min-inline-size: 1.375rem;
  block-size: 1.25rem;
  line-height: 1.25rem;
}

:global(.sapUiSizeCondensed .ui5-data-table-filter-field .sapMTokenizer .sapMToken) {
  display: inline-flex;
  align-items: center;
  block-size: 1.125rem;
  margin-block: 0.0625rem;
}

:global(.sapUiSizeCondensed .ui5-data-table-filter-field .sapMTokenText) {
  min-inline-size: 0;
  max-inline-size: none;
  line-height: 1rem;
}

:global(.sapUiSizeCondensed .ui5-data-table-filter-field .sapMToken .sapMTokenIcon) {
  position: static;
  flex: none;
  inline-size: 1.125rem;
  block-size: 100%;
  padding: 0;
  line-height: 1rem;
}
</style>
