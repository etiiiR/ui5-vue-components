import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { ODataFilterConditions } from '@ui5-vue/odata/filterConditions'
import type { Ui5DataTableColumn, Ui5DataTableNavigationMode, Ui5DataTableSection } from './ui5DataTable'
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

export const NestedSections: Story = {
  name: 'Nested entity tables with shared filters',
  parameters: {
    docs: {
      description: {
        story: 'Supply a tree of entities through `sections`. Each section has a stable key, title, optional subtitle, child sections, and its own rows. A grid mounts when its section and ancestors are expanded. The shared column filters evaluate every section, including collapsed branches, and preserve expansion state while filtering. Use `v-model:expanded-section-keys` to control expansion and `#sectionHeader="{ section, matchCount, countKnown, level, expanded }"` to customize the header content. Each child grid scrolls through its matching rows, with a visible row limit set by `sectionVisibleRowCount`.',
      },
    },
  },
  render: () => ({
    setup() {
      const products = createDataTableProducts()
      const sections: Ui5DataTableSection[] = [
        {
          key: 'promotions',
          title: 'Promotions',
          children: [
            { key: 'current', title: 'Current assortment', subtitle: 'Week 25 · In store', rows: products.slice(0, 24) },
            { key: 'upcoming', title: 'Upcoming assortment', subtitle: 'Week 26 · Online', rows: products.slice(24, 48) },
          ],
        },
        {
          key: 'seasonal',
          title: 'Seasonal planning',
          children: [
            { key: 'summer', title: 'Summer assortment', subtitle: 'Weeks 27–30 · In store', rows: products.slice(48, 72) },
          ],
        },
      ]
      const expanded = ref<readonly string[]>(['promotions', 'current', 'seasonal'])
      return () => h(Ui5DataTable, {
        'sections': sections,
        columnDefinitions,
        'sectionVisibleRowCount': 6,
        'expandedSectionKeys': expanded.value,
        'onUpdate:expandedSectionKeys': keys => expanded.value = keys,
      }, {
        sectionHeader: ({ section, matchCount }: { section: Ui5DataTableSection, matchCount: number }) => [
          h('strong', section.title),
          section.subtitle && h('span', { style: 'display: block; font-size: var(--sapFontSmallSize); color: var(--sapContent_LabelColor)' }, `${section.subtitle} · ${matchCount}`),
        ],
      })
    },
  }),
}

export const NestedTableOptions: Story = {
  name: 'Standalone and metadata-driven child tables',
  parameters: {
    docs: {
      description: {
        story: 'Each child grid has its own Select All checkbox and column menus for sorting and layout. Its sort and column preferences survive collapsing and reopening within the DataTable. Set `tableOptions` on a section or use the `sectionTableOptions` callback for discovered sections. Supply `columnDefinitions` for a standalone configuration, or set `metadata: true` to discover columns from the section’s OData collection. You can also supply an explicit metadata request. Use `metadataOverrides` to alter the generated fields, `additionalColumns` to extend them, and `columnOverrides` to change any column option. Customize grid properties or use scoped header and cell slots. The global filter uses the outer table’s filter fields.',
      },
    },
  },
  render: () => ({
    setup() {
      const products = createDataTableProducts()
      const productsPath = '/Campaigns(1)/Products'
      const model = createDataTableProductsService(undefined, { [productsPath]: products.slice(12, 24) })
      const sections: Ui5DataTableSection[] = [
        {
          key: 'standalone',
          title: 'Standalone columns',
          rows: products.slice(0, 12),
          tableOptions: {
            columnDefinitions: [
              { property: 'ID', label: 'ID', sortProperty: 'ID', width: '8rem' },
              { property: 'Name', label: 'Product', sortProperty: 'Name' },
              { property: 'Stock', label: 'Stock', sortProperty: 'Stock', hAlign: 'End', width: '9rem' },
            ],
          },
        },
        {
          key: 'metadata',
          title: 'Metadata with column overrides',
          odataPath: productsPath,
          tableOptions: {
            metadata: { version: 4, model, path: '/Products', properties: ['ID', 'Name', 'Price'] },
            metadataOverrides: { overrides: { Name: { label: 'Article' } } },
            columnOverrides: { ID: { width: '8rem' }, Price: { label: 'Current price', width: '9rem' } },
            additionalColumns: [{ property: 'Available', label: 'Availability', sortProperty: 'Available', width: '9rem' }],
          },
        },
      ]
      return () => h(Ui5DataTable, {
        model,
        sections,
        columnDefinitions,
        sectionVisibleRowCount: 5,
        expandedSectionKeys: ['standalone', 'metadata'],
      })
    },
  }),
}

