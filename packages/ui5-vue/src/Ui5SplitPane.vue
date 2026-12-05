<script setup lang="ts">
import type { Ui5SplitPaneProps } from './ui5ResponsiveSplitter'

/**
 * sap.ui.layout.SplitPane: an element holding one content control (default slot) of a ResponsiveSplitter, shown in the
 * split screen from requiredParentWidth on and otherwise (demandPane) on a page of its own.
 */
withDefaults(defineProps<Ui5SplitPaneProps>(), { id: undefined, demandPane: true, requiredParentWidth: 800, layoutData: undefined })
</script>

<template>
  <slot />
</template>
