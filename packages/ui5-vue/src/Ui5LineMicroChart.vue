<script setup lang="ts">
import type { Ui5LineMicroChartProps } from './ui5MicroChart'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed } from 'vue'
import Ui5MicroChartGraphic from './internal/Ui5MicroChartGraphic.vue'
import { lineMicroChart } from './internal/ui5MicroChartScenes'

const props = withDefaults(defineProps<Ui5LineMicroChartProps>(), { showThresholdLine: true, showTopLabels: true, showBottomLabels: true })
const locale = useUi5LocaleLanguage()
const scene = computed(() => lineMicroChart(props, locale.value))
</script>

<template>
  <Ui5MicroChartGraphic :config="props" :scene="scene" variant="line" />
</template>
