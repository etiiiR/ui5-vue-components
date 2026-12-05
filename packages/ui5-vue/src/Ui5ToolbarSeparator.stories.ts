import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { Ui5ToolbarSeparatorPublicApi } from './ui5ToolbarSeparator'
import { onMounted, ref } from 'vue'
import Ui5ToolbarSeparator from './Ui5ToolbarSeparator.vue'

const meta = {
  title: 'sap.m/ToolbarSeparator',
  component: Ui5ToolbarSeparator,
  render: args => ({
    components: { Ui5ToolbarSeparator },
    setup: () => ({ args }),
    template: '<div id="toolbar-separator-example" class="toolbar-separator-example" style="display:flex;width:24rem;border:1px solid var(--sapToolbar_BorderColor);padding:.5rem;align-items:center"><span>Start</span><Ui5ToolbarSeparator v-bind="args"/><span>End</span></div>',
  }),
} satisfies Meta<typeof Ui5ToolbarSeparator>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = { args: { visible: true } }
export const WithTooltip: Story = { args: { visible: true, tooltip: 'Toolbar section boundary' } }
export const OverflowToolbar: Story = {
  args: { visible: true },
  render: args => ({
    components: { Ui5ToolbarSeparator },
    setup() {
      const separator = ref<Ui5ToolbarSeparatorPublicApi | null>(null)
      onMounted(() => {
        const control = separator.value
        if (control)
          control.getOverflowToolbarConfig().onBeforeEnterOverflow(control)
      })
      return { args, separator }
    },
    template: '<div id="toolbar-separator-example" class="toolbar-separator-example" style="display:block;width:24rem;border:1px solid var(--sapToolbar_BorderColor);padding:.5rem"><span style="display:block">Start</span><Ui5ToolbarSeparator ref="separator" :visible="args.visible"/><span style="display:block">End</span></div>',
  }),
}
export const Hidden: Story = { args: { visible: false } }
