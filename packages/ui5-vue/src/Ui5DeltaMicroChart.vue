<script setup lang="ts">
import type { Ui5DeltaMicroChartProps } from './ui5MicroChart'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed } from 'vue'
import Ui5MicroChartGraphic from './internal/Ui5MicroChartGraphic.vue'
import { deltaMicroChart } from './internal/ui5MicroChartScenes'

const props = defineProps<Ui5DeltaMicroChartProps>()
const locale = useUi5LocaleLanguage()
const scene = computed(() => deltaMicroChart(props, locale.value))
</script>

<template>
  <Ui5MicroChartGraphic :config="props" :scene="scene" variant="delta" :responsive="props.view === 'Responsive'" />
</template>
