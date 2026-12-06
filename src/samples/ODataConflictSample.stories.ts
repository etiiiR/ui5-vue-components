import type { Meta, StoryObj } from '@storybook/vue3-vite'
import ODataConflictSample from './ODataConflictSample.vue'

const meta = {
  title: 'Samples/OData/V4 Concurrency',
  component: ODataConflictSample,
  parameters: {
    docs: {
      description: {
        component: 'Edit the order note, save a competing change in the second editor, then save your note. The first save is rejected with HTTP 412. Refresh the server version and save again using the latest ETag. The sample runs against an in-memory transport.',
      },
    },
  },
} satisfies Meta<typeof ODataConflictSample>

export default meta
type Story = StoryObj<typeof meta>

export const RecoverFromStaleETag: Story = {}
