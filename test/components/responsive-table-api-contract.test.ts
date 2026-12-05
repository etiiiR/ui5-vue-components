import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5ResponsiveTable from '../../packages/ui5-vue/src/Ui5ResponsiveTable.vue'

// Public methods documented for sap.m.Table and its parent sap.m.ListBase in the SAPUI5 1.153 api.json.
const tableMethods = ['addColumn', 'attachBeforeOpenContextMenu', 'attachPaste', 'attachPopinChanged', 'destroyColumns', 'detachBeforeOpenContextMenu', 'detachPaste', 'detachPopinChanged', 'focus', 'getAlternateRowColors', 'getAutoPopinMode', 'getBackgroundDesign', 'getColumns', 'getContextualWidth', 'getFixedLayout', 'getHiddenInPopin', 'getPopinLayout', 'getShowOverlay', 'indexOfColumn', 'insertColumn', 'removeAllColumns', 'removeColumn', 'setAlternateRowColors', 'setAutoPopinMode', 'setBackgroundDesign', 'setContextualWidth', 'setFixedLayout', 'setHiddenInPopin', 'setPopinLayout', 'setShowOverlay']
const listBaseMethods = ['addAriaLabelledBy', 'addItem', 'attachDelete', 'attachGrowingFinished', 'attachGrowingStarted', 'attachItemActionPress', 'attachItemPress', 'attachSelect', 'attachSelectionChange', 'attachSwipe', 'attachUpdateFinished', 'attachUpdateStarted', 'bindItems', 'destroyContextMenu', 'destroyHeaderToolbar', 'destroyInfoToolbar', 'destroyItems', 'destroyNoData', 'destroySwipeContent', 'detachDelete', 'detachGrowingFinished', 'detachGrowingStarted', 'detachItemActionPress', 'detachItemPress', 'detachSelect', 'detachSelectionChange', 'detachSwipe', 'detachUpdateFinished', 'detachUpdateStarted', 'getAriaLabelledBy', 'getContextMenu', 'getEnableBusyIndicator', 'getFooterText', 'getGrowing', 'getGrowingDirection', 'getGrowingInfo', 'getGrowingScrollToLoad', 'getGrowingThreshold', 'getGrowingTriggerText', 'getHeaderDesign', 'getHeaderLevel', 'getHeaderText', 'getHeaderToolbar', 'getIncludeItemInSelection', 'getInfoToolbar', 'getInset', 'getItemActionCount', 'getItems', 'getKeyboardMode', 'getMode', 'getModeAnimationOn', 'getMultiSelectMode', 'getNoData', 'getNoDataText', 'getRememberSelections', 'getSelectedContexts', 'getSelectedItem', 'getSelectedItems', 'getShowNoData', 'getShowSeparators', 'getShowUnread', 'getSticky', 'getSwipeContent', 'getSwipeDirection', 'getSwipedItem', 'getWidth', 'indexOfItem', 'insertItem', 'removeAllAriaLabelledBy', 'removeAllItems', 'removeAriaLabelledBy', 'removeItem', 'removeSelections', 'requestItems', 'scrollToIndex', 'selectAll', 'setContextMenu', 'setEnableBusyIndicator', 'setFooterText', 'setGrowing', 'setGrowingDirection', 'setGrowingScrollToLoad', 'setGrowingThreshold', 'setGrowingTriggerText', 'setHeaderDesign', 'setHeaderLevel', 'setHeaderText', 'setHeaderToolbar', 'setIncludeItemInSelection', 'setInfoToolbar', 'setInset', 'setItemActionCount', 'setKeyboardMode', 'setMode', 'setModeAnimationOn', 'setMultiSelectMode', 'setNoData', 'setNoDataText', 'setRememberSelections', 'setSelectedItem', 'setSelectedItemById', 'setShowNoData', 'setShowSeparators', 'setShowUnread', 'setSticky', 'setSwipeContent', 'setSwipeDirection', 'setWidth', 'swipeOut', 'unbindItems']

