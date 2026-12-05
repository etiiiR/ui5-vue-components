import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5StepInput from './Ui5StepInput.vue'

const meta = {
  title: 'sap.m/StepInput',
  component: Ui5StepInput,
  decorators: [() => ({ template: '<div style="padding:1rem"><story /></div>' })],
  args: { value: 2 },
} satisfies Meta<typeof Ui5StepInput>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = {}
export const Decimal: Story = { args: { value: 2.5, step: 0.5, displayValuePrecision: 1, min: 0, max: 10 } }
export const Description: Story = { args: { value: 2, description: 'kg', width: '18rem' } }
export const Error: Story = { args: { value: 0, min: 1, max: 10, valueState: 'Error', valueStateText: 'Enter a value between 1 and 10' } }
export const Disabled: Story = { args: { enabled: false } }
export const VisualParityMatrix: Story = { render: () => ({
  components: { Ui5StepInput },
  template: '<main style="display:flex;align-items:flex-start;gap:2rem;padding:2rem"><Ui5StepInput :value="2"/><div class="sapUiSizeCompact"><Ui5StepInput :value="2"/></div><Ui5StepInput :value="2" enabled="false"/><Ui5StepInput :value="2" editable="false"/></main>',
}) }
export const ReadOnly: Story = { args: { editable: false } }
