import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5MenuButton from './Ui5MenuButton.vue'

const meta = {
  title: 'sap.m/MenuButton',
  component: Ui5MenuButton,
  args: {
    id: 'menu-button',
    text: 'Actions',
    menu: { title: 'Actions', items: [{ text: 'Open', icon: 'sap-icon://open-folder' }, { text: 'Save', icon: 'sap-icon://save' }] },
  },
} satisfies Meta<typeof Ui5MenuButton>

export default meta
type Story = StoryObj<typeof meta>

export const Regular: Story = {}
export const Split: Story = { args: { buttonMode: 'Split', text: 'Save', icon: 'sap-icon://save' } }
export const Disabled: Story = { args: { enabled: false } }
