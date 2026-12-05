import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5ObjectIdentifier from './Ui5ObjectIdentifier.vue'

const meta = {
  title: 'sap.m/ObjectIdentifier',
  component: Ui5ObjectIdentifier,
  args: { title: 'Notebook Basic 15', text: 'HT-1000' },
} satisfies Meta<typeof Ui5ObjectIdentifier>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = {}
export const ActiveTitle: Story = { args: { title: 'Notebook Basic 15', text: 'HT-1000', titleActive: true } }
export const WithBadges: Story = { args: { title: 'Notebook Basic 15', text: 'HT-1000', badgeAttachments: true, badgeNotes: true, badgePeople: true } }
export const TitleOnly: Story = { args: { title: 'Notebook Basic 15', text: '' } }
export const EmptyText: Story = { args: { title: 'Notebook Basic 15', text: '', emptyIndicatorMode: 'On' } }
export const RightToLeft: Story = { args: { title: 'Notebook Basic 15', text: 'جهاز كمبيوتر', textDirection: 'RTL' } }
