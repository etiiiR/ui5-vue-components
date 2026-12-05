import type { Meta, StoryObj } from '@storybook/vue3-vite'
import SimpleFormMigrationSample from './SimpleFormMigrationSample.vue'

const meta = {
  title: 'Samples/SimpleForm migration',
  component: SimpleFormMigrationSample,
  parameters: {
    docs: {
      description: {
        component: 'A SimpleForm content array uses titles to start groups and labels to start rows. Move each title into a FormContainer and each label with its following controls into a FormElement. The street row retains both the street and house number controls. ColumnLayout stacks the groups at narrower widths. Toggle edit mode to see required inputs switch to display text without losing entered values.',
      },
    },
  },
} satisfies Meta<typeof SimpleFormMigrationSample>

export default meta
type Story = StoryObj<typeof meta>

export const SupplierAddress: Story = {}
