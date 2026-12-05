import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import Ui5UnifiedMenu from './Ui5UnifiedMenu.vue'

const meta = { title: 'sap.ui.unified/Menu', component: Ui5UnifiedMenu } satisfies Meta<typeof Ui5UnifiedMenu>

export default meta
type Story = StoryObj<typeof meta>
const items = [
  { text: 'New', icon: 'sap-icon://add', shortcutText: 'Ctrl+N' },
  { text: 'Open', icon: 'sap-icon://open-folder', shortcutText: 'Ctrl+O' },
  { text: 'Disabled', enabled: false },
  { text: 'Export', startsSection: true, submenu: [{ text: 'PDF' }, { text: 'Excel' }] },
  { kind: 'group' as const, itemSelectionMode: 'SingleSelect' as const, items: [{ text: 'Small', selected: true }, { text: 'Large' }] },
  { kind: 'group' as const, itemSelectionMode: 'MultiSelect' as const, items: [{ text: 'Bold', selected: true }, { text: 'Italic' }] },
  { kind: 'textField' as const, label: 'Name', value: 'Ada', startsSection: true },
]

export const Default: Story = {
  args: { items },
  render: args => ({
    components: { Ui5UnifiedMenu },
    setup: () => ({ args, open: ref(false), button: ref<HTMLElement | null>(null) }),
    template: '<div style="padding:2rem"><button ref="button" @click="open = !open">Open menu</button><Ui5UnifiedMenu v-bind="args" v-model:open="open" :of="button" /></div>',
  }),
}
