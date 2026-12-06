import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { Ui5TableCellContext, Ui5TableDragDropConfig, Ui5TablePluginAdapter } from './ui5Table'
import { defineComponent, h, onMounted, ref } from 'vue'
import BasicTableSample from '../../../src/samples/BasicTableSample.vue'
import { Ui5DataStateIndicator } from './ui5DataStateIndicator'
import Ui5GridTable from './Ui5GridTable.vue'
import Ui5Input from './Ui5Input.vue'
import Ui5Select from './Ui5Select.vue'
import Ui5TableColumn from './Ui5TableColumn.vue'

const meta = {
  title: 'sap.ui.table/Table/Examples',
  id: 'sap-ui-table-table',
  component: Ui5GridTable,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: 'Vue implementation of `sap.ui.table.Table`. Storybook documents the component props, defaults, and emits from its Vue contract. Supply local data with `rows`, an external list binding with `binding`, or a model path with `rowsPath`; declare columns with `columnDefinitions` or the default slot. Named slots are `title`, `toolbar`, `extension`, `footer`, `noData`, `creationRow`, and `rowAction` (which receives `row`, `index`, and `bindingContext`). The exposed ref API is `Ui5GridTablePublicApi` in the published package declarations.',
      },
    },
  },
} satisfies Meta<typeof Ui5GridTable>

export default meta
type Story = StoryObj<typeof meta>

const BasicTablePixelFixture = defineComponent({
  setup() {
    const sample = ref<any>(null)
    onMounted(() => {
      ;(window as any).__ui5GridTablePixelApi = sample.value?.tableRef
    })
    return () => h(BasicTableSample, { ref: sample })
  },
})

export const Basic: Story = {
  name: 'Basic (sap.ui.table.sample.Basic)',
  globals: { ui5Density: 'compact' },
  render: () => h(BasicTablePixelFixture),
}

export const BasicCozy: Story = {
  name: 'Basic Cozy Density',
  globals: { ui5Density: 'cozy' },
  render: () => h(BasicTablePixelFixture),
}

export const BasicCondensed: Story = {
  name: 'Basic Condensed Density',
  globals: { ui5Density: 'condensed' },
  render: () => h(BasicTablePixelFixture),
}

const SelectionPluginKeyboardShortcutsExample = defineComponent({
  setup() {
    const rows = [
      { Product: 'Notebook Basic 15' },
      { Product: 'Notebook Basic 17' },
      { Product: 'Notebook Professional 15' },
    ]
    const selectedIndices = new Set<number>()
    const selectionPlugin: Ui5TablePluginAdapter = {
      type: 'sap.ui.table.plugins.MultiSelectionPlugin',
      isA: type => type === 'sap.ui.table.plugins.SelectionPlugin',
      onActivate: table => table.setSelectionModeFromPlugin('MultiToggle'),
      onDeactivate: table => table.setSelectionModeFromPlugin('None'),
      isSelected: row => selectedIndices.has(row.index),
      onKeyboardShortcut: (type) => {
        if (type === 'clear' || selectedIndices.size === rows.length) {
          selectedIndices.clear()
        }
        else {
          rows.forEach((_, index) => selectedIndices.add(index))
        }
      },
    }
    const dependentSelectionPlugin: Ui5TablePluginAdapter = {
      type: 'sap.ui.table.plugins.MultiSelectionPlugin',
      isA: type => type === 'sap.ui.table.plugins.SelectionPlugin',
      onKeyboardShortcut: () => {
        throw new Error('The deprecated plugins aggregation owns selection when it is populated.')
      },
    }

    const tableRef = ref<unknown>(null)
    const dependentPluginAttached = ref(false)

    onMounted(() => {
      const table = tableRef.value as { addDependent?: (plugin: Ui5TablePluginAdapter) => unknown } | null
      if (table?.addDependent) {
        table.addDependent(dependentSelectionPlugin)
        dependentPluginAttached.value = true
      }
    })

    return () => h('div', { 'data-selection-plugin-dependent': dependentPluginAttached.value }, [
      h(Ui5GridTable, {
        ref: tableRef,
        rows,
        plugins: [selectionPlugin],
        selectionMode: 'None',
        enableSelectAll: true,
        visibleRowCount: rows.length,
        width: '32rem',
      }, {
        default: () => h(Ui5TableColumn, { property: 'Product', label: 'Product', width: '30rem' }),
      }),
    ])
  },
})

