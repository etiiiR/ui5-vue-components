import type { ODataFilterConditions } from '@ui5-vue/odata/filterConditions'
import { createODataV4Model } from '@ui5-vue/odata'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import Ui5DataTableFilterField from '../../packages/ui5-vue/src/internal/Ui5DataTableFilterField.vue'
import { getUi5DataTablePageItems } from '../../packages/ui5-vue/src/ui5DataTable'
import Ui5DataTable from '../../packages/ui5-vue/src/Ui5DataTable.vue'
import { ui5DataTableMessages } from '../../packages/ui5-vue/src/ui5DataTableMessages'
import Ui5MultiInput from '../../packages/ui5-vue/src/Ui5MultiInput.vue'
import Ui5P13nPopup from '../../packages/ui5-vue/src/Ui5P13nPopup.vue'
import Ui5P13nSelectionPanel from '../../packages/ui5-vue/src/Ui5P13nSelectionPanel.vue'
import { createUi5LocalStorageTableVariantStore, createUi5MemoryTableVariantStore } from '../../packages/ui5-vue/src/ui5TableVariantStore'
import { createDataTableProductsService } from '../../src/samples/dataTableProductsFixture'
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
