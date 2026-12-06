<script setup lang="ts">
import type { Ui5MicroProcessFlowItemPressEvent, Ui5MicroProcessFlowItemProps } from './ui5MicroProcessFlow'
import { computed } from 'vue'
import { sapIconRegistry } from './ui5IconRegistry'

const props = withDefaults(defineProps<Ui5MicroProcessFlowItemProps>(), {
  state: 'Standard',
  showIntermediary: false,
  showSeparator: true,
})
const emit = defineEmits<{ press: [event: Ui5MicroProcessFlowItemPressEvent] }>()
const statusIcons = { Success: 'sys-enter-2', Warning: 'alert', Error: 'status-error', Information: 'information' }
const icon = computed(() => {
  const stateIcon = statusIcons[props.state as keyof typeof statusIcons]
  return props.icon || (stateIcon ? `sap-icon://${stateIcon}` : '')
})
const glyph = computed(() => icon.value.startsWith('sap-icon://') ? sapIconRegistry[icon.value.slice(11)]?.content : undefined)

function onPress(originalEvent: MouseEvent) {
  const item = Object.freeze({ ...props })
  emit('press', { item, originalEvent, getParameter: () => item })
}
</script>

<template>
  <li class="ui5-micro-process-flow-item" :data-state="state">
    <slot name="customControl">
      <button type="button" class="ui5-micro-process-flow-item__button" :title="title" @click="onPress">
        <span v-if="glyph" class="sapUiIcon" style="font-family: SAP-icons" :data-sap-ui-icon-content="glyph" aria-hidden="true" />
        <img v-else-if="icon && !icon.startsWith('sap-icon://')" class="ui5-micro-process-flow-item__image" :src="icon" alt="">
        <span class="sapUiInvisibleText">{{ title || state }}</span>
      </button>
    </slot>
    <span class="ui5-micro-process-flow-item__spacing" :style="{ width: stepWidth }">
      <span v-if="showSeparator" class="ui5-micro-process-flow-item__separator" aria-hidden="true" />
      <slot v-if="showIntermediary" name="intermediary">
        <span class="ui5-micro-process-flow-item__intermediary" aria-hidden="true" />
      </slot>
    </span>
  </li>
</template>

<style>
.ui5-micro-process-flow-item {
  display: flex;
  align-items: center;
  flex: none;
  margin-block: 2px;
}

.ui5-micro-process-flow-item__button {
  box-sizing: content-box;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--sapNeutralBorderColor);
  background: var(--sapGroup_ContentBackground);
  border: 1px solid var(--sapNeutralBorderColor);
  border-radius: 50%;
  width: 18px;
  height: 18px;
  padding: 0;
  cursor: pointer;
}

.sapUiSizeCozy .ui5-micro-process-flow-item__button {
  width: 28px;
  height: 28px;
}

.sapUiSizeCompact .ui5-micro-process-flow-item__button {
  min-width: 1.25rem;
  min-height: 1.25rem;
}

.ui5-micro-process-flow-item__button .sapUiIcon {
  font-size: 0.75rem;
}

.ui5-micro-process-flow-item[data-state='Success'] .ui5-micro-process-flow-item__button {
  border-color: var(--sapSuccessBorderColor);
  background: var(--sapButton_Success_Background);
}

.ui5-micro-process-flow-item[data-state='Warning'] .ui5-micro-process-flow-item__button {
  border-color: var(--sapWarningBorderColor);
  background: var(--sapButton_Critical_Background);
}

.ui5-micro-process-flow-item[data-state='Error'] .ui5-micro-process-flow-item__button {
  border-color: var(--sapErrorBorderColor);
  background: var(--sapButton_Negative_Background);
}

.ui5-micro-process-flow-item[data-state='Information'] .ui5-micro-process-flow-item__button {
  border-color: var(--sapIndicationColor_5_BorderColor);
  background: var(--sapIndicationColor_5_Background);
}

.ui5-micro-process-flow-item[data-state='None'] .ui5-micro-process-flow-item__button {
  background: var(--sapNeutralBackground);
  color: var(--sapChart_Sequence_Neutral_Minus2);
}

.ui5-micro-process-flow-item:is(
    [data-state='Success'],
    [data-state='Warning'],
    [data-state='Error'],
    [data-state='Information']
  )
  .sapUiIcon {
  color: var(--sapContent_ContrastTextColor);
  text-shadow: var(--sapContent_ContrastTextShadow);
}

.ui5-micro-process-flow-item__button:focus-visible {
  outline: var(--sapContent_FocusWidth) var(--sapContent_FocusStyle) var(--sapContent_FocusColor);
  outline-offset: 1px;
}

.ui5-micro-process-flow-item__image {
  width: 1rem;
  height: 1rem;
  object-fit: contain;
}

.ui5-micro-process-flow-item__spacing {
  position: relative;
  display: block;
  width: 1.5rem;
}

.sapUiSizeCompact .ui5-micro-process-flow-item__spacing {
  width: 1rem;
}

.ui5-micro-process-flow-item:last-child
  .ui5-micro-process-flow-item__spacing:not(:has(.ui5-micro-process-flow-item__intermediary)) {
  display: none;
}

.ui5-micro-process-flow-item:last-child .ui5-micro-process-flow-item__separator {
  visibility: hidden;
}

.ui5-micro-process-flow-item__separator {
  display: block;
  height: 1px;
  margin-inline: 3px;
  background: var(--sapContent_ForegroundBorderColor);
}

.ui5-micro-process-flow-item__intermediary {
  position: absolute;
  width: 4px;
  height: 20px;
  left: 50%;
  background: var(--sapNegativeElementColor);
  transform: translate(-50%, -50%);
}
</style>
