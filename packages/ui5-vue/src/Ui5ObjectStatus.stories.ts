import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5ObjectStatus from './Ui5ObjectStatus.vue'

const meta = {
  title: 'sap.m/ObjectStatus',
  component: Ui5ObjectStatus,
  args: {
    text: 'Available',
    state: 'Success',
  },
} satisfies Meta<typeof Ui5ObjectStatus>

export default meta
type Story = StoryObj<typeof meta>

export const Success: Story = {}

export const Error: Story = {
  args: { state: 'Error' },
}

export const Warning: Story = {
  args: { state: 'Warning' },
}

export const Information: Story = {
  args: { state: 'Information' },
}

export const Indication01: Story = { args: { state: 'Indication01' } }
export const Indication02: Story = { args: { state: 'Indication02' } }
export const Indication03: Story = { args: { state: 'Indication03' } }
export const Indication04: Story = { args: { state: 'Indication04' } }
export const Indication05: Story = { args: { state: 'Indication05' } }
export const Indication06: Story = { args: { state: 'Indication06' } }
export const Indication07: Story = { args: { state: 'Indication07' } }
export const Indication08: Story = { args: { state: 'Indication08' } }
export const Indication09: Story = { args: { state: 'Indication09' } }
export const Indication10: Story = { args: { state: 'Indication10' } }
export const Indication11: Story = { args: { state: 'Indication11' } }
export const Indication12: Story = { args: { state: 'Indication12' } }
export const Indication13: Story = { args: { state: 'Indication13' } }
export const Indication14: Story = { args: { state: 'Indication14' } }
export const Indication15: Story = { args: { state: 'Indication15' } }
export const Indication16: Story = { args: { state: 'Indication16' } }
export const Indication17: Story = { args: { state: 'Indication17' } }
export const Indication18: Story = { args: { state: 'Indication18' } }
export const Indication19: Story = { args: { state: 'Indication19' } }
export const Indication20: Story = { args: { state: 'Indication20' } }

export const Inverted: Story = {
  args: { inverted: true },
}

export const WithIcon: Story = {
  args: { icon: 'sap-icon://accept' },
}

export const Active: Story = {
  args: { active: true },
}

export const WithTitle: Story = {
  args: { title: 'Stock' },
}

export const RightToLeft: Story = {
  args: { title: 'Stock', textDirection: 'RTL' },
}

export const EmptyIndicator: Story = {
  args: { text: '', state: 'None', emptyIndicatorMode: 'On' },
}
