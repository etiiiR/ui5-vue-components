import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5HorizontalLayout from './Ui5HorizontalLayout.vue'

const meta = {
  title: 'sap.ui.layout/HorizontalLayout',
  component: Ui5HorizontalLayout,
  args: { id: 'hl' },
  render: args => ({
    setup: () => () => h('div', { style: 'width: 20rem' }, [h(Ui5HorizontalLayout, args, {
      default: () => ['Accept', 'Reject', 'Edit', 'Delete', 'Forward', 'Archive'].map(text => h(Ui5Button, { text })),
    })]),
  }),
} satisfies Meta<typeof Ui5HorizontalLayout>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const AllowWrapping: Story = { args: { allowWrapping: true } }
