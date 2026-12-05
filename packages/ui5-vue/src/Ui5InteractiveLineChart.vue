<script setup lang="ts">
import type { Ui5InteractiveLineChartPoint, Ui5InteractiveLineChartProps, Ui5MicroChartSelection } from './ui5MicroChart'
import Ui5InteractiveMicroChart from './internal/Ui5InteractiveMicroChart.vue'

const props = withDefaults(defineProps<Ui5InteractiveLineChartProps>(), { selectionEnabled: true })
const emit = defineEmits<{
  'update:selectedKeys': [keys: string[]]
  'selectionChanged': [event: Ui5MicroChartSelection<Ui5InteractiveLineChartPoint> & { point: Ui5InteractiveLineChartPoint, selectedPoints: Ui5InteractiveLineChartPoint[] }]
}>()

function change(event: Ui5MicroChartSelection<Ui5InteractiveLineChartPoint>) {
  emit('update:selectedKeys', event.selectedKeys)
  emit('selectionChanged', { ...event, point: event.item, selectedPoints: event.selectedItems })
}
</script>

<template>
  <Ui5InteractiveMicroChart
    :config="props" :items="props.points" kind="line" :limit="props.displayedPoints ?? 6" :preceding-point="props.precedingPoint" :succeeding-point="props.succeedingPoint"
    @change="change"
  />
</template>
