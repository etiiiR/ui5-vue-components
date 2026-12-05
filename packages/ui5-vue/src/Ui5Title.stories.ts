import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5Title from './Ui5Title.vue'

const meta = {
  title: 'sap.m/Title',
  component: Ui5Title,
  args: { text: 'Products', level: 'H2', visible: true },
} satisfies Meta<typeof Ui5Title>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = {}
export const AutoLevel: Story = { args: { level: 'Auto', titleStyle: 'H3' } }
export const Wrapping: Story = { args: { width: '14rem', wrapping: true, text: 'A longer title that wraps onto multiple lines' } }
export const RightToLeft: Story = { args: { textDirection: 'RTL', text: 'عنوان الصفحة' } }
export const RtlEndAligned: Story = { args: { width: '14rem', textAlign: 'End', textDirection: 'RTL', text: 'عنوان الصفحة' } }
export const Invisible: Story = { args: { id: 'title-invisible', visible: false } }
export const ContentAggregation: Story = {
  render: args => ({
    components: { Ui5Title },
    setup: () => ({ args }),
    template: '<Ui5Title v-bind="args" id="title-content-aggregation" text="Fallback title"><a href="/products">Products link</a></Ui5Title>',
  }),
}
export const CoreTitleAssociation: Story = {
  render: args => h(Ui5Title, {
    ...args,
    id: 'title-core-association',
    text: 'Local title text',
    level: 'H5',
    tooltip: 'Local tooltip',
    title: {
      getId: () => 'core-title-id',
      getText: () => 'Associated core title',
      getLevel: () => 'H1' as const,
      getTooltip_AsString: () => 'Associated core tooltip',
    },
  }),
}
export const ConsumerAttributes: Story = {
  render: args => h(Ui5Title, {
    ...args,
    'class': 'consumer-title-class',
    'style': { color: 'rgb(255, 0, 0)' },
    'data-testid': 'consumer-title',
    'aria-describedby': 'consumer-title-description',
  }),
}
