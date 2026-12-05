import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h, shallowRef } from 'vue'
import { createODataV2SalesAnalyticalFixture } from '../../../src/samples/odataV2SalesAnalyticalFixture'
import { Ui5Button, Ui5SmartChart, Ui5SmartFilterBar } from './index'

const meta = { title: 'sap.ui.comp/SmartChart', component: Ui5SmartChart } satisfies Meta<typeof Ui5SmartChart>
export default meta
type Story = StoryObj<typeof meta>

export const SalesAnalysis: Story = {
  args: { model: createODataV2SalesAnalyticalFixture(), entitySet: 'Sales', enableAutoBinding: true },
  render: args => ({
    setup() {
      const model = createODataV2SalesAnalyticalFixture()
      const bar = shallowRef<InstanceType<typeof Ui5SmartFilterBar>>()
      const byChannel = shallowRef(false)
      const byVolume = shallowRef(false)
      return () => [
        h(Ui5SmartFilterBar, { ref: bar, model, entitySet: args.entitySet }),
        h(Ui5SmartChart, {
          ...args,
          model,
          smartFilterBar: bar.value,
          dimensions: byChannel.value ? ['Channel'] : undefined,
          measures: byVolume.value ? ['Units'] : undefined,
          header: byChannel.value ? 'Sales by channel' : undefined,
        }, {
          toolbar: () => [
            h(Ui5Button, { text: byChannel.value ? 'Group by region' : 'Group by channel', onPress: () => byChannel.value = !byChannel.value }),
            h(Ui5Button, { text: byVolume.value ? 'Show revenue' : 'Show units sold', onPress: () => byVolume.value = !byVolume.value }),
          ],
        }),
      ]
    },
  }),
}
