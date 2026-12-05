<script setup lang="ts">
import type { Ui5BulletMicroChartProps } from './ui5MicroChart'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed } from 'vue'
import Ui5MicroChartGraphic from './internal/Ui5MicroChartGraphic.vue'
import { bulletMicroChart } from './internal/ui5MicroChartScenes'

const props = withDefaults(defineProps<Ui5BulletMicroChartProps>(), { showActualValue: true, showDeltaValue: true, showTargetValue: true, showThresholds: true })
const locale = useUi5LocaleLanguage()
const scene = computed(() => bulletMicroChart(props, locale.value))
</script>

<template>
  <Ui5MicroChartGraphic :config="props" :scene="scene" variant="bullet" />
</template>
