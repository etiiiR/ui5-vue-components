import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5MessageStrip from './Ui5MessageStrip.vue'

const meta = {
  title: 'sap.m/MessageStrip',
  component: Ui5MessageStrip,
  args: { text: 'The document was saved successfully.', type: 'Success', showIcon: true },
  argTypes: {
    type: { control: 'select', options: ['Information', 'Success', 'Warning', 'Error'] },
    colorSet: { control: 'select', options: ['Default', 'ColorSet1', 'ColorSet2'] },
    colorScheme: { control: { type: 'number', min: 1, max: 10 } },
  },
} satisfies Meta<typeof Ui5MessageStrip>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = {}
export const Closable: Story = { args: { text: 'Your changes have not been saved.', type: 'Warning', showIcon: true, showCloseButton: true } }
export const Error: Story = { args: { text: 'The requested data could not be loaded.', type: 'Error', showIcon: true } }
export const WithoutIcon: Story = { args: { text: 'Information without a leading icon.', type: 'Information', showIcon: false } }
export const Formatted: Story = { args: { text: '<strong>Deployment successful!</strong> <em>Check status</em>', type: 'Success', showIcon: true, enableFormattedText: true } }
export const ColorSetOne: Story = { args: { text: 'ColorSet1 scheme 3.', colorSet: 'ColorSet1', colorScheme: 3, customIcon: 'sap-icon://alert', showIcon: true, showCloseButton: true } }
export const ColorSetTwo: Story = { args: { text: 'ColorSet2 scheme 7.', colorSet: 'ColorSet2', colorScheme: 7, customIcon: 'sap-icon://information', showIcon: true } }
export const WithLink: Story = {
  render: args => ({
    components: { Ui5MessageStrip },
    setup: () => ({ args }),
    template: '<Ui5MessageStrip v-bind="args"><template #link><a href="https://example.com" class="sapMLnk">Learn more</a></template></Ui5MessageStrip>',
  }),
  args: { text: 'Read the release notes.', type: 'Information', showIcon: true },
}
