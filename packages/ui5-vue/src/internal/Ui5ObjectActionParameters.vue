<script setup lang="ts">
import type { ODataControlDescriptor, ODataObjectPageAction, ODataObjectPageActionParameter } from '@ui5-vue/odata/controlMetadata'
import type { ODataContext } from '@ui5-vue/odata/model'
import type { FioriActionParameterInput } from '../useFioriEntityActions'
import { requestODataControlValueHelpPage, resolveODataControlValueHelp } from '@ui5-vue/odata/controlValueHelp'
import { createODataV4PropertyType } from '@ui5-vue/odata/v4Types'
import { computed, ref, useId, watch } from 'vue'
import Ui5Button from '../Ui5Button.vue'
import Ui5DatePicker from '../Ui5DatePicker.vue'
import Ui5Dialog from '../Ui5Dialog.vue'
import { isActionParameterMissing, isActionParameterRequired } from '../ui5FioriEntityActions'
import Ui5Form from '../Ui5Form.vue'
import Ui5FormContainer from '../Ui5FormContainer.vue'
import Ui5FormElement from '../Ui5FormElement.vue'
import Ui5Input from '../Ui5Input.vue'
import Ui5Label from '../Ui5Label.vue'
import Ui5MdcValueHelp from '../Ui5MdcValueHelp.vue'
import Ui5MessageStrip from '../Ui5MessageStrip.vue'
import { useUi5ObjectActionParametersMessages } from '../ui5ObjectActionParametersMessages'
import Ui5Select from '../Ui5Select.vue'

const props = defineProps<{
  action: ODataObjectPageAction
  context: ODataContext
  defaults: Record<string, unknown>
  getVisibleParameters: (values: Record<string, unknown>) => readonly ODataObjectPageActionParameter[]
}>()
const emit = defineEmits<{ confirm: [input: FioriActionParameterInput], cancel: [] }>()
const initialValues = Object.fromEntries(props.action.parameters.map(parameter => [parameter.name, String(props.defaults[parameter.name] ?? '')]))
const values = ref<Record<string, string>>({ ...initialValues })
const error = ref<{ parameter: string, message: string }>()
const messages = useUi5ObjectActionParametersMessages()
const booleans = computed(() => [{ key: '', text: messages.value.select }, { key: 'true', text: messages.value.yes }, { key: 'false', text: messages.value.no }])
const id = useId()
const fieldId = (parameter: ODataObjectPageActionParameter) => `${id}-${encodeURIComponent(parameter.name)}`
const singleColumn = { columnsM: 1, columnsL: 1, columnsXL: 1 }
const fullWidth = { columnsM: 2, columnsL: 2, columnsXL: 2 }
const layout = { type: 'ColumnLayout', ...fullWidth } as const

function parameterType(parameter: ODataObjectPageActionParameter) {
  return createODataV4PropertyType(parameter.type, undefined, { ...parameter.facets, nullable: parameter.nullable })
}

const inputValues = computed(() => {
  const inputs = { ...props.defaults }
  for (const parameter of props.action.parameters) {
    const { name } = parameter
    const input = values.value[name]
    if (input === initialValues[name])
      continue
    if (!input) {
      inputs[name] = parameter.nullable && !parameter.optional ? null : undefined
      continue
    }
    try {
      inputs[name] = parameterType(parameter).parseValue(input, parameter.type === 'Edm.Date' ? 'any' : 'string')
    }
    catch {
      inputs[name] = undefined
    }
  }
  return inputs
})
const visibleParameters = computed(() => props.getVisibleParameters(inputValues.value))
const visibleError = computed(() => {
  const failure = error.value
  return failure && visibleParameters.value.some(parameter => parameter.name === failure.parameter) ? failure.message : ''
})

const valueHelpFields = computed(() => new Map(props.action.parameters.flatMap((parameter) => {
  if (!parameter.valueList || parameter.valueList.CollectionRoot || parameter.type === 'Edm.Boolean' || parameter.type === 'Edm.Date')
    return []
  const field: ODataControlDescriptor = {
    key: parameter.name,
    path: parameter.name,
    label: parameter.label,
    edmType: parameter.type,
    valueList: parameter.valueList,
  }
  const config = resolveODataControlValueHelp(field)
  return config ? [[parameter.name, { field, title: config.labelText }] as const] : []
})))
const valueHelpName = ref<string>()
const valueHelpOpen = ref(false)
const valueHelp = computed(() => {
  const name = valueHelpName.value
  return name && visibleParameters.value.some(parameter => parameter.name === name) ? valueHelpFields.value.get(name) : undefined
})
watch(valueHelp, (field) => {
  if (!field)
    valueHelpOpen.value = false
})
const selectedValueHelpKeys = computed(() => {
  const value = valueHelpName.value === undefined ? undefined : values.value[valueHelpName.value]
  return value ? [value] : []
})
const valueHelpDelegate = {
  fetchPage({ query, field, context, signal }: { query: string, field?: ODataControlDescriptor, context?: ODataContext, signal: AbortSignal }) {
    const model = context?.getModel()
    if (!model || !field)
      return Promise.resolve({ options: [] })
    return requestODataControlValueHelpPage(model, field, {
      query,
      context,
      signal,
      getLocalValue(path) {
        const parameter = props.action.parameters.find(parameter => parameter.name === path)
        return parameter ? { value1: inputValues.value[path], edmType: parameter.type } : undefined
      },
    })
  },
}

