import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5VerticalLayout from './Ui5VerticalLayout.vue'

const meta = {
  title: 'sap.ui.layout/VerticalLayout',
  component: Ui5VerticalLayout,
  args: { id: 'vl' },
  render: args => ({
    setup: () => () => h(Ui5VerticalLayout, args, {
      default: () => ['Accept', 'Reject', 'Edit with a longer text'].map(text => h(Ui5Button, { text })),
    }),
  }),
} satisfies Meta<typeof Ui5VerticalLayout>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Width: Story = { args: { width: '20rem' } }
export const ContentPadding: Story = { args: { class: 'sapUiContentPadding' } as Record<string, unknown> }
