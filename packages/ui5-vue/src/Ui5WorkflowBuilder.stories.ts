import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { Ui5Workflow } from './ui5WorkflowBuilder'
import { h, ref } from 'vue'
import Ui5WorkflowBuilder from './Ui5WorkflowBuilder.vue'

const sample: Ui5Workflow = {
  nodes: [
    { id: 'start', kind: 'start', label: 'Order submitted', x: 24, y: 132 },
    { id: 'limit', kind: 'decision', label: 'Review required?', x: 213, y: 132 },
    { id: 'approve', kind: 'task', label: 'Manager review', x: 426, y: 38 },
    { id: 'release', kind: 'end', label: 'Release order', x: 624, y: 132 },
  ],
  connections: [
    { id: 's-l', source: 'start', target: 'limit' },
    { id: 'l-a', source: 'limit', target: 'approve', condition: 'Over CHF 5k' },
    { id: 'l-r', source: 'limit', target: 'release', condition: 'CHF 5k or less' },
    { id: 'a-r', source: 'approve', target: 'release' },
  ],
}

const meta = {
  title: 'Extensions/WorkflowBuilder',
  component: Ui5WorkflowBuilder,
  tags: ['autodocs'],
  parameters: { layout: 'fullscreen' },
  args: { title: 'Purchase approval workflow', modelValue: sample },
} satisfies Meta<typeof Ui5WorkflowBuilder>

export default meta
type Story = StoryObj<typeof meta>

export const PurchaseApproval: Story = {
  render: args => ({
    setup() {
      const value = ref(args.modelValue)
      const saved = ref('')
      return () => h('div', { style: 'padding: 1rem;' }, [
        h(Ui5WorkflowBuilder, {
          ...args,
          'modelValue': value.value,
          'onUpdate:modelValue': (next: Ui5Workflow) => {
            value.value = next
            saved.value = ''
          },
          'onSave': (next: Ui5Workflow) => { saved.value = `Saved ${next.nodes.length} workflow steps.` },
        }),
        saved.value ? h('p', { role: 'status' }, saved.value) : null,
      ])
    },
  }),
}