export const SelectionPluginKeyboardShortcuts: Story = {
  name: 'Selection plugin keyboard shortcuts',
  globals: { ui5Density: 'compact' },
  render: () => h(SelectionPluginKeyboardShortcutsExample),
}

const SelectionPluginHeaderSelectorExample = defineComponent({
  setup() {
    const rows = [
      { Product: 'Notebook Basic 15' },
      { Product: 'Notebook Basic 17' },
      { Product: 'Notebook Professional 15' },
    ]
    const selectedIndices = ref(new Set<number>())
    const headerPressCount = ref(0)
    const selectionPlugin: Ui5TablePluginAdapter = {
      type: 'sap.ui.table.plugins.MultiSelectionPlugin',
      isA: type => type === 'sap.ui.table.plugins.SelectionPlugin',
      isSelected: row => selectedIndices.value.has(row.index),
      onHeaderSelectorPress: () => {
        headerPressCount.value++
        selectedIndices.value = selectedIndices.value.size === rows.length
          ? new Set<number>()
          : new Set(rows.map((_, index) => index))
        return Promise.resolve()
      },
    }

    return () => h('div', { 'data-header-hook-calls': headerPressCount.value }, [
      h(Ui5GridTable, {
        rows,
        plugins: [selectionPlugin],
        selectionMode: 'MultiToggle',
        enableSelectAll: true,
        visibleRowCount: rows.length,
        width: '32rem',
      }, {
        default: () => h(Ui5TableColumn, { property: 'Product', label: 'Product', width: '30rem' }),
      }),
    ])
  },
})

export const SelectionPluginHeaderSelector: Story = {
  name: 'Selection plugin header selector',
  globals: { ui5Density: 'compact' },
  render: () => h(SelectionPluginHeaderSelectorExample),
}

export const DataStateIndicator: Story = {
  name: 'OData binding messages',
  globals: { ui5Density: 'compact' },
  render: () => {
    const indicator = new Ui5DataStateIndicator()
    indicator.showMessage('Name is required', 'Error')
    return h(Ui5GridTable, {
      rows: [
        { ProductId: 'HT-1000', Name: 'Notebook Basic 15' },
        { ProductId: 'HT-1001', Name: 'Notebook Basic 17' },
      ],
      plugins: [indicator],
      selectionMode: 'None',
      visibleRowCount: 2,
      width: '36rem',
    }, {
      default: () => [
        h(Ui5TableColumn, { property: 'ProductId', label: 'Product Id', width: '12rem' }),
        h(Ui5TableColumn, { property: 'Name', label: 'Product', width: '24rem' }),
      ],
    })
  },
}

export const DataStateIndicatorFiltering: Story = {
  name: 'OData message filtering',
  globals: { ui5Density: 'compact' },
  render: () => {
    const indicator = new Ui5DataStateIndicator().setEnableFiltering(true)
    const binding = {
      messages: ref([{
        id: 'name-required',
        code: 'NAME_REQUIRED',
        message: 'Name is required',
        target: 'Products(ID=1)/Name',
        additionalTargets: [],
        severity: 'Error' as const,
        technical: false,
        persistent: false,
        source: 'body' as const,
        requestPath: 'Products',
        status: 400,
      }]),
      getLength: () => 2,
      getPath: () => '/Products',
      requestFilterForMessages: async () => ({ path: 'ID', operator: 'EQ', value1: 1 }),
      applyMessageFilter: async () => [],
      clearMessageFilter: async () => [],
    }
    return h(Ui5GridTable, {
      binding,
      rows: [
        { ID: 1, Name: 'Product with message' },
        { ID: 2, Name: 'Product without message' },
      ],
      plugins: [indicator],
      selectionMode: 'None',
      visibleRowCount: 2,
      width: '36rem',
    }, {
      default: () => [
        h(Ui5TableColumn, { property: 'ID', label: 'ID', width: '8rem' }),
        h(Ui5TableColumn, { property: 'Name', label: 'Product', width: '28rem' }),
      ],
    })
  },
}

