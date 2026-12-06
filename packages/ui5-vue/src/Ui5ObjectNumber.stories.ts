import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h, ref } from 'vue'
import Ui5ObjectNumber from './Ui5ObjectNumber.vue'

const meta = {
  title: 'sap.m/ObjectNumber',
  component: Ui5ObjectNumber,
  render: args => ({ setup: () => () => h('span', { style: { display: 'inline-block' } }, [h(Ui5ObjectNumber, { ...args, visible: true })]) }),
  args: { number: '1,234.56', unit: 'EUR', visible: true },
} satisfies Meta<typeof Ui5ObjectNumber>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Success: Story = { args: { state: 'Success' } }
export const Warning: Story = { args: { state: 'Warning' } }
export const Error: Story = { args: { state: 'Error' } }
export const Information: Story = { args: { state: 'Information' } }
export const Inverted: Story = { args: { state: 'Success', inverted: true } }
export const Active: Story = { args: { active: true } }
export const RightToLeft: Story = { args: { textDirection: 'RTL' } }
export const UnitFallback: Story = { args: { number: '42', numberUnit: 'items', unit: null } }
export const EmptyIndicator: Story = { args: { number: null, unit: null, emptyIndicatorMode: 'On' } }
export const Currency: Story = { args: { number: '1234.567', unit: 'EUR', displayMode: 'Currency' } }
export const CurrencyCode: Story = { args: { number: '1234.567', unit: 'JPY', displayMode: 'Currency', maxPrecision: 3, useSymbol: false } }
export const Unit: Story = { args: { number: '1234.567', unit: 'kg', displayMode: 'Unit', maxPrecision: 1 } }
export const InteractionProbe: Story = {
  render: () => ({
    components: { Ui5ObjectNumber },
    setup() {
      const pressCount = ref(0)
      return { pressCount }
    },
    template: '<div><Ui5ObjectNumber id="object-number-interaction" number="42" unit="items" active @press="pressCount++" /><output id="object-number-press-count">{{ pressCount }}</output></div>',
  }),
}
