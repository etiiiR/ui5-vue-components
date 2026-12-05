import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5Currency from './Ui5Currency.vue'

const meta = {
  title: 'sap.ui.unified/Currency',
  component: Ui5Currency,
  args: { value: 1234.56, currency: 'EUR' },
} satisfies Meta<typeof Ui5Currency>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const IsoCurrencyCode: Story = {
  args: { value: 1234.56, currency: 'USD', useSymbol: false },
}
