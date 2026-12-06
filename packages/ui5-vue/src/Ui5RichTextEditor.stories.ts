import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5RichTextEditor from './Ui5RichTextEditor.vue'

const meta = {
  title: 'sap.ui.richtexteditor/RichTextEditor',
  component: Ui5RichTextEditor,
  args: {
    value: '<p>Delivery is scheduled for <strong>Thursday</strong>.</p>',
    height: '16rem',
    showGroupLink: true,
    showGroupUndo: true,
  },
} satisfies Meta<typeof Ui5RichTextEditor>

export default meta
type Story = StoryObj<typeof meta>

export const Editable: Story = {}
export const ReadOnly: Story = { args: { editable: false } }
