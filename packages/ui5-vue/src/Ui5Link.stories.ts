import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5Link from './Ui5Link.vue'

const meta = {
  title: 'sap.m/Link',
  component: Ui5Link,
  args: { text: 'Open details', href: 'https://example.com', visible: true },
} satisfies Meta<typeof Ui5Link>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Subtle: Story = { args: { subtle: true } }
export const Emphasized: Story = { args: { emphasized: true } }
export const Disabled: Story = { args: { enabled: false } }
export const RightToLeft: Story = { args: { text: 'فتح التفاصيل', textDirection: 'RTL' } }
export const EmptyIndicator: Story = { args: { text: '', emptyIndicatorMode: 'On' } }
export const Wrapping: Story = { args: { text: 'A long link that wraps when the available width is narrow', width: '8rem', wrapping: true } }
export const Action: Story = { args: { text: 'Run action', href: null, accessibleRole: 'Button' } }
export const WithIcons: Story = { args: { text: 'Open details', icon: 'sap-icon://sys-help', endIcon: 'sap-icon://slim-arrow-right' } }
export const Overlay: Story = { args: { reactiveAreaMode: 'Overlay' } }
