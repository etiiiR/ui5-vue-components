<script setup lang="ts">
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import Ui5Button from '../Ui5Button.vue'
import { ui5FlexibleColumnLayoutMessages } from '../ui5FlexibleColumnLayoutMessages'
import { sapIconRegistry } from '../ui5IconRegistry'

defineProps<{
  id: string
  controls: string
  label: string
  value: number
  startDirection: boolean
}>()

defineEmits<{
  resizeStart: [event: PointerEvent]
  resizeMove: [event: PointerEvent]
  resizeStop: [event: PointerEvent]
  resizeKey: [event: KeyboardEvent]
  changeLayout: []
}>()

const messages = useUi5Messages(ui5FlexibleColumnLayoutMessages)

const gripIcon = sapIconRegistry['vertical-grip']?.content
</script>

<template>
  <div class="ui5-flexible-column-layout__divider">
    <div
      :id="id"
      class="sapFFCLColumnSeparator sapContrastPlus ui5-flexible-column-layout__grip"
      role="separator"
      aria-orientation="vertical"
      :aria-label="messages.resizeColumns"
      :aria-controls="controls"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-valuenow="Math.round(value)"
      tabindex="0"
      @pointerdown.self="$emit('resizeStart', $event)"
      @pointermove="$emit('resizeMove', $event)"
      @pointerup="$emit('resizeStop', $event)"
      @pointercancel="$emit('resizeStop', $event)"
      @lostpointercapture="$emit('resizeStop', $event)"
      @keydown="$emit('resizeKey', $event)"
    >
      <div class="sapFFCLColumnSeparatorDecorationBefore" />
      <div class="sapFFCLColumnSeparatorGrip">
        <span class="sapUiIcon sapFFCLColumnSeparatorGripIcon" :style="{ fontFamily: 'SAP-icons' }" :data-sap-ui-icon-content="gripIcon" aria-hidden="true" />
      </div>
      <div class="sapFFCLColumnSeparatorDecorationAfter" />
    </div>
    <Ui5Button
      class="sapFFCLNavigationButton ui5-flexible-column-layout__arrow"
      type="Transparent"
      :icon="startDirection ? 'sap-icon://slim-arrow-left' : 'sap-icon://slim-arrow-right'"
      :tooltip="label"
      :aria-label="label"
      @press="$emit('changeLayout')"
    />
  </div>
</template>

<style scoped>
.ui5-flexible-column-layout__divider {
  display: flex;
  position: relative;
  align-items: center;
  justify-content: center;
  flex: 0 0 1rem;
  color: var(--sapContent_NonInteractiveIconColor);
}
.ui5-flexible-column-layout__grip {
  display: grid;
  place-items: center;
  position: absolute;
  inset: 0;
  cursor: col-resize;
  touch-action: none;
}
.ui5-flexible-column-layout__grip > * {
  pointer-events: none;
}
.ui5-flexible-column-layout__grip:focus-visible {
  outline: var(--sapContent_FocusWidth, 1px) solid var(--sapContent_FocusColor);
  outline-offset: -1px;
}
.ui5-flexible-column-layout__arrow {
  position: relative;
  align-self: flex-start;
  margin-top: 1rem;
}
.ui5-flexible-column-layout__arrow:dir(rtl) {
  transform: scaleX(-1);
}
</style>
