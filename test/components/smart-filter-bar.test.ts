import type { Ui5SmartFilterBarField, Ui5SmartFilterBarFilterData, Ui5SmartFilterBarGroup } from '../../packages/ui5-vue/src/ui5SmartFilterBar'
import { createODataV2Model } from '@ui5-vue/odata'
import { createODataV4Model } from '@ui5-vue/odata/v4'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import { createUi5LocalStorageHistoryStore, getUi5HistoryValuesStore, setUi5HistoryValuesStore } from '../../packages/ui5-vue/src/ui5HistoryValues'
import { createUi5PeriodDateFormat } from '../../packages/ui5-vue/src/ui5PeriodDateFormat'
import {
  createUi5SmartFilterBarGroups,
  generateUi5SmartFilterBarFilters,
  sortUi5SmartFilterBarByIndex,
  UI5_DATE_RANGE_TYPE,
  ui5ConvertSelectionOption,
  ui5SmartFilterBarControlConstructor,
  ui5SmartFilterBarDateRangeOperations,
  ui5SmartFilterBarDefaultState,
  ui5SmartFilterBarFilterData,
  ui5SmartFilterBarSelectionVariantData,
  ui5SmartFilterBarStateFromData,
} from '../../packages/ui5-vue/src/ui5SmartFilterBar'
import Ui5SmartFilterBar from '../../packages/ui5-vue/src/Ui5SmartFilterBar.vue'
import { createUi5LocalStorageVariantStore, setUi5SmartVariantStore } from '../../packages/ui5-vue/src/ui5SmartVariantManagement'
import ordersMetadata from '../fixtures/smart-filter-bar-controls-v2.metadata.xml?raw'
import datesMetadata from '../fixtures/smart-filter-bar-dates-v2.metadata.xml?raw'
import parametersMetadata from '../fixtures/smart-filter-bar-parameters-v2.metadata.xml?raw'
import metadata from '../fixtures/smart-filter-bar-v2.metadata.xml?raw'

