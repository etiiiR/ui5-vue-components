import type { Ui5ColumnPublicApi } from '../../packages/ui5-vue/src/ui5Column'
import type { Ui5ResponsiveTablePublicApi } from '../../packages/ui5-vue/src/ui5ResponsiveTable'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import Ui5Column from '../../packages/ui5-vue/src/Ui5Column.vue'
import { getUi5ColumnMinScreenWidth, getUi5TableContextualWidth } from '../../packages/ui5-vue/src/ui5ColumnResponsive'
import Ui5GroupHeaderListItem from '../../packages/ui5-vue/src/Ui5GroupHeaderListItem.vue'
import Ui5Label from '../../packages/ui5-vue/src/Ui5Label.vue'
import { getUi5SapMMessage } from '../../packages/ui5-vue/src/ui5ObjectStatusLocale'
import Ui5ResponsiveTable from '../../packages/ui5-vue/src/Ui5ResponsiveTable.vue'
import { getUi5ResponsiveTableRoleDescription } from '../../packages/ui5-vue/src/ui5ResponsiveTableMessages'
import Ui5Toolbar from '../../packages/ui5-vue/src/Ui5Toolbar.vue'

describe('ui5ResponsiveTable', () => {
  it('combines sticky table column headers with the header toolbar', async () => {
    const wrapper = mount(Ui5ResponsiveTable, {
      attrs: { sticky: ['HeaderToolbar', 'ColumnHeaders'] },
      props: { rows: [{ id: 'one', product: 'Notebook' }], columns: [{ key: 'product', header: 'Product' }] },
      slots: { headerToolbar: () => h(Ui5Toolbar, null, { default: () => 'Products' }) },
    })
    expect(wrapper.classes()).toContain('sapMSticky5')
    expect(wrapper.get('.sapMListHdrTBar').classes()).toContain('sapMListHdr')
    const api = wrapper.vm as unknown as Ui5ResponsiveTablePublicApi
    api.setSticky(['ColumnHeaders'])
    await nextTick()
    expect(wrapper.classes()).toContain('sapMSticky4')
    expect(wrapper.classes()).not.toContain('sapMSticky5')
    wrapper.unmount()
  })

  it('uses the SAP Responsive Table role description for the active UI5 locale', () => {
    const previousLanguage = document.documentElement.lang
    document.documentElement.lang = 'de-CH'
    const wrapper = mount(Ui5ResponsiveTable, {
      props: {
        rows: [{ id: 'A-1', name: 'Notebook' }],
        columns: [{ key: 'name', header: 'Product' }],
      },
    })

    expect(getUi5ResponsiveTableRoleDescription('en-US')).toBe('Responsive Table')
    expect(wrapper.get('table').attributes('aria-roledescription')).toBe('Responsive Tabelle')

    wrapper.unmount()
    document.documentElement.lang = previousLanguage
  })

  it('forwards ListBase ariaLabelledBy associations to the rendered table', () => {
    const wrapper = mount(Ui5ResponsiveTable, {
      props: {
        ariaLabelledBy: ['table-heading', 'table-context'],
        rows: [{ id: 'A-1', name: 'Notebook' }],
        columns: [{ key: 'name', header: 'Product' }],
      },
    })

    expect(wrapper.get('table').attributes('aria-labelledby')).toBe('table-heading table-context')
    wrapper.unmount()
  })

  it('validates minScreenWidth against the sap.m.Column size syntax', () => {
    expect(getUi5ColumnMinScreenWidth('Tablet')).toBe(600)
    expect(getUi5ColumnMinScreenWidth('40px')).toBe(40)
    expect(() => getUi5ColumnMinScreenWidth('600')).toThrow(/invalid CSS size/)
    expect(() => getUi5ColumnMinScreenWidth('42pt')).toThrow(/invalid CSS size/)
  })

  it('validates table contextualWidth separately from column minScreenWidth', () => {
    expect(getUi5TableContextualWidth(200)).toBe(200)
    expect(getUi5TableContextualWidth('200px')).toBe(200)
    expect(getUi5TableContextualWidth('Tablet')).toBe(600)
    expect(getUi5TableContextualWidth('AUTO')).toBe('auto')
    expect(getUi5TableContextualWidth('')).toBe('inherit')
    expect(() => getUi5TableContextualWidth('20rem')).toThrow(/contextualWidth/)
  })

  it('uses the SAP library base font size for generic em and rem pop-in breakpoints', () => {
    const previousFontSize = document.documentElement.style.fontSize
    document.documentElement.style.fontSize = '18px'
    try {
      const wrapper = mount(Ui5ResponsiveTable, {
        props: {
          rows: [{ id: 'A-1', name: 'Notebook', price: 956 }],
          columns: [
            { key: 'name', header: 'Product' },
            { key: 'price', header: 'Price', minScreenWidth: '40em', demandPopin: true },
          ],
          contextualWidth: 700,
        },
      })

      expect(wrapper.findAll('thead th[role="columnheader"]').map(column => column.text())).toEqual(['Product'])
      expect(wrapper.get('.sapMListTblSubRow').text()).toContain('956')
      wrapper.unmount()
    }
    finally {
      document.documentElement.style.fontSize = previousFontSize
    }
  })

  it.each(['Tablet', 'tablet', 'TABLET'])('resolves the SAP screen-size name %s without case sensitivity', (minScreenWidth) => {
    const wrapper = mount(Ui5ResponsiveTable, {
      props: {
        rows: [{ id: 'A-1', name: 'Notebook', price: 956 }],
        columns: [
          { key: 'name', header: 'Product' },
          { key: 'price', header: 'Price', minScreenWidth, demandPopin: true },
        ],
        contextualWidth: 599,
      },
    })

    expect(wrapper.findAll('thead th[role="columnheader"]').map(column => column.text())).toEqual(['Product'])
    expect(wrapper.get('.sapMListTblSubRow').text()).toContain('956')
    wrapper.unmount()
  })

  it('renders generic rows and columns with an overridable cell slot', async () => {
    const wrapper = mount(Ui5ResponsiveTable, {
      attrs: { class: 'w-full' },
      props: {
        rows: [{ id: 'A-1', name: 'Notebook', price: 956 }],
        columns: [
          { key: 'name', header: 'Product', width: '12rem' },
          { key: 'price', header: 'Price', hAlign: 'End' },
        ],
      },
      slots: {
        cell: ({ column, value }) => h('strong', `${column.header}: ${value}`),
      },
    })

    expect(wrapper.get('.sapMList').classes()).toContain('w-full')
    expect(wrapper.get('.sapMList').classes()).not.toContain('sapMTableSample')
    expect(wrapper.find('.sapMListHdrTBar').exists()).toBe(false)
    expect(wrapper.findAll('thead th[role="columnheader"]').map(column => column.text())).toEqual(['Product', 'Price'])
    expect(wrapper.findAll('tbody tr[role="row"]')[0]?.text()).toContain('Product: Notebook')
    expect(wrapper.findAll('tbody tr[role="row"]')[0]?.text()).toContain('Price: 956')
    expect(wrapper.findAll('thead th[role="columnheader"]')[1]?.find('.sapMColumnHeader').attributes('style')).toContain('justify-content: flex-end')
    expect(wrapper.findAll('tbody td[role="gridcell"]')[1]?.attributes('style')).toContain('text-align: right')
    await wrapper.setProps({ rows: [{ id: 'A-2', name: 'Updated', price: 1200 }] })
    expect(wrapper.get('#responsive-listItem-A-2').text()).toContain('Product: Updated')
  })

  it('renders slotted group headers as accessible table rows', () => {
    const columnWrapper = mount(Ui5Column)
    const column = columnWrapper.vm as unknown as Ui5ColumnPublicApi
    const clearLastValue = vi.spyOn(column, 'clearLastValue')
    column.setMergeDuplicates(true)
    column.setHeader({ getText: () => 'Product' })
    const wrapper = mount(Ui5ResponsiveTable, {
      props: { rows: [{ id: 'A-1', name: 'Notebook' }, { id: 'A-2', name: 'Notebook' }], columns: [{ key: 'name', column }] },
      slots: { groupHeader: ({ index }) => index === 1 ? [h(Ui5GroupHeaderListItem, { id: 'generic-table-group', title: 'Hardware', count: '12' })] : [] },
    })
    const groupHeader = wrapper.findComponent(Ui5GroupHeaderListItem).vm as unknown as {
      getTable: () => { isA: (name: string) => boolean } | undefined
      getList: () => { isA: (name: string) => boolean } | undefined
    }
    const row = wrapper.get('#generic-table-group')

    expect(row.element.tagName).toBe('TR')
    expect(row.attributes()).toMatchObject({ 'role': 'row', 'aria-roledescription': 'Group Row', 'aria-rowindex': '3' })
    expect(wrapper.get('#responsive-listItem-A-1').attributes('aria-rowindex')).toBe('2')
    expect(wrapper.get('#responsive-listItem-A-2').attributes('aria-rowindex')).toBe('4')
    expect(wrapper.get('#responsive-listItem-A-2 .sapMListTblCell').classes()).not.toContain('sapMListTblCellDup')
    expect(wrapper.get('.sapMListTbl').attributes('aria-rowcount')).toBe('4')
    expect(row.get('.sapMGHLICell').attributes('colspan')).toBe('1')
    expect(row.text()).toContain('Hardware (12)')
    expect(clearLastValue.mock.calls.length).toBeGreaterThanOrEqual(2)
    expect(groupHeader.getTable()?.isA('sap.m.Table')).toBe(true)
    expect(groupHeader.getList()?.isA('sap.m.ListBase')).toBe(true)
  })

  it('uses a table-row placeholder for invisible group headers', () => {
    const wrapper = mount(Ui5ResponsiveTable, {
      props: { rows: [{ id: 'A-1', name: 'Notebook' }], columns: [{ key: 'name', header: 'Product' }] },
      slots: { groupHeader: () => [h(Ui5GroupHeaderListItem, { id: 'hidden-table-group', title: 'Hardware', visible: false })] },
    })

    expect(wrapper.get('#sap-ui-invisible-hidden-table-group').element.tagName).toBe('TR')
    expect(wrapper.get('#responsive-listItem-A-1').attributes('aria-rowindex')).toBe('2')
  })

  it('renders visible sap.m.Column footer aggregations in a table footer row', async () => {
    const columnWrapper = mount(Ui5Column)
    const column = columnWrapper.vm as unknown as Ui5ColumnPublicApi
    column.setHeader({ getText: () => 'Amount' })

    const wrapper = mount(Ui5ResponsiveTable, {
      props: {
        rows: [{ id: 'A-1', amount: 42 }],
        columns: [{ key: 'amount', column }],
      },
      slots: {
        columnFooter: ({ value }) => h('strong', String(value)),
      },
    })

    expect(wrapper.find('tfoot').exists()).toBe(false)
    column.setFooter({ getText: () => 'Total: 42' })
    await wrapper.vm.$nextTick()
    expect(wrapper.get('table').attributes('aria-rowcount')).toBe('3')
    expect(wrapper.get('tfoot.sapMTableTFoot tr.sapMListTblFooter').attributes('aria-rowindex')).toBe('3')
    expect(wrapper.get('tfoot [role="gridcell"] strong').text()).toBe('Total: 42')
    wrapper.unmount()
    columnWrapper.unmount()
  })

  it('renders header and footer slots declared on sap.m.Column', () => {
    const columnWrapper = mount(Ui5Column, {
      slots: {
        header: () => h('span', { class: 'column-header-slot' }, 'Custom amount'),
        footer: () => h('strong', { class: 'column-footer-slot' }, 'Grand total'),
      },
    })
    const column = columnWrapper.vm as unknown as Ui5ColumnPublicApi
    const wrapper = mount(Ui5ResponsiveTable, {
      props: {
        rows: [{ id: 'A-1', amount: 42 }],
        columns: [{ key: 'amount', column }],
      },
    })

    expect(wrapper.get('thead .column-header-slot').text()).toBe('Custom amount')
    expect(wrapper.get('tfoot .column-footer-slot').text()).toBe('Grand total')
    wrapper.unmount()
    columnWrapper.unmount()
  })

  it('applies SAP screen-size and demandPopin rules to generic columns', () => {
    const previousWidth = window.innerWidth
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 500 })
    try {
      const wrapper = mount(Ui5ResponsiveTable, {
        props: {
          rows: [{ id: 'A-1', idText: 'A-1', note: 'Priority shipment', internal: 'secret' }],
          columns: [
            { key: 'idText', header: 'ID' },
            { key: 'note', header: 'Note', minScreenWidth: 'Tablet', demandPopin: true, popinDisplay: 'WithoutHeader' },
            { key: 'internal', header: 'Internal', minScreenWidth: 'Tablet', visible: false },
          ],
        },
      })

      expect(wrapper.findAll('thead th[role="columnheader"]').map(column => column.text())).toEqual(['ID'])
      expect(wrapper.get('.sapMListTblSubRow').text()).toContain('Priority shipment')
      expect(wrapper.get('.sapMListTblSubRow').find('.sapMListTblSubCntHdr').exists()).toBe(false)
      expect(wrapper.text()).not.toContain('secret')
    }
    finally {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: previousWidth })
    }
  })

  it('forces the visible column with the smallest calculated minScreenWidth when all columns exceed the available width', () => {
    const wrapper = mount(Ui5ResponsiveTable, {
      props: {
        rows: [{ id: 'A-1', tablet: 'Tablet detail', phone: 'Phone detail' }],
        contextualWidth: 100,
        columns: [
          { key: 'tablet', header: 'Tablet', minScreenWidth: '600px', demandPopin: true },
          { key: 'phone', header: 'Phone', minScreenWidth: '400px', demandPopin: true },
        ],
      },
    })

    expect(wrapper.findAll('thead th[role="columnheader"]').map(column => column.text())).toEqual(['Phone'])
    expect(wrapper.get('.sapMListTblSubRow').text()).toContain('Tablet detail')
    expect(wrapper.get('.sapMListTblSubRow').text()).not.toContain('Phone detail')
    wrapper.unmount()
  })

  it('matches sap.m.Table fixedLayout inline styles for fixed, auto, and Strict values', async () => {
    const wrapper = mount(Ui5ResponsiveTable, {
      props: {
        rows: [{ id: 'A-1', value: 'Notebook' }],
        columns: [{ key: 'value', header: 'Product', width: '20rem' }],
      },
    })

    expect((wrapper.get('table').element as HTMLTableElement).getAttribute('style')).toBeNull()
    await wrapper.setProps({ fixedLayout: false })
    expect((wrapper.get('table').element as HTMLTableElement).style.tableLayout).toBe('auto')
    await wrapper.setProps({ fixedLayout: 'Strict' })
    expect((wrapper.get('table').element as HTMLTableElement).getAttribute('style')).toBeNull()
    expect(wrapper.findAll('thead .sapMListTblDummyCell')).toHaveLength(1)
    expect(wrapper.findAll('tbody tr.sapMListTblRow .sapMListTblDummyCell')).toHaveLength(1)
    wrapper.unmount()
  })

  it('adds a Strict placeholder column only when every rendered column has a fixed width', () => {
    for (const [width, expectsPlaceholder] of [
      ['20rem', true],
      ['auto', false],
      [undefined, false],
    ] as const) {
      const wrapper = mount(Ui5ResponsiveTable, {
        props: {
          rows: [{ id: 'A-1', value: 'Notebook' }],
          fixedLayout: 'Strict',
          columns: [{ key: 'value', header: 'Product', width }],
        },
      })

      expect(wrapper.find('thead .sapMListTblDummyCell').exists()).toBe(expectsPlaceholder)
      wrapper.unmount()
    }
  })

  it('renders the Strict fixed-layout placeholder before navigation cells when columns pop in', async () => {
    const wrapper = mount(Ui5ResponsiveTable, {
      props: {
        rows: [{ id: 'A-1', primary: 'Notebook', details: '16 GB' }],
        fixedLayout: 'Strict',
        contextualWidth: 300,
        columns: [
          { key: 'primary', header: 'Product', width: '20rem' },
          { key: 'details', header: 'Memory', width: '8rem', minScreenWidth: '600px', demandPopin: true },
        ],
      },
    })

    const headerCells = wrapper.find('thead tr').element.children
    expect(headerCells[2]?.classList.contains('sapMListTblDummyCell')).toBe(true)
    expect(headerCells[3]?.classList.contains('sapMListTblNavigatedCol')).toBe(true)
    expect(wrapper.get('.sapMListTblSubRowCell').attributes('colspan')).toBe('2')
    const rowCells = wrapper.find('tbody tr.sapMListTblRow').element.children
    expect(rowCells[2]?.classList.contains('sapMListTblDummyCell')).toBe(true)
    expect(rowCells[3]?.classList.contains('sapMListTblNavigatedCell')).toBe(true)
    await wrapper.setProps({ rows: [] })
    const emptyRowCells = wrapper.find('tbody tr.sapMLIB').element.children
    expect(emptyRowCells[1]?.getAttribute('colspan')).toBe('1')
    expect(emptyRowCells[2]?.getAttribute('role')).toBe('none')
    expect(emptyRowCells[3]?.getAttribute('role')).toBe('none')
    wrapper.unmount()
  })

  it('calculates auto pop-in breakpoints by SAP column importance without mutating column settings', async () => {
    const wrapper = mount(Ui5ResponsiveTable, {
      props: {
        contextualWidth: 300,
        autoPopinMode: true,
        rows: [{ id: 'A-1', high: 'Essential', medium: 'Useful', low: 'Optional' }],
        columns: [
          { key: 'low', header: 'Optional', importance: 'Low', width: '10rem' },
          { key: 'high', header: 'Essential', importance: 'High', width: '5rem' },
          { key: 'medium', header: 'Useful', importance: 'Medium', width: '10rem' },
        ],
      },
    })
    const api = wrapper.vm as unknown as Ui5ResponsiveTablePublicApi

    expect(api.getAutoPopinMode()).toBe(true)
    expect(wrapper.findAll('thead th[role="columnheader"]').map(column => column.text())).toEqual(['Essential', 'Useful'])
    expect(wrapper.get('.sapMListTblSubRow').text()).toContain('Optional')
    expect(wrapper.get('.sapMListTblSubRow').text()).not.toContain('Useful')
    expect(wrapper.findAll('thead th[role="columnheader"]').map(column => column.attributes('aria-colindex'))).toEqual(['1', '2'])
    expect(wrapper.get('.sapMListTblSubRowCell').attributes('colspan')).toBe('2')
    expect(wrapper.vm.$props.columns?.[0]).toEqual({ key: 'low', header: 'Optional', importance: 'Low', width: '10rem' })
    expect(() => api.setAutoPopinMode('true' as never)).toThrow(/autoPopinMode.*boolean/)
    api.setAutoPopinMode(false)
    expect(api.getAutoPopinMode()).toBe(false)
    await nextTick()
    expect(wrapper.findAll('thead th[role="columnheader"]').map(column => column.text())).toEqual(['Optional', 'Essential', 'Useful'])
    expect(wrapper.emitted('update:autoPopinMode')).toEqual([[false]])
    api.setAutoPopinMode(true)
    expect(api.getAutoPopinMode()).toBe(true)
    await nextTick()
    expect(wrapper.emitted('update:autoPopinMode')).toEqual([[false], [true]])
    wrapper.unmount()
  })

  it('uses sap.m.Table backgroundDesign default and maps each BackgroundDesign renderer class', async () => {
    const wrapper = mount(Ui5ResponsiveTable, {
      props: {
        rows: [{ id: 'A-1', value: 'Notebook' }],
        columns: [{ key: 'value', header: 'Product' }],
      },
    })

    expect(wrapper.get('.sapMListTblCnt').classes()).toContain('sapMListBGTranslucent')
    await wrapper.setProps({ backgroundDesign: 'Solid' })
    expect(wrapper.get('.sapMListTblCnt').classes()).toContain('sapMListBGSolid')
    await wrapper.setProps({ backgroundDesign: 'Transparent' })
    expect(wrapper.get('.sapMListTblCnt').classes()).toContain('sapMListBGTransparent')
    wrapper.unmount()
  })

  it('marks generic data rows for Horizon alternate row color styling only when enabled', async () => {
    const wrapper = mount(Ui5ResponsiveTable, {
      props: {
        rows: [
          { id: 'A-1', value: 'Notebook' },
          { id: 'A-2', value: 'Tablet' },
        ],
        columns: [{ key: 'value', header: 'Product' }],
      },
    })

    const rows = wrapper.findAll('tbody tr.sapMListTblRow')
    expect(rows).toHaveLength(2)
    expect(rows.every(row => !row.classes().includes('sapMListTblRowAlternate'))).toBe(true)

    await wrapper.setProps({ alternateRowColors: true })
    expect(wrapper.findAll('tbody tr.sapMListTblRow').every(row => row.classes().includes('sapMListTblRowAlternate'))).toBe(true)
    wrapper.unmount()
  })

  it('renders the sap.m.Table overlay accessibly and moves focus in and out like setShowOverlay', async () => {
    const wrapper = mount(Ui5ResponsiveTable, {
      props: {
        rows: [{ id: 'A-1', value: 'Notebook' }],
        columns: [{ key: 'value', header: 'Product' }],
      },
      attachTo: document.body,
    })
    const api = wrapper.vm as unknown as Ui5ResponsiveTablePublicApi
    const table = wrapper.get('table').element as HTMLTableElement
    table.focus()

    expect(api.getShowOverlay()).toBe(false)
    expect(() => api.setShowOverlay('true' as never)).toThrow(/showOverlay.*boolean/)
    api.setShowOverlay(true)
    expect(api.getShowOverlay()).toBe(true)
    await nextTick()
    const overlay = wrapper.get('.sapMTableOverlay')
    expect(overlay.attributes('role')).toBe('region')
    expect(overlay.attributes('tabindex')).toBe('0')
    const labelIds = overlay.attributes('aria-labelledby')?.split(' ') ?? []
    expect(labelIds.length).toBeGreaterThan(0)
    expect(labelIds.every(id => wrapper.find(`[id="${id}"]`).exists())).toBe(true)
    expect(document.activeElement).toBe(overlay.element)

    api.setShowOverlay(false)
    expect(api.getShowOverlay()).toBe(false)
    await nextTick()
    expect(wrapper.find('.sapMTableOverlay').exists()).toBe(false)
    expect(wrapper.get('table').element.contains(document.activeElement)).toBe(true)
    expect(wrapper.emitted('update:showOverlay')).toEqual([[true], [false]])
    api.setShowOverlay(false)
    expect(wrapper.emitted('update:showOverlay')).toHaveLength(2)
    wrapper.unmount()
  })

  it('exposes the pinned contextualWidth getter and fluent setter', async () => {
    const wrapper = mount(Ui5ResponsiveTable, {
      props: {
        rows: [{ id: 'A-1', first: 'Notebook', second: 'Acme' }],
        columns: [
          { key: 'first', header: 'Product' },
          { key: 'second', header: 'Supplier', minScreenWidth: '600px', demandPopin: true },
        ],
      },
    })
    const api = wrapper.vm as unknown as Ui5ResponsiveTablePublicApi

    expect(api.getContextualWidth()).toBe('Inherit')
    expect(wrapper.findAll('thead th[role="columnheader"]')).toHaveLength(2)
    expect(api.setContextualWidth(500).getContextualWidth()).toBe(500)
    await nextTick()
    expect(wrapper.findAll('thead th[role="columnheader"]')).toHaveLength(1)
    expect(wrapper.emitted('update:contextualWidth')).toEqual([[500]])

    api.setContextualWidth('invalid')
    api.setContextualWidth('')
    api.setContextualWidth(-1)
    expect(api.getContextualWidth()).toBe(500)
    expect(wrapper.emitted('update:contextualWidth')).toEqual([[500]])

    api.setContextualWidth('Tablet')
    expect(api.getContextualWidth()).toBe('Tablet')
    expect(wrapper.emitted('update:contextualWidth')).toEqual([[500], ['Tablet']])
    await wrapper.setProps({ contextualWidth: 'Desktop' })
    expect(api.getContextualWidth()).toBe('Desktop')
    wrapper.unmount()
  })

  it('maps inherited sap.m.ListBase width to the table root and exposes its property API', async () => {
    const wrapper = mount(Ui5ResponsiveTable, {
      props: {
        rows: [{ id: 'A-1', product: 'Notebook' }],
        columns: [{ key: 'product', header: 'Product' }],
      },
    })
    const api = wrapper.vm as unknown as Ui5ResponsiveTablePublicApi

    expect(api.getWidth()).toBe('100%')
    expect((wrapper.get('.sapMList.sapMListTblCnt').element as HTMLElement).style.width).toBe('100%')
    expect(api.setWidth('32rem').getWidth()).toBe('32rem')
    await nextTick()
    expect((wrapper.get('.sapMList.sapMListTblCnt').element as HTMLElement).style.width).toBe('32rem')
    expect(wrapper.emitted('update:width')).toEqual([['32rem']])
    expect(() => api.setWidth('42deg')).toThrow(/sap.ui.core.CSSSize.*width/)
    await wrapper.setProps({ width: '80vw' })
    expect(api.getWidth()).toBe('80vw')
    wrapper.unmount()
  })

  it('maps inherited sap.m.ListBase inset to the renderer class and property API', async () => {
    const wrapper = mount(Ui5ResponsiveTable, {
      props: {
        rows: [{ id: 'A-1', product: 'Notebook' }],
        columns: [{ key: 'product', header: 'Product' }],
      },
    })
    const api = wrapper.vm as unknown as Ui5ResponsiveTablePublicApi
    const root = wrapper.get('.sapMList.sapMListTblCnt')

    expect(api.getInset()).toBe(false)
    expect(root.classes()).not.toContain('sapMListInsetBG')
    expect(api.setInset(true).getInset()).toBe(true)
    await nextTick()
    expect(root.classes()).toContain('sapMListInsetBG')
    expect(wrapper.emitted('update:inset')).toEqual([[true]])
    expect(() => api.setInset('true' as never)).toThrow(/inset must be a boolean/)
    await wrapper.setProps({ inset: true })
    expect(api.getInset()).toBe(true)
    wrapper.unmount()
  })

  it('renders ListBase headerText and footerText with the pinned renderer semantics', async () => {
    const wrapper = mount(Ui5ResponsiveTable, {
      props: {
        headerText: 'Current products',
        headerLevel: 'H3',
        footerText: '5 products',
        rows: [{ id: 'A-1', product: 'Notebook' }],
        columns: [{ key: 'product', header: 'Product' }],
      },
    })
    const api = wrapper.vm as unknown as Ui5ResponsiveTablePublicApi

    expect(wrapper.get('.sapMListHdr[role="heading"]').text()).toBe('Current products')
    expect(wrapper.get('.sapMListHdr[role="heading"]').attributes('aria-level')).toBe('3')
    expect(wrapper.get('.sapMListFtr').element.tagName).toBe('FOOTER')
    expect(wrapper.get('.sapMListFtr').text()).toBe('5 products')
    expect(api.getHeaderLevel()).toBe('H3')
    expect(api.setHeaderText('Available').getHeaderText()).toBe('Available')
    expect(api.setFooterText('6 products').getFooterText()).toBe('6 products')
    expect(api.setHeaderLevel('H5').getHeaderLevel()).toBe('H5')
    await nextTick()
    expect(wrapper.get('.sapMListHdr[role="heading"]').text()).toBe('Available')
    expect(wrapper.get('.sapMListFtr').text()).toBe('6 products')
    expect(wrapper.get('.sapMListHdr[role="heading"]').attributes('aria-level')).toBe('5')
    expect(wrapper.emitted('update:headerText')).toEqual([['Available']])
    expect(wrapper.emitted('update:footerText')).toEqual([['6 products']])
    expect(wrapper.emitted('update:headerLevel')).toEqual([['H5']])

    await wrapper.setProps({ headerLevel: 'Auto' })
    expect(wrapper.get('.sapMListHdr[role="heading"]').attributes('aria-level')).toBeUndefined()
    await wrapper.setProps({ headerText: null, footerText: null })
    expect(wrapper.find('.sapMListHdr[role="heading"]').exists()).toBe(false)
    expect(wrapper.find('.sapMListFtr').exists()).toBe(false)
    wrapper.unmount()
  })

  it('renders localized ListBase noDataText and honors showNoData', async () => {
    const previousLanguage = document.documentElement.lang
    document.documentElement.lang = 'de-CH'
    const wrapper = mount(Ui5ResponsiveTable, {
      props: {
        rows: [],
        columns: [{ key: 'product', header: 'Product' }],
      },
    })
    const api = wrapper.vm as unknown as Ui5ResponsiveTablePublicApi

    expect(api.getShowNoData()).toBe(true)
    expect(api.getNoDataText()).toBe(getUi5SapMMessage('de-CH', 'LIST_NO_DATA'))
    expect(wrapper.get('tbody tr.sapMListTblRow').text()).toContain(api.getNoDataText())
    expect(api.setNoDataText('Nothing to show').getNoDataText()).toBe('Nothing to show')
    await nextTick()
    expect(wrapper.get('tbody tr.sapMListTblRow').text()).toContain('Nothing to show')
    expect(api.setShowNoData(false).getShowNoData()).toBe(false)
    await nextTick()
    expect(wrapper.find('tbody tr.sapMListTblRow').exists()).toBe(false)
    expect(wrapper.emitted('update:showNoData')).toEqual([[false]])
    expect(wrapper.emitted('update:noDataText')).toEqual([['Nothing to show']])

    wrapper.unmount()
    document.documentElement.lang = previousLanguage
  })

  it.each(['All', 'Inner', 'None', 'Between'] as const)('maps ListBase showSeparators=%s to the renderer class', async (value) => {
    const wrapper = mount(Ui5ResponsiveTable, {
      props: {
        showSeparators: value,
        rows: [{ id: 'A-1', product: 'Notebook' }],
        columns: [{ key: 'product', header: 'Product' }],
      },
    })
    const api = wrapper.vm as unknown as Ui5ResponsiveTablePublicApi
    const table = wrapper.get('table')

    expect(api.getShowSeparators()).toBe(value)
    expect(table.classes()).toContain(`sapMListShowSeparators${value}`)
    expect(() => api.setShowSeparators('Invalid' as never)).toThrow(/sap.m.ListSeparators/)
    api.setShowSeparators('None')
    await nextTick()
    expect(table.classes()).toContain('sapMListShowSeparatorsNone')
    expect(wrapper.emitted('update:showSeparators')).toEqual(value === 'None' ? undefined : [['None']])
    wrapper.unmount()
  })

  it.each(['Block', 'GridLarge', 'GridSmall'] as const)('maps sap.m.Table popinLayout %s to the renderer class', async (popinLayout) => {
    const wrapper = mount(Ui5ResponsiveTable, {
      props: {
        contextualWidth: 400,
        rows: [{ id: 'A-1', product: 'Notebook', supplier: 'Acme' }],
        columns: [
          { key: 'product', header: 'Product' },
          { key: 'supplier', header: 'Supplier', minScreenWidth: 'Tablet', demandPopin: true },
        ],
      },
    })

    const popin = wrapper.get('.sapMListTblSubCnt')
    expect(popin.classes()).toContain('sapMListTblSubCntBlock')
    await wrapper.setProps({ popinLayout })
    expect(popin.classes()).toContain(`sapMListTblSubCnt${popinLayout}`)
    wrapper.unmount()
  })

  it('uses contextualWidth instead of the viewport for generic column pop-in', async () => {
    const previousWidth = window.innerWidth
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 500 })
    try {
      const wrapper = mount(Ui5ResponsiveTable, {
        props: {
          rows: [{ id: 'A-1', name: 'Notebook', price: 956 }],
          columns: [
            { key: 'name', header: 'Product' },
            { key: 'price', header: 'Price', minScreenWidth: 'Large', demandPopin: true },
          ],
        },
      })

      expect(wrapper.findAll('thead th[role="columnheader"]').map(column => column.text())).toEqual(['Product'])
      expect(wrapper.find('.sapMListTblSubRow').text()).toContain('956')
      await wrapper.setProps({ contextualWidth: 'Desktop' })
      expect(wrapper.findAll('thead th[role="columnheader"]').map(column => column.text())).toEqual(['Product', 'Price'])
      expect(wrapper.find('.sapMListTblSubRow').exists()).toBe(false)
      wrapper.unmount()
    }
    finally {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: previousWidth })
    }
  })

  it('hides configured column priorities from pop-in and emits popinChanged', async () => {
    const wrapper = mount(Ui5ResponsiveTable, {
      props: {
        rows: [{ id: 'A-1', product: 'Notebook', supplier: 'Acme', price: 956 }],
        contextualWidth: 500,
        columns: [
          { key: 'product', header: 'Product' },
          { key: 'supplier', header: 'Supplier', minScreenWidth: 'Tablet', demandPopin: true, importance: 'Low' },
          { key: 'price', header: 'Price', minScreenWidth: 'Tablet', demandPopin: true, importance: 'High' },
        ],
      },
    })

    expect(wrapper.get('.sapMListTblSubRow').text()).toContain('Supplier')
    expect(wrapper.get('.sapMListTblSubRow').text()).toContain('Price')
    await wrapper.setProps({ hiddenInPopin: ['Low'] })

    expect(wrapper.get('.sapMListTblSubRow').text()).not.toContain('Supplier')
    expect(wrapper.get('.sapMListTblSubRow').text()).toContain('Price')
    // The first event reports the initial layout, the last one the hidden Low column.
    expect(wrapper.emitted('popinChanged')?.at(-1)).toEqual([
      expect.objectContaining({
        hasPopin: true,
        visibleInPopin: [expect.objectContaining({ key: 'price' })],
        hiddenInPopin: [expect.objectContaining({ key: 'supplier' })],
      }),
    ])
    wrapper.unmount()
  })

  it('measures the table container when contextualWidth is Auto', async () => {
    const previousWidth = window.innerWidth
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1000 })
    vi.stubGlobal('ResizeObserver', class {
      callback: ResizeObserverCallback
      constructor(callback: ResizeObserverCallback) { this.callback = callback }
      observe(_target: Element) { this.callback([{ contentRect: { width: 500 } } as ResizeObserverEntry], this as unknown as ResizeObserver) }
      disconnect() {}
    })
    try {
      const wrapper = mount(Ui5ResponsiveTable, {
        props: {
          rows: [{ id: 'A-1', name: 'Notebook', price: 956 }],
          columns: [
            { key: 'name', header: 'Product' },
            { key: 'price', header: 'Price', minScreenWidth: 'Large', demandPopin: true },
          ],
          contextualWidth: 'Auto',
        },
      })
      await wrapper.vm.$nextTick()
      await wrapper.vm.$nextTick()

      expect(wrapper.findAll('thead th[role="columnheader"]').map(column => column.text())).toEqual(['Product'])
      expect(wrapper.get('.sapMListTblSubRow').text()).toContain('956')
      wrapper.unmount()
    }
    finally {
      vi.unstubAllGlobals()
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: previousWidth })
    }
  })

  it('uses sap.m.Column API instances for responsive table headers and layout', async () => {
    const columnWrapper = mount(Ui5Column)
    const column = columnWrapper.vm as unknown as Ui5ColumnPublicApi
    column.setHeader({
      getText: () => 'Product name',
      getVisible: () => true,
      getAccessibilityInfo: () => ({ description: 'Product name' }),
    })
      .setWidth('12rem')
      .setHAlign('End')
      .setMinScreenWidth('Tablet')
      .setDemandPopin(true)
      .setPopinDisplay('Inline')
      .setImportance('Low')
      .setStyleClass('text-red-500 custom-column-style')
      .setSortIndicator('Ascending')

    const previousWidth = window.innerWidth
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 500 })
    try {
      const wrapper = mount(Ui5ResponsiveTable, {
        attachTo: document.body,
        props: {
          rows: [{ id: 'A-1', name: 'Notebook' }],
          contextualWidth: 'Phone',
          columns: [{ key: 'id', header: 'ID' }, { key: 'name', column }],
        },
      })

      expect(column.getTable()?.isA?.('sap.m.Table')).toBe(true)
      expect(column.getInitialOrder()).toBe(1)
      expect(wrapper.findAll('thead th[role="columnheader"]').map(header => header.text())).toEqual(['ID'])
      expect(wrapper.get('.sapMListTblSubCntRow').classes()).toContain('sapMListTblSubCntRowInline')
      expect(wrapper.get('.sapMListTblSubCntRow').classes()).toEqual(expect.arrayContaining(['text-red-500', 'custom-column-style']))
      expect(wrapper.get('.sapMListTblSubCntHdr').text()).toBe('Product name')
      expect(wrapper.get('.sapMListTblSubCntVal').text()).toBe('Notebook')

      await wrapper.setProps({ contextualWidth: 'Tablet' })
      column.setMinScreenWidth('400px')
      await wrapper.vm.$nextTick()
      expect(wrapper.findAll('thead th[role="columnheader"]').map(header => header.text())).toEqual(['ID', 'Product name'])
      column.setMinScreenWidth('Tablet')
      expect(column.isHidden()).toBe(false)
      await wrapper.setProps({ contextualWidth: 'Phone' })
      expect(column.isHidden()).toBe(true)
      await wrapper.setProps({ contextualWidth: 'Desktop' })
      expect(column.isHidden()).toBe(false)
      column.setMinScreenWidth('400px')
      await wrapper.vm.$nextTick()
      const columnHeader = wrapper.findAll('thead th[role="columnheader"]')[1]!
      ;(columnHeader.element as HTMLElement).focus()
      await wrapper.vm.$nextTick()
      const focusAnnouncementId = columnHeader.attributes('aria-labelledby')
      expect(focusAnnouncementId).toBeTruthy()
      expect(wrapper.get(`#${focusAnnouncementId}`).text()).toBe('Product name')
      const nestedButton = document.createElement('button')
      columnHeader.element.append(nestedButton)
      nestedButton.focus()
      expect(columnHeader.attributes('aria-labelledby')).toBe(focusAnnouncementId)
      nestedButton.blur()
      await wrapper.vm.$nextTick()
      expect(columnHeader.attributes('aria-labelledby')).toBeUndefined()
      expect(wrapper.find(`#${focusAnnouncementId}`).exists()).toBe(false)
      nestedButton.remove()
      expect(wrapper.findAll('thead th[role="columnheader"]')[1]?.attributes('style')).toContain('width: 12rem')
      expect(wrapper.findAll('thead th[role="columnheader"]')[1]?.get('.sapMColumnHeader').attributes('style')).toContain('justify-content: flex-end')
      expect(wrapper.findAll('thead th[role="columnheader"]')[1]?.classes()).toContain('text-red-500')
      expect(wrapper.findAll('thead th[role="columnheader"]')[1]?.attributes('aria-sort')).toBe('ascending')
      expect(wrapper.findAll('tbody td[role="gridcell"]')[1]?.classes()).toContain('custom-column-style')
      column.setStyleClass('text-blue-500')
      column.setSortIndicator('Descending')
      expect(wrapper.findAll('thead th[role="columnheader"]')[1]?.attributes('aria-sort')).toBe('descending')
      await wrapper.vm.$nextTick()
      expect(wrapper.findAll('thead th[role="columnheader"]')[1]?.classes()).toContain('text-blue-500')
      expect(wrapper.findAll('thead th[role="columnheader"]')[1]?.classes()).not.toContain('text-red-500')
      expect(wrapper.findAll('thead th[role="columnheader"]')[1]?.attributes('aria-sort')).toBe('descending')
      column.setSortIndicator('None')
      expect(wrapper.findAll('thead th[role="columnheader"]')[1]?.attributes('aria-sort')).toBe('none')
      await wrapper.vm.$nextTick()
      expect(wrapper.findAll('thead th[role="columnheader"]')[1]?.attributes('aria-sort')).toBe('none')

      column.setVisible(false)
      await wrapper.vm.$nextTick()
      expect(wrapper.findAll('thead th[role="columnheader"]').map(header => header.text())).toEqual(['ID'])
      expect(wrapper.find('.sapMListTblSubRow').exists()).toBe(false)
      wrapper.unmount()
      expect(column.getTable()).toBeUndefined()
    }
    finally {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: previousWidth })
      columnWrapper.unmount()
    }
  })

  it('opens a sap.m.Column header menu and exposes its popup type', async () => {
    const menu = {
      getId: () => 'product-header-menu',
      getAriaHasPopupType: () => 'Menu',
      openBy: vi.fn(),
    }
    const columnWrapper = mount(Ui5Column)
    const column = columnWrapper.vm as unknown as Ui5ColumnPublicApi
    column.setHeader({ getText: () => 'Product' }).setHeaderMenu(menu)
    const wrapper = mount(Ui5ResponsiveTable, {
      props: {
        rows: [{ id: 'P-1', name: 'Notebook' }],
        columns: [{ key: 'name', column }],
      },
    })
    const header = wrapper.get('th[role="columnheader"]')

    expect(header.attributes('aria-haspopup')).toBe('menu')
    await header.trigger('click')
    expect(menu.openBy).toHaveBeenCalledWith(column)
    const contextMenuEvent = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
    header.element.dispatchEvent(contextMenuEvent)
    expect(contextMenuEvent.defaultPrevented).toBe(true)
    expect(menu.openBy).toHaveBeenCalledTimes(2)

    wrapper.unmount()
    columnWrapper.unmount()
  })

  it('merges duplicate Column cell values with the configured getter unless pop-in is active', async () => {
    const columnWrapper = mount(Ui5Column)
    const column = columnWrapper.vm as unknown as Ui5ColumnPublicApi
    const getValue = vi.fn(function (this: { label: string }, parameter?: string) {
      return parameter === 'label' ? this.label : undefined
    })
    column.setMergeDuplicates(true).setMergeFunctionName('getValue#label')

    const wrapper = mount(Ui5ResponsiveTable, {
      props: {
        rows: [
          { id: 'A-1', name: { label: 'Repeated', getValue } },
          { id: 'A-2', name: { label: 'Repeated', getValue } },
        ],
        columns: [{ key: 'name', column }],
        contextualWidth: 500,
      },
      slots: {
        cell: ({ value }) => h('span', value && typeof value === 'object' ? (value as { label: string }).label : String(value ?? '')),
      },
    })

    const duplicateCell = wrapper.get('#responsive-listItem-A-2').find('.sapMListTblCellDup')
    expect(duplicateCell.exists()).toBe(true)
    expect(duplicateCell.find('.sapMListTblCellDupCnt').text()).toBe('Repeated')
    expect(getValue).toHaveBeenCalledWith('label')
    expect(column.getLastValue()).toBe('Repeated')

    await wrapper.setProps({ columns: [
      { key: 'name', column },
      { key: 'note', header: 'Note', minScreenWidth: 'Tablet', demandPopin: true },
    ] })
    expect(wrapper.get('#responsive-listItem-A-2').find('.sapMListTblCellDup').exists()).toBe(false)
    wrapper.unmount()
    columnWrapper.unmount()
  })

  it('preserves the browser context menu when a Column has no header menu', () => {
    const columnWrapper = mount(Ui5Column)
    const column = columnWrapper.vm as unknown as Ui5ColumnPublicApi
    column.setHeader({ getText: () => 'Product' })
    const wrapper = mount(Ui5ResponsiveTable, {
      props: {
        rows: [{ id: 'P-1', name: 'Notebook' }],
        columns: [{ key: 'name', column }],
      },
    })
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
    wrapper.get('th[role="columnheader"]').element.dispatchEvent(event)

    expect(event.defaultPrevented).toBe(false)

    wrapper.unmount()
    columnWrapper.unmount()
  })

  it('describes required Column header Labels and follows their required state', async () => {
    const labelWrapper = mount(Ui5Label, { props: { text: 'Product', required: true } })
    const label = labelWrapper.vm as unknown as { getRequired: () => boolean, setRequired: (value: boolean) => unknown }
    const columnWrapper = mount(Ui5Column)
    const column = columnWrapper.vm as unknown as Ui5ColumnPublicApi
    column.setHeader(label)
    const wrapper = mount(Ui5ResponsiveTable, {
      props: {
        rows: [{ id: 'A-1', name: 'Notebook' }],
        columns: [{ key: 'name', column }],
      },
    })

    const header = wrapper.get('thead th[role="columnheader"]')
    const descriptionId = header.attributes('aria-describedby')
    expect(header.attributes('id')).toBe(column.getId())
    expect(descriptionId).toBeTruthy()
    expect(wrapper.get(`#${descriptionId}`).text()).toBe('Contains required content')

    label.setRequired(false)
    await wrapper.vm.$nextTick()
    expect(header.attributes('aria-describedby')).toBeUndefined()
    expect(wrapper.find(`#${descriptionId}`).exists()).toBe(false)

    wrapper.unmount()
    columnWrapper.unmount()
    labelWrapper.unmount()
  })

  it('renders the noData slot for an empty generic table', () => {
    const wrapper = mount(Ui5ResponsiveTable, {
      props: { rows: [], columns: [{ key: 'name', header: 'Name' }] },
      slots: { noData: () => 'No products found' },
    })

    expect(wrapper.get('td.sapMListTblCellNoData').text()).toBe('No products found')
  })
})
