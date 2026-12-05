import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5HeaderContainer from './Ui5HeaderContainer.vue'

const meta = {
  title: 'sap/m/HeaderContainer',
  component: Ui5HeaderContainer,
  args: { showDividers: true, showOverflowItem: true, orientation: 'Horizontal' },
} satisfies Meta<typeof Ui5HeaderContainer>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: args => ({
    components: { Ui5HeaderContainer },
    setup: () => ({ args }),
    template: '<Ui5HeaderContainer v-bind="args" style="width: 700px"><div v-for="item in 6" :key="item" style="display:inline-block;width:180px;height:140px;padding:16px;border:1px solid var(--sapList_BorderColor);background:var(--sapTile_Background)">Header {{ item }}</div></Ui5HeaderContainer>',
  }),
}

export const Busy: Story = {
  args: { busy: true, busyIndicatorDelay: 0 },
}

export const Blocked: Story = {
  args: { blocked: true },
}
