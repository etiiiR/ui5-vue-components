import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import Ui5Calendar from './Ui5Calendar.vue'
import Ui5CalendarLegend from './Ui5CalendarLegend.vue'

const meta = {
  title: 'sap.ui.unified/CalendarLegend',
  component: Ui5CalendarLegend,
  args: { locale: 'en-US' },
  render: args => ({
    components: { Ui5Calendar, Ui5CalendarLegend },
    setup() {
      const selectedDate = ref<Date | null>(new Date(2026, 3, 15))
      const specialDates = [
        { startDate: new Date(2026, 3, 17), type: 'Type03' as const, tooltip: 'Release date' },
        { startDate: new Date(2026, 3, 22), type: 'Type04' as const, tooltip: 'Maintenance' },
      ]
      return { args, selectedDate, specialDates }
    },
    template: '<div class="calendar-legend-fixture"><ui5-calendar id="calendar-legend-example-calendar" v-model="selectedDate" locale="en-US" :special-dates="specialDates" legend="calendar-legend-example" /><ui5-calendar-legend v-bind="args" id="calendar-legend-example" :items="[{ text: \'Release\', type: \'Type03\' }, { text: \'Maintenance\', type: \'Type04\' }]" /></div>',
  }),
} satisfies Meta<typeof Ui5CalendarLegend>

export default meta
type Story = StoryObj<typeof meta>

export const Standard: Story = {}
export const Compact: Story = { decorators: [() => ({ template: '<div class="sapUiSizeCompact"><story /></div>' })] }
