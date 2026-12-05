<script setup lang="ts">
import type { Ui5CarouselProps } from './ui5Carousel'
import Ui5CarouselArrow from './Ui5CarouselArrow.vue'

defineProps<{
  id: string
  placement: Ui5CarouselProps['pageIndicatorPlacement']
  arrows: boolean
  showIndicator: boolean
  background: Ui5CarouselProps['pageIndicatorBackgroundDesign']
  border: Ui5CarouselProps['pageIndicatorBorderDesign']
  pageCount: number
  indicatorCount: number
  activeIndex: number
  first: boolean
  last: boolean
}>()
const emit = defineEmits<{ navigate: [direction: -1 | 1] }>()
</script>

<template>
  <div :class="[arrows ? 'sapMCrslControls' : 'sapMCrslControlsNoArrows', `sapMCrslControls${placement}`, `sapMCrslControlsBackground-${background}`, `sapMCrslControlsBorder-${border}`]">
    <div :style="arrows ? undefined : { display: 'contents' }" :class="arrows ? ['sapMCrslControlsContainer', `sapMCrslControls${placement}`] : undefined">
      <Ui5CarouselArrow v-if="arrows" :id="id" direction="previous" :boundary="first" @navigate="emit('navigate', -1)" />
      <div :id="`${id}-pageIndicator`" :class="[pageCount < 9 ? 'sapMCrslBulleted' : 'sapMCrslNumeric', { sapMCrslPageIndicatorHidden: !showIndicator }]">
        <template v-if="pageCount < 9">
          <span v-for="index in indicatorCount" :key="index" :data-slide="index" :class="{ sapMCrslActive: index === activeIndex + 1 }" role="presentation" aria-hidden="true" />
        </template>
        <span v-else :id="`${id}-slide-number`" dir="auto" role="presentation" aria-hidden="true">{{ activeIndex + 1 }} of {{ indicatorCount }}</span>
      </div>
      <Ui5CarouselArrow v-if="arrows" :id="id" direction="next" :boundary="last" @navigate="emit('navigate', 1)" />
    </div>
  </div>
</template>
