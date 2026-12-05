import type { PropType } from 'vue'
import type { Ui5DynamicPageAggregationValue } from './ui5DynamicPage'
import { defineComponent } from 'vue'

/** Renders a DynamicPage aggregation value (title, header or content) as given. */
export default defineComponent({
  name: 'Ui5DynamicPageAggregationRenderer',
  props: { value: { type: null as unknown as PropType<Ui5DynamicPageAggregationValue>, default: null } },
  setup: props => () => props.value,
})
