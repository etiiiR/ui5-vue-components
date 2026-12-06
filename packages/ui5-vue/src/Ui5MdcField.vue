<script setup lang="ts">
import type { ODataControlDescriptor } from '@ui5-vue/odata/controlMetadata'
import type { ODataContext, ODataPropertyBinding } from '@ui5-vue/odata/model'
import type { ODataDraftFieldBinding, ODataDraftSession } from '@ui5-vue/odata/v4'
import type { Ui5MdcFieldBaseProps, Ui5MdcFieldSlotContext } from './ui5MdcField'
import { formatODataControlText } from '@ui5-vue/odata/controlMetadata'
import { ODataBatchResetError } from '@ui5-vue/odata/model'
import { computed, shallowRef, useId, watch } from 'vue'
import Ui5CheckBox from './Ui5CheckBox.vue'
import Ui5DatePicker from './Ui5DatePicker.vue'
import Ui5Input from './Ui5Input.vue'
import Ui5Label from './Ui5Label.vue'
import Ui5Text from './Ui5Text.vue'

const props = withDefaults(defineProps<Ui5MdcFieldBaseProps & {
  context?: ODataContext
  draft?: ODataDraftSession
  binding?: ODataPropertyBinding
  modelValue?: unknown
  display?: boolean
  valueHelp?: boolean
  id?: string
  hideLabel?: boolean
  labelId?: string
  enabled?: boolean
  metadataEditor?: boolean
}>(), { field: () => ({ key: '', path: '', label: '' }), valueHelp: undefined, enabled: true })
const emit = defineEmits<{
  'update:modelValue': [value: unknown]
  'valueHelpRequest': [field: ODataControlDescriptor, context: ODataContext | undefined]
  'error': [error: unknown]
}>()
defineSlots<{
  default?: (scope: Ui5MdcFieldSlotContext) => unknown
  display?: (scope: Ui5MdcFieldSlotContext) => unknown
  edit?: (scope: Ui5MdcFieldSlotContext) => unknown
  valueHelp?: (scope: Ui5MdcFieldSlotContext) => unknown
}>()

const generatedId = useId()
const id = computed(() => props.id ?? generatedId)
const ownLabel = computed(() => !props.hideLabel && props.field.label ? `${id.value}-label` : undefined)
const labelId = computed(() => props.labelId ?? ownLabel.value)
const checkboxEditor = computed(() => props.metadataEditor && props.field.edmType === 'Edm.Boolean' && !props.field.valueList)
const dateEditor = computed(() => props.metadataEditor && props.field.displayFormat === 'Date' && !props.field.valueList)
const editorId = computed(() => checkboxEditor.value ? `${id.value}-CB` : `${id.value}-inner`)
const context = computed(() => props.context ?? props.binding?.context ?? props.draft?.context.value)
const fieldControl = computed(() => {
  const value = props.field.fieldControlPath ? context.value?.getProperty(props.field.fieldControlPath) : undefined
  return value == null ? undefined : Number(value)
})
const hidden = computed(() => props.field.hidden || fieldControl.value === 0
  || (props.field.hiddenPath && context.value?.getProperty(props.field.hiddenPath) === true))
const readonly = computed(() => props.display || props.readonly || props.field.readonly || fieldControl.value === 1
  || (props.draft && props.draft.state.value !== 'editing')
  || (props.draft?.mode === 'local' && props.draft.loading.value)
  || (!props.draft && context.value?.getModel()?.version === '4.0' && context.value.getProperty('IsActiveEntity') === true))
const required = computed(() => props.field.required || fieldControl.value === 7)
const binding = shallowRef<ODataPropertyBinding>()
const draftField = shallowRef<ODataDraftFieldBinding>()
const error = shallowRef<unknown>()

watch([context, () => context.value?.getPath(), () => props.field.path, () => props.draft, () => props.binding, () => props.draft?.state.value], ([entity, , path, draft, supplied, state], _, onCleanup) => {
  binding.value = supplied
  draftField.value = undefined
  error.value = undefined
  if (!entity || supplied || (draft && state !== 'editing'))
    return
  try {
    if (draft?.acquireProperty) {
      const field = draft.acquireProperty(path, entity)
      draftField.value = field
      binding.value = field.binding
      onCleanup(field.release)
      return
    }
    const model = entity.getModel()
    const next = draft
      ? draft.bindProperty(path, { mode: 'TwoWay' }, entity)
      : model?.bindProperty(path, entity, { mode: 'TwoWay' })
    binding.value = next
    if (!draft)
      onCleanup(() => next?.destroy())
  }
  catch (cause) {
    error.value = cause
    emit('error', cause)
  }
}, { immediate: true })

const raw = computed(() => binding.value
  ? binding.value.value.value
  : context.value ? context.value.getProperty(props.field.path) : props.modelValue)
const dateValue = computed(() => {
  if (!dateEditor.value)
    return ''
  const value = binding.value?.getInternalValue() ?? raw.value
  return value instanceof Date && !Number.isNaN(value.getTime()) ? value.toISOString().slice(0, 10) : ''
})
const display = shallowRef('')
watch(() => {
  try {
    return binding.value ? binding.value.externalValue.value : raw.value
  }
  catch {
    return raw.value
  }
}, async (value, _, onCleanup) => {
  let cancelled = false
  onCleanup(() => {
    cancelled = true
  })
  try {
    const result = await value
    if (!cancelled)
      display.value = String(result ?? '')
  }
  catch {
    if (!cancelled)
      display.value = String(raw.value ?? '')
  }
}, { immediate: true })

