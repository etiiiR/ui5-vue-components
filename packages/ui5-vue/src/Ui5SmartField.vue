<script setup lang="ts">
import type { ODataControlDescriptor } from '@ui5-vue/odata/controlMetadata'
import type { ODataContext } from '@ui5-vue/odata/model'
import type { Ui5SmartFieldIssue, Ui5SmartFieldProps } from './ui5SmartField'
import { useODataControlMetadata } from '@ui5-vue/odata/controlMetadata'
import { computed, useTemplateRef, watch } from 'vue'
import Ui5MacroField from './Ui5MacroField.vue'
import { isUi5SmartFieldEditable, isUi5SmartFieldVisible, resolveUi5SmartFieldMetadata } from './ui5SmartField'

const props = withDefaults(defineProps<Ui5SmartFieldProps>(), {
  editable: true,
  contextEditable: true,
  enabled: true,
  showLabel: true,
  showValueHelp: true,
  uomVisible: true,
  uomEditable: true,
})
const emit = defineEmits<{
  initialise: [field: ODataControlDescriptor]
  valueHelpRequest: [field: ODataControlDescriptor, context: ODataContext | undefined]
  error: [error: unknown]
}>()
const metadata = computed(() => resolveUi5SmartFieldMetadata(props))
const { fields, error, loading } = useODataControlMetadata(
  () => metadata.value && { ...metadata.value, properties: [props.property] },
  () => props.field ? { fields: [props.field] } : {},
)
const descriptor = computed(() => fields.value[0])
const field = computed(() => {
  const value = descriptor.value
  return value && {
    ...value,
    label: props.textLabel ?? value.label,
    valueList: props.showValueHelp ? value.valueList : undefined,
  }
})
const visible = computed(() => field.value && isUi5SmartFieldVisible(field.value, props.context))
const editable = computed(() => props.editable && props.contextEditable && !!field.value
  && isUi5SmartFieldEditable(field.value, props.context))
const unitPath = computed(() => props.uomVisible ? field.value?.unitPath : undefined)
const amount = useTemplateRef<InstanceType<typeof Ui5MacroField>>('amount')
const unit = useTemplateRef<InstanceType<typeof Ui5MacroField>>('unit')

watch(descriptor, (value) => {
  if (value)
    emit('initialise', value)
}, { immediate: true })
watch(error, (value) => {
  if (value != null)
    emit('error', value)
})

async function check(): Promise<Ui5SmartFieldIssue[]> {
  const paths = [props.property, unitPath.value]
  const messages = await Promise.all([amount.value?.check(), unit.value?.check()])
  return messages.flatMap((message, index) => {
    const property = paths[index]
    return property && message ? [{ property, message }] : []
  })
}
defineExpose({ check })
</script>

<template>
  <div v-if="field && visible" class="ui5-smart-field">
    <Ui5MacroField
      :id="id"
      ref="amount"
      :label-id="labelId"
      :hide-label="!showLabel"
      :field="field"
      :context="context"
      :model="model"
      :display="!editable"
      :enabled="enabled"
      metadata-editor
      @value-help-request="(item, entity) => emit('valueHelpRequest', item, entity)"
      @error="emit('error', $event)"
    />
    <Ui5MacroField
      v-if="unitPath && metadata"
      ref="unit"
      hide-label
      :metadata="metadata"
      :property="unitPath"
      :context="context"
      :model="model"
      :display="!editable || !uomEditable"
      :enabled="enabled"
      @value-help-request="(item, entity) => emit('valueHelpRequest', item, entity)"
      @error="emit('error', $event)"
    />
  </div>
  <slot v-else-if="!field" name="unavailable" :loading="loading" :error="error" />
</template>

<style scoped>
.ui5-smart-field {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: 0.5rem;
  min-width: 0;
}
</style>
