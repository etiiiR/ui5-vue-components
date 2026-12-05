<script setup lang="ts">
import type { Ui5FilterGroupItemProps } from './ui5FilterBar'

/**
 * sap.ui.comp.filterbar.FilterGroupItem (SAPUI5 1.153): a filter of a FilterBar. Its default slot is the control
 * aggregation (the filter field). Like the SAPUI5 element it renders nothing itself: the FilterBar renders the label
 * and the control. visibleInFilterBar defaults to false (FilterGroupItem#init).
 */
withDefaults(defineProps<Ui5FilterGroupItemProps>(), {
  id: undefined,
  label: null,
  mandatory: false,
  visible: true,
  labelTooltip: null,
  controlTooltip: null,
  partOfCurrentVariant: true,
  visibleInFilterBar: false,
  hiddenFilter: false,
  entitySetName: null,
  entityTypeName: null,
  groupTitle: null,
  visibleInAdvancedArea: undefined,
})
defineSlots<{ default?: () => unknown }>()
</script>

<template>
  <template v-if="false" />
</template>
