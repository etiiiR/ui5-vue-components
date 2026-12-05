import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5InfoLabel from './Ui5InfoLabel.vue'

const meta = {
  title: 'sap.tnt/InfoLabel',
  component: Ui5InfoLabel,
  args: { id: 'il', text: 'In progress', colorScheme: 7 },
  argTypes: { renderMode: { control: 'inline-radio', options: ['Loose', 'Narrow'] }, colorScheme: { control: { type: 'range', min: 1, max: 10 } } },
} satisfies Meta<typeof Ui5InfoLabel>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Narrow: Story = { args: { renderMode: 'Narrow', text: 'Narrow' } }
export const DisplayOnly: Story = { args: { displayOnly: true, text: 'Display only' } }
export const WithIcon: Story = { args: { icon: 'sap-icon://accept', text: 'Approved', colorScheme: 8 } }
export const IconOnly: Story = { args: { icon: 'sap-icon://flag', text: '' } }
/** All ten color schemes. */
export const ColorSchemes: Story = {
  render: () => ({
    components: { Ui5InfoLabel },
    template: `<div style="display:flex;gap:.5rem;flex-wrap:wrap"><Ui5InfoLabel v-for="n in 10" :id="'il' + n" :key="n" :text="'Scheme ' + n" :color-scheme="n" /></div>`,
  }),
}
