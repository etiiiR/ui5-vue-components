<script setup lang="ts">
import type { Ui5InteractiveDonutChartProps, Ui5InteractiveDonutChartSegment, Ui5MicroChartSelection } from './ui5MicroChart'
import Ui5InteractiveMicroChart from './internal/Ui5InteractiveMicroChart.vue'

const props = withDefaults(defineProps<Ui5InteractiveDonutChartProps>(), { selectionEnabled: true })
const emit = defineEmits<{
  'update:selectedKeys': [keys: string[]]
  'selectionChanged': [event: Ui5MicroChartSelection<Ui5InteractiveDonutChartSegment> & { segment: Ui5InteractiveDonutChartSegment, selectedSegments: Ui5InteractiveDonutChartSegment[] }]
}>()

function change(event: Ui5MicroChartSelection<Ui5InteractiveDonutChartSegment>) {
  emit('update:selectedKeys', event.selectedKeys)
  emit('selectionChanged', { ...event, segment: event.item, selectedSegments: event.selectedItems })
}
</script>

<template>
  <Ui5InteractiveMicroChart
    :config="props" :items="props.segments" kind="donut" :limit="props.displayedSegments ?? 3" :filled="props.filled"
    @change="change"
  />
</template>
