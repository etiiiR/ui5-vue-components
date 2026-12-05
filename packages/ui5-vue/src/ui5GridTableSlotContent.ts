import type { PropType, VNodeChild } from 'vue'
import { cloneVNode, defineComponent, isVNode } from 'vue'

export type Ui5GridTableControlRefHandler = (instance: unknown | null) => void

/** Puts the control ref on the first component vnode of a cell or slot content (the cell's control). */
export function attachUi5GridTableControlRef(content: VNodeChild, controlRef: Ui5GridTableControlRefHandler): VNodeChild {
  let hasControlRef = false
  const attach = (child: VNodeChild): VNodeChild => {
    if (Array.isArray(child))
      return child.map(attach)
    if (!isVNode(child))
      return child
    if (!hasControlRef && (typeof child.type === 'object' || typeof child.type === 'function')) {
      hasControlRef = true
      return cloneVNode(child, { ref: controlRef }, true)
    }
    if (Array.isArray(child.children)) {
      const clonedChild = cloneVNode(child)
      clonedChild.children = child.children.map(attach) as typeof clonedChild.children
      return clonedChild
    }
    return child
  }
  return attach(content)
}

/** Renders slot or aggregation content of the GridTable (title, toolbar, headers, no-data, footer). */
export default defineComponent({
  name: 'Ui5GridTableSlotContent',
  props: {
    render: { type: Function as PropType<() => VNodeChild>, required: true },
    controlRef: { type: Function as PropType<Ui5GridTableControlRefHandler>, required: false },
  },
  setup: props => () => {
    const content = props.render()
    return props.controlRef ? attachUi5GridTableControlRef(content, props.controlRef) : content
  },
})
