import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import Ui5MultiComboBox from './Ui5MultiComboBox.vue'

const meta = {
  title: 'sap.m/MultiComboBox',
  component: Ui5MultiComboBox,
  args: {
    id: 'product-categories',
    ariaLabel: 'Product categories',
    showSelectAll: true,
    width: '300px',
    selectedKeys: ['hardware'],
    items: [
      { key: 'hardware', text: 'Hardware', additionalText: '100' },
      { key: 'software', text: 'Software', additionalText: '200' },
      { key: 'services', text: 'Services', additionalText: '300' },
    ],
  },
  render: args => ({
    components: { Ui5MultiComboBox },
    setup() {
      const selected = ref(args.selectedKeys ?? ['hardware'])
      return { args, selected }
    },
    template: '<ui5-multi-combo-box v-bind="args" v-model="selected" />',
  }),
} satisfies Meta<typeof Ui5MultiComboBox>

export default meta
type Story = StoryObj<typeof meta>
export const Standard: Story = {}
export const WithSecondaryValues: Story = { args: { showSecondaryValues: true } }
export const Compact: Story = { decorators: [() => ({ template: '<div class="sapUiSizeCompact"><story /></div>' })] }
export const Disabled: Story = { args: { enabled: false } }
export const VisualParity: Story = {
  args: {
    id: 'MultiComboBoxSuccess',
    placeholder: 'Success',
    valueState: 'Success',
    width: '300px',
    showSelectAll: false,
    selectedKeys: [],
    items: [{ key: '0', text: 'item 0' }, { key: '1', text: 'item 1' }],
  },
}

// Scenarios of the OpenUI5 MultiComboBox sample gallery, with this library's own sample data.
const countries = [
  { key: 'europe', text: 'Europe', separator: true },
  { key: 'ch', text: 'Switzerland', additionalText: 'CH' },
  { key: 'de', text: 'Germany', additionalText: 'DE' },
  { key: 'fr', text: 'France', additionalText: 'FR' },
  { key: 'america', text: 'Americas', separator: true },
  { key: 'ca', text: 'Canada', additionalText: 'CA' },
  { key: 'us', text: 'United States', additionalText: 'US' },
  { key: 'asia', text: 'Asia', separator: true },
  { key: 'jp', text: 'Japan', additionalText: 'JP' },
  { key: 'sg', text: 'Singapore', additionalText: 'SG' },
]
export const Grouping: Story = { args: { ariaLabel: 'Countries', selectedKeys: ['ch'], items: countries, showSelectAll: false } }
export const TwoColumns: Story = { args: { ariaLabel: 'Countries', selectedKeys: [], items: countries.filter(item => !item.separator), showSecondaryValues: true } }
export const SelectAll: Story = { args: { ariaLabel: 'Countries', selectedKeys: [], items: countries.filter(item => !item.separator), showSelectAll: true } }
export const ClearIcon: Story = { args: { ariaLabel: 'Countries', selectedKeys: ['de', 'fr'], items: countries.filter(item => !item.separator), showClearIcon: true } }
export const MaxPickerHeight: Story = { args: { ariaLabel: 'Countries', selectedKeys: [], items: countries.filter(item => !item.separator), maxPickerHeight: '8rem' } }
export const ValueStates: Story = {
  render: args => ({
    components: { Ui5MultiComboBox },
    setup: () => ({ args, items: countries.filter(item => !item.separator) }),
    template: '<div style="display:grid;gap:1rem;width:300px"><ui5-multi-combo-box v-for="state in [\'Error\', \'Warning\', \'Success\', \'Information\']" :key="state" :value-state="state" :placeholder="state" :aria-label="state" :items="items" width="300px" /></div>',
  }),
}
