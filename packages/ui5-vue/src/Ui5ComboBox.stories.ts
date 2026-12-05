import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5ComboBox from './Ui5ComboBox.vue'

const items = [
  { key: 'HT-1000', text: 'Notebook Basic 15' },
  { key: 'HT-1001', text: 'Notebook Basic 17' },
  { key: 'HT-2000', text: 'Smartphone 5' },
  { key: 'HT-3000', text: 'Very Best Screens' },
]

const meta = {
  title: 'sap.m/ComboBox',
  component: Ui5ComboBox,
  args: {
    id: 'supplier-combo-box',
    modelValue: 'Very Best Screens',
    selectedKey: 'HT-3000',
    items,
    ariaLabel: 'Supplier',
    width: '18rem',
  },
} satisfies Meta<typeof Ui5ComboBox>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const SecondaryValues: Story = {
  args: {
    showSecondaryValues: true,
    items: items.map((item, index) => ({ ...item, additionalText: `SKU-${index + 1000}` })),
  },
}
export const MaxPickerHeight: Story = {
  args: { maxPickerHeight: '120px' },
}
export const Filtered: Story = {
  args: { modelValue: '', selectedKey: '' },
}
export const ClearIcon: Story = {
  args: { showClearIcon: true },
}
export const Focused: Story = {
  play: ({ canvasElement }) => canvasElement.querySelector('input')?.focus(),
}
export const OpenPicker: Story = {
  play: ({ canvasElement }) => {
    const input = canvasElement.querySelector('input')
    input?.focus()
    input?.dispatchEvent(new KeyboardEvent('keydown', { key: 'F4', bubbles: true, cancelable: true }))
  },
}
export const DisabledOptions: Story = {
  args: {
    items: [
      { key: 'HT-0999', text: 'Discontinued Notebook', enabled: false },
      ...items,
    ],
  },
  play: ({ canvasElement }) => {
    const input = canvasElement.querySelector('input')
    input?.focus()
    input?.dispatchEvent(new KeyboardEvent('keydown', { key: 'F4', bubbles: true, cancelable: true }))
  },
}
export const Disabled: Story = { args: { enabled: false } }
export const ReadOnly: Story = { args: { editable: false } }
export const Error: Story = { args: { valueState: 'Error', valueStateText: 'Select a valid supplier.' } }
export const Compact: Story = {
  decorators: [story => ({
    components: { story },
    template: '<div class="sapUiSizeCompact"><story /></div>',
  })],
}
export const ResponsiveWidth: Story = {
  args: { width: '100%', maxWidth: '24rem' },
  decorators: [story => ({
    components: { story },
    template: '<div style="width: min(100%, 30rem)"><story /></div>',
  })],
}