function model() {
  return createODataV2Model({ serviceUrl: '/products/', fetch: async () => new Response(metadata, { headers: { 'Content-Type': 'application/xml' } }) })
}
async function smartFilterBar(props: Record<string, unknown> = {}) {
  const wrapper = mount(Ui5SmartFilterBar, { attachTo: document.body, props: { id: 'sfb', model: model(), entitySet: 'Products', ...props } })
  for (let i = 0; i < 5; i++)
    await flushPromises()
  return wrapper
}
interface Api {
  getFilterData: (all?: boolean) => Ui5SmartFilterBarFilterData
  getFilterDataAsString: (all?: boolean) => string
  setFilterData: (data: Ui5SmartFilterBarFilterData, replace?: boolean) => void
  getFilters: (names?: string[]) => unknown[]
  getFilterBarViewMetadata: () => Ui5SmartFilterBarGroup[]
  validateMandatoryFields: () => boolean
  getBasicSearchValue: () => string
  isInitialised: () => boolean
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('sap.ui.comp.smartfilterbar helpers', () => {
  const descriptors = [
    { key: 'Name', path: 'Name', label: 'Name', edmType: 'Edm.String' },
    { key: 'Category', path: 'Category', label: 'Category', edmType: 'Edm.String', filterExpression: 'MultiValue' as const },
    { key: 'Price', path: 'Price', label: 'Price', edmType: 'Edm.Decimal', filterExpression: 'SingleRange' as const },
    { key: 'ReleaseDate', path: 'ReleaseDate', label: 'Release Date', edmType: 'Edm.DateTime', displayFormat: 'Date' as const, filterExpression: 'SingleValue' as const },
    { key: 'Discontinued', path: 'Discontinued', label: 'Discontinued', edmType: 'Edm.Boolean', filterExpression: 'SingleValue' as const },
    { key: 'Supplier', path: 'Supplier', label: 'Supplier', edmType: 'Edm.String', filterRequired: true },
    { key: 'Notes', path: 'Notes', label: 'Notes', edmType: 'Edm.String', filterable: false },
  ]

  it('builds the FilterProvider view metadata with ControlConfiguration and GroupConfiguration', () => {
    const groups = createUi5SmartFilterBarGroups({
      entitySet: '/Products',
      fields: descriptors,
      selectionFields: ['Name', 'Category', 'Price'],
      controlConfiguration: [
        { key: 'Discontinued', groupId: 'Extra', label: 'Is discontinued', index: 0 },
        { key: 'Name', filterType: 'single', mandatory: 'mandatory', visibleInAdvancedArea: true },
      ],
      groupConfiguration: [{ key: 'Extra', label: 'More', index: 1 }],
    })
    expect(groups.map(group => [group.groupName, group.groupLabel, group.fields.map(field => field.fieldName)])).toEqual([
      ['_BASIC', '', ['Name', 'Category', 'Price', 'Supplier']],
      ['Extra', 'More', ['Discontinued']],
      ['Products', 'Products', ['ReleaseDate']],
    ])
    const byName = new Map(groups.flatMap(group => group.fields).map(field => [field.fieldName, field] as const))
    expect([byName.get('Name')?.filterRestriction, byName.get('Name')?.isMandatory, byName.get('Name')?.controlType]).toEqual(['single', true, 'input'])
    expect([byName.get('Category')?.filterRestriction, byName.get('Price')?.filterRestriction, byName.get('Supplier')?.filterRestriction]).toEqual(['multiple', 'interval', 'auto'])
    expect([byName.get('ReleaseDate')?.controlType, byName.get('Discontinued')?.controlType, byName.get('Discontinued')?.label]).toEqual(['date', 'dropDownList', 'Is discontinued'])
    expect([byName.get('Supplier')?.isMandatory, byName.get('Supplier')?.visibleInFilterBar, byName.get('ReleaseDate')?.visibleInFilterBar]).toEqual([true, true, false])
    expect(byName.has('Notes')).toBe(false)
    expect(sortUi5SmartFilterBarByIndex([{ id: 'a' }, { id: 'b', index: 0 }, { id: 'c' }, { id: 'd', index: 5 }])).toEqual([{ id: 'b', index: 0 }, { id: 'a' }, { id: 'c' }, { id: 'd', index: 5 }])
  })

  it('serializes filter data like the FilterProvider model and generates the filters', () => {
    const fields = [
      { fieldName: 'Name', filterRestriction: 'auto', type: 'Edm.String' },
      { fieldName: 'Category', filterRestriction: 'multiple', type: 'Edm.String' },
      { fieldName: 'Price', filterRestriction: 'interval', type: 'Edm.Decimal' },
      { fieldName: 'Discontinued', filterRestriction: 'single', type: 'Edm.Boolean' },
    ] as Ui5SmartFilterBarField[]
    const state = {
      values: { Discontinued: 'false' },
      conditions: {
        Name: [{ operator: 'Contains' as const, value: 'Pro' }, { operator: 'EQ' as const, value: 'Old', exclude: true }],
        Category: [{ operator: 'EQ' as const, value: 'A', label: 'Alpha' }],
        Price: [{ operator: 'BT' as const, value: '10', endValue: '20' }],
      },
      pendingText: { Category: 'B' },
      searchText: 'x',
    }
    const data = ui5SmartFilterBarFilterData(fields, state)
    // The shapes of SAPUI5 1.153 (getFilterData): ranges with tokenText, multi-value with empty ranges, "low-high".
    expect(data).toEqual({
      Name: { value: null, items: [], ranges: [{ exclude: false, operation: 'Contains', keyField: 'Name', value1: 'Pro', value2: null, tokenText: null }, { exclude: true, operation: 'EQ', keyField: 'Name', value1: 'Old', value2: null, tokenText: null }] },
      Category: { value: 'B', items: [{ key: 'A', text: 'Alpha' }], ranges: [] },
      Price: { low: '10-20', high: null },
      Discontinued: 'false',
    })
    expect(ui5SmartFilterBarFilterData(fields, state, true)._BASIC_SEARCH_FIELD).toBe('x')
    expect(generateUi5SmartFilterBarFilters(fields, data)).toEqual([{
      filters: [
        { filters: [{ filters: [{ path: 'Name', operator: 'Contains', value1: 'Pro' }], and: false }, { filters: [{ path: 'Name', operator: 'NE', value1: 'Old' }], and: true }], and: true },
        { filters: [{ path: 'Category', operator: 'EQ', value1: 'A' }, { path: 'Category', operator: 'EQ', value1: 'B' }], and: false },
        { path: 'Price', operator: 'BT', value1: '10', value2: '20' },
        { path: 'Discontinued', operator: 'EQ', value1: false },
      ],
      and: true,
    }])
    const parsed = ui5SmartFilterBarStateFromData(fields, data)
    expect(parsed.conditions.Category).toEqual([{ operator: 'EQ', value: 'A', label: 'Alpha', item: true }])
    expect(parsed.pendingText).toEqual({ Category: 'B' })
    expect(parsed.conditions.Price).toEqual([{ operator: 'BT', value: '10', endValue: '20' }])
    expect(parsed.values).toEqual({ Discontinued: 'false' })
    expect(parsed.searchText).toBeUndefined()
    expect(ui5SmartFilterBarStateFromData(fields, { _BASIC_SEARCH_FIELD: 'x' }).searchText).toBe('x')
    const defaults = ui5SmartFilterBarDefaultState([{ ...fields[0]!, defaultFilterValues: [{ sign: 'I', operator: 'CP', low: 'A*' }] } as Ui5SmartFilterBarField])
    expect(defaults.conditions.Name).toEqual([{ operator: 'Contains', value: 'A*' }])
  })
})

describe('sap.ui.comp.smartfilterbar.SmartFilterBar', () => {
  it('generates the filters of the entity set with the toolbar and the SAPUI5 events', async () => {
    const wrapper = await smartFilterBar({ header: 'Products', enableBasicSearch: true })
    const api = wrapper.vm as unknown as Api
    expect(api.isInitialised()).toBe(true)
    expect(wrapper.emitted('initialise')).toHaveLength(1)
    expect(wrapper.emitted('initialized')).toHaveLength(1)
    expect(document.getElementById('sfb')?.classList).toContain('sapUiCompFilterBarWithToolbar')
    expect(document.getElementById('sfb-HeadText')?.textContent).toContain('Products')
    expect(document.getElementById('sfb-btnClear')).toBeNull()
    const labels = [...document.querySelectorAll('#sfb-items .sapUiCompFilterLabel')].map(label => label.textContent?.trim().replace(/:$/, ''))
    expect(labels).toEqual(['Name', 'Category', 'Price', 'Supplier'])
    expect(document.querySelector('#sfb-items .sapMLabelRequired')?.textContent).toContain('Supplier')
    expect(api.getFilterBarViewMetadata().map(group => group.groupName)).toEqual(['_BASIC', 'Products'])
    expect(api.getFilterBarViewMetadata()[1]!.fields.map(field => field.fieldName)).toEqual(['ProductId', 'ReleaseDate', 'Discontinued'])
    expect(api.validateMandatoryFields()).toBe(false)
    wrapper.unmount()
  })

  it('sets, gets and serializes the filter data and builds getFilters for the visible filters', async () => {
    const wrapper = await smartFilterBar({ enableBasicSearch: true })
    const api = wrapper.vm as unknown as Api
    expect(api.getFilterData()).toEqual({})
    api.setFilterData({
      Category: { value: null, items: [{ key: 'Books', text: 'Books' }] },
      Supplier: { value: null, items: [], ranges: [{ exclude: false, operation: 'EQ', keyField: 'Supplier', value1: 'ACME', value2: null }] },
      Price: { low: '1', high: '9' },
      _BASIC_SEARCH_FIELD: 'red',
    })
    await flushPromises()
    // The same input and results as the SAPUI5 1.153 SmartFilterBar on this metadata.
    expect(api.getFilterData()).toEqual({
      Category: { value: null, items: [{ key: 'Books', text: 'Books' }], ranges: [] },
      Price: { low: '1-9', high: null },
      Supplier: { value: null, items: [], ranges: [{ exclude: false, operation: 'EQ', keyField: 'Supplier', value1: 'ACME', value2: null, tokenText: null }] },
    })
    expect(api.getBasicSearchValue()).toBe('red')
    expect(api.validateMandatoryFields()).toBe(true)
    expect(wrapper.emitted('filterChange')?.length).toBeGreaterThan(0)
    expect(api.getFilters()).toEqual([{
      filters: [
        { filters: [{ path: 'Category', operator: 'EQ', value1: 'Books' }], and: false },
        { path: 'Price', operator: 'BT', value1: '1', value2: '9' },
        { filters: [{ path: 'Supplier', operator: 'EQ', value1: 'ACME' }], and: false },
      ],
      and: true,
    }])
    expect(JSON.parse(api.getFilterDataAsString(true))).toMatchObject({ Name: { value: null, items: [], ranges: [] }, Discontinued: null, ReleaseDate: null })
    api.setFilterData({ Name: { value: null, items: [], ranges: [{ exclude: false, operation: 'Contains', keyField: 'Name', value1: 'pen', value2: null }] } }, true)
    await flushPromises()
    expect(Object.keys(api.getFilterData())).toEqual(['Name'])
    wrapper.unmount()
  })

  it('applies ControlConfiguration defaults, labels and visibility', async () => {
    const wrapper = await smartFilterBar({
      useToolbar: false,
      controlConfiguration: [
        { key: 'Category', label: 'Product Category', defaultFilterValues: [{ low: 'Toys' }] },
        { key: 'ReleaseDate', visibleInAdvancedArea: true },
        { key: 'Price', visible: false },
      ],
    })
    const api = wrapper.vm as unknown as Api
    const labels = [...document.querySelectorAll('#sfb-items .sapUiCompFilterLabel')].map(label => label.textContent?.trim().replace(/:$/, ''))
    expect(labels).toEqual(['Name', 'Product Category', 'Supplier', 'Release Date'])
    expect(api.getFilterData()).toEqual({ Category: { value: null, items: [{ key: 'Toys', text: 'Toys' }], ranges: [] } })
    expect(document.getElementById('sfb-item-buttons')?.textContent).toContain('Go')
    wrapper.unmount()
  })
})

describe('sap.ui.comp.smartfilterbar.SmartFilterBar field controls (FilterProvider#_getControlConstructor)', () => {
  const sets: Record<string, Array<Record<string, unknown>>> = {
    StatusVH: [{ Code: 'A', Text: 'Active' }, { Code: 'C', Text: 'Closed' }],
    CurrencyVH: [{ Code: 'EUR', Name: 'Euro' }, { Code: 'USD', Name: 'US Dollar' }],
    CustomerVH: [{ CustomerId: 'C1', Name: 'Acme', City: 'Berlin' }, { CustomerId: 'C2', Name: 'Globex', City: 'Paris' }],
  }
  function ordersModel() {
    return createODataV2Model({
      serviceUrl: '/orders/',
      useBatch: false,
      fetch: async (resource) => {
        const url = new URL(String(resource), 'http://localhost')
        if (url.pathname.includes('$metadata'))
          return new Response(ordersMetadata, { headers: { 'Content-Type': 'application/xml' } })
        const set = url.pathname.split('/').pop()!
        const search = (url.searchParams.get('search') ?? /substringof\('([^']*)'/.exec(url.searchParams.get('$filter') ?? '')?.[1] ?? '').toLowerCase()
        const rows = (sets[set] ?? []).filter(row => !search || Object.values(row).some(value => String(value).toLowerCase().includes(search)))
        return Response.json({ d: { results: rows, __count: String(rows.length) } })
      },
    })
  }
  async function ordersBar() {
    const wrapper = mount(Ui5SmartFilterBar, { attachTo: document.body, props: { id: 'sfb', model: ordersModel(), entitySet: 'Orders', useToolbar: false } })
    for (let i = 0; i < 8; i++)
      await flushPromises()
    return wrapper
  }
  const control = (name: string) => document.getElementById(`sfb-filterItemControl_BASIC-${name}`)

  it('picks the control constructor per type, restriction and value list', () => {
    const field = (type: string, controlType: Ui5SmartFilterBarField['controlType'], filterRestriction: Ui5SmartFilterBarField['filterRestriction'], valueList?: Record<string, unknown>) =>
      ui5SmartFilterBarControlConstructor({ type, controlType, filterRestriction, descriptor: { key: 'F', path: 'F', label: 'F', valueList } })
    expect([
      field('Edm.DateTime', 'date', 'single'),
      field('Edm.DateTime', 'date', 'interval'),
      field('Edm.DateTime', 'date', 'auto'),
      field('Edm.DateTimeOffset', 'dateTimePicker', 'single'),
      field('Edm.DateTimeOffset', 'dateTimePicker', 'auto'),
      field('Edm.DateTimeOffset', 'dateTimePicker', 'interval'),
      field('Edm.Time', 'input', 'single'),
      field('Edm.Time', 'input', 'auto'),
      field('Edm.String', 'dropDownList', 'single', { CollectionPath: 'X' }),
      field('Edm.String', 'dropDownList', 'multiple', { CollectionPath: 'X' }),
      field('Edm.Boolean', 'dropDownList', 'single'),
      field('Edm.String', 'input', 'auto'),
      field('Edm.Decimal', 'input', 'single'),
      field('Edm.Decimal', 'input', 'interval'),
    ]).toEqual(['DatePicker', 'DateRangeSelection', 'MultiInput', 'DateTimePicker', 'MultiInput', 'Input', 'TimePicker', 'MultiInput', 'ComboBox', 'MultiComboBox', 'Select', 'MultiInput', 'Input', 'Input'])
  })

  it('renders the controls of the SAPUI5 1.153 reference with the value list drop-down items', async () => {
    const wrapper = await ordersBar()
    expect(control('DeliveryDate')?.classList).toContain('sapMDatePicker')
    expect(control('ShipDate')?.querySelector('input')?.placeholder).toMatch(/^e\.g\. Dec 22, \d{4}-Dec 31, \d{4}$/)
    expect(control('OrderDate')?.classList).toContain('sapMMultiInput')
    expect(control('ChangedAt')?.querySelector('input')?.placeholder.replace(/\s/g, ' ')).toMatch(/^e\.g\. Dec 31, \d{4}, 11:59:58 PM$/)
    expect(control('StartTime')?.classList).toContain('sapMTimePicker')
    expect(control('Status')?.classList).toContain('sapMComboBox')
    expect(control('Currency')?.classList).toContain('sapMMultiComboBox')
    expect(control('Paid')?.textContent).toContain('(Not Selected)')
    expect(control('Customer')?.classList).toContain('sapMMultiInput')
    expect(control('Amount')?.classList).toContain('sapMInput')
    expect(control('Amount')?.classList).not.toContain('sapMMultiInput')
    // ValueListProvider drop-down items: "Description (Key)".
    const combo = wrapper.findAllComponents({ name: 'Ui5ComboBox' }).find(item => item.props('id') === 'sfb-filterItemControl_BASIC-Status')!
    expect((combo.props('items') as Array<{ key: string, text: string }>).map(item => item.text)).toEqual(['Active (A)', 'Closed (C)'])
    combo.vm.$emit('update:selectedKey', 'C')
    const multi = wrapper.findAllComponents({ name: 'Ui5MultiComboBox' })[0]!
    multi.vm.$emit('update:selectedKeys', ['USD'])
    await flushPromises()
    const api = wrapper.vm as unknown as Api
    expect(api.getFilterData()).toMatchObject({ Status: 'C', Currency: { value: null, items: [{ key: 'USD', text: 'US Dollar (USD)' }], ranges: [] } })
    wrapper.unmount()
  })

  it('shows date filter data (local-midnight ISO date-times) in the DatePicker and the DateRangeSelection', async () => {
    const wrapper = await ordersBar()
    const api = wrapper.vm as unknown as Api
    const day = (year: number, month: number, date: number) => new Date(year, month, date).toISOString()
    api.setFilterData({ DeliveryDate: day(2026, 10, 3), ShipDate: { low: day(2026, 10, 1), high: day(2026, 10, 10) } })
    await flushPromises()
    expect(control('DeliveryDate')?.querySelector('input')?.value).toBe('Nov 3, 2026')
    expect(control('ShipDate')?.querySelector('input')?.value).toContain('Nov 1, 2026')
    expect(api.getFilterData()).toMatchObject({ DeliveryDate: day(2026, 10, 3), ShipDate: { low: day(2026, 10, 1), high: day(2026, 10, 10) } })
    // The TimePicker Date (local time on 1970-01-01) and its Edm.Time filter; the DateTimePicker Date.
    api.setFilterData({ StartTime: new Date(1970, 0, 1, 10, 15).toISOString(), ChangedAt: new Date(2026, 10, 3, 10, 15).toISOString() })
    await flushPromises()
    expect(control('StartTime')?.querySelector('input')?.value).toMatch(/^10:15:00/)
    expect(control('ChangedAt')?.querySelector('input')?.value.replace(/\s/g, ' ')).toBe('Nov 3, 2026, 10:15:00 AM')
    expect(JSON.stringify(api.getFilters(['StartTime']))).toBe(JSON.stringify([{ path: 'StartTime', operator: 'EQ', value1: 'PT10H15M00S' }]))
    wrapper.unmount()
  })

  it('suggests value list rows while typing and opens the ValueHelpDialog with the value list table', async () => {
    const wrapper = await ordersBar()
    const input = wrapper.findAllComponents({ name: 'Ui5MultiInput' }).find(item => item.props('id') === 'sfb-filterItemControl_BASIC-Customer')!
    input.vm.$emit('suggest', { suggestValue: 'glo' })
    await flushPromises()
    expect(input.vm.$attrs.suggestionRows ?? input.vm.$attrs['suggestion-rows'] ?? (input.props() as Record<string, unknown>).suggestionRows).toEqual([{ id: 'C2', key: 'C2', description: 'Globex' }])
    input.vm.$emit('suggestionItemSelected', { selectedRow: { key: 'C2' } })
    await flushPromises()
    expect([...control('Customer')!.querySelectorAll('.sapMTokenText')].map(token => token.textContent)).toEqual(['Globex (C2)'])
    const api = wrapper.vm as unknown as Api
    expect(api.getFilterData()).toMatchObject({ Customer: { items: [{ key: 'C2', text: 'Globex (C2)' }], ranges: [] } })

    input.vm.$emit('valueHelpRequest', {})
    for (let i = 0; i < 6; i++)
      await flushPromises()
    const dialog = document.getElementById('sfb-filterItemControl_BASIC-Customer-valueHelpDialog')!
    expect(dialog.querySelector('#sfb-filterItemControl_BASIC-Customer-valueHelpDialog-title')?.textContent).toBe('Customer')
    expect(document.getElementById('sfb-filterItemControl_BASIC-Customer-valueHelpDialog-smartFilterBar')).not.toBeNull()
    expect([...dialog.querySelectorAll('#sfb-filterItemControl_BASIC-Customer-valueHelpDialog-selectedTokens .sapMTokenText')].map(token => token.textContent)).toEqual(['Globex (C2)'])
    await vi.waitFor(() => expect(dialog.querySelector('#sfb-filterItemControl_BASIC-Customer-valueHelpDialog-table')?.textContent).toContain('Acme'))
    wrapper.unmount()
  })

  it('opens the define conditions dialog of a date filter (supportRangesOnly, date key field)', async () => {
    const wrapper = await ordersBar()
    const input = wrapper.findAllComponents({ name: 'Ui5MultiInput' }).find(item => item.props('id') === 'sfb-filterItemControl_BASIC-OrderDate')!
    input.vm.$emit('valueHelpRequest', {})
    for (let i = 0; i < 4; i++)
      await flushPromises()
    expect(document.getElementById('sfb-filterItemControl_BASIC-OrderDate-valueHelpDialog-title')?.textContent).toBe('Set conditions for Order Date')
    expect(document.querySelector('#sfb-filterItemControl_BASIC-OrderDate-valueHelpDialog .conditionRootGrid .sapMDatePicker')).not.toBeNull()
    wrapper.unmount()
  })
})

describe('sap.ui.comp.smartfilterbar.SmartFilterBar search API and ControlConfiguration options', () => {
  interface SearchApi extends Api {
    search: (sync?: boolean) => boolean | undefined
    suspendSelection: () => void
    resumeSelection: () => void
  }
  afterEach(() => {
    vi.useRealTimers()
    setUi5HistoryValuesStore(null)
  })

  it('searches asynchronously, synchronously with bSync, never with suppressSelection and once after resumeSelection', async () => {
    const wrapper = await smartFilterBar({ useToolbar: false })
    const api = wrapper.vm as unknown as SearchApi
    api.setFilterData({ Supplier: { items: [], ranges: [{ exclude: false, operation: 'EQ', keyField: 'Supplier', value1: 'ACME', value2: null }] } })
    await flushPromises()
    expect(api.search()).toBe(true)
    expect(wrapper.emitted('search')).toBeUndefined()
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(wrapper.emitted('search')).toHaveLength(1)
    expect(api.search(true)).toBe(true)
    expect(wrapper.emitted('search')).toHaveLength(2)
    api.suspendSelection()
    api.search()
    api.search()
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(wrapper.emitted('search')).toHaveLength(2)
    api.resumeSelection()
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(wrapper.emitted('search')).toHaveLength(3)
    await wrapper.setProps({ suppressSelection: true })
    expect(api.search(true)).toBeUndefined()
    expect(wrapper.emitted('search')).toHaveLength(3)
    wrapper.unmount()
  })

  it('shows the mandatory MessageBox with showMessages, else expands the filter bar', async () => {
    const wrapper = await smartFilterBar({ useToolbar: false, showMessages: true })
    const api = wrapper.vm as unknown as SearchApi
    expect(api.search(true)).toBe(false)
    await flushPromises()
    const box = document.getElementById('sfb-errorMessage')!
    expect(box.classList).toContain('sapMMessageBoxError')
    expect(box.textContent).toContain('Enter a value in all the required fields.')
    document.getElementById('sfb-errorMessage-close')!.click()
    await flushPromises()
    expect(document.getElementById('sfb-errorMessage')).toBeNull()
    await wrapper.setProps({ showMessages: false })
    expect(api.search(true)).toBe(false)
    await flushPromises()
    expect(document.getElementById('sfb-errorMessage')).toBeNull()
    expect(wrapper.emitted('search')).toBeUndefined()
    wrapper.unmount()
  })

  it('searches 300 ms after a change in the live mode and hides Go', async () => {
    const wrapper = await smartFilterBar({ useToolbar: false, liveMode: true })
    const api = wrapper.vm as unknown as SearchApi
    expect(document.getElementById('sfb-btnGo')).toBeNull()
    vi.useFakeTimers()
    api.setFilterData({ Supplier: { items: [], ranges: [{ exclude: false, operation: 'EQ', keyField: 'Supplier', value1: 'ACME', value2: null }] } })
    await flushPromises()
    vi.advanceTimersByTime(299)
    expect(wrapper.emitted('search')).toBeUndefined()
    vi.advanceTimersByTime(1)
    expect(wrapper.emitted('search')).toHaveLength(1)
    wrapper.unmount()
  })

  it('renders the control-<key> slot of a customControl field', async () => {
    const wrapper = mount(Ui5SmartFilterBar, {
      attachTo: document.body,
      props: { id: 'sfb', model: model(), entitySet: 'Products', useToolbar: false, controlConfiguration: [{ key: 'Name', customControl: true }] },
      slots: { 'control-Name': (scope: { controlId: string, setValue: (value: string) => void }) => h('button', { id: scope.controlId, class: 'custom', onClick: () => scope.setValue('Custom') }, 'Pick') },
    })
    for (let i = 0; i < 5; i++)
      await flushPromises()
    const button = document.querySelector<HTMLButtonElement>('#sfb-filterItemControl_BASIC-Name.custom')!
    button.click()
    await flushPromises()
    expect((wrapper.vm as unknown as Api).getFilterData()).toMatchObject({ Name: { ranges: [{ operation: 'EQ', value1: 'Custom' }] } })
    wrapper.unmount()
  })

  it('records and suggests the recently used values with a history store (HistoryValuesProvider)', () => {
    const storage = new Map<string, string>()
    const store = createUi5LocalStorageHistoryStore({ getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) })
    for (const key of ['A', 'B', 'C', 'D', 'E', 'F'])
      store.setFieldData('Orders.Customer', [{ key, text: key }])
    store.setFieldData('Orders.Customer', [{ key: 'C', text: 'C' }])
    expect(store.getFieldData('Orders.Customer').map(entry => entry.key)).toEqual(['C', 'F', 'E', 'D', 'B'])
    setUi5HistoryValuesStore(store)
    expect(getUi5HistoryValuesStore()).toBe(store)
  })
})

