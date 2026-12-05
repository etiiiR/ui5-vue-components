import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { createODataV2Model } from '@ui5-vue/odata'
import { h } from 'vue'
import ordersMetadata from '../../../test/fixtures/smart-filter-bar-controls-v2.metadata.xml?raw'
import documentsMetadata from '../../../test/fixtures/smart-filter-bar-dates-v2.metadata.xml?raw'
import metadata from '../../../test/fixtures/smart-filter-bar-v2.metadata.xml?raw'
import Ui5SmartFilterBar from './Ui5SmartFilterBar.vue'

/** A V2 model serving the Products metadata (SelectionFields, filter restrictions, a required filter). */
function model() {
  return createODataV2Model({
    serviceUrl: '/sfbsrv/',
    fetch: async (resource) => {
      if (String(resource).includes('$metadata'))
        return new Response(metadata, { headers: { 'Content-Type': 'application/xml' } })
      return Response.json({ d: { results: [] } })
    },
  })
}
const meta = {
  title: 'sap.ui.comp/SmartFilterBar',
  component: Ui5SmartFilterBar,
  args: { model: model(), entitySet: 'Products' },
} satisfies Meta<typeof Ui5SmartFilterBar>
export default meta
type Story = StoryObj<typeof meta>

function smartFilterBar(props: Record<string, unknown> = {}) {
  return () => () => h('div', { style: 'width: 1000px' }, [h(Ui5SmartFilterBar, { id: 'sfb', model: model(), entitySet: 'Products', persistencyKey: '', ...props })])
}

/** The default toolbar with the header and the basic search, the SelectionFields and the required Supplier. */
export const Toolbar: Story = { render: smartFilterBar({ header: 'Products', enableBasicSearch: true }) }
/** The filter bar layout (useToolbar false). */
export const Basic: Story = { render: smartFilterBar({ useToolbar: false }) }
/** ControlConfiguration: a label, a default value, a filter in the filter bar and a hidden filter. */
export const ControlConfiguration: Story = {
  render: smartFilterBar({
    useToolbar: false,
    controlConfiguration: [
      { key: 'Category', label: 'Product Category', defaultFilterValues: [{ low: 'Toys' }] },
      { key: 'ReleaseDate', visibleInAdvancedArea: true },
      { key: 'Price', visible: false },
    ],
  }),
}

/** An Orders service with value lists: StatusVH and CurrencyVH (fixed values) and CustomerVH (with search). */
function ordersModel() {
  const sets: Record<string, Array<Record<string, unknown>>> = {
    StatusVH: [{ Code: 'A', Text: 'Active' }, { Code: 'C', Text: 'Closed' }, { Code: 'O', Text: 'Open' }],
    CurrencyVH: [{ Code: 'EUR', Name: 'Euro' }, { Code: 'USD', Name: 'US Dollar' }],
    CustomerVH: [{ CustomerId: 'C1', Name: 'Acme', City: 'Berlin' }, { CustomerId: 'C2', Name: 'Globex', City: 'Paris' }],
    Orders: [],
  }
  return createODataV2Model({
    serviceUrl: '/sfbcsrv/',
    useBatch: false,
    fetch: async (resource) => {
      const url = new URL(String(resource), 'http://localhost')
      if (url.pathname.includes('$metadata'))
        return new Response(ordersMetadata, { headers: { 'Content-Type': 'application/xml' } })
      const set = url.pathname.split('/').pop()!.replace(/\(.*$/, '')
      const search = (url.searchParams.get('search') ?? '').toLowerCase()
      const filter = url.searchParams.get('$filter') ?? ''
      const contains = /substringof\('([^']*)'/.exec(filter)?.[1]?.toLowerCase() ?? ''
      const rows = (sets[set] ?? []).filter(row => (!search || Object.values(row).some(value => String(value).toLowerCase().includes(search))) && (!contains || Object.values(row).some(value => String(value).toLowerCase().includes(contains))))
      return Response.json({ d: { results: rows.map(row => ({ ...row, __metadata: { uri: `/sfbcsrv/${set}('${Object.values(row)[0]}')` } })), __count: String(rows.length) } })
    },
  })
}
/** A Documents service with date, calendar date, date-time and fiscal / calendar period filters. */
function documentsModel() {
  return createODataV2Model({
    serviceUrl: '/sfbdocs/',
    useBatch: false,
    fetch: async resource => String(resource).includes('$metadata') ? new Response(documentsMetadata, { headers: { 'Content-Type': 'application/xml' } }) : Response.json({ d: { results: [], __count: '0' } }),
  })
}
/** FilterProvider#_getControlConstructor: DatePicker, DateRangeSelection, DateTimePicker, TimePicker, ComboBox, MultiComboBox, Select, MultiInput (value help and type-ahead) and Input. */
export const Controls: Story = {
  render: () => () => h('div', { style: 'width: 1000px' }, [h(Ui5SmartFilterBar, { id: 'sfb', model: ordersModel(), entitySet: 'Orders', useToolbar: false, persistencyKey: '' })]),
}

/** persistencyKey: the SmartVariantManagement with the UI.SelectionVariant "Open Orders" (considerSelectionVariants). */
export const Variants: Story = {
  render: () => () => h('div', { style: 'width: 1000px' }, [h(Ui5SmartFilterBar, { id: 'sfb', model: ordersModel(), entitySet: 'Orders', persistencyKey: 'storybook.orders', considerSelectionVariants: true, defaultSelectionVariantName: 'OpenOrders' })]),
}

/** useDateRangeType: DynamicDateRange filters; fiscal / calendar period inputs and a time zone (ControlConfiguration). */
export const DateRanges: Story = {
  render: () => () => h('div', { style: 'width: 1000px' }, [h(Ui5SmartFilterBar, { id: 'sfb', model: documentsModel(), entitySet: 'Documents', useToolbar: false, persistencyKey: '', useDateRangeType: true, controlConfiguration: [{ key: 'ChangedAt', timezone: 'America/New_York' }] })]),
}
