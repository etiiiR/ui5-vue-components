import type { ODataFilterConditions } from '@ui5-vue/odata/filterConditions'
import { createODataV2Model, createODataV4Model } from '@ui5-vue/odata'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h, nextTick } from 'vue'
import Ui5DataTableFilterField from '../../packages/ui5-vue/src/internal/Ui5DataTableFilterField.vue'
import { getUi5DataTablePageItems } from '../../packages/ui5-vue/src/ui5DataTable'
import Ui5DataTable from '../../packages/ui5-vue/src/Ui5DataTable.vue'
import { ui5DataTableMessages } from '../../packages/ui5-vue/src/ui5DataTableMessages'
import Ui5GridTable from '../../packages/ui5-vue/src/Ui5GridTable.vue'
import Ui5MultiInput from '../../packages/ui5-vue/src/Ui5MultiInput.vue'
import Ui5ODataTableVariants from '../../packages/ui5-vue/src/Ui5ODataTableVariants.vue'
import Ui5P13nPopup from '../../packages/ui5-vue/src/Ui5P13nPopup.vue'
import Ui5P13nSelectionPanel from '../../packages/ui5-vue/src/Ui5P13nSelectionPanel.vue'
import { createUi5LocalStorageTableVariantStore, createUi5MemoryTableVariantStore } from '../../packages/ui5-vue/src/ui5TableVariantStore'
import Ui5VariantManagement from '../../packages/ui5-vue/src/Ui5VariantManagement.vue'
import { createDataTableProductsService } from '../../src/samples/dataTableProductsFixture'
import metadataV2Xml from '../fixtures/cap-planning-v2.metadata.xml?raw'
import metadataXml from '../fixtures/cap-planning-v4.metadata.xml?raw'
import { expectConsistentMessageBundle } from '../helpers/messageBundleChecks'

const rows = Array.from({ length: 30 }, (_, index) => ({
  id: index + 1,
  Name: `Product ${String(index + 1).padStart(2, '0')}`,
  Amount: (index + 1) * 2,
  Active: index % 2 === 0,
  Category: index < 10 ? 'Laptops' : 'Monitors',
}))
const columnDefinitions = [
  { property: 'id', label: 'ID', filterProperty: 'id' },
  { property: 'Name', label: 'Name', filterProperty: 'Name' },
  { property: 'Amount', label: 'Amount', filterProperty: 'Amount' },
  { property: 'Active', label: 'Active', filterProperty: 'Active' },
  { property: 'Category', label: 'Category', filterControl: 'none' as const },
]

function mountTable(props: Record<string, unknown> = {}) {
  return mount(Ui5DataTable, { attachTo: document.body, props: { rows, columnDefinitions, pageSize: 10, ...props } })
}

function shownIds(wrapper: ReturnType<typeof mountTable>) {
  return wrapper.findAll('.ui5-grid-table-scroll .sapUiTableContentRow:not(.sapUiTableRowHidden)')
    .map(row => Number(row.findAll('[role="gridcell"]')[0]?.text()))
}

function filterField(wrapper: ReturnType<typeof mountTable>, label: string) {
  return wrapper.findAllComponents(Ui5DataTableFilterField).find(field => field.props('label') === label)!
}

async function typeCondition(wrapper: ReturnType<typeof mountTable>, label: string, text: string) {
  filterField(wrapper, label).findComponent(Ui5MultiInput).vm.$emit('submit', { value: text })
  await flushPromises()
}

describe('ui5DataTable page items', () => {
  it('keeps the first and last page, the neighbours of the current page and ellipses for the gaps', () => {
    expect(getUi5DataTablePageItems(1, 1)).toEqual([1])
    expect(getUi5DataTablePageItems(2, 5)).toEqual([1, 2, 3, 4, 5])
    expect(getUi5DataTablePageItems(1, 20)).toEqual([1, 2, 3, 4, 5, 'end-ellipsis', 20])
    expect(getUi5DataTablePageItems(10, 20)).toEqual([1, 'start-ellipsis', 9, 10, 11, 'end-ellipsis', 20])
    expect(getUi5DataTablePageItems(20, 20)).toEqual([1, 'start-ellipsis', 16, 17, 18, 19, 20])
    expect(getUi5DataTablePageItems(5, 0)).toEqual([])
  })

  it('has consistent texts in en, de, fr and it', () => {
    expectConsistentMessageBundle(ui5DataTableMessages)
  })
})