export const GroupedRows: Story = {
  name: 'Grouped JSON rows',
  globals: { ui5Density: 'compact' },
  render: () => h(Ui5GridTable, {
    rows: [
      { Category: 'Notebooks', Product: 'Notebook Basic 15', Supplier: 'Very Best Screens' },
      { Category: 'Storage', Product: 'ITelO Vault', Supplier: 'Technocom' },
      { Category: 'Notebooks', Product: 'Notebook Professional 15', Supplier: 'Very Best Screens' },
      { Category: 'Storage', Product: 'Portable DVD Player', Supplier: 'Technocom' },
    ],
    enableGrouping: true,
    groupBy: 'Category',
    selectionMode: 'MultiToggle',
    enableSelectAll: true,
    visibleRowCount: 6,
    width: '100%',
  }, {
    default: () => [
      h(Ui5TableColumn, { property: 'Category', label: 'Category', grouped: true, sortProperty: 'Category', width: '12rem' }),
      h(Ui5TableColumn, { property: 'Product', label: 'Product', width: '20rem' }),
      h(Ui5TableColumn, { property: 'Supplier', label: 'Supplier', width: '18rem' }),
    ],
  }),
}

export const MultiHeader: Story = {
  name: 'Multi-label headers and spans',
  render: () => h(Ui5GridTable, {
    rows: [
      { Product: 'Notebook Basic 15', Supplier: 'Very Best Screens', Price: '€956.00' },
      { Product: 'Notebook Professional 15', Supplier: 'Very Best Screens', Price: '€1,999.00' },
      { Product: 'ITelO Vault', Supplier: 'Technocom', Price: '€299.00' },
    ],
    visibleRowCount: 3,
    selectionMode: 'None',
    width: '100%',
  }, {
    default: () => [
      h(Ui5TableColumn, { property: 'Product', label: 'Product', multiLabels: ['Products', 'Product'], headerSpan: [2, 1] }),
      h(Ui5TableColumn, { property: 'Supplier', label: 'Supplier', multiLabels: ['Products', 'Supplier'], headerSpan: [2, 1] }),
      h(Ui5TableColumn, { property: 'Price', label: 'Price' }),
    ],
  }),
}

export const WideKeyboardNavigation: Story = {
  name: 'Wide table keyboard navigation',
  render: () => h(Ui5GridTable, {
    rows: Array.from({ length: 8 }, (_, rowIndex) => Object.fromEntries(
      Array.from({ length: 12 }, (_, columnIndex) => [`Column${columnIndex}`, `Row ${rowIndex + 1}, column ${columnIndex + 1}`]),
    )),
    visibleRowCount: 3,
    selectionMode: 'None',
    width: '36rem',
  }, {
    default: () => Array.from({ length: 12 }, (_, columnIndex) => h(Ui5TableColumn, {
      property: `Column${columnIndex}`,
      label: `Column ${columnIndex + 1}`,
      width: '10rem',
    })),
  }),
}

