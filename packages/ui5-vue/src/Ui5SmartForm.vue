<script setup lang="ts">
import type { Ui5SmartFieldIssue } from './ui5SmartField'
import type { Ui5SmartFormProps } from './ui5SmartForm'
import { useODataControlMetadata } from '@ui5-vue/odata/controlMetadata'
import { computed, shallowRef, useId, useTemplateRef, watch } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5Form from './Ui5Form.vue'
import Ui5FormContainer from './Ui5FormContainer.vue'
import Ui5FormElement from './Ui5FormElement.vue'
import Ui5Label from './Ui5Label.vue'
import { getUi5SmartFieldControl, isUi5SmartFieldEditable, isUi5SmartFieldVisible, resolveUi5SmartFieldMetadata } from './ui5SmartField'
import Ui5SmartField from './Ui5SmartField.vue'
import Ui5Title from './Ui5Title.vue'
import Ui5Toolbar from './Ui5Toolbar.vue'
import Ui5ToolbarSpacer from './Ui5ToolbarSpacer.vue'

const props = withDefaults(defineProps<Ui5SmartFormProps>(), { groups: () => [] })
const emit = defineEmits<{
  'update:editable': [editable: boolean]
  'editToggled': [editable: boolean]
  'checked': [issues: Ui5SmartFieldIssue[]]
  'error': [error: unknown]
}>()
const editable = shallowRef(props.editable)
watch(() => props.editable, value => editable.value = value)
function setEditable(value: boolean) {
  if (editable.value === value)
    return
  editable.value = value
  emit('update:editable', value)
  emit('editToggled', value)
}

const paths = computed(() => [...new Set(props.groups.flatMap(group => group.elements.flatMap(element => element.fields)))])
const { fields, error } = useODataControlMetadata(() => {
  const metadata = resolveUi5SmartFieldMetadata(props)
  return metadata && { ...metadata, properties: paths.value }
})
watch(error, (value) => {
  if (value != null)
    emit('error', value)
})
const descriptors = computed(() => new Map(fields.value.map(field => [field.path, field])))
const groups = computed(() => props.groups.flatMap((group) => {
  const elements = group.elements.flatMap((element, index) => {
    const fields = element.fields.flatMap((path) => {
      const field = descriptors.value.get(path)
      return field && isUi5SmartFieldVisible(field, props.context) ? [field] : []
    })
    return fields.length ? [{ ...element, index, fields }] : []
  })
  return elements.length ? [{ ...group, elements }] : []
}))
const id = useId()
function editorId(group: string, element: number, field: number) {
  return `${id}-${encodeURIComponent(group)}-${element}-${field}`
}

const editors = useTemplateRef<InstanceType<typeof Ui5SmartField>[]>('editors')
async function check() {
  const issues = (await Promise.all((editors.value ?? []).map(editor => editor.check()))).flat()
  const unique = [...new Map(issues.map(issue => [issue.property, issue])).values()]
  emit('checked', unique)
  return unique
}
defineExpose({ check, setEditable, getEditable: () => editable.value })
</script>

<template>
  <Ui5Form :title="title" :layout="layout" :editable="editable">
    <template v-if="editTogglable || checkButton || $slots.toolbar" #toolbar>
      <Ui5Toolbar>
        <Ui5Title v-if="title" :text="title" />
        <Ui5ToolbarSpacer />
        <slot name="toolbar" :editable="editable" :check="check" :set-editable="setEditable" />
        <Ui5Button v-if="checkButton && editable" text="Check" @press="check" />
        <Ui5Button v-if="editTogglable" :text="editable ? 'Done' : 'Edit'" @press="setEditable(!editable)" />
      </Ui5Toolbar>
    </template>
    <Ui5FormContainer v-for="group in groups" :key="group.key" :title="group.title" :layout-data="group.layoutData">
      <Ui5FormElement v-for="element in group.elements" :key="element.index" :layout-data="element.layoutData">
        <template #label>
          <Ui5Label
            :text="element.label ?? element.fields[0]?.label"
            :label-for="editable && element.fields[0] && isUi5SmartFieldEditable(element.fields[0], context)
              ? `${editorId(group.key, element.index, 0)}-${element.fields[0].edmType === 'Edm.Boolean' && !element.fields[0].valueList ? 'CB' : 'inner'}`
              : undefined"
            :required="editable && element.fields.some(field => isUi5SmartFieldEditable(field, context) && (field.required || getUi5SmartFieldControl(field, context) === 7))"
          />
        </template>
        <template #default="{ labelId }">
          <Ui5SmartField
            v-for="(field, index) in element.fields"
            :id="editorId(group.key, element.index, index)"
            :key="field.key"
            ref="editors"
            :context="context"
            :model="model"
            :entity-set="entitySet"
            :property="field.path"
            :field="field"
            :editable="editable"
            :label-id="index === 0 ? labelId : undefined"
            :show-label="false"
            @error="emit('error', $event)"
          />
        </template>
      </Ui5FormElement>
    </Ui5FormContainer>
  </Ui5Form>
</template>
