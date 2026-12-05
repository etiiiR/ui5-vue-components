import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h, shallowRef, useId } from 'vue'
import { createTreeTableSampleSource } from '../../../src/samples/treeTableSampleFixture'
import Ui5TreeTable from './Ui5TreeTable.vue'

const meta = {
  title: 'sap.ui.table/TreeTable',
  component: Ui5TreeTable,
} satisfies Meta<typeof Ui5TreeTable>

export default meta
type Story = StoryObj<typeof meta>

const columns = [
  { property: 'Name', label: 'Team', width: '15rem' },
  { property: 'Department', label: 'Department', width: '12rem' },
]

export const NestedRows: Story = {
  render: () => ({
    setup() {
      const titleId = useId()
      const rows = [
        { id: 'services', Name: 'Services', Department: 'Operations', children: [
          { id: 'dispatch', Name: 'Dispatch', Department: 'Operations' },
          { id: 'support', Name: 'Technical support', Department: 'Customer success', children: [
            { id: 'desk', Name: 'Help desk', Department: 'Customer success' },
          ] },
        ] },
        { id: 'security', Name: 'Security', Department: 'Corporate' },
      ]
      return () => [
        h('h2', { id: titleId }, 'Teams'),
        h(Ui5TreeTable, { rows, columnDefinitions: columns, rowMode: { type: 'Fixed', rowCount: 5 }, ariaLabelledBy: [titleId], numberOfExpandedLevels: 1 }),
      ]
    },
  }),
}

export const LazyODataV2Hierarchy: Story = {
  parameters: {
    docs: { description: { story: 'Expand a team to load only its children. The fixture returns one child per page. Use Load more to request the next page of that branch. Focus the first cell and use the arrow keys or F4 to navigate and expand.' } },
  },
  render: () => ({
    setup() {
      const titleId = useId()
      const status = shallowRef('')
      const source = createTreeTableSampleSource()
      return () => [
        h('h2', { id: titleId }, 'Organization hierarchy'),
        h(Ui5TreeTable, {
          source,
          columnDefinitions: columns,
          rowMode: { type: 'Fixed', rowCount: 5 },
          ariaLabelledBy: [titleId],
          onToggleOpenState: ({ key, expanded }) => status.value = `${key} ${expanded ? 'expanded' : 'collapsed'}`,
        }),
        h('p', { role: 'status' }, status.value),
      ]
    },
  }),
}
