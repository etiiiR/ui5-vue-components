<script setup lang="ts">
import type { Ui5SidePanelItemProps } from './ui5SidePanel'

/**
 * sap.f.SidePanelItem (SAPUI5 1.153): an item (icon, text, enabled) of a SidePanel action bar. Its default slot is the
 * content aggregation and its title slot the optional sap.m.Title of the side content header. Like the SAPUI5 element it
 * renders nothing itself: the SidePanel renders the action item and, while it is selected, the content.
 */
withDefaults(defineProps<Ui5SidePanelItemProps>(), { id: undefined, key: null, text: '', icon: '', enabled: true })
defineSlots<{ default?: () => unknown, title?: () => unknown }>()
</script>

<template>
  <template v-if="false" />
</template>
