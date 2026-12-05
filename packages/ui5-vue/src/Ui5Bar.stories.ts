import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5Bar from './Ui5Bar.vue'
import Ui5Button from './Ui5Button.vue'

const meta = {
  title: 'sap.m/Bar',
  component: Ui5Bar,
  render: args => ({
    components: { Ui5Bar, Ui5Button },
    setup: () => ({ args }),
    template: `<Ui5Bar v-bind="args">
      <template #left><span class="sapMText sapUiSelectable sapMTextMaxWidth">Back</span></template>
      <template #middle><span class="sapMText sapUiSelectable sapMTextMaxWidth">Page title</span></template>
      <template #right><Ui5Button text="Action" /></template>
    </Ui5Bar>`,
  }),
} satisfies Meta<typeof Ui5Bar>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = {}
export const Header: Story = { args: { design: 'Header' } }
export const SubHeader: Story = { args: { design: 'SubHeader' } }
export const Footer: Story = { args: { design: 'Footer' } }
export const AlignStart: Story = { args: { titleAlignment: 'Start' } }
export const AlignCenter: Story = { args: { titleAlignment: 'Center' } }
export const FlexBox: Story = { args: { enableFlexBox: true } }
export const RightOnly: Story = {
  render: args => ({
    components: { Ui5Bar, Ui5Button },
    setup: () => ({ args }),
    template: `<Ui5Bar v-bind="args"><template #right><Ui5Button text="Action" /></template></Ui5Bar>`,
  }),
}
/** Left and right content wider than the bar: SAP hides the middle placeholder and shrinks the left area. */
export const Overflow: Story = {
  render: args => ({
    components: { Ui5Bar, Ui5Button },
    setup: () => ({ args }),
    template: `<div style="width:14rem"><Ui5Bar v-bind="args">
      <template #left><span class="sapMText sapUiSelectable sapMTextMaxWidth">A long back label</span></template>
      <template #middle><span class="sapMText sapUiSelectable sapMTextMaxWidth">Page title</span></template>
      <template #right><Ui5Button text="Action" /><Ui5Button text="Second" /></template>
    </Ui5Bar></div>`,
  }),
}