function openValueHelp(name: string) {
  valueHelpName.value = name
  valueHelpOpen.value = true
}

function selectValueHelp(selection: unknown[]) {
  if (valueHelp.value && valueHelpName.value !== undefined && selection.length)
    values.value[valueHelpName.value] = String(selection[0])
}
const groups = computed(() => {
  const remaining = new Map(visibleParameters.value.map(parameter => [parameter.name, parameter]))
  const annotatedGroups = props.action.parameterGroups ?? []
  const groups = annotatedGroups.flatMap((group) => {
    const parameters = group.parameters.flatMap((name) => {
      const parameter = remaining.get(name)
      remaining.delete(name)
      return parameter ? [parameter] : []
    })
    return parameters.length ? [{ key: group.key, label: group.label, parameters }] : []
  })
  if (remaining.size)
    groups.push({ key: 'ungrouped', label: undefined, parameters: [...remaining.values()] })
  // Keep the form's content wrapper mounted when a visibility rule adds or removes a group.
  return groups.map(group => ({
    ...group,
    layoutData: annotatedGroups.length ? (groups.length === 1 || group.key === 'ungrouped' ? fullWidth : singleColumn) : undefined,
  }))
})

function inputMaxLength(parameter: ODataObjectPageActionParameter) {
  const length = Number(parameter.facets?.maxLength)
  return parameter.type === 'Edm.String' && Number.isSafeInteger(length) && length > 0 ? length : 0
}

function confirm() {
  const parameters: Record<string, unknown> = {}
  for (const parameter of visibleParameters.value) {
    const input = values.value[parameter.name] ?? ''
    if (input === '' && !parameter.mandatory && parameter.type === 'Edm.String' && props.defaults[parameter.name] === '') {
      parameters[parameter.name] = ''
      continue
    }
    if (!input && !isActionParameterRequired(parameter)) {
      parameters[parameter.name] = parameter.optional ? undefined : null
      continue
    }
    try {
      if (!input || isActionParameterMissing(parameter, input))
        throw new TypeError(messages.value.enterValue)
      const type = parameterType(parameter)
      const value = type.parseValue(input, parameter.type === 'Edm.Date' ? 'any' : 'string')
      type.validateValue(value)
      parameters[parameter.name] = value
    }
    catch (cause) {
      error.value = { parameter: parameter.name, message: `${parameter.label}. ${cause instanceof Error ? cause.message : String(cause)}` }
      return
    }
  }
  emit('confirm', { values: parameters, visibleParameters: visibleParameters.value })
}
</script>

<template>
  <Ui5Dialog open :title="action.label" :content-width="action.parameterGroups?.length ? '42rem' : '25rem'" @update:open="value => !value && emit('cancel')">
    <form class="sapUiContentPadding" @submit.prevent="confirm">
      <div v-if="visibleError" role="alert">
        <Ui5MessageStrip :text="visibleError" type="Error" show-icon />
      </div>
      <Ui5Form editable :layout="layout">
        <Ui5FormContainer
          v-for="group in groups"
          :key="group.key"
          :title="group.label"
          :layout-data="group.layoutData"
        >
          <Ui5FormElement v-for="parameter in group.parameters" :key="parameter.name">
            <template #label>
              <Ui5Label :text="parameter.label" :label-for="parameter.type === 'Edm.Boolean' ? undefined : `${fieldId(parameter)}-inner`" :required="isActionParameterRequired(parameter)" />
            </template>
            <Ui5DatePicker v-if="parameter.type === 'Edm.Date'" :id="fieldId(parameter)" v-model="values[parameter.name]" :aria-label="parameter.label" :required="isActionParameterRequired(parameter)" value-format="yyyy-MM-dd" width="100%" />
            <Ui5Select v-else-if="parameter.type === 'Edm.Boolean'" :id="fieldId(parameter)" v-model="values[parameter.name]" :items="booleans" :aria-label="parameter.label" :required="isActionParameterRequired(parameter)" width="100%" />
            <Ui5Input
              v-else
              :id="fieldId(parameter)"
              v-model:value="values[parameter.name]"
              :aria-label="parameter.label"
              :required="isActionParameterRequired(parameter)"
              :max-length="inputMaxLength(parameter)"
              :show-value-help="valueHelpFields.has(parameter.name)"
              width="100%"
              value-live-update
              @value-help-request="openValueHelp(parameter.name)"
              @submit="confirm"
            />
          </Ui5FormElement>
        </Ui5FormContainer>
      </Ui5Form>
    </form>
    <template #beginButton>
      <Ui5Button :text="action.label" type="Emphasized" @press="confirm" />
    </template>
    <template #endButton>
      <Ui5Button :text="messages.cancel" @press="emit('cancel')" />
    </template>
  </Ui5Dialog>
  <Ui5MdcValueHelp
    v-if="valueHelp"
    v-model:open="valueHelpOpen"
    :title="valueHelp.title"
    :field="valueHelp.field"
    :context="context"
    :delegate="valueHelpDelegate"
    :selected-keys="selectedValueHelpKeys"
    @select="selectValueHelp"
  />
</template>
