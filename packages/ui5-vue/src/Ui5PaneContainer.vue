<script setup lang="ts">
import type { Ui5PaneContainerProps } from './ui5ResponsiveSplitter'

/**
 * sap.ui.layout.PaneContainer: an element describing one split level of a ResponsiveSplitter (orientation, panes in the
 * default slot, layoutData inside its parent). The ResponsiveSplitter renders it as an AssociativeSplitter.
 */
withDefaults(defineProps<Ui5PaneContainerProps>(), { id: undefined, orientation: 'Horizontal', layoutData: undefined })
defineEmits<{ resize: [event: { oldSizes: number[], newSizes: number[] }] }>()
</script>

<template>
  <slot />
</template>
