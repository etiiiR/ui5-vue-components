import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5Input from './Ui5Input.vue'
import Ui5ResponsiveFlowLayout from './Ui5ResponsiveFlowLayout.vue'

const meta = {
  title: 'sap.ui.layout/ResponsiveFlowLayout',
  component: Ui5ResponsiveFlowLayout,
  render: args => ({
    setup: () => () => h('div', [
      h('h2', { id: 'delivery-address' }, 'Delivery address'),
      h(Ui5ResponsiveFlowLayout, { id: 'rfl', ...args, ariaLabelledBy: ['delivery-address'] }, () => [
        h(Ui5Input, { id: 'street', placeholder: 'Street', layoutData: { minWidth: 180, weight: 3 } }),
        h(Ui5Input, { id: 'number', placeholder: 'Number', layoutData: { minWidth: 90, linebreakable: false } }),
        h(Ui5Input, { id: 'locality', placeholder: 'Locality', layoutData: { minWidth: 160 } }),
        h(Ui5Input, { id: 'country', placeholder: 'Country', layoutData: { linebreak: true } }),
      ]),
    ]),
  }),
} satisfies Meta<typeof Ui5ResponsiveFlowLayout>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
