<script setup lang="ts">
import type { Ui5ButtonAriaHasPopup } from '../ui5Button'
import type { Ui5ActionDefinition } from '../ui5IntegrationCard'
import type { ui5CardActionStripItems } from '../ui5IntegrationCardManifestActions'
import Ui5Button from '../Ui5Button.vue'
import Ui5Link from '../Ui5Link.vue'
import Ui5OverflowToolbar from '../Ui5OverflowToolbar.vue'
import Ui5Text from '../Ui5Text.vue'
import Ui5ToolbarSpacer from '../Ui5ToolbarSpacer.vue'

withDefaults(defineProps<{
  items: ReturnType<typeof ui5CardActionStripItems>
  enabled?: boolean
}>(), { enabled: true })
const emit = defineEmits<{ action: [action: Ui5ActionDefinition] }>()
const text = (value: unknown) => typeof value === 'string' ? value : undefined
const buttonTypes = new Set(['Default', 'Back', 'Accept', 'Reject', 'Transparent', 'Ghost', 'Up', 'Unstyled', 'Emphasized', 'Critical', 'Negative', 'Success', 'Neutral', 'Attention'])
const popupTypes = new Set(['None', 'Dialog', 'Grid', 'Listbox', 'Menu', 'Tree', 'True'])
function popup(value: unknown, action: Ui5ActionDefinition | undefined): Ui5ButtonAriaHasPopup {
  if (action?.type === 'ShowCard')
    return 'Dialog'
  return typeof value === 'string' && popupTypes.has(value) ? value as Ui5ButtonAriaHasPopup : 'None'
}
function buttonType(value: unknown) {
  return typeof value === 'string' && buttonTypes.has(value) ? value as Ui5ActionDefinition['buttonType'] : undefined
}
</script>

<template>
  <Ui5OverflowToolbar v-if="items.length" design="Transparent" aria-label="Card actions" class="ui5-integration-card-strip">
    <template v-for="({ config, action }, index) in items" :key="index">
      <Ui5ToolbarSpacer v-if="config.type === 'ToolbarSpacer'" />
      <Ui5Text v-else-if="config.type === 'Label'" :text="text(config.text)" :overflow-priority="config.overflowPriority" />
      <Ui5Link
        v-else-if="config.type === 'Link'"
        :enabled="enabled !== false && config.enabled !== false && Boolean(action)"
        :text="text(config.text)" :icon="text(config.icon)" :tooltip="text(config.tooltip)"
        :overflow-priority="config.overflowPriority" :aria-has-popup="popup(config.ariaHasPopup, action)"
        @press="action && emit('action', action)"
      />
      <Ui5Button
        v-else
        :type="buttonType(config.buttonType)"
        :enabled="enabled !== false && config.enabled !== false && Boolean(action)"
        :text="text(config.text) || (!config.icon ? text(config.tooltip) : undefined)"
        :icon="text(config.icon)" :tooltip="text(config.tooltip) || (config.preferIcon ? text(config.text) : undefined)"
        :overflow-priority="config.overflowPriority" :aria-has-popup="popup(config.ariaHasPopup, action)"
        :class="{ 'ui5-card-strip-icon-only': config.preferIcon && config.icon }"
        @press="action && emit('action', action)"
      />
    </template>
  </Ui5OverflowToolbar>
</template>

<style scoped>
.ui5-integration-card-strip {
  min-inline-size: 0;
}
.ui5-integration-card-strip :deep(.ui5-card-strip-icon-only .sapMBtnContent) {
  position: absolute;
  inline-size: 1px;
  block-size: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
</style>
