import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5CalendarInCard from './Ui5CalendarInCard.vue'
import Ui5PlanningCalendarInCardLegend from './Ui5PlanningCalendarInCardLegend.vue'

const meta = {
  title: 'sap.f/CalendarInCard',
  component: Ui5CalendarInCard,
} satisfies Meta<typeof Ui5CalendarInCard>
export default meta
type Story = StoryObj<typeof meta>

/** The calendar with the card header: Previous, Today, Next and the month / year picker button. */
export const Default: Story = {
  render: () => () => h('div', { style: 'width: 360px' }, [h(Ui5CalendarInCard, { id: 'cic', locale: 'en-US' })]),
}

/** The in-card legend: two visible items and a "More (n)" item for the rest. */
export const InCardLegend: Story = {
  render: () => () => h('div', { style: 'width: 360px' }, [h(Ui5PlanningCalendarInCardLegend, {
    id: 'cicl',
    visibleLegendItemsCount: 2,
    standardItems: ['Today', 'Selected'],
    items: [1, 2, 3, 4].map(index => ({ text: `Item ${index}`, type: `Type0${index}` as 'Type01' })),
  })]),
}
