import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5CodeEditor from './Ui5CodeEditor.vue'

const meta = {
  title: 'sap.ui.codeeditor/CodeEditor',
  component: Ui5CodeEditor,
  args: { value: 'const total = 2 * 3\nconsole.log(total)', width: '32rem', height: '10rem' },
} satisfies Meta<typeof Ui5CodeEditor>

export default meta
type Story = StoryObj<typeof meta>

export const JavaScript: Story = {}
export const ReadOnlyJson: Story = { args: { type: 'json', editable: false, value: '{\n  "status": "Ready"\n}' } }
