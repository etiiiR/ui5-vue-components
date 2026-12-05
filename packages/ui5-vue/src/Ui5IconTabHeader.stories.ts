import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5IconTabHeader from './Ui5IconTabHeader.vue'

const meta = {
  title: 'sap.m/IconTabHeader',
  component: Ui5IconTabHeader,
  args: { selectedKey: 'all', items: [{ key: 'all', text: 'All', count: '24' }, { key: 'open', text: 'Open', count: '12' }, { key: 'closed', text: 'Closed', count: '12' }] },
} satisfies Meta<typeof Ui5IconTabHeader>
export default meta
type Story = StoryObj<typeof meta>
export const Basic: Story = {}
export const Inline: Story = { args: { mode: 'Inline' } }
export const Disabled: Story = { args: { enabled: false } }
export const Overflow: Story = {
  args: { selectedKey: 'tab1', items: Array.from({ length: 10 }, (_, index) => ({ key: `tab${index + 1}`, text: `Tab ${index + 1}`, count: String((index + 1) * 3) })) },
  decorators: [story => ({ components: { story }, template: '<div style="width: 25rem"><story /></div>' })],
}
/** StartAndEnd (the ObjectPage anchor bar mode): with a middle tab selected, tabs overflow on both ends in order. */
export const StartAndEndOverflow: Story = {
  args: { id: 'ith', mode: 'Inline', tabsOverflowMode: 'StartAndEnd', selectedKey: 'tab6', items: Array.from({ length: 12 }, (_, index) => ({ id: `ith-f${index + 1}`, key: `tab${index + 1}`, text: `Tab ${index + 1}` })) },
  decorators: [story => ({ components: { story }, template: '<div style="width: 25rem"><story /></div>' })],
}
