import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5MessagePage from './Ui5MessagePage.vue'

const meta = { title: 'sap.m/MessagePage', component: Ui5MessagePage, parameters: { layout: 'fullscreen' } } satisfies Meta<typeof Ui5MessagePage>

export default meta
type Story = StoryObj<typeof meta>
const frame = (args: object, slots = {}) => ({ components: { Ui5MessagePage }, setup: () => ({ args, slots }), template: '<div style="height:30rem"><Ui5MessagePage v-bind="args"><template v-for="(slot, name) in slots" #[name]><component :is="slot" /></template></Ui5MessagePage></div>' })

export const Default: Story = { render: args => frame(args) }
export const WithHeaderAndButtons: Story = {
  args: { title: 'Orders', showNavButton: true, text: 'No orders found', description: 'Try other filter settings.', icon: 'sap-icon://sales-order' },
  render: args => frame(args, { buttons: () => [h(Ui5Button, { text: 'Retry', type: 'Emphasized' }), h(Ui5Button, { text: 'Back' })] }),
}
export const FormattedDescription: Story = { args: { enableFormattedText: true, description: 'Contact <strong>support</strong> or <a href="https://example.com">read the docs</a>.' }, render: args => frame(args) }
export const NoHeader: Story = { args: { showHeader: false }, render: args => frame(args) }
