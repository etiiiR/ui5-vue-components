import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5OverflowToolbarMenuButton from './Ui5OverflowToolbarMenuButton.vue'

const meta = {
  title: 'sap.m/OverflowToolbarMenuButton',
  component: Ui5OverflowToolbarMenuButton,
  args: {
    id: 'overflow-menu-button',
    text: 'Actions',
    icon: 'sap-icon://action-settings',
    menu: { title: 'Actions', items: [{ text: 'Open' }, { text: 'Save' }] },
  },
} satisfies Meta<typeof Ui5OverflowToolbarMenuButton>

export default meta
type Story = StoryObj<typeof meta>

export const InToolbar: Story = {}
export const InOverflow: Story = { args: { inOverflow: true } }
export const ExplicitTooltip: Story = { args: { tooltip: 'Configure actions' } }
