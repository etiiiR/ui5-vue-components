import type { PropType, VNode } from 'vue'
import { cloneVNode, defineComponent } from 'vue'

/** Renders Dialog buttons from its Vue-first buttons aggregation. */
export default defineComponent({
  name: 'Ui5DialogButtons',
  props: { items: { type: Array as PropType<VNode[]>, required: true } },
  setup(props) {
    return () => props.items.map(button => cloneVNode(button, { class: 'sapMBarChild' }))
  },
})
