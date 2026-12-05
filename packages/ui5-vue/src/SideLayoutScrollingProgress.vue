<script setup lang="ts">
import type { Ref } from 'vue'

// The ratio is passed as a ref so the layout does not re-render on every scroll frame:
// only this tiny component reads it.
defineProps<{ ratio: Ref<number> }>()
</script>

<template>
  <div class="sls-progress" aria-hidden="true">
    <div class="sls-progress__bar" :style="{ transform: `scaleX(${ratio.value})` }" />
  </div>
</template>

<style scoped>
.sls-progress {
  position: absolute;
  inset-inline: 0;
  inset-block-end: -1px;
  height: 2px;
  pointer-events: none;
}

.sls-progress__bar {
  width: 100%;
  height: 100%;
  background: var(--sapSelectedColor, var(--sapBrandColor, #0070f2));
  transform: scaleX(0);
  transform-origin: left center;
}

[dir='rtl'] .sls-progress__bar {
  transform-origin: right center;
}
</style>
