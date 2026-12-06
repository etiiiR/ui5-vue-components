import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h, onScopeDispose, shallowRef } from 'vue'
import { createODataV4AggregationFixture, createSalesAggregation } from '../../../src/samples/odataV4AggregationFixture'
import { Ui5Button, Ui5ODataV4Aggregation } from './index'
import Ui5GridTable from './Ui5GridTable.vue'

const meta = { title: 'sap.ui.table/Table/ODataV4Aggregation', id: 'sap-ui-table-plugins-odatav4aggregation', component: Ui5GridTable } satisfies Meta<typeof Ui5GridTable>
export default meta
type Story = StoryObj<typeof meta>

export const GroupAndTotal: Story = {
  render: () => ({
    setup() {
      const binding = createODataV4AggregationFixture().bindList('/Sales', { pageSize: 8 })
      const groupedBy = shallowRef<'Region' | 'Channel'>('Region')
      const plugin = new Ui5ODataV4Aggregation({ aggregation: createSalesAggregation('Region') })
      const columns = [
        { property: 'Region', label: 'Region' },
        { property: 'Channel', label: 'Channel' },
        { property: 'Revenue', label: 'Revenue', hAlign: 'End' as const },
        { property: 'Units', label: 'Units sold', hAlign: 'End' as const },
      ]
      onScopeDispose(() => binding.destroy())
      return () => [
        h(Ui5Button, {
          text: groupedBy.value === 'Region' ? 'Group by channel' : 'Group by region',
          onPress: async () => {
            groupedBy.value = groupedBy.value === 'Region' ? 'Channel' : 'Region'
            await plugin.setAggregation(createSalesAggregation(groupedBy.value))
          },
        }),
        h(Ui5GridTable, { binding, plugins: [plugin], columnDefinitions: columns, rowMode: { type: 'Fixed', rowCount: 8 } }),
      ]
    },
  }),
}
