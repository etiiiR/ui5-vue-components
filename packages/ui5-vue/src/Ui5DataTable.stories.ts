import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { ODataFilterConditions } from '@ui5-vue/odata/filterConditions'
import type { Ui5DataTableColumn, Ui5DataTableNavigationMode } from './ui5DataTable'
import { createODataV4Model } from '@ui5-vue/odata/v4'
import { h, ref, shallowRef } from 'vue'
import { createDataTableProducts, createDataTableProductsService } from '../../../src/samples/dataTableProductsFixture'
import Ui5DataTable from './Ui5DataTable.vue'
import { createUi5MemoryTableVariantStore } from './ui5TableVariantStore'

const meta = {
  title: 'sap.ui.table/DataTable',
  component: Ui5DataTable,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: 'A `sap.ui.table.Table` (Ui5GridTable) with a filter row under the column headers and a paginated or scrolling row navigation. Each filter cell takes condition tokens (`=A`, `>10`, `1...5`, `!=x`, `*abc*`, `<empty>`), booleans a Yes/No select, fixed value lists a multi-selection. `navigationMode` switches between `Paginated` (page buttons, rows per page, "26–50 of 240") and `Scroll` (the sap.ui.table virtual scrolling). Columns come from `columnDefinitions` or from OData metadata (`metadata` + `model`, UI.LineItem); column visibility, order and width, sort, filter conditions, page size and navigation mode are saved as views with `variantManagement` and `persistencyKey`. Every Ui5GridTable prop, event and slot passes through; `getGridTable()` returns the sap.ui.table API.',
      },
    },
  },
} satisfies Meta<typeof Ui5DataTable>

export default meta
type Story = StoryObj<typeof meta>

const columnDefinitions: Ui5DataTableColumn[] = [
  { property: 'ID', label: 'Product ID', filterProperty: 'ID', sortProperty: 'ID', width: '8rem', hAlign: 'End' },
  { property: 'Name', label: 'Product', filterProperty: 'Name', sortProperty: 'Name' },
  { property: 'Category', label: 'Category', filterProperty: 'Category', sortProperty: 'Category', width: '10rem' },
  { property: 'Price', label: 'Price', filterProperty: 'Price', sortProperty: 'Price', width: '9rem', hAlign: 'End' },
  { property: 'Stock', label: 'In Stock', filterProperty: 'Stock', sortProperty: 'Stock', width: '8rem', hAlign: 'End' },
  { property: 'Available', label: 'Available', filterProperty: 'Available', width: '8rem' },
  { property: 'ReleaseDate', label: 'Release Date', filterProperty: 'ReleaseDate', sortProperty: 'ReleaseDate', width: '10rem' },
]

function clientTable(navigation: Ui5DataTableNavigationMode, extra: Record<string, unknown> = {}): NonNullable<Story['render']> {
  return () => ({
    setup() {
      const rows = createDataTableProducts()
      const navigationMode = ref(navigation)
      const page = ref(1)
      const pageSize = ref(25)
      const conditions = ref<ODataFilterConditions>({})
      return () => h('div', { style: 'padding: 1rem; display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem' }, [
        h(Ui5DataTable, {
          'rows': rows,
          columnDefinitions,
          'selectionMode': 'MultiToggle',
          'navigationMode': navigationMode.value,
          'onUpdate:navigationMode': (value: Ui5DataTableNavigationMode) => navigationMode.value = value,
          'page': page.value,
          'onUpdate:page': (value: number) => page.value = value,
          'pageSize': pageSize.value,
          'onUpdate:pageSize': (value: number) => pageSize.value = value,
          'filterConditions': conditions.value,
          'onUpdate:filterConditions': (value: ODataFilterConditions) => conditions.value = value,
          'showNavigationModeSwitch': true,
          'visibleRowCount': 12,
          ...extra,
        }, { title: () => h('span', { class: 'sapMTitle sapMTitleStyleH4' }, 'Products') }),
        h('pre', { style: 'margin: 0; font: var(--sapFontSmallSize) var(--sapFontFamily); color: var(--sapContent_LabelColor); white-space: pre-wrap; overflow-wrap: anywhere' }, `filterConditions: ${JSON.stringify(conditions.value)}`),
      ])
    },
  })
}

export const Paginated: Story = {
  name: 'Filter row and pagination',
  render: clientTable('Paginated'),
}

export const Scrolling: Story = {
  name: 'Filter row and scrolling',
  render: clientTable('Scroll'),
}

export const Compact: Story = {
  name: 'Compact density',
  globals: { ui5Density: 'compact' },
  render: clientTable('Paginated'),
}

