import type { VNode } from 'vue'
import type { Ui5ResponsiveFlowLayoutData } from '../ui5ResponsiveFlowLayout'
import type { Ui5FormElementParts } from './ui5FormElementParts'
import type { Ui5FormLayoutContainer } from './ui5FormGridLayout'
import { cloneVNode, h } from 'vue'
import Ui5FormElement from '../Ui5FormElement.vue'
import Ui5ResponsiveFlowLayout from '../Ui5ResponsiveFlowLayout.vue'
import { ui5FormContainerHeader, ui5FormContainerLabelled } from './ui5FormGridLayout'

/** The ResponsiveFlowLayoutData of a layoutData value (the other layouts' data is ignored, like getLayoutDataForElement). */
function flowData(data: unknown): Ui5ResponsiveFlowLayoutData | undefined {
  if (!data || typeof data !== 'object')
    return undefined
  return ['minWidth', 'weight', 'linebreak', 'margin', 'linebreakable'].some(key => key in data) ? data as Ui5ResponsiveFlowLayoutData : undefined
}

export interface Ui5FormResponsiveLayoutOptions {
  formId: string
  containers: Ui5FormLayoutContainer[]
  elementParts: (element: VNode, fallbackId: string) => Ui5FormElementParts
}

/**
 * ResponsiveLayout (ResponsiveLayoutRenderer#renderContainers): several containers are the content of the main
 * ResponsiveFlowLayout "--RFLayout"; each container is a ResponsiveLayoutPanel "--Panel" (title, toolbar or expander)
 * around its ResponsiveFlowLayout, or that ResponsiveFlowLayout itself. A container ResponsiveFlowLayout holds one per
 * FormElement with the label and fields (several fields of a labelled element in a "--content--RFLayout").
 */
export function renderUi5FormResponsiveLayout(options: Ui5FormResponsiveLayoutOptions): VNode[] {
  const { containers } = options
  const withMain = containers.length > 1

  function elementLayout(element: VNode, fallbackId: string): VNode | null {
    const visible = element.type !== Ui5FormElement || element.props?.visible !== false
    if (!visible)
      return null
    if (element.type !== Ui5FormElement) {
      // Other content takes the place of an element (with the element default layout data).
      return h(Ui5ResponsiveFlowLayout, { id: `${String(element.props?.id ?? fallbackId)}--RFLayout`, class: 'sapUiRLElement', layoutData: { margin: false } }, () => [element])
    }
    const parts = options.elementParts(element, fallbackId)
    const ownData = flowData(element.props?.layoutData ?? element.props?.['layout-data'])
    const labelData = flowData(parts.labelLayoutData)
    const label = parts.label && labelData ? withLayoutData(parts.label, labelData) : parts.label
    const fields = parts.fields.map((field, index) => {
      const data = flowData(parts.fieldLayoutData[index])
      return data ? withLayoutData(field, data) : field
    })
    let content: VNode[]
    if (!label || fields.length <= 1) {
      content = label ? [label, ...fields] : fields
    }
    else {
      const weight = parts.fieldLayoutData.reduce<number>((sum, data) => sum + (flowData(data)?.weight ?? 1), 0)
      content = [label, h(Ui5ResponsiveFlowLayout, { id: `${parts.elementId}--content--RFLayout`, class: 'sapUiRLElementFields', layoutData: { margin: false, weight } }, () => fields)]
    }
    const labelKey = label ? parts.labelId : null
    return h(Ui5ResponsiveFlowLayout, {
      id: `${parts.elementId}--RFLayout`,
      class: ['sapUiRLElement', { sapUiRLElementWithLabel: Boolean(label) }],
      layoutData: ownData ?? { margin: false },
      contentClass: (key: string, index: number) => index === 0 && key === labelKey ? 'sapUiFormElementLbl' : null,
    }, () => content)
  }

  function containerLayout(container: Ui5FormLayoutContainer): VNode {
    const labelled = ui5FormContainerLabelled(container)
    const ariaLabelledBy = (container.node.props?.ariaLabelledBy ?? container.node.props?.['aria-labelled-by']) as string[] | undefined
    const containerData = flowData(container.layoutData)
    const flow = h(Ui5ResponsiveFlowLayout, {
      id: `${container.id}--RFLayout`,
      class: labelled ? undefined : 'sapUiRLContainer',
      ariaLabelledBy: labelled ? undefined : ariaLabelledBy,
      role: !labelled && withMain && ariaLabelledBy?.length ? 'form' : undefined,
      layoutData: labelled || !withMain ? undefined : containerData,
    }, () => container.elements.map((element, index) => elementLayout(element, `${container.id}-e${index}`)).filter((node): node is VNode => Boolean(node)))
    if (!labelled)
      return flow
    const titleId = !container.toolbarSlot && (container.title || container.titleSlot) ? `${container.id}--title` : undefined
    return h('div', {
      'id': `${container.id}--Panel`,
      'class': ['sapUiRLContainer', { sapUiRLContainerColl: container.expandable && !container.expanded }, container.toolbarSlot ? 'sapUiFormContainerToolbar' : titleId ? 'sapUiFormContainerTitle' : ''],
      'role': 'form',
      'aria-labelledby': [...(ariaLabelledBy ?? []), titleId].filter(Boolean).join(' ') || undefined,
      'layoutData': withMain ? containerData : undefined,
    }, [...ui5FormContainerHeader(container), h('div', { class: 'sapUiRLContainerCont' }, [flow])])
  }

  if (!containers.length)
    return []
  if (!withMain)
    return [containerLayout(containers[0]!)]
  return [h(Ui5ResponsiveFlowLayout, { id: `${options.formId}--RFLayout` }, () => containers.map(containerLayout))]
}

function withLayoutData(node: VNode, data: Ui5ResponsiveFlowLayoutData): VNode {
  // The parts strip the fields' layoutData; the ResponsiveFlowLayout reads it from the vnode again.
  return cloneVNode(node, { layoutData: data })
}
