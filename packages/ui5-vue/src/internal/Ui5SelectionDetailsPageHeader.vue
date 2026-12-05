<script setup lang="ts">
import Ui5Button from '../Ui5Button.vue'
import { getUi5SelectionDetailsMessage } from '../ui5SelectionDetailsMessages'
import Ui5Title from '../Ui5Title.vue'
import Ui5Toolbar from '../Ui5Toolbar.vue'
import Ui5ToolbarSpacer from '../Ui5ToolbarSpacer.vue'

/** SelectionDetails#_getPageToolbar: Transparent toolbar with an optional back button, a centered H5 title and the phone close button. */
defineProps<{ title?: string, showBackButton?: boolean, showCloseButton?: boolean }>()
const emit = defineEmits<{ back: [], close: [] }>()
</script>

<template>
  <Ui5Toolbar design="Transparent" class="sapMSDPageHeader">
    <Ui5Button v-if="showBackButton" icon="sap-icon://nav-back" :tooltip="getUi5SelectionDetailsMessage('SELECTIONDETAILS_BACK_BUTTON')" @press="emit('back')" />
    <Ui5ToolbarSpacer />
    <Ui5Title :text="title" title-style="H5" />
    <Ui5ToolbarSpacer />
    <Ui5Button v-if="showCloseButton" icon="sap-icon://decline" @press="emit('close')" />
  </Ui5Toolbar>
</template>
