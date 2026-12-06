import type { Meta, StoryObj } from '@storybook/vue3-vite'
import LegacyPersonalizationSample from './LegacyPersonalizationSample.vue'

const meta = {
  title: 'Samples/Legacy Personalization Dialog',
  id: 'sap-m-legacy-personalization-dialog',
  component: LegacyPersonalizationSample,
  parameters: {
    docs: {
      description: {
        component: 'Edit columns, conditions, filters and grouping with the classic panels. OK applies the settings and saves a JSON snapshot for this demo session. Cancel discards edits. Reset inside the dialog restores defaults in the draft. Use defaults and then Restore saved preferences to replay the applied snapshot.',
      },
    },
  },
} satisfies Meta<typeof LegacyPersonalizationSample>

export default meta
type Story = StoryObj<typeof meta>

export const ApplyCancelAndRestore: Story = {}
