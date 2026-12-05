<script setup lang="ts">
import type { Ui5PlanningCalendarLegendProps } from './ui5PlanningCalendarLegend'
import Ui5PlanningCalendarLegend from './Ui5PlanningCalendarLegend.vue'

/**
 * sap.f.PlanningCalendarInCardLegend (SAPUI5 1.153): a PlanningCalendarLegend without the group headers that shows
 * `visibleLegendItemsCount` items and a "More (n)" item for the rest. All other props are those of Ui5PlanningCalendarLegend.
 */
defineOptions({ inheritAttrs: true })
defineProps<Ui5PlanningCalendarLegendProps>()
</script>

<template>
  <Ui5PlanningCalendarLegend v-bind="$props" items-header="" appointment-items-header="" />
</template>
