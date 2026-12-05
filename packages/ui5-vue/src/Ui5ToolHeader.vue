<script setup lang="ts">
import type { Component } from 'vue'
import { h, ref, useAttrs } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import Ui5OverflowToolbar from './Ui5OverflowToolbar.vue'
import Ui5ToolHeaderUtilitySeparator from './Ui5ToolHeaderUtilitySeparator.vue'

/**
 * sap.tnt.ToolHeader (SAPUI5 1.153 ToolHeaderRenderer): an OverflowToolbar with sapTntToolHeader sapContrast
 * sapContrastPlus. The overflow button renders where the first ToolHeaderUtilitySeparator is (else at the end), and
 * the overflow popover gets sapTntToolHeaderPopover sapContrast sapContrastPlus with its arrow.
 */
defineOptions({ inheritAttrs: false })
const slots = defineSlots<{ default?: () => unknown }>()
// The OverflowToolbar props pass through as attributes (declaring them here would cast absent booleans to false).
const attrs = useAttrs()
const toolbar = ref<InstanceType<typeof Ui5OverflowToolbar> | null>(null)

// Rendered inline (a prop-less functional component would not update when only the slot content changes).
function renderToolbar() {
  const nodes = ui5SlotChildren(slots.default?.())
  const separatorIndex = nodes.findIndex(node => node.type === Ui5ToolHeaderUtilitySeparator)
  const content = nodes.filter(node => node.type !== Ui5ToolHeaderUtilitySeparator)
  const toolbarProps: Record<string, unknown> = {
    ...attrs,
    ref: (instance: unknown) => {
      toolbar.value = instance as InstanceType<typeof Ui5OverflowToolbar> | null
    },
    class: ['sapTntToolHeader sapContrast sapContrastPlus', attrs.class],
    _popoverClass: 'sapTntToolHeaderPopover sapContrast sapContrastPlus',
    _popoverShowArrow: true,
    ...(separatorIndex >= 0 ? { _overflowButtonIndex: separatorIndex } : {}),
  }
  return h(Ui5OverflowToolbar as Component, toolbarProps, { default: () => content })
}

defineExpose({
  getId: () => toolbar.value?.getId?.(),
  getOverflowToolbar: () => toolbar.value,
})
</script>

<template>
  <component :is="renderToolbar()" />
</template>