describe('ui5DataTable filter row', () => {
  it('renders a filter cell per filterable column under the column headers', async () => {
    const wrapper = mountTable()
    await nextTick()
    const extraRow = wrapper.get('thead .ui5-grid-table-header-extra-row')
    const labels = wrapper.findAllComponents(Ui5DataTableFilterField).map(field => field.props('label'))
    expect(labels).toEqual(['ID', 'Name', 'Amount', 'Active'])
    expect(extraRow.findAll('.ui5-data-table-filter-field')).toHaveLength(4)
    // Booleans get the All/Yes/No select, the rest token fields.
    expect(filterField(wrapper, 'Active').props('control')).toBe('boolean')
    expect(filterField(wrapper, 'Amount').props('control')).toBe('tokens')
    // The column menu filter field gives way to the filter row.
    expect(wrapper.findComponent({ name: 'Ui5GridTable' }).props('columnDefinitions').every((column: { showFilterMenuEntry?: boolean }) => column.showFilterMenuEntry === false)).toBe(true)
    wrapper.unmount()
  })

  it('keeps filterable auto-width columns at least 8rem wide (Column#minWidth)', async () => {
    const wrapper = mountTable()
    await nextTick()
    const columns = wrapper.findComponent({ name: 'Ui5GridTable' }).props('columnDefinitions') as Array<{ property: string, minWidth?: number }>
    expect(columns.filter(column => column.property !== 'Category').every(column => column.minWidth === 128)).toBe(true)
    expect(columns.find(column => column.property === 'Category')?.minWidth).toBeUndefined()
    expect(wrapper.get('table.sapUiTableCtrl').attributes('style')).toContain('min-width')
    wrapper.unmount()
  })

  it('keeps a narrow pixel width usable while its column filter is shown', async () => {
    const wrapper = mountTable({ columnOverrides: { Name: { width: '60px' }, Category: { width: '60px' } } })
    await nextTick()
    const grid = wrapper.findComponent({ name: 'Ui5GridTable' })
    function columnWidth(property: string) {
      const columns = grid.props('columnDefinitions') as Array<{ property: string, width?: string }>
      return columns.find(column => column.property === property)?.width
    }
    expect(columnWidth('Name')).toBe('128px')
    expect(columnWidth('Category')).toBe('60px')

    await wrapper.setProps({ showFilterRow: false })
    expect(columnWidth('Name')).toBe('60px')
    wrapper.unmount()
  })

  it('turns typed text into condition tokens and filters the rows', async () => {
    const wrapper = mountTable({ pageSize: 50 })
    await nextTick()
    await typeCondition(wrapper, 'Amount', '>50')
    expect(wrapper.emitted('update:filterConditions')?.at(-1)?.[0]).toEqual({ Amount: [{ operator: 'GT', value: '50' }] })
    expect(shownIds(wrapper)).toEqual([26, 27, 28, 29, 30])
    // The token and text input share the same field.
    expect(filterField(wrapper, 'Amount').findComponent(Ui5MultiInput).props('tokens')).toEqual([{ key: '0', text: '>50' }])
    expect(filterField(wrapper, 'Amount').get('.sapMInputBaseContentWrapper .sapMTokenText').text()).toBe('>50')

    // A second condition of the same column is OR'd; an exclusion removes rows.
    await typeCondition(wrapper, 'Amount', '=2')
    expect(shownIds(wrapper)).toEqual([1, 26, 27, 28, 29, 30])
    await typeCondition(wrapper, 'Name', '!*29*')
    expect(shownIds(wrapper)).toEqual([1, 26, 27, 28, 30])
    // The header shows the sap.ui.table filtered state.
    expect(wrapper.findAll('thead th.sapUiTableColFiltered')).toHaveLength(2)
    wrapper.unmount()
  })

  it('shows why typed text is no condition and keeps the rows', async () => {
    const wrapper = mountTable({ pageSize: 50 })
    await nextTick()
    await typeCondition(wrapper, 'Amount', '>abc')
    const input = filterField(wrapper, 'Amount').get('input')
    expect(input.attributes('aria-invalid')).toBe('true')
    expect(shownIds(wrapper)).toHaveLength(30)
    wrapper.unmount()
  })

  it('removes a condition with its token and clears all filters from the toolbar', async () => {
    const wrapper = mountTable({ pageSize: 50 })
    await nextTick()
    await typeCondition(wrapper, 'Amount', '<=4')
    await typeCondition(wrapper, 'Name', 'Product 01')
    expect(shownIds(wrapper)).toEqual([1])
    filterField(wrapper, 'Name').findComponent(Ui5MultiInput).vm.$emit('tokenUpdate', { type: 'removed', addedTokens: [], removedTokens: [{ key: '0', text: 'Product 01' }] })
    await flushPromises()
    expect(shownIds(wrapper)).toEqual([1, 2])
    await wrapper.get('[id$="-clearFilters"]').trigger('click')
    await flushPromises()
    expect(shownIds(wrapper)).toHaveLength(30)
    expect(wrapper.find('[id$="-clearFilters"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('filters booleans with the Yes/No select', async () => {
    const wrapper = mountTable({ pageSize: 50 })
    await nextTick()
    filterField(wrapper, 'Active').findComponent({ name: 'Ui5Select' }).vm.$emit('update:modelValue', 'false')
    await flushPromises()
    expect(shownIds(wrapper).every(id => id % 2 === 0)).toBe(true)
    expect(shownIds(wrapper)).toHaveLength(15)
    wrapper.unmount()
  })
})

describe('ui5DataTable predefined sections', () => {
  const sections = [
    {
      key: 'campaigns',
      title: 'Campaigns',
      children: [
        { key: 'current', title: 'Current', subtitle: 'Week 25', rows: rows.slice(0, 10) },
        { key: 'upcoming', title: 'Upcoming', rows: rows.slice(25) },
      ],
    },
    { key: 'archive', title: 'Archive', rows: rows.slice(10, 25) },
  ]

  it('mounts independent virtual grids only in expanded branches and keeps a single filter row', async () => {
    const wrapper = mountTable({ id: 'planning', sections, sectionVisibleRowCount: 3 })
    try {
      expect(wrapper.findAllComponents(Ui5GridTable)).toHaveLength(1)
      expect(shownIds(wrapper)).toEqual([])
      expect(wrapper.findAll('tbody .sapUiTableContentRow')).toHaveLength(0)
      await wrapper.get('#planning-section-campaigns').trigger('click')
      expect(wrapper.get('#planning-section-current').text()).toContain('Week 25')
      expect(wrapper.findAllComponents(Ui5GridTable)).toHaveLength(1)
      await wrapper.get('#planning-section-current').trigger('click')
      await wrapper.get('#planning-section-upcoming').trigger('click')
      const grids = wrapper.findAllComponents(Ui5GridTable)
      expect(grids).toHaveLength(3)
      expect(shownIds(wrapper)).toEqual([1, 2, 3, 26, 27, 28])
      expect(wrapper.findAllComponents(Ui5DataTableFilterField)).toHaveLength(4)
      expect(wrapper.get('#planning-section-current-grid').attributes('aria-labelledby')).toBe('planning-section-current')
      const selectAll = wrapper.get('#planning-section-current-grid .ui5-grid-table-select-all')
      await selectAll.trigger('click')
      expect(grids[1]!.vm.getSelectedIndices()).toEqual(Array.from({ length: 10 }, (_, index) => index))
      expect(grids[2]!.vm.getSelectedIndices()).toEqual([])
      await selectAll.trigger('click')
      expect(grids[1]!.vm.getSelectedIndices()).toEqual([])
      const scrollAreas = wrapper.findAll('.ui5-grid-table-scroll')
      scrollAreas[1]!.element.scrollLeft = 75
      await scrollAreas[1]!.trigger('scroll')
      expect(scrollAreas.map(area => area.element.scrollLeft)).toEqual([75, 75, 75])
      grids[1]!.vm.setFirstVisibleRow(3)
      await nextTick()
      expect(shownIds(wrapper)).toEqual([4, 5, 6, 26, 27, 28])
      await wrapper.get('#planning-section-campaigns').trigger('click')
      expect(wrapper.findAllComponents(Ui5GridTable)).toHaveLength(1)
      expect(shownIds(wrapper)).toEqual([])
    }
    finally {
      wrapper.unmount()
    }
  })

  it('finds numeric matches in collapsed descendants, prunes unrelated sections and preserves expansion on clear', async () => {
    const wrapper = mountTable({ id: 'planning', sections, expandedSectionKeys: ['archive'] })
    try {
      await typeCondition(wrapper, 'Amount', '>54')
      expect(wrapper.find('#planning-section-archive').exists()).toBe(false)
      expect(wrapper.get('#planning-section-campaigns').attributes('aria-expanded')).toBe('false')
      expect(wrapper.findAllComponents(Ui5GridTable)).toHaveLength(1)
      await wrapper.get('#planning-section-campaigns').trigger('click')
      expect(wrapper.find('#planning-section-current').exists()).toBe(false)
      await wrapper.get('#planning-section-upcoming').trigger('click')
      expect(shownIds(wrapper)).toEqual([28, 29, 30])
      await typeCondition(wrapper, 'Name', '=Missing product')
      expect(wrapper.findAllComponents(Ui5GridTable)).toHaveLength(1)
      expect(wrapper.get('.ui5-data-table-section-empty').text()).toBe('No data')
      await wrapper.get('[id$="-clearFilters"]').trigger('click')
      expect(wrapper.findAllComponents(Ui5GridTable)).toHaveLength(3)
      expect(wrapper.get('#planning-section-archive').attributes('aria-expanded')).toBe('true')
    }
    finally {
      wrapper.unmount()
    }
  })

  it('uses custom entity headers and applies a shared sort to newly expanded grids', async () => {
    const wrapper = mount(Ui5DataTable, {
      props: {
        id: 'planning',
        sections,
        columnDefinitions: [{ property: 'id', label: 'ID', sortProperty: 'id' }],
      },
      slots: {
        sectionHeader: ({ section, matchCount }) => h('span', `${section.title} (${matchCount})`),
      },
    })
    try {
      expect(wrapper.get('#planning-section-campaigns').text()).toBe('Campaigns (15)')
      wrapper.vm.getGridTable()?.sort('id', 'Descending')
      await wrapper.get('#planning-section-campaigns').trigger('click')
      await wrapper.get('#planning-section-upcoming').trigger('click')
      await flushPromises()
      expect(shownIds(wrapper)).toEqual([30, 29, 28, 27, 26])
      wrapper.vm.getGridTable()?.sort('id', 'Ascending')
      await flushPromises()
      expect(shownIds(wrapper)).toEqual([26, 27, 28, 29, 30])
    }
    finally {
      wrapper.unmount()
    }
  })

  it('sorts from each child header independently of the other child grids', async () => {
    const wrapper = mountTable({
      id: 'planning',
      sections: sections[0]!.children,
      expandedSectionKeys: ['current', 'upcoming'],
      columnDefinitions: [{ property: 'id', label: 'ID', sortProperty: 'id' }],
    })
    try {
      const grids = wrapper.findAllComponents(Ui5GridTable)
      expect(grids[1]!.get('.sapUiTableHeaderDataCell').text()).toBe('ID')
      grids[1]!.vm.sort('id', 'Descending')
      await flushPromises()
      expect(shownIds(wrapper)).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 26, 27, 28, 29, 30])
      expect(grids[1]!.get('.sapUiTableHeaderDataCell').attributes('aria-sort')).toBe('descending')
      expect(grids[2]!.get('.sapUiTableHeaderDataCell').attributes('aria-sort')).not.toBe('descending')
    }
    finally {
      wrapper.unmount()
    }
  })

  it('restores a child layout and sorting after collapse while leaving its sibling and the shared header alone', async () => {
    const wrapper = mountTable({
      id: 'planning',
      sections: sections[0]!.children,
      expandedSectionKeys: ['current', 'upcoming'],
      columnDefinitions: columnDefinitions.map(column => ({ ...column, sortProperty: column.property })),
    })
    const readColumns = (index: number) => wrapper.findAllComponents(Ui5GridTable)[index]!.vm.getColumns()
    try {
      const child = wrapper.findAllComponents(Ui5GridTable)[1]!
      child.vm.setColumnWidth('Name', '230px')
      child.vm.setColumnVisible('Category', false)
      child.vm.moveColumn('Amount', 0)
      child.vm.setFixedColumnCount(1)
      child.vm.sort('id', 'Descending')
      await flushPromises()
      await wrapper.get('#planning-section-current').trigger('click')
      expect(wrapper.find('#planning-section-current-grid').exists()).toBe(false)
      await wrapper.get('#planning-section-current').trigger('click')
      await flushPromises()
      expect(readColumns(1).map(column => column.property)).toEqual(['Amount', 'id', 'Name', 'Active', 'Category'])
      expect(readColumns(1).find(column => column.property === 'Name')?.width).toBe('230px')
      expect(readColumns(1).find(column => column.property === 'Category')?.visible).toBe(false)
      expect(wrapper.findAllComponents(Ui5GridTable)[1]!.vm.getFixedColumnCount()).toBe(1)
      expect(wrapper.get('#planning-section-current-grid [aria-sort="descending"]').text()).toBe('ID')
      for (const index of [0, 2]) {
        expect(readColumns(index).map(column => column.property)).toEqual(['id', 'Name', 'Amount', 'Active', 'Category'])
        expect(readColumns(index).find(column => column.property === 'Name')?.width).toBeUndefined()
        expect(readColumns(index).find(column => column.property === 'Category')?.visible).toBe(true)
      }
    }
    finally {
      wrapper.unmount()
    }
  })

  it('uses standalone or overridden metadata columns in each child header', async () => {
    const productsPath = '/Campaigns(1)/Products'
    const model = createDataTableProductsService(undefined, { [productsPath]: [] })
    const wrapper = mountTable({
      model,
      sections: [
        {
          key: 'standalone',
          title: 'Standalone',
          rows: [{ id: 1, Name: 'First' }],
          tableOptions: { columnDefinitions: [{ property: 'id', label: 'Standalone ID' }] },
        },
        {
          key: 'metadata',
          title: 'Metadata',
          rows: [{ ID: 2, Name: 'Second', Category: 'Tablets' }],
        },
        {
          key: 'discovered',
          title: 'Metadata from a navigation path',
          odataPath: productsPath,
          tableOptions: { metadata: true },
        },
      ],
      expandedSectionKeys: ['standalone', 'metadata', 'discovered'],
      sectionTableOptions: () => ({
        metadata: { version: 4, model, path: '/Products', properties: ['Name', 'Category'] },
        metadataOverrides: { overrides: { Name: { label: 'Product title' } } },
        columnOverrides: { Category: { visible: false } },
        additionalColumns: [{ property: 'ID', label: 'Custom ID' }],
        gridProps: { selectionMode: 'None' },
      }),
    })
    try {
      await flushPromises()
      const childTables = wrapper.findAll('.ui5-data-table-section-grid')
      const headers = (table: typeof childTables[number]) => table.findAll('th.sapUiTableHeaderDataCell').map(cell => cell.text())
      expect(headers(childTables[0]!)).toEqual(['Standalone ID'])
      expect(headers(childTables[1]!)).toEqual(['Product title', 'Custom ID'])
      expect(childTables[1]!.find('.ui5-grid-table-select-all').exists()).toBe(false)
      expect(headers(childTables[2]!)).toContain('Product ID')
    }
    finally {
      wrapper.unmount()
    }
  })

  it.each([2, 4])('filters unopened OData V%s navigation collections with counts and requests rows on expansion', async (version) => {
    const requests: URL[] = []
    const createModel = version === 4 ? createODataV4Model : createODataV2Model
    const model = createModel({
      serviceUrl: 'https://example.test/odata/',
      useBatch: false,
      fetch: async (input) => {
        const url = new URL(String(input))
        requests.push(url)
        const source = url.pathname.includes('(2)') ? rows.slice(25) : rows.slice(0, 10)
        const filter = url.searchParams.get('$filter')
        const matching = filter ? source.filter(row => filter.includes(`'${row.Name}'`)) : source
        if (url.pathname.endsWith('/$count'))
          return new Response(String(matching.length))
        const start = Number(url.searchParams.get('$skip') ?? 0)
        const limit = Number(url.searchParams.get('$top') ?? matching.length)
        const page = matching.slice(start, start + limit)
        return version === 4
          ? Response.json({ 'value': page, '@odata.count': matching.length })
          : Response.json({ d: { results: page, __count: String(matching.length) } })
      },
    })
    const wrapper = mountTable({
      id: 'planning',
      rows: undefined,
      model,
      sectionVisibleRowCount: 2,
      columnDefinitions: columnDefinitions.map(column => ({ ...column, sortProperty: column.property })),
      sections: [
        { key: 'plans', title: 'Plans', children: [
          { key: 'first', title: 'Plan 1', odataPath: '/Plans(1)/Products' },
          { key: 'second', title: 'Plan 2', odataPath: '/Plans(2)/Products' },
        ] },
      ],
    })
    try {
      await flushPromises()
      expect(requests).toHaveLength(0)
      await typeCondition(wrapper, 'Name', '=Product 28')
      expect(requests.map(url => url.pathname)).toEqual(['/odata/Plans(1)/Products/$count', '/odata/Plans(2)/Products/$count'])
      expect(requests.every(url => url.searchParams.get('$filter')?.includes('Name eq \'Product 28\''))).toBe(true)
      expect(wrapper.get('#planning-section-plans').attributes('aria-expanded')).toBe('false')
      await wrapper.get('#planning-section-plans').trigger('click')
      expect(wrapper.find('#planning-section-first').exists()).toBe(false)
      expect(requests).toHaveLength(2)
      await wrapper.get('#planning-section-second').trigger('click')
      await flushPromises()
      expect(requests.at(-1)?.pathname).toBe('/odata/Plans(2)/Products')
      expect(requests.at(-1)?.searchParams.get('$filter')).toContain('Name eq \'Product 28\'')
      expect(shownIds(wrapper)).toEqual([28])
      wrapper.vm.clearFilters()
      await flushPromises()
      expect(shownIds(wrapper)).toEqual([26, 27])
      wrapper.findAllComponents(Ui5GridTable)[1]!.vm.sort('id', 'Descending')
      await flushPromises()
      expect(requests.at(-1)?.searchParams.get('$orderby')).toBe('id desc')
      await wrapper.get('#planning-section-second-grid .ui5-grid-table-select-all').trigger('click')
      expect(wrapper.findAllComponents(Ui5GridTable)[1]!.vm.getSelectedIndices()).toEqual([0, 1, 2, 3, 4])
      await wrapper.get('#planning-section-second').trigger('click')
      const readsBeforeFilter = requests.length
      await typeCondition(wrapper, 'Name', '=Product 28')
      expect(requests.slice(readsBeforeFilter).map(url => url.pathname)).toEqual(['/odata/Plans(1)/Products/$count', '/odata/Plans(2)/Products/$count'])
      expect(wrapper.find('#planning-section-second-grid').exists()).toBe(false)
      await wrapper.get('#planning-section-second').trigger('click')
      await flushPromises()
      expect(requests.at(-1)?.searchParams.get('$orderby')).toBe('id desc')
      expect(requests.at(-1)?.searchParams.get('$filter')).toContain('Name eq \'Product 28\'')
      expect(shownIds(wrapper)).toEqual([28])
    }
    finally {
      wrapper.unmount()
    }
  })
})

