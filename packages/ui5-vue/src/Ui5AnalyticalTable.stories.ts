import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h, shallowRef } from 'vue'
import { createODataV2SalesAnalyticalFixture } from '../../../src/samples/odataV2SalesAnalyticalFixture'
import { Ui5AnalyticalColumn, Ui5AnalyticalTable, Ui5Button } from './index'

const meta = { title: 'sap.ui.table/AnalyticalTable', component: Ui5AnalyticalTable } satisfies Meta<typeof Ui5AnalyticalTable>
export default meta
type Story = StoryObj<typeof meta>

export const GroupedSales: Story = {
  args: { model: createODataV2SalesAnalyticalFixture(), entitySet: 'Sales' },
  render: args => ({
    setup() {
      const model = createODataV2SalesAnalyticalFixture()
      const groupedBy = shallowRef('Region')
      const columns = [
        new Ui5AnalyticalColumn({ leadingProperty: 'Region', showIfGrouped: true }),
        new Ui5AnalyticalColumn({ leadingProperty: 'Channel', showIfGrouped: true }),
        new Ui5AnalyticalColumn({ leadingProperty: 'Revenue', summed: true }),
        new Ui5AnalyticalColumn({ leadingProperty: 'Units', summed: true }),
      ]
      return () => [
        h(Ui5Button, {
          text: groupedBy.value === 'Region' ? 'Group by channel' : 'Group by region',
          onPress: () => groupedBy.value = groupedBy.value === 'Region' ? 'Channel' : 'Region',
        }),
        h(Ui5AnalyticalTable, {
          ...args,
          model,
          columns,
          groupLevels: [groupedBy.value],
          rowMode: { type: 'Fixed', rowCount: 8 },
          ariaLabel: 'Sales analysis',
        }),
      ]
    },
  }),
}
