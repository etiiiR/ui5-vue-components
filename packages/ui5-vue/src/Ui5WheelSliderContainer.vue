<script setup lang="ts">
import type { VNodeChild } from 'vue'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5WheelSliderContainerProperty, Ui5WheelSliderContainerProps, Ui5WheelSliderContainerPublicApi } from './ui5WheelSliderContainer'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, defineComponent, Fragment, getCurrentInstance, h, onBeforeUnmount, onMounted, reactive, ref, shallowRef, useId, useSlots, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { isUi5MobileDevice } from './ui5Device'
import { getUi5TimePickerMessage } from './ui5TimePickerMessages'
import { ui5WheelSliderContainerMetadata } from './ui5WheelSliderContainerMetadata'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5WheelSliderContainerProps>(), {
  id: undefined,
  visible: true,
  labelText: null,
  width: null,
  height: null,
})
const emit = defineEmits<{
  'update:labelText': [value: string | null]
  'update:visible': [value: boolean]
  'update:width': [value: string | null]
  'update:height': [value: string | null]
  'update:sliders': [value: VNodeChild[]]
  'expanded': [index: number]
}>()

const generatedId = useId()
const slots = useSlots()
const values = reactive({ ...props })
const root = ref<HTMLDivElement | null>(null)
const sliderOverride = shallowRef<VNodeChild[] | null>(null)
const id = computed(() => values.id || `ui5-wheel-slider-container-${generatedId}`)
const localeLanguage = useUi5LocaleLanguage()
// WheelSliderContainerRenderer renders the label tag only when !Device.system.desktop.
const isNonDesktop = typeof navigator !== 'undefined' && isUi5MobileDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0)
// WheelSliderContainerRenderer: label = (labelText + " " + TIMEPICKER_SCREENREADER_TAG).trim().
const accessibleLabel = computed(() => `${values.labelText || ''} ${getUi5TimePickerMessage(localeLanguage.value, 'TIMEPICKER_SCREENREADER_TAG')}`.trim())
// WheelSliderContainerRenderer renders the sliders in reverse order for RTL.
const isRtl = typeof document !== 'undefined' && document.documentElement.dir === 'rtl'
function getRenderedSliders() {
  const items = getSliders()
  return isRtl ? [...items].reverse() : items
}
watch(() => ({ ...props }), next => Object.assign(values, next))
const VNodeRenderer = defineComponent({
  name: 'Ui5WheelSliderContainerVNodeRenderer',
  props: { node: { type: null, required: true } },
  setup: vnodeProps => () => h(Fragment, null, [vnodeProps.node as VNodeChild]),
})
let api!: Ui5WheelSliderContainerPublicApi

