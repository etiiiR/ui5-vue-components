import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h, shallowRef } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5GridTable from './Ui5GridTable.vue'
import Ui5ResponsiveTable from './Ui5ResponsiveTable.vue'
import { Ui5CellSelector, Ui5CopyProvider, Ui5PasteProvider } from './ui5TableClipboard'

const meta = { title: 'sap.m/Table/Clipboard', id: 'sap-m-plugins-table-clipboard', component: Ui5GridTable } satisfies Meta
export default meta
type Story = StoryObj<typeof meta>

const columns = [{ key: 'Item', header: 'Item (read-only)' }, { key: 'Quantity', header: 'Quantity' }, { key: 'Warehouse', header: 'Warehouse' }]
function renderTable(grid: boolean): NonNullable<Story['render']> {
  return () => ({
    setup() {
      const rows = shallowRef([
        { id: 1, Item: 'Pallet', Quantity: '12', Warehouse: 'Zurich' },
        { id: 2, Item: 'Crate', Quantity: '6', Warehouse: 'Bern' },
        { id: 3, Item: 'Carton', Quantity: '30', Warehouse: 'Basel' },
      ])
      const status = shallowRef('')
      const error = shallowRef('')
      const cellSelector = new Ui5CellSelector()
      cellSelector.attachSelectionChange(selection => status.value = selection ? `${selection.rows.length} × ${selection.columns.length} cells selected` : 'Selection cleared')
      const onError = (failure: unknown) => error.value = failure instanceof Error ? failure.message : String(failure)
      const copyProvider = new Ui5CopyProvider({ onError })
      const pasteProvider = new Ui5PasteProvider({
        onError,
        isEditable: cell => cell.columnKey !== 'Item',
        apply(edits) {
          if (edits.some(edit => edit.columnKey === 'Quantity' && !/^\d+$/.test(edit.text)))
            throw new Error('Quantities must contain whole numbers.')
          rows.value = rows.value.map((row, index) => ({
            ...row,
            ...Object.fromEntries(edits.filter(edit => edit.row === index).map(edit => [edit.columnKey, edit.text])),
          }))
        },
      })
      pasteProvider.attachPaste(({ edits, skipped }) => {
        error.value = ''
        status.value = `${edits.length} editable cells and ${skipped.length} skipped cells`
      })
      const clipboardPlugins = { cellSelector, copyProvider, pasteProvider }
      return () => [
        h('h2', { id: 'clipboard-title' }, 'Warehouse inventory'),

        h('p', 'Drag or use Shift and the arrow keys to select a range. Copy or paste using the keyboard. Item cells are read-only.'),
        h(Ui5Button, { text: 'Copy selection', onPress: () => void copyProvider.copySelectionData(true).catch(() => {}) }),
        grid
          ? h(Ui5GridTable, { rows: rows.value, rowKey: 'id', ariaLabelledBy: ['clipboard-title'], columnDefinitions: columns.map(column => ({ property: column.key, label: column.header })), clipboardPlugins, rowMode: { type: 'Fixed', rowCount: 3 } })
          : h(Ui5ResponsiveTable, { rows: rows.value, columns, ariaLabelledBy: ['clipboard-title'], clipboardPlugins }),
        h('p', { role: 'status' }, status.value),
        error.value ? h('p', { role: 'alert' }, error.value) : null,
      ]
    },
  })
}

export const EditableResponsiveTable: Story = { render: renderTable(false) }
export const EditableGridTable: Story = { render: renderTable(true) }
