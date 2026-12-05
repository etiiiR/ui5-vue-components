<script setup lang="ts">
import type { Ui5UploadSetwithTableActionPlaceholderType } from './ui5UploadSetwithTable'
import { inject } from 'vue'
import { ui5UploadSetwithTableKey } from './ui5UploadSetwithTable'

/**
 * sap.m.upload.ActionsPlaceholder: where an UploadSetwithTable plugin puts an action (the upload button or the cloud file
 * picker button), for example in the table's header toolbar. Like SAPUI5 it renders only the action itself.
 */
const props = withDefaults(defineProps<{ id?: string, placeholderFor?: Ui5UploadSetwithTableActionPlaceholderType }>(), { id: undefined, placeholderFor: 'UploadButtonPlaceholder' })
const plugin = inject(ui5UploadSetwithTableKey, null)
function renderAction() {
  return plugin?.renderAction(props.placeholderFor) ?? null
}
defineExpose({ getId: () => props.id, getPlaceholderFor: () => props.placeholderFor })
</script>

<template>
  <component :is="renderAction()" />
</template>
