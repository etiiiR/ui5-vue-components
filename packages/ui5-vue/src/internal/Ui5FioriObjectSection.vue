<script setup lang="ts">
import type { ODataObjectPageAction } from '@ui5-vue/odata/controlMetadata'
import type { ODataDraftEditor } from '@ui5-vue/odata/draftEditor'
import type { ODataContext, ODataModel } from '@ui5-vue/odata/model'
import type { Ui5FioriObjectSubSection } from '../ui5FioriFloorplans'
import type { ODataTableVariantCollection } from '../ui5ODataTableVariants'
import { computed } from 'vue'
import Ui5MacroTable from '../Ui5MacroTable.vue'
import Ui5MetadataForm from '../Ui5MetadataForm.vue'

const props = withDefaults(defineProps<{
  section: Ui5FioriObjectSubSection
  model?: ODataModel
  context?: ODataContext
  editor?: ODataDraftEditor
  editing: boolean
  showTitle?: boolean
  variantManagement?: boolean
}>(), { showTitle: true, variantManagement: true })
const emit = defineEmits<{ error: [error: unknown], open: [context: ODataContext], tableActionExecuted: [action: ODataObjectPageAction, context: ODataContext, result: unknown] }>()
const variants = defineModel<ODataTableVariantCollection>('variants')
const variantKey = defineModel<string>('variantKey')
const showVariants = computed(() => props.section.table?.variantManagement ?? props.variantManagement)
const metadata = computed(() => {
  const request = props.section.metadata
  return request && props.context && request.context !== props.context ? { ...request, context: props.context } : request
})
</script>

<template>
  <Ui5MacroTable
    v-if="section.table && metadata && model"
    v-bind="section.table"
    v-model:variant-key="variantKey"
    :metadata="metadata"
    :model="model"
    :draft="editor?.session"
    :variant-management="showVariants"
    :variants="showVariants ? variants : undefined"
    @update:variants="variants = $event"
    @action-executed="(action, context, result) => emit('tableActionExecuted', action, context, result)"
    @open="emit('open', $event)"
    @error="emit('error', $event)"
  />
  <Ui5MetadataForm
    v-else-if="metadata || section.form?.fields"
    v-bind="section.form"
    :metadata="metadata"
    :legend="section.form?.legend ?? (showTitle ? section.title : undefined)"
    :context="context"
    :draft="editor?.session"
    :display="!editing"
    @error="emit('error', $event)"
  />
</template>
