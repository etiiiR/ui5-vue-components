import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { defineComponent } from 'vue'
import Ui5OverflowToolbarToggleButton from './Ui5OverflowToolbarToggleButton.vue'

const meta = {
  title: 'sap.m/OverflowToolbarToggleButton',
  component: Ui5OverflowToolbarToggleButton,
  args: { text: 'Follow', icon: 'sap-icon://add', pressed: false },
} satisfies Meta<typeof Ui5OverflowToolbarToggleButton>

export default meta
type Story = StoryObj<typeof meta>

export const Toolbar: Story = {
  render: args => defineComponent({ components: { Ui5OverflowToolbarToggleButton }, setup: () => ({ args }), template: '<div class="sapMOTB" style="display:flex;align-items:center;gap:.5rem;width:18rem;height:3rem;padding:.25rem;border:1px solid var(--sapToolbar_BorderColor)"><Ui5OverflowToolbarToggleButton v-bind="args" /><span style="margin-left:auto">Toolbar action</span></div>' }),
}

export const OverflowMenu: Story = {
  args: { inOverflow: true },
  render: args => defineComponent({ components: { Ui5OverflowToolbarToggleButton }, setup: () => ({ args }), template: '<div style="display:inline-flex;align-items:center;padding:.25rem;background:var(--sapList_Background)"><Ui5OverflowToolbarToggleButton v-bind="args" /></div>' }),
}

export const OverflowMenuPressed: Story = {
  args: { inOverflow: true, text: 'Follow', pressed: true },
  render: args => defineComponent({ components: { Ui5OverflowToolbarToggleButton }, setup: () => ({ args }), template: '<div style="display:inline-flex;align-items:center;padding:.25rem;background:var(--sapList_Background)"><Ui5OverflowToolbarToggleButton v-bind="args" /></div>' }),
}
