import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5ComboBoxTextField from './Ui5ComboBoxTextField.vue'

const meta = {
  title: 'sap.m/ComboBoxTextField',
  component: Ui5ComboBoxTextField,
  args: {
    id: 'combo-box-text-field',
    value: 'Very Best Screens',
    ariaLabel: 'Supplier',
    width: '12rem',
  },
} satisfies Meta<typeof Ui5ComboBoxTextField>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Focused: Story = {
  play: ({ canvasElement }) => canvasElement.querySelector('input')?.focus(),
}
export const Disabled: Story = { args: { enabled: false } }
export const ReadOnly: Story = { args: { editable: false } }
export const WithoutButton: Story = { args: { showButton: false } }
export const Labeled: Story = {
  args: { id: 'combo-box-text-field-labeled', ariaLabelledBy: 'combo-box-text-field-label' },
  decorators: [story => ({
    components: { story },
    template: '<div><span id="combo-box-text-field-label">Supplier</span><story /></div>',
  })],
}
export const Error: Story = { args: { valueState: 'Error', valueStateText: 'Enter a valid supplier.' } }
export const Compact: Story = {
  decorators: [story => ({
    components: { story },
    template: '<div class="sapUiSizeCompact"><story /></div>',
  })],
}
