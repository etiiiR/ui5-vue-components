<script setup lang="ts">
import type { Ui5BlockBackgroundType, Ui5BlockLayoutProps, Ui5BlockLayoutPublicApi, Ui5BlockLayoutSize, Ui5BlockRowColorSet } from './ui5BlockLayout'
import { cloneVNode, computed, getCurrentInstance, onBeforeUnmount, onMounted, provide, ref, useId, useSlots, watch } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import { blockLayoutRowClasses, blockLayoutSize, ui5BlockLayoutKey } from './ui5BlockLayout'
import { ui5BlockLayoutMetadata } from './ui5BlockLayoutMetadata'
import { withUi5ControlBase } from './ui5ControlBase'

/**
 * sap.ui.layout.BlockLayout (BlockLayoutRenderer): sapUiBlockLayout with the background class; its width sets the
 * sapUiBlockLayoutSize{S,M,L,XL} breakpoint the rows arrange their cells for (BlockLayout#_onParentResize). Rows get
 * their color set class in order, inverted after an equal neighbour.
 */
const props = withDefaults(defineProps<Ui5BlockLayoutProps>(), { id: undefined, background: 'Default', keepFontSize: false })
const emit = defineEmits<{ 'update:background': [value: Ui5BlockBackgroundType], 'update:keepFontSize': [value: boolean] }>()
const slots = useSlots()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-block-layout-${generatedId}`)
const root = ref<HTMLElement | null>(null)
const background = ref(props.background)
const keepFontSize = ref(props.keepFontSize)
watch(() => props.background, value => background.value = value)
watch(() => props.keepFontSize, value => keepFontSize.value = value)

const size = ref<Ui5BlockLayoutSize | null>(null)
function measure() {
  const next = blockLayoutSize(root.value?.clientWidth ?? 0)
  if (next)
    size.value = next
}
let observer: ResizeObserver | undefined
onMounted(() => {
  measure()
  if (typeof ResizeObserver !== 'undefined' && root.value) {
    observer = new ResizeObserver(measure)
    observer.observe(root.value)
  }
})
onBeforeUnmount(() => observer?.disconnect())
provide(ui5BlockLayoutKey, { background, size })

function Rows() {
  const rows = ui5SlotChildren(slots.default?.())
  const classes = blockLayoutRowClasses(rows.map(row => (row.props?.rowColorSet ?? row.props?.['row-color-set']) as Ui5BlockRowColorSet | undefined))
  return rows.map((row, index) => cloneVNode(row, { class: classes[index] }))
}

let exposed: Ui5BlockLayoutPublicApi
const api: Ui5BlockLayoutPublicApi = {
  getId: () => controlId.value,
  getDomRef: () => root.value,
  getMetadata: () => ui5BlockLayoutMetadata,
  isA: name => Array.isArray(name) ? name.some(type => ui5BlockLayoutMetadata.isA(type)) : ui5BlockLayoutMetadata.isA(name),
  getBackground: () => background.value,
  setBackground(value) {
    background.value = value
    emit('update:background', value)
    return exposed
  },
  getKeepFontSize: () => keepFontSize.value,
  setKeepFontSize(value) {
    keepFontSize.value = value
    emit('update:keepFontSize', value)
    return exposed
  },
}
exposed = withUi5ControlBase(api, ui5BlockLayoutMetadata, { instance: getCurrentInstance() }) as Ui5BlockLayoutPublicApi
defineExpose(exposed)
</script>

<template>
  <div :id="controlId" ref="root" class="sapUiBlockLayout" :class="[`sapUiBlockLayoutBackground${background}`, { sapUiBlockLayoutKeepFontSize: keepFontSize }, size ? `sapUiBlockLayoutSize${size}` : '']">
    <Rows />
  </div>
</template>
