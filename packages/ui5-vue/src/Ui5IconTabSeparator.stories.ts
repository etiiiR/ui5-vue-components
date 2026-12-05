import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5IconTabSeparator from './Ui5IconTabSeparator.vue'

const meta = {
  title: 'sap.m/IconTabSeparator',
  component: Ui5IconTabSeparator,
  render: args => ({
    components: { Ui5IconTabSeparator },
    setup: () => ({ args }),
    template: '<div class="sapMITH" style="display:flex;align-items:center;min-height:3rem"><span>Details</span><Ui5IconTabSeparator v-bind="args"/><span>Attachments</span></div>',
  }),
} satisfies Meta<typeof Ui5IconTabSeparator>

export default meta
type Story = StoryObj<typeof meta>

export const Line: Story = { args: {} }
export const Icon: Story = { args: { icon: 'sap-icon://slim-arrow-right' } }
export const Hidden: Story = { args: { visible: false } }
