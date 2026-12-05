<script setup lang="ts">
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed } from 'vue'
import { sapIconRegistry } from './ui5IconRegistry'
import { getListItemBaseMessage } from './ui5ListItemBaseApi'

/** sap.m.TreeItemBase#_getExpanderControl: a pressable sap.ui.core.Icon rendered by IconRenderer. */
const props = defineProps<{ itemId: string, expanded: boolean }>()
const localeLanguage = useUi5LocaleLanguage()
const tooltip = computed(() => getListItemBaseMessage(localeLanguage.value, props.expanded ? 'TREE_ITEM_COLLAPSE_NODE' : 'TREE_ITEM_EXPAND_NODE'))
const icon = computed(() => sapIconRegistry[props.expanded ? 'navigation-down-arrow' : 'navigation-right-arrow'])
</script>

<template>
  <span :id="`${itemId}-expander`" role="presentation" aria-hidden="true" :aria-label="tooltip" :data-sap-ui-icon-content="icon?.content" class="sapUiIcon sapUiIconPointer sapMTreeItemBaseExpander" :class="{ sapUiIconMirrorInRTL: !icon?.suppressMirroring }" :data-expanded="expanded" style="font-family: 'SAP-icons'"><span class="sapUiIconTitle" :title="tooltip" aria-hidden="true" /></span>
</template>