function getSliders(): VNodeChild[] {
  return sliderOverride.value ? [...sliderOverride.value] : slots.default?.() ?? []
}
function setSliders(next: VNodeChild[]) {
  sliderOverride.value = [...next]
  emit('update:sliders', [...sliderOverride.value])
  return api
}
function updateSliders(update: (items: VNodeChild[]) => VNodeChild[]) {
  return setSliders(update(getSliders()))
}
function getProperty(name: Ui5WheelSliderContainerProperty) {
  return values[name] ?? null
}
function setVisible(value: boolean) {
  values.visible = value
  emit('update:visible', value)
  return api
}
function setProperty(name: Ui5WheelSliderContainerProperty, value: string | boolean | null) {
  const normalized = name === 'visible' ? value == null ? true : Boolean(value) : value
  Object.assign(values, { [name]: normalized })
  emit(`update:${name}` as never, normalized as never)
  return api
}
function getCurrentSliderIndex() {
  const expanded = root.value?.querySelector('.sapMWSExpanded')
  return expanded ? [...(root.value?.querySelectorAll('.sapMWS') ?? [])].indexOf(expanded) : -1
}
function focusSlider(index: number) {
  const elements = root.value?.querySelectorAll<HTMLElement>('.sapMWS')
  elements?.[Math.trunc(index)]?.focus()
  return api
}
function handleKeydown(event: KeyboardEvent) {
  const current = getCurrentSliderIndex()
  const count = root.value?.querySelectorAll('.sapMWS').length ?? 0
  if (current < 0 || !count || document.activeElement !== root.value?.querySelectorAll('.sapMWS')[current])
    return

  let next = current
  if (event.key === 'Home')
    next = 0
  else if (event.key === 'End')
    next = count - 1
  else if (event.key === 'ArrowLeft')
    next = (current - 1 + count) % count
  else if (event.key === 'ArrowRight')
    next = (current + 1) % count
  else return

  focusSlider(next)
}
function handleWheel(event: WheelEvent) {
  const current = root.value?.querySelector('.sapMWSExpanded') as HTMLElement | null
  if (!current)
    return
  const forwarded = new WheelEvent('wheel', { bubbles: false, cancelable: true, deltaX: event.deltaX, deltaY: event.deltaY, deltaMode: event.deltaMode })
  current.dispatchEvent(forwarded)
  if (forwarded.defaultPrevented)
    event.preventDefault()
}
function handleExpanded(event: Event) {
  const slider = event.target instanceof Element ? event.target.closest('.sapMWS') : null
  if (!slider)
    return
  const sliders = [...(root.value?.querySelectorAll('.sapMWS') ?? [])]
  const index = sliders.indexOf(slider)
  // WheelSliderContainer#addSlider attaches _onSliderExpanded only when !Device.system.desktop.
  if (isNonDesktop) {
    for (const other of sliders) {
      if (other !== slider && other.classList.contains('sapMWSExpanded'))
        other.dispatchEvent(new CustomEvent('ui5-wheel-slider-collapse'))
    }
  }
  emit('expanded', index)
}
function handleResize() {
  const expanded = root.value?.querySelector('.sapMWSExpanded')
  expanded?.dispatchEvent(new Event('ui5-wheel-slider-layout'))
}
onMounted(() => window.addEventListener('resize', handleResize))
onBeforeUnmount(() => window.removeEventListener('resize', handleResize))

api = {
  getId: () => id.value,
  getDomRef: () => root.value,
  getVisible: () => values.visible ?? true,
  setVisible,
  getMetadata: () => ui5WheelSliderContainerMetadata as Ui5ManagedObjectMetadata,
  isA: name => ui5WheelSliderContainerMetadata.isA(name),
  toString: () => `Element sap.m.WheelSliderContainer#${id.value}`,
  getProperty: name => name === 'visible' ? values.visible ?? true : getProperty(name),
  setProperty,
  getLabelText: () => values.labelText,
  setLabelText: value => setProperty('labelText', value),
  getWidth: () => values.width,
  setWidth: value => setProperty('width', value),
  getHeight: () => values.height,
  setHeight: value => setProperty('height', value),
  getSliders,
  addSlider: slider => updateSliders(items => [...items, slider]),
  insertSlider: (slider, index) => updateSliders((items) => {
    items.splice(Math.max(0, Math.min(items.length, Math.trunc(index))), 0, slider)
    return items
  }),
  removeSlider: (slider) => {
    const items = getSliders()
    const index = typeof slider === 'number' ? slider : items.indexOf(slider)
    if (index < 0 || index >= items.length)
      return null
    const [removed] = items.splice(index, 1)
    setSliders(items)
    return removed ?? null
  },
  removeAllSliders: () => {
    const items = getSliders()
    setSliders([])
    return items
  },
  destroySliders: () => setSliders([]),
  indexOfSlider: slider => getSliders().indexOf(slider),
  getCurrentSliderIndex,
  focusSlider,
}
defineExpose(withUi5ControlBase(api, ui5WheelSliderContainerMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <span
    v-if="!values.visible"
    :id="`sap-ui-invisible-${id}`"
    :data-sap-ui="`sap-ui-invisible-${id}`"
    aria-hidden="true"
    class="sapUiHiddenPlaceholder"
  />
  <div
    v-else
    v-bind="$attrs"
    :id="id"
    ref="root"
    class="sapMWSContainer"
    :style="{ width: values.width || undefined, height: values.height || undefined }"
    :aria-label="accessibleLabel"
    @keydown="handleKeydown"
    @wheel="handleWheel"
    @expanded="handleExpanded"
    @selectstart.prevent
  >
    <div v-if="isNonDesktop" :id="`${id}-label`" class="sapMWSContainerLabel" style="display:block">
      {{ values.labelText }}
    </div>
    <VNodeRenderer v-for="(slider, index) in getRenderedSliders()" :key="index" :node="slider" />
  </div>
</template>
