import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import Ui5DateRangeSelection from './Ui5DateRangeSelection.vue'

const meta = {
  title: 'sap.m/DateRangeSelection',
  component: Ui5DateRangeSelection,
  args: { locale: 'en-US', displayFormat: 'medium' },
  render: args => ({
    components: { Ui5DateRangeSelection },
    setup() {
      const value = ref(typeof args.modelValue === 'string' && args.modelValue ? args.modelValue : '2026-10-19 - 2026-10-24')
      return { args, value }
    },
    template: '<ui5-date-range-selection v-bind="args" v-model="value" />',
  }),
} satisfies Meta<typeof Ui5DateRangeSelection>

export default meta
type Story = StoryObj<typeof meta>
export const Standard: Story = {}
export const Compact: Story = { decorators: [() => ({ template: '<div class="sapUiSizeCompact"><story /></div>' })] }
export const Disabled: Story = { args: { enabled: false } }
export const WarningState: Story = { args: { valueState: 'Warning', valueStateText: 'Please review the selected dates.' } }
export const WithFooter: Story = { args: { showFooter: true } }
export const MonthRange: Story = { args: { displayFormat: 'MMM yyyy' } }
export const YearRange: Story = { args: { displayFormat: 'yyyy' } }
export const ReferenceRange: Story = {
  args: {
    displayFormat: 'yyyy/MM/dd',
    delimiter: '#',
    width: '20rem',
    modelValue: '2014-02-16 # 2014-02-27',
    showCurrentDateButton: true,
  },
}
