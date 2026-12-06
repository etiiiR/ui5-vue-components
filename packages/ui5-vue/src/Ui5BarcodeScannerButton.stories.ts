import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h, ref } from 'vue'
import Ui5BarcodeScannerButton from './Ui5BarcodeScannerButton.vue'

const meta = {
  title: 'sap.ndc/BarcodeScannerButton',
  component: Ui5BarcodeScannerButton,
  args: { dialogTitle: 'Scan shipping label' },
  render: args => ({
    setup() {
      const scanned = ref('')
      return () => [
        h(Ui5BarcodeScannerButton, { ...args, onScanSuccess: ({ text, cancelled }) => {
          if (!cancelled)
            scanned.value = text
        } }),
        h('output', { style: { marginInlineStart: '0.75rem' } }, scanned.value),
      ]
    },
  }),
} satisfies Meta<typeof Ui5BarcodeScannerButton>

export default meta
type Story = StoryObj<typeof meta>

export const Scan: Story = {}
