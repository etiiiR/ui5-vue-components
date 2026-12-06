import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { Ui5ResponsiveTableRow } from './ui5ResponsiveTable'
import { h } from 'vue'
import productRows from '../../../src/data/products.json'
import ResponsiveTableProductsSample from '../../../src/samples/ResponsiveTableProductsSample.vue'
import Ui5GroupHeaderListItem from './Ui5GroupHeaderListItem.vue'
import Ui5ResponsiveTable from './Ui5ResponsiveTable.vue'
import Ui5ScrollContainer from './Ui5ScrollContainer.vue'

const meta = {
  title: 'sap.m/Table/Examples',
  id: 'sap-m-table',
  component: Ui5ResponsiveTable,
} satisfies Meta<typeof Ui5ResponsiveTable>

export default meta
type Story = StoryObj<typeof meta>

/** The SAPUI5 "Products" demo (toolbar, sticky options, pop-in layout picker) as a sample app. */
export const Products: Story = {
  render: () => h(ResponsiveTableProductsSample, { items: productRows }),
}

function renderGenericTable(args: Story['args'], rtl = false) {
  document.documentElement.dir = rtl ? 'rtl' : 'ltr'
  document.body.dir = rtl ? 'rtl' : 'ltr'
  document.documentElement.classList.toggle('sapUiRtl', rtl)
  document.body.classList.toggle('sapUiRtl', rtl)
  return h(Ui5ResponsiveTable, args)
}

const genericArgs = {
  items: undefined,
  rows: [
    { id: '1000', name: 'Notebook Basic 15', category: 'Computers', price: 956 },
    { id: '1001', name: 'Notebook Basic 17', category: 'Computers', price: 1249 },
  ],
  columns: [
    { key: 'id', header: 'Product ID', width: '8rem' },
    { key: 'name', header: 'Product', minScreenWidth: 'Tablet', demandPopin: true },
    { key: 'category', header: 'Category', minScreenWidth: 'Tablet', demandPopin: true, importance: 'Low' as const },
    { key: 'price', header: 'Price', hAlign: 'End' as const },
  ],
}

export const Generic: Story = {
  args: genericArgs,
  render: args => renderGenericTable(args),
}

export const GenericPopinBlock: Story = {
  args: { ...genericArgs, contextualWidth: 500, popinLayout: 'Block' },
  render: args => renderGenericTable(args),
}

export const GenericPopinGridLarge: Story = {
  args: { ...genericArgs, contextualWidth: 500, popinLayout: 'GridLarge' },
  render: args => renderGenericTable(args),
}

export const GenericPopinGridSmall: Story = {
  args: { ...genericArgs, contextualWidth: 500, popinLayout: 'GridSmall' },
  render: args => renderGenericTable(args),
}

export const GenericAutoPopin: Story = {
  args: {
    ...genericArgs,
    contextualWidth: 520,
    autoPopinMode: true,
    columns: genericArgs.columns.map(column => ({
      ...column,
      minScreenWidth: undefined,
      demandPopin: undefined,
      autoPopinWidth: 8,
    })),
  },
  render: args => renderGenericTable(args),
}

export const GenericBackgroundSolid: Story = {
  args: { ...genericArgs, backgroundDesign: 'Solid' },
  render: args => renderGenericTable(args),
}

export const GenericBackgroundTransparent: Story = {
  args: { ...genericArgs, backgroundDesign: 'Transparent' },
  render: args => renderGenericTable(args),
}

export const GenericAlternateRowColors: Story = {
  args: { ...genericArgs, alternateRowColors: true },
  render: args => renderGenericTable(args),
}

export const GenericShowOverlay: Story = {
  args: { ...genericArgs, showOverlay: true },
  render: args => renderGenericTable(args),
}

export const GenericGrouped: Story = {
  args: genericArgs,
  render: args => h(Ui5ResponsiveTable, args, {
    groupHeader: ({ index }: { row: Ui5ResponsiveTableRow, index: number }) => index === 0
      ? h(Ui5GroupHeaderListItem, { id: 'responsive-table-hardware-group', title: 'Hardware', count: '2' })
      : [],
  }),
}

export const GenericHiddenColumn: Story = {
  args: {
    ...genericArgs,
    columns: genericArgs.columns.map(column => column.key === 'category' ? { ...column, visible: false } : column),
  },
  render: args => renderGenericTable(args),
}

const styledColumns = genericArgs.columns.map(column => column.key === 'category' ? { ...column, styleClass: 'text-red-500' } : column)

export const GenericStyled: Story = {
  args: { ...genericArgs, columns: styledColumns },
  render: args => renderGenericTable(args),
}

export const GenericHiddenColumnStyled: Story = {
  args: { ...genericArgs, columns: styledColumns.map(column => column.key === 'category' ? { ...column, visible: false } : column) },
  render: args => renderGenericTable(args),
}

export const GenericStyledRtl: Story = {
  args: { ...genericArgs, columns: styledColumns },
  render: args => renderGenericTable(args, true),
}

export const GenericHiddenColumnStyledRtl: Story = {
  args: { ...genericArgs, columns: styledColumns.map(column => column.key === 'category' ? { ...column, visible: false } : column) },
  render: args => renderGenericTable(args, true),
}

export const GenericRtl: Story = {
  args: genericArgs,
  render: args => renderGenericTable(args, true),
}

export const GenericHiddenColumnRtl: Story = {
  args: {
    ...genericArgs,
    columns: genericArgs.columns.map(column => column.key === 'category' ? { ...column, visible: false } : column),
  },
  render: args => renderGenericTable(args, true),
}

export const GenericGrowing: Story = {
  args: {
    ...genericArgs,
    rows: ['15', '17', '18', '19', '20'].map((size, index) => ({ id: `${1000 + index}`, name: `Notebook Basic ${size}`, category: 'Computers', price: 956 + index * 100 })),
    growing: true,
    growingThreshold: 2,
  } as Story['args'],
  render: args => renderGenericTable(args),
}

export const GenericSticky: Story = {
  args: {
    ...genericArgs,
    columns: genericArgs.columns.map(column => ({ key: column.key, header: column.header })),
    rows: ['15', '17', '18', '19', '20'].map((size, index) => ({ id: `${1000 + index}`, name: `Notebook Basic ${size}`, category: 'Computers', price: 956 + index * 100 })),
    sticky: ['ColumnHeaders'],
  } as Story['args'],
  render: args => h(Ui5ScrollContainer, { height: '150px', width: '100%', vertical: true }, () => renderGenericTable(args)),
}
