import type { PropType, VNode } from 'vue'
import type { Ui5DynamicPageAggregationValue } from './ui5DynamicPage'
import { cloneVNode, Comment, defineComponent, Fragment, h, isVNode, Text } from 'vue'

// DynamicPage#_getFooter adds sapFDynamicPageActualFooterControl to the footer control itself.
function addClassToFirstControl(nodes: VNode[], className: string): VNode[] | null {
  for (let index = 0; index < nodes.length; index++) {
    const node = nodes[index]!
    if (node.type === Comment || node.type === Text)
      continue
    if (node.type === Fragment && Array.isArray(node.children)) {
      const children = addClassToFirstControl(node.children as VNode[], className)
      return children && [...nodes.slice(0, index), h(Fragment, { key: node.key ?? undefined }, children), ...nodes.slice(index + 1)]
    }
    return nodes.map((item, itemIndex) => itemIndex === index ? cloneVNode(item, { class: className }, true) : item)
  }
  return null
}

/** Renders the DynamicPage footer aggregation with the actual-footer-control class on its first control. */
export default defineComponent({
  name: 'Ui5DynamicPageFooterRenderer',
  props: { value: { type: null as unknown as PropType<Ui5DynamicPageAggregationValue>, default: null } },
  setup: props => () => {
    const nodes = Array.isArray(props.value) ? props.value.filter(isVNode) : isVNode(props.value) ? [props.value] : []
    return addClassToFirstControl(nodes, 'sapFDynamicPageActualFooterControl') ?? h('div', { class: 'sapFDynamicPageActualFooterControl' }, props.value as never)
  },
})
