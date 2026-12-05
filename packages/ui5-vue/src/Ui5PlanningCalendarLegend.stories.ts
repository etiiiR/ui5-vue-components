import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5PlanningCalendarLegend from './Ui5PlanningCalendarLegend.vue'

const meta = { title: 'sap.m/PlanningCalendarLegend', component: Ui5PlanningCalendarLegend } satisfies Meta<typeof Ui5PlanningCalendarLegend>

export default meta
type Story = StoryObj<typeof meta>

const render = (args: object) => ({ components: { Ui5PlanningCalendarLegend }, setup: () => ({ args }), template: '<div style="width:600px"><Ui5PlanningCalendarLegend v-bind="args" /></div>' })
export const Default: Story = {
  args: {
    items: [{ text: 'Team meeting', type: 'Type01' }, { text: 'Holiday', color: '#ff0000' }],
    appointmentItems: [{ text: 'Call', type: 'Type05' }, { text: 'Review', type: 'Type06' }],
  },
  render,
}
export const CustomHeaders: Story = { args: { ...Default.args, itemsHeader: 'Days', appointmentItemsHeader: 'Events' }, render }
export const OnlyStandardItems: Story = { args: { standardItems: ['Today', 'Selected'] }, render }
export const ColumnWidth: Story = { args: { ...Default.args, columnWidth: '180px' }, render }
