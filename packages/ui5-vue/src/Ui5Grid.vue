<script setup lang="ts">
import type { Ui5GridMedia, Ui5GridMediaChangedEvent, Ui5GridPosition, Ui5GridProps, Ui5GridPublicApi } from './ui5Grid'
import { cloneVNode, computed, getCurrentInstance, h, onBeforeUnmount, onMounted, ref, useId, useSlots, watch } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import { withUi5ControlBase } from './ui5ControlBase'
import { gridItemClasses, gridMediaForContainer, gridMediaForWindow, gridRootRendering } from './ui5Grid'
import { toUi5GridData } from './ui5GridData'
import { ui5GridMetadata } from './ui5GridMetadata'

/**
 * sap.ui.layout.Grid (GridRenderer): a 12-column flow layout. Every content control sits in a -wrapperfor- div whose
 * span / indent / break / visibility classes come from the control's GridData (layoutData prop) or the Grid defaults;
 * the root carries the Device.media (or containerQuery) range as sapUiRespGridMedia-Std-*.
 */
const props = withDefaults(defineProps<Ui5GridProps>(), {
  id: undefined,
  width: '100%',
  vSpacing: 1,
  hSpacing: 1,
  position: 'Left',
  defaultSpan: undefined,
  defaultIndent: undefined,
  containerQuery: false,
  ariaLabelledBy: () => [],
})
const emit = defineEmits<{
  'mediaChanged': [event: Ui5GridMediaChangedEvent]
  'update:width': [value: string]
  'update:vSpacing': [value: number]
  'update:hSpacing': [value: number]
  'update:position': [value: Ui5GridPosition]
  'update:defaultSpan': [value: string]
  'update:defaultIndent': [value: string]
  'update:containerQuery': [value: boolean]
}>()
const slots = useSlots()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-grid-${generatedId}`)
const root = ref<HTMLElement | null>(null)
const width = ref(props.width)
const vSpacing = ref(props.vSpacing)
const hSpacing = ref(props.hSpacing)
const position = ref(props.position)
const defaultSpan = ref(props.defaultSpan ?? 'XL3 L3 M6 S12')
const defaultIndent = ref(props.defaultIndent ?? 'XL0 L0 M0 S0')
const containerQuery = ref(props.containerQuery)
/** Grid#setDefaultSpan / setDefaultIndent remember an XL value; the property defaults do not count. */
const spanXLChanged = ref(/XL/i.test(props.defaultSpan ?? ''))
const indentXLChanged = ref(/XL/i.test(props.defaultIndent ?? ''))
watch(() => props.width, value => width.value = value)
watch(() => props.vSpacing, value => vSpacing.value = value)
watch(() => props.hSpacing, value => hSpacing.value = value)
watch(() => props.position, value => position.value = value)
watch(() => props.defaultSpan, value => setDefaultSpanValue(value ?? 'XL3 L3 M6 S12', value !== undefined))
watch(() => props.defaultIndent, value => setDefaultIndentValue(value ?? 'XL0 L0 M0 S0', value !== undefined))
watch(() => props.containerQuery, value => containerQuery.value = value)
function setDefaultSpanValue(value: string, explicit = true) {
  if (explicit && /XL/i.test(value))
    spanXLChanged.value = true
  defaultSpan.value = value
}
function setDefaultIndentValue(value: string, explicit = true) {
  if (explicit && /XL/i.test(value))
    indentXLChanged.value = true
  defaultIndent.value = value
}

const media = ref<Ui5GridMedia>(gridMediaForWindow(typeof window === 'undefined' ? 1440 : window.innerWidth))
function updateMedia() {
  const element = root.value
  let next: Ui5GridMedia
  if (containerQuery.value) {
    // Grid#_onParentResize: nothing to do while the Grid is not visible.
    if (!element || !element.offsetWidth)
      return
    next = gridMediaForContainer(element.clientWidth)
  }
  else {
    next = gridMediaForWindow(window.innerWidth)
  }
  if (next === media.value)
    return
  media.value = next
  const parameters = Object.freeze({ media: next })
  emit('mediaChanged', { type: 'mediaChanged', parameters, getParameter: () => parameters.media })
}
let observer: ResizeObserver | undefined
onMounted(() => {
  window.addEventListener('resize', updateMedia)
  if (typeof ResizeObserver !== 'undefined' && root.value) {
    observer = new ResizeObserver(() => containerQuery.value && updateMedia())
    observer.observe(root.value)
  }
  updateMedia()
})
watch(containerQuery, updateMedia)
onBeforeUnmount(() => {
  window.removeEventListener('resize', updateMedia)
  observer?.disconnect()
})

const rootRendering = computed(() => gridRootRendering({ width: width.value, vSpacing: vSpacing.value, hSpacing: hSpacing.value, position: position.value }, media.value))
// Called in the render (not a prop-less functional component, which would not update when only the slot changes).
function items() {
  const context = { defaultSpan: defaultSpan.value, defaultIndent: defaultIndent.value, spanXLChanged: spanXLChanged.value, indentXLChanged: indentXLChanged.value }
  return ui5SlotChildren(slots.default?.()).map((child, index) => {
    const childProps = child.props ?? {}
    const layoutData = toUi5GridData(childProps.layoutData ?? childProps['layout-data'])
    const childId = typeof childProps.id === 'string' ? childProps.id : String(index)
    const content = layoutData ? cloneVNode(child, { 'layoutData': undefined, 'layout-data': undefined }) : child
    return h('div', { id: `${controlId.value}-wrapperfor-${childId}`, class: gridItemClasses(layoutData, context, childProps.visible !== false) }, [content])
  })
}

let exposed: Ui5GridPublicApi & { getContent?: () => unknown[] }
function setter<T>(target: { value: T }, event: string) {
  return (value: T) => {
    target.value = value
    ;(emit as (name: string, value: T) => void)(event, value)
    return exposed
  }
}
const api: Ui5GridPublicApi = {
  getId: () => controlId.value,
  getDomRef: () => root.value,
  getMetadata: () => ui5GridMetadata,
  isA: name => Array.isArray(name) ? name.some(type => ui5GridMetadata.isA(type)) : ui5GridMetadata.isA(name),
  getWidth: () => width.value,
  setWidth: setter(width, 'update:width'),
  getVSpacing: () => vSpacing.value,
  setVSpacing: setter(vSpacing, 'update:vSpacing'),
  getHSpacing: () => hSpacing.value,
  setHSpacing: setter(hSpacing, 'update:hSpacing'),
  getPosition: () => position.value,
  setPosition: setter(position, 'update:position'),
  getDefaultSpan: () => defaultSpan.value,
  setDefaultSpan(value) {
    setDefaultSpanValue(value)
    emit('update:defaultSpan', value)
    return exposed
  },
  getDefaultIndent: () => defaultIndent.value,
  setDefaultIndent(value) {
    setDefaultIndentValue(value)
    emit('update:defaultIndent', value)
    return exposed
  },
  getContainerQuery: () => containerQuery.value,
  setContainerQuery: setter(containerQuery, 'update:containerQuery'),
  // Grid#getAccessibilityInfo: the visible content controls.
  getAccessibilityInfo: () => ({ children: (exposed.getContent?.() ?? []).filter(child => (child as { getVisible?: () => boolean }).getVisible?.() !== false) }),
}
exposed = withUi5ControlBase(api, ui5GridMetadata, { instance: getCurrentInstance() }) as typeof exposed
defineExpose(exposed)
</script>

<template>
  <div :id="controlId" ref="root" :class="rootRendering.classes" :style="rootRendering.width ? { width: rootRendering.width } : undefined" :aria-labelledby="ariaLabelledBy.length ? ariaLabelledBy.join(' ') : undefined">
    <component :is="node" v-for="(node, index) in items()" :key="node.props?.id ?? index" />
  </div>
</template>
