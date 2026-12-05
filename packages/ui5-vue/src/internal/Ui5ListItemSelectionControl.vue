<script setup lang="ts">
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, inject } from 'vue'
import Ui5Button from '../Ui5Button.vue'
import Ui5CheckBox from '../Ui5CheckBox.vue'
import { ui5ListBaseListItemContextKey } from '../ui5ListBaseActionContext'
import { getListItemBaseMessage } from '../ui5ListItemBaseApi'
import Ui5RadioButton from '../Ui5RadioButton.vue'

/**
 * ListItemBaseRenderer#renderMode for slotted list items: the parent list's selection mode renders a CheckBox
 * (-selectMulti, MultiSelect) or RadioButton (-selectSingle) before the content (SingleSelectLeft) or after it (SingleSelect).
 */
const props = withDefaults(defineProps<{
  itemId: string
  position: 'leading' | 'trailing'
  selected: boolean
  selectable: boolean
  deletable?: boolean
}>(), { deletable: true })
const emit = defineEmits<{ select: [selected: boolean] }>()
const listContext = inject(ui5ListBaseListItemContextKey, null)
const mode = computed(() => listContext?.getMode() ?? 'None')
const control = computed(() => {
  if (!props.selectable)
    return null
  if (props.position === 'leading')
    return mode.value === 'MultiSelect' ? 'multi' : mode.value === 'SingleSelectLeft' ? 'single' : null
  return mode.value === 'SingleSelect' ? 'single' : null
})
// ListItemBase#_getDeleteControl: the trailing transparent decline Button (-imgDel) in Delete mode.
const showDelete = computed(() => props.position === 'trailing' && mode.value === 'Delete' && props.deletable)
const localeLanguage = useUi5LocaleLanguage()
</script>

<template>
  <!-- ListItemBase#getModeControl: the multi selection CheckBox is labelled by the static "Item Selection" text. -->
  <Ui5CheckBox v-if="control === 'multi'" :id="`${itemId}-selectMulti`" class="sapMLIBSelectM" :active-handling="false" :selected="selected" :aria-labelled-by="[`${itemId}-selectMulti-label`]" @click.stop @update:selected="emit('select', $event)" />
  <Teleport v-if="control === 'multi'" to="body">
    <span :id="`${itemId}-selectMulti-label`" class="sapUiInvisibleText" aria-hidden="true">{{ getListItemBaseMessage(localeLanguage, 'LIST_ITEM_SELECTION') }}</span>
  </Teleport>
  <Ui5RadioButton v-else-if="control === 'single'" :id="`${itemId}-selectSingle`" class="sapMLIBSelectS" :group-name="`${itemId}-selection`" :active-handling="false" :selected="selected" @click.stop @update:selected="value => value && emit('select', true)" />
  <Ui5Button v-if="showDelete" :id="`${itemId}-imgDel`" class="sapMLIBIconDel" type="Transparent" icon="sap-icon://decline" :tooltip="getListItemBaseMessage(localeLanguage, 'LIST_ITEM_DELETE')" @press="listContext?.deleteItem?.(itemId)" />
</template>
