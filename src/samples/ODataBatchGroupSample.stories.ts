import type { Meta, StoryObj } from '@storybook/vue3-vite'
import ODataBatchGroupSample from './ODataBatchGroupSample.vue'

const meta = {
  title: 'Samples/OData V4 batch groups',
  component: ODataBatchGroupSample,
  parameters: {
    docs: {
      description: {
        component: 'Queue the quantities and the note, then submit each group separately. The second quantity is initially zero, which rejects both quantity updates in one change set. The notes group can still commit. Correct the quantity, queue the updates again, and resubmit.',
      },
    },
  },
} satisfies Meta<typeof ODataBatchGroupSample>

export default meta
type Story = StoryObj<typeof meta>

export const ManualSubmitAndChangeSetFailure: Story = {}
