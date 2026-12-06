import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { Ui5ChangeReviewResult } from './ui5ChangeReview'
import { h, ref } from 'vue'
import Ui5ChangeReview from './Ui5ChangeReview.vue'

const meta = {
  title: 'Extensions/ChangeReview',
  component: Ui5ChangeReview,
  tags: ['autodocs'],
  args: {
    title: 'Review purchase order changes',
    changes: [
      { id: 'destination', label: 'Ship-to location', group: 'PO 45000142', before: 'Zurich', after: 'Winterthur' },
      { id: 'quantity', label: 'Quantity', group: 'PO 45000142', before: 40, after: 64 },
      { id: 'shipping', label: 'Service', group: 'PO 45000158', before: 'Standard', after: 'Express' },
    ],
  },
} satisfies Meta<typeof Ui5ChangeReview>

export default meta
type Story = StoryObj<typeof meta>

export const BeforeAndAfter: Story = {
  render: args => ({
    setup() {
      const summary = ref('')
      const apply = (review: Ui5ChangeReviewResult) => {
        summary.value = `Confirmed ${review.accepted.length} accepted and ${review.rejected.length} rejected changes.`
      }
      return () => [
        h(Ui5ChangeReview, { ...args, onApply: apply }),
        summary.value ? h('p', { role: 'status' }, summary.value) : null,
      ]
    },
  }),
}
