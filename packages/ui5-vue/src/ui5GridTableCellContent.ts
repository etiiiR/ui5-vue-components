import type { PropType, VNodeChild } from 'vue'
import type { Ui5GridTableControlRefHandler } from './ui5GridTableSlotContent'
import type { Ui5TableColumnDefinition } from './ui5Table'
import { defineComponent } from 'vue'
import { attachUi5GridTableControlRef } from './ui5GridTableSlotContent'

/** The displayed row a body cell belongs to. */
export interface Ui5GridTableCellEntry {
  row: Record<string, unknown>
  index: number
  slotIndex: number
}

/**
 * Body cell content. Its props are stable between table renders (the entry only changes when the displayed rows
 * change, renderCell and setControl are the table's own functions), so Vue skips re-rendering cells whose row, column
 * and cell slot did not change. Reactive state read while rendering the cell (row values, column templates, bindings)
 * is tracked by the cell's own render effect.
 */
export default defineComponent({
  name: 'Ui5GridTableCellContent',
  props: {
    column: { type: Object as PropType<Ui5TableColumnDefinition>, required: true },
    entry: { type: Object as PropType<Ui5GridTableCellEntry>, required: true },
    renderCell: { type: Function as PropType<(column: Ui5TableColumnDefinition, row: Record<string, unknown>, index: number) => VNodeChild>, required: true },
    setControl: { type: Function as PropType<(slotIndex: number, column: Ui5TableColumnDefinition, instance: unknown | null) => void>, required: true },
    // Only used to invalidate the cell when the consumer's `cell` slot function changes.
    cellSlot: { type: Function as PropType<(...args: never[]) => unknown>, required: false },
  },
  setup(props) {
    const controlRef: Ui5GridTableControlRefHandler = instance => props.setControl(props.entry.slotIndex, props.column, instance)
    return () => attachUi5GridTableControlRef(props.renderCell(props.column, props.entry.row, props.entry.index), controlRef)
  },
})
