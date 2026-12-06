import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import RadialMenuSample from '../../../src/samples/RadialMenuSample.vue'
import Ui5RadialMenu from './Ui5RadialMenu.vue'

const meta = {
  title: 'Extensions/RadialMenu',
  component: Ui5RadialMenu,
  tags: ['autodocs'],
  argTypes: {
    density: { control: 'inline-radio', options: ['Inherit', 'Cozy', 'Compact'] },
  },
  args: {
    label: 'Purchase order actions',
    items: [
      { id: 'open', label: 'Open order', icon: 'document-text' },
      { id: 'edit', label: 'Edit order', icon: 'edit' },
      { id: 'approve', label: 'Approve', icon: 'accept' },
      { id: 'duplicate', label: 'Duplicate', icon: 'copy' },
      { id: 'notes', label: 'View notes', icon: 'discussion-2' },
      {
        id: 'export',
        label: 'Export',
        icon: 'download',
        children: [
          { id: 'pdf', label: 'Export PDF', icon: 'pdf-attachment' },
          { id: 'csv', label: 'Export CSV', icon: 'excel-attachment' },
          { id: 'attachments', label: 'Attachments', icon: 'attachment', disabled: true },
        ],
      },
      { id: 'history', label: 'History', icon: 'history' },
      { id: 'share', label: 'Share', icon: 'action' },
    ],
  },
} satisfies Meta<typeof Ui5RadialMenu>

export default meta
type Story = StoryObj<typeof meta>

export const PurchaseOrderActions: Story = {
  render: args => ({
    setup: () => () => h(RadialMenuSample, args),
  }),
}

export const Compact: Story = {
  ...PurchaseOrderActions,
  args: { density: 'Compact' },
}
