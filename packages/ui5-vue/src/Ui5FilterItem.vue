<script setup lang="ts">
import type { Ui5FilterItemProps } from './ui5FilterBar'

/**
 * sap.ui.comp.filterbar.FilterItem (SAPUI5 1.153): a filter of the basic group of a FilterBar. Its default slot is the
 * control aggregation. The FilterBar handles it as a FilterGroupItem of the internal group (FilterBar#addFilterItem).
 * @deprecated Since 1.48: use Ui5FilterGroupItem.
 */
withDefaults(defineProps<Ui5FilterItemProps>(), {
  id: undefined,
  label: null,
  mandatory: false,
  visible: true,
  labelTooltip: null,
  controlTooltip: null,
  partOfCurrentVariant: true,
  visibleInFilterBar: true,
  hiddenFilter: false,
  entitySetName: null,
  entityTypeName: null,
})
defineSlots<{ default?: () => unknown }>()
</script>

<template>
  <template v-if="false" />
</template>