export const RowActionKeyboardNavigation: Story = {
  name: 'Row action keyboard navigation',
  globals: { ui5Density: 'compact' },
  render: () => h(Ui5GridTable, {
    rows: [
      { ProductId: 'HT-1000', Name: 'Product row 1' },
      { ProductId: 'HT-1001', Name: 'Product row 2' },
    ],
    rowActionCount: 1,
    visibleRowCount: 2,
    selectionMode: 'None',
    width: '32rem',
  }, {
    default: () => h(Ui5TableColumn, { property: 'ProductId', label: 'Product Id', width: '12rem' }),
    rowAction: ({ row }: { row: { ProductId?: string } }) => h('button', {
      'type': 'button',
      'data-row-action-keyboard': row.ProductId,
      'style': { minWidth: '2rem' },
    }, row.ProductId),
  }),
}

export const RowSelectorActionModeKeyboardNavigation: Story = {
  name: 'Row selector action mode keyboard navigation',
  globals: { ui5Density: 'compact' },
  render: () => h(Ui5GridTable, {
    rows: Array.from({ length: 8 }, (_, index) => ({ Product: `Product ${index + 1}` })),
    selectionMode: 'MultiToggle',
    enableSelectAll: true,
    visibleRowCount: 3,
    width: '24rem',
  }, {
    default: () => h(Ui5TableColumn, { property: 'Product', label: 'Product', width: '22rem' }, {
      default: ({ row }: Ui5TableCellContext<{ Product: string }>) => h(Ui5Input, { 'modelValue': row.Product, 'aria-label': 'Product' }),
    }),
  }),
}

export const EditableCells: Story = {
  name: 'Editable cells with Input and Select',
  render: () => h(Ui5GridTable, {
    rows: Array.from({ length: 30 }, (_, index) => ({ Product: `Product ${index + 1}`, Supplier: ['Very Best Screens', 'Smartcards', 'Technocom'][index % 3] })),
    selectionMode: 'None',
    visibleRowCount: 6,
    width: '36rem',
  }, {
    default: () => [
      h(Ui5TableColumn, { property: 'Product', label: 'Product', width: '16rem' }, {
        default: ({ row }: Ui5TableCellContext<{ Product: string }>) => h(Ui5Input, { 'modelValue': row.Product, 'aria-label': 'Product' }),
      }),
      h(Ui5TableColumn, { property: 'Supplier', label: 'Supplier', width: '18rem' }, {
        default: ({ row }: Ui5TableCellContext<{ Supplier: string }>) => h(Ui5Select, { 'items': ['Very Best Screens', 'Smartcards', 'Technocom', 'Red Point Stores', 'Titanium', 'Fasttech', 'Ultrasonic United', 'Speaker Experts', 'Brainsoft'], 'modelValue': row.Supplier, 'width': '100%', 'aria-label': 'Supplier' }),
      }),
    ],
  }),
}

export const RowSelectorActionModeWithoutControls: Story = {
  name: 'Row selector action mode without cell controls',
  globals: { ui5Density: 'compact' },
  render: () => h(Ui5GridTable, {
    rows: Array.from({ length: 8 }, (_, index) => ({ Product: `Product ${index + 1}` })),
    selectionMode: 'Single',
    visibleRowCount: 2,
    width: '24rem',
  }, {
    default: () => h(Ui5TableColumn, { property: 'Product', label: 'Product', width: '22rem' }),
  }),
}

export const LegacyInteractiveRows: Story = {
  name: 'Deprecated Interactive visibleRowCountMode',
  globals: { ui5Density: 'compact' },
  render: () => h(Ui5GridTable, {
    rows: Array.from({ length: 20 }, (_, index) => ({ Product: `Product ${index + 1}` })),
    visibleRowCount: 7,
    visibleRowCountMode: 'Interactive',
    minAutoRowCount: 5,
    width: '28rem',
  }, {
    default: () => h(Ui5TableColumn, { property: 'Product', label: 'Product', width: '26rem' }),
  }),
}

