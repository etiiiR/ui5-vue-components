import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5PaneContainer from './Ui5PaneContainer.vue'
import Ui5ResponsiveSplitter from './Ui5ResponsiveSplitter.vue'
import Ui5SplitPane from './Ui5SplitPane.vue'
import Ui5Text from './Ui5Text.vue'

const pane = (id: string, requiredParentWidth: number, text: string, layoutData?: { size: string }) => h(Ui5SplitPane, { requiredParentWidth }, () => h(Ui5Text, { id, text, layoutData }))

const meta = {
  title: 'sap.ui.layout/ResponsiveSplitter',
  component: Ui5ResponsiveSplitter,
  args: { id: 'rs' },
  render: storyArgs => ({
    setup: () => {
      const args = storyArgs as Record<string, unknown>
      return () => h('div', { style: `width: ${String(args.containerWidth ?? '722px')}; height: 300px` }, [h(Ui5ResponsiveSplitter, args, {
        default: () => h(Ui5PaneContainer, null, () => [
          pane('t1', 400, 'Pane 1', { size: '30%' }),
          h(Ui5PaneContainer, { orientation: 'Vertical' }, () => [pane('t2', 600, 'Pane 2'), pane('t3', 800, 'Pane 3')]),
          pane('t4', 1200, 'Pane 4'),
        ]),
      })])
    },
  }),
} satisfies Meta<typeof Ui5ResponsiveSplitter>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Wide: Story = { args: { containerWidth: '1300px' } as Record<string, unknown> }
export const Narrow: Story = { args: { containerWidth: '500px' } as Record<string, unknown> }
