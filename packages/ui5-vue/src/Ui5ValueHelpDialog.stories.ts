import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { Ui5ValueHelpToken } from './ui5ValueHelpDialog'
import { createODataV4Model } from '@ui5-vue/odata'
import { h, ref } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5FilterBar from './Ui5FilterBar.vue'
import Ui5FilterGroupItem from './Ui5FilterGroupItem.vue'
import Ui5Input from './Ui5Input.vue'
import Ui5SearchField from './Ui5SearchField.vue'
import Ui5ValueHelpDialog from './Ui5ValueHelpDialog.vue'

const rows = [
  { ProductId: 'HT-1000', Name: 'Notebook Basic 15', Category: 'Notebooks' },
  { ProductId: 'HT-1001', Name: 'Notebook Basic 17', Category: 'Notebooks' },
  { ProductId: 'HT-1002', Name: 'Notebook Basic 18', Category: 'Notebooks' },
  { ProductId: 'HT-1010', Name: 'Notebook Professional 15', Category: 'Notebooks' },
  { ProductId: 'HT-1030', Name: 'Ergo Screen E-I', Category: 'Flat Screens' },
  { ProductId: 'HT-1035', Name: 'Flat Basic', Category: 'Flat Screens' },
]
const columns = [
  { property: 'ProductId', label: 'Product ID' },
  { property: 'Name', label: 'Name' },
  { property: 'Category', label: 'Category' },
]
const meta = {
  title: 'sap.ui.comp/ValueHelpDialog',
  component: Ui5ValueHelpDialog,
} satisfies Meta<typeof Ui5ValueHelpDialog>
export default meta
type Story = StoryObj<typeof meta>

function valueHelpDialog(props: Record<string, unknown> = {}, initialTokens: Ui5ValueHelpToken[] = [], slots: Record<string, () => unknown> = {}) {
  return () => ({
    setup() {
      const open = ref(true)
      const tokens = ref<Ui5ValueHelpToken[]>(initialTokens)
      return () => h('div', [
        h(Ui5Button, { text: 'Open Value Help', onPress: () => open.value = true }),
        h('p', { 'data-testid': 'tokens' }, tokens.value.map(token => token.text).join(', ')),
        h(Ui5ValueHelpDialog, {
          'id': 'vhd',
          'title': 'Product',
          'itemKey': 'ProductId',
          'descriptionKey': 'Name',
          rows,
          columns,
          'open': open.value,
          'onUpdate:open': (value: boolean) => open.value = value,
          'tokens': tokens.value,
          'onUpdate:tokens': (value: Ui5ValueHelpToken[]) => tokens.value = value,
          ...props,
        }, slots),
      ])
    },
  })
}

const manyRows = Array.from({ length: 200 }, (_, index) => ({
  ProductId: `HT-${String(2000 + index)}`,
  Name: `Product ${index + 1}`,
  Category: ['Notebooks', 'Flat Screens', 'Software', 'Accessories'][index % 4]!,
}))

/** Multi selection of items with the selected items panel. */
export const MultiSelect: Story = { render: valueHelpDialog({}, [{ key: 'HT-1001', text: 'Notebook Basic 17 (HT-1001)' }]) }
/** Single selection: selecting a row takes the value over and closes the dialog. */
/** More products than fit: the table scrolls inside the dialog. */
export const ManyProducts: Story = { render: valueHelpDialog({ rows: manyRows }) }

export const SingleSelect: Story = { render: valueHelpDialog({ supportMultiselect: false }) }
/** Search and Select plus Define Conditions tabs. */
export const WithConditions: Story = {
  render: valueHelpDialog({ supportRanges: true, rangeKeyFields: [{ key: 'ProductId', label: 'Product ID', type: 'string' }] }, [
    { key: 'HT-1000', text: 'Notebook Basic 15 (HT-1000)' },
    { key: 'range_0', text: '*Note*', range: { exclude: false, operation: 'Contains', keyField: 'ProductId', value1: 'Note', value2: null } },
  ]),
}
/** Define Conditions only. */
export const ConditionsOnly: Story = { render: valueHelpDialog({ supportRangesOnly: true, rangeKeyFields: [{ key: 'ProductId', label: 'Product ID', type: 'string' }, { key: 'Name', label: 'Name', type: 'string' }] }) }
/** A FilterBar (advancedMode, collapsed) with a basic search: the dialog fills in basicSearchText and labels the search field. */
export const WithFilterBar: Story = {
  render: valueHelpDialog({ supportRanges: true, basicSearchText: 'Note', rangeKeyFields: [{ key: 'ProductId', label: 'Product ID', type: 'string' }] }, [], {
    filterBar: () => h(Ui5FilterBar, { id: 'fb', advancedMode: true, filterBarExpanded: false }, {
      basicSearch: () => h(Ui5SearchField, { id: 'sf', showSearchButton: false }),
      default: () => [h(Ui5FilterGroupItem, { groupName: '__$INTERNAL$', name: 'Category', label: 'Category', visibleInFilterBar: true }, { default: () => h(Ui5Input, { id: 'fbCat' }) })],
    }),
  }),
}
/** Typed key fields: a numeric Input (parsed and formatted), a DatePicker, a TimePicker, a boolean Select and a NUMC Input. */
export const TypedConditions: Story = {
  render: valueHelpDialog({
    supportRangesOnly: true,
    rangeKeyFields: [
      { key: 'Price', label: 'Price', type: 'numeric', precision: 13, scale: 2 },
      { key: 'ReleaseDate', label: 'Release Date', type: 'date' },
      { key: 'Time', label: 'Time', type: 'time' },
      { key: 'Discontinued', label: 'Discontinued', type: 'boolean' },
      { key: 'Code', label: 'Code', type: 'numc', maxLength: 6 },
    ],
  }),
}
/** The default table bound to an OData V4 list binding: the selection follows the loaded contexts. */
export const ODataTable: Story = {
  render: () => valueHelpDialog({
    rows: null,
    binding: createODataV4Model({
      serviceUrl: '/vhdsrv/',
      fetch: async () => Response.json({ '@odata.count': rows.length, 'value': rows.map(row => ({ ...row, '@odata.id': `/vhdsrv/Products('${row.ProductId}')` })) }),
    }).bindList('/Products', { $count: true }),
  }, [{ key: 'HT-1001', text: 'Notebook Basic 17 (HT-1001)' }])(),
}
