import type { PropType, VNode } from 'vue'
import { cloneVNode, defineComponent } from 'vue'

/** Renders a Dialog begin/end button given as a vnode (the beginButton/endButton aggregation). */
export default defineComponent({
  name: 'Ui5DialogButtonNode',
  props: {
    node: { type: null as unknown as PropType<VNode>, required: true },
    className: { type: String, required: true },
    onInstance: { type: Function as PropType<(instance: unknown) => void>, required: true },
  },
  setup(props) {
    return () => cloneVNode(props.node, { class: props.className, ref: instance => props.onInstance(instance) }, true)
  },
})
