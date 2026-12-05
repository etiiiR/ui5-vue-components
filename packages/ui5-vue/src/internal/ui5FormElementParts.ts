import type { VNode } from 'vue'
import { cloneVNode, h, ref } from 'vue'
import Ui5Label from '../Ui5Label.vue'
import { ui5SlotChildren } from './ui5SlotChildren'

/**
 * The label and fields of a Ui5FormElement vnode, for the layouts that render the elements of their containers
 * themselves (ResponsiveGridLayout, GridLayout and ResponsiveLayout render label and fields as cells / items of their
 * own Grid, table or ResponsiveFlowLayout, like FormElement#getLabelControl and #getFieldsForRendering).
 */
export interface Ui5FormElementParts {
  elementId: string
  /** The label control (sap.m.Label with wrapping, displayOnly in display mode and labelFor the first field). */
  label: VNode | null
  labelId: string
  labelLayoutData: unknown
  /** The fields without their layoutData, which is returned separately in fieldLayoutData. */
  fields: VNode[]
  fieldIds: string[]
  fieldLayoutData: unknown[]
}

type LabelFor = InstanceType<typeof Ui5Label>['$props']['labelFor']

function slotsOf(node: VNode) {
  return node.children && typeof node.children === 'object' && !Array.isArray(node.children) ? node.children as Record<string, ((scope?: unknown) => unknown) | undefined> : {}
}
function labelTarget(field: unknown) {
  if (!field)
    return null
  if (typeof Element !== 'undefined' && field instanceof Element)
    return field.id || null
  return typeof (field as { getId?: unknown }).getId === 'function' ? field : null
}

/**
 * FormElement#enhanceAccessibilityState: a field whose control has an ariaLabelledBy association is labelled by the
 * element's label first (props to merge into the field vnode).
 */
export function ui5FormFieldLabelledBy(field: VNode, labelId: string): Record<string, unknown> {
  const definition = typeof field.type === 'object' ? field.type as { props?: Record<string, unknown> } : null
  if (!definition?.props || Array.isArray(definition.props) || !Object.hasOwn(definition.props, 'ariaLabelledBy'))
    return {}
  const key = field.props && 'aria-labelled-by' in field.props ? 'aria-labelled-by' : 'ariaLabelledBy'
  const own = field.props?.[key]
  const ids = (Array.isArray(own) ? own : typeof own === 'string' ? own.split(' ') : []).filter(Boolean) as string[]
  // The vnode's own key is replaced (both spellings normalize to the same prop).
  return { [key]: ids.includes(labelId) ? ids : [labelId, ...ids] }
}

/** Tracks the first field of each element so the label can point to it (FormElement label "for" the first field). */
export function useUi5FormElementParts() {
  const firstFieldRefs = new Map<string, (instance: unknown) => void>()
  const firstFields = ref<Record<string, unknown>>({})
  // Stable ref callbacks: a new function per render would make Vue reset and set the ref on every update.
  function firstFieldRef(elementId: string) {
    let callback = firstFieldRefs.get(elementId)
    if (!callback) {
      callback = (instance: unknown) => {
        if (firstFields.value[elementId] !== (instance ?? null))
          firstFields.value = { ...firstFields.value, [elementId]: instance ?? null }
      }
      firstFieldRefs.set(elementId, callback)
    }
    return callback
  }
  function parts(element: VNode, fallbackId: string, editable: boolean): Ui5FormElementParts {
    const elementProps = (element.props ?? {}) as Record<string, unknown>
    const elementId = (elementProps.id as string | undefined) ?? fallbackId
    const elementSlots = slotsOf(element)
    const labelId = `${elementId}-label`
    const rawFields = ui5SlotChildren(elementSlots.default?.({ labelId, editable }))
    const labelNodes = ui5SlotChildren(elementSlots.label?.())
    const labelText = elementProps.label as string | undefined
    let label: VNode | null = null
    if (labelNodes.length) {
      label = cloneVNode(labelNodes[0]!, { wrapping: true, displayOnly: !editable })
    }
    else if (labelText) {
      const labelFor = elementProps.labelFor ?? elementProps['label-for'] ?? labelTarget(firstFields.value[elementId])
      label = h(Ui5Label, { id: labelId, text: labelText, wrapping: true, displayOnly: !editable, labelFor: (labelFor ?? null) as LabelFor })
    }
    const fieldLayoutData = rawFields.map(field => field.props?.layoutData ?? field.props?.['layout-data'])
    const resolvedLabelId = String(label?.props?.id ?? labelId)
    const fields = rawFields.map((field, index) => {
      // Controls with a width property fill their cell (the layouts set width 100% on fields with an auto width).
      const definition = typeof field.type === 'object' ? field.type as { props?: Record<string, unknown> } : null
      const fill = definition?.props && Object.hasOwn(definition.props, 'width') && (!field.props?.width || field.props.width === 'auto') ? { style: { width: '100%' } } : {}
      const extra: Record<string, unknown> = { ...fill, 'layoutData': undefined, 'layout-data': undefined }
      if (label)
        Object.assign(extra, ui5FormFieldLabelledBy(field, resolvedLabelId))
      if (index === 0 && typeof field.type !== 'function')
        extra.ref = firstFieldRef(elementId)
      return cloneVNode(field, extra, true)
    })
    return {
      elementId,
      label,
      labelId: resolvedLabelId,
      labelLayoutData: elementProps.labelLayoutData ?? elementProps['label-layout-data'],
      fields,
      fieldIds: rawFields.map((field, index) => String(field.props?.id ?? `${elementId}-f${index}`)),
      fieldLayoutData,
    }
  }
  return { parts }
}
