<script setup lang="ts">
import type { Ui5ComparisonMicroChartProps } from './ui5MicroChart'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed } from 'vue'
import Ui5MicroChartGraphic from './internal/Ui5MicroChartGraphic.vue'
import { comparisonMicroChart } from './internal/ui5MicroChartScenes'

const props = defineProps<Ui5ComparisonMicroChartProps>()
const locale = useUi5LocaleLanguage()
const scene = computed(() => comparisonMicroChart(props, locale.value))
</script>

<template>
  <Ui5MicroChartGraphic :config="props" :scene="scene" variant="comparison" :responsive="props.view === 'Responsive'" :shrinkable="props.shrinkable" />
</template>
