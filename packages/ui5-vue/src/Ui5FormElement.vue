<script setup lang="ts">
import type { VNode } from 'vue'
import type { Ui5ColumnElementData, Ui5ColumnLayout, Ui5FormElementProps, Ui5FormFieldLayoutData } from './ui5Form'
import type { Ui5ResponsiveFlowLayoutData } from './ui5ResponsiveFlowLayout'
import { cloneVNode, computed, Fragment, h, inject, onBeforeUnmount, shallowRef, useId, watch } from 'vue'
import { ui5FormFieldLabelledBy } from './internal/ui5FormElementParts'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import { columnLayoutFieldSize, resolveUi5ColumnLayout, ui5FormConfigKey, ui5FormContainerElementsKey, ui5FormContainerLayoutKey, ui5FormElementCells, ui5FormFieldCells, ui5FormLayoutKey } from './ui5Form'
import Ui5Label from './Ui5Label.vue'
import Ui5ResponsiveFlowLayout from './Ui5ResponsiveFlowLayout.vue'

const props = withDefaults(defineProps<Ui5FormElementProps>(), { visible: true })
const slots = defineSlots<{
  label?: () => VNode[]
  default?: (scope: { labelId: string | undefined, editable: boolean }) => VNode[]
}>()
const generatedId = useId()
const id = computed(() => props.id ?? `ui5-form-element-${generatedId}`)
const formState = inject(ui5FormLayoutKey, undefined)
const containerState = inject(ui5FormContainerLayoutKey, undefined)
const fallback = resolveUi5ColumnLayout({ type: 'ColumnLayout' }, 0, false)
const state = computed(() => containerState?.value ?? formState?.value ?? fallback)
const hasLabel = computed(() => Boolean(props.label || slots.label))
const labelId = computed(() => hasLabel.value ? `${id.value}-label` : undefined)
const scope = computed(() => ({ labelId: labelId.value, editable: state.value.editable }))

/**
 * ColumnLayout (ColumnLayoutRenderer#renderElement): the label cell and one cell per field with the ColumnElementData
 * sizes; <div> cells when editable, <dt> / <dd> otherwise. A label text becomes a wrapping sap.m.Label (display-only when
 * not editable) whose "for" is the first field (FormElement#_updateLabelFor), unless labelFor is given.
 */
const config = inject(ui5FormConfigKey, undefined)
const isColumnLayout = computed(() => config?.value.type === 'ColumnLayout')
const elements = inject(ui5FormContainerElementsKey, undefined)
let unregister: (() => void) | undefined
// watch (not watchEffect): register() reads and writes the container count, which must not become a dependency.
watch(() => props.visible && isColumnLayout.value, (active) => {
  unregister?.()
  unregister = active ? elements?.register() : undefined
}, { immediate: true })
onBeforeUnmount(() => unregister?.())
const firstField = shallowRef<unknown>(null)
/** The label "for" target: a native element by its id, a control by its API (getIdForLabel). */
function labelTarget() {
  const field = firstField.value
  if (!field)
    return null
  if (typeof Element !== 'undefined' && field instanceof Element)
    return field.id || null
  return typeof (field as { getId?: unknown }).getId === 'function' ? field : null
}
/** Stable ref callback: an inline function would reset and set the ref (and re-render) on every update. */
function setFirstField(instance: unknown) {
  const next = instance ?? null
  if (firstField.value !== next)
    firstField.value = next
}
// Rendered inline (a prop-less functional component would not update when only the slot content changes).
/** The id of the rendered label: the slot label's own id, or "<element>-label". */
function labelElementId() {
  const slotLabel = slots.label ? ui5SlotChildren(slots.label())[0] : undefined
  return String(slotLabel?.props?.id ?? labelId.value)
}
function columnContent() {
  const layout = (config?.value ?? { type: 'ColumnLayout' }) as Ui5ColumnLayout
  const editable = state.value.editable
  const nodes = ui5SlotChildren(slots.default?.(scope.value))
  // The element's layoutData (Vue API) sizes a single field that has no ColumnElementData of its own.
  const fieldData = nodes.map(node => (node.props?.layoutData ?? node.props?.['layout-data'] ?? (nodes.length === 1 ? props.layoutData : null) ?? null) as Ui5ColumnElementData | null)
  const input = { label: hasLabel.value ? (props.labelLayoutData as Ui5ColumnElementData | undefined) ?? null : false as const, fields: fieldData }
  const sizeOf = (field: number | 'label') => columnLayoutFieldSize(input, field, layout.labelCellsLarge ?? 4, layout.emptyCellsLarge ?? 0)
  const children = []
  if (hasLabel.value) {
    const size = sizeOf('label')
    const label = slots.label
      ? ui5SlotChildren(slots.label()).map((node, index) => cloneVNode(node, {
          ...(index === 0 && node.props?.id == null ? { id: labelId.value } : {}),
          wrapping: true,
          displayOnly: !editable,
        }))
      : [h(Ui5Label, { id: labelId.value, text: props.label, wrapping: true, displayOnly: !editable, labelFor: (props.labelFor ?? labelTarget() ?? null) as InstanceType<typeof Ui5Label>['$props']['labelFor'] })]
    children.push(h(editable ? 'div' : 'dt', { class: ['sapUiFormElementLbl', `sapUiFormCLCellsS${size.S.Size}`, `sapUiFormCLCellsL${size.L.Size}`] }, label))
  }
  nodes.forEach((node, index) => {
    const size = sizeOf(index)
    // FormLayout#contentOnAfterRendering: controls without a width fill their cell.
    const definition = typeof node.type === 'object' ? node.type as { props?: Record<string, unknown> } : null
    // As an inline style on the control root, like FormLayout#contentOnAfterRendering ($().css), not the width property.
    const fill = definition?.props && Object.hasOwn(definition.props, 'width') && (!node.props?.width || node.props.width === 'auto') ? { style: { width: '100%' } } : {}
    const extra: Record<string, unknown> = { ...fill, 'layoutData': undefined, 'layout-data': undefined }
    if (hasLabel.value)
      Object.assign(extra, ui5FormFieldLabelledBy(node, labelElementId()))
    // Template refs only work on elements and stateful components, not on functional components.
    if (index === 0 && typeof node.type !== 'function')
      extra.ref = setFirstField
    children.push(h(editable ? 'div' : 'dd', {
      key: node.key ?? node.props?.id ?? index,
      class: [`sapUiFormCLCellsS${size.S.Size}`, `sapUiFormCLCellsL${size.L.Size}`, { sapUiFormCLCellSBreak: size.S.Break, sapUiFormCLCellLBreak: size.L.Break }, size.S.Space ? `sapUiFormCLCellSSpace${size.S.Space}` : '', size.L.Space ? `sapUiFormCLCellLSpace${size.L.Space}` : ''],
    }, [cloneVNode(node, extra, true)]))
  })
  return h(Fragment, null, children)
}

