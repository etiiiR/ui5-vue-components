import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import Ui5MaskInput from './Ui5MaskInput.vue'

const meta = {
  title: 'sap.m/MaskInput',
  component: Ui5MaskInput,
  args: { id: 'phone-mask', mask: '(999) 999-9999', placeholderSymbol: '_', placeholder: 'Phone number' },
  render: args => ({
    components: { Ui5MaskInput },
    setup() {
      const value = ref('')
      return { args, value }
    },
    template: '<ui5-mask-input v-bind="args" v-model="value" />',
  }),
  decorators: [() => ({ template: '<div style="padding:1rem"><story /></div>' })],
} satisfies Meta<typeof Ui5MaskInput>

export default meta
type Story = StoryObj<typeof meta>

export const PhoneNumber: Story = {}

export const SerialNumber: Story = {
  args: { id: 'serial-mask', mask: 'aa-9999', placeholderSymbol: '·', placeholder: 'Serial number' },
}

export const Filled: Story = {
  args: { id: 'filled-mask', mask: '(999) 999-9999', modelValue: '(555) 123-4567' },
  render: args => ({ components: { Ui5MaskInput }, setup: () => ({ args }), template: '<ui5-mask-input v-bind="args" />' }),
}

export const ErrorState: Story = {
  args: { id: 'error-mask', mask: '99-99', valueState: 'Error', modelValue: '12-3_' },
  render: args => ({ components: { Ui5MaskInput }, setup: () => ({ args }), template: '<ui5-mask-input v-bind="args" />' }),
}
