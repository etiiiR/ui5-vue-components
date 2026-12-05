<script setup lang="ts">
import type { Ui5ColorPickerChangeEvent, Ui5ColorPickerPopoverProps } from './ui5ColorPicker'
import { computed, ref, useId } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5ColorPicker from './Ui5ColorPicker.vue'
import { getUi5ColorPickerMessage } from './ui5ColorPickerMessages'
import Ui5ResponsivePopover from './Ui5ResponsivePopover.vue'

/**
 * sap.ui.unified.ColorPickerPopover (SAPUI5 1.153): a ColorPicker in a ResponsivePopover (no arrow, bottom preferred) with
 * OK and Cancel. `change` fires with the last picker change when OK is pressed, `liveChange` while the color changes.
 */
const props = withDefaults(defineProps<Ui5ColorPickerPopoverProps>(), { id: undefined, colorString: null, mode: 'HSV', displayMode: 'Default', open: false, openBy: null })
const emit = defineEmits<{ 'change': [event: Omit<Ui5ColorPickerChangeEvent, 'formatHSL' | 'colorString'> & Partial<Pick<Ui5ColorPickerChangeEvent, 'formatHSL' | 'colorString'>>], 'liveChange': [event: Ui5ColorPickerChangeEvent], 'update:open': [open: boolean], 'update:colorString': [value: string] }>()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-color-picker-popover-${generatedId}`)
const lastChange = ref<Ui5ColorPickerChangeEvent | null>(null)

function submit() {
  if (lastChange.value)
    emit('change', lastChange.value)
  emit('update:open', false)
}
</script>

<template>
  <Ui5ResponsivePopover
    :id="`${controlId}-colorPickerPopover`" :open="open" :open-by="openBy" :show-header="false" placement="VerticalPreferredBottom" :show-arrow="false"
    :show-close-button="false" :title="getUi5ColorPickerMessage('COLOR_PICKER_TITLE')" @update:open="emit('update:open', $event)"
  >
    <Ui5ColorPicker
      :id="`${controlId}-color_picker`" :color-string="colorString" :mode="mode" :display-mode="displayMode" @change="lastChange = $event"
      @live-change="emit('liveChange', $event)" @update:color-string="emit('update:colorString', $event)"
    />
    <template #beginButton>
      <Ui5Button type="Emphasized" :text="getUi5ColorPickerMessage('COLOR_PICKER_SUBMIT')" @press="submit" />
    </template>
    <template #endButton>
      <Ui5Button :text="getUi5ColorPickerMessage('COLOR_PICKER_CANCEL')" @press="emit('update:open', false)" />
    </template>
  </Ui5ResponsivePopover>
</template>
