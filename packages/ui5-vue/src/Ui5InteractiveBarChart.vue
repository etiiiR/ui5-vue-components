<script setup lang="ts">
import type { Ui5InteractiveBarChartBar, Ui5InteractiveBarChartProps, Ui5MicroChartSelection } from './ui5MicroChart'
import Ui5InteractiveMicroChart from './internal/Ui5InteractiveMicroChart.vue'

const props = withDefaults(defineProps<Ui5InteractiveBarChartProps>(), { selectionEnabled: true })
const emit = defineEmits<{
  'update:selectedKeys': [keys: string[]]
  'selectionChanged': [event: Ui5MicroChartSelection<Ui5InteractiveBarChartBar> & { bar: Ui5InteractiveBarChartBar, selectedBars: Ui5InteractiveBarChartBar[] }]
}>()

function change(event: Ui5MicroChartSelection<Ui5InteractiveBarChartBar>) {
  emit('update:selectedKeys', event.selectedKeys)
  emit('selectionChanged', { ...event, bar: event.item, selectedBars: event.selectedItems })
}
</script>

<template>
  <Ui5InteractiveMicroChart
    :config="props" :items="props.bars" kind="bar" :limit="props.displayedBars ?? 3" :label-width="props.labelWidth" :min="props.min" :max="props.max"
    @change="change"
  />
</template>