export const SavedViews: Story = {
  name: 'Saved views (variant management)',
  render: clientTable('Paginated', {
    variantManagement: true,
    persistencyKey: 'storybook.dataTable.products',
    variantStore: createUi5MemoryTableVariantStore(),
  }),
}

export const ODataMetadata: Story = {
  name: 'Columns from OData metadata',
  render: () => ({
    setup() {
      const lastQuery = shallowRef('')
      const model = createDataTableProductsService((query) => {
        lastQuery.value = [...query.entries()].map(([key, value]) => `${key}=${value}`).join('&')
      })
      return () => h('div', { style: 'padding: 1rem; display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem' }, [
        h(Ui5DataTable, {
          model,
          metadata: { version: 4, model, path: '/Products' },
          pageSize: 25,
          showNavigationModeSwitch: true,
        }, { title: () => h('span', { class: 'sapMTitle sapMTitleStyleH4' }, 'Catalog (OData V4)') }),
        h('pre', { style: 'margin: 0; font: var(--sapFontSmallSize) var(--sapFontFamily); color: var(--sapContent_LabelColor); white-space: pre-wrap; overflow-wrap: anywhere' }, `Last request: ${lastQuery.value}`),
      ])
    },
  }),
}

export const CapCatalogBenchmark: Story = {
  name: 'CAP benchmark · 100,000 products',
  parameters: {
    sapBackend: 'cap',
    docs: {
      description: {
        story: 'Run `pnpm cap:install` and start Storybook in CAP mode. Products and columns come from the CAP OData V4 service. The Category filter opens a metadata-driven lookup table. Open Columns to show or hide any of the 25 fields. Switch between Pages and Scroll to compare server reads. Timings measure fetch to HTTP response headers.',
      },
    },
  },
  render: () => ({
    setup() {
      const productReads = ref(0)
      const lookupReads = ref(0)
      const lastProductRead = shallowRef<{ sequence: number, range: string, milliseconds: number }>()
      const error = ref('')
      const serviceUrl = '/__sap_cap_benchmark/catalog-benchmark/'
      const model = createODataV4Model({
        serviceUrl,
        fetch: async (resource, init) => {
          const url = new URL(resource instanceof Request ? resource.url : String(resource), globalThis.location.origin)
          const products = url.pathname === `${serviceUrl}Products`
          const categories = url.pathname === `${serviceUrl}Categories`
          const sequence = products ? ++productReads.value : 0
          if (categories)
            lookupReads.value++
          const started = performance.now()
          const response = await globalThis.fetch(resource, init)
          if (url.pathname === `${serviceUrl}$metadata` || ((products || categories) && response.status === 404)) {
            const metadataAvailable = response.ok && response.headers.get('content-type')?.includes('xml')
            error.value = metadataAvailable ? '' : 'The CAP benchmark route is unavailable. Restart Storybook and its CAP service in CAP mode.'
          }
          if (products && sequence >= (lastProductRead.value?.sequence ?? 0)) {
            lastProductRead.value = {
              sequence,
              range: `skip ${url.searchParams.get('$skip') ?? '0'}, top ${url.searchParams.get('$top') ?? '—'}`,
              milliseconds: Math.round(performance.now() - started),
            }
          }
          return response
        },
      })
      const metadata = { version: 4 as const, model, path: '/Products' }
      const defaultHiddenColumns = [
        'Manufacturer',
        'Supplier',
        'Cost',
        'Currency',
        'ReservedStock',
        'ReorderPoint',
        'Warehouse',
        'Country',
        'Status',
        'Rating',
        'ReviewCount',
        'WeightGrams',
        'WarrantyMonths',
        'LeadTimeDays',
        'ReleaseDate',
        'LastRestocked',
        'Description',
      ]
      return () => h('main', { style: 'padding: 1rem; display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem' }, [
        h('div', { role: 'status', style: 'font: var(--sapFontSmallSize) var(--sapFontFamily); color: var(--sapContent_LabelColor)' }, [
          `Product reads ${productReads.value} · Category reads ${lookupReads.value}`,
          lastProductRead.value ? ` · Last product response ${lastProductRead.value.milliseconds} ms (${lastProductRead.value.range})` : '',
        ]),
        error.value
          ? h('p', { role: 'alert', style: 'margin: 0' }, error.value)
          : h(Ui5DataTable, {
              model,
              metadata,
              defaultHiddenColumns,
              pageSize: 25,
              visibleRowCount: 14,
              showNavigationModeSwitch: true,
            }, { title: () => h('span', { class: 'sapMTitle sapMTitleStyleH4' }, 'Product Catalog') }),
      ])
    },
  }),
}
