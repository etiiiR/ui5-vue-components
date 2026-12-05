<script setup lang="ts">
import type { VNode } from 'vue'
import type { Ui5ColumnLayout } from './ui5Form'
import type { Ui5BlockBaseProps } from './ui5ObjectPage'
import { cloneVNode, computed, Fragment, h, inject, useId } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import Ui5Form from './Ui5Form.vue'
import { ui5ObjectPageSubSectionKey } from './ui5ObjectPage'

/**
 * sap.uxap.BlockBase (SAPUI5 1.153 BlockBaseRenderer): a block of an ObjectPageSubSection that shows one view per mode
 * ("collapsed" / "expanded" slots, the default slot for any mode). The subsection sets its mode on the block; with
 * formAdjustment a Form in the view uses a ColumnLayout fitted to the block columns (BlockBase#_adjustForm).
 */
const props = withDefaults(defineProps<Ui5BlockBaseProps>(), {
  visible: true,
  columnLayout: 'auto',
  formAdjustment: 'BlockColumns',
  showSubSectionMore: false,
})
const slots = defineSlots<{
  default?: (scope: { mode: string }) => unknown
  collapsed?: () => unknown
  expanded?: () => unknown
}>()
const subSection = inject(ui5ObjectPageSubSectionKey, undefined)
const generatedId = useId()
const id = computed(() => props.id ?? `ui5-block-base-${generatedId}`)
/** ObjectPageSubSection#_setBlockMode: inside a subsection the block shows the subsection's mode. */
const mode = computed(() => subSection?.mode.value ?? props.mode ?? 'Collapsed')
function viewNodes(): VNode[] | null {
  const named = mode.value === 'Expanded' ? slots.expanded : slots.collapsed
  if (named)
    return ui5SlotChildren(named())
  if (slots.default)
    return ui5SlotChildren(slots.default({ mode: mode.value }))
  // BlockBase#_selectView: an unsupported mode falls back to the view that exists.
  const other = slots.collapsed ?? slots.expanded
  return other ? ui5SlotChildren(other()) : null
}
/** BlockBase#_computeFormAdjustmentFields / #_adjustForm */
function adjustForm(node: VNode): VNode {
  if (props.formAdjustment === 'None' || !subSection || node.type !== Ui5Form)
    return node
  const columns = props.formAdjustment === 'BlockColumns' ? subSection.columns.value : { XL: 1, L: 1, M: 1 }
  const layout: Ui5ColumnLayout = { ...(node.props?.layout?.type === 'ColumnLayout' ? node.props.layout as Ui5ColumnLayout : {}), type: 'ColumnLayout', labelCellsLarge: 12, emptyCellsLarge: 0, columnsXL: columns.XL, columnsL: columns.L, columnsM: columns.M, breakpointOffset: 16 }
  return cloneVNode(node, { layout, width: '100%' })
}
// Rendered inline (a prop-less functional component would not update when only the slot content changes).
function view() {
  if (!hasView.value)
    return null
  const nodes = viewNodes()
  if (!nodes)
    return null
  return h('div', { 'id': `${id.value}-${mode.value}`, 'data-sap-ui-preserve': `${id.value}-${mode.value}`, 'class': 'sapUiView sapUiXMLView', 'style': { width: '100%' } }, [h(Fragment, null, nodes.map(adjustForm))])
}
// BlockBase#_shouldLazyLoad: the view is created once the subsection is loaded (connectToModels).
const hasView = computed(() => Boolean(slots.collapsed || slots.expanded || slots.default) && (subSection?.loaded.value ?? true))
defineExpose({
  getId: () => id.value,
  getMode: () => mode.value,
  getColumnLayout: () => props.columnLayout,
  getShowSubSectionMore: () => props.showSubSectionMore,
  /** BlockBase#getSupportedModes */
  getSupportedModes: () => [slots.collapsed || slots.default ? 'Collapsed' : '', slots.expanded || slots.default ? 'Expanded' : ''].filter(Boolean),
})
</script>

<template>
  <!-- BlockBaseRenderer: without a view the block only gets "<ClassName><Mode>" (here BlockBase<Mode>). -->
  <div v-if="visible" :id="id" :class="hasView ? ['sapUxAPBlockBase', `sapUxAPBlockBase${mode}`] : `BlockBase${mode}`">
    <component :is="view()" />
  </div>
</template>
