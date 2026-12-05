import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5BusyIndicator from './Ui5BusyIndicator.vue'

const meta = {
  title: 'sap.m/BusyIndicator',
  component: Ui5BusyIndicator,
  args: { text: 'Loading data' },
} satisfies Meta<typeof Ui5BusyIndicator>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const WithoutText: Story = { args: { text: '' } }
export const Large: Story = { args: { size: '2rem' } }
export const CustomIcon: Story = { args: { text: 'Loading data', customIcon: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 44 44%22%3E%3Ccircle cx=%2222%22 cy=%2222%22 r=%2218%22 fill=%22%230a6ed1%22/%3E%3C/svg%3E', customIconRotationSpeed: 0, customIconDensityAware: false, customIconWidth: '32px', customIconHeight: '28px' } }
export const LongTextRTL: Story = { args: { text: 'Loading a large collection of records for the selected workspace', textDirection: 'RTL' } }
export const StyleOverride: Story = { args: { text: 'Loading data', class: 'busy-indicator-visual-override', style: { padding: '4px', border: '1px solid #0a6ed1' } } }
