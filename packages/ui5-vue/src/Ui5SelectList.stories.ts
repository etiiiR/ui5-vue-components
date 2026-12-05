import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5SelectList from './Ui5SelectList.vue'

const meta = {
  title: 'sap.m/SelectList',
  component: Ui5SelectList,
  args: { selectedKey: 'de', showSecondaryValues: true, items: [{ id: 'de', key: 'de', text: 'Germany', additionalText: '+49' }, { id: 'ch', key: 'ch', text: 'Switzerland', additionalText: '+41' }, { id: 'us', key: 'us', text: 'United States', additionalText: '+1' }, { id: 'disabled', key: 'disabled', text: 'Disabled item', enabled: false }] },
} satisfies Meta<typeof Ui5SelectList>
export default meta
type Story = StoryObj<typeof meta>
export const Basic: Story = {}
export const Disabled: Story = { args: { enabled: false } }
export const Plain: Story = { args: { showSecondaryValues: false } }
export const Groups: Story = {
  args: {
    showSecondaryValues: false,
    selectedKey: 'ch',
    items: [
      { id: 'g1', type: 'Separator', text: 'Europe' },
      { id: 'de', key: 'de', text: 'Germany' },
      { id: 'ch', key: 'ch', text: 'Switzerland' },
      { id: 'sep', type: 'Separator', text: '' },
      { id: 'g2', type: 'Separator', text: 'America' },
      { id: 'us', key: 'us', text: 'United States' },
    ],
  },
}
export const Icons: Story = {
  args: {
    showSecondaryValues: false,
    selectedKey: '',
    items: [
      { id: 'home', key: 'home', text: 'Home', icon: 'sap-icon://home' },
      { id: 'mail', key: 'mail', text: 'Mail', icon: 'sap-icon://email' },
      { id: 'cal', key: 'cal', text: 'Calendar', icon: 'sap-icon://appointment', enabled: false },
    ],
  },
}
export const HideDisabled: Story = { args: { hideDisabledItems: true } }
