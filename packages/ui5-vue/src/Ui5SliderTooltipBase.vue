<script setup lang="ts">
import type { Ui5SliderTooltipBaseProps, Ui5SliderTooltipBasePublicApi } from './ui5SliderTooltipBase'
import { computed, getCurrentInstance, inject, onBeforeUnmount, ref, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { ui5SliderTooltipParentKey } from './ui5SliderTooltipBase'
import { ui5SliderTooltipBaseMetadata } from './ui5SliderTooltipBaseMetadata'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5SliderTooltipBaseProps>(), { modelValue: 0, visible: true, getLabel: null })
const emit = defineEmits<{
  'update:modelValue': [value: number]
  'sliderValueChanged': [value: number]
}>()
const id = props.id || `ui5-slider-tooltip-base-${useId()}`
const value = ref(props.modelValue)
const root = ref<HTMLElement | null>(null)
const elementId = computed(() => id)
watch(() => props.modelValue, (next) => {
  value.value = next
})
let api!: Ui5SliderTooltipBasePublicApi
// Inside a Ui5Slider customTooltips slot the slider drives the value (Slider#updateTooltipsPositionAndState).
const parent = inject(ui5SliderTooltipParentKey, null)
if (parent) {
  // getLabel is a method in SAP, not reactive state: read it untracked so inline formatters cannot loop the slider render.
  let getLabel = props.getLabel
  watch(() => props.getLabel, next => getLabel = next)
  const registration = parent.register({ getLabel: () => getLabel })
  value.value = registration.value.value
  watch(registration.value, next => setValue(next))
  onBeforeUnmount(registration.unregister)
}
function sliderValueChanged(next: number) {
  emit('sliderValueChanged', next)
}
function setValue(next: number) {
  value.value = next
  emit('update:modelValue', next)
  sliderValueChanged(next)
  return api
}
api = {
  getId: () => elementId.value,
  getDomRef: () => root.value,
  getMetadata: () => ui5SliderTooltipBaseMetadata,
  isA: name => ui5SliderTooltipBaseMetadata.isA(name),
  getValue: () => value.value,
  setValue,
  sliderValueChanged,
}
defineExpose(withUi5ControlBase(api, ui5SliderTooltipBaseMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <div v-if="props.visible" :id="id" ref="root">
    <slot :value="value" :set-value="setValue" />
  </div>
  <span v-else :id="`sap-ui-invisible-${id}`" class="sapUiHiddenPlaceholder" aria-hidden="true" />
</template>