export const FixedRows: Story = {
  name: 'Fixed top and bottom rows',
  globals: { ui5Density: 'compact' },
  render: () => h(Ui5GridTable, {
    rows: Array.from({ length: 12 }, (_, index) => ({
      ProductId: `HT-${1000 + index}`,
      Name: `Product row ${index + 1}`,
    })),
    rowMode: { type: 'Fixed', rowCount: 5, fixedTopRowCount: 1, fixedBottomRowCount: 1 },
    selectionMode: 'None',
    width: '100%',
  }, {
    default: () => [
      h(Ui5TableColumn, { property: 'ProductId', label: 'Product Id', width: '9rem' }),
      h(Ui5TableColumn, { property: 'Name', label: 'Product', width: '16rem' }),
    ],
  }),
}

export const FixedRowsActionModeKeyboardNavigation: Story = {
  name: 'Fixed rows action mode keyboard navigation',
  globals: { ui5Density: 'compact' },
  render: () => h(Ui5GridTable, {
    rows: Array.from({ length: 12 }, (_, index) => ({ Product: `Product ${index + 1}` })),
    rowMode: { type: 'Fixed', rowCount: 5, fixedTopRowCount: 1, fixedBottomRowCount: 1 },
    selectionMode: 'MultiToggle',
    width: '24rem',
  }, {
    default: () => h(Ui5TableColumn, { property: 'Product', label: 'Product', width: '22rem' }, {
      default: ({ row }: Ui5TableCellContext<{ Product: string }>) => h('button', {
        'type': 'button',
        'data-fixed-row-control': row.Product,
      }, row.Product),
    }),
  }),
}

export const RowHighlights: Story = {
  name: 'Row highlight states',
  globals: { ui5Density: 'compact' },
  render: () => h(Ui5GridTable, {
    rows: [
      { ProductId: 'HT-1000', Name: 'Successful product', Highlight: 'Success' },
      { ProductId: 'HT-1001', Name: 'Product with an error', Highlight: 'Error' },
      { ProductId: 'HT-1002', Name: 'Product with a warning', Highlight: 'Warning' },
      { ProductId: 'HT-1003', Name: 'Informational product', Highlight: 'Information' },
    ],
    rowSettingsTemplate: ({ row }: { row: Record<string, unknown> }) => ({ highlight: String(row.Highlight) }),
    selectionMode: 'MultiToggle',
    visibleRowCount: 4,
    height: '420px',
    width: '724px',
  }, {
    default: () => [
      h(Ui5TableColumn, { property: 'ProductId', label: 'Product Id', width: '9rem' }),
      h(Ui5TableColumn, { property: 'Name', label: 'Product', width: '16rem' }),
    ],
  }),
}

export const RowHighlightsWithoutSelection: Story = {
  name: 'Row highlights without selection',
  globals: { ui5Density: 'compact' },
  render: () => h(Ui5GridTable, {
    rows: [
      { ProductId: 'HT-1000', Name: 'Successful product', Highlight: 'Success' },
      { ProductId: 'HT-1001', Name: 'Product with an error', Highlight: 'Error' },
      { ProductId: 'HT-1002', Name: 'Product with a warning', Highlight: 'Warning' },
      { ProductId: 'HT-1003', Name: 'Informational product', Highlight: 'Information' },
    ],
    rowSettingsTemplate: ({ row }: { row: Record<string, unknown> }) => ({ highlight: String(row.Highlight) }),
    selectionMode: 'None',
    visibleRowCount: 4,
    height: '420px',
    width: '724px',
  }, {
    default: () => [
      h(Ui5TableColumn, { property: 'ProductId', label: 'Product Id', width: '9rem' }),
      h(Ui5TableColumn, { property: 'Name', label: 'Product', width: '16rem' }),
    ],
  }),
}

