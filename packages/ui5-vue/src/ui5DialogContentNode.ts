import type { Ui5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import type { PropType, VNodeChild } from 'vue'
import { provideUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import { defineComponent, Fragment, h } from 'vue'

export default defineComponent({
  name: 'Ui5DialogContentNode',
  props: {
    node: { type: null as unknown as PropType<VNodeChild>, required: true },
    modelContext: { type: Object as PropType<Ui5ModelContext>, required: true },
  },
  setup(props) {
    provideUi5ModelContext(props.modelContext)
    return () => h(Fragment, null, [props.node])
  },
})
