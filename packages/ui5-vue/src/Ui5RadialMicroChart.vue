<script setup lang="ts">
import type { Ui5RadialMicroChartProps } from './ui5MicroChart'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed } from 'vue'
import Ui5MicroChartGraphic from './internal/Ui5MicroChartGraphic.vue'
import { radialMicroChart } from './internal/ui5MicroChartScenes'

const props = withDefaults(defineProps<Ui5RadialMicroChartProps>(), { showPercentageSymbol: true })
const locale = useUi5LocaleLanguage()
const scene = computed(() => radialMicroChart(props, locale.value))
</script>

<template>
  <Ui5MicroChartGraphic :config="props" :scene="scene" variant="radial" :align="props.alignContent" />
</template>