describe('ui5DataTable full flat OData collection', () => {
  it.each([2, 4])('reads OData V%s once and then filters locally', async (version) => {
    const requests: URL[] = []
    const createModel = version === 4 ? createODataV4Model : createODataV2Model
    const model = createModel({
      serviceUrl: 'https://example.test/odata/',
      fetch: async (input) => {
        requests.push(new URL(String(input)))
        return version === 4 ? Response.json({ value: rows }) : Response.json({ d: { results: rows } })
      },
    })
    const wrapper = mountTable({ rows: undefined, model, odataPath: '/Products', odataLoadMode: 'All' })
    try {
      await flushPromises()
      expect(requests.map(url => url.pathname + url.search)).toEqual(['/odata/Products'])
      expect(shownIds(wrapper)).toHaveLength(10)
      await typeCondition(wrapper, 'Amount', '>54')
      expect(shownIds(wrapper)).toEqual([28, 29, 30])
      expect(requests).toHaveLength(1)
    }
    finally {
      wrapper.unmount()
    }
  })
})

describe('ui5DataTable sections discovered from parent entities', () => {
  it.each([2, 4])('discovers to-many navigation collections on OData V%s parents and filters their children lazily', async (version) => {
    const spring = '00000000-0000-0000-0000-000000000001'
    const summer = '00000000-0000-0000-0000-000000000002'
    const categories = [
      { KategorieId: spring, Bezeichnung: 'Spring campaign' },
      { KategorieId: summer, Bezeichnung: 'Summer campaign' },
    ]
    const requests: URL[] = []
    const createModel = version === 4 ? createODataV4Model : createODataV2Model
    const model = createModel({
      serviceUrl: 'https://example.test/odata/',
      useBatch: false,
      fetch: async (input) => {
        const url = new URL(String(input))
        requests.push(url)
        if (url.pathname.endsWith('/$metadata')) {
          const metadata = version === 2
            ? metadataV2Xml
            : metadataXml.replace(
                '<NavigationProperty Name="_Parent"',
                '<NavigationProperty Name="_Alternatives" Type="Collection(PlanningService.Aktionszeilen)" ContainsTarget="true"/><NavigationProperty Name="_Parent"',
              )
          return new Response(metadata, { headers: { 'content-type': 'application/xml' } })
        }
        if (url.pathname === '/odata/Kategorien')
          return version === 2 ? Response.json({ d: { results: categories } }) : Response.json({ value: categories })
        const match = url.pathname.includes(summer) && url.pathname.includes(version === 4 ? '/_Alternatives' : '/_Aktionszeilen')
        if (url.pathname.endsWith('/$count'))
          return new Response(match ? '1' : '0')
        const value = match ? [rows[27]!] : []
        return version === 2 ? Response.json({ d: { results: value, __count: '1' } }) : Response.json({ 'value': value, '@odata.count': 1 })
      },
    })
    const wrapper = mountTable({ rows: undefined, model, odataSections: { path: '/Kategorien', titleProperty: 'Bezeichnung' } })
    const headers = () => wrapper.findAll('.ui5-data-table-section-header')
    try {
      await flushPromises()
      expect(headers().map(header => header.text())).toEqual(['Spring campaign', 'Summer campaign'])
      expect(requests.map(url => url.pathname)).toEqual(['/odata/$metadata', '/odata/Kategorien'])
      expect(requests.every(url => !url.searchParams.has('$expand'))).toBe(true)
      await typeCondition(wrapper, 'Name', '=Product 28')
      expect(headers().map(header => header.text())).toEqual(['Summer campaign'])
      const countRequests = requests.slice(2)
      expect(countRequests).toHaveLength(version === 4 ? 4 : 2)
      expect(countRequests.every(url => url.pathname.endsWith('/$count') && !url.pathname.includes('/_Parent'))).toBe(true)
      expect(wrapper.findAllComponents(Ui5GridTable)).toHaveLength(1)

      await headers()[0]!.trigger('click')
      if (version === 4) {
        expect(headers().map(header => header.text())).toEqual(['Summer campaign', '_Alternatives'])
        expect(requests.slice(2)).toHaveLength(4)
        await headers()[1]!.trigger('click')
      }
      await flushPromises()
      expect(requests.at(-1)?.pathname).toContain(version === 4 ? '/_Alternatives' : '/_Aktionszeilen')
      expect(requests.at(-1)?.searchParams.get('$filter')).toContain('Name eq \'Product 28\'')
      expect(shownIds(wrapper)).toEqual([28])
    }
    finally {
      wrapper.unmount()
    }
  })
})

