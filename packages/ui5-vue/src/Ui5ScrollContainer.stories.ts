import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5ScrollContainer from './Ui5ScrollContainer.vue'

const meta = {
  title: 'sap/m/ScrollContainer',
  component: Ui5ScrollContainer,
  args: { width: '24rem', height: '12rem', horizontal: true, vertical: true },
} satisfies Meta<typeof Ui5ScrollContainer>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: args => ({
    components: { Ui5ScrollContainer },
    setup: () => ({ args }),
    template: '<Ui5ScrollContainer v-bind="args"><div style="width:800px;height:400px;padding:16px">Scrollable content</div></Ui5ScrollContainer>',
  }),
}

export const VerticalOnly: Story = {
  args: { horizontal: false, vertical: true },
  render: args => ({
    components: { Ui5ScrollContainer },
    setup: () => ({ args }),
    template: '<Ui5ScrollContainer v-bind="args"><div style="width:800px;height:400px;padding:16px">Scrollable content</div></Ui5ScrollContainer>',
  }),
}

export const Focusable: Story = {
  args: { focusable: true },
  render: args => ({
    components: { Ui5ScrollContainer },
    setup: () => ({ args }),
    template: '<Ui5ScrollContainer v-bind="args"><div style="width:800px;height:400px;padding:16px">Scrollable content</div></Ui5ScrollContainer>',
  }),
}

export const Busy: Story = {
  args: { busy: true, busyIndicatorDelay: 0, busyIndicatorSize: 'Large' },
  render: args => ({
    components: { Ui5ScrollContainer },
    setup: () => ({ args }),
    template: '<Ui5ScrollContainer v-bind="args"><div style="width:800px;height:400px;padding:16px">Scrollable content</div></Ui5ScrollContainer>',
  }),
}

export const Blocked: Story = {
  args: { blocked: true },
  render: args => ({
    components: { Ui5ScrollContainer },
    setup: () => ({ args }),
    template: '<Ui5ScrollContainer v-bind="args"><div style="width:800px;height:400px;padding:16px">Scrollable content</div></Ui5ScrollContainer>',
  }),
}

export const ResponsiveOverride: Story = {
  args: { width: '24rem', height: '10rem', horizontal: true, vertical: true },
  render: args => ({
    components: { Ui5ScrollContainer },
    setup: () => ({ args }),
    template: '<Ui5ScrollContainer v-bind="args" class="consumer-responsive-scroll" style="width: min(24rem, calc(100vw - 48px)); height: 10rem; border-radius: 8px; outline: 2px solid rgb(0, 100, 217)"><div style="width:800px;height:400px;padding:16px">Scrollable content</div></Ui5ScrollContainer>',
  }),
}
