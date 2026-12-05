<script setup lang="ts">
import type { ODataControlDescriptor } from '@ui5-vue/odata/controlMetadata'
import type { ODataContext } from '@ui5-vue/odata/model'
import type { Ui5MetadataFormProps } from './ui5MetadataForm'
import { useODataControlMetadata } from '@ui5-vue/odata/controlMetadata'
import { computed, useId, watch } from 'vue'
import Ui5Form from './Ui5Form.vue'
import Ui5FormContainer from './Ui5FormContainer.vue'
import Ui5FormElement from './Ui5FormElement.vue'
import Ui5Label from './Ui5Label.vue'
import Ui5MacroField from './Ui5MacroField.vue'

const props = withDefaults(defineProps<Ui5MetadataFormProps>(), { autoValueHelp: true })

const emit = defineEmits<{
  valueHelpRequest: [field: ODataControlDescriptor, context: ODataContext | undefined]
  error: [error: unknown]
}>()
const context = computed(() => props.context ?? (!props.draft && props.metadata?.path === '' ? props.metadata.context : undefined))
const { fields, diagnostics, loading, error } = useODataControlMetadata(
  () => {
    const metadata = props.metadata
    if (!metadata || metadata.context || metadata.path.startsWith('/'))
      return metadata
    return { ...metadata, context: context.value ?? props.draft?.context.value }
  },
  () => ({ fields: props.fields, defaults: props.defaults, overrides: props.overrides }),
)
watch(error, (value) => {
  if (value !== undefined)
    emit('error', value)
})
const fieldId = useId()
const editorId = (field: ODataControlDescriptor) => `${fieldId}-${encodeURIComponent(field.key)}`

function isFieldVisible(field: ODataControlDescriptor) {
  const entity = context.value ?? props.draft?.context.value
  const fieldControl = field.fieldControlPath ? entity?.getProperty(field.fieldControlPath) : undefined
  return !field.hidden && !(fieldControl != null && Number(fieldControl) === 0)
    && (!field.hiddenPath || entity?.getProperty(field.hiddenPath) !== true)
}
const formGroups = computed(() => {
  if (!props.groups?.length)
    return [{ key: '__default', fields: fields.value, title: undefined, layoutData: undefined }]
  const remaining = new Map(fields.value.map(field => [field.key, field]))
  const groups = props.groups.map(group => ({
    ...group,
    key: `group:${group.key}`,
    fields: group.fields.flatMap((key) => {
      const field = remaining.get(key)
      remaining.delete(key)
      return field ? [field] : []
    }),
  }))
  if (remaining.size)
    groups.push({ key: '__default', fields: [...remaining.values()], title: undefined, layoutData: undefined })
  return groups
})
</script>

<template>
  <Ui5Form class="ui5-metadata-form" :title="legend" :layout="layout" :editable="!readonly && !display">
    <slot :fields="fields" :context="context ?? draft?.context.value" :diagnostics="diagnostics" :loading="loading">
      <Ui5FormContainer v-for="group in formGroups" :key="group.key" :title="group.title" :layout-data="group.layoutData">
        <template v-for="field in group.fields" :key="field.key">
          <Ui5FormElement v-if="isFieldVisible(field)" :layout-data="fieldLayout?.[field.key]">
            <template v-if="!$slots.field && field.label" #label>
              <Ui5Label :text="field.label" :label-for="display ? undefined : editorId(field)" :required="!readonly && !display && field.required" />
            </template>
            <template #default="{ labelId }">
              <Ui5MacroField
                :id="editorId(field)"
                :field="field"
                :hide-label="!$slots.field"
                :label-id="labelId"
                :context="context"
                :draft="draft"
                :readonly="readonly"
                :display="display"
                :auto-value-help="autoValueHelp"
                @value-help-request="(item, entity) => emit('valueHelpRequest', item, entity)"
                @error="emit('error', $event)"
              >
                <template v-if="$slots.field" #default="scope">
                  <slot name="field" v-bind="scope" />
                </template>
              </Ui5MacroField>
            </template>
          </Ui5FormElement>
        </template>
      </Ui5FormContainer>
    </slot>
  </Ui5Form>
</template>

<style scoped>
.ui5-metadata-form :deep(.ui5-metadata-field) {
  flex: 1;
  min-width: 0;
}
</style>
