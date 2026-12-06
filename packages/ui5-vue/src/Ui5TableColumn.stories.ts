import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5GridTable from './Ui5GridTable.vue'
import Ui5TableColumn from './Ui5TableColumn.vue'

const meta = {
  title: 'sap.ui.table/Table/Column',
  id: 'sap-ui-table-column',
  component: Ui5TableColumn,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: `A column declaration for <code>Ui5GridTable</code>. The required Vue <code>property</code> selects the row field; UI5 column settings remain available as props. Use the default slot for cell content, <code>#header</code> for custom header content, and <code>#creationTemplate</code> for creation-row cells. The component ref exposes the typed Column API, including property accessors, sorting and filtering, header-menu events, and aggregation methods.`,
      },
    },
  },
  argTypes: {
    property: { description: 'Vue row field used by the cell template.' },
    template: { description: 'UI5-style binding path. Prefer the default Vue slot for custom cells.' },
    label: { description: 'Column header label. A string creates a reactive default label; a control or Vue node is retained as the label aggregation.' },
    multiLabels: { description: 'One label per header level. Combine with headerSpan to merge adjacent columns.' },
    headerSpan: { description: 'Header span for each level: a single number, CSV string, or per-level array.' },
    filterType: { description: 'UI5 type or parser used by Column.filter() to convert filter expressions.' },
    menu: { description: 'Deprecated UI5 menu aggregation. Prefer headerMenu.' },
    headerMenu: { description: 'Header menu association. Accepts a UI5-style ID or a Vue menu instance.' },
  },
} satisfies Meta<typeof Ui5TableColumn>

export default meta
type Story = StoryObj<typeof meta>

const rows = [
  { Product: 'Notebook Basic 15', Category: 'Notebooks', Price: 956 },
  { Product: 'Notebook Basic 17', Category: 'Notebooks', Price: 1249 },
  { Product: 'Monitor UHD', Category: 'Displays', Price: 699 },
]

function renderColumn(args: Story['args']) {
  return h(Ui5GridTable, {
    rows,
    selectionMode: 'None',
    visibleRowCount: rows.length,
    width: '44rem',
  }, {
    default: () => h(Ui5TableColumn, args),
  })
}

export const Basic: Story = {
  args: {
    property: 'Product',
    label: 'Product',
    width: '20rem',
    sortProperty: 'Product',
    filterProperty: 'Product',
  },
  render: renderColumn,
}

export const MultiLevelHeader: Story = {
  args: {
    property: 'Product',
    label: 'Product',
    multiLabels: ['Products', 'Product'],
    headerSpan: [2, 1],
    width: '20rem',
  },
  render: renderColumn,
}

export const CustomCellAndHeader: Story = {
  args: {
    property: 'Price',
    label: 'Price',
    width: '12rem',
  },
  render: args => h(Ui5GridTable, {
    rows,
    selectionMode: 'None',
    visibleRowCount: rows.length,
    width: '44rem',
  }, {
    default: () => [
      h(Ui5TableColumn, { property: 'Product', label: 'Product', width: '20rem' }),
      h(Ui5TableColumn, args, {
        default: ({ value }: { value: unknown }) => h('strong', { class: 'storybook-column-price' }, `$${Number(value).toFixed(2)}`),
        header: () => h('span', { class: 'storybook-column-header' }, 'Price (USD)'),
      }),
    ],
  }),
}
