import type { Ui5ModelBindingContext } from '@ui5-vue/core/ui5ModelContext'
import { useUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import { defineComponent, Fragment, h } from 'vue'

/** Supplies the current row context to one template instance in a bound tile aggregation. */
export const Ui5GenericTileBoundContext = defineComponent({
  name: 'Ui5GenericTileBoundContext',
  props: {
    context: { type: null, required: true },
    modelName: { type: String, required: true },
  },
  setup(boundProps, { slots }) {
    useUi5ModelContext().setBindingContext(boundProps.context as Ui5ModelBindingContext, boundProps.modelName || undefined)
    return () => h(Fragment, null, slots.default?.())
  },
})
