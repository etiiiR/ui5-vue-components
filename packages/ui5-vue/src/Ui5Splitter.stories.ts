import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { Ui5SplitterLayoutData } from './ui5Splitter'
import { h } from 'vue'
import Ui5Splitter from './Ui5Splitter.vue'
import Ui5Text from './Ui5Text.vue'

const meta = {
  title: 'sap.ui.layout/Splitter',
  component: Ui5Splitter,
  args: { id: 'sp' },
  render: storyArgs => ({
    setup: () => {
      const args = storyArgs as Record<string, unknown>
      const areas = (args.areas as Array<Ui5SplitterLayoutData | undefined>) ?? [{ size: '30%' }, undefined, { size: '150px', minSize: 100, resizable: false }]
      return () => h('div', { style: 'width: 722px; height: 300px' }, [h(Ui5Splitter, args, {
        default: () => areas.map((layoutData, index) => h(Ui5Text, { text: `Content ${String.fromCharCode(65 + index)}`, layoutData })),
      })])
    },
  }),
} satisfies Meta<typeof Ui5Splitter>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Vertical: Story = { args: { orientation: 'Vertical', areas: [{ size: '5rem' }, { minSize: 60 }, undefined] } as Record<string, unknown> }
export const AutoMinSize: Story = { args: { areas: [{ minSize: 400 }, undefined, undefined] } as Record<string, unknown> }
