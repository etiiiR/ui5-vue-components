<script setup lang="ts">
import type { Ui5P13nChangeEvent, Ui5P13nPanelItem } from './ui5P13nPanels'
import Ui5P13nQueryPanel from './Ui5P13nQueryPanel.vue'

/** sap.m.p13n.GroupPanel (SAPUI5 1.153): the QueryPanel with group criteria (key and remove button). `items` is the P13n data (name, label, grouped, showIfGrouped). */
defineOptions({ inheritAttrs: true })
defineProps<{ id?: string, items?: Ui5P13nPanelItem[], queryLimit?: number }>()
const emit = defineEmits<{ 'change': [event: Ui5P13nChangeEvent], 'update:items': [items: Ui5P13nPanelItem[]] }>()
</script>

<template>
  <Ui5P13nQueryPanel v-bind="$props" kind="group" @change="emit('change', $event)" @update:items="emit('update:items', $event)" />
</template>
