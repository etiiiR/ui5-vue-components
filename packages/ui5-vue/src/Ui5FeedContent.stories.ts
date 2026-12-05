import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5FeedContent from './Ui5FeedContent.vue'

const meta = {
  title: 'sap.m/FeedContent',
  component: Ui5FeedContent,
  args: { contentText: 'Revenue grew 8.3%', subheader: 'Quarterly results', value: '123.4', valueColor: 'Good' },
} satisfies Meta<typeof Ui5FeedContent>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const SemanticColors: Story = {
  render: args => ({
    components: { Ui5FeedContent },
    setup: () => ({ args }),
    template: '<div style="display:flex;gap:2rem;width:44rem"><Ui5FeedContent v-bind="args" value-color="Good" value="124.8"/><Ui5FeedContent v-bind="args" value-color="Critical" value="8,3"/><Ui5FeedContent v-bind="args" value-color="Error" value="-12"/></div>',
  }),
}
export const Interactive: Story = {
  args: { contentText: 'Open the feed', subheader: 'Press or use Enter', value: '12,345.6', valueColor: 'Critical', truncateValueTo: 4 },
  render: args => ({ components: { Ui5FeedContent }, setup: () => ({ args }), template: '<Ui5FeedContent v-bind="args" @press="() => undefined" />' }),
}
export const Empty: Story = {
  args: { contentText: '', subheader: '', value: '' },
}
export const Truncated: Story = {
  args: { contentText: 'Revenue', subheader: 'Quarterly results', value: '1,234,567.89', valueColor: 'Critical', truncateValueTo: 4 },
}
export const LongText: Story = {
  args: { contentText: 'Revenue increased significantly across all markets during this quarter', subheader: 'Quarterly business performance and growth overview', value: '123.4', valueColor: 'Good' },
}
export const Compact: Story = {
  decorators: [story => ({ components: { story }, template: '<div class="sapUiSizeCompact" style="width:22rem"><story /></div>' })],
}
