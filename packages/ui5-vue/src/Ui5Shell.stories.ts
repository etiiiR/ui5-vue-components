import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5Page from './Ui5Page.vue'
import Ui5Shell from './Ui5Shell.vue'
import Ui5Text from './Ui5Text.vue'

const meta = {
  title: 'sap.m/Shell',
  component: Ui5Shell,
  render: args => ({
    components: { Ui5Page, Ui5Shell, Ui5Text },
    setup: () => ({ args }),
    template: '<div style="height:24rem"><Ui5Shell v-bind="args"><Ui5Page title="Application"><Ui5Text text="Shell application content" /></Ui5Page></Ui5Shell></div>',
  }),
} satisfies Meta<typeof Ui5Shell>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = { args: {} }
export const WidthUnlimited: Story = { args: { appWidthLimited: false } }
export const CustomBackground: Story = { args: { backgroundColor: '#e6f2f8', backgroundImage: '/assets/shell-background.png', backgroundRepeat: true, backgroundOpacity: 0.7 } }
