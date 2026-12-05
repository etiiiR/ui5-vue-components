import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { Ui5SmartTableFilterBar } from './index'
import { h, shallowRef } from 'vue'
import { createODataV2InventoryFixture } from '../../../src/samples/odataV2InventoryFixture'
import { Ui5Button, Ui5SmartFilterBar, Ui5SmartTable } from './index'

const meta = { title: 'sap.ui.comp/SmartTable', component: Ui5SmartTable } satisfies Meta<typeof Ui5SmartTable>
export default meta
type Story = StoryObj<typeof meta>

export const FilteredInventory: Story = {
  args: { model: createODataV2InventoryFixture(), entitySet: 'Products', tableType: 'ResponsiveTable' },
  render: args => ({
    setup() {
      const model = createODataV2InventoryFixture()
      const filter = shallowRef<Ui5SmartTableFilterBar>()
      const table = shallowRef<InstanceType<typeof Ui5SmartTable>>()
      return () => [
        h(Ui5SmartFilterBar, { ref: value => filter.value = value as unknown as Ui5SmartTableFilterBar, model, entitySet: args.entitySet }),
        h(Ui5SmartTable, {
          ...args,
          model,
          ref: value => table.value = value as InstanceType<typeof Ui5SmartTable>,
          header: 'Warehouse inventory',
          smartFilterBar: filter.value,
          enableAutoBinding: true,
          persistencyKey: 'storybook.inventory',
          requestAtLeastFields: 'ID',
          onBeforeRebindTable: ({ bindingParams }) => {
            if (!bindingParams.sorter.length)
              bindingParams.sorter = [{ path: 'Quantity', descending: true }]
          },
        }, {
          actions: () => h(Ui5Button, {
            text: 'Save current layout',
            onPress: () => table.value?.saveVariant('inventory-layout', 'Inventory layout'),
          }),
        }),
      ]
    },
  }),
}
