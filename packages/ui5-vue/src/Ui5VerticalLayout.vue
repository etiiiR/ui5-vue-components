<script setup lang="ts">
import type { Ui5VerticalLayoutProps, Ui5VerticalLayoutPublicApi } from './ui5VerticalLayout'
import { computed, getCurrentInstance, h, ref, useId, useSlots, watch } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import { withUi5ControlBase } from './ui5ControlBase'
import { ui5VerticalLayoutMetadata } from './ui5VerticalLayoutMetadata'

/**
 * sap.ui.layout.VerticalLayout (VerticalLayoutRenderer): an inline-block sapUiVlt with every content control in its own
 * sapUiVltCell, one below the other. The old, misspelled sapuiVlt / sapuiVltCell classes are kept like SAPUI5.
 */
const props = withDefaults(defineProps<Ui5VerticalLayoutProps>(), { id: undefined, width: null, enabled: true })
const emit = defineEmits<{ 'update:width': [value: string | null], 'update:enabled': [value: boolean] }>()
const slots = useSlots()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-vertical-layout-${generatedId}`)
const root = ref<HTMLElement | null>(null)
const width = ref(props.width)
const enabled = ref(props.enabled)
watch(() => props.width, value => width.value = value)
watch(() => props.enabled, value => enabled.value = value)

const Cells = () => ui5SlotChildren(slots.default?.()).map(child => h('div', { class: 'sapUiVltCell sapuiVltCell' }, [child]))

let exposed: Ui5VerticalLayoutPublicApi & { getContent?: () => unknown[] }
const api: Ui5VerticalLayoutPublicApi = {
  getId: () => controlId.value,
  getDomRef: () => root.value,
  getMetadata: () => ui5VerticalLayoutMetadata,
  isA: name => Array.isArray(name) ? name.some(type => ui5VerticalLayoutMetadata.isA(type)) : ui5VerticalLayoutMetadata.isA(name),
  getWidth: () => width.value,
  setWidth(value) {
    width.value = value
    emit('update:width', value)
    return exposed
  },
  getEnabled: () => enabled.value,
  setEnabled(value) {
    enabled.value = value
    emit('update:enabled', value)
    return exposed
  },
  getAccessibilityInfo: () => ({ children: exposed.getContent?.() ?? [] }),
}
exposed = withUi5ControlBase(api, ui5VerticalLayoutMetadata, { instance: getCurrentInstance() }) as typeof exposed
defineExpose(exposed)
</script>

<template>
  <div :id="controlId" ref="root" class="sapUiVlt sapuiVlt" :style="width ? { width } : undefined">
    <Cells />
  </div>
</template>
