import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import Ui5ComboBox from '../../packages/ui5-vue/src/Ui5ComboBox.vue'
import Ui5GridTable from '../../packages/ui5-vue/src/Ui5GridTable.vue'
import { sapIconRegistry } from '../../packages/ui5-vue/src/ui5IconRegistry'
import Ui5Input from '../../packages/ui5-vue/src/Ui5Input.vue'
import Ui5MultiInput from '../../packages/ui5-vue/src/Ui5MultiInput.vue'
import BasicTableSample from '../../src/samples/BasicTableSample.vue'

function columnIndex(wrapper: ReturnType<typeof mount>, label: string, occurrence = 0) {
  const matches = wrapper.findAll('thead .sapUiTableHeaderDataCell').filter(header => header.text().trim() === label)
  return matches[occurrence]?.attributes('data-ui5-column-index')
}

describe('sap.ui.table Basic sample', () => {
  it('labels the table from the Products toolbar title like the OpenUI5 sample', async () => {
    const wrapper = mount(BasicTableSample)
    await nextTick()

    expect(wrapper.get('#basic-products-title').text()).toBe('Products')
    expect(wrapper.get('.sapUiTable').attributes('aria-labelledby')).toBe('basic-products-title')
    expect(wrapper.get('.sapUiTable').attributes('aria-label')).toBeUndefined()
  })

  it('binds the first Product Id input value from the JSON row model', async () => {
    const wrapper = mount(BasicTableSample)
    await nextTick()

    const input = wrapper.findComponent(Ui5Input)
    expect(input.props('modelValue')).toBe('HT-1000')
    expect((input.find('input').element as HTMLInputElement).value).toBe('HT-1000')
  })

  it('renders the Heavy Weight checkbox and SAP ComboBox in their own cells', async () => {
    const wrapper = mount(BasicTableSample)
    await nextTick()
    const checkboxColumn = columnIndex(wrapper, 'Heavy Weight')
    const supplierColumn = columnIndex(wrapper, 'Supplier')

    expect(checkboxColumn).toBeDefined()
    expect(supplierColumn).toBeDefined()
    expect(wrapper.find(`td[data-ui5-column-index="${checkboxColumn}"] .sapMCbBg`).exists()).toBe(true)
    expect(wrapper.find(`td[data-ui5-column-index="${supplierColumn}"] .sapMComboBox`).exists()).toBe(true)
    expect(wrapper.find(`td[data-ui5-column-index="${supplierColumn}"] [role="combobox"]`).exists()).toBe(true)
  })

  it('binds a selected supplier key back to the row model', async () => {
    const wrapper = mount(BasicTableSample)
    await nextTick()
    const combo = wrapper.findComponent(Ui5ComboBox)
    const table = wrapper.findComponent(Ui5GridTable)
    const firstRow = (table.vm as any).getDataRow(0)
    const nextSupplier = (combo.props('items') ?? []).find(item => item.key !== firstRow.SupplierName)
    const nextSupplierKey = nextSupplier?.key

    expect(nextSupplierKey).toBeDefined()
    if (nextSupplierKey == null) {
      throw new Error('Expected another supplier option')
    }
    ;(combo.vm as any).setSelectedKey(nextSupplierKey)
    await nextTick()

    expect(firstRow.SupplierName).toBe(nextSupplierKey)
    expect(combo.props('modelValue')).toBe(nextSupplier?.text)
  })

  it('renders Additional Categories with the SAP MultiInput and token suggestion flow', async () => {
    const wrapper = mount(BasicTableSample)
    await nextTick()
    const categoriesColumn = columnIndex(wrapper, 'Additional Categories')
    const field = wrapper.find(`td[data-ui5-column-index="${categoriesColumn}"] .sapMMultiInput`)

    expect(categoriesColumn).toBeDefined()
    expect(field.exists()).toBe(true)
    expect(field.find('.sapMTokenizer').exists()).toBe(true)
    expect(field.find('.sapMSlt').exists()).toBe(false)
    expect(field.find('.ui5-input-base-icon').exists()).toBe(false)
    expect(field.find('input.sapMInputBaseInner').attributes('aria-haspopup')).toBe('dialog')
  })

  it('binds added Additional Categories tokens back to the row model', async () => {
    const wrapper = mount(BasicTableSample)
    await nextTick()
    const field = wrapper.findComponent(Ui5MultiInput)
    const table = wrapper.findComponent(Ui5GridTable)
    const firstRow = (table.vm as any).getDataRow(0)
    const tokens = [{ key: 'electronics', text: 'Electronics' }]

    field.vm.$emit('update:tokens', tokens)
    await nextTick()

    expect(field.props('tokens')).toEqual(tokens)
    expect(firstRow.AdditionalCategoriesSelection).toEqual([{ Key: 'electronics', Name: 'Electronics' }])
  })

  it('maps SAP Basic token model fields back to the MultiInput token API', async () => {
    const wrapper = mount(BasicTableSample)
    await nextTick()
    const field = wrapper.findComponent(Ui5MultiInput)
    const table = wrapper.findComponent(Ui5GridTable)
    const firstRow = (table.vm as any).getDataRow(0)

    firstRow.AdditionalCategoriesSelection = [{ Key: 'accessories', Name: 'Accessories' }]
    await nextTick()

    expect(field.props('tokens')).toEqual([{ key: 'accessories', text: 'Accessories' }])
  })

  it('binds the Additional Categories input value and keeps SAP category suggestion keys empty', async () => {
    const wrapper = mount(BasicTableSample)
    await nextTick()
    const field = wrapper.findComponent(Ui5MultiInput)

    expect(field.props('value')).toBe('')
    expect(field.props('suggestionItems')).toEqual(expect.arrayContaining([
      expect.objectContaining({ key: '', text: expect.any(String) }),
    ]))

    field.vm.$emit('update:value', 'Electronics')
    await nextTick()
    expect(field.props('value')).toBe('Electronics')
  })

  it('renders Details as a transparent sap.m Button', async () => {
    const wrapper = mount(BasicTableSample)
    await nextTick()
    const detailsColumn = columnIndex(wrapper, 'Details')
    const button = wrapper.find(`td[data-ui5-column-index="${detailsColumn}"] > .sapUiTableCellInner > .sapMBtn`)

    expect(detailsColumn).toBeDefined()
    expect(button.exists()).toBe(true)
    expect(button.element.tagName).toBe('BUTTON')
    expect(button.classes()).toContain('sapMBtnBase')
    expect(button.find('.sapMBtnInner').classes()).toContain('sapMBtnTransparent')
    expect(button.find('.sapMBtnContent').text()).toBe('Show Details')
  })

  it('exposes the column headers as focusable click targets', async () => {
    const wrapper = mount(BasicTableSample, { attachTo: document.body })
    try {
      await nextTick()
      const productColumn = columnIndex(wrapper, 'Product Name')
      const header = wrapper.find(`th[data-ui5-column-index="${productColumn}"]`)

      expect(header.attributes('tabindex')).toBe('0')
      await header.trigger('click')
      expect(document.activeElement).toBe(header.element)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('uses the SAP table selector checkbox classes for select all', async () => {
    const wrapper = mount(BasicTableSample)
    await nextTick()
    const selectAll = wrapper.find('.sapUiTableHeaderSelector > .sapUiTableCheckBox')

    expect(selectAll.exists()).toBe(true)
    expect(selectAll.attributes('aria-label')).toBe('Select All')
    expect(selectAll.classes()).toContain('ui5-grid-table-select-all')
  })

  it('uses the SAP accept and decline glyphs for the icon Status column', async () => {
    const wrapper = mount(BasicTableSample)
    await nextTick()
    const iconStatusColumn = columnIndex(wrapper, 'Status', 1)
    const icon = wrapper.find(`td[data-ui5-column-index="${iconStatusColumn}"] .ui5-table-basic-status-icon`)

    expect(iconStatusColumn).toBeDefined()
    expect(icon.exists()).toBe(true)
    expect(icon.classes()).toContain('sapUiIcon')
    expect(icon.attributes('data-sap-ui-icon-content')).toBe(sapIconRegistry.accept.content)
    expect(icon.attributes('aria-label')).toBe('Available')
  })

  it('binds SAP Basic availability and ObjectStatus states from the source product data', async () => {
    const wrapper = mount(BasicTableSample)
    await nextTick()
    const statusColumn = columnIndex(wrapper, 'Status')
    const iconStatusColumn = columnIndex(wrapper, 'Status', 1)
    const rows = wrapper.findAll('.sapUiTableCtrl .sapUiTableContentRow')
    const outOfStockRow = rows[3]
    const discontinuedRow = rows[7]

    expect(statusColumn).toBeDefined()
    expect(iconStatusColumn).toBeDefined()
    expect(outOfStockRow?.find(`td[data-ui5-column-index="${statusColumn}"] .sapMObjStatus`).classes()).toContain('sapMObjStatusError')
    expect(outOfStockRow?.find(`td[data-ui5-column-index="${statusColumn}"] .sapMObjStatusText`).text()).toBe('Out of Stock')
    expect(discontinuedRow?.find(`td[data-ui5-column-index="${statusColumn}"] .sapMObjStatus`).classes()).toContain('sapMObjStatusError')
    expect(discontinuedRow?.find(`td[data-ui5-column-index="${statusColumn}"] .sapMObjStatusText`).text()).toBe('Discontinued')
    expect(outOfStockRow?.find(`td[data-ui5-column-index="${iconStatusColumn}"] .ui5-table-basic-status-icon`).attributes('data-sap-ui-icon-content')).toBe(sapIconRegistry.decline.content)
  })

  it('matches the SAP Basic extension toolbar and AI column action', async () => {
    const wrapper = mount(BasicTableSample)
    await nextTick()
    const productColumn = columnIndex(wrapper, 'Product Name')
    const productHeader = wrapper.find(`th[data-ui5-column-index="${productColumn}"]`)
    const toolbar = wrapper.find('.sapUiTableBefore .sapMOTB')

    expect(toolbar.exists()).toBe(true)
    expect(toolbar.text()).toBe('Products')
    expect(wrapper.findAll('.sapUiTableBefore .sapUiTableExt')).toHaveLength(1)
    expect(productHeader.find('.sapMPluginsColumnAIAction').exists()).toBe(true)
    expect(productHeader.find('.sapMLabel').text()).toBe('Product Name')
    expect((productHeader.element as HTMLElement).style.height).toBe('')
  })

  it('formats currency using the active SAP UI5 page locale', async () => {
    const wrapper = mount(BasicTableSample)
    await nextTick()
    const priceColumn = columnIndex(wrapper, 'Price')
    const priceCell = wrapper.find(`td[data-ui5-column-index="${priceColumn}"]`)
    const expectedParts = new Intl.NumberFormat(navigator.language, { style: 'currency', currency: 'EUR' }).formatToParts(956)
    const expectedAmount = expectedParts.filter(part => part.type !== 'currency' && part.type !== 'literal').map(part => part.value).join('')
    const expectedCurrency = expectedParts.find(part => part.type === 'currency')?.value

    expect(priceCell.find('.sapUiUfdCurrencyValue').text()).toBe(expectedAmount)
    expect(priceCell.find('.sapUiUfdCurrencyCurrency').text()).toBe(expectedCurrency)
  })

  it('keeps the Basic Price column left-aligned like the SAP sample', async () => {
    const wrapper = mount(BasicTableSample)
    await nextTick()
    const priceColumn = columnIndex(wrapper, 'Price')
    const priceHeader = wrapper.get(`th[data-ui5-column-index="${priceColumn}"]`)
    const priceCell = wrapper.get(`td[data-ui5-column-index="${priceColumn}"]`)

    expect(priceHeader.get('.sapUiTableCellInner').attributes('style') ?? '').toContain('justify-content: flex-start')
    expect(priceCell.classes()).toContain('sapUiTableCellBegin')
  })
})
