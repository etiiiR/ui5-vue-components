import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { defineComponent } from 'vue'
import Ui5OverflowToolbarButton from './Ui5OverflowToolbarButton.vue'

const meta = {
  title: 'sap.m/OverflowToolbarButton',
  component: Ui5OverflowToolbarButton,
  args: { text: 'Save', icon: 'sap-icon://save', tooltip: 'Save' },
} satisfies Meta<typeof Ui5OverflowToolbarButton>

export default meta
type Story = StoryObj<typeof meta>

const renderButton: NonNullable<Story['render']> = args => defineComponent({ components: { Ui5OverflowToolbarButton }, setup: () => ({ args }), template: '<div style="display:inline-flex;align-items:center;padding:.25rem;background:var(--sapList_Background)"><Ui5OverflowToolbarButton v-bind="args" /></div>' })

export const Toolbar: Story = {
  render: args => defineComponent({ components: { Ui5OverflowToolbarButton }, setup: () => ({ args }), template: '<div class="sapMOTB" style="display:flex;align-items:center;gap:.5rem;width:18rem;height:3rem;padding:.25rem;border:1px solid var(--sapToolbar_BorderColor)"><Ui5OverflowToolbarButton v-bind="args" /><span style="margin-left:auto">Toolbar action</span></div>' }),
}
export const OverflowMenu: Story = { args: { inOverflow: true }, render: renderButton }
export const OverflowMenuWithTooltip: Story = { args: { inOverflow: true, tooltip: 'More information' }, render: renderButton }
