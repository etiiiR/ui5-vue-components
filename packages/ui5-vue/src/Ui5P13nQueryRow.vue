<script setup lang="ts">
import { computed } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5ComboBox from './Ui5ComboBox.vue'
import Ui5Grid from './Ui5Grid.vue'
import { useUi5GridTableMessages } from './ui5GridTableMessages'
import { useUi5P13nMessages } from './ui5P13nMessages'
import Ui5SegmentedButton from './Ui5SegmentedButton.vue'
import Ui5Text from './Ui5Text.vue'

/** One row of the p13n QueryPanel (the Grid inside the CustomListItem): key ComboBox, sort order controls (sort) and the remove button. */
const props = defineProps<{
  kind: 'sort' | 'group'
  rowKey: string
  descending: boolean
  available: Array<{ key: string, text: string, enabled: boolean }>
  placeholder: string
}>()
const emit = defineEmits<{ keyChange: [key: string], orderChange: [order: string], remove: [] }>()
const sort = computed(() => props.kind === 'sort')
const gridSpacing = { hSpacing: 1, vSpacing: 1, containerQuery: true }
const messages = useUi5P13nMessages()
// The direction texts are SAP's sap.ui.table TBL_SORT_ASC / TBL_SORT_DESC.
const gridText = useUi5GridTableMessages()
const sortItems = computed(() => [
  { key: 'ascending', icon: 'sap-icon://arrow-top', tooltip: gridText.value.TBL_SORT_ASC },
  { key: 'descending', icon: 'sap-icon://arrow-bottom', tooltip: gridText.value.TBL_SORT_DESC },
])
const removeText = computed(() => sort.value ? messages.value.removeSort : messages.value.removeGroup)
const comboSpan = computed(() => sort.value ? 'XL4 L4 M4 S12' : 'XL6 L6 M6 S8')
const removeData = computed(() => sort.value ? { span: 'XL3 L3 M3 S4', indentS: 5 } : { span: 'XL6 L6 M6 S4' })
const order = computed(() => props.descending ? 'descending' : 'ascending')
</script>

<template>
  <Ui5Grid v-bind="gridSpacing" class="sapUiTinyMargin">
    <Ui5ComboBox
      :items="available"
      :selected-key="rowKey"
      :placeholder="placeholder"
      width="100%"
      :layout-data="{ span: comboSpan }"
      @update:selected-key="emit('keyChange', $event)"
    />
    <Ui5SegmentedButton
      v-if="sort"
      class="sapMSegBIcons"
      width="75px"
      :items="sortItems"
      :selected-key="order"
      :enabled="Boolean(rowKey)"
      :layout-data="{ span: 'XL2 L2 M2 S3', linebreakS: true }"
      @update:selected-key="emit('orderChange', $event)"
    />
    <Ui5Text
      v-if="sort"
      :text="order === 'descending' ? gridText.TBL_SORT_DESC : gridText.TBL_SORT_ASC"
      class="sapUiTinyMarginTop"
      :visible="Boolean(rowKey)"
      :layout-data="{ span: 'XL3 L3 M3 S3', visibleS: false }"
    />
    <Ui5Button
      v-if="rowKey"
      type="Transparent"
      icon="sap-icon://decline"
      :tooltip="removeText"
      :layout-data="removeData"
      @press="emit('remove')"
    />
  </Ui5Grid>
</template>
