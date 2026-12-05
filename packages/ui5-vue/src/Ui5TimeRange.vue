<script setup lang="ts">
import type { Ui5TimeRangeProps } from './ui5RecurrenceRule'

/** sap.ui.unified.TimeRange (SAPUI5 1.153): a data element with a start and end time string. */
withDefaults(defineProps<Ui5TimeRangeProps>(), { start: null, end: null, valueFormat: 'hh:mm' })
</script>

<template>
  <template v-if="false" />
</template>
