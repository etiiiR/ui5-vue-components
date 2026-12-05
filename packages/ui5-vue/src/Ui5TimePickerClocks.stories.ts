import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5TimePickerClocks from './Ui5TimePickerClocks.vue'
import Ui5TimePickerInputs from './Ui5TimePickerInputs.vue'

const meta = {
  title: 'sap.m/TimePickerClocks',
  component: Ui5TimePickerClocks,
} satisfies Meta<typeof Ui5TimePickerClocks>
export default meta
type Story = StoryObj<typeof meta>

/** The clock view of the TimePicker popup: hours, minutes and seconds buttons above the dial. */
export const Default: Story = {
  render: () => () => h('div', { style: 'width: 400px' }, [h(Ui5TimePickerClocks, { id: 'tpc', value: '14:30:15' })]),
}
/** The numeric input view of the TimePicker popup. */
export const Inputs: Story = {
  render: () => () => h('div', { style: 'width: 400px' }, [h(Ui5TimePickerInputs, { id: 'tpi', value: '14:30:15' })]),
}

/** The 12-hour faces: hours 1 to 12 with the AM / PM switch (the value stays 24-hour). */
export const Hours12: Story = {
  render: () => () => h('div', { style: 'width: 400px' }, [h(Ui5TimePickerClocks, { id: 'tpc12', value: '14:30:15', hours12: true }), h(Ui5TimePickerInputs, { id: 'tpi12', value: '14:30:15', hours12: true })]),
}