describe('sap.ui.comp.smartfilterbar.SmartFilterBar metadata: field groups, navigation properties and parameters', () => {
  function serviceModel(xml: string, url: string) {
    return createODataV2Model({ serviceUrl: url, useBatch: false, fetch: async resource => String(resource).includes('$metadata') ? new Response(xml, { headers: { 'Content-Type': 'application/xml' } }) : Response.json({ d: { results: [] } }) })
  }
  async function bar(props: InstanceType<typeof Ui5SmartFilterBar>['$props']) {
    const wrapper = mount(Ui5SmartFilterBar, { attachTo: document.body, props: { id: 'sfb', useToolbar: false, ...props } })
    for (let i = 0; i < 10; i++)
      await flushPromises()
    return wrapper
  }
  const groupsOf = (api: Api): Array<{ name: string, label: string, fields: string[] }> => api.getFilterBarViewMetadata().slice(1).map(group => ({ name: group.groupName, label: group.groupLabel, fields: group.fields.map(field => `${field.fieldName}|${field.label}`) }))

  it('creates the UI.FieldGroup groups of UI.FilterFacets and a group per navigation property to one entity', async () => {
    const wrapper = await bar({ model: serviceModel(ordersMetadata, '/orders1/'), entitySet: 'Orders' })
    const api = wrapper.vm as unknown as Api
    expect(groupsOf(api)).toEqual([
      { name: 'Logistics', label: 'Shipping', fields: ['Region|Sales Region', 'Priority|Priority'] },
      { name: 'Orders', label: 'Orders', fields: ['OrderId|Order ID', 'Notes|Notes'] },
      { name: 'CustomerDetails', label: 'Customer', fields: ['CustomerDetails.CustomerId|Customer', 'CustomerDetails.Name|Name', 'CustomerDetails.City|City'] },
    ])
    api.setFilterData({ 'CustomerDetails.City': { items: [], ranges: [{ exclude: false, operation: 'EQ', keyField: 'CustomerDetails.City', value1: 'Paris', value2: null }] } })
    await flushPromises()
    expect(JSON.stringify(api.getFilters(['CustomerDetails.City']))).toBe(JSON.stringify([{ filters: [{ path: 'CustomerDetails/City', operator: 'EQ', value1: 'Paris' }], and: false }]))
    wrapper.unmount()
  })

  it('considers only the provided navigation properties (and Nav/Prop filters) with useProvidedNavigationProperties', async () => {
    const none = await bar({ model: serviceModel(ordersMetadata, '/orders2/'), entitySet: 'Orders', useProvidedNavigationProperties: true })
    expect((none.vm as unknown as Api).getFilterBarViewMetadata().slice(1).map(group => group.groupName)).toEqual(['Logistics', 'Orders'])
    none.unmount()
    const city = await bar({ model: serviceModel(ordersMetadata, '/orders3/'), entitySet: 'Orders', useProvidedNavigationProperties: true, navigationProperties: 'CustomerDetails/City' })
    expect(groupsOf(city.vm as unknown as Api).at(-1)).toEqual({ name: 'CustomerDetails', label: 'Customer', fields: ['CustomerDetails.City|City'] })
    city.unmount()
  })

  it('creates the $Parameter filters of a parameterized entity set and builds the parameter binding path', async () => {
    const wrapper = await bar({ model: serviceModel(parametersMetadata, '/sales/'), entitySet: 'Sales' })
    const api = wrapper.vm as unknown as Api & { getAnalyticalParameters: () => Ui5SmartFilterBarField[], getParameterBindingPath: () => string }
    expect(api.getAnalyticalParameters().map(field => `${field.fieldName}|${field.label}|${field.isMandatory}|${field.filterRestriction}`)).toEqual(['$Parameter.P_Region|Region|true|single', '$Parameter.P_Year|Year|false|single'])
    expect(api.getFilterBarViewMetadata()[0]!.fields.slice(0, 2).map(field => field.fieldName)).toEqual(['$Parameter.P_Region', '$Parameter.P_Year'])
    expect(api.validateMandatoryFields()).toBe(false)
    api.setFilterData({ '$Parameter.P_Region': 'EU', '$Parameter.P_Year': '2024', 'Product': { items: [], ranges: [{ exclude: false, operation: 'EQ', keyField: 'Product', value1: 'X', value2: null }] } })
    await flushPromises()
    expect(api.getParameterBindingPath()).toBe('/SalesParameters(P_Region=%27EU%27,P_Year=%272024%27)/Set')
    expect(JSON.stringify(api.getFilters())).toBe(JSON.stringify([{ filters: [{ path: 'Product', operator: 'EQ', value1: 'X' }], and: false }]))
    expect(api.getFilterData()).toMatchObject({ '$Parameter.P_Region': 'EU', '$Parameter.P_Year': '2024' })
    expect(api.validateMandatoryFields()).toBe(true)
    wrapper.unmount()
  })
})

