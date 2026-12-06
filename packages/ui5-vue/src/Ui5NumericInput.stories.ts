import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5NumericInput from './Ui5NumericInput.vue'

const meta = {
  title: 'sap.m/NumericInput',
  component: Ui5NumericInput,
  args: { value: 1234.56, displayValuePrecision: 2, width: '15rem', ariaLabel: 'Quantity' },
} satisfies Meta<typeof Ui5NumericInput>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = {}
export const WithUnit: Story = { args: { value: 2, min: 0, max: 10, step: 0.5, description: 'kg' } }
export const ValueState: Story = { args: { value: 2, valueState: 'Error', valueStateText: 'Enter a valid quantity' } }
export const ReadOnly: Story = { args: { editable: false } }