const odataSectionColumns = columnDefinitions.map((column): Ui5DataTableColumn => column.property === 'ID'
  ? {
      ...column,
      operators: ['EQ'],
      maxConditions: 1,
      filterField: { key: 'ID', path: 'ID', label: 'Product ID', edmType: 'Edm.Int32' },
    }
  : { ...column, filterControl: 'none' })

export const ODataNestedSections: Story = {
  name: 'Lazy OData associations and compositions',
  parameters: {
    docs: {
      description: {
        story: 'Set `odataPath` on a section to a collection or a to-many navigation path on the shared OData model. Expanding requests the first viewport of rows. Try entering `=49` under Product ID to locate the collapsed Summer assortment using filtered counts. Change the sort or columns in an expanded grid, then use Save As and set the view as the default to restore those preferences after reloading. Rows are still fetched on expansion.',
      },
    },
  },
  render: () => ({
    setup() {
      const products = createDataTableProducts()
      const current = '/Campaigns(1)/Products'
      const upcoming = '/Campaigns(2)/Products'
      const summer = '/Seasons(1)/Campaigns(3)/Products'
      const model = createDataTableProductsService(undefined, {
        [current]: products.slice(0, 24),
        [upcoming]: products.slice(24, 48),
        [summer]: products.slice(48, 72),
      })
      const sections: Ui5DataTableSection[] = [
        { key: 'promotions', title: 'Promotions', children: [
          { key: 'current', title: 'Current assortment', odataPath: current },
          { key: 'upcoming', title: 'Upcoming assortment', odataPath: upcoming },
        ] },
        { key: 'seasonal', title: 'Seasonal planning', children: [
          { key: 'summer', title: 'Summer assortment', odataPath: summer },
        ] },
      ]
      return () => h(Ui5DataTable, {
        model,
        sections,
        columnDefinitions: odataSectionColumns,
        sectionVisibleRowCount: 6,
        variantManagement: true,
        persistencyKey: 'storybook.dataTable.nestedOData',
      })
    },
  }),
}

export const ODataDiscoveredSections: Story = {
  name: 'Sections discovered from OData parents',
  parameters: {
    docs: {
      description: {
        story: 'The table reads the Campaigns entity set and discovers Products (a composition) and Alternatives (an association) from CSDL. Expanding a collection loads its rows. Enter `=49` under Product ID to find a match in a collapsed campaign without fetching its rows. Use `navigationProperties` to choose which to-many properties share the table’s columns.',
      },
    },
  },
  render: () => ({
    setup() {
      const products = createDataTableProducts()
      const model = createDataTableProductsService(undefined, {
        '/Campaigns(1)/Products': products.slice(0, 12),
        '/Campaigns(1)/Alternatives': products.slice(12, 24),
        '/Campaigns(2)/Products': products.slice(24, 48),
        '/Campaigns(2)/Alternatives': products.slice(48, 72),
      }, [
        { ID: 1, Name: 'Spring campaign', Subtitle: 'In store' },
        { ID: 2, Name: 'Summer campaign', Subtitle: 'Online' },
      ])
      const odataSections = { path: '/Campaigns', titleProperty: 'Name', subtitleProperty: 'Subtitle' }
      return () => h(Ui5DataTable, { model, odataSections, columnDefinitions: odataSectionColumns, sectionVisibleRowCount: 6 })
    },
  }),
}

export const ODataFullCollection: Story = {
  name: 'Flat OData collection with local filters',
  parameters: {
    docs: {
      description: {
        story: 'Use `odataLoadMode="All"` on a flat table to read the collection without a requested page limit. The grid filters the loaded rows locally. The client follows continuation links when the service enforces paging.',
      },
    },
  },
  render: () => ({
    setup() {
      const model = createDataTableProductsService()
      return () => h(Ui5DataTable, { model, odataPath: '/Products', odataLoadMode: 'All', columnDefinitions })
    },
  }),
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