export const RowHighlightsNavigated: Story = {
  name: 'Row highlight and navigation indicators',
  globals: { ui5Density: 'compact' },
  render: () => h(Ui5GridTable, {
    rows: [
      { ProductId: 'HT-1000', Name: 'Successful product', Highlight: 'Success', Navigated: false },
      { ProductId: 'HT-1001', Name: 'Product with an error', Highlight: 'Error', Navigated: true },
      { ProductId: 'HT-1002', Name: 'Product with a warning', Highlight: 'Warning', Navigated: false },
      { ProductId: 'HT-1003', Name: 'Informational product', Highlight: 'Information', Navigated: false },
    ],
    rowSettingsTemplate: ({ row }: { row: Record<string, unknown> }) => ({ highlight: String(row.Highlight), navigated: Boolean(row.Navigated) }),
    selectionMode: 'MultiToggle',
    visibleRowCount: 4,
    height: '420px',
    width: '724px',
  }, {
    default: () => [
      h(Ui5TableColumn, { property: 'ProductId', label: 'Product Id', width: '9rem' }),
      h(Ui5TableColumn, { property: 'Name', label: 'Product', width: '16rem' }),
    ],
  }),
}

export const ScrollHandle: Story = {
  name: 'Vertical scroll handle',
  globals: { ui5Density: 'compact' },
  render: () => h(Ui5GridTable, {
    rows: Array.from({ length: 40 }, (_, index) => ({
      ProductId: `HT-${1000 + index}`,
      Name: `Product row ${index + 1}`,
    })),
    rowMode: { type: 'Fixed', rowCount: 6 },
    showScrollHandle: 'On',
    selectionMode: 'None',
    title: 'Vertical scroll handle',
    height: '320px',
    width: '40rem',
  }, {
    default: () => [
      h(Ui5TableColumn, { property: 'ProductId', label: 'Product Id', width: '9rem' }),
      h(Ui5TableColumn, { property: 'Name', label: 'Product', width: '16rem' }),
    ],
  }),
}

export const CellFilterContextMenu: Story = {
  name: 'Cell filter context menu',
  globals: { ui5Density: 'compact' },
  render: () => h(Ui5GridTable, {
    rows: [
      { ProductId: 'HT-1000', Name: 'Notebook Basic 15' },
      { ProductId: 'HT-1001', Name: 'Notebook Basic 17' },
      { ProductId: 'HT-1002', Name: 'Notebook Basic 15' },
      { ProductId: 'HT-1003', Name: 'ITelO Vault' },
    ],
    rowMode: { type: 'Fixed', rowCount: 4 },
    enableCellFilter: true,
    selectionMode: 'None',
    width: '38rem',
  }, {
    default: () => [
      h(Ui5TableColumn, { property: 'ProductId', label: 'Product Id', width: '9rem' }),
      h(Ui5TableColumn, { property: 'Name', label: 'Product', filterProperty: 'Name', width: '16rem' }),
    ],
  }),
}

export const ColumnVisibilityMenu: Story = {
  name: 'Column visibility context menu',
  globals: { ui5Density: 'compact' },
  render: () => h(Ui5GridTable, {
    rows: [
      { ProductId: 'HT-1000', Name: 'Notebook Basic 15', Category: 'Notebook' },
      { ProductId: 'HT-1001', Name: 'Notebook Basic 17', Category: 'Notebook' },
      { ProductId: 'HT-1002', Name: 'ITelO Vault', Category: 'Storage' },
    ],
    rowMode: { type: 'Fixed', rowCount: 3 },
    showColumnVisibilityMenu: true,
    selectionMode: 'None',
    width: '42rem',
  }, {
    default: () => [
      h(Ui5TableColumn, { property: 'ProductId', label: 'Product Id', width: '9rem' }),
      h(Ui5TableColumn, { property: 'Name', label: 'Product', width: '16rem' }),
      h(Ui5TableColumn, { property: 'Category', label: 'Category', width: '10rem' }),
    ],
  }),
}

