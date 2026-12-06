<script setup lang="ts">
import type { Ui5MicroProcessFlowProps } from './ui5MicroProcessFlow'

const props = withDefaults(defineProps<Ui5MicroProcessFlowProps>(), {
  renderType: 'Wrap',
})
</script>

<template>
  <div
    class="ui5-micro-process-flow"
    :class="`ui5-micro-process-flow--${props.renderType}`"
    role="group"
    :aria-label="props.ariaLabel"
    :style="{ width: props.width }"
  >
    <div class="ui5-micro-process-flow__viewport">
      <ol class="ui5-micro-process-flow__items">
        <slot />
      </ol>
    </div>
  </div>
</template>

<style>
.ui5-micro-process-flow {
  display: flex;
  align-items: center;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  margin: 2px;
}

.ui5-micro-process-flow__viewport {
  width: 100%;
  overflow: hidden;
}

.ui5-micro-process-flow__items {
  display: flex;
  width: 100%;
  list-style: none;
  margin: 4px;
  padding: 0;
}

.ui5-micro-process-flow--Wrap .ui5-micro-process-flow__items {
  flex-wrap: wrap;
}

.ui5-micro-process-flow--NoWrap {
  overflow: hidden;
}

.ui5-micro-process-flow--Scrolling .ui5-micro-process-flow__viewport,
.ui5-micro-process-flow--ScrollingWithResizer .ui5-micro-process-flow__viewport {
  overflow-x: auto;
}

.ui5-micro-process-flow--ScrollingWithResizer {
  resize: horizontal;
}
</style>
