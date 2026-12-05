<script setup lang="ts">
import type { Ui5HarveyBallMicroChartProps } from './ui5MicroChart'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed } from 'vue'
import Ui5MicroChartGraphic from './internal/Ui5MicroChartGraphic.vue'
import { harveyBallMicroChart } from './internal/ui5MicroChartScenes'

const props = withDefaults(defineProps<Ui5HarveyBallMicroChartProps>(), { showTotal: true, showFractions: true })
const locale = useUi5LocaleLanguage()
const scene = computed(() => harveyBallMicroChart(props, locale.value))
</script>

<template>
  <Ui5MicroChartGraphic :config="props" :scene="scene" variant="harvey-ball" :align="props.alignContent" :narrow="props.xsWidth" />
</template>
