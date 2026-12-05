import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h, shallowRef } from 'vue'
import { createODataV2InventoryFixture } from '../../../src/samples/odataV2InventoryFixture'
import { Ui5SmartForm, useODataContext } from './index'

const meta = { title: 'sap.ui.comp/SmartForm', component: Ui5SmartForm } satisfies Meta<typeof Ui5SmartForm>
export default meta
type Story = StoryObj<typeof meta>

export const Inventory: Story = {
  args: {
    title: 'Warehouse product',
    editTogglable: true,
    checkButton: true,
    groups: [
      { key: 'details', title: 'Product details', elements: [{ fields: ['ID'] }, { fields: ['Name'] }, { fields: ['CategoryCode'] }] },
      { key: 'stock', title: 'Stock', elements: [{ fields: ['Quantity'] }, { fields: ['Available'] }, { fields: ['StockDate'] }] },
    ],
  },
  render: args => ({
    setup() {
      const model = createODataV2InventoryFixture()
      const { context } = useODataContext(model, '/Products(1)')
      const status = shallowRef('')
      return () => [
        h('p', 'Select Edit, then clear Product or enter Restricted to try local or service validation. Check summarizes the current field issues.'),
        context.value && h(Ui5SmartForm, {
          ...args,
          context: context.value,
          onChecked: issues => status.value = issues.length ? issues.map(issue => issue.message).join(' ') : 'All fields passed validation.',
          onEditToggled: () => status.value = '',
        }),
        h('p', { role: 'status' }, status.value),
      ]
    },
  }),
}