describe('sap.ui.comp.smartfilterbar.SmartFilterBar selection variants and SmartVariantManagement', () => {
  function serviceModel(url: string) {
    return createODataV2Model({ serviceUrl: url, useBatch: false, fetch: async resource => String(resource).includes('$metadata') ? new Response(ordersMetadata, { headers: { 'Content-Type': 'application/xml' } }) : Response.json({ d: { results: [] } }) })
  }
  async function bar(props: InstanceType<typeof Ui5SmartFilterBar>['$props']) {
    const wrapper = mount(Ui5SmartFilterBar, { attachTo: document.body, props: { id: 'sfb', entitySet: 'Orders', ...props } })
    for (let i = 0; i < 12; i++)
      await flushPromises()
    return wrapper
  }
  interface VariantApi extends Api {
    getSmartVariant: () => { getCurrentVariantKey: () => string, setCurrentVariantKey: (key: string) => boolean, getDefaultVariantKey: () => string, isModified: () => boolean, getVariants: () => Array<{ key: string, text?: string | null, favorite?: boolean, changeable?: boolean }> } | null
  }
  afterEach(() => setUi5SmartVariantStore(null))

  it('converts SelectOptions like VariantConverterFrom (restriction, control, CP and value types)', async () => {
    const wrapper = await bar({ model: serviceModel('/sv1/'), useToolbar: false })
    const fields = (wrapper.vm as unknown as Api).getFilterBarViewMetadata().flatMap(group => group.fields)
    const range = (option: string, low: string | null, high: string | null = null, sign: 'I' | 'E' = 'I') => ({ sign, option, low, high })
    expect(ui5ConvertSelectionOption('CP', '*EU')).toEqual({ operation: 'EndsWith', value: 'EU' })
    expect(ui5ConvertSelectionOption('CP', '*EU*')).toEqual({ operation: 'Contains', value: 'EU' })
    expect(ui5ConvertSelectionOption('EQ', '', 'Edm.DateTime')).toEqual({ operation: 'Empty', value: null })
    const data = ui5SmartFilterBarSelectionVariantData({
      parameters: [],
      selectOptions: [
        { propertyName: 'Status', ranges: [range('EQ', 'O')] },
        { propertyName: 'Region', ranges: [range('CP', 'EU*')] },
        { propertyName: 'Currency', ranges: [range('EQ', 'EUR'), range('EQ', 'USD')] },
        { propertyName: 'ShipDate', ranges: [range('BT', '2024-01-01', '20240131')] },
        { propertyName: 'Amount', ranges: [range('EQ', '12.5')] },
        { propertyName: 'Notes', ranges: [range('EQ', 'x', null, 'E')] },
        { propertyName: 'Unknown', ranges: [range('EQ', 'x')] },
      ],
    }, fields)
    expect(data).toEqual({
      Status: 'O',
      Region: { ranges: [{ exclude: false, operation: 'StartsWith', keyField: 'Region', value1: 'EU', value2: null }], items: [], value: null },
      // A MultiComboBox of a multi-value filter: the EQ values are items (SAPUI5 1.153 reference).
      Currency: { ranges: [], items: [{ key: 'EUR' }, { key: 'USD' }], value: null },
      ShipDate: { low: new Date(2024, 0, 1).toISOString(), high: new Date(2024, 0, 31).toISOString() },
      Amount: 12.5,
      Notes: { ranges: [{ exclude: true, operation: 'EQ', keyField: 'Notes', value1: 'x', value2: null }], items: [], value: null },
    })
    wrapper.unmount()
  })

  it('adds the selection variants to the SmartVariantManagement and selects defaultSelectionVariantName (SAPUI5 1.153 reference)', async () => {
    const wrapper = await bar({ model: serviceModel('/sv2/'), persistencyKey: 'pk-sv', considerSelectionVariants: true, defaultSelectionVariantName: 'OpenOrders' })
    const api = wrapper.vm as unknown as VariantApi
    const svm = api.getSmartVariant()!
    expect(document.getElementById('sfb-variant')?.classList.contains('sapUiCompVarMngmt')).toBe(true)
    expect(document.getElementById('sfb-variant-vm')?.classList.contains('sapMVarMngmt')).toBe(true)
    expect(svm.getVariants().map(item => [item.key, item.text, item.favorite, item.changeable])).toEqual([['*standard*', 'Standard', true, false], ['#OpenOrders', 'Open Orders', true, false]])
    expect(svm.getCurrentVariantKey()).toBe('#OpenOrders')
    expect(svm.getDefaultVariantKey()).toBe('*standard*')
    expect(api.getFilterData()).toEqual({ Status: 'O', Region: { value: null, ranges: [{ exclude: false, operation: 'StartsWith', keyField: 'Region', value1: 'EU', value2: null, tokenText: null }], items: [] } })
    expect(svm.isModified()).toBe(false)
    api.setFilterData({ Currency: { items: [{ key: 'EUR' }], ranges: [], value: null } })
    await flushPromises()
    expect(svm.isModified()).toBe(true)
    svm.setCurrentVariantKey('*standard*')
    await flushPromises()
    expect(api.getFilterData()).toEqual({})
    expect(svm.isModified()).toBe(false)
    wrapper.unmount()
  })

  it('saves, applies, defaults and deletes user variants through the variant store', async () => {
    const storage = new Map<string, string>()
    setUi5SmartVariantStore(createUi5LocalStorageVariantStore({ getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) }))
    const wrapper = await bar({ model: serviceModel('/sv3/'), persistencyKey: 'pk-user' })
    const api = wrapper.vm as unknown as VariantApi
    const vm = wrapper.findComponent({ name: 'Ui5VariantManagement' })
    api.setFilterData({ Status: 'C' })
    await flushPromises()
    expect(api.getSmartVariant()!.isModified()).toBe(true)
    vm.vm.$emit('save', { type: 'save', parameters: { name: 'Closed', overwrite: false, def: true, execute: true } })
    await flushPromises()
    const stored = JSON.parse(storage.get('sap.ui.comp.smartvariants.pk-user')!) as { variants: Array<{ key: string, name: string, executeOnSelect?: boolean, content: { filterBarVariant: string } }>, defaultKey?: string }
    expect(stored.defaultKey).toBe('id_1')
    expect(stored.variants.map(variant => [variant.key, variant.name, variant.executeOnSelect, JSON.parse(variant.content.filterBarVariant)])).toEqual([['id_1', 'Closed', true, { Status: 'C' }]])
    expect(api.getSmartVariant()!.getCurrentVariantKey()).toBe('id_1')
    expect(api.getSmartVariant()!.isModified()).toBe(false)
    wrapper.unmount()

    // A new filter bar starts with the user default and searches (Apply Automatically).
    const again = await bar({ model: serviceModel('/sv4/'), persistencyKey: 'pk-user' })
    const api2 = again.vm as unknown as VariantApi
    expect(api2.getSmartVariant()!.getCurrentVariantKey()).toBe('id_1')
    expect(api2.getFilterData()).toEqual({ Status: 'C' })
    await new Promise(resolve => setTimeout(resolve, 10))
    expect(again.emitted('search')).toHaveLength(1)
    again.findComponent({ name: 'Ui5VariantManagement' }).vm.$emit('manage', { type: 'manage', parameters: { deleted: ['id_1'], def: '*standard*' } })
    await flushPromises()
    expect(api2.getSmartVariant()!.getCurrentVariantKey()).toBe('*standard*')
    expect(api2.getFilterData()).toEqual({})
    expect(JSON.parse(storage.get('sap.ui.comp.smartvariants.pk-user')!)).toMatchObject({ variants: [] })
    again.unmount()
  })

  it('keeps variants read-only after the store fails to load', async () => {
    const error = new Error('Variant service unavailable')
    const save = vi.fn()
    setUi5SmartVariantStore({ load: () => Promise.reject(error), save })
    const wrapper = await bar({ model: serviceModel('/sv-failure/'), persistencyKey: 'failed-load' })
    const manager = wrapper.findComponent({ name: 'Ui5VariantManagement' })
    expect(manager.props('showSaveAs')).toBe(false)
    manager.vm.$emit('save', { type: 'save', parameters: { name: 'Never written' } })
    expect(save).not.toHaveBeenCalled()
    expect(wrapper.emitted('variantPersistenceError')).toEqual([[error]])
    wrapper.unmount()
  })

  it('has no SmartVariantManagement without a persistencyKey or in a value help', async () => {
    const wrapper = await bar({ model: serviceModel('/sv5/'), considerSelectionVariants: true })
    // The ComboBox / MultiInput controls are enabled again after the metadata load (InputBase enabled propagation).
    expect([...document.querySelectorAll<HTMLInputElement>('#sfb input')].filter(input => input.disabled).map(input => input.id)).toEqual([])
    expect((wrapper.vm as unknown as VariantApi).getSmartVariant()).toBeNull()
    expect(document.getElementById('sfb-variant-vm')).toBeNull()
    wrapper.unmount()
  })
})

