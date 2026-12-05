import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5SelectDialog from './Ui5SelectDialog.vue'

const meta = {
  parameters: { docs: { story: { inline: false, height: '420px' } } },
  title: 'sap.m/SelectDialog',
  component: Ui5SelectDialog,
  args: {
    title: 'Choose a product',
    items: [
      { id: 'keyboard', title: 'Keyboard', description: 'Wireless keyboard' },
      { id: 'mouse', title: 'Mouse', description: 'Optical mouse' },
      { id: 'monitor', title: 'Monitor', description: '27 inch display' },
    ],
  },
} satisfies Meta<typeof Ui5SelectDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = { args: { open: true } }
export const MultiSelect: Story = { args: { open: true, multiSelect: true, showClearButton: true } }
export const SearchFocus: Story = { args: { open: true, initialFocus: 'SearchField', searchPlaceholder: 'Filter products' } }
export const Launchable: Story = {
  render: () => ({
    components: { Ui5Button, Ui5SelectDialog },
    setup() {
      const open = ref(false)
      const cancelCount = ref(0)
      const items = [
        { id: 'keyboard', title: 'Keyboard', description: 'Wireless keyboard' },
        { id: 'mouse', title: 'Mouse', description: 'Optical mouse' },
      ]
      return { open, cancelCount, items }
    },
    template: `<div>
      <Ui5Button id="select-dialog-launch" text="Choose a product" @press="open = true" />
      <output id="select-dialog-cancel-count" :data-count="cancelCount">{{ cancelCount }}</output>
      <Ui5SelectDialog id="select-dialog-composite" title="Choose a product" :items="items" :open="open" initial-focus="SearchField" @update:open="open = $event" @cancel="cancelCount++" />
    </div>`,
  }),
}
