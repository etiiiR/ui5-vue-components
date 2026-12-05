import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5ColorPalette from './Ui5ColorPalette.vue'

const meta = {
  title: 'sap.m/ColorPalette',
  component: Ui5ColorPalette,
  args: { id: 'color-palette' },
} satisfies Meta<typeof Ui5ColorPalette>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Selected: Story = { args: { selectedColor: 'darkorange' } }
export const TwoColors: Story = { args: { colors: ['#e9730c', '#107e3e'] } }

export const DefaultAndRecentSections: Story = { args: { selectedColor: 'darkorange' } }
