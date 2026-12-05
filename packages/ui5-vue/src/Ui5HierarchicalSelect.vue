<script setup lang="ts">
import type { Ui5HierarchicalSelectItem } from './ui5HierarchicalSelect'
import { computed } from 'vue'
import { ui5HierarchicalSelectItems } from './ui5HierarchicalSelect'
import Ui5Select from './Ui5Select.vue'

/**
 * sap.uxap.HierarchicalSelect (SAPUI5 1.153 HierarchicalSelectRenderer): a sap.m.Select with the
 * sapUxAPHierarchicalSelect class whose picker items are marked first or second level (the "secondLevel" custom data);
 * upperCase renders the field and the first-level picker items in upper case.
 */
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  items?: Ui5HierarchicalSelectItem[]
  upperCase?: boolean
}>(), { items: () => [], upperCase: false })

const levelItems = computed(() => ui5HierarchicalSelectItems(props.items))
/** HierarchicalSelect#onsapup / onsappageup / onsappagedown / onsaphome / onsapend stop the event at the select. */
function onKeydown(event: KeyboardEvent) {
  if (['ArrowUp', 'PageUp', 'PageDown', 'Home', 'End'].includes(event.key))
    event.stopPropagation()
}
</script>

<template>
  <Ui5Select
    v-bind="$attrs"
    :items="levelItems"
    class="sapUxAPHierarchicalSelect"
    :class="{ sapUxAPHierarchicalSelectUpperCase: upperCase }"
    :picker-class="upperCase ? 'sapMSltPickerFirstLevelUpperCase' : undefined"
    @keydown="onKeydown"
  />
</template>