function Content() {
  const children = slots.default?.(scope.value)
  const label = labelId.value && h('div', {
    id: labelId.value,
    class: 'ui5-form-element__label',
  }, [slots.label ? h(slots.label) : h('label', { for: props.labelFor }, props.label)])

  if (state.value.type === 'ResponsiveLayout') {
    return h(Ui5ResponsiveFlowLayout, { class: 'ui5-form-element__flow' }, () => [
      label && cloneVNode(label, { layoutData: (props.labelLayoutData ?? { margin: false }) as Ui5ResponsiveFlowLayoutData }),
      ...ui5SlotChildren(children),
    ])
  }

  const nodes = ui5SlotChildren(children)
  const data = nodes.map(node => (node.props?.layoutData ?? node.props?.['layout-data']) as Ui5FormFieldLayoutData | undefined)
  const grid = state.value.type !== 'ColumnLayout' || data.some(Boolean)
  const full = state.value.type === 'GridLayout' && data.length === 1 && data[0] && 'hCells' in data[0] && data[0].hCells === 'full'
  const cells = ui5FormElementCells(state.value, props.layoutData, hasLabel.value, props.labelLayoutData, full)
  const spans = grid ? ui5FormFieldCells(state.value, cells.field, data) : []
  return h('div', {
    class: 'ui5-form-element__row',
    style: { '--ui5-form-element-tracks': cells.tracks },
  }, [
    label && cloneVNode(label, { style: { gridColumn: `span ${cells.label}` } }),
    h('div', {
      class: ['ui5-form-element__fields', { 'ui5-form-element__fields--grid': grid }],
      style: { 'gridColumn': `span ${cells.field}`, '--ui5-form-element-tracks': cells.field },
    }, grid
      ? nodes.map((node, index) => {
          const item = spans[index]!
          const start = item.linebreak || item.indent ? Math.min((item.indent ?? 0) + 1, cells.field + 1 - item.span) : undefined
          return h('div', {
            key: node.key ?? node.props?.id ?? index,
            style: {
              display: item.visible === false ? 'none' : undefined,
              gridColumn: start === undefined ? `span ${item.span}` : `${start} / span ${item.span}`,
              gridRow: `span ${item.rows}`,
            },
          }, [cloneVNode(node, { 'layoutData': undefined, 'layout-data': undefined })])
        })
      : children),
  ])
}
</script>

<template>
  <div v-if="visible && isColumnLayout" :id="id" class="sapUiFormCLElement">
    <component :is="columnContent()" />
  </div>
  <div v-else-if="visible" :id="id" class="ui5-form-element" role="group" :aria-labelledby="labelId">
    <Content />
  </div>
</template>

<style scoped>
.ui5-form-element {
  width: 100%;
  min-width: 0;
}
.ui5-form-element :deep(.ui5-form-element__row) {
  display: grid;
  grid-template-columns: repeat(var(--ui5-form-element-tracks), minmax(0, 1fr));
  align-items: baseline;
  row-gap: 0.25rem;
}
.ui5-form-element :deep(.ui5-form-element__label) {
  padding-inline-end: 0.5rem;
  color: var(--sapContent_LabelColor);
}
.ui5-form-element :deep(.ui5-form-element__fields) {
  display: flex;
  gap: 0.5rem;
  min-width: 0;
}
.ui5-form-element :deep(.ui5-form-element__fields--grid) {
  display: grid;
  grid-template-columns: repeat(var(--ui5-form-element-tracks), minmax(0, 1fr));
  column-gap: 0;
}
</style>
