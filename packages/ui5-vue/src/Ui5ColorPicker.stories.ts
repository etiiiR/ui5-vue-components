import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5ColorPicker from './Ui5ColorPicker.vue'

const meta = {
  title: 'sap.ui.unified/ColorPicker',
  component: Ui5ColorPicker,
  args: { colorString: '#ff8800' },
  argTypes: { mode: { control: 'inline-radio', options: ['HSV', 'HSL'] }, displayMode: { control: 'inline-radio', options: ['Default', 'Large', 'Simplified'] } },
} satisfies Meta<typeof Ui5ColorPicker>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const HSL: Story = { args: { mode: 'HSL', colorString: 'hsl(210, 60%, 40%)' } }
export const Simplified: Story = { args: { displayMode: 'Simplified' } }
export const WithAlpha: Story = { args: { colorString: 'rgba(0, 120, 200, 0.5)' } }
