import type { Meta, StoryObj } from '@storybook/vue3-vite'
import UtilityOverridesSample from './UtilityOverridesSample.vue'
import source from './UtilityOverridesSample.vue?raw'

const meta = {
  title: 'Samples/Utility Overrides',
  component: UtilityOverridesSample,
  parameters: {
    docs: {
      description: {
        component: 'Tailwind-style utilities compiled by UnoCSS customize the control roots. The input uses `!w-56` to override its width prop, and the layout uses UnoCSS classes such as `bg-$sapGroup_ContentBackground` to follow the active Horizon theme.',
      },
      source: { code: source, language: 'html' },
    },
  },
} satisfies Meta<typeof UtilityOverridesSample>

export default meta
type Story = StoryObj<typeof meta>

export const PurchaseOrder: Story = {}
