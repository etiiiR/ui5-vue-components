import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h, shallowRef, useId } from 'vue'
import { createWarehouseHierarchyFixture } from '../../../src/samples/odataV4HierarchyFixture'
import Ui5GridTable from './Ui5GridTable.vue'

const meta = { title: 'sap.ui.table/Table/ODataV4Hierarchy', id: 'sap-ui-table-plugins-odatav4hierarchy', component: Ui5GridTable } satisfies Meta
export default meta
type Story = StoryObj<typeof meta>

export const WarehouseHierarchy: Story = {
  render: () => ({
    setup() {
      const title = useId()
      const output = shallowRef('')
      const plugin = createWarehouseHierarchyFixture({ failFirstChild: true })
      return () => [
        h('h2', { id: title }, 'Warehouse hierarchy'),
        h('p', 'Expand Central warehouse to load its aisles. The first expansion demonstrates server error recovery. Load more rows to request the next server page.'),
        h(Ui5GridTable, {
          ariaLabelledBy: [title],
          rowKey: 'ID',
          rowMode: { type: 'Fixed', rowCount: 5 },
          columnDefinitions: [{ property: 'Name', label: 'Location' }],
          plugins: [plugin],
          onHierarchyToggle: ({ key, expanded }) => output.value = `${key}: ${expanded ? 'expanded' : 'collapsed'}`,
        }),
        h('p', { role: 'status' }, output.value),
      ]
    },
  }),
}
