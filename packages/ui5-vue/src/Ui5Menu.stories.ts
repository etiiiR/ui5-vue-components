import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { Ui5MenuPublicApi } from './ui5Menu'
import { ref } from 'vue'
import Ui5Menu from './Ui5Menu.vue'

const meta = {
  title: 'sap.m/Menu',
  component: Ui5Menu,
  render: args => ({
    components: { Ui5Menu },
    setup: () => ({ args, menu: ref<Ui5MenuPublicApi | null>(null) }),
    template: '<div style="padding:2rem"><button id="menu-opener" type="button" @click="menu?.openBy($event.currentTarget)">Open menu</button><Ui5Menu ref="menu" v-bind="args"/></div>',
  }),
  args: {
    id: 'story-menu',
    title: 'Actions',
    items: [
      { text: 'Open', icon: 'sap-icon://open-folder', key: 'open' },
      { text: 'Save', icon: 'sap-icon://save', shortcutText: 'Ctrl+S', key: 'save' },
      { text: 'More options', items: [{ text: 'Duplicate', key: 'duplicate' }] },
    ],
  },
} satisfies Meta<typeof Ui5Menu>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const DisabledItem: Story = {
  args: { items: [{ text: 'Open' }, { text: 'Unavailable', enabled: false }, { text: 'Delete', icon: 'sap-icon://delete' }] },
}
export const SelectedItems: Story = {
  args: { items: [{ text: 'View A', selected: true, key: 'a' }, { text: 'View B', selected: false, key: 'b' }] },
}
