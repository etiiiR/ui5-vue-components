import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { provide } from 'vue'
import { ui5MenuItemSelectionModeKey } from './ui5MenuItem'
import Ui5MenuItem from './Ui5MenuItem.vue'

const meta = {
  title: 'sap.m/MenuItem',
  component: Ui5MenuItem,
  render: args => ({
    components: { Ui5MenuItem },
    setup() {
      if (args.selected)
        provide(ui5MenuItemSelectionModeKey, 'SingleSelect')
      return { args }
    },
    template: '<div class="sapMMenu" style="display:inline-block;width:max-content;min-width:6.25rem;max-width:100%;border-radius:var(--sapPopover_BorderCornerRadius)"><ul class="sapMMenuList" :class="{ sapMMenuNoIcons: !args.icon }"><Ui5MenuItem v-bind="args"/></ul></div>',
  }),
} satisfies Meta<typeof Ui5MenuItem>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = { args: { text: 'Save', shortcutText: 'Ctrl+S' } }
export const Icon: Story = { args: { text: 'Save', icon: 'sap-icon://save' } }
export const Submenu: Story = { args: { text: 'More options', items: [{ text: 'Nested' }] } }
export const Selected: Story = { args: { text: 'Selected', selected: true } }
export const Disabled: Story = { args: { text: 'Disabled item', enabled: false } }
export const ImageIcon: Story = { args: { text: 'Image', icon: '/pwa-192x192.png' } }
