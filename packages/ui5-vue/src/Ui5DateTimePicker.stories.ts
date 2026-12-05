import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import Ui5DateTimePicker from './Ui5DateTimePicker.vue'

const meta = {
  title: 'sap.m/DateTimePicker',
  component: Ui5DateTimePicker,
  args: { id: 'appointment', locale: 'en-US', ariaLabel: 'Appointment', valueFormat: 'yyyy-MM-dd\'T\'HH:mm:ss', showCurrentTimeButton: true },
  render: args => ({
    components: { Ui5DateTimePicker },
    setup() {
      const value = ref('2026-10-19T14:30:00')
      return { args, value }
    },
    template: '<ui5-date-time-picker v-bind="args" v-model="value" />',
  }),
} satisfies Meta<typeof Ui5DateTimePicker>

export default meta
type Story = StoryObj<typeof meta>
export const Standard: Story = {}
export const WithTimezone: Story = { args: { showTimezone: true, timezone: 'Europe/Berlin' } }
export const Compact: Story = { decorators: [() => ({ template: '<div class="sapUiSizeCompact"><story /></div>' })] }
export const Disabled: Story = { args: { enabled: false } }