describe('sap.ui.comp.smartfilterbar.SmartFilterBar DateRangeType, fiscal / calendar periods and time zones', () => {
  function serviceModel(xml: string, url: string) {
    return createODataV2Model({ serviceUrl: url, useBatch: false, fetch: async resource => String(resource).includes('$metadata') ? new Response(xml, { headers: { 'Content-Type': 'application/xml' } }) : Response.json({ d: { results: [] } }) })
  }
  async function bar(props: InstanceType<typeof Ui5SmartFilterBar>['$props']) {
    const wrapper = mount(Ui5SmartFilterBar, { attachTo: document.body, props: { id: 'sfb', useToolbar: false, ...props } })
    for (let i = 0; i < 12; i++)
      await flushPromises()
    return wrapper
  }
  const dateRange = (key: string, operation: string, value1: unknown = null, value2: unknown = null) => ({ conditionTypeInfo: { name: UI5_DATE_RANGE_TYPE, data: { operation, value1, value2, key, calendarType: 'Gregorian' } }, ranges: [], items: [] })
  const iso = (...parts: number[]) => new Date(parts[0]!, parts[1]!, parts[2]!, parts[3] ?? 0, parts[4] ?? 0, parts[5] ?? 0, parts[6] ?? 0).toISOString()
  const utcDate = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d)).toISOString()
  afterEach(() => vi.useRealTimers())

  it('creates DynamicDateRange filters with the DateRangeType operations (useDateRangeType, SAPUI5 1.153 reference)', async () => {
    const wrapper = await bar({ model: serviceModel(datesMetadata, '/dates1/'), entitySet: 'Documents', useDateRangeType: true, controlConfiguration: [{ key: 'ChangedAt', timezone: 'America/New_York' }] })
    const fields = (wrapper.vm as unknown as Api).getFilterBarViewMetadata().flatMap(group => group.fields)
    const summary = fields.filter(field => field.fieldName !== 'DocId').map(field => [field.fieldName, ui5SmartFilterBarControlConstructor(field), field.conditionType ? ui5SmartFilterBarDateRangeOperations(field).length : null, field.periodType ?? null, field.timezone ?? null])
    expect(summary).toEqual([
      ['PostingDate', 'DynamicDateRange', 56, null, null],
      ['DueDate', 'DynamicDateRange', 13, null, null],
      ['DocDate', 'DynamicDateRange', 56, null, null],
      ['ChangedAt', 'DynamicDateRange', 66, null, 'America/New_York'],
      ['FiscalYear', 'MultiInput', null, 'IsFiscalYear', null],
      ['FiscalPeriod', 'Input', null, 'IsFiscalYearPeriod', null],
      ['YearMonth', 'Input', null, 'IsCalendarYearMonth', null],
    ])
    expect(document.getElementById('sfb-filterItemControl_BASIC-PostingDate')?.classList.contains('sapMDynamicDateRange')).toBe(true)
    wrapper.unmount()
    // Without useDateRangeType the date filters keep their DatePicker / DateRangeSelection.
    const plain = await bar({ model: serviceModel(datesMetadata, '/dates2/'), entitySet: 'Documents' })
    expect((plain.vm as unknown as Api).getFilterBarViewMetadata()[0]!.fields.filter(field => field.conditionType).map(field => field.fieldName)).toEqual([])
    plain.unmount()
  })

  it('keeps the operation and its range in the filter data and filters with the field type values', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 10, 30, 12, 0, 0))
    const wrapper = await bar({ model: serviceModel(ordersMetadata, '/dates3/'), entitySet: 'Orders', useDateRangeType: true })
    const api = wrapper.vm as unknown as Api
    api.setFilterData({ ShipDate: dateRange('ShipDate', 'LASTDAYS', 3) })
    await flushPromises()
    expect(api.getFilterData().ShipDate).toEqual({ ...dateRange('ShipDate', 'LASTDAYS', 3), ranges: [{ operation: 'BT', value1: iso(2026, 10, 27), value2: iso(2026, 10, 29, 23, 59, 59, 999), exclude: false, keyField: 'ShipDate' }] })
    expect(JSON.stringify(api.getFilters(['ShipDate']))).toBe(JSON.stringify([{ filters: [{ path: 'ShipDate', operator: 'BT', value1: utcDate(2026, 10, 27), value2: utcDate(2026, 10, 29) }], and: false }]))
    api.setFilterData({ DeliveryDate: dateRange('DeliveryDate', 'TODAY'), ShipDate: dateRange('ShipDate', 'TO', iso(2024, 0, 5)) }, true)
    await flushPromises()
    const data = api.getFilterData()
    expect((data.DeliveryDate as { ranges: unknown[] }).ranges).toEqual([{ operation: 'EQ', value1: iso(2026, 10, 30), exclude: false, keyField: 'DeliveryDate' }])
    expect((data.ShipDate as { ranges: unknown[] }).ranges).toEqual([{ operation: 'LE', value1: iso(2024, 0, 5, 23, 59, 59, 999), exclude: false, keyField: 'ShipDate' }])
    api.setFilterData({ ShipDate: dateRange('ShipDate', 'NODATE') }, true)
    await flushPromises()
    expect(JSON.stringify(api.getFilters(['ShipDate']))).toBe(JSON.stringify([{ filters: [{ path: 'ShipDate', operator: 'EQ', value1: null }], and: false }]))
    // "Last 2 Weeks": the two weeks before the current one.
    api.setFilterData({ ShipDate: dateRange('ShipDate', 'LAST2WEEKS') }, true)
    await flushPromises()
    expect((api.getFilterData().ShipDate as { ranges: Array<{ value1: string }> }).ranges[0]!.value1).toBe(iso(2026, 10, 15))
    wrapper.unmount()
  })

  it('filters Edm.String calendar dates with yyyyMMdd and shifts Edm.DateTimeOffset values of a ControlConfiguration timezone', async () => {
    const wrapper = await bar({ model: serviceModel(datesMetadata, '/dates4/'), entitySet: 'Documents', useDateRangeType: true, controlConfiguration: [{ key: 'ChangedAt', timezone: 'America/New_York' }] })
    const api = wrapper.vm as unknown as Api
    const from = new Date(2024, 0, 1, 10, 0, 0)
    const to = new Date(2024, 0, 2, 12, 30, 0)
    api.setFilterData({ DocDate: dateRange('DocDate', 'DATERANGE', iso(2024, 0, 1), iso(2024, 0, 31)), ChangedAt: dateRange('ChangedAt', 'DATETIMERANGE', from.toISOString(), to.toISOString()) })
    await flushPromises()
    expect((api.getFilterData().DocDate as { ranges: unknown[] }).ranges).toEqual([{ operation: 'BT', value1: '20240101', value2: '20240131', exclude: false, keyField: 'DocDate' }])
    // SAPUI5 1.153: the instant plus the zone's UTC offset minus the local one (New York in January: -5 h).
    const shift = (date: Date) => new Date(date.getTime() + (-300 - date.getTimezoneOffset()) * 60000).toISOString()
    expect(JSON.stringify(api.getFilters(['DocDate', 'ChangedAt']))).toBe(JSON.stringify([{ filters: [
      { filters: [{ path: 'DocDate', operator: 'BT', value1: '20240101', value2: '20240131' }], and: false },
      { filters: [{ path: 'ChangedAt', operator: 'BT', value1: shift(from), value2: shift(to) }], and: false },
    ], and: true }]))
    wrapper.unmount()
  })

  it('formats, parses and validates fiscal and calendar periods (PeriodDateFormat, SAPUI5 1.153 reference)', async () => {
    const fiscal = createUi5PeriodDateFormat('IsFiscalYearPeriod', 'en')
    const calendar = createUi5PeriodDateFormat('IsCalendarYearMonth', 'en')
    expect([fiscal.pattern, calendar.pattern, createUi5PeriodDateFormat('IsFiscalYearPeriod', 'de').pattern, createUi5PeriodDateFormat('IsCalendarYearMonth', 'sv').pattern]).toEqual(['PPP/YYYY', 'MM/YYYY', 'PPP/YYYY', 'YYYY-MM'])
    expect([fiscal.format('2024001'), fiscal.format('2024012'), calendar.format('202401'), createUi5PeriodDateFormat('IsFiscalYear', 'en').format('2024')]).toEqual(['001/2024', '012/2024', '01/2024', '2024'])
    expect([fiscal.parse('1/2024'), fiscal.parse('001/2024'), fiscal.parse('13/2024'), calendar.parse('1/2024'), calendar.parse('01.2024')]).toEqual(['2024001', '2024001', '2024013', '202401', '202401'])
    expect([fiscal.validate('2024001'), fiscal.validate('2024'), calendar.validate('202413')]).toEqual([true, false, false])
    expect(fiscal.errorMessage()).toBe(`Use the fiscal period format 001/${new Date().getFullYear()}.`)
    expect(calendar.errorMessage()).toBe(`Use the date format 01/${new Date().getFullYear()}.`)

    const wrapper = await bar({ model: serviceModel(datesMetadata, '/dates5/'), entitySet: 'Documents' })
    const api = wrapper.vm as unknown as Api
    api.setFilterData({ FiscalPeriod: '2024003', YearMonth: '202405' })
    await flushPromises()
    const input = (name: string) => document.querySelector<HTMLInputElement>(`#sfb-filterItemControl_BASIC-${name} input`)!
    expect([input('FiscalPeriod').value, input('FiscalPeriod').placeholder, input('YearMonth').value]).toEqual(['003/2024', 'PPP/YYYY', '05/2024'])
    await wrapper.find('#sfb-filterItemControl_BASIC-FiscalPeriod input').setValue('7/2025')
    await wrapper.find('#sfb-filterItemControl_BASIC-FiscalPeriod input').trigger('change')
    await flushPromises()
    expect(api.getFilterData()).toMatchObject({ FiscalPeriod: '2025007', YearMonth: '202405' })
    wrapper.unmount()
  })
})

