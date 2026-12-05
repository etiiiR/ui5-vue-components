<script setup lang="ts">
import type { Ui5ButtonEvent } from './ui5Button'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5ListItemActionInfo, Ui5ListItemActionProperty, Ui5ListItemActionProps, Ui5ListItemActionPublicApi, Ui5ListItemActionType } from './ui5ListItemAction'
import { computed, getCurrentInstance, reactive, useId, watch } from 'vue'
import Ui5Button from './Ui5Button.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { ui5ListItemActionMetadata } from './ui5ListItemActionMetadata'
import { getListItemBaseMessage } from './ui5ListItemBaseApi'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5ListItemActionProps>(), {
  id: undefined,
  icon: '',
  text: '',
  visible: true,
  type: 'Custom',
})
const emit = defineEmits<{
  'update:icon': [value: string]
  'update:text': [value: string]
  'update:visible': [value: boolean]
  'update:type': [value: Ui5ListItemActionType]
  'actionPress': [event: Ui5ButtonEvent]
}>()

const generatedId = useId()
const values = reactive({ ...props })
watch(() => ({ ...props }), next => Object.assign(values, next))
const id = computed(() => values.id || `ui5-list-item-action-${generatedId}`)
const isEffective = computed(() => values.type !== 'Navigation')
const locale = typeof navigator === 'undefined' ? 'en' : navigator.language
const actionInfo = computed((): Ui5ListItemActionInfo => {
  if (values.type === 'Edit')
    return { icon: 'sap-icon://edit', text: getListItemBaseMessage(locale, 'LIST_ITEM_EDIT'), shortcut: 'Ctrl+E' }
  if (values.type === 'Delete')
    return { icon: 'sap-icon://decline', text: getListItemBaseMessage(locale, 'LIST_ITEM_DELETE'), shortcut: 'Delete' }
  return { icon: values.icon, text: values.text }
})

let api!: Ui5ListItemActionPublicApi
function getProperty(name: Ui5ListItemActionProperty): string | boolean {
  return values[name]
}
function setProperty(name: Ui5ListItemActionProperty, value: string | boolean) {
  Object.assign(values, { [name]: value })
  emit(`update:${name}` as never, value as never)
  return api
}

api = {
  getId: () => id.value,
  getMetadata: () => ui5ListItemActionMetadata as Ui5ManagedObjectMetadata,
  isA: name => ui5ListItemActionMetadata.isA(name),
  toString: () => `Element sap.m.ListItemAction#${id.value}`,
  getProperty,
  setProperty,
  getIcon: () => values.icon,
  setIcon: value => setProperty('icon', value),
  getText: () => values.text,
  setText: value => setProperty('text', value),
  getVisible: () => values.visible,
  setVisible: value => setProperty('visible', value),
  getType: () => values.type,
  setType: value => setProperty('type', value),
  getActionInfo: () => actionInfo.value,
  isEffective: () => isEffective.value,
}
defineExpose(withUi5ControlBase(api, ui5ListItemActionMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <Ui5Button
    v-if="visible && isEffective"
    :id="`${id}-${type.toLowerCase()}`"
    class="sapMLIAction"
    :icon="actionInfo.icon"
    :tooltip="actionInfo.text"
    type="Transparent"
    :aria-label="actionInfo.text"
    @press="emit('actionPress', $event)"
  />
</template>
