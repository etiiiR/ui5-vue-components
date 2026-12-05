import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { Ui5SegmentedButtonPublicApi } from './ui5SegmentedButton'
import { onMounted, ref } from 'vue'
import Ui5SegmentedButton from './Ui5SegmentedButton.vue'

const meta = {
  title: 'sap.m/SegmentedButton',
  component: Ui5SegmentedButton,
  args: {
    items: [
      { key: 'day', text: 'Day' },
      { key: 'week', text: 'Week' },
      { key: 'month', text: 'Month' },
    ],
    selectedKey: 'week',
  },
} satisfies Meta<typeof Ui5SegmentedButton>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = {}
export const ContentFit: Story = { args: { contentMode: 'ContentFit', selectedKey: 'day' } }
export const Disabled: Story = { args: { enabled: false } }
export const HiddenItem: Story = { args: { selectedKey: 'week', items: [{ key: 'day', text: 'Day', visible: false }, { key: 'week', text: 'Week' }, { key: 'month', text: 'Month' }] } }
export const Icons: Story = { args: { selectedKey: 'grid', items: [{ key: 'grid', icon: 'sap-icon://table-view', tooltip: 'Grid view' }, { key: 'chart', icon: 'sap-icon://bar-chart', tooltip: 'Chart view' }] } }
export const NarrowFit: Story = {
  render: args => ({
    components: { Ui5SegmentedButton },
    setup: () => ({ args }),
    template: '<div style="width:6rem"><Ui5SegmentedButton v-bind="args"/></div>',
  }),
}
export const Overflow: Story = {
  render: args => ({
    components: { Ui5SegmentedButton },
    setup() {
      const segmentedButton = ref<Ui5SegmentedButtonPublicApi | null>(null)
      onMounted(() => {
        const control = segmentedButton.value
        if (control)
          control.getOverflowToolbarConfig().onBeforeEnterOverflow(control)
      })
      return { args, segmentedButton }
    },
    template: '<Ui5SegmentedButton ref="segmentedButton" v-bind="args"/>',
  }),
}
export const VisualParityMatrix: Story = {
  render: () => ({
    components: { Ui5SegmentedButton },
    setup: () => ({ items: [{ key: 'day', text: 'Day' }, { key: 'week', text: 'Week' }, { key: 'month', text: 'Month' }] }),
    template: '<main style="display:flex;align-items:flex-start;gap:2rem;padding:2rem"><Ui5SegmentedButton :items="items" selected-key="week"/><div class="sapUiSizeCompact"><Ui5SegmentedButton :items="items" selected-key="week"/></div><Ui5SegmentedButton :items="items" selected-key="week" enabled="false"/><Ui5SegmentedButton :items="items" content-mode="ContentFit"/></main>',
  }),
}
export const OpenUI5Parity: Story = {
  args: {
    id: 'SegmentedCnt2',
    items: [{ id: 'item7', key: 'test-one', text: 'test' }, { id: 'item8', key: 'test-two', text: 'test' }],
    selectedKey: 'test-one',
  },
}
export const TabStop: Story = { args: { selectedKey: 'c', items: [{ key: 'a', text: 'A' }, { key: 'b', text: 'B', enabled: false }, { key: 'c', text: 'C' }, { key: 'd', text: 'D', visible: false }, { key: 'e', text: 'E' }] } }