describe('ui5DataTable navigation', () => {
  it('shows and hides columns through the Columns dialog and resets to the configured defaults', async () => {
    const wrapper = mountTable({ defaultHiddenColumns: ['Category'] })
    try {
      const headings = () => wrapper.findAll('.sapUiTableHeaderDataCell').map(cell => cell.text())
      const openColumns = () => wrapper.get('[id$="-columns"]').trigger('click')
      await flushPromises()
      expect(headings()).not.toContain('Category')
      await openColumns()
      const panel = wrapper.getComponent(Ui5P13nSelectionPanel)
      panel.vm.$emit('update:items', (panel.props('items') ?? []).map(item => ({
        ...item,
        visible: item.name === 'Category' || (item.name !== 'Name' && item.visible),
      })))
      await flushPromises()
      const popup = wrapper.getComponent(Ui5P13nPopup)
      popup.vm.$emit('close', { reason: 'Ok' })
      await flushPromises()
      expect(headings()).toContain('Category')
      expect(headings()).not.toContain('Name')

      popup.vm.$emit('reset')
      popup.vm.$emit('close', { reason: 'Ok' })
      await flushPromises()
      expect(headings()).not.toContain('Category')
      expect(headings()).toContain('Name')
    }
    finally {
      wrapper.unmount()
    }
  })

  it('pages the rows with numbered page buttons, a range text and rows per page', async () => {
    const wrapper = mountTable()
    await nextTick()
    expect(shownIds(wrapper)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    expect(wrapper.get('.ui5-data-table-paginator-range').text()).toBe('1–10 of 30')
    expect(wrapper.findAll('.ui5-data-table-paginator-page .sapMBtnContent').map(button => button.text())).toEqual(['1', '2', '3'])
    expect(wrapper.get('[id$="-page-1"]').attributes('aria-current')).toBe('page')
    expect(wrapper.find('.sapUiTableVSbContainer').exists()).toBe(false)

    await wrapper.get('[id$="-paginator-next"]').trigger('click')
    await nextTick()
    expect(shownIds(wrapper)).toEqual([11, 12, 13, 14, 15, 16, 17, 18, 19, 20])
    expect(wrapper.emitted('update:page')?.at(-1)).toEqual([2])
    await wrapper.get('[id$="-paginator-last"]').trigger('click')
    await nextTick()
    expect(wrapper.get('.ui5-data-table-paginator-range').text()).toBe('21–30 of 30')
    expect(wrapper.get('[id$="-paginator-next"]').attributes('disabled')).toBeDefined()

    wrapper.findComponent({ name: 'Ui5DataTablePaginator' }).vm.$emit('update:pageSize', 25)
    await nextTick()
    expect(wrapper.emitted('update:pageSize')?.at(-1)).toEqual([25])
    expect(shownIds(wrapper)).toHaveLength(25)
    expect(wrapper.findAll('.ui5-data-table-paginator-page .sapMBtnContent').map(button => button.text())).toEqual(['1', '2'])
    wrapper.unmount()
  })

  it('shows the remaining rows on the last page and returns to page 1 when the filters change', async () => {
    const wrapper = mountTable({ pageSize: 25, page: 2 })
    await nextTick()
    expect(shownIds(wrapper)).toEqual([26, 27, 28, 29, 30])
    expect(wrapper.findAll('.ui5-grid-table-scroll .sapUiTableContentRow.sapUiTableRowHidden')).toHaveLength(20)
    await typeCondition(wrapper, 'Amount', '>4')
    expect(wrapper.emitted('update:page')?.at(-1)).toEqual([1])
    wrapper.unmount()
  })

  it('scrolls like sap.ui.table in Scroll mode, without a paginator', async () => {
    const wrapper = mountTable({ navigationMode: 'Scroll', visibleRowCount: 5 })
    await nextTick()
    expect(wrapper.find('.ui5-data-table-paginator').exists()).toBe(false)
    expect(wrapper.find('.sapUiTableVSbContainer').exists()).toBe(true)
    expect(shownIds(wrapper)).toEqual([1, 2, 3, 4, 5])
    wrapper.unmount()
  })

  it('switches between pages and scrolling from the toolbar', async () => {
    const wrapper = mountTable({ showNavigationModeSwitch: true })
    await nextTick()
    wrapper.findComponent({ name: 'Ui5SegmentedButton' }).vm.$emit('update:selectedKey', 'Scroll')
    await nextTick()
    expect(wrapper.emitted('update:navigationMode')?.at(-1)).toEqual(['Scroll'])
    expect(wrapper.find('.ui5-data-table-paginator').exists()).toBe(false)
    wrapper.unmount()
  })
})

describe('ui5DataTable settings', () => {
  it('saves page size, navigation mode and filter conditions with the view state', async () => {
    const wrapper = mountTable()
    await nextTick()
    const api = wrapper.vm as unknown as { getSettings: () => { getState: () => Record<string, unknown>, applyState: (state: Record<string, unknown>) => void } }
    await typeCondition(wrapper, 'Amount', '>10')
    expect(api.getSettings().getState()).toMatchObject({ pageSize: 10, navigationMode: 'Paginated', conditions: { Amount: [{ operator: 'GT', value: '10' }] } })

    api.getSettings().applyState({ columns: [{ key: 'Name', visible: true }, { key: 'id', visible: false }], sorters: [], filters: {}, pageSize: 50, navigationMode: 'Scroll' })
    await nextTick()
    expect(wrapper.emitted('update:pageSize')?.at(-1)).toEqual([50])
    expect(wrapper.emitted('update:navigationMode')?.at(-1)).toEqual(['Scroll'])
    expect(wrapper.emitted('update:filterConditions')?.at(-1)).toEqual([{}])
    const columns = wrapper.findComponent({ name: 'Ui5GridTable' }).props('columnDefinitions') as Array<{ property: string, visible?: boolean }>
    expect(columns.map(column => [column.property, column.visible])).toEqual([['Name', true], ['id', false], ['Amount', true], ['Active', true], ['Category', true]])
    wrapper.unmount()
  })

  it('keeps the views in the variant store under the persistency key', async () => {
    const store = createUi5MemoryTableVariantStore()
    store.save('products', { items: [{ key: 'cheap', name: 'Cheap', state: { columns: [], sorters: [], filters: {}, conditions: { Amount: [{ operator: 'LT', value: '10' }] }, pageSize: 10 } }] })
    const wrapper = mountTable({ variantManagement: true, persistencyKey: 'products', variantStore: store })
    await flushPromises()
    expect((wrapper.vm as unknown as { $props: Record<string, unknown> }).$props).toBeTruthy()
    expect(wrapper.findComponent({ name: 'Ui5ODataTableVariants' }).props('modelValue')).toMatchObject({ items: [{ key: 'cheap' }] })
    wrapper.unmount()
  })

  it('keeps views in the browser storage and treats unreadable entries as none', () => {
    const entries = new Map<string, string>()
    const storage = { getItem: (key: string) => entries.get(key) ?? null, setItem: (key: string, value: string) => void entries.set(key, value) }
    const store = createUi5LocalStorageTableVariantStore(storage, 'test')
    const collection = { items: [{ key: 'a', name: 'A', state: { columns: [], sorters: [], filters: {}, pageSize: 50 } }] }
    store.save('table', collection)
    expect(entries.has('test.table')).toBe(true)
    expect(store.load('table')).toEqual(collection)
    entries.set('test.broken', '{not json')
    expect(store.load('broken')).toBeUndefined()
    expect(store.load('missing')).toBeUndefined()
  })

  it('saves child preferences in a named view and restores them without loading collapsed OData rows', async () => {
    const requests: URL[] = []
    const model = createODataV4Model({
      serviceUrl: 'https://example.test/odata/',
      fetch: async (input) => {
        const url = new URL(String(input))
        requests.push(url)
        if (url.pathname.endsWith('/$count'))
          return new Response('6')
        return Response.json({ 'value': rows.slice(0, 6), '@odata.count': 6 })
      },
    })
    const storage = new Map<string, string>()
    const store = createUi5LocalStorageTableVariantStore({
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => void storage.set(key, value),
    })
    const props = {
      id: 'planning',
      rows: undefined,
      model,
      columnDefinitions: columnDefinitions.map(column => ({ ...column, sortProperty: column.property })),
      sections: [{ key: 'campaign', title: 'Campaign', odataPath: '/Campaigns(1)/Products' }],
      variantManagement: true,
      persistencyKey: 'planning',
      variantStore: store,
      sectionVisibleRowCount: 2,
    }
    const original = mountTable({ ...props, expandedSectionKeys: ['campaign'] })
    try {
      await flushPromises()
      const grid = original.findAllComponents(Ui5GridTable)[1]!
      grid.vm.sort('id', 'Descending')
      grid.vm.setColumnWidth('Name', '230px')
      grid.vm.setColumnVisible('Category', false)
      grid.vm.moveColumn('Amount', 0)
      grid.vm.setFixedColumnCount(1)
      await flushPromises()
      const variants = original.getComponent(Ui5ODataTableVariants)
      expect(variants.vm.modified).toBe(true)
      original.getComponent(Ui5VariantManagement).vm.$emit('save', { parameters: { name: 'Saved layout', def: true } })
      await flushPromises()
      expect(variants.vm.modified).toBe(false)
      expect(store.load('planning')).toMatchObject({
        defaultKey: 'view-1',
        items: [{ name: 'Saved layout', state: { sectionPreferences: {
          campaign: {
            sorters: [{ path: 'id', descending: true }],
            columnOrder: ['Amount', 'id', 'Name', 'Active', 'Category'],
            columns: { Name: { width: '230px' }, Category: { visible: false } },
            fixedColumnCount: 1,
          },
        } } }],
      })
      grid.vm.setColumnWidth('Name', '300px')
      await flushPromises()
      expect(variants.vm.modified).toBe(true)
      expect(variants.vm.select('standard')).toBe(true)
      await flushPromises()
      expect(grid.vm.getColumns().find(column => column.property === 'Name')?.width).toBeUndefined()
    }
    finally {
      original.unmount()
    }

    requests.length = 0
    const reopened = mountTable(props)
    try {
      await flushPromises()
      expect(reopened.getComponent(Ui5ODataTableVariants).vm.selectedKey).toBe('view-1')
      expect(requests).toHaveLength(0)
      expect(reopened.findAllComponents(Ui5GridTable)).toHaveLength(1)

      await reopened.get('#planning-section-campaign').trigger('click')
      await flushPromises()
      expect(requests[0]?.pathname).toBe('/odata/Campaigns(1)/Products')
      expect(requests[0]?.searchParams.get('$orderby')).toBe('id desc')
      const restored = reopened.findAllComponents(Ui5GridTable)[1]!.vm
      expect(restored.getColumns().map(column => column.property)).toEqual(['Amount', 'id', 'Name', 'Active', 'Category'])
      expect(restored.getColumns().find(column => column.property === 'Name')?.width).toBe('230px')
      expect(restored.getColumns().find(column => column.property === 'Category')?.visible).toBe(false)
      expect(restored.getFixedColumnCount()).toBe(1)
    }
    finally {
      reopened.unmount()
    }
  })

  it('exposes the sap.ui.table API and its own page and filter methods', async () => {
    const wrapper = mountTable()
    await nextTick()
    const api = wrapper.vm as unknown as {
      getGridTable: () => { getRows: () => unknown[] } | null
      setPage: (page: number) => void
      getPage: () => number
      getPageCount: () => number
      setFilterConditions: (value: ODataFilterConditions) => void
      getFilterConditions: () => ODataFilterConditions
    }
    expect(typeof api.getGridTable()?.getRows).toBe('function')
    expect(api.getPageCount()).toBe(3)
    api.setPage(3)
    await nextTick()
    expect(api.getPage()).toBe(3)
    api.setFilterConditions({ Category: [{ operator: 'EQ', value: 'Laptops' }] })
    await nextTick()
    expect(api.getFilterConditions()).toEqual({ Category: [{ operator: 'EQ', value: 'Laptops' }] })
    expect(api.getPageCount()).toBe(1)
    wrapper.unmount()
  })
})

describe('ui5DataTable with OData metadata', () => {
  it('shows annotated value-help columns and applies the selected table row by key', async () => {
    const parentId = '8f19e6d9-4684-4f7c-9827-2e9552b300d0'
    // A Windows checkout has CRLF line endings; the replacement matches LF.
    const lookupMetadata = metadataXml.replaceAll('\r\n', '\n').replace(
      '<PropertyValue Property="ValueListProperty" String="Bezeichnung"/>\n                </Record>',
      '<PropertyValue Property="ValueListProperty" String="Bezeichnung"/></Record><Record Type="Common.ValueListParameterDisplayOnly"><PropertyValue Property="ValueListProperty" String="Tiefe"/></Record>',
    )
    const requests: URL[] = []
    const model = createODataV4Model({
      serviceUrl: '/planning/',
      fetch: async (resource) => {
        const url = new URL(String(resource), 'http://localhost')
        if (url.pathname.endsWith('/$metadata'))
          return new Response(lookupMetadata)
        requests.push(url)
        return Response.json({ '@odata.count': 1, 'value': [{ KategorieId: parentId, Bezeichnung: 'Parent category', Tiefe: 1 }] })
      },
    })
    const wrapper = mount(Ui5DataTable, { attachTo: document.body, props: { model, metadata: { version: 4, model, path: '/Kategorien' } } })
    try {
      await flushPromises()
      const field = wrapper.findAllComponents(Ui5DataTableFilterField).find(component => component.props('field').path === 'ParentId')!
      await field.get('[aria-label="Show Value Help"]').trigger('click')
      await flushPromises()
      const popup = document.body.querySelector<HTMLElement>('.ui5-filter-conditions-dialog')!
      const headings = [...popup.querySelectorAll('[role="columnheader"]')].map(cell => cell.textContent).filter(Boolean)
      expect(headings).toEqual(['Kategorie-ID', 'Bezeichnung', 'Tiefe'])
      expect(requests.at(-1)?.searchParams.get('$select')).toBe('KategorieId,Bezeichnung,Tiefe')

      const lookupRow = [...popup.querySelectorAll<HTMLElement>('tr')].find(row => row.textContent?.includes('Parent category'))!
      expect([...lookupRow.querySelectorAll('[role="gridcell"]')].map(cell => cell.textContent).filter(Boolean)).toEqual([parentId, 'Parent category', '1'])
      lookupRow.click()
      await flushPromises()
      expect(wrapper.emitted('update:filterConditions')).toBeUndefined()
      const ok = [...popup.querySelectorAll('button')].find(button => button.textContent?.trim() === 'OK')!
      ok.click()
      await flushPromises()
      expect(wrapper.emitted('update:filterConditions')?.at(-1)?.[0]).toEqual({ ParentId: [{ operator: 'EQ', value: parentId, label: 'Parent category' }] })
      expect(requests.at(-1)?.searchParams.get('$filter')).toContain(`ParentId eq ${parentId}`)
      expect(field.get('.sapMTokenText').text()).toBe('Parent category')
    }
    finally {
      wrapper.unmount()
    }
  })

  it('builds the columns from UI.LineItem and reads the page with $filter, $count, $skip and $top', async () => {
    const requests: string[] = []
    const model = createODataV4Model({
      serviceUrl: '/planning/',
      fetch: async (resource) => {
        const url = new URL(String(resource), 'http://localhost')
        if (url.pathname.endsWith('/$metadata'))
          return new Response(metadataXml)
        requests.push(decodeURIComponent(url.search))
        const skip = Number(url.searchParams.get('$skip') ?? 0)
        const top = Math.min(42 - skip, Number(url.searchParams.get('$top') ?? 42))
        return Response.json({ '@odata.count': 42, 'value': Array.from({ length: top }, (_, index) => ({ KategorieId: skip + index + 1, Bezeichnung: `Kategorie ${skip + index + 1}` })) })
      },
    })
    const wrapper = mount(Ui5DataTable, { attachTo: document.body, props: { model, metadata: { version: 4, model, path: '/Kategorien' }, pageSize: 10 } })
    await flushPromises()
    await new Promise(resolve => setTimeout(resolve, 0))
    await flushPromises()
    expect(wrapper.findAllComponents(Ui5DataTableFilterField).length).toBeGreaterThan(0)
    expect(requests.some(search => search.includes('$count=true') && search.includes('$top=10'))).toBe(true)
    expect(wrapper.get('.ui5-data-table-paginator-range').text()).toBe('1–10 of 42')

    const field = wrapper.findAllComponents(Ui5DataTableFilterField).find(component => component.props('field').path === 'Bezeichnung')!
    const beforeFilter = requests.length
    field.findComponent(Ui5MultiInput).vm.$emit('submit', { value: 'Büro*' })
    await flushPromises()
    await new Promise(resolve => setTimeout(resolve, 0))
    await flushPromises()
    expect(requests.at(-1)).toContain('startswith(Bezeichnung,\'Büro\')')
    expect(requests.at(-1)).toContain('$top=10')
    expect(requests.at(-1)).toContain('$count=true')
    expect(requests).toHaveLength(beforeFilter + 1)

    await wrapper.get('[id$="-paginator-next"]').trigger('click')
    await flushPromises()
    await new Promise(resolve => setTimeout(resolve, 0))
    await flushPromises()
    expect(requests.some(search => search.includes('$skip=10') && search.includes('$top=10'))).toBe(true)
    expect(requests.at(-1)).not.toContain('$count=')
    const requestCount = requests.length
    await wrapper.get('[id$="-paginator-previous"]').trigger('click')
    await flushPromises()
    await wrapper.get('[id$="-paginator-next"]').trigger('click')
    await flushPromises()
    expect(requests).toHaveLength(requestCount)
    expect(wrapper.get('.ui5-data-table-paginator-range').text()).toBe('11–20 of 42')

    field.findComponent(Ui5MultiInput).vm.$emit('submit', { value: 'Lager*' })
    await flushPromises()
    expect(requests).toHaveLength(requestCount + 1)
    expect(requests.at(-1)).toContain('startswith(Bezeichnung,\'Lager\')')
    expect(wrapper.get('.ui5-data-table-paginator-range').text()).toBe('1–10 of 42')
    wrapper.unmount()
  })

  it('prefetches scroll chunks and reuses them when scrolling back or switching to pages', async () => {
    const ranges: [number, number][] = []
    const model = createDataTableProductsService(query => ranges.push([Number(query.get('$skip')), Number(query.get('$top'))]))
    const wrapper = mount(Ui5DataTable, {
      attachTo: document.body,
      props: {
        model,
        metadata: { version: 4, model, path: '/Products' },
        navigationMode: 'Scroll',
        visibleRowCount: 10,
        pageSize: 10,
      },
    })
    await flushPromises()
    expect(ranges).toEqual([[0, 64]])
    const grid = wrapper.vm.getGridTable()!
    for (const start of [1, 10, 22, 23, 24, 5, 0]) {
      grid.setFirstVisibleRow(start)
      await flushPromises()
    }
    expect(ranges).toEqual([[0, 64], [64, 32]])

    await wrapper.setProps({ navigationMode: 'Paginated' })
    await wrapper.get('[id$="-paginator-next"]').trigger('click')
    await flushPromises()
    expect(ranges).toHaveLength(2)
    expect(wrapper.get('.ui5-data-table-paginator-range').text()).toBe('11–20 of 240')
    wrapper.unmount()
  })
})
