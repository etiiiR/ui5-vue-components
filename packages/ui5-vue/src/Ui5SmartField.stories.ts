import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import { createODataV2InventoryFixture } from '../../../src/samples/odataV2InventoryFixture'
import { Ui5SmartField, useODataContext } from './index'

const meta = { title: 'sap.ui.comp/SmartField', component: Ui5SmartField } satisfies Meta<typeof Ui5SmartField>
export default meta
type Story = StoryObj<typeof meta>

const render: Story['render'] = args => ({
  setup() {
    const model = createODataV2InventoryFixture()
    const { context } = useODataContext(model, '/Products(1)')
    return () => context.value
      ? h('div', { style: { display: 'grid', gap: '1rem' } }, ['ID', args.property, 'Quantity', 'Available', 'StockDate'].map(property =>
          h(Ui5SmartField, { key: property, context: context.value, property, editable: args.editable })))
      : h('p', { role: 'status' }, 'Loading product…')
  },
})

export const DisplayInventory: Story = { args: { property: 'CategoryCode', editable: false }, render }
export const EditInventory: Story = { args: { property: 'CategoryCode', editable: true }, render }
