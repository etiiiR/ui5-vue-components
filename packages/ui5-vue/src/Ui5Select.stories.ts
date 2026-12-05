import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5Select from './Ui5Select.vue'

const meta = {
  title: 'sap.m/Select',
  component: Ui5Select,
  args: {
    modelValue: 'Very Best Screens',
    ariaLabel: 'Supplier',
    items: ['Very Best Screens', 'Smartcards', 'Technocom'],
    width: '100%',
  },
} satisfies Meta<typeof Ui5Select>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Disabled: Story = {
  args: {
    enabled: false,
    modelValue: '1000',
    ariaLabel: 'Supplier',
    items: [
      { key: '1000', text: 'Market Hall Bern' },
      { key: '1001', text: 'Market Hall Zürich' },
      { key: '1002', text: 'Cedar Express Basel' },
    ],
  },
}

export const Error: Story = {
  args: { valueState: 'Error', valueStateText: 'Select a valid supplier.' },
}

export const Required: Story = {
  args: { required: true, ariaLabel: 'Required supplier' },
}

export const Busy: Story = {
  args: {
    busy: true,
    busyIndicatorDelay: 0,
    ariaLabel: 'Loading suppliers',
    modelValue: '1000',
    items: [
      { key: '1000', text: 'Market Hall Bern', additionalText: '1000' },
      { key: '1001', text: 'Market Hall Zürich', additionalText: '1001' },
      { key: '1002', text: 'Cedar Express Basel', additionalText: '1002' },
    ],
  },
}

export const Blocked: Story = {
  args: { blocked: true, ariaLabel: 'Blocked supplier' },
}

export const LabelledBy: Story = {
  render: () => ({
    components: { Ui5Select },
    template: '<div><label id="supplier-label">Supplier</label><Ui5Select id="labelled-by-select" :aria-labelled-by="[\'supplier-label\']" :items="[\'Cedar\', \'Midtown\']" model-value="Cedar" /></div>',
  }),
}

export const RightAlignedRTL: Story = {
  args: { textAlign: 'End', textDirection: 'RTL', ariaLabel: 'RTL supplier' },
}

export const SecondaryValues: Story = {
  args: {
    modelValue: '1000',
    showSecondaryValues: true,
    columnRatio: '3:2',
    items: [
      { key: '1000', text: 'Market Hall Bern', additionalText: '1000' },
      { key: '1001', text: 'Market Hall Zürich', additionalText: '1001' },
      { key: '1002', text: 'Cedar Express Basel', additionalText: '1002' },
    ],
  },
}

export const ReadOnlySecondaryValues: Story = {
  args: {
    editable: false,
    modelValue: '1000',
    showSecondaryValues: true,
    twoColumnSeparator: 'Dash',
    columnRatio: '3:2',
    items: [
      { key: '1000', text: 'Market Hall Bern', additionalText: '1000' },
      { key: '1001', text: 'Market Hall Zürich', additionalText: '1001' },
      { key: '1002', text: 'Cedar Express Basel', additionalText: '1002' },
    ],
  },
}

export const AutoAdjustWidth: Story = {
  args: {
    autoAdjustWidth: true,
    width: '80%',
    maxWidth: '200px',
    modelValue: 'auto',
    items: [
      { key: 'auto', text: 'Market Hall Bern offers a broad range of regional products, fresh food, household essentials, and seasonal promotions.' },
      { key: '1001', text: 'Market Hall Zürich' },
      { key: '1002', text: 'Cedar Express Basel' },
    ],
  },
}

export const IconOnly: Story = {
  args: {
    type: 'IconOnly',
    icon: 'sap-icon://search',
    tooltip: 'Search suppliers',
    ariaLabel: 'Search suppliers',
    width: '12rem',
    maxWidth: '3rem',
    modelValue: '1000',
    items: [
      { key: '1000', text: 'Market Hall Bern' },
      { key: '1001', text: 'Market Hall Zürich' },
    ],
  },
}

export const WrappingItems: Story = {
  args: {
    modelValue: 'long',
    width: '14rem',
    wrapItemsText: true,
    items: [
      { key: 'long', text: 'Market Hall Bern offers a broad range of regional products, fresh food, household essentials, and seasonal promotions.' },
      { key: 'other', text: 'Short item' },
      { key: 'third', text: 'Another short item' },
    ],
  },
}

export const GroupedItems: Story = {
  args: {
    modelValue: 'AR',
    ariaLabel: 'Country',
    items: [
      { id: 'popular', type: 'Separator', text: 'Popular Countries' },
      { key: 'AR', text: 'Argentina' },
      { key: 'AL', text: 'Albania' },
      { key: 'AU', text: 'Australia' },
      { id: 'other', type: 'Separator', text: 'Other Countries' },
      { key: 'AT', text: 'Austria' },
      { key: 'BE', text: 'Belgium' },
    ],
  },
}