// Property values of a fresh sap.m.Table in the SAPUI5 1.153 runtime.
const runtimeDefaults: Record<string, unknown> = { inset: false, headerText: '', headerLevel: 'Auto', headerDesign: 'Standard', footerText: '', mode: 'None', width: '100%', includeItemInSelection: false, showUnread: false, noDataText: 'No data', showNoData: true, enableBusyIndicator: true, modeAnimationOn: true, showSeparators: 'All', swipeDirection: 'Both', growing: false, growingThreshold: 20, growingTriggerText: '', growingScrollToLoad: false, growingDirection: 'Downwards', rememberSelections: true, keyboardMode: 'Navigation', multiSelectMode: 'Default', itemActionCount: -1, backgroundDesign: 'Translucent', fixedLayout: true, showOverlay: false, alternateRowColors: false, popinLayout: 'Block', contextualWidth: 'Inherit', autoPopinMode: false }

const rows = [{ id: 'A-1', name: 'Notebook', price: 956 }, { id: 'A-2', name: 'Monitor', price: 230 }]
const columns = [{ key: 'name', header: 'Name' }, { key: 'price', header: 'Price', hAlign: 'End' as const }]

describe('sap.m.Table API contract (Ui5ResponsiveTable on Ui5ListBase)', () => {
  it('exposes every documented SAPUI5 1.153 sap.m.Table and sap.m.ListBase public method', () => {
    const api = mount(Ui5ResponsiveTable, { props: { rows, columns } }).vm as unknown as Record<string, unknown>
    expect([...tableMethods, ...listBaseMethods].filter(method => typeof api[method] !== 'function')).toEqual([])
  })

  it('reports the SAPUI5 1.153 runtime property values', () => {
    const api = mount(Ui5ResponsiveTable, { props: { rows, columns } }).vm as unknown as Record<string, () => unknown>
    const mismatches = Object.entries(runtimeDefaults).flatMap(([property, value]) => {
      const actual = api[`get${property[0]!.toUpperCase()}${property.slice(1)}`]!()
      return JSON.stringify(actual) === JSON.stringify(value) ? [] : [`${property}: ${JSON.stringify(actual)}`]
    })
    expect(mismatches).toEqual([])
  })

  it('inherits ListBase selection modes, events and fluent chaining with the table as source', async () => {
    const wrapper = mount(Ui5ResponsiveTable, { props: { rows, columns, mode: 'MultiSelect' } as never, attachTo: document.body })
    const api = wrapper.vm as unknown as Record<string, (...args: unknown[]) => unknown>
    expect(wrapper.findAll('tbody .sapMListTblSelCol .sapMLIBSelectM')).toHaveLength(2)
    expect(wrapper.find('thead .sapMListTblSelCol .sapMLIBSelectM').exists()).toBe(true)
    await wrapper.get('#responsive-listItem-A-2 .sapMListTblSelCol .sapMCbBg').trigger('click')
    const event = wrapper.emitted('selectionChange')?.at(-1)?.[0] as { getSource: () => unknown, getParameter: (name: string) => unknown }
    expect(event.getSource()).toBeDefined()
    expect((event.getSource() as { getMetadata: () => { getName: () => string } }).getMetadata().getName()).toBe('sap.m.Table')
    expect((api.setMode!('SingleSelectLeft') as { getMode: () => string }).getMode()).toBe('SingleSelectLeft')
    expect((api.setGrowing!(true) as { getGrowing: () => boolean }).getGrowing()).toBe(true)
    wrapper.unmount()
  })

  it('manages the columns aggregation and Table properties imperatively', async () => {
    const wrapper = mount(Ui5ResponsiveTable, { props: { rows, columns } })
    const api = wrapper.vm as unknown as Record<string, (...args: unknown[]) => unknown>
    api.insertColumn!({ key: 'id', header: 'ID' }, 0)
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('thead .sapMListTblHeaderCell').map(cell => cell.text())).toEqual(['ID', 'Name', 'Price'])
    expect(api.indexOfColumn!('price')).toBe(2)
    expect((api.removeColumn!('id') as { key: string }).key).toBe('id')
    api.setAlternateRowColors!(true)
    api.setPopinLayout!('GridSmall')
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('tr.sapMListTblRowAlternate')).toHaveLength(2)
    expect(api.getPopinLayout!()).toBe('GridSmall')
    expect(wrapper.emitted('update:columns')?.length).toBe(2)
  })

  it('fires paste with the clipboard text split into rows and cells', async () => {
    const wrapper = mount(Ui5ResponsiveTable, { props: { rows, columns } })
    const paste = new Event('paste', { bubbles: true, cancelable: true }) as ClipboardEvent
    Object.defineProperty(paste, 'clipboardData', { value: { getData: () => 'a\tb\r\nc\td\n' } })
    wrapper.get('table').element.dispatchEvent(paste)
    const event = wrapper.emitted('paste')?.[0]?.[0] as { getParameter: (name: string) => unknown }
    expect(event.getParameter('data')).toEqual([['a', 'b'], ['c', 'd']])
  })

  it('renders the ColumnListItemRenderer gridcell ARIA like SAPUI5 1.153 (MultiSelect with pop-in)', async () => {
    const popinColumns = [{ key: 'name', header: 'Name' }, { key: 'price', header: 'Price', minScreenWidth: 'Tablet', demandPopin: true }]
    const wrapper = mount(Ui5ResponsiveTable, { props: { rows, columns: popinColumns, mode: 'MultiSelect', contextualWidth: 500 } as never, attachTo: document.body })
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    const row = wrapper.get('tr#responsive-listItem-A-1')
    const cellAria = (selector: string) => {
      const cell = row.get(selector)
      return [cell.attributes('role'), cell.attributes('aria-colindex'), cell.attributes('aria-selected'), cell.attributes('tabindex')]
    }
    // Selection cell first (colindex 1), then the data cells, all focusable cells with tabindex -1 and aria-selected.
    expect(cellAria('#responsive-listItem-A-1-ModeCell.sapMListTblSelCol.sapMTblCellFocusable')).toEqual(['gridcell', '1', 'false', '-1'])
    expect(cellAria('td.sapMListTblCell')).toEqual(['gridcell', '2', 'false', '-1'])
    const subcont = wrapper.get('#responsive-listItem-A-1-subcont.sapMListTblSubCnt')
    expect([subcont.attributes('role'), subcont.attributes('aria-colindex'), subcont.attributes('aria-selected'), subcont.attributes('tabindex')]).toEqual(['gridcell', '3', 'false', '-1'])
    wrapper.unmount()
  })

  it('navigates rows and cells with the sap.m.Table keyboard model (arrows, Home/End, F7, Enter/F2)', async () => {
    const wrapper = mount(Ui5ResponsiveTable, { props: { rows, columns }, attachTo: document.body })
    await wrapper.vm.$nextTick()
    const press = async (key: string) => {
      document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, code: key, bubbles: true, cancelable: true }))
      await wrapper.vm.$nextTick()
    }
    const header = wrapper.get('thead tr').element as HTMLElement
    const [first, second] = wrapper.findAll('tbody tr.sapMListTblRow').map(row => row.element as HTMLElement)
    const cells = (row: HTMLElement) => [...row.querySelectorAll<HTMLElement>('.sapMTblCellFocusable')]
    first!.focus()
    await press('ArrowRight')
    expect(document.activeElement).toBe(cells(first!)[0])
    await press('ArrowRight')
    expect(document.activeElement).toBe(cells(first!)[1])
    // Up/Down keep the column, the header row is part of the grid.
    await press('ArrowDown')
    expect(document.activeElement).toBe(cells(second!)[1])
    await press('ArrowUp')
    await press('ArrowUp')
    expect(document.activeElement).toBe(cells(header)[1])
    await press('ArrowDown')
    // Home: first cell, again Home: the row; End: last cell, again End: the row.
    await press('Home')
    expect(document.activeElement).toBe(cells(first!)[0])
    await press('Home')
    expect(document.activeElement).toBe(first)
    await press('ArrowRight')
    await press('End')
    expect(document.activeElement).toBe(cells(first!).at(-1))
    await press('End')
    expect(document.activeElement).toBe(first)
    // On a row, End/Home jump to the last/first row.
    await press('End')
    expect(document.activeElement).toBe(second)
    await press('Home')
    expect(document.activeElement).toBe(header)
    // F7 switches between a cell and its row and restores the cell.
    second!.focus()
    await press('ArrowRight')
    await press('F7')
    expect(document.activeElement).toBe(second)
    await press('F7')
    expect(document.activeElement).toBe(cells(second!)[0])
    wrapper.unmount()
  })

  it('moves from a cell into its content with Enter/F2 and back with F2', async () => {
    const wrapper = mount(Ui5ResponsiveTable, {
      props: { rows, columns },
      slots: { cell: '<template #cell="{ value }"><button type="button" class="cell-button">{{ value }}</button></template>' },
      attachTo: document.body,
    })
    await wrapper.vm.$nextTick()
    const cell = wrapper.get('tbody tr.sapMListTblRow td.sapMTblCellFocusable').element as HTMLElement
    cell.focus()
    cell.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(cell.querySelector('.cell-button'))
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'F2', code: 'F2', bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(cell)
    wrapper.unmount()
  })

  it('pages the data-driven rows with growing like a bound sap.m.Table (More trigger with [ actual / total ])', async () => {
    const manyRows = Array.from({ length: 5 }, (_, index) => ({ id: `R-${index}`, name: `Notebook ${index}`, price: 900 + index }))
    const wrapper = mount(Ui5ResponsiveTable, { props: { rows: manyRows, columns, growing: true, growingThreshold: 2 } as never, attachTo: document.body })
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('tbody tr.sapMListTblRow')).toHaveLength(2)
    expect(wrapper.get('table').classes()).toContain('sapMListHasGrowing')
    const trigger = wrapper.get('[id$="-triggerList"].sapMGrowingList [id$="-trigger"][role="button"]')
    expect(trigger.get('.sapMSLITitle').text()).toBe('More')
    expect(trigger.get('.sapMGrowingListDescription').text()).toBe('[ 2 / 5 ]')
    await trigger.trigger('click')
    expect(wrapper.findAll('tbody tr.sapMListTblRow')).toHaveLength(4)
    expect(wrapper.get('.sapMGrowingListDescription').text()).toBe('[ 4 / 5 ]')
    expect(wrapper.emitted('growingFinished')?.at(-1)?.[0]).toMatchObject({ parameters: { actual: 4, total: 5 } })
    await wrapper.get('[id$="-trigger"]').trigger('click')
    expect(wrapper.findAll('tbody tr.sapMListTblRow')).toHaveLength(5)
    expect(wrapper.find('[id$="-triggerList"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('pins the column headers with sticky like SAPUI5 1.153 (sapMSticky sapMSticky4 on the table root)', async () => {
    const wrapper = mount(Ui5ResponsiveTable, { props: { rows, columns, sticky: ['ColumnHeaders'] } as never, attachTo: document.body })
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.sapMList').classes()).toEqual(expect.arrayContaining(['sapMSticky', 'sapMSticky4']))
    const api = wrapper.vm as unknown as { setSticky: (value: string[]) => unknown }
    api.setSticky([])
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.sapMList').classes()).not.toContain('sapMSticky')
    wrapper.unmount()
  })
})
