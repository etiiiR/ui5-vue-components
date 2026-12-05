import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import Ui5ListItemAction from './Ui5ListItemAction.vue'

const meta = {
  title: 'sap.m/ListItemAction',
  component: Ui5ListItemAction,
  args: { id: 'list-item-action', icon: 'sap-icon://add', text: 'Add item' },
  render: args => ({
    components: { Ui5ListItemAction },
    setup() {
      const lastActionPress = ref('')
      return { args, lastActionPress }
    },
    template: '<div><Ui5ListItemAction v-bind="args" @action-press="lastActionPress = $event.getId()" /><output class="list-item-action-press">{{ lastActionPress }}</output></div>',
  }),
} satisfies Meta<typeof Ui5ListItemAction>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Edit: Story = { args: { type: 'Edit' } }
export const Delete: Story = { args: { type: 'Delete' } }
export const Navigation: Story = { args: { type: 'Navigation' } }
