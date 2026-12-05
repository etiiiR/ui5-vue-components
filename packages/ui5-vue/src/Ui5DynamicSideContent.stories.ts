import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5DynamicSideContent from './Ui5DynamicSideContent.vue'
import Ui5Text from './Ui5Text.vue'

const meta = {
  title: 'sap.ui.layout/DynamicSideContent',
  component: Ui5DynamicSideContent,
  args: { id: 'dsc' },
  render: storyArgs => ({
    setup: () => {
      const args = storyArgs as Record<string, unknown>
      return () => h('div', { style: `width: ${String(args.containerWidth ?? '100%')}; height: 300px` }, [h(Ui5DynamicSideContent, args, {
        mainContent: () => h(Ui5Text, { text: 'Main content. Lorem ipsum dolor sit amet, consetetur sadipscing elitr, sed diam nonumy eirmod tempor invidunt ut labore et dolore magna aliquyam erat.' }),
        sideContent: () => h(Ui5Text, { text: 'Side content with additional information.' }),
      })])
    },
  }),
} satisfies Meta<typeof Ui5DynamicSideContent>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const ContainerQueryL: Story = { args: { containerQuery: true, containerWidth: '1100px' } as Record<string, unknown> }
export const ContainerQueryXLWidth: Story = { args: { containerQuery: true, containerWidth: '1500px', sideContentWidthXL: '20rem' } as Record<string, unknown> }
export const ContainerQueryMFixed: Story = { args: { containerQuery: true, containerWidth: '1000px', sideContentPosition: 'Begin' } as Record<string, unknown> }
export const EqualSplit: Story = { args: { containerQuery: true, containerWidth: '1100px', equalSplit: true } as Record<string, unknown> }
export const NeverShow: Story = { args: { containerQuery: true, containerWidth: '1500px', sideContentVisibility: 'NeverShow' } as Record<string, unknown> }
