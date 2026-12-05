<script setup lang="ts">
import type { ODataControlDescriptor, ODataControlMetadataRequest } from '@ui5-vue/odata/controlMetadata'
import type { ODataContext, ODataModel } from '@ui5-vue/odata/model'
import type { ODataDraftSession } from '@ui5-vue/odata/v4'
import { useODataControlMetadata } from '@ui5-vue/odata/controlMetadata'
import { requestODataControlValueHelpPage, resolveODataControlValueHelp } from '@ui5-vue/odata/controlValueHelp'
import { computed, ref, useSlots, useTemplateRef, watch } from 'vue'
import Ui5MdcField from './Ui5MdcField.vue'
import Ui5MdcValueHelp from './Ui5MdcValueHelp.vue'

const props = withDefaults(defineProps<{
  field?: ODataControlDescriptor
  metadata?: ODataControlMetadataRequest
  property?: string
  model?: ODataModel
  context?: ODataContext
  draft?: ODataDraftSession
  display?: boolean
  readonly?: boolean
  id?: string
  hideLabel?: boolean
  labelId?: string
  modelValue?: unknown
  autoValueHelp?: boolean
  enabled?: boolean
  metadataEditor?: boolean
}>(), { autoValueHelp: true, enabled: true })
const emit = defineEmits<{
  'update:modelValue': [value: unknown]
  'valueHelpRequest': [field: ODataControlDescriptor, context: ODataContext | undefined]
  'error': [error: unknown]
}>()
const entity = computed(() => props.context ?? props.draft?.context.value ?? props.metadata?.context)
const { fields, error, loading } = useODataControlMetadata(
  () => {
    const { metadata, property } = props
    if (!metadata || !property)
      return
    const context = metadata.context ?? (metadata.path.startsWith('/') ? undefined : entity.value)
    return { ...metadata, context, properties: [property] }
  },
  () => props.field ? { fields: [props.field] } : {},
)
const field = computed(() => fields.value[0])
const editor = useTemplateRef<InstanceType<typeof Ui5MdcField>>('editor')
const slots = useSlots()
const open = ref(false)
const valueHelpModel = computed(() => entity.value?.getModel() ?? props.model)
const valueHelpConfig = computed(() => field.value && resolveODataControlValueHelp(field.value))
const valueHelp = {
  fetchPage: async ({ query, context, signal }: { query: string, context?: ODataContext, signal: AbortSignal }) => {
    const model = valueHelpModel.value
    return model && field.value ? requestODataControlValueHelpPage(model, field.value, { query, context, signal }) : { options: [] }
  },
}
watch([entity, () => entity.value?.getPath(), field, valueHelpModel], () => {
  open.value = false
})

function requestValueHelp(field: ODataControlDescriptor, context: ODataContext | undefined) {
  emit('valueHelpRequest', field, context)
  if (props.autoValueHelp !== false && !slots.valueHelp && valueHelpConfig.value && valueHelpModel.value)
    open.value = true
}

async function selectValue(values: unknown[], commit: (value: unknown) => Promise<void>) {
  if (values.length)
    await commit(values[0])
}
watch(error, (value) => {
  if (value !== undefined)
    emit('error', value)
})
defineExpose({ check: () => editor.value?.check() })
</script>

<template>
  <Ui5MdcField
    v-if="field"
    :id="id"
    ref="editor"
    :field="field"
    :context="entity"
    :draft="draft"
    :display="display"
    :readonly="readonly"
    :hide-label="hideLabel"
    :label-id="labelId"
    :model-value="modelValue"
    :enabled="enabled"
    :metadata-editor="metadataEditor"
    @update:model-value="emit('update:modelValue', $event)"
    @value-help-request="requestValueHelp"
    @error="emit('error', $event)"
  >
    <template v-if="$slots.default" #default="scope">
      <slot v-bind="scope" />
    </template>
    <template v-if="$slots.display" #display="scope">
      <slot name="display" v-bind="scope" />
    </template>
    <template v-if="$slots.edit" #edit="scope">
      <slot name="edit" v-bind="scope" />
    </template>
    <template #valueHelp="scope">
      <slot name="valueHelp" v-bind="scope">
        <Ui5MdcValueHelp
          v-if="valueHelpConfig && autoValueHelp !== false"
          v-model:open="open"
          :title="valueHelpConfig.labelText"
          :context="entity"
          :field="field"
          :delegate="valueHelp"
          :selected-keys="scope.value == null ? [] : [String(scope.value)]"
          @select="selectValue($event, scope.commit)"
          @error="emit('error', $event)"
        />
      </slot>
    </template>
  </Ui5MdcField>
  <slot v-else name="unavailable" :loading="loading" :error="error" />
</template>
