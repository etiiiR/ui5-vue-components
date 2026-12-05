import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5Wizard from './Ui5Wizard.vue'

const meta = {
  title: 'sap.m/Wizard',
  component: Ui5Wizard,
  args: {
    width: '40rem',
    height: '32rem',
    steps: [
      { id: 'wizard-account', title: 'Account', content: [] },
      { id: 'wizard-details', title: 'Details', optional: true, content: [] },
      { id: 'wizard-review', title: 'Review', content: [] },
    ],
  },
} satisfies Meta<typeof Ui5Wizard>

export default meta
type Story = StoryObj<typeof meta>
export const Basic: Story = {}
export const BranchFlowDisabled: Story = { args: { showNextButton: false } }
