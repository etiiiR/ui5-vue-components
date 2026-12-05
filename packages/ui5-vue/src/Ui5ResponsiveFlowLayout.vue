<script setup lang="ts">
import type { VNode } from 'vue'
import type { Ui5ResponsiveFlowContainer, Ui5ResponsiveFlowLayoutData, Ui5ResponsiveFlowLayoutProps, Ui5ResponsiveFlowLayoutPublicApi } from './ui5ResponsiveFlowLayout'
import { cloneVNode, computed, Fragment, getCurrentInstance, h, shallowRef, Teleport, useId, useSlots, useTemplateRef, watch } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import { withUi5ControlBase } from './ui5ControlBase'
import { responsiveFlowLayoutRows, responsiveFlowLine, responsiveFlowTargetWrapping } from './ui5ResponsiveFlowLayout'
import { ui5ResponsiveFlowLayoutMetadata } from './ui5ResponsiveFlowLayoutMetadata'
import { useUi5GridLayoutDelegate } from './useUi5GridLayoutDelegate'

/**
 * sap.ui.layout.ResponsiveFlowLayout (SAPUI5 1.153): the controls in rows ("<id>-row<n>", sapUiRFLRow) of containers
 * ("<control>-cont<row>_<index>", sapUiRFLContainer) sized by weight and minWidth against the inner width; a control
 * that does not fit starts a new line. The controls are teleported into their container content, so re-wrapping on
 * resize moves their DOM instead of re-creating them.
 */
const props = withDefaults(defineProps<Ui5ResponsiveFlowLayoutProps>(), { responsive: true })
const emit = defineEmits<{ 'update:responsive': [value: boolean] }>()
const responsive = shallowRef(props.responsive)
watch(() => props.responsive, value => responsive.value = value)

const slots = useSlots()
const generatedId = useId()
const id = computed(() => props.id || `ui5-responsive-flow-layout-${generatedId}`)
const root = useTemplateRef<HTMLElement>('root')
const { gridWidth } = useUi5GridLayoutDelegate(root)
/** jQuery#width: the inner width without padding and border. */
function innerWidth(element: HTMLElement) {
  const style = element.ownerDocument.defaultView?.getComputedStyle(element)
  const box = ['paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth'].reduce((sum, key) => sum + (Number.parseFloat(style?.[key as 'paddingLeft'] ?? '') || 0), 0)
  return Math.max(0, (element.getBoundingClientRect().width || element.offsetWidth) - box)
}
const width = shallowRef(0)
watch([gridWidth, responsive], ([, shouldResize]) => {
  if (root.value && (shouldResize || width.value === 0))
    width.value = innerWidth(root.value)
}, { immediate: true })

/** The content element of each control's container, the target its Teleport moves the control into. */
const targets = shallowRef<Record<string, HTMLElement>>({})
const targetRefs = new Map<string, (element: unknown) => void>()
function targetRef(key: string) {
  let callback = targetRefs.get(key)
  if (!callback) {
    // The old container is unmounted when the control moves to another line: only a new element replaces the target.
    callback = (element: unknown) => {
      if (element instanceof HTMLElement && targets.value[key] !== element)
        targets.value = { ...targets.value, [key]: element }
    }
    targetRefs.set(key, callback)
  }
  return callback
}

interface Child { key: string, node: VNode }
function children(): Child[] {
  return ui5SlotChildren(slots.default?.()).map((node, index) => ({ key: String(node.props?.id ?? node.key ?? `${id.value}-content${index}`), node }))
}
// Rendered inline (a prop-less functional component would not update when only the slot content changes).
function content() {
  const list = children()
  const rows = responsiveFlowLayoutRows(list.map((child, index) => ({
    child,
    id: String(list[index]!.node.props?.id ?? child.key),
    data: (child.node.props?.layoutData ?? child.node.props?.['layout-data']) as Ui5ResponsiveFlowLayoutData | undefined,
  })))
  // Without a width yet, all controls of a row stay on one line.
  const lines = rows.flatMap(row => width.value > 0 ? responsiveFlowTargetWrapping(row, width.value) : [row])
  const container = (cont: Ui5ResponsiveFlowContainer<Child>, index: number) => {
    const { item } = cont
    const contentClass = ['sapUiRFLContainerContent', { sapUiRFLMultiContainerContent: item.breakWith.length > 0, sapUiRFLPaddingClass: item.padding }, props.contentClass?.(item.child.key, index) ?? '']
    const content = item.breakWith.length
      ? h('div', { class: contentClass }, cont.multi.map((part, partIndex) => h('div', {
          id: `${part.item.id}-multi${partIndex}`,
          ref: targetRef(part.item.child.key),
          class: ['sapUiRFLMultiContent', { sapUiRFLFullLength: part.width === 100, sapUiRFLPaddingClass: part.item.padding }],
          style: { minWidth: `${partIndex ? part.item.minWidth : cont.minWidth}px`, width: `${part.width}%` },
        })))
      : h('div', { ref: targetRef(item.child.key), class: contentClass })
    return h('div', {
      key: item.id,
      id: item.id,
      class: [{ sapUiRFLFullLength: cont.width === 100 }, 'sapUiRFLContainer'],
      style: { minWidth: `${cont.minWidth}px`, width: `${cont.width}%` },
    }, [content])
  }
  const rendered = lines.map((line, lineIndex) => h('div', {
    key: `row${lineIndex}`,
    id: `${id.value}-row${lineIndex}`,
    class: ['sapUiRFLRow', { sapUiRFLCompleteRow: line.cont.length <= 1 }],
  }, responsiveFlowLine(line, width.value).map(container)))
  const teleports = list.map(child => h(Teleport, { key: child.key, to: targets.value[child.key] ?? 'body', disabled: !targets.value[child.key] }, [
    cloneVNode(child.node, { 'layoutData': undefined, 'layout-data': undefined }),
  ]))
  return h(Fragment, null, [...rendered, ...teleports])
}

const api: Ui5ResponsiveFlowLayoutPublicApi = {
  getId: () => id.value,
  getDomRef: () => root.value,
  getMetadata: () => ui5ResponsiveFlowLayoutMetadata,
  getResponsive: () => responsive.value,
  setResponsive(value) {
    responsive.value = value
    emit('update:responsive', value)
    return exposed
  },
}
const exposed = withUi5ControlBase(api, ui5ResponsiveFlowLayoutMetadata, { instance: getCurrentInstance() }) as Ui5ResponsiveFlowLayoutPublicApi
defineExpose(exposed)
</script>

<template>
  <div :id="id" ref="root" class="sapUiRFL" :role="role" :aria-labelledby="ariaLabelledBy?.join(' ') || undefined">
    <component :is="content()" />
  </div>
</template>
