<script setup lang="ts">
import type { MicroChartMark } from './ui5MicroChartGeometry'

defineProps<{ marks: readonly MicroChartMark[] }>()
</script>

<template>
  <g>
    <template v-for="(mark, index) in marks" :key="index">
      <rect
        v-if="mark.kind === 'rect'" :x="mark.x" :y="mark.y" :width="mark.width" :height="mark.height"
        :rx="mark.radius" :fill="mark.fill" :opacity="mark.opacity"
      />
      <line
        v-else-if="mark.kind === 'line'" :x1="mark.x1" :y1="mark.y1" :x2="mark.x2" :y2="mark.y2"
        :stroke="mark.stroke" :stroke-width="mark.width" :stroke-dasharray="mark.dash" stroke-linecap="round"
      />
      <path
        v-else-if="mark.kind === 'path'" :d="mark.d" :fill="mark.fill" :stroke="mark.stroke" :stroke-width="mark.width"
        :stroke-dasharray="mark.dash" :opacity="mark.opacity" stroke-linecap="round" stroke-linejoin="round"
      />
      <circle v-else :cx="mark.x" :cy="mark.y" :r="mark.radius" :fill="mark.fill" :stroke="mark.stroke" />
    </template>
  </g>
</template>
