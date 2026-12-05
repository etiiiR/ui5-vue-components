<script setup lang="ts">
import type { Ui5AreaMicroChartProps } from './ui5MicroChart'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed } from 'vue'
import Ui5MicroChartGraphic from './internal/Ui5MicroChartGraphic.vue'
import { areaMicroChart } from './internal/ui5MicroChartScenes'

const props = withDefaults(defineProps<Ui5AreaMicroChartProps>(), { showLabel: true })
const locale = useUi5LocaleLanguage()
const scene = computed(() => areaMicroChart(props, locale.value))
</script>

<template>
  <Ui5MicroChartGraphic :config="props" :scene="scene" variant="area" />
</template>