export const FixedColumnAfterHiddenColumn: Story = {
  name: 'Fixed columns after hidden aggregation',
  globals: { ui5Density: 'compact' },
  render: () => h(Ui5GridTable, {
    rows: Array.from({ length: 4 }, (_, index) => ({
      hidden: `Hidden ${index + 1}`,
      first: `First ${index + 1}`,
      second: `Second ${index + 1}`,
      third: `Third ${index + 1}`,
      fourth: `Fourth ${index + 1}`,
    })),
    rowMode: { type: 'Fixed', rowCount: 4 },
    fixedColumnCount: 1,
    selectionMode: 'None',
    width: '24rem',
  }, {
    default: () => [
      h(Ui5TableColumn, { property: 'hidden', label: 'Hidden', visible: false, width: '12rem' }),
      h(Ui5TableColumn, { property: 'first', label: 'First visible', width: '12rem' }),
      h(Ui5TableColumn, { property: 'second', label: 'Second visible', width: '12rem' }),
      h(Ui5TableColumn, { property: 'third', label: 'Third visible', width: '12rem' }),
      h(Ui5TableColumn, { property: 'fourth', label: 'Fourth visible', width: '12rem' }),
    ],
  }),
}

export const RowContentHeight: Story = {
  name: 'Row content height with SAP frame border',
  globals: { ui5Density: 'compact' },
  render: () => h(Ui5GridTable, {
    rows: Array.from({ length: 8 }, (_, index) => ({
      ProductId: `HT-${1000 + index}`,
      Name: `Product row ${index + 1}`,
    })),
    rowMode: { type: 'Fixed', rowCount: 4, rowContentHeight: 30 },
    selectionMode: 'None',
    width: '100%',
  }, {
    default: () => [
      h(Ui5TableColumn, { property: 'ProductId', label: 'Product Id', width: '9rem' }),
      h(Ui5TableColumn, { property: 'Name', label: 'Product', width: '16rem' }),
    ],
  }),
}

export const InteractiveRows: Story = {
  name: 'Interactive row count and resizer',
  globals: { ui5Density: 'compact' },
  render: () => h(Ui5GridTable, {
    rows: Array.from({ length: 40 }, (_, index) => ({
      ProductId: `HT-${1000 + index}`,
      Name: `Product row ${index + 1}`,
      Quantity: index + 10,
      Supplier: ['Very Best Screens', 'Technocom', 'Smartcards'][index % 3],
    })),
    rowMode: { type: 'Interactive', rowCount: 10, minRowCount: 5, maxRowCount: 24 },
    selectionMode: 'None',
    title: 'Interactive row mode',
    width: '100%',
  }, {
    default: () => [
      h(Ui5TableColumn, { property: 'ProductId', label: 'Product Id', width: '9rem' }),
      h(Ui5TableColumn, { property: 'Name', label: 'Product', width: '14rem' }),
      h(Ui5TableColumn, { property: 'Quantity', label: 'Quantity', width: '7rem' }),
      h(Ui5TableColumn, { property: 'Supplier', label: 'Supplier', width: '13rem' }),
    ],
  }),
}

export const InteractiveRowsWithShortData: Story = {
  name: 'Interactive row mode with short data and pinned rows',
  render: () => h(Ui5GridTable, {
    rows: [
      { ProductId: 'HT-1000', Name: 'First product' },
      { ProductId: 'HT-1001', Name: 'Middle product' },
      { ProductId: 'HT-1002', Name: 'Last product' },
    ],
    rowMode: { type: 'Interactive', rowCount: 6, minRowCount: 5, maxRowCount: 10, fixedTopRowCount: 1, fixedBottomRowCount: 1 },
    selectionMode: 'None',
    title: 'Interactive row mode with pinned rows',
    width: '100%',
  }, {
    default: () => [
      h(Ui5TableColumn, { property: 'ProductId', label: 'Product Id', width: '9rem' }),
      h(Ui5TableColumn, { property: 'Name', label: 'Product', width: '14rem' }),
    ],
  }),
}

