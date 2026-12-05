import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5FixFlex from './Ui5FixFlex.vue'
import Ui5Text from './Ui5Text.vue'

const meta = {
  title: 'sap.ui.layout/FixFlex',
  component: Ui5FixFlex,
  args: { id: 'ff' },
  render: args => ({
    setup: () => () => h('div', { style: 'width: 600px; height: 300px' }, [h(Ui5FixFlex, args, {
      fixContent: () => [h(Ui5Button, { text: 'Fixed button' }), h(Ui5Text, { text: 'Fixed text' })],
      flexContent: () => h(Ui5Text, { text: 'Flexible content' }),
    })]),
  }),
} satisfies Meta<typeof Ui5FixFlex>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const HorizontalFlexFirst: Story = { args: { vertical: false, fixFirst: false, fixContentSize: '200px', minFlexSize: 100 } }
export const MinFlexSizeScrolling: Story = { args: { minFlexSize: 400 } }
