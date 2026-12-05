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