it('keeps analytical key values out of filters and supplies the parameterized V4 URL', async () => {
  const edmx = `<edmx:Edmx Version="4.0" xmlns:edmx="http://docs.oasis-open.org/odata/ns/edmx"><edmx:DataServices>
    <Schema Namespace="Test" xmlns="http://docs.oasis-open.org/odata/ns/edm">
      <EntityType Name="Query">
        <Key><PropertyRef Name="P_Code"/></Key><Property Name="P_Code" Type="Edm.String" Nullable="false"/>
        <NavigationProperty Name="Results" Type="Collection(Test.Result)"/>
        <Annotation Term="com.sap.vocabularies.Common.v1.ResultContext" Bool="true"/>
      </EntityType>
      <EntityType Name="Result"><Key><PropertyRef Name="ID"/></Key><Property Name="ID" Type="Edm.String" Nullable="false"/></EntityType>
      <EntityContainer Name="Container"><EntitySet Name="Queries" EntityType="Test.Query"/></EntityContainer>
    </Schema>
  </edmx:DataServices></edmx:Edmx>`
  const wrapper = mount(Ui5SmartFilterBar, { props: {
    model: createODataV4Model({ serviceUrl: '/analytics/', fetch: async () => new Response(edmx) }),
    entitySet: 'Queries/Results',
    considerAnalyticalParameters: true,
  } })
  await flushPromises()
  expect(wrapper.vm.getAnalyticalParameters().map(field => field.fieldName)).toEqual(['$Parameter.P_Code'])
  expect(wrapper.vm.getParameterBindingPath()).toBe('')
  wrapper.vm.setFilterData({ '$Parameter.P_Code': 'O\'Neil' })
  expect(wrapper.vm.getParameterBindingPath()).toBe('/Queries(P_Code=%27O%27%27Neil%27)/Results')
  expect(wrapper.vm.getFilters(['$Parameter.P_Code'])).toEqual([])
  wrapper.unmount()
})