export const AutoRowsHideEmpty: Story = {
  name: 'Auto row mode with hideEmptyRows',
  render: () => h(Ui5GridTable, {
    rows: [
      { ProductId: 'HT-1000', Name: 'First product' },
      { ProductId: 'HT-1001', Name: 'Second product' },
    ],
    rowMode: { type: 'Auto', minRowCount: 5, maxRowCount: 5, hideEmptyRows: true },
    selectionMode: 'None',
    title: 'Auto row mode with hidden empty rows',
    width: '100%',
  }, {
    default: () => [
      h(Ui5TableColumn, { property: 'ProductId', label: 'Product Id', width: '9rem' }),
      h(Ui5TableColumn, { property: 'Name', label: 'Product', width: '14rem' }),
    ],
  }),
}

export const AutoRowsFitContainer: Story = {
  name: 'Auto row mode measures extension and footer chrome',
  globals: { ui5Density: 'compact' },
  render: () => h('div', { class: 'ui5-grid-table-auto-rows-host', style: { height: '480px' } }, [
    h(Ui5GridTable, {
      rows: Array.from({ length: 40 }, (_, index) => ({
        ProductId: `HT-${1000 + index}`,
        Name: `Product row ${index + 1}`,
      })),
      height: '100%',
      rowHeight: 33,
      columnHeaderHeight: 33,
      rowMode: { type: 'Auto', minRowCount: 1, maxRowCount: -1 },
      selectionMode: 'None',
      title: 'Auto row mode with measured table chrome',
      width: '100%',
    }, {
      default: () => [
        h(Ui5TableColumn, { property: 'ProductId', label: 'Product Id', width: '9rem' }),
        h(Ui5TableColumn, { property: 'Name', label: 'Product', width: '16rem' }),
      ],
      extension: () => h('div', { style: { height: '36px', display: 'flex', alignItems: 'center', paddingInline: '0.5rem' } }, 'Extension content'),
      footer: () => h('div', { style: { height: '32px', display: 'flex', alignItems: 'center', paddingInline: '0.5rem' } }, 'Footer content'),
    }),
  ]),
}

export const WrappedCellContent: Story = {
  name: 'Long cell text stays within fixed row',
  render: () => h(Ui5GridTable, {
    rows: [
      { Name: 'Wireless DSL Router / Repeater and Print Server' },
      { Name: 'USB Stick' },
    ],
    rowHeight: 33,
    visibleRowCount: 2,
    selectionMode: 'None',
    width: '100%',
  }, {
    default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product Name', width: '8rem' }, {
      default: (context: { row: Record<string, unknown> }) => h('div', h('span', {
        class: 'sapMText sapMTextRenderWhitespaceWrap',
        style: { whiteSpace: 'pre-line', wordWrap: 'break-word' },
      }, String(context.row.Name))),
    }),
  }),
}

export const RowDragDrop: Story = {
  name: 'Row aggregation drag and drop',
  globals: { ui5Density: 'compact' },
  render: () => {
    const rows = [
      { ProductId: 'HT-1000', Name: 'Notebook Basic 15' },
      { ProductId: 'HT-1001', Name: 'Notebook Basic 17' },
      { ProductId: 'HT-1002', Name: 'Notebook Professional' },
    ]
    const dragDropConfig: Ui5TableDragDropConfig[] = [{
      sourceAggregation: 'rows',
      targetAggregation: 'rows',
      dropPosition: 'Between',
      keyboardHandling: true,
      drop: ({ draggedControl, droppedControl, dropPosition }) => {
        document.body.dataset.rowDrop = `${draggedControl.index}:${droppedControl.index}:${dropPosition}`
      },
    }]
    return h(Ui5GridTable, {
      rows,
      dragDropConfig,
      selectionMode: 'None',
      visibleRowCount: 4,
      title: 'Row aggregation drag and drop',
      width: '36rem',
    }, {
      default: () => [
        h(Ui5TableColumn, { property: 'ProductId', label: 'Product Id', width: '12rem' }),
        h(Ui5TableColumn, { property: 'Name', label: 'Product', width: '24rem' }),
      ],
    })
  },
}
