import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5ResponsivePopover from './Ui5ResponsivePopover.vue'

const meta = {
  parameters: { docs: { story: { inline: false, height: '420px' } } },
  title: 'sap.m/ResponsivePopover',
  component: Ui5ResponsivePopover,
  args: { id: 'responsive-details', title: 'Customer details', placement: 'Bottom', contentWidth: '22rem' },
  render: args => ({
    components: { Ui5Button, Ui5ResponsivePopover },
    setup() {
      const open = ref(args.open ?? true)
      return { args, open }
    },
    template: '<div style="padding: 8rem"><button id="responsive-trigger" type="button" @click="open = true">Customer</button><ui5-responsive-popover v-bind="args" v-model:open="open" open-by="responsive-trigger"><p>Northwind Traders</p><template #endButton><Ui5Button text="Open profile" /></template></ui5-responsive-popover></div>',
  }),
} satisfies Meta<typeof Ui5ResponsivePopover>

export default meta
type Story = StoryObj<typeof meta>

export const Standard: Story = {}

export const Compact: Story = {
  decorators: [() => ({ template: '<div class="sapUiSizeCompact"><story /></div>' })],
}

export const WithoutHeader: Story = { args: { showHeader: false, title: null } }
