<script setup lang="ts">
import type { Ui5HorizontalLayoutProps, Ui5HorizontalLayoutPublicApi } from './ui5HorizontalLayout'
import { computed, getCurrentInstance, h, ref, useId, useSlots, watch } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import { withUi5ControlBase } from './ui5ControlBase'
import { ui5HorizontalLayoutMetadata } from './ui5HorizontalLayoutMetadata'

/**
 * sap.ui.layout.HorizontalLayout (HorizontalLayoutRenderer): an inline-block sapUiHLayout; without allowWrapping it is
 * sapUiHLayoutNoWrap and every content control sits in a sapUiHLayoutChildWrapper, with it the controls render directly.
 */
const props = withDefaults(defineProps<Ui5HorizontalLayoutProps>(), { id: undefined, allowWrapping: false })
const emit = defineEmits<{ 'update:allowWrapping': [value: boolean] }>()
const slots = useSlots()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-horizontal-layout-${generatedId}`)
const root = ref<HTMLElement | null>(null)
const allowWrapping = ref(props.allowWrapping)
watch(() => props.allowWrapping, value => allowWrapping.value = value)

function Children() {
  const children = ui5SlotChildren(slots.default?.())
  return allowWrapping.value ? children : children.map(child => h('div', { class: 'sapUiHLayoutChildWrapper' }, [child]))
}

let exposed: Ui5HorizontalLayoutPublicApi & { getContent?: () => unknown[] }
const api: Ui5HorizontalLayoutPublicApi = {
  getId: () => controlId.value,
  getDomRef: () => root.value,
  getMetadata: () => ui5HorizontalLayoutMetadata,
  isA: name => Array.isArray(name) ? name.some(type => ui5HorizontalLayoutMetadata.isA(type)) : ui5HorizontalLayoutMetadata.isA(name),
  getAllowWrapping: () => allowWrapping.value,
  setAllowWrapping(value) {
    allowWrapping.value = value
    emit('update:allowWrapping', value)
    return exposed
  },
  getAccessibilityInfo: () => ({ children: exposed.getContent?.() ?? [] }),
}
exposed = withUi5ControlBase(api, ui5HorizontalLayoutMetadata, { instance: getCurrentInstance() }) as typeof exposed
defineExpose(exposed)
</script>

<template>
  <div :id="controlId" ref="root" class="sapUiHLayout" :class="{ sapUiHLayoutNoWrap: !allowWrapping }">
    <Children />
  </div>
</template>
