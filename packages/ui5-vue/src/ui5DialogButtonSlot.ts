import type { PropType, Slot, VNode } from 'vue'
import { cloneVNode, defineComponent, Fragment, isVNode, mergeProps, normalizeClass } from 'vue'

function flattenButtons(nodes: VNode[]): VNode[] {
  return nodes.flatMap(node => node.type === Fragment && Array.isArray(node.children)
    ? flattenButtons(node.children.filter(isVNode))
    : [node])
}

/**
 * Renders a Dialog's slotted begin/end button as a fragment and forwards the toolbar-provided attrs
 * (sapMBarChildFirstChild, disabled state, tracking props) onto each button.
 */
export default defineComponent({
  name: 'Ui5DialogButtonSlot',
  inheritAttrs: false,
  props: {
    content: { type: Function as PropType<Slot>, default: undefined },
    className: { type: String, required: true },
    onInstance: { type: Function as PropType<(instance: unknown) => void>, required: true },
  },
  setup(props, { attrs }) {
    return () => flattenButtons(props.content?.() ?? []).map((button) => {
      const merged = mergeProps(attrs, { class: props.className, ref: (instance: unknown) => props.onInstance(instance) })
      merged.class = [...new Set(normalizeClass(merged.class).split(' ').filter(Boolean))].join(' ')
      return cloneVNode(button, merged, true)
    })
  },
})