const text = computed(() => props.field.textPath
  ? formatODataControlText(props.field, raw.value, context.value)
  : display.value)

const disabled = computed(() => !!(props.draft?.loading.value || binding.value?.typeLoading.value
  || binding.value?.typeError.value || (context.value && !binding.value) || error.value || !props.enabled))
const failure = computed(() => error.value ?? binding.value?.error.value ?? binding.value?.typeError.value)
const message = computed(() => failure.value instanceof Error
  ? failure.value.message
  : binding.value?.valueStateText.value ?? '')
const valueState = computed(() => failure.value ? 'Error' : binding.value?.valueState.value ?? 'None')
watch(() => binding.value?.sideEffectError?.value, (cause) => {
  if (cause)
    emit('error', cause)
})
const hasValueHelp = computed(() => props.valueHelp ?? !!props.field.valueList)
const maxLength = computed(() => {
  const value = Number(props.field.facets?.maxLength)
  return Number.isSafeInteger(value) && value > 0 ? value : 0
})

async function commit(value: unknown, internal = false) {
  if (readonly.value || disabled.value)
    return
  try {
    if (draftField.value) {
      await draftField.value.commit(value, props.field.sideEffects)
    }
    else if (binding.value) {
      if (internal)
        await binding.value.setInternalValue(value)
      else
        await binding.value.setExternalValue(value, props.field.sideEffects)
    }
    else {
      emit('update:modelValue', value)
    }
  }
  catch (cause) {
    if (!(cause instanceof ODataBatchResetError))
      emit('error', cause)
  }
}

function commitDate(value: string, valid: boolean) {
  return valid ? commit(value || null, true) : commit(value)
}

function requestValueHelp() {
  if (!readonly.value && !disabled.value)
    emit('valueHelpRequest', props.field, context.value)
}

async function check(): Promise<string | undefined> {
  const property = binding.value
  if (hidden.value || readonly.value || !props.enabled || !property)
    return
  await property.typeReady
  if (property !== binding.value)
    return
  if (valueState.value === 'Error')
    return message.value
  try {
    if (required.value && (raw.value == null || raw.value === ''))
      throw new Error(`${props.field.label} is required.`)
    await property.getType()?.validateValue(raw.value)
  }
  catch (cause) {
    const failure = cause instanceof Error ? cause : new Error(String(cause))
    property.validationError.value = failure
    return failure.message
  }
}

defineExpose({ check })

const fieldScope = computed<Ui5MdcFieldSlotContext>(() => ({
  id: id.value,
  field: props.field,
  context: context.value,
  value: raw.value,
  text: props.display ? text.value : display.value,
  readonly: !!readonly.value,
  disabled: disabled.value,
  required: required.value,
  message: message.value,
  commit,
  requestValueHelp,
}))
</script>

<template>
  <div v-if="!hidden" class="ui5-metadata-field" :class="{ 'ui5-metadata-field--labeled': ownLabel }">
    <slot v-bind="fieldScope">
      <Ui5Label v-if="ownLabel" :id="ownLabel" :text="field.label" :label-for="!props.display && !$slots.edit ? editorId : undefined" :required="required" />
      <slot v-if="props.display" name="display" v-bind="fieldScope">
        <Ui5Text :id="id" :aria-labelledby="labelId" :text="text" />
      </slot>
      <slot v-else name="edit" v-bind="fieldScope">
        <Ui5CheckBox
          v-if="checkboxEditor"
          :id="id"
          :aria-labelled-by="labelId ? [labelId] : []"
          :aria-label="labelId ? undefined : field.label"
          :selected="raw === true"
          :editable="!readonly"
          :enabled="!disabled"
          :required="required"
          :value-state="valueState"
          :value-state-text="message"
          @change="commit($event ? 'Yes' : 'No')"
        />
        <Ui5DatePicker
          v-else-if="dateEditor"
          :id="id"
          :aria-labelled-by="labelId ? [labelId] : []"
          :aria-label="labelId ? undefined : field.label"
          :model-value="dateValue"
          :editable="!readonly"
          :enabled="!disabled"
          :required="required"
          :value-state="valueState"
          :value-state-text="message"
          @change="commitDate"
        />
        <Ui5Input
          v-else
          :id="id"
          :aria-labelled-by="labelId ? [labelId] : []"
          :aria-label="labelId ? undefined : field.label"
          :value="display"
          :editable="!readonly"
          :enabled="enabled && (!disabled || !!readonly)"
          :required="required"
          :max-length="maxLength"
          :value-state="valueState"
          :value-state-text="message"
          :show-value-help="hasValueHelp && !readonly"
          @change="commit($event)"
          @value-help-request="requestValueHelp"
        />
      </slot>
    </slot>
    <slot name="valueHelp" v-bind="fieldScope" />
  </div>
</template>

<style scoped>
.ui5-metadata-field--labeled {
  display: grid;
  gap: 0.25rem;
}
</style>
