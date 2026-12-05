import type { Ui5InputBasePublicApi } from '../../packages/ui5-vue/src/ui5InputBase'
import type { Ui5ColumnMenuOpenEvent, Ui5TableCellContext, Ui5TableColumnApi, Ui5TableColumnManagedObjectEvent, Ui5TableColumnMoveEvent, Ui5TableDropEvent } from '../../packages/ui5-vue/src/ui5Table'
import { JsonModel } from '@ui5-vue/core/models/jsonModel'
import { provideUi5Models } from '@ui5-vue/core/ui5ModelContext'
import { createODataV2Model, createODataV4Model, ODataContext, useODataList } from '@ui5-vue/odata'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, reactive, shallowRef, toRaw } from 'vue'
import Ui5GridTable from '../../packages/ui5-vue/src/Ui5GridTable.vue'
import { getUi5GridTableMessages } from '../../packages/ui5-vue/src/ui5GridTableMessages'
import { ui5GridTableMetadata } from '../../packages/ui5-vue/src/ui5GridTableMetadata'
import Ui5Input from '../../packages/ui5-vue/src/Ui5Input.vue'
import Ui5TableColumn from '../../packages/ui5-vue/src/Ui5TableColumn.vue'
import { ui5TableColumnMetadata } from '../../packages/ui5-vue/src/ui5TableColumnMetadata'

const rows = [
  { ProductId: 'HT-1000', Name: 'Notebook Basic 15' },
  { ProductId: 'HT-1001', Name: 'Notebook Basic 17' },
]

describe('ui5GridTable', () => {
  it('exposes every public method in the pinned sap.ui.table.Table metadata', () => {
    const wrapper = mount(Ui5GridTable, { props: { rows } })
    const api = wrapper.vm as unknown as Record<string, unknown> & { getMetadata: () => typeof ui5GridTableMetadata }
    const missingPublicMethods = api.getMetadata().getAllPublicMethods().filter(name => typeof api[name] !== 'function')

    expect(missingPublicMethods).toEqual([])
    expect(api.getMetadata()).toBe(ui5GridTableMetadata)
    expect(api.getMetadata().getName()).toBe('sap.ui.table.Table')
    wrapper.unmount()
  })

  it('marks the table when no ancestor sets a density class, so the header selector matches the row selectors', async () => {
    const host = document.createElement('div')
    document.body.append(host)
    const wrapper = mount(Ui5GridTable, { attachTo: host, props: { rows, selectionMode: 'MultiToggle' } })
    await nextTick()

    expect(wrapper.classes()).toContain('ui5-grid-table-implicit-density')
    wrapper.unmount()

    host.classList.add('sapUiSizeCompact')
    const compact = mount(Ui5GridTable, { attachTo: host, props: { rows, selectionMode: 'MultiToggle' } })
    await nextTick()

    expect(compact.classes()).not.toContain('ui5-grid-table-implicit-density')
    compact.unmount()
    host.remove()
  })

  it('exposes the inherited ManagedObject destruction state', () => {
    const wrapper = mount(Ui5GridTable, { props: { rows } })
    const api = wrapper.vm as any

    expect(api.isDestroyed()).toBe(false)
    wrapper.unmount()
    expect(api.isDestroyed()).toBe(true)
  })

  it('clones the Vue table configuration into a new renderable instance', () => {
    const wrapper = mount(Ui5GridTable, { props: { id: 'products', rows, columnDefinitions: [{ property: 'Name', label: 'Name' }], title: 'Products' } })
    const api = wrapper.vm as any
    const cloned = api.clone('copy')
    const withoutChildren = api.clone('bare', undefined, { cloneChildren: false, cloneBindings: false })

    expect(cloned.type).toMatchObject({ __name: 'Ui5GridTable' })
    expect(cloned.props.id).toBe('products-copy')
    expect(cloned.props.rows).toEqual(rows)
    expect(cloned.props.columnDefinitions).toMatchObject([{ property: 'Name', label: 'Name' }])
    expect(cloned.props.title).toBe('Products')
    expect(withoutChildren.props.id).toBe('products-bare')
    expect(withoutChildren.props.columnDefinitions).toEqual([])
    expect(withoutChildren.props.title).toBeNull()
    expect(withoutChildren.children).toBeNull()
    wrapper.unmount()
  })

  it('destroys the mounted table through its inherited ManagedObject API', async () => {
    const wrapper = mount(Ui5GridTable, { attachTo: document.body, props: { rows } })
    const api = wrapper.vm as any
    const root = api.getDomRef() as HTMLElement

    expect(api.isDestroyed()).toBe(false)
    api.destroy()
    await nextTick()
    expect(api.isDestroyed()).toBe(true)
    expect(root.isConnected).toBe(false)
    expect(api.getDomRef()).toBeNull()
    api.destroy()
    wrapper.unmount()
  })

  it('places a mounted table in a DOM target using Control placement positions', async () => {
    const target = document.createElement('div')
    const first = document.createElement('span')
    const last = document.createElement('span')
    target.append(first, last)
    document.body.appendChild(target)
    const wrapper = mount(Ui5GridTable, { props: { rows } })
    const api = wrapper.vm as any
    const root = api.getDomRef()

    expect(api.placeAt(target, 'first').getId()).toBe(api.getId())
    await nextTick()
    expect(target.children[0]).toBe(root)
    api.setTitle('Placed table')
    await nextTick()
    expect(root.parentElement).toBe(target)

    api.placeAt(target, 1)
    await nextTick()
    expect([...target.children]).toEqual([first, root, last])

    api.placeAt(target, 'only')
    await nextTick()
    expect([...target.children]).toEqual([root])

    wrapper.unmount()
    expect(target.children).toHaveLength(0)
    target.remove()
  })

  it('bubbles generic managed events through the parent and honors cancelBubble', () => {
    const parentFireEvent = vi.fn(() => false)
    const parentApi = {
      getMetadata: () => ({ getName: () => 'sap.m.FlexBox' }),
      fireEvent: parentFireEvent,
    }
    const Parent = defineComponent({
      setup(_, { expose }) {
        expose(parentApi)
        return () => h(Ui5GridTable, { rows })
      },
    })
    const wrapper = mount(Parent)
    const table = wrapper.getComponent(Ui5GridTable).vm as any
    const parameters = { value: 'from-table' }

    expect(table.fireEvent('bubbledEvent', parameters, true, true)).toBe(false)
    expect(parentFireEvent).toHaveBeenCalledWith('bubbledEvent', expect.objectContaining({ value: 'from-table', id: table.getId() }), true, true)

    parentFireEvent.mockClear()
    table.attachEvent('stoppedEvent', (event: { cancelBubble: () => void }) => event.cancelBubble())
    table.fireEvent('stoppedEvent', {}, false, true)
    expect(parentFireEvent).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('preserves the original event source across Vue-managed parent bubbling', () => {
    const parentBubbleEvent = vi.fn((_eventId: string, event: { getSource: () => { getId: () => string }, preventDefault: () => void }) => event.preventDefault())
    const parentApi = {
      getMetadata: () => ({ getName: () => 'sap.m.FlexBox' }),
      bubbleEvent: parentBubbleEvent,
    }
    const Parent = defineComponent({
      setup(_, { expose }) {
        expose(parentApi)
        return () => h(Ui5GridTable, { rows })
      },
    })
    const wrapper = mount(Parent)
    const table = wrapper.getComponent(Ui5GridTable).vm as any

    expect(table.fireEvent('bubbledEvent', {}, true, true)).toBe(false)
    expect(parentBubbleEvent.mock.calls[0]?.[1].getSource().getId()).toBe(table.getId())

    parentBubbleEvent.mockClear()
    table.attachEvent('stoppedEvent', (event: { cancelBubble: () => void }) => event.cancelBubble())
    table.fireEvent('stoppedEvent', {}, false, true)
    expect(parentBubbleEvent).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('returns its managed Vue parent from the inherited getParent API', () => {
    const parentApi = { getMetadata: () => ({ getName: () => 'sap.m.FlexBox' }) }
    const Parent = defineComponent({
      setup(_, { expose }) {
        expose(parentApi)
        return () => h(Ui5GridTable, { rows })
      },
    })
    const wrapper = mount(Parent)
    const table = wrapper.getComponent(Ui5GridTable).vm as any

    expect(table.getParent()).toBe(parentApi)
    wrapper.unmount()
  })

  it('inherits the Control visible property and reactive visibility API', async () => {
    const wrapper = mount(Ui5GridTable, { props: { rows, visible: false } })
    const api = wrapper.vm as any

    expect(api.getVisible()).toBe(false)
    expect(wrapper.element.style.display).toBe('none')

    await wrapper.setProps({ visible: true })
    await nextTick()
    expect(api.getVisible()).toBe(true)
    expect(wrapper.element.style.display).toBe('')

    api.setVisible(false)
    await nextTick()
    expect(api.getVisible()).toBe(false)
    expect(wrapper.element.style.display).toBe('none')
    expect(wrapper.emitted('update:visible')).toEqual([[false]])

    api.setVisible(true)
    await nextTick()
    expect(api.getVisible()).toBe(true)
    expect(wrapper.element.style.display).toBe('')
    expect(wrapper.emitted('update:visible')).toEqual([[false], [true]])
    wrapper.unmount()
  })

  it('validates inherited visible boolean values like OpenUI5', () => {
    const wrapper = mount(Ui5GridTable, { props: { rows } })
    const api = wrapper.vm as any
    const error = `"false" is of type string, expected boolean for property "visible" of Element sap.ui.table.Table#${api.getId()}`

    expect(() => api.setVisible('false')).toThrow(error)
    expect(() => api.setProperty('visible', 'false')).toThrow(error)
    expect(api.getVisible()).toBe(true)
    expect(wrapper.emitted('update:visible')).toBeUndefined()
    expect(api.setProperty('visible', false).getVisible()).toBe(false)
    expect(api.setProperty('visible', null).getVisible()).toBe(true)
    expect(wrapper.emitted('update:visible')).toEqual([[false], [true]])
    wrapper.unmount()
  })

  it('validates generic Table metadata types and rejects unknown properties', () => {
    const wrapper = mount(Ui5GridTable, { props: { rows } })
    const api = wrapper.vm as any
    const booleanError = `"false" is of type string, expected boolean for property "showNoData" of Element sap.ui.table.Table#${api.getId()}`

    expect(api.getRowHeight()).toBe(0)
    expect(api.getColumnHeaderHeight()).toBe(0)
    expect(api.getProperty('rowHeight')).toBe(0)
    expect(api.getProperty('columnHeaderHeight')).toBe(0)
    expect(api.getShowNoData()).toBe(true)
    expect(() => api.setProperty('showNoData', 'false')).toThrow(booleanError)
    expect(api.setProperty('showNoData', false).getShowNoData()).toBe(false)
    expect(api.setProperty('showNoData', null).getShowNoData()).toBe(true)
    expect(wrapper.emitted('update:showNoData')).toEqual([[false], [true]])

    expect(() => api.setProperty('rowHeight', '24')).toThrow(`"24" is of type string, expected int for property "rowHeight" of Element sap.ui.table.Table#${api.getId()}`)
    expect(api.setProperty('rowHeight', 24).getRowHeight()).toBe(24)
    expect(api.setProperty('rowHeight', null).getRowHeight()).toBe(0)
    expect(() => api.setProperty('width', 'largest')).toThrow(`"largest" is of type string, expected sap.ui.core.CSSSize for property "width" of Element sap.ui.table.Table#${api.getId()}`)
    expect(api.setProperty('width', '640px').getWidth()).toBe('640px')
    expect(api.setProperty('width', null).getWidth()).toBe('auto')
    expect(() => api.setProperty('selectionBehavior', 'Middle')).toThrow(`"Middle" is of type string, expected sap.ui.table.SelectionBehavior for property "selectionBehavior" of Element sap.ui.table.Table#${api.getId()}`)
    expect(api.setProperty('selectionBehavior', 'RowOnly').getSelectionBehavior()).toBe('RowOnly')
    expect(() => api.setProperty('unknownTableProperty', true)).toThrow(`Property "unknownTableProperty" does not exist in Element sap.ui.table.Table#${api.getId()}`)
    wrapper.unmount()
  })

  it('validates the inherited BusyIndicatorSize enum and default', () => {
    const wrapper = mount(Ui5GridTable, { props: { rows } })
    const api = wrapper.vm as any
    const error = `"Tiny" is of type string, expected sap.ui.core.BusyIndicatorSize for property "busyIndicatorSize" of Element sap.ui.table.Table#${api.getId()}`

    expect(() => api.setBusyIndicatorSize('Tiny')).toThrow(error)
    expect(() => api.setProperty('busyIndicatorSize', 'Tiny')).toThrow(error)
    expect(api.getBusyIndicatorSize()).toBe('Medium')
    expect(wrapper.emitted('update:busyIndicatorSize')).toBeUndefined()
    expect(api.setBusyIndicatorSize(null).getBusyIndicatorSize()).toBe('Medium')
    expect(wrapper.emitted('update:busyIndicatorSize')).toEqual([['Medium']])
    expect(api.setProperty('busyIndicatorSize', 'Auto').getBusyIndicatorSize()).toBe('Auto')
    expect(wrapper.emitted('update:busyIndicatorSize')).toEqual([['Medium'], ['Auto']])
    wrapper.unmount()
  })

  it('matches the inherited Control blocked state with a single focusable block layer', async () => {
    const wrapper = mount(Ui5GridTable, { attachTo: document.body, props: { rows, blocked: true } })
    const api = wrapper.vm as any
    const root = wrapper.element as HTMLElement
    const blockLayer = root.querySelector<HTMLElement>('.sapUiBlockLayer')!

    expect(api.getBlocked()).toBe(true)
    expect(blockLayer.id).toBe(`${root.id}-blockedLayer`)
    expect(blockLayer.getAttribute('tabindex')).toBe('0')
    expect([...root.children].filter(child => child !== blockLayer).every(child => (child as HTMLElement).inert)).toBe(true)

    const tableSentinel = root.querySelector<HTMLElement>('.sapUiTableOuterBefore')!
    const interaction = new MouseEvent('click', { bubbles: true, cancelable: true })
    tableSentinel.dispatchEvent(interaction)
    expect(interaction.defaultPrevented).toBe(true)

    root.focus()
    expect(document.activeElement).toBe(blockLayer)
    const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
    blockLayer.dispatchEvent(tab)
    expect(tab.defaultPrevented).toBe(false)
    const arrow = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })
    blockLayer.dispatchEvent(arrow)
    expect(arrow.defaultPrevented).toBe(true)
    await nextTick()
    await nextTick()
    expect(document.activeElement).toBe(blockLayer)
    expect([...root.children].filter(child => child !== blockLayer).every(child => (child as HTMLElement).inert)).toBe(true)

    api.setBlocked(false)
    await nextTick()
    expect(api.getBlocked()).toBe(false)
    expect(root.querySelector('.sapUiBlockLayer')).toBeNull()
    expect([...root.children].every(child => !(child as HTMLElement).inert)).toBe(true)
    expect(wrapper.emitted('update:blocked')).toEqual([[false]])

    await wrapper.setProps({ blocked: false })
    await wrapper.setProps({ blocked: true })
    await nextTick()
    expect(api.getBlocked()).toBe(true)
    expect(root.querySelector('.sapUiBlockLayer')).not.toBeNull()
    wrapper.unmount()
  })

  it('does not enter action mode from a row selector without interactive content', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows, selectionMode: 'MultiToggle', columnDefinitions: [{ property: 'Name', label: 'Name' }] },
    })
    await nextTick()

    const rowSelector = (index: number) => wrapper.get(`.sapUiTableRowSelectionCell[data-ui5-row-index="${index}"]`).element as HTMLElement
    const firstSelector = rowSelector(0)
    firstSelector.focus()

    const navigationTab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
    firstSelector.dispatchEvent(navigationTab)
    expect(navigationTab.defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(wrapper.get('.sapUiTableCtrlAfter').element)

    firstSelector.focus()
    const enterActionMode = new KeyboardEvent('keydown', { key: 'F2', bubbles: true, cancelable: true })
    firstSelector.dispatchEvent(enterActionMode)
    expect(enterActionMode.defaultPrevented).toBe(true)

    const actionModeTab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
    firstSelector.dispatchEvent(actionModeTab)
    await nextTick()
    expect(actionModeTab.defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(wrapper.get('.sapUiTableCtrlAfter').element)

    wrapper.unmount()
  })

  it('follows the action mode tab sequence through row selectors and cell controls', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows, selectionMode: 'MultiToggle' },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Name' }, {
          default: ({ row }: { row: typeof rows[number] }) => h('input', { value: row.Name }),
        }),
      },
    })
    await nextTick()

    const cell = wrapper.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="0"]').element as HTMLElement
    cell.focus()
    const enterActionMode = new KeyboardEvent('keydown', { key: 'F2', bubbles: true, cancelable: true })
    cell.dispatchEvent(enterActionMode)
    expect(enterActionMode.defaultPrevented).toBe(true)
    expect(document.activeElement?.tagName).toBe('INPUT')

    const rowSelector = wrapper.get('.sapUiTableRowSelectionCell[data-ui5-row-index="0"]').element as HTMLElement
    rowSelector.focus()
    const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
    rowSelector.dispatchEvent(tab)

    expect(tab.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(wrapper.get('.sapUiTableDataCell[data-ui5-row-index="0"] input').element)

    const shiftTab = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true })
    document.activeElement?.dispatchEvent(shiftTab)
    expect(shiftTab.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(rowSelector)
    wrapper.unmount()
  })

  it('supports inherited field groups and validates when focus leaves the table', async () => {
    const wrapper = mount(Ui5GridTable, { props: { rows, fieldGroupIds: ['shared', 'table'] } })
    const api = wrapper.vm as any
    const root = wrapper.element as HTMLElement

    expect(api.getFieldGroupIds()).toEqual(['shared', 'table'])
    expect(root.dataset.ui5FieldGroupIds).toBe('shared,table')
    expect(api.checkFieldGroupIds()).toBe(true)
    expect(api.checkFieldGroupIds('shared,table')).toBe(true)
    expect(api.checkFieldGroupIds(['shared', 'missing'])).toBe(false)
    expect(api.checkFieldGroupIds([])).toBe(true)

    const child = document.createElement('div')
    child.dataset.ui5FieldGroupIds = 'shared,child'
    root.appendChild(child)
    const childControl = api.getControlsByFieldGroupId('shared').find((control: { getDomRef: () => HTMLElement }) => control.getDomRef() === child)
    expect(childControl?.getFieldGroupIds()).toEqual(['shared', 'child'])
    expect(childControl?.checkFieldGroupIds(['shared', 'child'])).toBe(true)
    expect(api.getControlsByFieldGroupId(['shared', 'child']).some((control: { getDomRef: () => HTMLElement }) => control.getDomRef() === child)).toBe(true)
    expect(api.getControlsByFieldGroupId('missing')).toEqual([])

    const nextControl = document.createElement('button')
    nextControl.dataset.ui5FieldGroupIds = 'shared'
    root.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: nextControl }))
    expect(wrapper.emitted('validateFieldGroup')).toEqual([[['table']]])

    await wrapper.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('validateFieldGroup')).toEqual([[['table']], [['shared', 'table']]])

    api.setFieldGroupIds(['next'])
    await nextTick()
    expect(api.getProperty('fieldGroupIds')).toEqual(['next'])
    expect(root.dataset.ui5FieldGroupIds).toBe('next')
    expect(wrapper.emitted('update:fieldGroupIds')).toEqual([[['next']]])
    wrapper.unmount()
  })

  it('uses OpenUI5 localized no-data text without storing it as the aggregation', async () => {
    const previousLanguage = document.documentElement.lang
    document.documentElement.lang = 'de'
    const wrapper = mount(Ui5GridTable, { props: { rows: [] } })
    try {
      const api = wrapper.vm as any
      await nextTick()

      expect(api.getNoData()).toBeNull()
      expect(api.getAggregation('noData')).toBeNull()
      expect(wrapper.get('.sapUiTableCtrlEmpty').text()).toBe('Keine Daten')

      api.setNoData('Keine Produkte')
      await nextTick()
      expect(api.getNoData()).toBe('Keine Produkte')
      expect(wrapper.get('.sapUiTableCtrlEmpty').text()).toBe('Keine Produkte')

      api.destroyNoData()
      await nextTick()
      expect(api.getNoData()).toBeNull()
      expect(wrapper.get('.sapUiTableCtrlEmpty').text()).toBe('Keine Daten')
      expect(wrapper.emitted('update:noData')).toEqual([['Keine Produkte'], [null]])
    }
    finally {
      wrapper.unmount()
      document.documentElement.lang = previousLanguage
    }
  })

  it('returns and focuses the OpenUI5 focus DOM reference for headers, cells, no-data, and overlay', async () => {
    const wrapper = mount(Ui5GridTable, { attachTo: document.body, props: { id: 'focus-api-table', rows, columnDefinitions: [
      { property: 'ProductId', label: 'Hidden first column', visible: false },
      { property: 'Name', label: 'Name' },
    ] } })
    const api = wrapper.vm as any
    await nextTick()

    const firstHeader = wrapper.get('.sapUiTableHeaderDataCell').element
    expect(api.getFocusDomRef()).toBe(firstHeader)
    api.focus()
    expect(document.activeElement).toBe(firstHeader)

    const secondRowCell = wrapper.get('.sapUiTableDataCell[data-ui5-row-index="1"]').element as HTMLElement
    secondRowCell.focus()
    expect(api.getFocusDomRef()).toBe(secondRowCell)

    const message = { isA: (type: string) => type === 'sap.ui.core.message.Message' }
    expect(api.getFocusDomRef({ targetInfo: message })).toBe(firstHeader)
    api.focus({ targetInfo: message, preventScroll: true })
    expect(document.activeElement).toBe(firstHeader)

    await wrapper.setProps({ rows: [] })
    await nextTick()
    const noData = wrapper.get('.sapUiTableCtrlEmpty').element as HTMLElement
    expect(noData.id).toBe('focus-api-table-noDataCnt')
    expect(noData.tabIndex).toBe(0)
    expect(api.getFocusDomRef()).toBe(noData)
    expect(api.getFocusDomRef({ targetInfo: message })).toBe(noData)

    api.setShowOverlay(true)
    await nextTick()
    const overlay = wrapper.get('.sapUiTableOverlayArea').element
    expect(overlay.id).toBe('focus-api-table-overlay')
    expect(api.getFocusDomRef()).toBe(overlay)
    expect(api.getFocusDomRef({ targetInfo: message })).toBe(overlay)

    api.setShowOverlay(false)
    api.setShowNoData(false)
    api.setColumnHeaderVisible(false)
    await wrapper.setProps({ columnDefinitions: [] })
    await nextTick()
    expect(api.getFocusDomRef()).toBe(wrapper.element)

    wrapper.unmount()
    expect(api.getFocusDomRef()).toBeNull()
  })

  it('serializes and restores OpenUI5 focus info with the generated table id', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: {
        rows: [{ Name: 'Product' }],
        columnDefinitions: [{ property: 'Name', label: 'Name', cell: () => h('button', { id: 'focus-info-action' }, 'Open') }],
      },
    })
    const api = wrapper.vm as any
    await nextTick()

    expect(api.getId()).toBeTruthy()
    expect(wrapper.element.id).toBe(api.getId())

    const action = wrapper.get('#focus-info-action').element as HTMLButtonElement
    action.focus()
    expect(api.getFocusInfo()).toEqual({ customId: 'focus-info-action' })

    api.applyFocusInfo(api.getFocusInfo())
    expect(document.activeElement).toBe(action)

    const cell = action.closest('.sapUiTableDataCell') as HTMLElement
    cell.focus()
    const tableFocusInfo = api.getFocusInfo()
    expect(tableFocusInfo).toEqual({ id: api.getId() })
    api.applyFocusInfo(tableFocusInfo)
    expect(document.activeElement).toBe(cell)

    wrapper.unmount()
  })

  it('resolves no-data messages through OpenUI5 locale and language fallbacks', () => {
    expect(getUi5GridTableMessages('de-CH').TBL_NO_DATA).toBe('Keine Daten')
    expect(getUi5GridTableMessages('de-CH').TBL_FIXED_COLUMN).toBe('Festspalte')
    expect(getUi5GridTableMessages('pt-PT').TBL_FIXED_COLUMN).toBe('Coluna fixa')
    expect(getUi5GridTableMessages('zh_TW').TBL_COL_REQUIRED).toBe('包含所需內容')
    expect(getUi5GridTableMessages('de').TBL_ROW_STATE_ERROR).toBe('Fehler')
    expect(getUi5GridTableMessages('de-CH').TBL_SELECT_ALL).toBe('Alle markieren')
    expect(getUi5GridTableMessages('de-CH').TBL_DESELECT_ALL).toBe('Alle Markierungen löschen')
    expect(getUi5GridTableMessages('fr-CA').TBL_SELECT_ALL).toBe('Sélectionner tout')
    expect(getUi5GridTableMessages('unknown').TBL_SELECT_ALL).toBe('Select All')
    expect(getUi5GridTableMessages('unknown').TBL_DESELECT_ALL).toBe('Deselect All')
    expect(getUi5GridTableMessages('en').TBL_ROW_STATE_NAVIGATED).toBe('Navigated')
    expect(getUi5GridTableMessages('zh_TW').TBL_NO_DATA).toBe('無資料')
    expect(getUi5GridTableMessages('pt-PT').TBL_NO_DATA).toBe('Sem dados')
    expect(getUi5GridTableMessages('unknown').TBL_NO_DATA).toBe('No data')
  })

  it('emits rowsUpdated for rendered table changes without firing for unrelated title changes', async () => {
    const wrapper = mount(Ui5GridTable, { props: { rows, title: 'Before' } })
    const nextFrame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()))

    await nextTick()
    await nextFrame()
    const initialRowsUpdatedCount = wrapper.emitted('rowsUpdated')?.length ?? 0
    expect(initialRowsUpdatedCount).toBe(1)

    await wrapper.setProps({ title: 'After' })
    await nextTick()
    await nextFrame()
    expect(wrapper.emitted('rowsUpdated')).toHaveLength(initialRowsUpdatedCount)

    await wrapper.setProps({ rows: [...rows, { ProductId: 'HT-1002', Name: 'Notebook Basic 19' }] })
    await nextTick()
    await nextFrame()
    expect(wrapper.emitted('rowsUpdated')).toHaveLength(initialRowsUpdatedCount + 1)

    wrapper.unmount()
  })

  it('does not emit rowsUpdated when only row selection state changes', async () => {
    const wrapper = mount(Ui5GridTable, { props: { rows, selectionMode: 'MultiToggle' } })
    const api = wrapper.vm as any
    const nextFrame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()))

    await nextTick()
    await nextFrame()
    const initialRowsUpdatedCount = wrapper.emitted('rowsUpdated')?.length ?? 0

    api.addSelectionInterval(0, 0)
    await nextTick()
    await nextFrame()

    expect(wrapper.emitted('rowSelectionChange')).toHaveLength(1)
    expect(wrapper.emitted('rowsUpdated')).toHaveLength(initialRowsUpdatedCount)
    wrapper.unmount()
  })

  it('emits rowsUpdated when a visible reactive row value changes in place', async () => {
    const reactiveRows = reactive(rows.map(row => ({ ...row })))
    const wrapper = mount(Ui5GridTable, { props: { rows: reactiveRows } })
    const nextFrame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()))

    await nextTick()
    await nextFrame()
    const initialRowsUpdatedCount = wrapper.emitted('rowsUpdated')?.length ?? 0

    reactiveRows[0]!.Name = 'Updated in place'
    await nextTick()
    await nextFrame()

    expect(wrapper.emitted('rowsUpdated')).toHaveLength(initialRowsUpdatedCount + 1)
    wrapper.unmount()
  })

  it('does not treat a paste handled by an input as a table paste', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows: [{ Name: 'Product' }] },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Name' }, {
          default: () => h('input', { 'aria-label': 'Product name' }),
        }),
      },
    })
    await nextTick()

    const input = wrapper.get('input').element as HTMLInputElement
    input.focus()
    const event = new Event('paste', { bubbles: true, cancelable: true }) as ClipboardEvent
    Object.defineProperty(event, 'clipboardData', { value: { getData: () => 'pasted text' } })
    input.dispatchEvent(event)

    expect(document.activeElement).toBe(input)
    expect(wrapper.emitted('paste')).toBeUndefined()
    expect(wrapper.emitted('pasteText')).toBeUndefined()

    wrapper.unmount()
  })

  it('emits parsed table paste data when focus is not in an input control', async () => {
    const wrapper = mount(Ui5GridTable, { props: { rows: [] } })
    await nextTick()

    const handledEvent = new Event('paste', { bubbles: true, cancelable: true }) as ClipboardEvent
    Object.defineProperty(handledEvent, 'clipboardData', { value: { getData: () => 'handled by child' } })
    handledEvent.preventDefault()
    wrapper.element.dispatchEvent(handledEvent)
    expect(wrapper.emitted('paste')).toBeUndefined()

    const event = new Event('paste', { bubbles: true, cancelable: true }) as ClipboardEvent
    Object.defineProperty(event, 'clipboardData', { value: { getData: () => 'a\tb\nc\td\n' } })
    wrapper.element.dispatchEvent(event)

    expect(wrapper.emitted('paste')?.[0]?.[0]).toMatchObject({ data: [['a', 'b'], ['c', 'd']], defaultPrevented: false })
    expect(wrapper.emitted('pasteText')).toEqual([['a\tb\nc\td\n']])
    wrapper.unmount()
  })

  it('honors preventDefault on the table paste event', async () => {
    const onPaste = vi.fn((event: { preventDefault: () => void }) => event.preventDefault())
    const wrapper = mount(Ui5GridTable, { props: { rows: [], onPaste } })
    await nextTick()
    // Vue drops a DOM event stamped no later than the moment its listener was attached (runtime-dom createInvoker).
    await new Promise(resolve => setTimeout(resolve, 2))

    const event = new Event('paste', { bubbles: true, cancelable: true }) as ClipboardEvent
    Object.defineProperty(event, 'clipboardData', { value: { getData: () => 'a\tb' } })
    wrapper.element.dispatchEvent(event)

    expect(onPaste).toHaveBeenCalledOnce()
    expect(wrapper.emitted('paste')?.[0]?.[0]).toMatchObject({ data: [['a', 'b']], defaultPrevented: true })
    expect(wrapper.emitted('pasteText')).toBeUndefined()
    wrapper.unmount()
  })

  it('resizes focused headers by one rem with Shift+Arrow and reverses the width delta in RTL', async () => {
    const previousDirection = document.documentElement.dir
    try {
      for (const scenario of [
        { direction: 'ltr', key: 'ArrowRight', expected: '112px' },
        { direction: 'rtl', key: 'ArrowRight', expected: '80px' },
      ]) {
        document.documentElement.dir = scenario.direction
        const wrapper = mount(Ui5GridTable, {
          props: { rows: [{ a: 'A', b: 'B' }] },
          slots: {
            default: () => [
              h(Ui5TableColumn, { property: 'a', label: 'Alpha', width: '96px' }),
              h(Ui5TableColumn, { property: 'b', label: 'Beta', width: '96px' }),
            ],
          },
        })
        await nextTick()
        const header = wrapper.get('.sapUiTableHeaderDataCell[data-ui5-column-index="0"]')
        const event = new KeyboardEvent('keydown', { key: scenario.key, shiftKey: true, bubbles: true, cancelable: true })
        header.element.dispatchEvent(event)
        await nextTick()

        expect(event.defaultPrevented).toBe(true)
        expect((wrapper.getComponent(Ui5TableColumn).vm as any).getWidth()).toBe(scenario.expected)
        expect(wrapper.emitted('columnResize')?.at(-1)?.[0]).toMatchObject({ width: scenario.expected, column: { property: 'a' } })
        wrapper.unmount()
      }
    }
    finally {
      document.documentElement.dir = previousDirection
    }
  })

  it('leaves Shift+Arrow to an interactive header control in action mode', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows: [{ a: 'A' }] },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'a', width: '96px' }, {
          header: () => h('button', { type: 'button' }, 'Header action'),
        }),
      },
    })
    await nextTick()

    const button = wrapper.get('thead button').element as HTMLButtonElement
    button.focus()
    const event = new KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true, cancelable: true })
    button.dispatchEvent(event)
    await nextTick()

    expect(event.defaultPrevented).toBe(false)
    expect((wrapper.getComponent(Ui5TableColumn).vm as any).getWidth()).toBe('96px')
    wrapper.unmount()
  })

  it('distributes keyboard resize across a header span and skips non-resizable columns', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows: [{ a: 'A', b: 'B', c: 'C' }] },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'a', label: 'Alpha', width: '100px', multiLabels: ['Group', 'Alpha'], headerSpan: [3, 1] }),
          h(Ui5TableColumn, { property: 'b', label: 'Beta', width: '100px', resizable: false, multiLabels: ['Group', 'Beta'], headerSpan: [3, 1] }),
          h(Ui5TableColumn, { property: 'c', label: 'Gamma', width: '120px', multiLabels: ['Group', 'Gamma'], headerSpan: [3, 1] }),
        ],
      },
    })
    await nextTick()

    const groupHeader = wrapper.get('.sapUiTableHeaderDataCell[data-ui5-header-row-index="0"][data-ui5-column-index="0"]')
    const resizeEvent = new KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true, cancelable: true })
    groupHeader.element.dispatchEvent(resizeEvent)
    await nextTick()

    expect(resizeEvent.defaultPrevented).toBe(true)
    expect(wrapper.emitted('columnResize')).toHaveLength(2)
    const columns = wrapper.findAllComponents(Ui5TableColumn)
    expect(columns.map(column => (column.vm as any).getWidth())).toEqual(['108px', '100px', '128px'])
    expect(wrapper.emitted('columnResize')?.map(([event]) => (event as { width: string }).width)).toEqual(['108px', '128px'])
    wrapper.unmount()
  })

  it('prevents keyboard resize from shrinking a column below the device minimum', async () => {
    const previousDirection = document.documentElement.dir
    document.documentElement.dir = 'ltr'
    const wrapper = mount(Ui5GridTable, {
      props: { rows: [{ a: 'A', b: 'B' }] },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'a', label: 'Alpha', width: '48px' }),
          h(Ui5TableColumn, { property: 'b', label: 'Beta', width: '80px' }),
        ],
      },
    })
    await nextTick()
    const resizeEvent = new KeyboardEvent('keydown', {
      key: 'ArrowLeft',
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    })
    wrapper.get('.sapUiTableHeaderDataCell[data-ui5-column-index="0"]').element.dispatchEvent(resizeEvent)
    await nextTick()

    try {
      expect(resizeEvent.defaultPrevented).toBe(true)
      expect(wrapper.emitted('columnResize')).toBeUndefined()
      expect(wrapper.findAllComponents(Ui5TableColumn).map(column => (column.vm as any).getWidth())).toEqual(['48px', '80px'])
    }
    finally {
      wrapper.unmount()
      document.documentElement.dir = previousDirection
    }
  })

  it('honors preventDefault for resize and freeze events before changing table state', async () => {
    const onColumnResize = vi.fn((event: { preventDefault: () => void }) => event.preventDefault())
    const onColumnFreeze = vi.fn((event: { preventDefault: () => void }) => event.preventDefault())
    const wrapper = mount(Ui5GridTable, {
      props: { rows: [{ Name: 'A long product name' }], enableColumnFreeze: true, onColumnResize, onColumnFreeze },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product', width: '100px', autoResizable: true }),
      },
    })
    await nextTick()
    const api = wrapper.vm as any
    const column = wrapper.getComponent(Ui5TableColumn).vm as any

    api.setColumnWidth(0, '140px')
    expect(column.getWidth()).toBe('100px')
    expect(onColumnResize).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('columnResize')?.[0]?.[0]).toMatchObject({ defaultPrevented: true, width: '140px' })

    api.autoResizeColumn(0)
    expect(column.getWidth()).toBe('100px')
    expect(onColumnResize).toHaveBeenCalledTimes(2)

    const resizer = wrapper.get('.ui5-grid-table-column-resizer')
    Object.defineProperty(resizer.element, 'setPointerCapture', { configurable: true, value: vi.fn() })
    const dispatch = (type: string, clientX: number) => {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX })
      Object.defineProperty(event, 'pointerId', { value: 3 })
      resizer.element.dispatchEvent(event)
    }
    dispatch('pointerdown', 100)
    dispatch('pointermove', 128)
    dispatch('pointerup', 128)
    expect(column.getWidth()).toBe('100px')
    expect(onColumnResize).toHaveBeenCalledTimes(3)

    const keyboardResize = new KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true, cancelable: true })
    wrapper.get('.sapUiTableHeaderDataCell').element.dispatchEvent(keyboardResize)
    expect(keyboardResize.defaultPrevented).toBe(true)
    expect(column.getWidth()).toBe('100px')
    expect(onColumnResize).toHaveBeenCalledTimes(4)

    api.freezeColumn(0)
    expect(api.getFixedColumnCount()).toBe(0)
    expect(onColumnFreeze).toHaveBeenCalledOnce()
    expect(wrapper.emitted('columnFreeze')?.[0]?.[0]).toMatchObject({ defaultPrevented: true })
    wrapper.unmount()
  })

  it('uses the SAP 88px minimum for pointer and keyboard resize on coarse-pointer devices', async () => {
    const matchMediaDescriptor = Object.getOwnPropertyDescriptor(window, 'matchMedia')
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn().mockReturnValue({ matches: true }),
    })
    const wrapper = mount(Ui5GridTable, {
      props: { rows: [{ a: 'A' }] },
      slots: { default: () => h(Ui5TableColumn, { property: 'a', label: 'Alpha', width: '100px' }) },
    })

    try {
      await nextTick()
      const column = wrapper.getComponent(Ui5TableColumn).vm as any
      const resizer = wrapper.get('.ui5-grid-table-column-resizer')
      Object.defineProperty(resizer.element, 'setPointerCapture', { configurable: true, value: vi.fn() })
      const dispatch = (type: string, clientX: number) => {
        const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX })
        Object.defineProperty(event, 'pointerId', { value: 3 })
        resizer.element.dispatchEvent(event)
      }
      dispatch('pointerdown', 100)
      dispatch('pointermove', 0)
      dispatch('pointerup', 0)
      await nextTick()
      expect(column.getWidth()).toBe('88px')

      column.setWidth('100px')
      const keyEvent = new KeyboardEvent('keydown', { key: 'ArrowLeft', shiftKey: true, bubbles: true, cancelable: true })
      wrapper.get('.sapUiTableHeaderDataCell').element.dispatchEvent(keyEvent)
      await nextTick()
      expect(keyEvent.defaultPrevented).toBe(true)
      expect(column.getWidth()).toBe('88px')
    }
    finally {
      wrapper.unmount()
      if (matchMediaDescriptor)
        Object.defineProperty(window, 'matchMedia', matchMediaDescriptor)
      else
        Reflect.deleteProperty(window, 'matchMedia')
    }
  })

  it('shows the resize guide after the drag threshold and commits width on pointer release', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows: [{ a: 'A' }] },
      slots: { default: () => h(Ui5TableColumn, { property: 'a', label: 'Alpha', width: '100px' }) },
    })
    await nextTick()
    const resizer = wrapper.get('.ui5-grid-table-column-resizer')
    const capture = vi.fn()
    Object.defineProperty(resizer.element, 'setPointerCapture', { configurable: true, value: capture })
    const dispatch = (type: string, clientX: number, pointerId = 7) => {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX })
      Object.defineProperty(event, 'pointerId', { value: pointerId })
      resizer.element.dispatchEvent(event)
      return event
    }

    dispatch('pointerdown', 100)
    expect(capture).toHaveBeenCalledWith(7)
    dispatch('pointermove', 103)
    await nextTick()
    expect(wrapper.find('.sapUiTableColRszActive').exists()).toBe(false)
    expect((wrapper.getComponent(Ui5TableColumn).vm as any).getWidth()).toBe('100px')

    dispatch('pointermove', 128)
    await nextTick()
    expect(wrapper.find('.sapUiTableColRszActive').exists()).toBe(true)
    expect(wrapper.classes()).toContain('sapUiTableResizing')
    expect((wrapper.getComponent(Ui5TableColumn).vm as any).getWidth()).toBe('100px')

    dispatch('pointerup', 128, 99)
    expect(wrapper.find('.sapUiTableColRszActive').exists()).toBe(true)
    dispatch('pointerup', 128)
    await nextTick()
    expect((wrapper.getComponent(Ui5TableColumn).vm as any).getWidth()).toBe('128px')
    expect(wrapper.emitted('columnResize')?.[0]?.[0]).toMatchObject({ column: expect.objectContaining({ property: 'a' }), width: '128px', defaultPrevented: false })
    expect(wrapper.find('.sapUiTableColRszActive').exists()).toBe(false)
    expect(wrapper.classes()).not.toContain('sapUiTableResizing')
    wrapper.unmount()
  })

  it('reverses pointer resize in RTL and cancels an interrupted pointer drag', async () => {
    const previousDirection = document.documentElement.dir
    document.documentElement.dir = 'rtl'
    const wrapper = mount(Ui5GridTable, {
      props: { rows: [{ a: 'A' }] },
      slots: { default: () => h(Ui5TableColumn, { property: 'a', label: 'Alpha', width: '100px' }) },
    })
    await nextTick()
    const resizer = wrapper.get('.ui5-grid-table-column-resizer')
    Object.defineProperty(resizer.element, 'setPointerCapture', { configurable: true, value: vi.fn() })
    const dispatch = (type: string, clientX: number, pointerId = 7) => {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX })
      Object.defineProperty(event, 'pointerId', { value: pointerId })
      resizer.element.dispatchEvent(event)
    }

    try {
      dispatch('pointerdown', 100)
      dispatch('pointermove', 80)
      dispatch('pointerup', 80)
      await nextTick()
      expect((wrapper.getComponent(Ui5TableColumn).vm as any).getWidth()).toBe('120px')

      dispatch('pointerdown', 100)
      dispatch('pointermove', 130)
      dispatch('pointercancel', 130)
      await nextTick()
      expect((wrapper.getComponent(Ui5TableColumn).vm as any).getWidth()).toBe('120px')
      expect(wrapper.emitted('columnResize')).toHaveLength(1)
      expect(wrapper.find('.sapUiTableColRszActive').exists()).toBe(false)
    }
    finally {
      wrapper.unmount()
      document.documentElement.dir = previousDirection
    }
  })

  it('reorders columns with Ctrl+Arrow and respects edges, fixed columns, and RTL', async () => {
    const previousDirection = document.documentElement.dir
    const wrapper = mount(Ui5GridTable, {
      props: { rows: [{ a: 'A', b: 'B', c: 'C' }], enableColumnReordering: true },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'a', label: 'Alpha' }),
          h(Ui5TableColumn, { property: 'b', label: 'Beta' }),
          h(Ui5TableColumn, { property: 'c', label: 'Gamma' }),
        ],
      },
    })
    const header = (index: number) => wrapper.get(`.sapUiTableHeaderDataCell[data-ui5-column-index="${index}"]`)
    const labels = () => wrapper.findAll('.sapUiTableHeaderDataCell').map(cell => cell.text())
    const keydown = (index: number, key: string) => {
      const event = new KeyboardEvent('keydown', { key, ctrlKey: true, bubbles: true, cancelable: true })
      header(index).element.dispatchEvent(event)
      return event
    }

    try {
      await nextTick()
      const moveLeft = keydown(1, 'ArrowLeft')
      expect(moveLeft.defaultPrevented).toBe(true)
      await nextTick()
      expect(labels()).toEqual(['Beta', 'Alpha', 'Gamma'])
      expect(wrapper.emitted('columnMove')?.at(-1)?.[0]).toMatchObject({ newPos: 0, column: { property: 'b' } })

      keydown(0, 'ArrowLeft')
      await nextTick()
      expect(labels()).toEqual(['Beta', 'Alpha', 'Gamma'])

      await wrapper.setProps({ fixedColumnCount: 1 })
      keydown(1, 'ArrowLeft')
      await nextTick()
      expect(labels()).toEqual(['Beta', 'Alpha', 'Gamma'])

      document.documentElement.dir = 'rtl'
      await new Promise(resolve => setTimeout(resolve, 0))
      keydown(1, 'ArrowLeft')
      await nextTick()
      expect(labels()).toEqual(['Beta', 'Gamma', 'Alpha'])
    }
    finally {
      wrapper.unmount()
      document.documentElement.dir = previousDirection
    }
  })

  it('prevents canceled column moves and keeps header-span groups intact', async () => {
    let cancelMove = true
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows: [{ a: 'A', b: 'B', c: 'C', d: 'D' }],
        enableColumnReordering: true,
        onColumnMove: (event: Ui5TableColumnMoveEvent) => {
          if (cancelMove)
            event.preventDefault()
        },
      },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'a', label: 'Alpha', headerSpan: 2 }),
          h(Ui5TableColumn, { property: 'b', label: 'Beta' }),
          h(Ui5TableColumn, { property: 'c', label: 'Gamma' }),
          h(Ui5TableColumn, { property: 'd', label: 'Delta' }),
        ],
      },
    })

    try {
      await nextTick()
      const tableApi = wrapper.vm as unknown as { getColumns: () => Array<{ property: string }>, moveColumn: (column: unknown, newPos: number) => void }
      const columns = tableApi.getColumns()
      tableApi.moveColumn(columns[3], 0)
      expect(tableApi.getColumns().map(column => column.property)).toEqual(['a', 'b', 'c', 'd'])
      const moveEvent = wrapper.emitted('columnMove')?.[0]?.[0] as { newPos: number, defaultPrevented: boolean }
      expect(moveEvent).toMatchObject({ newPos: 0, defaultPrevented: true })

      cancelMove = false
      tableApi.moveColumn(columns[3], 0)
      expect(tableApi.getColumns().map(column => column.property)).toEqual(['d', 'a', 'b', 'c'])
      tableApi.moveColumn(columns[2], 2)
      expect(tableApi.getColumns().map(column => column.property)).toEqual(['d', 'a', 'b', 'c'])
      tableApi.moveColumn(columns[1], 0)
      expect(tableApi.getColumns().map(column => column.property)).toEqual(['d', 'a', 'b', 'c'])
      expect(wrapper.emitted('columnMove')).toHaveLength(2)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('moves hidden columns with the full aggregation order and reports the aggregation position', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows: [{ a: 'A', b: 'B', c: 'C', d: 'D' }],
        enableColumnReordering: true,
      },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'a', label: 'Alpha' }),
          h(Ui5TableColumn, { property: 'b', label: 'Hidden Beta', visible: false }),
          h(Ui5TableColumn, { property: 'c', label: 'Gamma' }),
          h(Ui5TableColumn, { property: 'd', label: 'Delta' }),
        ],
      },
    })

    try {
      await nextTick()
      const tableApi = wrapper.vm as unknown as {
        getColumns: () => Array<{ property: string }>
        moveColumn: (column: unknown, newPos: number) => void
        indexOfColumn: (column: unknown) => number
        getCellControl: (rowIndex: number, columnIndex: number, visibleColumnIndex?: boolean) => HTMLElement | null
      }
      const [alpha, beta, gamma, delta] = tableApi.getColumns()

      tableApi.moveColumn(2, 0)
      await nextTick()

      expect(tableApi.getColumns()).toEqual([gamma, alpha, beta, delta])
      expect(tableApi.indexOfColumn(gamma)).toBe(0)
      expect(wrapper.findAll('thead .sapUiTableHeaderDataCell').map(cell => cell.text().trim())).toEqual(['Gamma', 'Alpha', 'Delta'])
      expect(tableApi.getCellControl(0, 0)).toBe(wrapper.get('.sapUiTableDataCell[data-ui5-column-index="0"] > .sapUiTableCellInner').element)
      expect(tableApi.getCellControl(0, 1)).toBe(wrapper.get('.sapUiTableDataCell[data-ui5-column-index="1"] > .sapUiTableCellInner').element)
      expect(tableApi.getCellControl(0, 2)).toBeNull()
      expect(tableApi.getCellControl(0, 2, true)).toBe(wrapper.get('.sapUiTableDataCell[data-ui5-column-index="3"] > .sapUiTableCellInner').element)
      expect(wrapper.emitted('columnMove')?.at(-1)?.[0]).toMatchObject({ column: gamma, newPos: 0 })
    }
    finally {
      wrapper.unmount()
    }
  })

  it('resolves getCellControl row indices against rendered row slots after scrolling', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows: Array.from({ length: 5 }, (_, index) => ({ value: `Row ${index}` })),
        visibleRowCount: 2,
      },
      slots: { default: () => h(Ui5TableColumn, { property: 'value', label: 'Value' }) },
    })

    try {
      await nextTick()
      const api = wrapper.vm as unknown as {
        getCellControl: (rowIndex: number, columnIndex: number, visibleColumnIndex?: boolean) => HTMLElement | null
        setFirstVisibleRow: (index: number) => unknown
      }
      api.setFirstVisibleRow(2)
      await nextTick()

      expect(api.getCellControl(0, 0)).toBe(wrapper.get('.sapUiTableDataCell[data-ui5-row-index="2"][data-ui5-column-index="0"] > .sapUiTableCellInner').element)
      expect(api.getCellControl(1, 0)).toBe(wrapper.get('.sapUiTableDataCell[data-ui5-row-index="3"][data-ui5-column-index="0"] > .sapUiTableCellInner').element)
      expect(api.getCellControl(2, 0)).toBeNull()
    }
    finally {
      wrapper.unmount()
    }
  })

  it('respects configured header spans even when the spanned header level is not rendered', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows: [{ a: 'A', b: 'B', c: 'C' }],
        enableColumnReordering: true,
      },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'a', label: 'Alpha', headerSpan: [1, 2] }),
          h(Ui5TableColumn, { property: 'b', label: 'Beta' }),
          h(Ui5TableColumn, { property: 'c', label: 'Gamma' }),
        ],
      },
    })

    try {
      await nextTick()
      const tableApi = wrapper.vm as unknown as {
        getColumns: () => Array<{ property: string }>
        moveColumn: (column: unknown, newPos: number) => void
      }
      const columns = tableApi.getColumns()

      expect(wrapper.findAll('thead .sapUiTableHeaderDataCell')).toHaveLength(3)
      tableApi.moveColumn(columns[0], 2)

      expect(tableApi.getColumns()).toEqual(columns)
      expect(wrapper.emitted('columnMove')).toBeUndefined()
    }
    finally {
      wrapper.unmount()
    }
  })

  it('reorders distinct columns that bind to the same property', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows: [{ Name: 'Notebook', ProductId: 'P1' }], enableColumnReordering: true },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'Name', label: 'Product Name' }),
          h(Ui5TableColumn, { property: 'ProductId', label: 'Product Id' }),
          h(Ui5TableColumn, { property: 'ProductId', label: 'Details' }),
        ],
      },
    })

    try {
      await nextTick()
      const initialColumns = (wrapper.vm as any).getColumns()
      expect((wrapper.vm as any).indexOfColumn(initialColumns[2])).toBe(2)
      const productIdHeader = wrapper.get('.sapUiTableHeaderDataCell[data-ui5-column-index="1"]')
      productIdHeader.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', ctrlKey: true, bubbles: true, cancelable: true }))
      await nextTick()

      expect(wrapper.findAll('.sapUiTableHeaderDataCell').map(cell => cell.text())).toEqual(['Product Id', 'Product Name', 'Details'])
      const movedColumnEvent = wrapper.emitted('columnMove')?.at(-1)?.[0] as any
      expect(movedColumnEvent).toMatchObject({ newPos: 0, column: { property: 'ProductId' } })
      expect(movedColumnEvent.column.label.getText()).toBe('Product Id')
      const movedColumns = (wrapper.vm as any).getColumns()
      expect((wrapper.vm as any).indexOfColumn(movedColumns[2])).toBe(2)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('matches SAP cozy and compact row heights and updates when density changes', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)
    const wrapper = mount(Ui5GridTable, {
      attachTo: host,
      props: { rows, visibleRowCount: 2 },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product' }),
      },
    })

    try {
      await nextTick()
      expect(wrapper.find('tr.sapUiTableContentRow').attributes('style')).toContain('height: 49px')
      expect(wrapper.element.style.getPropertyValue('--ui5-vue-table-selector-width')).toBe('48px')
      expect(wrapper.element.style.getPropertyValue('--ui5-vue-table-cell-content-height')).toBe('44px')

      host.classList.add('sapUiSizeCompact')
      await new Promise(resolve => setTimeout(resolve, 0))
      await nextTick()

      expect(wrapper.find('tr.sapUiTableContentRow').attributes('style')).toContain('height: 33px')
      expect(wrapper.element.style.getPropertyValue('--ui5-vue-table-selector-width')).toBe('32px')
      expect(wrapper.element.style.getPropertyValue('--ui5-vue-table-cell-content-height')).toBe('31px')
    }
    finally {
      wrapper.unmount()
      host.remove()
    }
  })

  it('adds SAPUI5 horizontal frame size to RowMode rowContentHeight', async () => {
    for (const type of ['Fixed', 'Auto', 'Interactive'] as const) {
      const rowMode = type === 'Fixed'
        ? { type, rowCount: 2, rowContentHeight: 30 }
        : type === 'Auto'
          ? { type, minRowCount: 2, maxRowCount: 2, rowContentHeight: 30 }
          : { type, rowCount: 2, minRowCount: 2, maxRowCount: 2, rowContentHeight: 30 }
      const wrapper = mount(Ui5GridTable, {
        props: {
          rows,
          rowMode,
        },
      })
      await nextTick()

      expect(wrapper.element.style.getPropertyValue('--ui5-vue-table-row-height')).toBe('31px')
      expect(wrapper.element.style.getPropertyValue('--ui5-vue-table-cell-content-height')).toBe('29px')

      wrapper.unmount()
    }
  })

  it('uses the shared SAP Horizon animated busy indicator when enabled', () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, busy: true, busyIndicatorDelay: 0 },
    })

    expect(wrapper.attributes('aria-busy')).toBe('true')
    expect(wrapper.get('.ui5-grid-table-busy').attributes('role')).toBe('progressbar')
    expect(wrapper.get('.ui5-grid-table-busy .sapUiLocalBusyIndicatorAnimation').classes()).toContain('sapUiLocalBusyIndicatorAnimStandard')
    expect(wrapper.findAll('.ui5-grid-table-busy .sapUiLocalBusyIndicatorAnimation > div')).toHaveLength(3)
  })

  it('blocks table interaction and restores focus while the delayed busy indicator is visible', async () => {
    const wrapper = mount(Ui5GridTable, { attachTo: document.body, props: { rows, busyIndicatorDelay: 0 } })
    const api = wrapper.vm as any
    const root = wrapper.element as HTMLElement
    const focusableCell = root.querySelector<HTMLElement>('.sapUiTableRowSelectionCell:not([aria-hidden="true"])')!
    focusableCell.focus()
    api.setBusy(true)
    await nextTick()
    await nextTick()

    const busyIndicator = root.querySelector<HTMLElement>('.ui5-grid-table-busy')!
    expect(document.activeElement).toBe(busyIndicator)
    expect(root.querySelector<HTMLElement>('.sapUiTableCnt')?.inert).toBe(true)
    expect(busyIndicator.hasAttribute('inert')).toBe(false)

    const click = new MouseEvent('click', { bubbles: true, cancelable: true })
    focusableCell.dispatchEvent(click)
    expect(click.defaultPrevented).toBe(true)

    api.setBusy(false)
    await nextTick()
    await nextTick()
    expect(document.activeElement).toBe(focusableCell)
    expect([...root.children].every(child => !(child as HTMLElement).inert)).toBe(true)
    wrapper.unmount()
  })

  it('inherits the delayed busy indicator API and cancels a pending display when busy clears', async () => {
    vi.useFakeTimers()
    const wrapper = mount(Ui5GridTable, { props: { rows } })
    const api = wrapper.vm as any

    try {
      expect(api.getBusyIndicatorDelay()).toBe(1000)
      expect(api.getBusyIndicatorSize()).toBe('Medium')

      api.setBusy(true)
      await nextTick()
      expect(wrapper.attributes('aria-busy')).toBe('true')
      expect(wrapper.find('.ui5-grid-table-busy').exists()).toBe(false)

      await vi.advanceTimersByTimeAsync(500)
      api.setBusy(false)
      await nextTick()
      await vi.advanceTimersByTimeAsync(500)
      expect(wrapper.attributes('aria-busy')).toBeUndefined()
      expect(wrapper.find('.ui5-grid-table-busy').exists()).toBe(false)

      api.setBusyIndicatorDelay(0)
      api.setBusyIndicatorSize('Large')
      expect(api.getBusyIndicatorDelay()).toBe(0)
      expect(api.getBusyIndicatorSize()).toBe('Large')
      api.setBusy(true)
      await nextTick()
      expect(wrapper.get('.ui5-grid-table-busy').classes()).toContain('sapUiLocalBusyIndicatorSizeBig')
    }
    finally {
      wrapper.unmount()
      vi.useRealTimers()
    }
  })

  it('clears manual busy state when the automatic busy indicator is disabled', async () => {
    const wrapper = mount(Ui5GridTable, { props: { rows, enableBusyIndicator: true } })
    const api = wrapper.vm as any

    api.setBusy(true)
    await nextTick()
    expect(api.getBusy()).toBe(true)

    api.setEnableBusyIndicator(false)
    await nextTick()
    expect(api.getBusy()).toBe(false)
    expect(wrapper.emitted('update:busy')).toEqual([[true], [false]])

    await wrapper.setProps({ enableBusyIndicator: true })
    api.setBusy(true)
    await nextTick()
    await wrapper.setProps({ enableBusyIndicator: false })
    await nextTick()
    expect(api.getBusy()).toBe(false)
    expect(wrapper.emitted('update:busy')).toEqual([[true], [false], [true], [false]])
    wrapper.unmount()
  })

  it('fires busyStateChanged synchronously for public setBusy transitions', async () => {
    const wrapper = mount(Ui5GridTable, { props: { rows } })
    const api = wrapper.vm as any

    try {
      api.setBusy(false)
      expect(wrapper.emitted('update:busy')).toBeUndefined()
      expect(wrapper.emitted('busyStateChanged')).toBeUndefined()

      api.setBusy(true)
      expect(wrapper.emitted('busyStateChanged')).toEqual([[{ busy: true }]])
      expect(wrapper.emitted('update:busy')).toEqual([[true]])

      api.setBusy(true)
      expect(wrapper.emitted('busyStateChanged')).toEqual([[{ busy: true }]])
      expect(wrapper.emitted('update:busy')).toEqual([[true]])

      api.setBusy(false)
      expect(wrapper.emitted('busyStateChanged')).toEqual([[{ busy: true }], [{ busy: false }]])
      expect(wrapper.emitted('update:busy')).toEqual([[true], [false]])

      api.setBusy(false)
      expect(wrapper.emitted('busyStateChanged')).toEqual([[{ busy: true }], [{ busy: false }]])
      expect(wrapper.emitted('update:busy')).toEqual([[true], [false]])

      await nextTick()
      expect(wrapper.emitted('busyStateChanged')).toEqual([[{ busy: true }], [{ busy: false }]])
    }
    finally {
      wrapper.unmount()
    }
  })

  it('renders the UI5 grid structure, Vue column slots, and forwards utility classes', async () => {
    const wrapper = mount(Ui5GridTable, {
      attrs: { class: 'w-full md:max-w-screen-xl' },
      props: { rows, title: 'Products', selectionMode: 'MultiToggle' },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product Name', width: '11rem' }, {
          default: ({ row }: { row: typeof rows[number] }) => h('strong', row.Name),
        }),
      },
    })

    await nextTick()

    expect(wrapper.classes()).toContain('sapUiTable')
    expect(wrapper.classes()).toContain('w-full')
    expect(wrapper.get('.sapUiTableColHdrTr').text()).toContain('Product Name')
    expect(wrapper.get('.ui5-grid-table-scroll [role="gridcell"]').text()).toBe('Notebook Basic 15')
    expect(wrapper.findAll('.sapUiTableCtrl tbody > .sapUiTableContentRow[role="row"]')).toHaveLength(2)
  })

  it('keeps default cell text on one line like the sap.ui.table Basic template', async () => {
    const longName = 'Wireless DSL Router / Repeater and Print Server'
    const wrapper = mount(Ui5GridTable, {
      props: { rows: [{ Name: longName }], rowHeight: 33 },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product Name', width: '11rem' }),
      },
    })
    await nextTick()

    const row = wrapper.get('.sapUiTableCtrl tbody > .sapUiTableContentRow')
    const cell = wrapper.get('.ui5-grid-table-scroll [role="gridcell"]')
    expect(wrapper.get('.ui5-grid-table-scroll [role="gridcell"] > .sapUiTableCellInner > .sapMText').text()).toBe(longName)
    expect(wrapper.get('.ui5-grid-table-scroll [role="gridcell"] .sapMText').classes()).toEqual(expect.arrayContaining(['sapMTextNoWrap', 'sapMTextMaxWidth', 'ui5-grid-table-default-cell-text']))
    expect(wrapper.get('.ui5-grid-table-scroll [role="gridcell"] .sapMText').attributes('style')).toContain('white-space: nowrap')
    expect((wrapper.get('.ui5-grid-table-scroll [role="gridcell"] .sapMText').element as HTMLElement).style.getPropertyValue('white-space')).toBe('nowrap')
    expect((wrapper.get('.ui5-grid-table-scroll [role="gridcell"] .sapMText').element as HTMLElement).style.getPropertyPriority('white-space')).toBe('')
    expect(wrapper.get('.ui5-grid-table-scroll [role="gridcell"] .sapMText').attributes('style')).toContain('box-sizing: border-box')
    expect(wrapper.get('.ui5-grid-table-scroll [role="gridcell"] .sapMText').attributes('style')).toContain('width: 100%')
    expect(wrapper.get('.ui5-grid-table-scroll [role="gridcell"] .sapMText').attributes('style')).toContain('height: 1rem')
    expect(wrapper.get('.ui5-grid-table-scroll [role="gridcell"] .sapMText').attributes('style')).toContain('max-height: 1rem')
    expect(wrapper.get('.ui5-grid-table-scroll [role="gridcell"] .sapMText').attributes('style')).toContain('text-overflow: ellipsis')
    expect((row.element as HTMLElement).style.height).toBe('33px')
    expect((row.element as HTMLElement).style.minHeight).toBe('33px')
    expect((row.element as HTMLElement).style.maxHeight).toBe('33px')
    expect((cell.element as HTMLElement).style.height).toBe('33px')
    expect((cell.element as HTMLElement).style.overflow).toBe('hidden')
  })

  it('keeps explicitly wrapping custom slot text inside the SAP fixed row', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows: [{ Name: 'Long product description' }], rowHeight: 40 },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product Name', width: '8rem' }, {
          default: () => h('span', { style: { whiteSpace: 'normal' } }, 'Long product description that wraps onto more than one line'),
        }),
      },
    })
    await nextTick()

    const row = wrapper.get('.sapUiTableCtrl tbody > .sapUiTableContentRow')
    const cell = wrapper.get('.sapUiTableDataCell')
    const cellInner = wrapper.get('.sapUiTableDataCell > .sapUiTableCellInner')
    const wrappedText = cellInner.get('span')
    expect((wrappedText.element as HTMLElement).style.whiteSpace).toBe('normal')
    expect(wrapper.element.style.getPropertyValue('--ui5-vue-table-row-height')).toBe('40px')
    expect(wrapper.element.style.getPropertyValue('--ui5-vue-table-cell-content-height')).toBe('38px')
    expect((row.element as HTMLElement).style.height).toBe('40px')
    expect((row.element as HTMLElement).style.maxHeight).toBe('40px')
    expect((cell.element as HTMLElement).style.height).toBe('40px')
    expect((cell.element as HTMLElement).style.minHeight).toBe('40px')
    expect((cell.element as HTMLElement).style.maxHeight).toBe('40px')
    expect((cell.element as HTMLElement).style.overflow).toBe('hidden')
    expect((cell.element as HTMLElement).style.whiteSpace).toBe('nowrap')
    expect((cellInner.element as HTMLElement).style.display).toBe('flex')
    expect((cellInner.element as HTMLElement).style.alignItems).toBe('center')
    expect((cellInner.element as HTMLElement).style.position).toBe('absolute')
    expect((cellInner.element as HTMLElement).style.inset).toBe('0 0 auto')
    expect((cellInner.element as HTMLElement).style.width).toBe('100%')
    expect((cellInner.element as HTMLElement).style.height).toBe('var(--ui5-vue-table-cell-content-height)')
    expect((cellInner.element as HTMLElement).style.maxHeight).toBe('var(--ui5-vue-table-cell-content-height)')
    expect((cellInner.element as HTMLElement).style.overflow).toBe('hidden')
    expect((cellInner.element as HTMLElement).style.contain).toBe('size')
    expect((cellInner.element as HTMLElement).style.whiteSpace).toBe('nowrap')
    expect(wrappedText.text()).toContain('wraps onto more than one line')
    expect((wrappedText.element as HTMLElement).style.whiteSpace).toBe('normal')
    expect(wrappedText.element.parentElement).toBe(cellInner.element)
    expect(cellInner.element.parentElement?.classList.contains('sapUiTableDataCell')).toBe(true)
  })

  it('moves focus forward when a focused cell control becomes disabled', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows: [{ Name: 'Product' }], selectionMode: 'None' },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Name' }, {
          default: () => h('div', [
            h(Ui5Input, { id: 'focusfail-forward-input', modelValue: 'Product' }),
            h('button', { id: 'focusfail-forward-target', type: 'button' }, 'Next'),
          ]),
        }),
      },
    })
    await nextTick()
    const inputApi = wrapper.findComponent(Ui5Input).vm as unknown as Ui5InputBasePublicApi
    inputApi.getFocusDomRef()?.focus()

    inputApi.setEnabled(false)
    await nextTick()
    await nextTick()

    expect(document.activeElement).toBe(wrapper.get('#focusfail-forward-target').element)
  })

  it('falls back to the previous tabbable cell control when none follow the failed control', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows: [{ Name: 'Product' }], selectionMode: 'None' },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Name' }, {
          default: () => h('div', [
            h('button', { id: 'focusfail-backward-target', type: 'button' }, 'Previous'),
            h(Ui5Input, { id: 'focusfail-backward-input', modelValue: 'Product' }),
          ]),
        }),
      },
    })
    await nextTick()
    const inputApi = wrapper.findComponent(Ui5Input).vm as unknown as Ui5InputBasePublicApi
    inputApi.getFocusDomRef()?.focus()

    inputApi.setEnabled(false)
    await nextTick()
    await nextTick()

    expect(document.activeElement).toBe(wrapper.get('#focusfail-backward-target').element)
  })

  it('does not steal focus after another tabbable element receives it during the handoff', async () => {
    const outsideTarget = document.createElement('button')
    outsideTarget.type = 'button'
    document.body.append(outsideTarget)
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows: [{ Name: 'Product' }], selectionMode: 'None' },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Name' }, {
          default: () => h('div', [
            h(Ui5Input, { id: 'focusfail-no-steal-input', modelValue: 'Product' }),
            h('button', { id: 'focusfail-no-steal-next', type: 'button' }, 'Next'),
          ]),
        }),
      },
    })
    await nextTick()
    const inputApi = wrapper.findComponent(Ui5Input).vm as unknown as Ui5InputBasePublicApi
    inputApi.getFocusDomRef()?.focus()
    wrapper.element.addEventListener('focusfail', () => outsideTarget.focus())

    inputApi.setEnabled(false)
    await nextTick()
    await nextTick()

    expect(document.activeElement).toBe(outsideTarget)
    outsideTarget.remove()
    wrapper.unmount()
  })

  it('toggles multiselection and emits selected rows and indexes', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'MultiToggle' },
    })

    await wrapper.findAll('.sapUiTableRowSelectionCell')[0].trigger('click')
    expect(wrapper.findAll('.sapUiTableCtrl tbody .sapUiTableRowSel')).toHaveLength(1)
    expect(wrapper.emitted('selectionChange')?.[0]).toEqual([[rows[0]], [0]])
    expect(wrapper.emitted('rowSelectionChange')?.[0]?.[0]).toMatchObject({ rowIndices: [0] })

    await wrapper.get('.ui5-grid-table-select-all').trigger('click')
    expect(wrapper.findAll('.sapUiTableCtrl tbody .sapUiTableRowSel')).toHaveLength(2)
    expect(wrapper.emitted('selectionChange')?.[1]).toEqual([rows, [0, 1]])
    expect(wrapper.emitted('rowSelectionChange')?.[1]?.[0]).toMatchObject({ rowIndices: [1], selectAll: true })

    await wrapper.findAll('.sapUiTableRowSelectionCell')[0].trigger('click')
    expect((wrapper.vm as any).getSelectedIndices()).toEqual([1])
    expect(wrapper.emitted('rowSelectionChange')?.[2]?.[0]).toMatchObject({ rowIndices: [0] })

    ;(wrapper.vm as any).clearSelection()
    expect(wrapper.emitted('rowSelectionChange')?.[3]?.[0]).toMatchObject({ rowIndex: -1, rowContext: null, rowIndices: [1], userInteraction: false })
  })

  it('supports generated SAP event attach, detach, and fire methods', async () => {
    const wrapper = mount(Ui5GridTable, { props: { rows, selectionMode: 'MultiToggle' } })
    const api = wrapper.vm as any
    const listener = { name: 'table-listener' }
    const data = { marker: 'row-selection' }
    const handler = vi.fn()

    api.attachRowSelectionChange(data, handler, listener)
    await wrapper.findAll('.sapUiTableRowSelectionCell')[0].trigger('click')
    expect(handler).toHaveBeenCalledTimes(1)
    expect(handler.mock.contexts[0]).toBe(listener)
    expect(handler.mock.calls[0]?.[1]).toBe(data)
    expect(handler.mock.calls[0]?.[0].getSource().getId()).toBe(api.getId())
    expect(handler.mock.calls[0]?.[0].getParameter('rowIndices')).toEqual([0])

    api.detachRowSelectionChange(handler, listener)
    await wrapper.findAll('.sapUiTableRowSelectionCell')[1].trigger('click')
    expect(handler).toHaveBeenCalledTimes(1)

    const genericHandler = vi.fn()
    api.attachEventOnce('rowsUpdated', genericHandler)
    api.fireRowsUpdated()
    api.fireEvent('rowsUpdated')
    expect(genericHandler).toHaveBeenCalledTimes(1)

    const eventParameters = { value: 'consumer event' }
    let event: any
    api.attachEvent('consumerEvent', (currentEvent: any) => {
      event = currentEvent
    })
    api.fireEvent('consumerEvent', eventParameters)
    expect(event.getParameters()).toBe(eventParameters)
    expect(event.getParameter('id')).toBe(api.getId())
    expect(event.getSource().getId()).toBe(api.getId())

    const reentrantHandler = vi.fn(() => api.fireEvent('reentrantRowsUpdated'))
    api.attachEventOnce('reentrantRowsUpdated', reentrantHandler)
    api.fireEvent('reentrantRowsUpdated')
    expect(reentrantHandler).toHaveBeenCalledOnce()

    const preventDefaultHandler = vi.fn((currentEvent: any) => currentEvent.preventDefault())
    api.attachEvent('cancelableConsumerEvent', preventDefaultHandler)
    expect(api.fireEvent('cancelableConsumerEvent', true)).toBe(false)
    wrapper.unmount()
  })

  it('fires cellClick before selection and lets the listener cancel the default selection', async () => {
    let api: any
    let selectedDuringCellClick: number[] = []
    const onCellClick = vi.fn((event: { defaultPrevented: boolean, preventDefault: () => void }) => {
      selectedDuringCellClick = api.getSelectedIndices()
      event.preventDefault()
    })
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows,
        selectionMode: 'MultiToggle',
        selectionBehavior: 'Row',
        onCellClick,
      },
      slots: { default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product' }) },
    })
    api = wrapper.vm as any
    await nextTick()
    const cell = wrapper.get('.sapUiTableDataCell')
    const click = new MouseEvent('click', { bubbles: true, cancelable: true })

    cell.element.dispatchEvent(click)

    expect(onCellClick).toHaveBeenCalledOnce()
    expect(selectedDuringCellClick).toEqual([])
    expect(api.getSelectedIndices()).toEqual([])
    expect(wrapper.emitted('cellClick')?.[0]?.[0]).toMatchObject({ defaultPrevented: true })
    expect(click.defaultPrevented).toBe(true)
    expect(wrapper.emitted('rowSelectionChange')).toBeUndefined()
    wrapper.unmount()
  })

  it('matches SAP pointer filtering for controls and raw interactive content', async () => {
    const onCellClick = vi.fn()
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'MultiToggle', selectionBehavior: 'Row', onCellClick },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product' }, {
          default: () => h('button', { type: 'button', class: 'sapMBtnBase' }, 'Open'),
        }),
      },
    })
    await nextTick()

    await wrapper.get('.sapMBtnBase').trigger('click')
    expect(onCellClick).not.toHaveBeenCalled()
    expect(wrapper.vm.getSelectedIndices()).toEqual([])

    await wrapper.get('.sapUiTableDataCell').trigger('click')
    expect(onCellClick).toHaveBeenCalledOnce()
    expect(wrapper.vm.getSelectedIndices()).toEqual([0])
    wrapper.unmount()

    const rawOnCellClick = vi.fn()
    const rawWrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'MultiToggle', selectionBehavior: 'Row', onCellClick: rawOnCellClick },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product' }, {
          default: () => h('button', { type: 'button' }, 'Open'),
        }),
      },
    })
    await nextTick()

    await rawWrapper.get('.sapUiTableDataCell button').trigger('click')
    expect(rawOnCellClick).toHaveBeenCalledOnce()
    expect(rawWrapper.vm.getSelectedIndices()).toEqual([0])
    rawWrapper.unmount()
  })

  it('ignores table click handling while text inside a cell is selected', async () => {
    const onCellClick = vi.fn()
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'MultiToggle', selectionBehavior: 'Row', onCellClick },
      slots: { default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product' }) },
    })
    await nextTick()
    const cell = wrapper.get('.sapUiTableDataCell')
    const selection = vi.spyOn(cell.element.ownerDocument.defaultView!, 'getSelection').mockReturnValue({ toString: () => cell.text() } as Selection)

    try {
      await cell.trigger('click')

      expect(onCellClick).not.toHaveBeenCalled()
      expect(wrapper.vm.getSelectedIndices()).toEqual([])
    }
    finally {
      selection.mockRestore()
      wrapper.unmount()
    }
  })

  it('matches pointer selection behavior for row-action cells and nested controls', async () => {
    const selectionWrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'MultiToggle', selectionBehavior: 'Row', rowActionCount: 1 },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product' }),
        rowAction: () => h('span', 'Open'),
      },
    })
    await nextTick()

    await selectionWrapper.get('.sapUiTableRowActionCell[data-ui5-row-index="0"]').trigger('click')
    expect(selectionWrapper.vm.getSelectedIndices()).toEqual([0])
    expect(selectionWrapper.emitted('cellClick')).toBeUndefined()
    selectionWrapper.unmount()

    const controlWrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'MultiToggle', selectionBehavior: 'Row', rowActionCount: 1 },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product' }),
        rowAction: () => h('button', { type: 'button' }, 'Open'),
      },
    })
    await nextTick()

    await controlWrapper.get('.sapUiTableRowActionCell button').trigger('click')
    expect(controlWrapper.vm.getSelectedIndices()).toEqual([])
    controlWrapper.unmount()
  })

  it('includes the rendered cell component instance in cell events', async () => {
    const CellControl = defineComponent({
      setup(_, { expose }) {
        expose({ controlMarker: 'cell-control' })
        return () => h('button', { type: 'button' }, 'Open')
      },
    })
    const wrapper = mount(Ui5GridTable, {
      props: { rows },
      slots: { default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product' }, { default: () => h('div', [h(CellControl)]) }) },
    })
    await nextTick()
    const cell = wrapper.get('.sapUiTableDataCell')

    await cell.trigger('click')
    await cell.trigger('contextmenu')

    expect((wrapper.emitted('cellClick')?.[0]?.[0] as { cellControl: { controlMarker: string } }).cellControl.controlMarker).toBe('cell-control')
    expect((wrapper.emitted('cellContextmenu')?.[0]?.[0] as { cellControl: { controlMarker: string } }).cellControl.controlMarker).toBe('cell-control')
    wrapper.unmount()
  })

  it('enters action mode when cell activation cannot select rows', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: {
        rows: [{ ProductId: 'P1' }],
        selectionMode: 'None',
        selectionBehavior: 'Row',
      },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'ProductId', label: 'Product ID' }, {
          default: () => h('button', { type: 'button' }, 'Open'),
        }),
      },
    })
    await nextTick()
    const cell = wrapper.get('.sapUiTableDataCell')
    const button = cell.get('button')

    try {
      ;(cell.element as HTMLElement).focus()
      await cell.trigger('keyup', { key: 'Enter' })

      expect(document.activeElement).toBe(button.element)
      expect(wrapper.vm.getSelectedIndices()).toEqual([])
    }
    finally {
      wrapper.unmount()
    }
  })

  it('includes row selectors in the action-mode Tab sequence', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: {
        rows: [{ ProductId: 'P1' }, { ProductId: 'P2' }],
        selectionMode: 'MultiToggle',
        visibleRowCount: 2,
        columnDefinitions: [{
          property: 'ProductId',
          label: 'Product ID',
          cell: ({ row }: Ui5TableCellContext) => h('input', { 'aria-label': String(row.ProductId) }),
        }],
      },
    })
    const cell = wrapper.get('.sapUiTableDataCell[data-ui5-row-index="0"]')
    const input = cell.get('input')

    try {
      ;(cell.element as HTMLElement).focus()
      const f2 = new KeyboardEvent('keydown', { key: 'F2', bubbles: true, cancelable: true })
      cell.element.dispatchEvent(f2)
      expect(f2.defaultPrevented).toBe(true)
      expect(document.activeElement).toBe(input.element)

      const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
      input.element.dispatchEvent(tab)

      expect(tab.defaultPrevented).toBe(true)
      expect(document.activeElement).toBe(wrapper.get('.sapUiTableRowSelectionCell[data-ui5-row-index="1"]').element)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('returns focus to the cell at the end of action mode before Tab leaves the table', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: {
        rows: [{ ProductId: 'P1' }],
        visibleRowCount: 1,
        columnDefinitions: [{
          property: 'ProductId',
          label: 'Product ID',
          cell: ({ row }: Ui5TableCellContext) => h('input', { 'aria-label': String(row.ProductId) }),
        }],
      },
    })
    const cell = wrapper.get('.sapUiTableDataCell[data-ui5-row-index="0"]')
    const input = cell.get('input')

    try {
      ;(cell.element as HTMLElement).focus()
      cell.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'F2', bubbles: true, cancelable: true }))
      expect(document.activeElement).toBe(input.element)

      const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
      input.element.dispatchEvent(tab)

      expect(tab.defaultPrevented).toBe(true)
      expect(document.activeElement).toBe(cell.element)

      const exitTable = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
      cell.element.dispatchEvent(exitTable)

      expect(exitTable.defaultPrevented).toBe(false)
      expect(document.activeElement).toBe(wrapper.get('.sapUiTableCtrlAfter').element)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('activates data cells with Enter or Space according to selection behavior', async () => {
    const keyboardRows = [{ ProductId: 'P1', Name: 'Product 1' }, { ProductId: 'P2', Name: 'Product 2' }]
    const selectable = mount(Ui5GridTable, {
      props: {
        rows: keyboardRows,
        selectionMode: 'MultiToggle',
        selectionBehavior: 'Row',
        columnDefinitions: [{ property: 'ProductId', label: 'Product ID' }],
      },
    })
    const firstCell = selectable.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="0"]')
    const space = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })
    firstCell.element.dispatchEvent(space)
    await firstCell.trigger('keyup', { key: ' ' })

    expect(space.defaultPrevented).toBe(true)
    expect(selectable.vm.getSelectedIndices()).toEqual([0])
    expect(selectable.emitted('cellClick')?.[0]?.[0]).toMatchObject({ rowIndex: 0, columnIndex: 0 })
    expect(selectable.emitted('rowSelectionChange')?.[0]?.[0]).toMatchObject({ rowIndices: [0], userInteraction: true })

    await firstCell.trigger('keydown', { key: 'Enter' })
    await firstCell.trigger('keyup', { key: 'Enter' })
    expect(selectable.vm.getSelectedIndices()).toEqual([])
    selectable.unmount()

    const actionButton = h('button', { type: 'button' }, 'Edit')
    const actionMode = mount(Ui5GridTable, {
      attachTo: document.body,
      props: {
        rows: [{ ProductId: 'P1' }],
        selectionMode: 'MultiToggle',
        selectionBehavior: 'RowSelector',
        columnDefinitions: [{ property: 'ProductId', label: 'Product ID', cell: () => actionButton }],
      },
    })
    const actionCell = actionMode.get('.sapUiTableDataCell')
    ;(actionCell.element as HTMLElement).focus()
    await actionCell.trigger('keydown', { key: 'Enter' })
    await actionCell.trigger('keyup', { key: 'Enter' })

    expect(document.activeElement).toBe(actionCell.get('button').element)
    expect(actionMode.vm.getSelectedIndices()).toEqual([])
    actionMode.unmount()
  })

  it('moves row-selector focus and extends or contracts selection with Shift+Arrow', async () => {
    const keyboardRows = Array.from({ length: 3 }, (_, index) => ({ ProductId: `P${index}`, Name: `Product ${index}` }))
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows: keyboardRows, selectionMode: 'MultiToggle', visibleRowCount: 2 },
    })
    const selector = (index: number) => wrapper.get(`.sapUiTableRowSelectionCell[data-ui5-row-index="${index}"]`)

    await selector(0).trigger('click')
    await selector(0).trigger('keydown', { key: 'Shift', shiftKey: true })
    await selector(0).trigger('keydown', { key: 'ArrowDown', shiftKey: true })
    expect(wrapper.vm.getSelectedIndices()).toEqual([0, 1])
    expect(document.activeElement).toBe(selector(1).element)

    await selector(1).trigger('keydown', { key: 'ArrowDown', shiftKey: true })
    await nextTick()
    expect(wrapper.vm.getSelectedIndices()).toEqual([0, 1, 2])
    expect(document.activeElement).toBe(selector(2).element)

    await selector(2).trigger('keydown', { key: 'ArrowUp', shiftKey: true })
    await nextTick()
    expect(wrapper.vm.getSelectedIndices()).toEqual([0, 1])
    expect(wrapper.emitted('rowSelectionChange')?.at(-1)?.[0]).toMatchObject({ rowIndex: 1, rowIndices: [2], userInteraction: true })

    await selector(1).trigger('keyup', { key: 'Shift' })
    await selector(1).trigger('keydown', { key: 'ArrowDown' })
    await nextTick()
    expect(wrapper.get('.sapUiTableRowSelectionCell:focus').attributes('data-ui5-row-index')).toBe('2')
    expect(wrapper.vm.getSelectedIndices()).toEqual([0, 1])
    wrapper.unmount()
  })

  it('delegates keyboard selection ranges and Shift+Space to a SelectionPlugin', async () => {
    const keyboardRows = Array.from({ length: 3 }, (_, index) => ({ ProductId: `P${index}`, Name: `Product ${index}` }))
    const selectedIndices = new Set<number>([0])
    const selectionPlugin = {
      type: 'sap.ui.table.plugins.MultiSelectionPlugin',
      isA: (type: string) => type === 'sap.ui.table.plugins.SelectionPlugin',
      isSelected: (row: { getIndex: () => number }) => selectedIndices.has(row.getIndex()),
      setSelected: vi.fn((row: { getIndex: () => number }, selected: boolean) => {
        if (selected)
          selectedIndices.add(row.getIndex())
        else selectedIndices.delete(row.getIndex())
      }),
    }
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows: keyboardRows, selectionMode: 'MultiToggle', visibleRowCount: 3, plugins: [selectionPlugin] },
    })
    const selector = (index: number) => wrapper.get(`.sapUiTableRowSelectionCell[data-ui5-row-index="${index}"]`)

    await selector(0).trigger('keydown', { key: 'Shift', shiftKey: true })
    await selector(0).trigger('keydown', { key: 'ArrowDown', shiftKey: true })
    expect(selectedIndices).toEqual(new Set([0, 1]))
    expect(selectionPlugin.setSelected).toHaveBeenCalledWith(expect.objectContaining({ getIndex: expect.any(Function) }), true)

    await selector(2).trigger('keyup', { key: ' ', shiftKey: true })
    expect(selectedIndices).toEqual(new Set([0, 1, 2]))
    expect(selectionPlugin.setSelected).toHaveBeenLastCalledWith(expect.objectContaining({ getIndex: expect.any(Function) }), true)
    wrapper.unmount()
  })

  it('blocks Shift+Arrow row-selector navigation in Single selection mode', async () => {
    const keyboardRows = Array.from({ length: 3 }, (_, index) => ({ ProductId: `P${index}`, Name: `Product ${index}` }))
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows: keyboardRows, selectionMode: 'Single', visibleRowCount: 2 },
    })
    const selector = (index: number) => wrapper.get(`.sapUiTableRowSelectionCell[data-ui5-row-index="${index}"]`)

    ;(selector(0).element as HTMLElement).focus()
    await selector(0).trigger('keydown', { key: 'Shift', shiftKey: true })
    await selector(0).trigger('keydown', { key: 'ArrowDown', shiftKey: true })
    await nextTick()

    expect(document.activeElement).toBe(selector(0).element)
    expect(wrapper.vm.getSelectedIndices()).toEqual([])
    wrapper.unmount()
  })

  it('blocks Shift+Arrow data-cell navigation in Single selection mode', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: {
        rows: Array.from({ length: 3 }, (_, index) => ({ ProductId: `P${index}`, Name: `Product ${index}` })),
        selectionMode: 'Single',
        visibleRowCount: 2,
        columnDefinitions: [{ property: 'ProductId', label: 'Product ID' }],
      },
    })
    const cell = (index: number) => wrapper.get(`.sapUiTableDataCell[data-ui5-row-index="${index}"][data-ui5-column-index="0"]`)

    ;(cell(0).element as HTMLElement).focus()
    await cell(0).trigger('keydown', { key: 'Shift', shiftKey: true })
    await cell(0).trigger('keydown', { key: 'ArrowDown', shiftKey: true })
    await nextTick()

    expect(document.activeElement).toBe(cell(0).element)
    expect(wrapper.vm.getSelectedIndices()).toEqual([])
    wrapper.unmount()
  })

  it('keeps normal Tab navigation from a row selector after F2 when there are no controls', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: {
        rows: Array.from({ length: 4 }, (_, index) => ({ ProductId: `P${index}` })),
        selectionMode: 'Single',
        visibleRowCount: 2,
        columnDefinitions: [{ property: 'ProductId', label: 'Product ID' }],
      },
    })
    const selector = (index: number) => wrapper.get(`.sapUiTableRowSelectionCell[data-ui5-row-index="${index}"]`)
    try {
      ;(selector(0).element as HTMLElement).focus()
      const f2 = new KeyboardEvent('keydown', { key: 'F2', bubbles: true, cancelable: true })
      selector(0).element.dispatchEvent(f2)
      expect(f2.defaultPrevented).toBe(true)

      const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
      selector(0).element.dispatchEvent(tab)
      await nextTick()
      expect(tab.defaultPrevented).toBe(false)
      expect(document.activeElement).toBe(wrapper.get('.sapUiTableCtrlAfter').element)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('does not enter action mode from a data cell without interactive controls', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: {
        rows: Array.from({ length: 4 }, (_, index) => ({ ProductId: `P${index}` })),
        selectionMode: 'Single',
        visibleRowCount: 2,
        columnDefinitions: [{ property: 'ProductId', label: 'Product ID' }],
      },
    })
    const cell = wrapper.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="0"]')

    try {
      ;(cell.element as HTMLElement).focus()
      const f2 = new KeyboardEvent('keydown', { key: 'F2', bubbles: true, cancelable: true })
      cell.element.dispatchEvent(f2)
      expect(f2.defaultPrevented).toBe(true)
      expect(document.activeElement).toBe(cell.element)

      const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
      cell.element.dispatchEvent(tab)
      await nextTick()
      expect(tab.defaultPrevented).toBe(false)
      expect(document.activeElement).toBe(wrapper.get('.sapUiTableCtrlAfter').element)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('exits normal-mode Tab from row selectors and returns to the header with Shift+Tab', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: {
        rows: [{ ProductId: 'P1' }, { ProductId: 'P2' }],
        selectionMode: 'Single',
        columnDefinitions: [{ property: 'ProductId', label: 'Product ID' }],
      },
    })
    const selector = wrapper.get('.sapUiTableRowSelectionCell[data-ui5-row-index="0"]')
    const selectionHeader = wrapper.get('.sapUiTableRowSelectionHeaderCell')
    const firstDataCell = wrapper.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="0"]')
    const lastDataCell = wrapper.get('.sapUiTableDataCell[data-ui5-row-index="1"][data-ui5-column-index="0"]')
    const controlBefore = wrapper.get('.sapUiTableCtrlBefore')
    const controlAfter = wrapper.get('.sapUiTableCtrlAfter')

    try {
      ;(lastDataCell.element as HTMLElement).focus()
      ;(selector.element as HTMLElement).focus()
      const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
      selector.element.dispatchEvent(tab)
      await nextTick()
      expect(tab.defaultPrevented).toBe(false)
      expect(document.activeElement).toBe(controlAfter.element)

      ;(selector.element as HTMLElement).focus()
      const shiftTab = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true })
      selector.element.dispatchEvent(shiftTab)
      await nextTick()
      expect(shiftTab.defaultPrevented).toBe(true)
      expect(document.activeElement).toBe(selectionHeader.element)

      const headerTab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
      selectionHeader.element.dispatchEvent(headerTab)
      await nextTick()
      expect(headerTab.defaultPrevented).toBe(true)
      expect(document.activeElement).toBe(lastDataCell.element)

      const headerShiftTab = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true })
      firstDataCell.element.dispatchEvent(headerShiftTab)
      await nextTick()
      expect(headerShiftTab.defaultPrevented).toBe(true)
      expect(document.activeElement).toBe(wrapper.get('.sapUiTableHeaderDataCell[data-ui5-column-index="0"]').element)

      const exitTable = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true })
      wrapper.get('.sapUiTableHeaderDataCell[data-ui5-column-index="0"]').element.dispatchEvent(exitTable)
      await nextTick()
      expect(exitTable.defaultPrevented).toBe(false)
      expect(document.activeElement).toBe(controlBefore.element)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('hands normal-mode Tab from a data cell to the content boundary instead of entering cell controls', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: {
        rows: [{ ProductId: 'P1' }],
        columnDefinitions: [{ property: 'ProductId', label: 'Product ID', cell: () => h('button', { type: 'button' }, 'Edit') }],
      },
    })
    const cell = wrapper.get('.sapUiTableDataCell')
    const controlAfter = wrapper.get('.sapUiTableCtrlAfter')

    try {
      ;(cell.element as HTMLElement).focus()
      const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
      cell.element.dispatchEvent(tab)
      await nextTick()
      expect(tab.defaultPrevented).toBe(false)
      expect(document.activeElement).toBe(controlAfter.element)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('tabs through action-mode selectors and controls and scrolls at the visible row boundary', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: {
        rows: Array.from({ length: 3 }, (_, index) => ({ ProductId: `P${index}` })),
        selectionMode: 'MultiToggle',
        visibleRowCount: 2,
        columnDefinitions: [{ property: 'ProductId', label: 'Product ID', cell: () => h('button', { type: 'button' }, 'Edit') }],
      },
    })
    const button = (index: number) => wrapper.get(`.sapUiTableDataCell[data-ui5-row-index="${index}"] button`)

    try {
      ;(button(0).element as HTMLElement).focus()
      const firstTab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
      button(0).element.dispatchEvent(firstTab)
      await nextTick()
      expect(firstTab.defaultPrevented).toBe(true)
      expect(document.activeElement).toBe(wrapper.get('.sapUiTableRowSelectionCell[data-ui5-row-index="1"]').element)
      expect(wrapper.vm.getFirstVisibleRow()).toBe(0)

      const secondTab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
      wrapper.get('.sapUiTableRowSelectionCell[data-ui5-row-index="1"]').element.dispatchEvent(secondTab)
      await nextTick()
      expect(secondTab.defaultPrevented).toBe(true)
      expect(document.activeElement).toBe(button(1).element)

      const boundaryTab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
      button(1).element.dispatchEvent(boundaryTab)
      await nextTick()
      await nextTick()
      expect(boundaryTab.defaultPrevented).toBe(true)
      expect(wrapper.vm.getFirstVisibleRow()).toBe(1)
      const lastRowSelector = wrapper.get('.sapUiTableRowSelectionCell[data-ui5-row-index="2"]').element
      expect(document.activeElement).toBe(lastRowSelector)

      const lastRowControlTab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
      lastRowSelector.dispatchEvent(lastRowControlTab)
      expect(document.activeElement).toBe(button(2).element)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('extends Shift+Arrow selection across grouped header rows', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: {
        rows: [
          { Category: 'B', Name: 'B1' },
          { Category: 'A', Name: 'A1' },
          { Category: 'A', Name: 'A2' },
        ],
        enableGrouping: true,
        groupBy: 'Category',
        selectionMode: 'MultiToggle',
      },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'Category', label: 'Category', sortProperty: 'Category' }),
          h(Ui5TableColumn, { property: 'Name', label: 'Name', sortProperty: 'Name' }),
        ],
      },
    })
    await nextTick()
    const groupRows = wrapper.findAll('.sapUiTableCtrl tr.sapUiTableGroupHeaderRow')
    const lastGroupHeaderIndex = Number(groupRows.at(-1)?.attributes('data-ui5-row-index'))
    const startingRowIndex = lastGroupHeaderIndex - 1
    const targetRowIndex = lastGroupHeaderIndex + 1
    const startingSelector = wrapper.get(`.sapUiTableRowSelectionCell[data-ui5-row-index="${startingRowIndex}"]`)
    const targetSelector = wrapper.get(`.sapUiTableRowSelectionCell[data-ui5-row-index="${targetRowIndex}"]`)

    await startingSelector.trigger('click')
    await startingSelector.trigger('keydown', { key: 'Shift', shiftKey: true })
    await startingSelector.trigger('keydown', { key: 'ArrowDown', shiftKey: true })
    await nextTick()

    expect(wrapper.vm.getSelectedIndices()).toEqual([2, 4])
    expect(targetSelector.element.closest('[role="row"]')?.getAttribute('aria-selected')).toBe('true')
    expect(document.activeElement).toBe(targetSelector.element)
    expect(groupRows.at(-1)?.attributes('aria-selected')).toBeUndefined()

    await targetSelector.trigger('keydown', { key: 'ArrowUp', shiftKey: true })
    await nextTick()

    expect(wrapper.vm.getSelectedIndices()).toEqual([2])
    expect(document.activeElement).toBe(startingSelector.element)
    wrapper.unmount()
  })

  it.each(['.sapUiTableDataCell', '.sapUiTableRowSelectionHeaderCell'])('matches Ctrl+A and Ctrl+Shift+A from %s', async (selector) => {
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows,
        selectionMode: 'MultiToggle',
        enableSelectAll: true,
        columnDefinitions: [{
          property: 'Name',
          label: 'Product',
          cell: () => h('input', { type: 'text', value: 'selectable text' }),
        }],
      },
    })
    await nextTick()
    const cell = wrapper.get(selector)
    const ctrlA = new KeyboardEvent('keydown', { key: 'a', ctrlKey: true, bubbles: true, cancelable: true })
    cell.element.dispatchEvent(ctrlA)

    expect(ctrlA.defaultPrevented).toBe(true)
    expect(wrapper.vm.getSelectedIndices()).toEqual(rows.map((_, index) => index))

    const ctrlShiftA = new KeyboardEvent('keydown', { key: 'a', ctrlKey: true, shiftKey: true, bubbles: true, cancelable: true })
    cell.element.dispatchEvent(ctrlShiftA)

    expect(ctrlShiftA.defaultPrevented).toBe(true)
    expect(wrapper.vm.getSelectedIndices()).toEqual([])

    const input = wrapper.get('.sapUiTableDataCell input')
    const inputCtrlA = new KeyboardEvent('keydown', { key: 'a', ctrlKey: true, bubbles: true, cancelable: true })
    input.element.dispatchEvent(inputCtrlA)

    expect(inputCtrlA.defaultPrevented).toBe(false)
    expect(wrapper.vm.getSelectedIndices()).toEqual([])
    wrapper.unmount()
  })

  it.each(['.sapUiTableDataCell', '.sapUiTableRowSelectionHeaderCell'])('delegates selection shortcuts from %s to the active SelectionPlugin', async (selector) => {
    const selectedIndices = new Set<number>()
    const selectionPlugin = {
      type: 'sap.ui.table.plugins.MultiSelectionPlugin',
      isA: (type: string) => type === 'sap.ui.table.plugins.SelectionPlugin',
      isSelected: (row: { getIndex: () => number }) => selectedIndices.has(row.getIndex()),
      onKeyboardShortcut: vi.fn((type: 'toggle' | 'clear') => {
        if (type === 'clear' || rows.every((_, index) => selectedIndices.has(index))) {
          selectedIndices.clear()
        }
        else {
          rows.forEach((_, index) => selectedIndices.add(index))
        }
      }),
      selectAll: vi.fn(() => selectedIndices.add(0)),
      clearSelection: vi.fn(() => selectedIndices.clear()),
    }
    const wrapper = mount(Ui5GridTable, {
      props: { rows, plugins: [selectionPlugin] },
      slots: { default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product' }) },
    })
    await nextTick()

    const cell = wrapper.get(selector)
    const ctrlA = new KeyboardEvent('keydown', { key: 'a', ctrlKey: true, bubbles: true, cancelable: true })
    cell.element.dispatchEvent(ctrlA)
    expect(ctrlA.defaultPrevented).toBe(true)
    expect(selectionPlugin.onKeyboardShortcut).toHaveBeenNthCalledWith(1, 'toggle')
    expect(selectionPlugin.selectAll).not.toHaveBeenCalled()
    expect([...selectedIndices]).toEqual(rows.map((_, index) => index))
    await nextTick()
    expect(wrapper.findAll('.ui5-grid-table-scroll tr.sapUiTableContentRow[aria-selected="true"]')).toHaveLength(rows.length)

    const ctrlShiftA = new KeyboardEvent('keydown', { key: 'a', ctrlKey: true, shiftKey: true, bubbles: true, cancelable: true })
    cell.element.dispatchEvent(ctrlShiftA)
    expect(ctrlShiftA.defaultPrevented).toBe(true)
    expect(selectionPlugin.onKeyboardShortcut).toHaveBeenNthCalledWith(2, 'clear')
    expect(selectionPlugin.clearSelection).not.toHaveBeenCalled()
    expect([...selectedIndices]).toEqual([])
    await nextTick()
    expect(wrapper.findAll('.ui5-grid-table-scroll tr.sapUiTableContentRow[aria-selected="true"]')).toHaveLength(0)

    wrapper.unmount()
  })

  it('navigates focused data cells with arrows across columns and virtual rows', async () => {
    const keyboardRows = Array.from({ length: 3 }, (_, index) => ({ ProductId: `P${index}`, Name: `Product ${index}` }))
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows: keyboardRows, visibleRowCount: 2, rowActionCount: 1 },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'ProductId', label: 'Product ID' }),
          h(Ui5TableColumn, { property: 'Name', label: 'Product' }),
        ],
        rowAction: () => h('span', 'Open'),
      },
    })
    await nextTick()
    const cell = (rowIndex: number, columnIndex: number) => wrapper.get(`tr[data-ui5-row-index="${rowIndex}"] .sapUiTableDataCell[data-ui5-column-index="${columnIndex}"]`)
    const rowActionCell = (rowIndex: number) => wrapper.get(`.sapUiTableRowActionCell[data-ui5-row-index="${rowIndex}"]`)

    const startingCell = cell(0, 0)
    expect(startingCell.attributes('tabindex')).toBe('-1')
    const startingElement = startingCell.element as HTMLElement
    startingElement.focus()
    await cell(0, 0).trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement).toBe(cell(0, 1).element)

    await cell(0, 1).trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(cell(1, 1).element)
    await cell(1, 1).trigger('keydown', { key: 'ArrowDown' })
    await nextTick()
    expect(document.activeElement).toBe(cell(2, 1).element)
    expect(wrapper.vm.getFirstVisibleRow()).toBe(1)

    await cell(2, 1).trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement).toBe(rowActionCell(2).element)
    await rowActionCell(2).trigger('keydown', { key: 'ArrowLeft' })
    expect(document.activeElement).toBe(cell(2, 1).element)
    wrapper.unmount()
  })

  it('matches SAP keyboard activation and row selection in row-action cells', async () => {
    const rows = [{ ProductId: 'P1' }]
    const selectionWrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows, rowActionCount: 1, selectionBehavior: 'Row' },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'ProductId', label: 'Product ID' }),
        rowAction: () => h('button', 'Open'),
      },
    })
    await nextTick()

    const selectionCell = selectionWrapper.get('.sapUiTableRowActionCell[data-ui5-row-index="0"]')
    ;(selectionCell.element as HTMLElement).focus()
    await selectionCell.trigger('keyup', { key: 'Enter' })
    expect(selectionWrapper.vm.getSelectedIndices()).toEqual([0])
    expect(selectionWrapper.emitted('cellClick')).toBeUndefined()
    selectionWrapper.unmount()

    const actionWrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows, rowActionCount: 1, selectionMode: 'None' },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'ProductId', label: 'Product ID' }),
        rowAction: () => h('button', 'Open'),
      },
    })
    await nextTick()

    const actionCell = actionWrapper.get('.sapUiTableRowActionCell[data-ui5-row-index="0"]')
    ;(actionCell.element as HTMLElement).focus()
    await actionCell.trigger('keyup', { key: 'Enter' })
    expect(document.activeElement).toBe(actionCell.get('button').element)
    actionWrapper.unmount()
  })

  it('navigates between last data cell and row actions in RTL direction', async () => {
    const previousDirection = document.documentElement.dir
    document.documentElement.dir = 'rtl'
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows: [{ ProductId: 'P1', Name: 'Product 1' }], rowActionCount: 1, selectionMode: 'None' },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'ProductId', label: 'Product ID' }),
          h(Ui5TableColumn, { property: 'Name', label: 'Product' }),
        ],
        rowAction: () => h('span', 'Open'),
      },
    })
    await nextTick()
    const lastDataCell = wrapper.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="1"]')
    const rowActionCell = wrapper.get('.sapUiTableRowActionCell[data-ui5-row-index="0"]')

    try {
      ;(lastDataCell.element as HTMLElement).focus()
      await lastDataCell.trigger('keydown', { key: 'ArrowLeft' })
      expect(document.activeElement).toBe(rowActionCell.element)

      await rowActionCell.trigger('keydown', { key: 'ArrowRight' })
      expect(document.activeElement).toBe(lastDataCell.element)
    }
    finally {
      wrapper.unmount()
      document.documentElement.dir = previousDirection
    }
  })

  it('moves vertically through row-action cells while preserving the focused column', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows: Array.from({ length: 6 }, (_, index) => ({ ProductId: `P${index}` })), visibleRowCount: 3, rowActionCount: 1, selectionMode: 'None' },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'ProductId', label: 'Product ID' }),
        rowAction: () => h('span', 'Open'),
      },
    })
    await nextTick()
    const rowActionCell = (rowIndex: number) => wrapper.get(`.sapUiTableRowActionCell[data-ui5-row-index="${rowIndex}"]`)

    try {
      const first = rowActionCell(0)
      ;(first.element as HTMLElement).focus()
      await first.trigger('keydown', { key: 'ArrowDown' })
      expect(document.activeElement).toBe(rowActionCell(1).element)

      await rowActionCell(1).trigger('keydown', { key: 'ArrowDown' })
      expect(document.activeElement).toBe(rowActionCell(2).element)

      await rowActionCell(2).trigger('keydown', { key: 'ArrowUp' })
      expect(document.activeElement).toBe(rowActionCell(1).element)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('reverses horizontal data-cell navigation in RTL mode', async () => {
    const previousDirection = document.documentElement.dir
    document.documentElement.dir = 'rtl'
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows: [{ ProductId: 'P1', Name: 'Product 1' }] },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'ProductId', label: 'Product ID' }),
          h(Ui5TableColumn, { property: 'Name', label: 'Product' }),
        ],
      },
    })
    await nextTick()
    const cell = (columnIndex: number) => wrapper.get(`tr[data-ui5-row-index="0"] .sapUiTableDataCell[data-ui5-column-index="${columnIndex}"]`)
    const header = (columnIndex: number) => wrapper.get(`.sapUiTableHeaderDataCell[data-ui5-column-index="${columnIndex}"]`)
    const rowSelector = wrapper.get('.sapUiTableRowSelectionCell[data-ui5-row-index="0"]')
    const selectAll = wrapper.get('.ui5-grid-table-select-all')

    try {
      const rightCell = cell(1)
      const rightCellElement = rightCell.element as HTMLElement
      rightCellElement.focus()
      await rightCell.trigger('keydown', { key: 'ArrowRight' })
      expect(document.activeElement).toBe(cell(0).element)

      await cell(0).trigger('keydown', { key: 'ArrowLeft' })
      expect(document.activeElement).toBe(cell(1).element)

      ;(header(0).element as HTMLElement).focus()
      await header(0).trigger('keydown', { key: 'ArrowRight' })
      expect(document.activeElement).toBe(selectAll.element)

      await selectAll.trigger('keydown', { key: 'ArrowLeft' })
      expect(document.activeElement).toBe(header(0).element)

      ;(header(0).element as HTMLElement).focus()
      await header(0).trigger('keydown', { key: 'ArrowLeft' })
      expect(document.activeElement).toBe(header(1).element)

      ;(cell(0).element as HTMLElement).focus()
      await cell(0).trigger('keydown', { key: 'ArrowRight' })
      expect(document.activeElement).toBe(rowSelector.element)

      await rowSelector.trigger('keydown', { key: 'ArrowLeft' })
      expect(document.activeElement).toBe(cell(0).element)
    }
    finally {
      wrapper.unmount()
      document.documentElement.dir = previousDirection
    }
  })

  it('moves horizontal focus between headers, Select All, row selectors, and data cells', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows: [{ Product: 'Notebook', Supplier: 'Acme' }], selectionMode: 'MultiToggle' },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'Product', label: 'Product' }),
          h(Ui5TableColumn, { property: 'Supplier', label: 'Supplier' }),
        ],
      },
    })
    await nextTick()
    const header = (columnIndex: number) => wrapper.get(`.sapUiTableHeaderDataCell[data-ui5-column-index="${columnIndex}"]`)
    const dataCell = (columnIndex: number) => wrapper.get(`.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="${columnIndex}"]`)
    const rowSelector = wrapper.get('.sapUiTableRowSelectionCell[data-ui5-row-index="0"]')
    const selectAll = wrapper.get('.ui5-grid-table-select-all')

    try {
      ;(header(0).element as HTMLElement).focus()
      await header(0).trigger('keydown', { key: 'ArrowLeft' })
      expect(document.activeElement).toBe(selectAll.element)

      await selectAll.trigger('keydown', { key: 'ArrowRight' })
      expect(document.activeElement).toBe(header(0).element)

      await header(0).trigger('keydown', { key: 'ArrowRight' })
      expect(document.activeElement).toBe(header(1).element)

      ;(rowSelector.element as HTMLElement).focus()
      await rowSelector.trigger('keydown', { key: 'ArrowRight' })
      expect(document.activeElement).toBe(dataCell(0).element)

      await dataCell(0).trigger('keydown', { key: 'ArrowLeft' })
      expect(document.activeElement).toBe(rowSelector.element)

      ;(selectAll.element as HTMLElement).focus()
      await selectAll.trigger('keydown', { key: 'ArrowDown' })
      expect(document.activeElement).toBe(rowSelector.element)

      await rowSelector.trigger('keydown', { key: 'ArrowUp' })
      expect(document.activeElement).toBe(selectAll.element)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('tabs from a column header to the no-data container and back to the same header', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows: [] },
      slots: { default: () => [h(Ui5TableColumn, { property: 'a', label: 'A' }), h(Ui5TableColumn, { property: 'b', label: 'B' })] },
    })
    await nextTick()
    const header = wrapper.get('.sapUiTableHeaderDataCell[data-ui5-column-index="1"]')
    const noData = wrapper.get('.sapUiTableCtrlEmpty')
    expect(wrapper.classes()).toContain('sapUiTableEmpty')
    expect(wrapper.find('.sapUiTableEmptyRow').exists()).toBe(false)
    expect(noData.get('.sapUiTableCtrlEmptyMsg').text()).toBe('No data')
    expect(noData.attributes('role')).toBe('gridcell')
    expect(noData.attributes('aria-labelledby')).toBe(noData.get('.sapUiTableCtrlEmptyMsg').attributes('id'))
    ;(header.element as HTMLElement).focus()
    await header.trigger('keydown', { key: 'Tab' })
    expect(document.activeElement).toBe(noData.element)
    await noData.trigger('keydown', { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(header.element)
    wrapper.unmount()
  })

  it('stops Home and End at fixed-column boundaries before table edges and row actions', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows: [{ a: 'A', b: 'B', c: 'C', d: 'D' }], fixedColumnCount: 2, rowActionCount: 1, selectionMode: 'MultiToggle' },
      slots: {
        default: () => ['a', 'b', 'c', 'd'].map(property => h(Ui5TableColumn, { property, label: property })),
        rowAction: () => h('button', 'Open'),
      },
    })
    await nextTick()
    const data = (index: number) => wrapper.get(`.sapUiTableDataCell[data-ui5-column-index="${index}"]`)
    const header = (index: number) => wrapper.get(`.sapUiTableHeaderDataCell[data-ui5-column-index="${index}"]`)
    const action = wrapper.get('.sapUiTableRowActionCell[data-ui5-row-index="0"]')
    const actionHeader = wrapper.get('.sapUiTableRowActionHeaderCell')
    try {
      ;(data(3).element as HTMLElement).focus()
      await data(3).trigger('keydown', { key: 'Home' })
      expect(document.activeElement).toBe(data(2).element)
      await data(2).trigger('keydown', { key: 'Home' })
      expect(document.activeElement).toBe(data(0).element)
      await data(0).trigger('keydown', { key: 'End' })
      expect(document.activeElement).toBe(data(1).element)
      await data(1).trigger('keydown', { key: 'End' })
      expect(document.activeElement).toBe(data(3).element)
      await data(3).trigger('keydown', { key: 'End' })
      expect(document.activeElement).toBe(action.element)
      await action.trigger('keydown', { key: 'Home' })
      expect(document.activeElement).toBe(data(2).element)
      ;(header(3).element as HTMLElement).focus()
      await header(3).trigger('keydown', { key: 'Home' })
      expect(document.activeElement).toBe(header(2).element)
      await header(2).trigger('keydown', { key: 'Home' })
      expect(document.activeElement).toBe(header(0).element)
      await header(0).trigger('keydown', { key: 'End' })
      expect(document.activeElement).toBe(header(1).element)
      await header(1).trigger('keydown', { key: 'End' })
      expect(document.activeElement).toBe(header(3).element)
      await header(3).trigger('keydown', { key: 'End' })
      expect(document.activeElement).toBe(actionHeader.element)
      await actionHeader.trigger('keydown', { key: 'Home' })
      expect(document.activeElement).toBe(header(2).element)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('skips a spanning header that already reaches the end of the fixed region', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows: [{ a: 'A', b: 'B', c: 'C' }], fixedColumnCount: 2 },
      slots: { default: () => [
        h(Ui5TableColumn, { property: 'a', multiLabels: ['Fixed', 'A'], headerSpan: [2, 1] }),
        h(Ui5TableColumn, { property: 'b', multiLabels: ['Fixed', 'B'] }),
        h(Ui5TableColumn, { property: 'c', multiLabels: ['Scroll', 'C'] }),
      ] },
    })
    await nextTick()
    const group = wrapper.get('.sapUiTableHeaderDataCell[data-ui5-header-row-index="0"][data-ui5-column-index="0"]')
    ;(group.element as HTMLElement).focus()
    await group.trigger('keydown', { key: 'End' })
    expect(document.activeElement).toBe(wrapper.get('.sapUiTableHeaderDataCell[data-ui5-header-row-index="0"][data-ui5-column-index="2"]').element)
    wrapper.unmount()
  })

  it('matches SAP Home and End navigation across row selectors, headers, and table bounds', async () => {
    const keyboardRows = Array.from({ length: 3 }, (_, index) => ({ ProductId: `P${index}`, Name: `Product ${index}`, Category: `Category ${index}` }))
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows: keyboardRows, visibleRowCount: 2, selectionMode: 'MultiToggle' },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'ProductId', label: 'Product ID' }),
          h(Ui5TableColumn, { property: 'Name', label: 'Product' }),
          h(Ui5TableColumn, { property: 'Category', label: 'Category' }),
        ],
      },
    })
    await nextTick()
    const cell = (rowIndex: number, columnIndex: number) => wrapper.get(`tr[data-ui5-row-index="${rowIndex}"] .sapUiTableDataCell[data-ui5-column-index="${columnIndex}"]`)

    try {
      const startingCell = cell(1, 1)
      const startingElement = startingCell.element as HTMLElement
      startingElement.focus()
      await startingCell.trigger('keydown', { key: 'Home' })
      expect(document.activeElement).toBe(cell(1, 0).element)

      await cell(1, 0).trigger('keydown', { key: 'End' })
      expect(document.activeElement).toBe(cell(1, 2).element)

      await cell(1, 0).trigger('keydown', { key: 'End', ctrlKey: true })
      await nextTick()
      expect(document.activeElement).toBe(cell(2, 0).element)

      await cell(2, 2).trigger('keydown', { key: 'Home', ctrlKey: true })
      expect(document.activeElement).toBe(wrapper.get('.sapUiTableHeaderDataCell[data-ui5-column-index="2"]').element)

      const firstRowSelector = wrapper.get('.sapUiTableRowSelectionCell[data-ui5-row-index="1"]')
      ;(cell(1, 0).element as HTMLElement).focus()
      await cell(1, 0).trigger('keydown', { key: 'Home' })
      expect(document.activeElement).toBe(firstRowSelector.element)

      await firstRowSelector.trigger('keydown', { key: 'End' })
      expect(document.activeElement).toBe(cell(1, 0).element)

      const selectAll = wrapper.get('.ui5-grid-table-select-all')
      ;(firstRowSelector.element as HTMLElement).focus()
      await firstRowSelector.trigger('keydown', { key: 'Home', ctrlKey: true })
      expect(document.activeElement).toBe(selectAll.element)

      ;(firstRowSelector.element as HTMLElement).focus()
      await firstRowSelector.trigger('keydown', { key: 'End', ctrlKey: true })
      await nextTick()
      expect(document.activeElement).toBe(wrapper.get('.sapUiTableRowSelectionCell[data-ui5-row-index="2"]').element)

      ;(selectAll.element as HTMLElement).focus()
      await selectAll.trigger('keydown', { key: 'End' })
      expect(document.activeElement).toBe(wrapper.get('.sapUiTableHeaderDataCell[data-ui5-column-index="0"]').element)

      const firstHeader = wrapper.get('.sapUiTableHeaderDataCell[data-ui5-column-index="0"]')
      ;(selectAll.element as HTMLElement).focus()
      await selectAll.trigger('keydown', { key: 'Home' })
      expect(document.activeElement).toBe(firstHeader.element)

      ;(firstHeader.element as HTMLElement).focus()
      await firstHeader.trigger('keydown', { key: 'Home' })
      expect(document.activeElement).toBe(selectAll.element)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('moves vertically through multi-level headers and between headers and data rows', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows: [{ Product: 'Notebook', Supplier: 'Acme' }] },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'Product', label: 'Product', multiLabels: ['Products', 'Product'], headerSpan: [2, 1] }),
          h(Ui5TableColumn, { property: 'Supplier', label: 'Supplier', multiLabels: ['Products', 'Supplier'] }),
        ],
      },
    })
    await nextTick()
    const headerCell = (rowIndex: number, columnIndex: number) => wrapper.get(`.sapUiTableHeaderDataCell[data-ui5-header-row-index="${rowIndex}"][data-ui5-column-index="${columnIndex}"]`)
    const dataCell = wrapper.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="0"]')

    try {
      const firstHeaderCell = headerCell(0, 0)
      const firstHeaderElement = firstHeaderCell.element as HTMLElement
      firstHeaderElement.focus()
      await headerCell(0, 0).trigger('keydown', { key: 'ArrowDown' })
      expect(document.activeElement).toBe(headerCell(1, 0).element)

      await headerCell(1, 0).trigger('keydown', { key: 'ArrowDown' })
      await nextTick()
      expect(document.activeElement).toBe(dataCell.element)

      await dataCell.trigger('keydown', { key: 'ArrowUp' })
      expect(document.activeElement).toBe(headerCell(1, 0).element)

      await headerCell(1, 0).trigger('keydown', { key: 'ArrowUp' })
      expect(document.activeElement).toBe(headerCell(0, 0).element)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('pages through virtual rows while keeping the focused column', async () => {
    const rows = Array.from({ length: 8 }, (_, index) => ({ ProductId: `P${index}`, Name: `Product ${index}` }))
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows, visibleRowCount: 3 },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'ProductId', label: 'Product ID' }),
          h(Ui5TableColumn, { property: 'Name', label: 'Product' }),
        ],
      },
    })
    await nextTick()
    const cell = (rowIndex: number) => wrapper.get(`.sapUiTableDataCell[data-ui5-row-index="${rowIndex}"][data-ui5-column-index="1"]`)
    const header = wrapper.get('.sapUiTableHeaderDataCell[data-ui5-column-index="1"]')

    try {
      const firstCell = cell(0)
      const firstCellElement = firstCell.element as HTMLElement
      firstCellElement.focus()
      await firstCell.trigger('keydown', { key: 'PageDown' })
      expect(document.activeElement).toBe(cell(2).element)
      expect(wrapper.vm.getFirstVisibleRow()).toBe(0)

      await cell(2).trigger('keydown', { key: 'PageDown' })
      await nextTick()
      expect(document.activeElement).toBe(cell(5).element)
      expect(wrapper.vm.getFirstVisibleRow()).toBe(3)

      await cell(5).trigger('keydown', { key: 'PageUp' })
      expect(document.activeElement).toBe(cell(3).element)
      expect(wrapper.vm.getFirstVisibleRow()).toBe(3)

      await cell(3).trigger('keydown', { key: 'PageUp' })
      await nextTick()
      expect(document.activeElement).toBe(cell(0).element)
      expect(wrapper.vm.getFirstVisibleRow()).toBe(0)

      await cell(0).trigger('keydown', { key: 'PageUp' })
      expect(document.activeElement).toBe(header.element)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('pages through virtual rows while keeping row-action-cell focus', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows: Array.from({ length: 8 }, (_, index) => ({ ProductId: `P${index}` })), visibleRowCount: 3, rowActionCount: 1 },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'ProductId', label: 'Product ID' }),
        rowAction: () => h('span', 'Open'),
      },
    })
    await nextTick()
    const rowActionCell = (rowIndex: number) => wrapper.get(`.sapUiTableRowActionCell[data-ui5-row-index="${rowIndex}"]`)

    try {
      const firstCell = rowActionCell(0)
      ;(firstCell.element as HTMLElement).focus()
      await firstCell.trigger('keydown', { key: 'PageDown' })
      expect(document.activeElement).toBe(rowActionCell(2).element)

      await rowActionCell(2).trigger('keydown', { key: 'PageDown' })
      await nextTick()
      expect(document.activeElement).toBe(rowActionCell(5).element)
      expect(wrapper.vm.getFirstVisibleRow()).toBe(3)

      await rowActionCell(5).trigger('keydown', { key: 'PageUp' })
      expect(document.activeElement).toBe(rowActionCell(3).element)

      await rowActionCell(3).trigger('keydown', { key: 'PageUp' })
      await nextTick()
      expect(document.activeElement).toBe(firstCell.element)
      expect(wrapper.vm.getFirstVisibleRow()).toBe(0)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('applies Home and Ctrl+Home/End navigation from row-action cells', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows: Array.from({ length: 8 }, (_, index) => ({ ProductId: `P${index}`, Name: `Product ${index}` })), visibleRowCount: 3, fixedColumnCount: 1, rowActionCount: 1, selectionMode: 'None' },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'ProductId', label: 'Product ID' }),
          h(Ui5TableColumn, { property: 'Name', label: 'Product' }),
        ],
        rowAction: () => h('span', 'Open'),
      },
    })
    await nextTick()
    const rowActionCell = (rowIndex: number) => wrapper.get(`.sapUiTableRowActionCell[data-ui5-row-index="${rowIndex}"]`)

    try {
      const actionCell = rowActionCell(1)
      ;(actionCell.element as HTMLElement).focus()
      await actionCell.trigger('keydown', { key: 'Home' })
      expect(document.activeElement).toBe(wrapper.get('.sapUiTableDataCell[data-ui5-row-index="1"][data-ui5-column-index="1"]').element)

      const middleActionCell = rowActionCell(1)
      ;(middleActionCell.element as HTMLElement).focus()
      await middleActionCell.trigger('keydown', { key: 'End' })
      expect(document.activeElement).toBe(middleActionCell.element)

      await middleActionCell.trigger('keydown', { key: 'End', ctrlKey: true })
      await nextTick()
      expect(document.activeElement).toBe(rowActionCell(7).element)

      await rowActionCell(7).trigger('keydown', { key: 'Home', ctrlKey: true })
      await nextTick()
      expect(document.activeElement).toBe(rowActionCell(0).element)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('includes the row selector when paging horizontally with Alt', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows: [{ ProductId: 'P1', Name: 'Product 1' }], selectionMode: 'MultiToggle' },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'ProductId', label: 'Product ID' }),
          h(Ui5TableColumn, { property: 'Name', label: 'Product' }),
        ],
      },
    })
    await nextTick()
    const rowSelector = wrapper.get('.sapUiTableRowSelectionCell[data-ui5-row-index="0"]')
    const firstDataCell = wrapper.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="0"]')

    try {
      const rowSelectorElement = rowSelector.element as HTMLElement
      rowSelectorElement.focus()
      await rowSelector.trigger('keydown', { key: 'PageDown', altKey: true })
      expect(document.activeElement).toBe(firstDataCell.element)

      await firstDataCell.trigger('keydown', { key: 'PageUp', altKey: true })
      expect(document.activeElement).toBe(rowSelector.element)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('enters and leaves cell action mode with F2 and Alt+Arrow navigation', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows: [{ ProductId: 'P1', Name: 'Product 1' }], selectionMode: 'None' },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'ProductId', label: 'Product ID' }, {
            default: () => h(Ui5Input, { modelValue: 'P1' }),
          }),
          h(Ui5TableColumn, { property: 'Name', label: 'Product' }),
        ],
      },
    })
    await nextTick()
    const inputCell = wrapper.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="0"]')
    const input = wrapper.get('.sapUiTableDataCell[data-ui5-column-index="0"] input')
    const plainCell = wrapper.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="1"]')

    try {
      const inputCellElement = inputCell.element as HTMLElement
      inputCellElement.focus()
      await inputCell.trigger('keydown', { key: 'F2' })
      expect(document.activeElement).toBe(input.element)
      expect((input.element as HTMLInputElement).selectionStart).toBe(0)
      expect((input.element as HTMLInputElement).selectionEnd).toBe(2)

      await input.trigger('keydown', { key: 'F2' })
      expect(document.activeElement).toBe(inputCell.element)

      await inputCell.trigger('keydown', { key: 'ArrowDown', altKey: true })
      expect(document.activeElement).toBe(input.element)

      const plainCellElement = plainCell.element as HTMLElement
      plainCellElement.focus()
      await plainCell.trigger('keydown', { key: 'F2' })
      expect(document.activeElement).toBe(plainCell.element)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('selects the target input text during Ctrl+Arrow action-mode navigation', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows: [{ ProductId: 'P1' }, { ProductId: 'P200' }], selectionMode: 'None' },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'ProductId', label: 'Product ID' }, {
          default: ({ row }: { row: { ProductId: string } }) => h('input', { value: row.ProductId }),
        }),
      },
    })
    await nextTick()

    try {
      const firstCell = wrapper.get('.sapUiTableDataCell[data-ui5-row-index="0"]')
      ;(firstCell.element as HTMLElement).focus()
      await firstCell.trigger('keydown', { key: 'F2' })
      const firstInput = wrapper.get('.sapUiTableDataCell[data-ui5-row-index="0"] input')
      expect(document.activeElement).toBe(firstInput.element)
      expect((firstInput.element as HTMLInputElement).selectionEnd).toBe(2)

      await firstInput.trigger('keydown', { key: 'ArrowDown', ctrlKey: true })
      await nextTick()
      const secondInput = wrapper.get('.sapUiTableDataCell[data-ui5-row-index="1"] input')
      expect(document.activeElement).toBe(secondInput.element)
      expect((secondInput.element as HTMLInputElement).selectionStart).toBe(0)
      expect((secondInput.element as HTMLInputElement).selectionEnd).toBe(4)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('enters cell action mode with plus and minus', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows: [{ ProductId: 'P1', Name: 'Product 1' }], selectionMode: 'None' },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'ProductId', label: 'Product ID' }, {
            default: () => h(Ui5Input, { modelValue: 'P1' }),
          }),
          h(Ui5TableColumn, { property: 'Name', label: 'Product' }),
        ],
      },
    })
    await nextTick()
    const inputCell = wrapper.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="0"]')
    const input = wrapper.get('.sapUiTableDataCell[data-ui5-column-index="0"] input')
    const plainCell = wrapper.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="1"]')

    try {
      ;(inputCell.element as HTMLElement).focus()
      await inputCell.trigger('keypress', { key: '+' })
      expect(document.activeElement).toBe(input.element)

      await input.trigger('keypress', { key: '-' })
      expect(document.activeElement).toBe(input.element)

      ;(plainCell.element as HTMLElement).focus()
      await plainCell.trigger('keypress', { key: '+' })
      expect(document.activeElement).toBe(plainCell.element)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('enters row-action-cell action mode with plus and minus', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows: [{ ProductId: 'P1' }], rowActionCount: 1, selectionMode: 'None' },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'ProductId', label: 'Product ID' }),
        rowAction: () => h('button', { type: 'button' }, 'Open'),
      },
    })
    await nextTick()
    const actionCell = wrapper.get('.sapUiTableRowActionCell[data-ui5-row-index="0"]')
    const button = actionCell.get('button')

    try {
      ;(actionCell.element as HTMLElement).focus()
      await actionCell.trigger('keypress', { key: '+' })
      expect(document.activeElement).toBe(button.element)

      await button.trigger('keypress', { key: '-' })
      expect(document.activeElement).toBe(button.element)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('renders and reactively updates creationRow and rowActionTemplate props', async () => {
    const creationRow = (label: string) => h('span', { class: 'prop-creation-row' }, label)
    const rowActionTemplate = (label: string) => ({ row }: { row: Record<string, unknown> }) => h('button', { class: 'prop-row-action' }, `${label} ${String(row.Name)}`)
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows: [{ Name: 'Product 1' }],
        columnDefinitions: [{ property: 'Name', label: 'Product' }],
        selectionMode: 'None',
        rowActionCount: 1,
        creationRow: creationRow('Create'),
        rowActionTemplate: rowActionTemplate('Open'),
      },
    })

    expect(wrapper.get('.sapUiTableCreationRow .prop-creation-row').text()).toBe('Create')
    expect(wrapper.get('.sapUiTableRowActionCell .prop-row-action').text()).toBe('Open Product 1')

    await wrapper.setProps({
      creationRow: creationRow('Create another'),
      rowActionTemplate: rowActionTemplate('Edit'),
    })

    expect(wrapper.get('.sapUiTableCreationRow .prop-creation-row').text()).toBe('Create another')
    expect(wrapper.get('.sapUiTableRowActionCell .prop-row-action').text()).toBe('Edit Product 1')
    wrapper.unmount()
  })

  it('renders row-action structure only when a row-action template exists', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows: [{ Name: 'Product 1' }],
        columnDefinitions: [{ property: 'Name', label: 'Product' }],
        selectionMode: 'None',
        rowActionCount: 1,
      },
    })
    const root = wrapper.get('[role="grid"]')

    expect(root.attributes('aria-colcount')).toBe('1')
    expect(root.classes()).not.toContain('sapUiTableRAct')
    expect(wrapper.find('.sapUiTableRowActionHeaderCell').exists()).toBe(false)
    expect(wrapper.find('.sapUiTableRowActionCell').exists()).toBe(false)

    await wrapper.setProps({ rowActionTemplate: () => h('button', { type: 'button' }, 'Open') })
    await nextTick()

    expect(root.attributes('aria-colcount')).toBe('2')
    expect(root.classes()).toContain('sapUiTableRAct')
    expect(wrapper.find('.sapUiTableRowActionHeaderCell').exists()).toBe(true)
    expect(wrapper.find('.sapUiTableRowActionCell button').text()).toBe('Open')

    await wrapper.setProps({ rowActionTemplate: null })
    await nextTick()

    expect(root.attributes('aria-colcount')).toBe('1')
    expect(root.classes()).not.toContain('sapUiTableRAct')
    expect(wrapper.find('.sapUiTableRowActionHeaderCell').exists()).toBe(false)
    expect(wrapper.find('.sapUiTableRowActionCell').exists()).toBe(false)
    wrapper.unmount()
  })

  it('moves between interactive controls with Tab in action mode', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows: [{ ProductId: 'P1', Name: 'Product 1' }], selectionMode: 'None' },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'ProductId', label: 'Product ID' }, {
            default: () => h('div', [
              h('button', { id: 'action-tab-first', type: 'button' }, 'First'),
              h('button', { id: 'action-tab-second', type: 'button' }, 'Second'),
            ]),
          }),
          h(Ui5TableColumn, { property: 'Name', label: 'Product' }, {
            default: () => h('button', { id: 'action-tab-third', type: 'button' }, 'Third'),
          }),
        ],
      },
    })
    await nextTick()
    const firstCell = wrapper.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="0"]')
    const firstControl = wrapper.get('#action-tab-first')

    try {
      const firstCellElement = firstCell.element as HTMLElement
      firstCellElement.focus()
      await firstCell.trigger('keydown', { key: 'F2' })
      expect(document.activeElement).toBe(firstControl.element)

      const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
      firstControl.element.dispatchEvent(tab)
      expect(tab.defaultPrevented).toBe(true)
      expect(document.activeElement).toBe(wrapper.get('#action-tab-second').element)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('skips controls hidden by an ancestor when entering and traversing action mode', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows: [{ ProductId: 'P1' }], selectionMode: 'None' },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'ProductId', label: 'Product ID' }, {
            default: () => h('div', [
              h('div', { style: { display: 'none' } }, [h('button', { id: 'action-hidden-display' }, 'Hidden')]),
              h('button', { id: 'action-visible-first' }, 'Visible first'),
            ]),
          }),
          h(Ui5TableColumn, { property: 'Hidden', label: 'Hidden' }, {
            default: () => h('div', { style: { visibility: 'hidden' } }, [h('button', { id: 'action-hidden-visibility' }, 'Hidden')]),
          }),
          h(Ui5TableColumn, { property: 'Next', label: 'Next' }, {
            default: () => h('button', { id: 'action-visible-next' }, 'Visible next'),
          }),
        ],
      },
    })
    await nextTick()

    try {
      const firstCell = wrapper.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="0"]')
      ;(firstCell.element as HTMLElement).focus()
      await firstCell.trigger('keydown', { key: 'F2' })
      expect(document.activeElement).toBe(wrapper.get('#action-visible-first').element)

      const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
      wrapper.get('#action-visible-first').element.dispatchEvent(tab)
      expect(tab.defaultPrevented).toBe(true)
      expect(document.activeElement).toBe(wrapper.get('#action-visible-next').element)

      const hiddenOnlyCell = wrapper.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="1"]')
      ;(hiddenOnlyCell.element as HTMLElement).focus()
      await hiddenOnlyCell.trigger('keydown', { key: 'F2' })
      expect(document.activeElement).toBe(hiddenOnlyCell.element)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('enters action mode when an interactive cell control receives focus directly', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows: [{ ProductId: 'P1' }], selectionMode: 'None' },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'ProductId', label: 'Product ID' }, {
          default: () => h('div', [
            h('button', { id: 'direct-focus-first', type: 'button' }, 'First'),
            h('button', { id: 'direct-focus-second', type: 'button' }, 'Second'),
          ]),
        }),
      },
    })
    await nextTick()
    const firstControl = wrapper.get('#direct-focus-first')
    const secondControl = wrapper.get('#direct-focus-second')

    try {
      const firstControlElement = firstControl.element as HTMLElement
      firstControlElement.focus()
      await nextTick()
      const tabEvent = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
      firstControl.element.dispatchEvent(tabEvent)
      await nextTick()

      expect(tabEvent.defaultPrevented).toBe(true)
      expect(document.activeElement).toBe(secondControl.element)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('scrolls the virtual row window when Tab passes the last visible cell action', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: {
        rows: [
          { ProductId: 'P1' },
          { ProductId: 'P2' },
          { ProductId: 'P3' },
        ],
        selectionMode: 'None',
        visibleRowCount: 2,
      },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'ProductId', label: 'Product ID' }, {
          default: ({ row }: { row: { ProductId: string } }) => h('button', { 'type': 'button', 'data-action-row': row.ProductId }, row.ProductId),
        }),
      },
    })
    await nextTick()

    try {
      const firstCell = wrapper.get('.sapUiTableDataCell[data-ui5-row-index="0"]')
      const firstCellElement = firstCell.element as HTMLElement
      firstCellElement.focus()
      await firstCell.trigger('keydown', { key: 'F2' })

      const firstTab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
      wrapper.get('[data-action-row="P1"]').element.dispatchEvent(firstTab)
      expect(firstTab.defaultPrevented).toBe(true)
      expect(document.activeElement).toBe(wrapper.get('[data-action-row="P2"]').element)
      expect(wrapper.vm.getFirstVisibleRow()).toBe(0)

      const secondAction = wrapper.get('[data-action-row="P2"]').element as HTMLElement
      const secondTab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
      secondAction.dispatchEvent(secondTab)
      await nextTick()
      await nextTick()
      expect(secondTab.defaultPrevented).toBe(true)
      expect(document.activeElement).toBe(wrapper.get('[data-action-row="P3"]').element)
      expect(wrapper.vm.getFirstVisibleRow()).toBe(1)

      const shiftTab = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true })
      wrapper.get('[data-action-row="P3"]').element.dispatchEvent(shiftTab)
      await nextTick()
      await nextTick()
      expect(shiftTab.defaultPrevented).toBe(true)
      expect(document.activeElement).toBe(wrapper.get('[data-action-row="P2"]').element)
      expect(wrapper.vm.getFirstVisibleRow()).toBe(1)

      const scrollBackTab = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true })
      wrapper.get('[data-action-row="P2"]').element.dispatchEvent(scrollBackTab)
      await nextTick()
      await nextTick()
      expect(scrollBackTab.defaultPrevented).toBe(true)
      expect(document.activeElement).toBe(wrapper.get('[data-action-row="P1"]').element)
      expect(wrapper.vm.getFirstVisibleRow()).toBe(0)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('moves action-mode focus vertically between matching row controls', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: {
        rows: [{ ProductId: 'P1' }, { ProductId: 'P2' }],
        selectionMode: 'None',
      },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'ProductId', label: 'Product ID' }, {
          default: ({ row }: { row: { ProductId: string } }) => h('button', { 'type': 'button', 'data-vertical-action': row.ProductId }, row.ProductId),
        }),
      },
    })
    await nextTick()

    try {
      const firstCell = wrapper.get('.sapUiTableDataCell[data-ui5-row-index="0"]')
      const firstCellElement = firstCell.element as HTMLElement
      firstCellElement.focus()
      await firstCell.trigger('keydown', { key: 'F2' })
      expect(document.activeElement).toBe(wrapper.get('[data-vertical-action="P1"]').element)

      await wrapper.get('[data-vertical-action="P1"]').trigger('keydown', { key: 'ArrowDown' })
      expect(document.activeElement).toBe(wrapper.get('[data-vertical-action="P2"]').element)

      await wrapper.get('[data-vertical-action="P2"]').trigger('keydown', { key: 'ArrowUp' })
      expect(document.activeElement).toBe(wrapper.get('[data-vertical-action="P1"]').element)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('moves action-mode focus vertically between row action controls', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: {
        rows: [{ ProductId: 'P1' }, { ProductId: 'P2' }],
        rowActionCount: 1,
        selectionMode: 'None',
      },
      slots: {
        rowAction: ({ row }: { row: unknown }) => h('button', { 'type': 'button', 'data-row-action': (row as { ProductId: string }).ProductId }, (row as { ProductId: string }).ProductId),
      },
    })
    await nextTick()

    try {
      const firstActionCell = wrapper.get('.sapUiTableRowActionCell[data-ui5-row-index="0"]')
      const firstAction = wrapper.get('[data-row-action="P1"]')
      ;(firstActionCell.element as HTMLElement).focus()
      await firstActionCell.trigger('keydown', { key: 'F2' })
      expect(document.activeElement).toBe(firstAction.element)

      await firstAction.trigger('keydown', { key: 'ArrowDown' })
      expect(document.activeElement).toBe(wrapper.get('[data-row-action="P2"]').element)

      await wrapper.get('[data-row-action="P2"]').trigger('keydown', { key: 'ArrowUp' })
      expect(document.activeElement).toBe(firstAction.element)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('leaves action mode when vertical row action navigation reaches a cell without controls', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: {
        rows: [{ ProductId: 'P1' }, { ProductId: 'P2' }],
        rowActionCount: 1,
        selectionMode: 'None',
      },
      slots: {
        rowAction: ({ row }: { row: unknown }) => {
          const { ProductId } = row as { ProductId: string }
          return ProductId === 'P1' ? h('button', { 'type': 'button', 'data-row-action': ProductId }, ProductId) : h('span', ProductId)
        },
      },
    })
    await nextTick()

    try {
      const firstActionCell = wrapper.get('.sapUiTableRowActionCell[data-ui5-row-index="0"]')
      ;(firstActionCell.element as HTMLElement).focus()
      await firstActionCell.trigger('keydown', { key: 'F2' })
      await wrapper.get('[data-row-action="P1"]').trigger('keydown', { key: 'ArrowDown' })

      const nextActionCell = wrapper.get('.sapUiTableRowActionCell[data-ui5-row-index="1"]')
      expect(document.activeElement).toBe(nextActionCell.element)
      const tabEvent = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
      nextActionCell.element.dispatchEvent(tabEvent)
      expect(tabEvent.defaultPrevented).toBe(false)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('leaves action mode when vertical focus moves into a cell without controls', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: {
        rows: [{ ProductId: 'P1' }, { ProductId: 'P2' }],
        selectionMode: 'None',
      },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'ProductId', label: 'Product ID' }, {
          default: ({ row }: { row: { ProductId: string } }) => row.ProductId === 'P1'
            ? h('button', { 'type': 'button', 'data-empty-action': row.ProductId }, row.ProductId)
            : h('span', row.ProductId),
        }),
      },
    })
    await nextTick()

    try {
      const firstCell = wrapper.get('.sapUiTableDataCell[data-ui5-row-index="0"]')
      const firstCellElement = firstCell.element as HTMLElement
      firstCellElement.focus()
      await firstCell.trigger('keydown', { key: 'F2' })
      await wrapper.get('[data-empty-action="P1"]').trigger('keydown', { key: 'ArrowDown' })
      const secondCell = wrapper.get('.sapUiTableDataCell[data-ui5-row-index="1"]')
      expect(document.activeElement).toBe(secondCell.element)

      const tabEvent = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
      secondCell.element.dispatchEvent(tabEvent)
      expect(tabEvent.defaultPrevented).toBe(false)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('moves between the last data cell and row actions when paging with Alt', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows: [{ ProductId: 'P1', Name: 'Product 1' }], rowActionCount: 1 },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'ProductId', label: 'Product ID' }),
          h(Ui5TableColumn, { property: 'Name', label: 'Product' }),
        ],
        rowAction: () => h('button', { type: 'button' }, 'Open'),
      },
    })
    await nextTick()
    const lastDataCell = wrapper.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="1"]')
    const rowActionCell = wrapper.get('.sapUiTableRowActionCell[data-ui5-row-index="0"]')

    try {
      const lastDataCellElement = lastDataCell.element as HTMLElement
      lastDataCellElement.focus()
      await lastDataCell.trigger('keydown', { key: 'PageDown', altKey: true })
      expect(document.activeElement).toBe(rowActionCell.element)

      await rowActionCell.trigger('keydown', { key: 'PageUp', altKey: true })
      expect(document.activeElement).toBe(lastDataCell.element)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('toggles row selection on Space keyup and supports Ctrl+A shortcuts', async () => {
    const keyboardRows = Array.from({ length: 3 }, (_, index) => ({ ProductId: `P${index}`, Name: `Product ${index}` }))
    const wrapper = mount(Ui5GridTable, {
      props: { rows: keyboardRows, selectionMode: 'MultiToggle' },
    })
    const selector = (index: number) => wrapper.get(`.sapUiTableRowSelectionCell[data-ui5-row-index="${index}"]`)

    await selector(0).trigger('keydown', { key: ' ', code: 'Space' })
    expect(wrapper.vm.getSelectedIndices()).toEqual([])
    await selector(0).trigger('keyup', { key: ' ', code: 'Space' })
    expect(wrapper.vm.getSelectedIndices()).toEqual([0])

    await selector(1).trigger('keydown', { key: 'Shift', shiftKey: true })
    await selector(1).trigger('keydown', { key: ' ', code: 'Space', shiftKey: true })
    await selector(1).trigger('keyup', { key: ' ', code: 'Space', shiftKey: true })
    await selector(1).trigger('keydown', { key: 'ArrowDown', shiftKey: true })
    expect(wrapper.vm.getSelectedIndices()).toEqual([0, 1, 2])
    await selector(2).trigger('keyup', { key: 'Shift' })

    await selector(0).trigger('keydown', { key: 'a', ctrlKey: true })
    expect(wrapper.vm.getSelectedIndices()).toEqual([])
    await selector(0).trigger('keydown', { key: 'a', ctrlKey: true })
    expect(wrapper.vm.getSelectedIndices()).toEqual([0, 1, 2])
    await selector(0).trigger('keydown', { key: 'a', ctrlKey: true, shiftKey: true })
    expect(wrapper.vm.getSelectedIndices()).toEqual([])
  })

  it('resolves rows from a JSON-model path', () => {
    const model = new JsonModel({ ProductCollection: rows })
    const wrapper = mount(Ui5GridTable, {
      props: { model, rowsPath: '/ProductCollection' },
    })

    expect(wrapper.findAll('.sapUiTableCtrl tbody > .sapUiTableContentRow[role="row"]')).toHaveLength(2)
    const api = wrapper.vm as any
    expect(api.getModel()).toBe(model)
    expect(api.getContextByIndex(1).getPath()).toBe('/ProductCollection/1')
    expect(api.getContextByIndex(1).getObject()).toEqual(rows[1])
  })

  it('exposes inherited binding info and paths for JSON and external row/column bindings', () => {
    const unbound = mount(Ui5GridTable)
    const unboundApi = unbound.vm as any
    expect(unboundApi.getBindingInfo()).toBeUndefined()
    expect(unboundApi.getBindingPath()).toBeUndefined()
    expect(unboundApi.isBound('rows')).toBe(false)
    expect(unboundApi.isBound('unknown')).toBe(false)
    unbound.unmount()

    const model = new JsonModel({ ProductCollection: rows })
    const jsonTable = mount(Ui5GridTable, { props: { model, rowsPath: '/ProductCollection' } })
    const jsonApi = jsonTable.vm as any
    expect(jsonApi.isBound('rows')).toBe(true)
    expect(jsonApi.isBound('columns')).toBe(false)
    expect(jsonApi.getBindingInfo('rows')).toMatchObject({ path: '/ProductCollection' })
    expect(jsonApi.getBindingInfo('rows')?.binding).toBe(jsonApi.getBinding('rows'))
    expect(jsonApi.getBindingPath('rows')).toBe('/ProductCollection')
    jsonTable.unmount()

    const namedModel = new JsonModel({ Orders: rows })
    const namedTable = mount(Ui5GridTable, { props: { rowsPath: 'sales>Orders' } })
    const namedApi = namedTable.vm as any
    namedApi.setModel(namedModel, 'sales')
    expect(namedApi.getBinding()).toBe(namedApi.getBinding('rows'))
    expect(namedApi.getBindingInfo()).toBeUndefined()
    expect(namedApi.getBindingPath()).toBeUndefined()
    expect(namedApi.getBindingInfo('rows')).toMatchObject({ path: 'Orders', model: 'sales' })
    expect(namedApi.getBindingInfo('rows')?.binding).toBe(namedApi.getBinding('rows'))
    expect(namedApi.getBindingPath('rows')).toBe('Orders')
    namedTable.unmount()

    const externalBinding = { getPath: () => '/Sales/Orders', getLength: () => rows.length, getContexts: () => [] }
    const externalTable = mount(Ui5GridTable, { props: { binding: externalBinding, rowsPath: 'sales>Orders' } })
    const externalApi = externalTable.vm as any
    expect(externalApi.getBindingInfo('rows')).toMatchObject({ path: '/Sales/Orders', model: 'sales' })
    expect(externalApi.getBindingInfo('rows')?.binding).toBe(externalApi.getBinding('rows'))
    expect(externalApi.getBindingPath('rows')).toBe('/Sales/Orders')
    externalApi.bindColumns({ getPath: () => '/ColumnDefinitions' })
    expect(externalApi.getBindingInfo('columns')).toMatchObject({ path: '/ColumnDefinitions' })
    expect(externalApi.getBindingInfo('columns')?.binding).toBe(externalApi.getBinding('columns'))
    expect(externalApi.isBound('rows')).toBe(true)
    expect(externalApi.isBound('columns')).toBe(true)
    expect(externalApi.getBindingPath('columns')).toBe('/ColumnDefinitions')
    expect(externalApi.getBindingInfo('unknown')).toBeUndefined()
    externalTable.unmount()
  })

  it('binds an object context for relative table rows and restores the inherited context on unbind', async () => {
    const model = new JsonModel({
      Root: {
        Orders: [{ Name: 'Inherited order' }, { Name: 'Second inherited order' }],
        Other: { Orders: [{ Name: 'Object-bound order' }] },
      },
      NextRoot: {
        Orders: [{ Name: 'Rebased inherited order' }],
        Other: { Orders: [{ Name: 'Rebased object-bound order' }] },
      },
    })
    const parentContext = model.getContext('/Root')
    let providedModelContext!: ReturnType<typeof provideUi5Models>
    const wrapper = mount(defineComponent({
      setup() {
        providedModelContext = provideUi5Models().setModel(model).setBindingContext(parentContext)
        return () => h(Ui5GridTable, { rowsPath: 'Orders', selectionMode: 'None' })
      },
    }))
    const api = wrapper.getComponent(Ui5GridTable).vm as any

    expect(api.getDataRows().map((row: Record<string, unknown>) => row.Name)).toEqual(['Inherited order', 'Second inherited order'])
    expect(api.getBindingContext().getPath()).toBe('/Root')
    api.bindObject({ path: 'Other' })
    await nextTick()
    expect(api.getObjectBinding().getBoundContext().getPath()).toBe('/Root/Other')
    expect(api.getElementBinding()).toBe(api.getObjectBinding())
    expect(api.getBindingContext().getPath()).toBe('/Root/Other')
    expect(api.getDataRows().map((row: Record<string, unknown>) => row.Name)).toEqual(['Object-bound order'])

    providedModelContext.setBindingContext(model.getContext('/NextRoot'))
    await nextTick()
    expect(api.getBindingContext().getPath()).toBe('/NextRoot/Other')
    expect(api.getDataRows().map((row: Record<string, unknown>) => row.Name)).toEqual(['Rebased object-bound order'])

    const replacementModel = new JsonModel({
      NextRoot: {
        Orders: [{ Name: 'Replacement inherited order' }],
        Other: { Orders: [{ Name: 'Replacement object-bound order' }] },
      },
    })
    api.setModel(replacementModel)
    await nextTick()
    expect(api.getModel()).toBe(replacementModel)
    expect(api.getBindingContext().getPath()).toBe('/NextRoot/Other')
    expect(api.getDataRows().map((row: Record<string, unknown>) => row.Name)).toEqual(['Replacement object-bound order'])

    api.unbindContext()
    await nextTick()
    expect(api.getObjectBinding()).toBeUndefined()
    expect(api.getBindingContext().getPath()).toBe('/NextRoot')
    expect(api.getDataRows().map((row: Record<string, unknown>) => row.Name)).toEqual(['Replacement inherited order'])
    wrapper.unmount()

    const deferredWrapper = mount(Ui5GridTable, { props: { rowsPath: 'Orders', selectionMode: 'None' } })
    const deferredApi = deferredWrapper.vm as any
    deferredApi.bindObject('/Root/Other')
    expect(deferredApi.getObjectBinding()).toBeUndefined()
    expect(deferredApi.getBindingContext()).toBeUndefined()
    deferredApi.setModel(model)
    await nextTick()
    expect(deferredApi.getObjectBinding()).toBeDefined()
    expect(deferredApi.getBindingContext().getPath()).toBe('/Root/Other')
    expect(deferredApi.getDataRows().map((row: Record<string, unknown>) => row.Name)).toEqual(['Object-bound order'])
    deferredWrapper.unmount()
  })

  it('loads and refreshes rows from an inherited named JSON model relative to its binding context', async () => {
    const model = new JsonModel({ Customers: [{ Orders: rows }] })
    const customerContext = model.getContext('/Customers/0')
    const wrapper = mount(defineComponent({
      setup() {
        provideUi5Models({ sales: model }).setBindingContext(customerContext, 'sales')
        return () => h(Ui5GridTable, { rowsPath: 'sales>Orders', selectionMode: 'None' })
      },
    }))
    const api = wrapper.findComponent(Ui5GridTable).vm as any

    expect(wrapper.findAll('.sapUiTableCtrl tbody > .sapUiTableContentRow[role="row"]')).toHaveLength(2)
    expect(api.getContextByIndex(1).getPath()).toBe('/Customers/0/Orders/1')
    expect(api.getContextByIndex(1).getObject()).toEqual(rows[1])

    const updatedRows = [{ ProductId: 'HT-1002', Name: 'Notebook Updated' }]
    api.setModel(new JsonModel({ Customers: [{ Orders: updatedRows }] }), 'sales')
    await nextTick()
    expect(api.getDataRows()).toEqual(updatedRows)
    expect(api.getContextByIndex(0).getObject()).toEqual(updatedRows[0])
  })

  it('exposes inherited model and binding-context APIs for relative named-model row paths', () => {
    const defaultModel = { getContext: vi.fn((path: string) => new ODataContext(path, rows[0])) }
    const salesModel = { getContext: vi.fn((path: string) => new ODataContext(path, rows[0])) }
    const salesContext = new ODataContext('/Sales', {})
    const wrapper = mount(defineComponent({
      setup() {
        provideUi5Models({ sales: salesModel }).setBindingContext(salesContext, 'sales')
        return () => h(Ui5GridTable, {
          rows,
          model: defaultModel,
          rowsPath: 'sales>Orders',
          selectionMode: 'None',
        })
      },
    }))
    const api = wrapper.findComponent(Ui5GridTable).vm as any
    const anotherModel = { getContext: vi.fn((path: string) => new ODataContext(path, rows[1])) }
    const anotherContext = new ODataContext('/Another', {})

    expect(api.getModel()).toBe(defaultModel)
    expect(api.getModel('sales')).toBe(salesModel)
    expect(api.hasModel()).toBe(true)
    expect(api.getOwnModels().get('')).toBe(defaultModel)
    expect(api.getOwnModels().has('sales')).toBe(false)
    expect(api.getBindingContext('sales')).toBe(salesContext)
    expect(api.getBindingContextPath('sales')).toBe('/Sales')
    expect(api.getContextByIndex(0).getPath()).toBe('/Sales/Orders/0')
    expect(salesModel.getContext).toHaveBeenCalledWith('/Sales/Orders/0')

    api.setModel(anotherModel, 'another')
    api.setBindingContext(anotherContext, 'another')
    expect(api.getModel('another')).toBe(anotherModel)
    expect(api.getBindingContextPath('another')).toBe('/Another')
  })

  it('passes a Vue OData binding context to the cell slot', async () => {
    const bindingContext = new ODataContext('/ProductCollection/0', rows[0])
    const wrapper = mount(Ui5GridTable, {
      props: { rows: [rows[0]], bindingContexts: [bindingContext] },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product' }, {
          default: ({ bindingContext }: { bindingContext?: ODataContext }) => h('span', bindingContext?.getProperty('Name')),
        }),
      },
    })
    await nextTick()

    expect(wrapper.get('.ui5-grid-table-scroll [role="gridcell"]').text()).toBe('Notebook Basic 15')
  })

  it.each([
    {
      label: 'OData V2',
      method: 'MERGE',
      createModel: (fetcher: typeof fetch) => createODataV2Model({ serviceUrl: 'https://example.test/odata', updateGroupId: '$direct', fetch: fetcher }),
    },
    {
      label: 'OData V4',
      method: 'PATCH',
      createModel: (fetcher: typeof fetch) => createODataV4Model({ serviceUrl: 'https://example.test/odata', updateGroupId: '$direct', fetch: fetcher }),
    },
  ])('binds editable cell values through the $label property binding', async ({ createModel, method }) => {
    const fetcher = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      if (new Headers(init?.headers).get('x-csrf-token') === 'Fetch')
        return new Response(null, { status: 200, headers: { 'x-csrf-token': 'cell-binding-token' } })
      return new Response(null, { status: 204 })
    })
    const model = createModel(fetcher)
    const bindingContext = model.createContext('/Products(1)', { ID: 1, Name: 'Alpha' })
    let propertyBinding: { getValue: () => string | undefined, setValue: (value: string) => Promise<void> } | undefined
    const wrapper = mount(Ui5GridTable, {
      props: { rows: [bindingContext.getObject() as Record<string, unknown>], bindingContexts: [bindingContext], selectionMode: 'None' },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Name' }, {
          default: (cell: { getPropertyBinding?: (path: string) => NonNullable<typeof propertyBinding> }) => {
            propertyBinding = cell.getPropertyBinding?.('Name')
            return h(Ui5Input, {
              'modelValue': propertyBinding?.getValue(),
              'onUpdate:modelValue': (value: string) => propertyBinding?.setValue(value),
            })
          },
        }),
      },
    })
    await nextTick()

    expect(wrapper.get('input').element.value).toBe('Alpha')
    expect(propertyBinding).toBeDefined()
    await propertyBinding!.setValue('Beta')
    await nextTick()

    expect(bindingContext.getProperty('Name')).toBe('Beta')
    expect(wrapper.get('input').element.value).toBe('Beta')
    const mutation = fetcher.mock.calls.find(([, request]) => request?.method === method)
    expect(mutation).toBeDefined()
    const request = mutation?.[1] as RequestInit
    expect(request.method).toBe(method)
    expect(JSON.parse(String(request.body))).toEqual({ Name: 'Beta' })
    wrapper.unmount()
  })

  it('falls back to the OpenUI5 getContexts binding API for indexed row contexts', () => {
    const secondContext = new ODataContext('/Products(HT-1001)', rows[1])
    const getContexts = vi.fn((_start?: number, _length?: number, _threshold?: number, _keepCurrent?: boolean) => [secondContext])
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows,
        binding: { getLength: () => rows.length, getContexts },
      },
    })

    expect((wrapper.vm as any).getContextByIndex(1)).toBe(secondContext)
    expect(getContexts).toHaveBeenLastCalledWith(1, 1, 0, true)
    wrapper.unmount()
  })

  it('delegates sort and filter to an external binding without reordering or filtering its cached page', async () => {
    const contexts = shallowRef([
      new ODataContext('/Products(1)', { Name: 'Alpha' }),
      new ODataContext('/Products(2)', { Name: 'Bravo' }),
      new ODataContext('/Products(3)', { Name: 'Charlie' }),
    ])
    const binding = {
      contexts,
      getLength: () => contexts.value.length,
      getContexts: (start = 0, length = contexts.value.length) => contexts.value.slice(start, start + length),
      getContextByIndex: (index: number) => contexts.value[index],
      sort: vi.fn(),
      filter: vi.fn(),
    }
    const wrapper = mount(Ui5GridTable, {
      props: { binding, visibleRowCount: 3, selectionMode: 'None' },
      slots: { default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product', sortProperty: 'Name', filterProperty: 'Name' }) },
    })
    const api = wrapper.vm as any
    const cellNames = () => wrapper.findAll('.ui5-grid-table-scroll [role="gridcell"]').map(cell => cell.text())
    await nextTick()

    expect(cellNames()).toEqual(['Alpha', 'Bravo', 'Charlie'])
    api.sort('Name', 'Descending')
    api.filter('Name', 'Charlie')
    await nextTick()

    expect(binding.sort).toHaveBeenCalledWith([{ path: 'Name', descending: true }])
    expect(binding.filter).toHaveBeenCalledWith([{ path: 'Name', operator: 'Contains', value1: 'Charlie' }], 'Control')
    expect(cellNames()).toEqual(['Alpha', 'Bravo', 'Charlie'])

    api.sort()
    api.filter('Name', null)

    expect(binding.sort).toHaveBeenLastCalledWith()
    expect(binding.filter).toHaveBeenLastCalledWith([], 'Control')

    contexts.value = [contexts.value[2]!, contexts.value[0]!]
    await nextTick()
    expect(cellNames()).toEqual(['Charlie', 'Alpha'])
  })

  it.each([
    {
      label: 'OData V2',
      createModel: (fetcher: typeof fetch) => createODataV2Model({ serviceUrl: 'https://example.test/odata', defaultCountMode: 'None', fetch: fetcher }),
      encode: (items: Array<{ ID: number, Name: string }>) => ({ d: { results: items, __count: String(items.length) } }),
      expectedFilter: 'substringof(\'Beta\',Name)',
    },
    {
      label: 'OData V4',
      createModel: (fetcher: typeof fetch) => createODataV4Model({ serviceUrl: 'https://example.test/odata', fetch: fetcher }),
      encode: (items: Array<{ ID: number, Name: string }>) => ({ 'value': items, '@odata.count': items.length }),
      expectedFilter: 'contains(Name,\'Beta\')',
    },
  ])('runs table sorting and filtering against the $label service', async ({ createModel, encode, expectedFilter }) => {
    const requests: URL[] = []
    const model = createModel(async (input: RequestInfo | URL) => {
      const url = new URL(input.toString())
      requests.push(url)
      const filtered = url.searchParams.get('$filter')?.includes(expectedFilter)
      const sortedRows = url.searchParams.get('$orderby') === 'Name desc'
        ? [{ ID: 2, Name: 'Beta' }, { ID: 1, Name: 'Alpha' }]
        : [{ ID: 1, Name: 'Alpha' }, { ID: 2, Name: 'Beta' }]
      const result = filtered ? sortedRows.filter(row => row.Name === 'Beta') : sortedRows
      return new Response(JSON.stringify(encode(result)), { headers: { 'content-type': 'application/json' } })
    })
    const list = useODataList(model, 'Products', { pageSize: 2, $filter: 'ID gt 0' })
    await list.ready
    const wrapper = mount(Ui5GridTable, {
      props: { binding: list.binding, visibleRowCount: 2, selectionMode: 'None' },
      slots: { default: () => h(Ui5TableColumn, { property: 'Name', label: 'Name', sortProperty: 'Name', filterProperty: 'Name' }) },
    })
    await nextTick()

    const api = wrapper.vm as any
    const requestCountBeforeSort = requests.length
    api.sort('Name', 'Descending')
    await vi.waitFor(() => expect(requests).toHaveLength(requestCountBeforeSort + 1))
    await vi.waitFor(() => expect(wrapper.findAll('.ui5-grid-table-scroll [role="gridcell"]').map(cell => cell.text())).toEqual(['Beta', 'Alpha']))
    expect(requests.at(-1)?.searchParams.get('$orderby')).toBe('Name desc')

    const requestCountBeforeFilter = requests.length
    api.filter('Name', 'Beta')
    await vi.waitFor(() => expect(requests).toHaveLength(requestCountBeforeFilter + 1))
    await vi.waitFor(() => expect(wrapper.findAll('.ui5-grid-table-scroll [role="gridcell"]').map(cell => cell.text())).toEqual(['Beta']))
    expect(requests.at(-1)?.searchParams.get('$orderby')).toBe('Name desc')
    expect(requests.at(-1)?.searchParams.get('$filter')).toContain(expectedFilter)
    expect(requests.at(-1)?.searchParams.get('$filter')).toContain('ID gt 0')

    wrapper.unmount()
    list.binding.destroy()
  })

  it('parses a column filter value through filterType before delegating to an OData binding', async () => {
    const contexts = shallowRef([new ODataContext('/Products(1)', { Amount: 42 })])
    const parseValue = vi.fn((value: string) => Number(value))
    const filterType = { parseValue }
    const binding = {
      contexts,
      getLength: () => contexts.value.length,
      getContexts: (start = 0, length = contexts.value.length) => contexts.value.slice(start, start + length),
      getContextByIndex: (index: number) => contexts.value[index],
      filter: vi.fn(),
    }
    const wrapper = mount(Ui5GridTable, {
      props: { binding, visibleRowCount: 1, selectionMode: 'None' },
      slots: {
        default: () => h(Ui5TableColumn, {
          property: 'Amount',
          filterProperty: 'Amount',
          filterType,
        }),
      },
    })
    await nextTick()
    const column = wrapper.getComponent(Ui5TableColumn).vm as any

    expect(column.filter('42')).toBeUndefined()

    expect(parseValue).toHaveBeenCalledWith('42', 'string')
    expect(binding.filter).toHaveBeenCalledWith([{ path: 'Amount', operator: 'EQ', value1: 42 }], 'Control')

    column.setFilterType('sap.ui.model.type.Integer')
    column.filter('44')
    expect(binding.filter).toHaveBeenLastCalledWith([{ path: 'Amount', operator: 'EQ', value1: 44 }], 'Control')
    expect(column.getFilterValue()).toBe('44')
    expect(column.getFiltered()).toBe(true)

    const customParser = vi.fn((value: string) => Number(value))
    const invalidFilterType = {
      parseValue() {
        throw new Error('invalid filter value')
      },
    }
    column.setFilterType(customParser)
    column.filter('43')
    expect(customParser).toHaveBeenCalledWith('43')
    expect(binding.filter).toHaveBeenLastCalledWith([{ path: 'Amount', operator: 'EQ', value1: 43 }], 'Control')

    column.setFilterType(invalidFilterType)
    expect(() => column.filter('invalid')).not.toThrow()
    expect(binding.filter).toHaveBeenLastCalledWith([], 'Control')

    column.setFilterType('sap/ui/model/type/Integer')
    expect(typeof column.getFilterType().parseValue).toBe('function')
    column.filter('44')
    expect(binding.filter).toHaveBeenLastCalledWith([{ path: 'Amount', operator: 'EQ', value1: 44 }], 'Control')

    column.setFilterType(`{type: 'sap.ui.model.type.Integer', formatOptions: {maxFractionDigits: 0}, constraints: {minimum: 0}}`)
    column.filter('45')
    expect(binding.filter).toHaveBeenLastCalledWith([{ path: 'Amount', operator: 'EQ', value1: 45 }], 'Control')
  })

  it('reports unresolved string filter types from props and Column setters', () => {
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mount(Ui5GridTable, {
      props: { rows: [{ Amount: 42 }], selectionMode: 'None' },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Amount', filterType: 'sap.ui.model.type.Unknown' }),
      },
    })
    const column = wrapper.getComponent(Ui5TableColumn).vm as any
    const message = 'The filter type is not an instance of sap.ui.model.Type! Ignoring the filter type!'

    expect(column.getFilterType()).toBeNull()
    expect(logError).toHaveBeenCalledExactlyOnceWith(message)

    column.setFilterType('sap.ui.model.type.Integer')
    expect(column.getFilterType().parseValue('42', 'string')).toBe(42)
    expect(logError).toHaveBeenCalledOnce()

    column.setProperty('filterType', 'sap.ui.model.type.Unknown')
    expect(column.getFilterType()).toBeNull()
    expect(logError).toHaveBeenCalledTimes(2)
    expect(logError).toHaveBeenLastCalledWith(message)
    wrapper.unmount()
    logError.mockRestore()
  })

  it('renders a virtual row window and scrolls by whole rows for pixel wheel input', async () => {
    const manyRows = Array.from({ length: 20 }, (_, index) => ({ ProductId: `P${index}`, Name: `Product ${index}` }))
    const wrapper = mount(Ui5GridTable, { props: { rows: manyRows, visibleRowCount: 3, rowHeight: 33 } })
    const scrollbar = wrapper.get('.sapUiTableVSb').element as HTMLElement
    Object.defineProperties(scrollbar, {
      scrollHeight: { configurable: true, value: manyRows.length * 33 },
      clientHeight: { configurable: true, value: 3 * 33 },
    })

    expect(wrapper.findAll('.sapUiTableCtrl tbody > .sapUiTableContentRow')).toHaveLength(3)

    const tinyPixelWheel = new WheelEvent('wheel', { deltaY: 1, deltaMode: WheelEvent.DOM_DELTA_PIXEL, bubbles: true, cancelable: true })
    wrapper.get('.ui5-grid-table-scroll').element.dispatchEvent(tinyPixelWheel)
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
    await nextTick()

    expect(tinyPixelWheel.defaultPrevented).toBe(true)
    expect(wrapper.findAll('.sapUiTableCtrl tbody > .sapUiTableContentRow').map(row => row.attributes('aria-rowindex'))).toEqual(['3', '4', '5'])
    expect(scrollbar.scrollTop).toBe(33)

    const wheelNotch = new WheelEvent('wheel', { deltaY: 100, deltaMode: WheelEvent.DOM_DELTA_PIXEL, bubbles: true, cancelable: true })
    wrapper.get('.ui5-grid-table-scroll').element.dispatchEvent(wheelNotch)
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
    await nextTick()

    expect(wrapper.findAll('.sapUiTableCtrl tbody > .sapUiTableContentRow').map(row => row.attributes('aria-rowindex'))).toEqual(['6', '7', '8'])
    expect(scrollbar.scrollTop).toBe(4 * 33)
  })

  it('maps native scrollbar movement back to the first visible row', async () => {
    const manyRows = Array.from({ length: 20 }, (_, index) => ({ ProductId: `P${index}`, Name: `Product ${index}` }))
    const wrapper = mount(Ui5GridTable, { props: { rows: manyRows, visibleRowCount: 3, rowHeight: 33 } })
    const scrollbar = wrapper.get('.sapUiTableVSb').element as HTMLElement
    Object.defineProperties(scrollbar, {
      scrollHeight: { configurable: true, value: manyRows.length * 33 },
      clientHeight: { configurable: true, value: 3 * 33 },
    })

    scrollbar.scrollTop = 6 * 33
    scrollbar.dispatchEvent(new Event('scroll'))
    await nextTick()

    expect(wrapper.findAll('.sapUiTableCtrl tbody > .sapUiTableContentRow').map(row => row.attributes('aria-rowindex'))).toEqual(['8', '9', '10'])
  })

  it('lets Fixed RowMode override the table height like OpenUI5', () => {
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows,
        height: '500px',
        rowMode: { type: 'Fixed', rowCount: 3 },
      },
    })

    expect((wrapper.element as HTMLElement).style.height).toBe('auto')
    wrapper.unmount()

    const legacyFixed = mount(Ui5GridTable, { props: { rows, height: '500px' } })
    expect((legacyFixed.element as HTMLElement).style.height).toBe('auto')
    legacyFixed.unmount()
  })

  it('uses Auto row-mode maxRowCount -1 as unbounded and lowers minRowCount when max is smaller', async () => {
    let resizeCallback: ResizeObserverCallback | undefined
    class TestResizeObserver {
      constructor(callback: ResizeObserverCallback) { resizeCallback = callback }
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal('ResizeObserver', TestResizeObserver)

    let wrapper: ReturnType<typeof mount> | undefined
    try {
      wrapper = mount(Ui5GridTable, {
        props: {
          rows,
          title: 'Products',
          visibleRowCount: 4,
          minAutoRowCount: 9,
          rowHeight: 33,
          rowMode: { type: 'Auto' },
        },
      })
      await nextTick()

      const root = wrapper.element as HTMLElement
      Object.defineProperty(root.querySelector('.sapUiTableBefore'), 'offsetHeight', { configurable: true, value: 36 })

      resizeCallback?.([{ contentRect: { height: 184 } } as unknown as ResizeObserverEntry], {} as ResizeObserver)
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
      await nextTick()
      const api = wrapper.vm as any
      // RowMode controls the rendered count; the deprecated table property remains 4.
      expect(api.getVisibleRowCount()).toBe(4)
      expect(wrapper.findAll('.sapUiTableCtrl tbody .sapUiTableContentRow')).toHaveLength(5)

      api.setRowMode({ type: 'Auto', minRowCount: 2, maxRowCount: -1 })
      resizeCallback?.([{ contentRect: { height: 349 } } as unknown as ResizeObserverEntry], {} as ResizeObserver)
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
      await nextTick()
      // The 34px Compact header area includes SAPUI5's 1px separator, leaving 263px / 33px for 7 full rows.
      expect(api.getVisibleRowCount()).toBe(4)
      expect(wrapper.findAll('.sapUiTableCtrl tbody .sapUiTableContentRow')).toHaveLength(7)
      expect(root.style.height).toBe('0px')

      const countAtLegacyRowHeight = wrapper.findAll('.sapUiTableCtrl tbody .sapUiTableContentRow').length
      api.setRowMode({ type: 'Auto', minRowCount: 2, maxRowCount: -1, rowContentHeight: 49 })
      await nextTick()
      const countAtTallerRowHeight = wrapper.findAll('.sapUiTableCtrl tbody .sapUiTableContentRow').length
      expect(countAtTallerRowHeight).toBeLessThan(countAtLegacyRowHeight)

      await wrapper.setProps({ rowMode: { type: 'Auto', minRowCount: 2, maxRowCount: -1, rowContentHeight: 33 } })
      expect(wrapper.findAll('.sapUiTableCtrl tbody .sapUiTableContentRow').length).toBeGreaterThan(countAtTallerRowHeight)

      api.setRowMode({ type: 'Auto', minRowCount: 5, maxRowCount: 3 })
      await nextTick()
      expect(api.getVisibleRowCount()).toBe(4)
      expect(wrapper.findAll('.sapUiTableCtrl tbody .sapUiTableContentRow')).toHaveLength(3)
      api.setVisibleRowCount(7)
      expect(api.getVisibleRowCount()).toBe(7)
      expect(wrapper.findAll('.sapUiTableCtrl tbody .sapUiTableContentRow')).toHaveLength(3)

      api.setRowMode({ type: 'Fixed' })
      expect(api.getVisibleRowCount()).toBe(7)
      api.setVisibleRowCount(7)
      expect(api.getVisibleRowCount()).toBe(7)
    }
    finally {
      wrapper?.unmount()
      vi.unstubAllGlobals()
    }
  })

  it('ignores manual visibleRowCount changes in legacy Auto mode like OpenUI5', () => {
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mount(Ui5GridTable, {
      props: { rows, visibleRowCount: 4, visibleRowCountMode: 'Auto' },
    })
    const api = wrapper.vm as any
    const renderedCount = wrapper.element.style.getPropertyValue('--ui5-vue-table-visible-rows')

    expect(api.setVisibleRowCount(7)).toBeDefined()
    expect(wrapper.emitted('update:visibleRowCount')).toBeUndefined()
    expect(wrapper.element.style.getPropertyValue('--ui5-vue-table-visible-rows')).toBe(renderedCount)
    expect(logError).toHaveBeenCalledExactlyOnceWith('VisibleRowCount will be ignored since VisibleRowCountMode is set to Auto')
    wrapper.unmount()
    logError.mockRestore()
  })

  it('validates VisibleRowCountMode enum values and restores its UI5 default', () => {
    const wrapper = mount(Ui5GridTable, { props: { rows } })
    const api = wrapper.vm as any
    const error = `"Invalid" is of type string, expected sap.ui.table.VisibleRowCountMode for property "visibleRowCountMode" of Element sap.ui.table.Table#${api.getId()}`

    expect(() => api.setVisibleRowCountMode('Invalid')).toThrow(error)
    expect(() => api.setProperty('visibleRowCountMode', 'Invalid')).toThrow(error)
    expect(api.getVisibleRowCountMode()).toBe('Fixed')
    expect(wrapper.emitted('update:visibleRowCountMode')).toBeUndefined()
    expect(api.setVisibleRowCountMode(null).getVisibleRowCountMode()).toBe('Fixed')
    expect(wrapper.emitted('update:visibleRowCountMode')).toBeUndefined()
    wrapper.unmount()
  })

  it('suppresses repeated visibleRowCountMode and minAutoRowCount updates', () => {
    const wrapper = mount(Ui5GridTable, { props: { rows, minAutoRowCount: 5 } })
    const api = wrapper.vm as any

    api.setVisibleRowCountMode('Fixed')
    api.setMinAutoRowCount(5)
    expect(api.getVisibleRowCountMode()).toBe('Fixed')
    expect(api.getMinAutoRowCount()).toBe(5)
    expect(wrapper.emitted('update:visibleRowCountMode')).toBeUndefined()
    expect(wrapper.emitted('update:minAutoRowCount')).toBeUndefined()
    wrapper.unmount()
  })

  it('reports legacy row-count setter warnings when an explicit RowMode owns the count', () => {
    const logWarning = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(Ui5GridTable, {
      props: { rows, visibleRowCount: 5, rowMode: { type: 'Fixed', rowCount: 3 } },
    })
    const api = wrapper.vm as any

    api.setVisibleRowCount(5)
    api.setVisibleRowCount(4)
    api.setVisibleRowCountMode('Auto')
    api.setVisibleRowCountMode('Auto')
    api.setMinAutoRowCount(9)
    api.setMinAutoRowCount(9)

    expect(api.getVisibleRowCount()).toBe(4)
    expect(api.getProperty('visibleRowCount')).toBe(4)
    expect(wrapper.emitted('update:visibleRowCount')).toEqual([[4]])
    expect(wrapper.emitted('update:visibleRowCountMode')).toEqual([['Auto']])
    expect(wrapper.emitted('update:minAutoRowCount')).toEqual([[9]])
    expect(logWarning.mock.calls).toEqual([
      ['If the "rowMode" aggregation is set, setting the "visibleRowCount" has no effect'],
      ['If the "rowMode" aggregation is set, setting the "visibleRowCount" has no effect'],
      ['If the "rowMode" aggregation is set, setting the "visibleRowCountMode" has no effect'],
      ['If the "rowMode" aggregation is set, setting the "visibleRowCountMode" has no effect'],
      ['If the "rowMode" aggregation is set, setting the "minAutoRowCount" has no effect'],
      ['If the "rowMode" aggregation is set, setting the "minAutoRowCount" has no effect'],
    ])
    wrapper.unmount()
    logWarning.mockRestore()
  })

  it('does not emit repeated visibleRowCount values', () => {
    const wrapper = mount(Ui5GridTable, { props: { rows } })
    const api = wrapper.vm as any

    api.setVisibleRowCount(10)
    api.setVisibleRowCount(8)
    api.setVisibleRowCount(8)

    expect(wrapper.emitted('update:visibleRowCount')).toEqual([[8]])
    wrapper.unmount()
  })

  it('validates the explicit RowMode kind and its OpenUI5 integer settings', () => {
    const wrapper = mount(Ui5GridTable, { props: { rows } })
    const api = wrapper.vm as any

    expect(() => api.setRowMode({ type: 'Responsive' })).toThrow('expected sap.ui.table.rowmodes.Type for aggregation "rowMode"')
    expect(() => api.setRowMode({ type: 'Fixed', rowCount: 2.5 })).toThrow('expected int for property "rowCount"')
    expect(() => api.setRowMode({ type: 'Interactive', minRowCount: '5' })).toThrow('expected int for property "minRowCount"')
    expect(api.getRowMode()).toBeNull()
    expect(wrapper.emitted('update:rowMode')).toBeUndefined()

    const mode = { type: 'Interactive', rowCount: 8, minRowCount: 5, maxRowCount: 10 }
    expect(api.setRowMode(mode).getRowMode()).toBe(mode)
    wrapper.unmount()
  })

  it('suppresses same-instance RowMode aggregation updates like OpenUI5', () => {
    const wrapper = mount(Ui5GridTable, { props: { rows } })
    const api = wrapper.vm as any
    const mode = { type: 'Fixed', rowCount: 6 }

    expect(api.setRowMode(mode).setRowMode(mode).getRowMode()).toBe(mode)
    expect(wrapper.emitted('update:rowMode')).toEqual([[mode]])

    api.setRowMode(null)
    expect(api.setRowMode(null).getRowMode()).toBeNull()
    expect(wrapper.emitted('update:rowMode')).toEqual([[mode], [null]])
    wrapper.unmount()
  })

  it('parents, propagates models to, and destroys UI5 RowMode instances', () => {
    const wrapper = mount(Ui5GridTable, { props: { rows } })
    const api = wrapper.vm as any
    const setParent = vi.fn()
    const setModel = vi.fn()
    const setBindingContext = vi.fn()
    const destroy = vi.fn()
    const mode = Object.assign(Object.create({ setParent, setModel, setBindingContext, destroy }), { type: 'Fixed', rowCount: 6 })
    const model = {}
    const context = {}

    api.setModel(model, 'sales').setBindingContext(context, 'sales')
    api.setRowMode(mode)
    expect(setParent.mock.calls.at(-1)?.[0]).toMatchObject({ toString: expect.any(Function) })
    expect(setModel).toHaveBeenCalledWith(model, 'sales')
    expect(setBindingContext).toHaveBeenCalledWith(context, 'sales')

    api.setRowMode({ type: 'Auto' })
    expect(setParent).toHaveBeenLastCalledWith(null)
    api.setRowMode(mode)
    api.destroyRowMode()
    expect(setParent).toHaveBeenLastCalledWith(null)
    expect(destroy).toHaveBeenCalledOnce()
    expect(api.getRowMode()).toBeNull()
    wrapper.unmount()
  })

  it('detaches and destroys owned row mode and context menu children when the table unmounts', () => {
    const modeParent = vi.fn()
    const modeDestroy = vi.fn()
    const contextMenuParent = vi.fn()
    const contextMenuDestroy = vi.fn()
    const rowMode = Object.assign(Object.create({ setParent: modeParent, destroy: modeDestroy }), { type: 'Fixed', rowCount: 4 })
    const contextMenu = { setParent: contextMenuParent, destroy: contextMenuDestroy, openAsContextMenu: vi.fn() }
    const wrapper = mount(Ui5GridTable, { props: { rows, rowMode, contextMenu } })

    wrapper.unmount()

    expect(modeParent).toHaveBeenLastCalledWith(null)
    expect(modeDestroy).toHaveBeenCalledOnce()
    expect(contextMenuParent).toHaveBeenLastCalledWith(null)
    expect(contextMenuDestroy).toHaveBeenCalledOnce()
  })

  it.each(['Fixed', 'Auto', 'Interactive'] as const)('accepts the OpenUI5 rowMode enum aggregation value %s', (mode) => {
    const wrapper = mount(Ui5GridTable, { props: { rows } })
    const api = wrapper.vm as any

    expect(api.setAggregation('rowMode', mode).getRowMode()).toBe(mode)
    expect(api.getAggregation('rowMode')).toBe(mode)
    expect(wrapper.emitted('update:rowMode')).toEqual([[mode]])
    wrapper.unmount()
  })

  it('clamps invalid minAutoRowCount and reports the OpenUI5 error', () => {
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mount(Ui5GridTable, { props: { rows, minAutoRowCount: 4 } })
    const api = wrapper.vm as any

    api.setMinAutoRowCount(0)

    expect(api.getMinAutoRowCount()).toBe(1)
    expect(wrapper.emitted('update:minAutoRowCount')).toEqual([[1]])
    expect(logError).toHaveBeenCalledExactlyOnceWith('The minAutoRowCount property must be greater than 0. The value has been set to 1.')
    wrapper.unmount()
    logError.mockRestore()
  })

  it('validates minAutoRowCount as an integer after its minimum clamp', () => {
    const wrapper = mount(Ui5GridTable, { props: { rows, minAutoRowCount: 4 } })
    const api = wrapper.vm as any
    const error = (value: number | string) => `"${value}" is of type ${typeof value}, expected int for property "minAutoRowCount" of Element sap.ui.table.Table#${api.getId()}`

    expect(() => api.setMinAutoRowCount(1.5)).toThrow(error(1.5))
    expect(() => api.setProperty('minAutoRowCount', '3')).toThrow(error('3'))
    expect(api.getMinAutoRowCount()).toBe(4)
    expect(wrapper.emitted('update:minAutoRowCount')).toBeUndefined()
    expect(api.setMinAutoRowCount(null).getMinAutoRowCount()).toBe(5)
    expect(wrapper.emitted('update:minAutoRowCount')).toEqual([[5]])
    wrapper.unmount()
  })

  it('warns before validating minAutoRowCount when a RowMode owns it', () => {
    const logWarning = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(Ui5GridTable, { props: { rows, rowMode: { type: 'Fixed', rowCount: 3 } } })
    const api = wrapper.vm as any

    expect(() => api.setMinAutoRowCount(1.5)).toThrow(`"1.5" is of type number, expected int for property "minAutoRowCount" of Element sap.ui.table.Table#${api.getId()}`)
    expect(logWarning).toHaveBeenCalledExactlyOnceWith('If the "rowMode" aggregation is set, setting the "minAutoRowCount" has no effect')
    expect(api.getMinAutoRowCount()).toBe(5)
    expect(wrapper.emitted('update:minAutoRowCount')).toBeUndefined()
    wrapper.unmount()
    logWarning.mockRestore()
  })

  it('recalculates legacy Auto row count when its mode or minimum changes', async () => {
    let resizeCallback: ResizeObserverCallback | undefined
    class TestResizeObserver {
      constructor(callback: ResizeObserverCallback) { resizeCallback = callback }
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal('ResizeObserver', TestResizeObserver)

    let wrapper: ReturnType<typeof mount> | undefined
    try {
      wrapper = mount(Ui5GridTable, {
        props: { rows, visibleRowCount: 4, rowHeight: 33, minAutoRowCount: 2 },
      })
      await nextTick()

      const root = wrapper.element as HTMLElement
      Object.defineProperty(root.querySelector('.sapUiTableBefore'), 'offsetHeight', { configurable: true, value: 36 })
      resizeCallback?.([{ contentRect: { height: 349 } } as unknown as ResizeObserverEntry], {} as ResizeObserver)
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
      await nextTick()

      const api = wrapper.vm as any
      api.setVisibleRowCountMode('Auto')
      expect(api.getVisibleRowCount()).toBe(7)

      api.setMinAutoRowCount(9)
      expect(api.getVisibleRowCount()).toBe(9)

      await wrapper.setProps({ minAutoRowCount: 10 })
      expect(api.getVisibleRowCount()).toBe(10)
    }
    finally {
      wrapper?.unmount()
      vi.unstubAllGlobals()
    }
  })

  it('calculates Auto row count from measured table chrome', async () => {
    let resizeCallback: ResizeObserverCallback | undefined
    const observedElements: Element[] = []
    class TestResizeObserver {
      constructor(callback: ResizeObserverCallback) { resizeCallback = callback }
      observe(target?: Element) {
        if (target)
          observedElements.push(target)
      }

      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal('ResizeObserver', TestResizeObserver)

    const host = document.createElement('div')
    document.body.appendChild(host)
    const wrapper = mount(Ui5GridTable, {
      attachTo: host,
      props: {
        rows,
        rowHeight: 33,
        columnHeaderHeight: 33,
        rowMode: { type: 'Auto', minRowCount: 1, maxRowCount: -1 },
        columnDefinitions: [{ property: 'Name', label: 'Product' }],
      },
      slots: {
        extension: () => h('div', 'Extension toolbar'),
        footer: () => h('div', 'Table footer'),
      },
    })

    try {
      const root = wrapper.element as HTMLElement
      const chrome = root.querySelector('.sapUiTableBefore') as HTMLElement
      Object.defineProperty(root.parentElement, 'clientHeight', { configurable: true, value: 25 + 100 + 33 + 16 + 8 * 33 })
      Object.defineProperty(root, 'clientHeight', { configurable: true, value: 25 + 100 + 33 + 16 + 8 * 33 })
      Object.defineProperty(chrome, 'offsetHeight', { configurable: true, value: 100 })

      resizeCallback?.([{ contentRect: { height: 25 + 100 + 33 + 16 + 8 * 33 } } as ResizeObserverEntry], {} as ResizeObserver)
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
      await nextTick()

      expect((wrapper.vm as any).getVisibleRowCount()).toBe(10)
      expect(wrapper.findAll('.sapUiTableCtrl tbody .sapUiTableContentRow')).toHaveLength(8)
      await wrapper.setProps({ height: '500px' })
      await nextTick()
      expect(observedElements.at(-1)).toBe(root)

      Object.defineProperty(chrome, 'offsetHeight', { configurable: true, value: 133 })
      await new Promise<void>(resolve => setTimeout(resolve, 220))
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
      await nextTick()
      expect((wrapper.vm as any).getVisibleRowCount()).toBe(10)
      expect(wrapper.findAll('.sapUiTableCtrl tbody .sapUiTableContentRow')).toHaveLength(7)

      const clearIntervalSpy = vi.spyOn(globalThis, 'clearInterval')
      const api = wrapper.vm as any
      api.setRowMode({ type: 'Fixed', rowCount: 3 })
      await nextTick()
      expect(clearIntervalSpy).toHaveBeenCalled()
      clearIntervalSpy.mockRestore()
    }
    finally {
      wrapper.unmount()
      host.remove()
      vi.unstubAllGlobals()
    }
  })

  it('rejects invalid and fixed-row-conflicting visible row counts like OpenUI5', () => {
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mount(Ui5GridTable, {
      props: { rows, visibleRowCount: 5, fixedRowCount: 1, fixedBottomRowCount: 1 },
    })
    const api = wrapper.vm as any

    api.setVisibleRowCount(Number.NaN)
    api.setVisibleRowCount(Number.POSITIVE_INFINITY)
    api.setVisibleRowCount(2)
    api.setVisibleRowCount(null)
    expect(wrapper.emitted('update:visibleRowCount')).toBeUndefined()
    expect(api.getVisibleRowCount()).toBe(5)
    expect(logError.mock.calls).toEqual([
      [`Table: ${api.getId()} visibleRowCount('2') must be bigger than number of fixed rows('2')`],
      [`Table: ${api.getId()} visibleRowCount('null') must be bigger than number of fixed rows('2')`],
    ])

    api.setVisibleRowCount(3)
    expect(wrapper.emitted('update:visibleRowCount')).toEqual([[3]])
    expect(api.getVisibleRowCount()).toBe(3)
    wrapper.unmount()
    logError.mockRestore()
  })

  it('validates visibleRowCount as an integer and preserves accepted values', () => {
    const wrapper = mount(Ui5GridTable, { props: { rows, visibleRowCount: 5 } })
    const api = wrapper.vm as any

    expect(() => api.setVisibleRowCount(2.5)).toThrow('expected int for property "visibleRowCount"')
    expect(wrapper.emitted('update:visibleRowCount')).toBeUndefined()

    api.setVisibleRowCount(-2)
    expect(wrapper.emitted('update:visibleRowCount')).toEqual([[-2]])
    expect(api.getVisibleRowCount()).toBe(-2)
    wrapper.unmount()
  })

  it('uses the SAP bottom placeholder instead of rendering empty rows for hideEmptyRows', async () => {
    const columns = () => h(Ui5TableColumn, { property: 'Name', label: 'Product' })
    const visible = mount(Ui5GridTable, {
      props: {
        rows,
        rowMode: { type: 'Auto', minRowCount: 4, maxRowCount: 4 },
        showNoData: true,
      },
      slots: { default: columns },
    })
    expect(visible.findAll('.sapUiTableCtrl tbody > .sapUiTableContentRow')).toHaveLength(4)
    expect(visible.findAll('.sapUiTableCtrl tbody > .sapUiTableContentRow.sapUiTableRowHidden')).toHaveLength(2)

    const hidden = mount(Ui5GridTable, {
      props: {
        rows,
        rowMode: { type: 'Auto', minRowCount: 4, maxRowCount: 4, hideEmptyRows: true },
        showNoData: true,
      },
      slots: { default: columns },
    })
    expect(hidden.findAll('.sapUiTableCtrl tbody > .sapUiTableContentRow')).toHaveLength(2)
    expect(hidden.findAll('.sapUiTableCtrl tbody > .sapUiTableContentRow.sapUiTableRowHidden')).toHaveLength(0)
    expect(hidden.find('.sapUiTableCtrlEmpty').exists()).toBe(false)
    expect(Number.parseFloat(hidden.get('.sapUiTablePlaceholder').element.getAttribute('style')?.match(/height:\s*([\d.]+)px/)?.[1] ?? '0')).toBeGreaterThan(0)

    const pinned = mount(Ui5GridTable, {
      props: {
        rows: Array.from({ length: 4 }, (_, index) => ({ Name: `Product ${index}` })),
        rowMode: { type: 'Auto', minRowCount: 5, maxRowCount: 5, fixedTopRowCount: 3, fixedBottomRowCount: 2, hideEmptyRows: true },
      },
      slots: { default: columns },
    })
    const pinnedRows = pinned.findAll('.sapUiTableCtrl tbody > .sapUiTableContentRow')
    expect(pinnedRows).toHaveLength(4)
    expect(pinnedRows.filter(row => row.classes().includes('sapUiTableRowHidden'))).toHaveLength(0)
    expect(pinnedRows.some(row => row.classes().includes('sapUiTableRowLastFixedTop'))).toBe(true)
    expect(pinnedRows.some(row => row.classes().includes('sapUiTableRowFirstScrollable'))).toBe(true)
    expect(pinnedRows.some(row => row.classes().includes('sapUiTableRowFirstFixedBottom'))).toBe(true)
    expect(pinned.find('.sapUiTablePlaceholder').exists()).toBe(true)

    const fixedHidden = mount(Ui5GridTable, {
      props: { rows, rowMode: { type: 'Fixed', rowCount: 4, hideEmptyRows: true } },
      slots: { default: columns },
    })
    expect(fixedHidden.findAll('.sapUiTableCtrl tbody > .sapUiTableContentRow')).toHaveLength(2)
    expect(fixedHidden.findAll('.sapUiTableCtrl tbody > .sapUiTableContentRow.sapUiTableRowHidden')).toHaveLength(0)
    expect(fixedHidden.find('.sapUiTablePlaceholder').exists()).toBe(true)

    const interactive = mount(Ui5GridTable, {
      props: { rows, rowMode: { type: 'Interactive', rowCount: 4, minRowCount: 2 } },
      slots: { default: columns },
    })
    expect(interactive.findAll('.sapUiTableCtrl tbody > .sapUiTableContentRow')).toHaveLength(4)
    expect(() => (interactive.vm as any).setRowMode({ type: 'Interactive', hideEmptyRows: true })).toThrow('Property "hideEmptyRows" is not supported by sap.ui.table.rowmodes.Interactive.')

    const emptyHidden = mount(Ui5GridTable, {
      props: {
        rows: [],
        columnDefinitions: [{ property: 'Name', label: 'Product' }],
        rowMode: { type: 'Auto', hideEmptyRows: true },
        showNoData: true,
      },
    })
    expect(emptyHidden.find('.sapUiTableCtrlEmpty').exists()).toBe(false)
    expect(emptyHidden.find('.sapUiTablePlaceholder').exists()).toBe(true)

    const emptyVisible = mount(Ui5GridTable, {
      props: {
        rows: [],
        columnDefinitions: [{ property: 'Name', label: 'Product' }],
        rowMode: { type: 'Auto', hideEmptyRows: false },
        showNoData: true,
      },
    })
    expect(emptyVisible.find('.sapUiTableCtrlEmpty').exists()).toBe(true)

    const requests: Array<[number, number]> = []
    const loadingBinding = {
      contexts: { value: [] },
      getLength: () => -1,
      requestContexts: async (start = 0, length = 0) => {
        requests.push([start, length])
        return []
      },
    }
    const loading = mount(Ui5GridTable, {
      props: {
        binding: loadingBinding,
        rowMode: { type: 'Fixed', rowCount: 4, hideEmptyRows: true },
        threshold: 0,
      },
      slots: { default: columns },
    })
    await nextTick()
    expect(requests).toContainEqual([0, 4])

    visible.unmount()
    hidden.unmount()
    pinned.unmount()
    fixedHidden.unmount()
    interactive.unmount()
    emptyHidden.unmount()
    emptyVisible.unmount()
    loading.unmount()
  })

  it('renders SAP dummy balancing cells only when all visible columns have fixed widths', () => {
    const fixedWidth = mount(Ui5GridTable, {
      props: {
        rows: [{ Name: 'Product' }],
        rowMode: { type: 'Fixed', rowCount: 2 },
        columnDefinitions: [{ property: 'Name', label: 'Product', width: '16rem' }],
      },
    })
    const variableWidth = mount(Ui5GridTable, {
      props: {
        rows: [{ Name: 'Product' }],
        rowMode: { type: 'Fixed', rowCount: 2 },
        columnDefinitions: [{ property: 'Name', label: 'Product', width: '100%' }],
      },
    })

    expect(fixedWidth.find('.sapUiTableCtrl thead th.sapUiTableCellDummy').attributes('role')).toBe('presentation')
    expect(fixedWidth.findAll('.sapUiTableCtrl tbody tr.sapUiTableContentRow td.sapUiTableCellDummy')).toHaveLength(2)
    expect(variableWidth.find('.sapUiTableCellDummy').exists()).toBe(false)
    fixedWidth.unmount()
    variableWidth.unmount()
  })

  it('shows the SAP scroll handle with the visible row range and hides it after three seconds', async () => {
    vi.useFakeTimers()
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows: Array.from({ length: 20 }, (_, index) => ({ ProductId: `P${index + 1}` })),
        visibleRowCount: 5,
        showScrollHandle: 'On',
      },
    })

    try {
      const scrollbar = wrapper.get('.sapUiTableVSb').element as HTMLElement
      Object.defineProperties(scrollbar, {
        clientHeight: { configurable: true, value: 100 },
        scrollHeight: { configurable: true, value: 400 },
        offsetTop: { configurable: true, value: 20 },
      })
      scrollbar.scrollTop = 245
      await wrapper.get('.sapUiTableVSb').trigger('scroll')

      const handle = wrapper.get('.sapUiTableVScrHandle')
      expect(handle.classes()).toContain('sapUiTableVScrHandleVisible')
      expect(handle.text()).toContain('Rows 6 - 10 of 20')
      expect(handle.attributes('style')).toContain('top: 57.5px')

      await vi.advanceTimersByTimeAsync(2999)
      expect(handle.classes()).toContain('sapUiTableVScrHandleVisible')
      await vi.advanceTimersByTimeAsync(1)
      expect(handle.classes()).not.toContain('sapUiTableVScrHandleVisible')
    }
    finally {
      wrapper.unmount()
      vi.useRealTimers()
    }
  })

  it('does not create a SAP scroll handle when showScrollHandle is Off', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows: Array.from({ length: 20 }, (_, index) => ({ ProductId: `P${index + 1}` })),
        visibleRowCount: 5,
        showScrollHandle: 'Off',
      },
    })

    await wrapper.get('.sapUiTableVSb').trigger('scroll')
    expect(wrapper.find('.sapUiTableVScrHandle').exists()).toBe(false)
  })

  it('shows the default SAP scroll handle during touch scrolling only', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows: Array.from({ length: 20 }, (_, index) => ({ ProductId: `P${index + 1}` })),
        visibleRowCount: 5,
      },
    })
    const scrollbar = wrapper.get('.sapUiTableVSb').element as HTMLElement

    scrollbar.scrollTop = 165
    await wrapper.get('.sapUiTableVSb').trigger('scroll')
    expect(wrapper.get('.sapUiTableVScrHandle').classes()).not.toContain('sapUiTableVScrHandleVisible')

    await wrapper.trigger('touchstart')
    scrollbar.scrollTop = 330
    await wrapper.get('.sapUiTableVSb').trigger('scroll')
    expect(wrapper.get('.sapUiTableVScrHandle').classes()).toContain('sapUiTableVScrHandleVisible')

    wrapper.unmount()
  })

  it('keeps the default scroll handle visible while dragging and fades it after release', async () => {
    vi.useFakeTimers()
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows: Array.from({ length: 20 }, (_, index) => ({ ProductId: `P${index + 1}` })),
        visibleRowCount: 5,
      },
    })

    try {
      const scrollbar = wrapper.get('.sapUiTableVSb').element as HTMLElement
      Object.defineProperties(scrollbar, {
        clientHeight: { configurable: true, value: 100 },
        scrollHeight: { configurable: true, value: 400 },
      })
      await wrapper.trigger('touchstart')
      scrollbar.scrollTop = 100
      await wrapper.get('.sapUiTableVSb').trigger('scroll')
      const handle = wrapper.get('.sapUiTableVScrHandle')

      const pointerDown = new Event('pointerdown', { bubbles: true, cancelable: true })
      Object.defineProperties(pointerDown, { button: { value: 0 }, clientY: { value: 50 } })
      const eventInvokerSymbol = Object.getOwnPropertySymbols(handle.element).find(symbol => symbol.description === '_vei')
      const eventInvokers = eventInvokerSymbol ? (handle.element as HTMLElement & Record<symbol, Record<string, unknown>>)[eventInvokerSymbol] : undefined
      expect(Object.keys(eventInvokers ?? {})).toContain('onPointerdown')
      // Invoke the registered handler directly because jsdom's synthetic pointerdown is dropped under fake timers.
      ;(wrapper.vm as any).$.setupState.onScrollHandlePointerDown(pointerDown)
      const pointerMove = new Event('pointermove', { bubbles: true, cancelable: true })
      Object.defineProperties(pointerMove, { button: { value: 0 }, clientY: { value: 80 } })
      document.dispatchEvent(pointerMove)
      await vi.advanceTimersByTimeAsync(4000)
      expect(handle.classes()).toContain('sapUiTableVScrHandleVisible')

      document.dispatchEvent(new Event('pointerup'))
      await vi.advanceTimersByTimeAsync(2999)
      expect(handle.classes()).toContain('sapUiTableVScrHandleVisible')
      await vi.advanceTimersByTimeAsync(1)
      expect(handle.classes()).not.toContain('sapUiTableVScrHandleVisible')
    }
    finally {
      wrapper.unmount()
      vi.useRealTimers()
    }
  })

  it('renders Interactive row-mode resizing semantics and handles keyboard bounds', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows: Array.from({ length: 20 }, (_, index) => ({ ProductId: `P${index}`, Name: `Product ${index}` })),
        rowMode: { type: 'Interactive', rowCount: 8, minRowCount: 5, maxRowCount: 10 },
      },
    })
    const resizer = wrapper.get('.sapUiTableHeightResizer')
    const announcement = wrapper.get('.sapUiTableHeightResizerAnnouncement')
    const api = wrapper.vm as any

    expect(announcement.attributes()).toMatchObject({ 'role': 'status', 'aria-live': 'polite' })
    expect(announcement.text()).toBe('')
    expect(resizer.attributes()).toMatchObject({
      'role': 'separator',
      'aria-orientation': 'horizontal',
      'title': 'Resize Table Height',
      'tabindex': '0',
      'aria-valuemin': '5',
      'aria-valuemax': '10',
      'aria-valuenow': '8',
    })
    expect(resizer.get('.sapUiTableHeightResizerGripIcon').attributes('data-sap-ui-icon-content')?.codePointAt(0)).toBe(0xE1FB)
    expect(api.getVisibleRowCount()).toBe(10)
    expect(api.getProperty('visibleRowCount')).toBe(10)
    const shortDataWrapper = mount(Ui5GridTable, {
      props: { rows: [{ ProductId: 'Only row' }], rowMode: { type: 'Interactive', rowCount: 5, minRowCount: 5, maxRowCount: 10 } },
    })
    expect(shortDataWrapper.findAll('.sapUiTableCtrl tbody .sapUiTableContentRow')).toHaveLength(5)
    expect(shortDataWrapper.findAll('.sapUiTableCtrl tbody .sapUiTableRowHidden')).toHaveLength(4)

    const down = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })
    resizer.element.dispatchEvent(down)
    await nextTick()
    expect(down.defaultPrevented).toBe(true)
    expect(resizer.attributes('aria-valuenow')).toBe('9')
    expect(api.getVisibleRowCount()).toBe(10)
    expect(api.getProperty('visibleRowCount')).toBe(10)
    expect(announcement.text()).toBe('9 rows shown')

    await resizer.trigger('keydown', { key: 'End' })
    expect(resizer.attributes('aria-valuenow')).toBe('10')
    await resizer.trigger('keydown', { key: 'ArrowDown' })
    expect(resizer.attributes('aria-valuenow')).toBe('10')
    await resizer.trigger('keydown', { key: 'Home' })
    expect(resizer.attributes('aria-valuenow')).toBe('5')
    await resizer.trigger('keydown', { key: 'ArrowUp' })
    expect(resizer.attributes('aria-valuenow')).toBe('5')
    expect(api.getRowMode()).toEqual({ type: 'Interactive', rowCount: 8, minRowCount: 5, maxRowCount: 10 })
    shortDataWrapper.unmount()
  })

  it('supports the deprecated Interactive visibleRowCountMode and updates its visibleRowCount property', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows: Array.from({ length: 20 }, (_, index) => ({ ProductId: `P${index}` })),
        visibleRowCount: 7,
        minAutoRowCount: 5,
        visibleRowCountMode: 'Interactive',
      },
    })
    const resizer = wrapper.get('.sapUiTableHeightResizer')
    const api = wrapper.vm as any

    expect(resizer.attributes()).toMatchObject({
      'role': 'separator',
      'aria-valuemin': '5',
      'aria-valuenow': '7',
    })
    await resizer.trigger('keydown', { key: 'ArrowDown' })
    expect(api.getVisibleRowCount()).toBe(8)
    expect(wrapper.emitted('update:visibleRowCount')?.at(-1)).toEqual([8])

    await resizer.trigger('keydown', { key: 'Home' })
    expect(api.getVisibleRowCount()).toBe(5)
    expect(wrapper.emitted('update:visibleRowCount')?.at(-1)).toEqual([5])
    await resizer.trigger('keydown', { key: 'ArrowUp' })
    expect(api.getVisibleRowCount()).toBe(5)

    wrapper.unmount()
  })

  it('uses the pinned SAPUI5 row-resizer translations and reacts to locale changes', async () => {
    const previousLanguage = document.documentElement.lang
    const wrapper = mount(Ui5GridTable, {
      props: { rows, rowMode: { type: 'Interactive', rowCount: 8, minRowCount: 5, maxRowCount: 10 } },
    })

    try {
      const resizer = wrapper.get('.sapUiTableHeightResizer')
      expect(resizer.attributes('title')).toBe('Resize Table Height')
      document.documentElement.lang = 'de'
      await vi.waitFor(() => expect(resizer.attributes('title')).toBe('Höhe der Tabelle ändern'))

      await resizer.trigger('contextmenu')
      expect(wrapper.get('[role="menu"]').text()).toContain('Eine Zeile nach oben verschieben')
      expect(wrapper.get('[role="menu"]').text()).toContain('Pfeil nach oben')

      await resizer.trigger('keydown', { key: 'ArrowDown' })
      expect(wrapper.get('.sapUiTableHeightResizerAnnouncement').text()).toBe('Es werden 9 Zeilen angezeigt.')
    }
    finally {
      wrapper.unmount()
      document.documentElement.lang = previousLanguage
    }
  })

  it('navigates the Interactive row-resizer menu with SAP menu keys', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, rowMode: { type: 'Interactive', rowCount: 8, minRowCount: 5, maxRowCount: 10 } },
      attachTo: document.body,
    })
    const resizer = wrapper.get('.sapUiTableHeightResizer')
    await resizer.trigger('contextmenu')
    const items = wrapper.findAll('[role="menuitem"]')
    expect(items).toHaveLength(4)
    expect(document.activeElement).toBe(items[0]!.element)

    const dispatchKey = (target: Element, key: string) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
      target.dispatchEvent(event)
      return event
    }
    const down = dispatchKey(items[0]!.element, 'ArrowDown')
    expect(down.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(items[1]!.element)
    dispatchKey(items[1]!.element, 'End')
    expect(document.activeElement).toBe(items[3]!.element)
    dispatchKey(items[3]!.element, 'ArrowDown')
    expect(document.activeElement).toBe(items[3]!.element)
    dispatchKey(items[3]!.element, 'PageUp')
    expect(document.activeElement).toBe(items[0]!.element)

    const escape = dispatchKey(items[0]!.element, 'Escape')
    await nextTick()
    expect(escape.defaultPrevented).toBe(true)
    expect(wrapper.find('[role="menu"]').exists()).toBe(false)
    expect(document.activeElement).toBe(resizer.element)
    wrapper.unmount()
  })

  it('toggles Interactive row count between maximum, minimum, and configured count on double click', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, rowMode: { type: 'Interactive', rowCount: 8, minRowCount: 5, maxRowCount: 10 } },
    })
    const resizer = wrapper.get('.sapUiTableHeightResizer')
    const api = wrapper.vm as any

    await resizer.trigger('dblclick')
    expect(api.getVisibleRowCount()).toBe(10)
    expect(resizer.attributes('aria-valuenow')).toBe('10')
    await resizer.trigger('dblclick')
    expect(resizer.attributes('aria-valuenow')).toBe('5')
    await resizer.trigger('dblclick')
    expect(resizer.attributes('aria-valuenow')).toBe('8')

    api.setVisibleRowCount(6)
    expect(api.getVisibleRowCount()).toBe(6)
    expect(resizer.attributes('aria-valuenow')).toBe('8')
    expect(api.getRowMode().rowCount).toBe(8)
  })

  it('applies Interactive defaults and uses the minimum when the configured maximum is smaller', () => {
    const defaultMode = mount(Ui5GridTable, { props: { rows, rowHeight: 33, rowMode: { type: 'Interactive' } } })
    expect(defaultMode.get('.sapUiTableHeightResizer').attributes()).toMatchObject({
      'aria-valuemin': '5',
      'aria-valuenow': '10',
      'aria-valuemax': String(Math.floor(window.innerHeight / 33)),
    })

    const boundedMode = mount(Ui5GridTable, {
      props: { rows, rowMode: { type: 'Interactive', rowCount: 3, minRowCount: 5, maxRowCount: 2 } },
    })
    expect(boundedMode.get('.sapUiTableHeightResizer').attributes()).toMatchObject({
      'aria-valuemin': '5',
      'aria-valuemax': '5',
      'aria-valuenow': '5',
    })
    defaultMode.unmount()
    boundedMode.unmount()
  })

  it('resizes Interactive row mode by dragging in row-height increments and cancels pointer drags', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows: Array.from({ length: 20 }, (_, index) => ({ ProductId: `P${index}` })), rowHeight: 33, rowMode: { type: 'Interactive', rowCount: 8, minRowCount: 5, maxRowCount: 10 } },
    })
    const resizer = wrapper.get('.sapUiTableHeightResizer')
    const dispatchPointer = (type: string, clientY: number) => resizer.element.dispatchEvent(new MouseEvent(type, {
      bubbles: true,
      cancelable: true,
      button: 0,
      clientY,
    }))
    const api = wrapper.vm as any

    dispatchPointer('pointerdown', 10)
    await nextTick()
    expect(resizer.classes()).toContain('sapUiTableHeightResizerActive')
    dispatchPointer('pointermove', 76)
    dispatchPointer('pointerup', 76)
    await nextTick()
    expect(api.getVisibleRowCount()).toBe(10)
    expect(resizer.attributes('aria-valuenow')).toBe('10')
    expect(resizer.classes()).not.toContain('sapUiTableHeightResizerActive')

    dispatchPointer('pointerdown', 80)
    dispatchPointer('pointermove', 150)
    dispatchPointer('pointercancel', 150)
    await nextTick()
    expect(api.getVisibleRowCount()).toBe(10)
    expect(resizer.attributes('aria-valuenow')).toBe('10')
  })

  it('provides the Interactive row resizer context menu actions', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, rowMode: { type: 'Interactive', rowCount: 8, minRowCount: 5, maxRowCount: 10 } },
    })
    const resizer = wrapper.get('.sapUiTableHeightResizer')
    const api = wrapper.vm as any

    await resizer.trigger('contextmenu', { clientX: 42, clientY: 80 })
    expect(wrapper.get('[role="menu"]').text()).toContain('Minimize Section')
    expect(wrapper.findAll('[role="menuitem"]')).toHaveLength(4)
    await wrapper.get('[role="menuitem"]').trigger('click')
    expect(api.getVisibleRowCount()).toBe(10)
    expect(resizer.attributes('aria-valuenow')).toBe('7')

    await resizer.trigger('contextmenu')
    const minimize = wrapper.findAll('[role="menuitem"]').find(item => item.text().includes('Minimize Section'))
    await minimize?.trigger('click')
    expect(resizer.attributes('aria-valuenow')).toBe('5')
  })

  it('pins legacy and row-mode fixed top/bottom rows while scrolling the middle rows', async () => {
    const manyRows = Array.from({ length: 12 }, (_, index) => ({ ProductId: `P${index}`, Name: `Product ${index}` }))
    const wrapper = mount(Ui5GridTable, {
      props: { rows: manyRows, visibleRowCount: 5, fixedRowCount: 1, fixedBottomRowCount: 1 },
    })
    const getRenderedIndexes = () => wrapper.findAll('.sapUiTableCtrl .sapUiTableContentRow')
      .map(row => Number(row.attributes('data-ui5-row-index')))

    expect(getRenderedIndexes()).toEqual([0, 1, 2, 3, 11])
    expect(wrapper.findAll('.ui5-grid-table-row-header > .sapUiTableContentRow')).toHaveLength(5)
    expect(wrapper.find('.sapUiTableCtrl .sapUiTableRowLastFixedTop').attributes('data-ui5-row-index')).toBe('0')
    expect(wrapper.find('.sapUiTableCtrl .sapUiTableRowFirstScrollable').attributes('data-ui5-row-index')).toBe('1')
    expect(wrapper.find('.sapUiTableCtrl .sapUiTableRowLastScrollable').attributes('data-ui5-row-index')).toBe('3')
    expect(wrapper.find('.sapUiTableCtrl .sapUiTableRowFirstFixedBottom').attributes('data-ui5-row-index')).toBe('11')

    const api = wrapper.vm as any
    expect(api.setFirstVisibleRow(2).getFirstVisibleRow()).toBe(2)
    await nextTick()
    expect(getRenderedIndexes()).toEqual([0, 3, 4, 5, 11])

    api.setRowMode({ type: 'Fixed', rowCount: 5, fixedTopRowCount: 2, fixedBottomRowCount: 1 })
    api.setFirstVisibleRow(0)
    await nextTick()
    expect(getRenderedIndexes()).toEqual([0, 1, 2, 3, 11])

    // The legacy fixedRowCount property is retained by the table API but does
    // not override fixed row counts owned by a RowMode aggregation.
    api.setFixedRowCount(3)
    expect(api.getFixedRowCount()).toBe(3)
    expect(api.setFirstVisibleRow(0).getFixedRowCount()).toBe(3)
    await nextTick()
    expect(getRenderedIndexes()).toEqual([0, 1, 2, 3, 11])

    api.setRowMode({ type: 'Fixed', rowCount: 5, fixedTopRowCount: 3, fixedBottomRowCount: 3 })
    api.setFirstVisibleRow(0)
    await nextTick()
    // OpenUI5 reduces fixed bottom rows first and preserves a scrollable row.
    expect(getRenderedIndexes()).toEqual([0, 1, 2, 3, 11])
  })

  it('fires firstVisibleRowChanged once with the clamped row index', async () => {
    const manyRows = Array.from({ length: 12 }, (_, index) => ({ ProductId: `P${index}`, Name: `Product ${index}` }))
    const wrapper = mount(Ui5GridTable, {
      props: { rows: manyRows, visibleRowCount: 5 },
    })
    const api = wrapper.vm as any

    api.setFirstVisibleRow(2)
    expect(wrapper.emitted('firstVisibleRowChanged')).toEqual([[{ firstVisibleRow: 2 }]])
    expect(wrapper.emitted('update:firstVisibleRow')).toEqual([[2]])

    api.setFirstVisibleRow(2)
    api.setFirstVisibleRow(99)
    expect(api.getFirstVisibleRow()).toBe(7)
    expect(wrapper.emitted('firstVisibleRowChanged')).toEqual([
      [{ firstVisibleRow: 2 }],
      [{ firstVisibleRow: 7 }],
    ])

    await wrapper.setProps({ firstVisibleRow: 6 })
    await nextTick()
    expect(api.getFirstVisibleRow()).toBe(6)
    expect(wrapper.emitted('firstVisibleRowChanged')).toEqual([
      [{ firstVisibleRow: 2 }],
      [{ firstVisibleRow: 7 }],
      [{ firstVisibleRow: 6 }],
    ])
    wrapper.unmount()
  })

  it('resets the first visible row after table and binding sort changes', async () => {
    const model = new JsonModel({ Products: Array.from({ length: 8 }, (_, index) => ({ Name: `Product ${index}` })) })
    const binding = model.bindList('/Products')
    const wrapper = mount(Ui5GridTable, {
      props: { binding, visibleRowCount: 2 },
      slots: { default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product', sortProperty: 'Name' }) },
    })
    const api = wrapper.vm as any

    await nextTick()
    api.setFirstVisibleRow(3)
    expect(api.getFirstVisibleRow()).toBe(3)
    api.sort('Name', 'Descending')
    await nextTick()
    expect(api.getFirstVisibleRow()).toBe(0)

    api.setFirstVisibleRow(3)
    binding.sort([{ path: 'Name' }])
    await nextTick()
    expect(api.getFirstVisibleRow()).toBe(0)
    expect(wrapper.emitted('firstVisibleRowChanged')?.map(([event]) => event)).toEqual([
      { firstVisibleRow: 3 },
      { firstVisibleRow: 0 },
      { firstVisibleRow: 3 },
      { firstVisibleRow: 0 },
    ])

    wrapper.unmount()
  })

  it('logs and clamps a negative firstVisibleRow like OpenUI5', () => {
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mount(Ui5GridTable, {
      props: { rows: Array.from({ length: 12 }, (_, index) => ({ ProductId: `P${index}` })), visibleRowCount: 5, firstVisibleRow: 2 },
    })
    const api = wrapper.vm as any

    expect(api.setFirstVisibleRow(-2).getFirstVisibleRow()).toBe(0)
    expect(wrapper.emitted('update:firstVisibleRow')).toEqual([[0]])
    expect(wrapper.emitted('firstVisibleRowChanged')).toEqual([[{ firstVisibleRow: 0 }]])
    expect(logError).toHaveBeenCalledOnce()
    expect(logError).toHaveBeenCalledWith('The index of the first visible row must be greater than or equal to 0. The value has been set to 0.')

    wrapper.unmount()
    logError.mockRestore()
  })

  it('validates overlay and busy-indicator booleans through their setters and generic property API', () => {
    const wrapper = mount(Ui5GridTable, { props: { rows } })
    const api = wrapper.vm as any
    const error = `"false" is of type string, expected boolean for property "showOverlay" of Element sap.ui.table.Table#${api.getId()}`

    expect(() => api.setShowOverlay('false')).toThrow(error)
    expect(() => api.setProperty('showOverlay', 'false')).toThrow(error)
    expect(api.getShowOverlay()).toBe(false)
    expect(wrapper.emitted('update:showOverlay')).toBeUndefined()
    api.setShowOverlay(false)
    expect(wrapper.emitted('update:showOverlay')).toBeUndefined()

    expect(api.setProperty('showOverlay', true).getShowOverlay()).toBe(true)
    api.setShowOverlay(true)
    expect(api.setProperty('showOverlay', null).getShowOverlay()).toBe(false)
    api.setShowOverlay(false)
    expect(wrapper.emitted('update:showOverlay')).toEqual([[true], [false]])

    const busyError = `"false" is of type string, expected boolean for property "enableBusyIndicator" of Element sap.ui.table.Table#${api.getId()}`
    expect(() => api.setEnableBusyIndicator('false')).toThrow(busyError)
    expect(() => api.setProperty('enableBusyIndicator', 'false')).toThrow(busyError)
    expect(api.getEnableBusyIndicator()).toBe(false)
    expect(wrapper.emitted('update:enableBusyIndicator')).toBeUndefined()
    expect(api.setProperty('enableBusyIndicator', true).getEnableBusyIndicator()).toBe(true)
    expect(api.setProperty('enableBusyIndicator', null).getEnableBusyIndicator()).toBe(false)
    expect(wrapper.emitted('update:enableBusyIndicator')).toEqual([[true], [false]])

    const busyPropertyError = `"false" is of type string, expected boolean for property "busy" of Element sap.ui.table.Table#${api.getId()}`
    const busyEventsBeforeValidation = [...(wrapper.emitted('update:busy') ?? [])]
    expect(() => api.setBusy('false')).toThrow(busyPropertyError)
    expect(() => api.setProperty('busy', 'false')).toThrow(busyPropertyError)
    expect(api.getBusy()).toBe(false)
    expect(wrapper.emitted('update:busy') ?? []).toEqual(busyEventsBeforeValidation)
    expect(api.setProperty('busy', true).getBusy()).toBe(true)
    expect(api.setProperty('busy', null).getBusy()).toBe(false)
    expect(wrapper.emitted('update:busy')).toEqual([...busyEventsBeforeValidation, [true], [false]])
    wrapper.unmount()
  })

  it('validates firstVisibleRow as an integer before clamping it', () => {
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mount(Ui5GridTable, { props: { rows: Array.from({ length: 10 }, (_, index) => ({ Name: `Row ${index}` })), visibleRowCount: 1, firstVisibleRow: 2 } })
    const api = wrapper.vm as any
    const invalidNumberError = (value: number) => `"${value}" is of type number, expected int for property "firstVisibleRow" of Element sap.ui.table.Table#${api.getId()}`

    expect(() => api.setFirstVisibleRow(2.5)).toThrow(invalidNumberError(2.5))
    expect(() => api.setFirstVisibleRow(-1.5)).toThrow(invalidNumberError(-1.5))
    expect(() => api.setProperty('firstVisibleRow', Number.POSITIVE_INFINITY)).toThrow(invalidNumberError(Number.POSITIVE_INFINITY))
    expect(() => api.setProperty('firstVisibleRow', '3')).toThrow(`"3" is of type string, expected int for property "firstVisibleRow" of Element sap.ui.table.Table#${api.getId()}`)
    expect(api.getFirstVisibleRow()).toBe(2)
    expect(wrapper.emitted('update:firstVisibleRow')).toBeUndefined()
    expect(logError).toHaveBeenCalledExactlyOnceWith('The index of the first visible row must be greater than or equal to 0. The value has been set to 0.')
    expect(api.setProperty('firstVisibleRow', null).getFirstVisibleRow()).toBe(0)
    expect(wrapper.emitted('update:firstVisibleRow')).toEqual([[0]])

    wrapper.unmount()
    logError.mockRestore()
  })

  it('preserves NaN firstVisibleRow values accepted by the pinned int data type', () => {
    const wrapper = mount(Ui5GridTable, { props: { rows: Array.from({ length: 10 }, (_, index) => ({ Name: `Row ${index}` })), visibleRowCount: 1 } })
    const api = wrapper.vm as any

    expect(api.setFirstVisibleRow(Number.NaN).getFirstVisibleRow()).toBeNaN()
    expect(wrapper.emitted('update:firstVisibleRow')).toEqual([[Number.NaN]])
    wrapper.unmount()
  })

  it('validates legacy fixed row setters against the visible row count', () => {
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mount(Ui5GridTable, {
      props: { rows, visibleRowCount: 5, fixedBottomRowCount: 1 },
    })
    const api = wrapper.vm as any

    api.setFixedRowCount(-1)
    api.setFixedBottomRowCount(-1)
    api.setFixedRowCount(4)
    expect(api.getFixedRowCount()).toBe(0)
    expect(api.getFixedBottomRowCount()).toBe(1)
    expect(wrapper.emitted('update:fixedRowCount')).toBeUndefined()
    expect(wrapper.emitted('update:fixedBottomRowCount')).toBeUndefined()

    api.setFixedRowCount(3)
    api.setFixedBottomRowCount(2)
    api.setFixedRowCount(3)
    api.setFixedBottomRowCount(1)
    expect(api.getFixedRowCount()).toBe(3)
    expect(api.getFixedBottomRowCount()).toBe(1)
    expect(wrapper.emitted('update:fixedRowCount')).toEqual([[3]])
    expect(wrapper.emitted('update:fixedBottomRowCount')).toBeUndefined()
    expect(() => api.setFixedRowCount(2.5)).toThrow(`"2.5" is of type number, expected int for property "fixedRowCount" of Element sap.ui.table.Table#${api.getId()}`)
    expect(logError.mock.calls).toEqual([
      ['Number of fixed rows must be greater or equal 0'],
      ['Number of fixed bottom rows must be greater or equal 0'],
      [`Table '${api.getId()}' fixed rows('5') must be smaller than numberOfVisibleRows('5')`],
      [`Table '${api.getId()}' fixed rows('5') must be smaller than numberOfVisibleRows('5')`],
    ])
    wrapper.unmount()
    logError.mockRestore()
  })

  it('preserves the fixedColumnCount integer property semantics', () => {
    const wrapper = mount(Ui5GridTable, { props: { rows } })
    const api = wrapper.vm as any

    expect(api.setFixedColumnCount(-2).getFixedColumnCount()).toBe(-2)
    api.setFixedColumnCount(-2)
    expect(wrapper.emitted('update:fixedColumnCount')).toEqual([[-2]])
    expect(() => api.setFixedColumnCount(1.5)).toThrow(`"1.5" is of type number, expected int for property "fixedColumnCount" of Element sap.ui.table.Table#${api.getId()}`)
    expect(() => api.setProperty('fixedColumnCount', '2')).toThrow(`"2" is of type string, expected int for property "fixedColumnCount" of Element sap.ui.table.Table#${api.getId()}`)
    expect(api.getFixedColumnCount()).toBe(-2)
    expect(wrapper.emitted('update:fixedColumnCount')).toHaveLength(1)
    wrapper.unmount()
  })

  it('matches OpenUI5 rowActionCount clamping and integer validation', () => {
    const wrapper = mount(Ui5GridTable, { props: { rows } })
    const api = wrapper.vm as any

    expect(api.setRowActionCount(4).getRowActionCount()).toBe(3)
    expect(api.setRowActionCount(-1).getRowActionCount()).toBe(0)
    expect(() => api.setRowActionCount(2.5)).toThrow(`"2.5" is of type number, expected int for property "rowActionCount" of Element sap.ui.table.Table#${api.getId()}`)
    expect(() => api.setProperty('rowActionCount', '2')).toThrow(`"2" is of type string, expected int for property "rowActionCount" of Element sap.ui.table.Table#${api.getId()}`)
    expect(api.getRowActionCount()).toBe(0)
    expect(wrapper.emitted('update:rowActionCount')).toEqual([[3], [0]])
    wrapper.unmount()
  })

  it('validates deprecated fixed-row properties against legacy visibleRowCount when a RowMode owns the rendered rows', () => {
    const logWarning = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows: Array.from({ length: 4 }, (_, index) => ({ ProductId: `P${index}` })),
        rowMode: { type: 'Fixed', rowCount: 2 },
      },
    })
    const api = wrapper.vm as any

    api.setFixedRowCount(2)
    api.setFixedBottomRowCount(2)

    expect(api.getFixedRowCount()).toBe(2)
    expect(api.getFixedBottomRowCount()).toBe(2)
    expect(wrapper.emitted('update:fixedRowCount')).toEqual([[2]])
    expect(wrapper.emitted('update:fixedBottomRowCount')).toEqual([[2]])
    expect(api.getVisibleRowCount()).toBe(10)
    expect(api.getProperty('visibleRowCount')).toBe(10)
    expect(wrapper.find('.sapUiTableRowLastFixedTop').exists()).toBe(false)
    expect(wrapper.find('.sapUiTableRowFirstFixedBottom').exists()).toBe(false)
    expect(logWarning.mock.calls).toEqual([
      ['If the "rowMode" aggregation is set, setting the "fixedRowCount" has no effect'],
      ['If the "rowMode" aggregation is set, setting the "iFixedBottomRowCount" has no effect'],
    ])
    wrapper.unmount()
    logWarning.mockRestore()
  })

  it('requests fixed top, scrollable, and bottom OData context ranges separately', async () => {
    const manyRows = Array.from({ length: 12 }, (_, index) => ({ ProductId: `P${index}`, Name: `Product ${index}` }))
    const contextObjects = manyRows.map((row, index) => ({ getPath: () => `/ProductCollection/${index}`, getObject: () => row }))
    const requestedRanges: Array<[number, number]> = []
    const binding = {
      contexts: { value: contextObjects },
      getLength: () => manyRows.length,
      requestContexts: async (start = 0, length = 0) => {
        requestedRanges.push([start, length])
        return []
      },
    }
    mount(Ui5GridTable, {
      props: {
        binding,
        visibleRowCount: 5,
        firstVisibleRow: 2,
        fixedRowCount: 2,
        fixedBottomRowCount: 1,
        threshold: 0,
      },
    })
    await nextTick()

    expect(requestedRanges).toEqual([[0, 2], [4, 2], [11, 1]])
  })

  it('uses threshold for initial and programmatic OData requests, and scrollThreshold only for scrolling', async () => {
    const manyRows = Array.from({ length: 20 }, (_, index) => ({ ProductId: `P${index}`, Name: `Product ${index}` }))
    const contextObjects = manyRows.map((row, index) => ({ getPath: () => `/Products/${index}`, getObject: () => row }))
    const requestedRanges: Array<[number, number]> = []
    const binding = {
      contexts: { value: contextObjects },
      getLength: () => manyRows.length,
      requestContexts: async (start = 0, length = 0) => {
        requestedRanges.push([start, length])
        return contextObjects.slice(start, start + length)
      },
    }
    const wrapper = mount(Ui5GridTable, {
      props: {
        binding,
        visibleRowCount: 5,
        rowHeight: 33,
        fixedRowCount: 1,
        fixedBottomRowCount: 1,
        threshold: 1,
        scrollThreshold: 6,
      },
    })
    const settleRequests = async () => {
      await nextTick()
      await Promise.resolve()
      await Promise.resolve()
    }

    await settleRequests()
    expect(requestedRanges).toEqual([[0, 7], [19, 1]])

    requestedRanges.length = 0
    ;(wrapper.vm as any).setFirstVisibleRow(2)
    await settleRequests()
    expect(requestedRanges).toEqual([[0, 1], [3, 6], [19, 1]])

    requestedRanges.length = 0
    const wheel = new WheelEvent('wheel', { deltaY: 33, deltaMode: WheelEvent.DOM_DELTA_PIXEL, bubbles: true, cancelable: true })
    wrapper.get('.ui5-grid-table-scroll').element.dispatchEvent(wheel)
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
    await settleRequests()
    expect(requestedRanges).toEqual([[0, 1], [4, 9], [19, 1]])
    wrapper.unmount()
  })

  it('uses every scrollThreshold integer literally except the -1 fallback sentinel', async () => {
    const manyRows = Array.from({ length: 30 }, (_, index) => ({ ProductId: `P${index}`, Name: `Product ${index}` }))
    const contexts = manyRows.map((row, index) => ({ getPath: () => `/Products/${index}`, getObject: () => row }))
    const requestedRanges: Array<[number, number]> = []
    const binding = {
      contexts: { value: contexts },
      getLength: () => manyRows.length,
      requestContexts: async (start = 0, length = 0) => {
        requestedRanges.push([start, length])
        return contexts.slice(start, start + length)
      },
    }
    const wrapper = mount(Ui5GridTable, {
      props: { binding, visibleRowCount: 5, rowHeight: 33, threshold: 10, scrollThreshold: -2 },
    })
    const settleRequests = async () => {
      await nextTick()
      await Promise.resolve()
      await Promise.resolve()
    }

    await settleRequests()
    expect(requestedRanges).toEqual([[0, 15]])

    requestedRanges.length = 0
    wrapper.get('.ui5-grid-table-scroll').element.dispatchEvent(new WheelEvent('wheel', {
      deltaY: 33,
      deltaMode: WheelEvent.DOM_DELTA_PIXEL,
      bubbles: true,
      cancelable: true,
    }))
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
    await settleRequests()

    expect(requestedRanges).toEqual([[1, 10]])
    wrapper.unmount()
  })

  it('preserves SAP integer threshold values through the public setters', async () => {
    const wrapper = mount(Ui5GridTable, { props: { rows, threshold: 100, scrollThreshold: -1 } })
    const api = wrapper.vm as any

    expect(api.setThreshold(100).setScrollThreshold(-1).getThreshold()).toBe(100)
    expect(wrapper.emitted('update:threshold')).toBeUndefined()
    expect(wrapper.emitted('update:scrollThreshold')).toBeUndefined()

    expect(api.setThreshold(-1).getThreshold()).toBe(-1)
    expect(wrapper.emitted('update:threshold')).toEqual([[-1]])

    expect(api.setScrollThreshold(-2).getScrollThreshold()).toBe(-2)
    expect(wrapper.emitted('update:scrollThreshold')).toEqual([[-2]])

    expect(() => api.setThreshold(1.5)).toThrow(`"1.5" is of type number, expected int for property "threshold" of Element sap.ui.table.Table#${api.getId()}`)
    expect(Number.isNaN(api.setScrollThreshold(Number.NaN).getScrollThreshold())).toBe(true)
    expect(() => api.setProperty('threshold', '2')).toThrow(`"2" is of type string, expected int for property "threshold" of Element sap.ui.table.Table#${api.getId()}`)
    expect(api.getThreshold()).toBe(-1)
    expect(Number.isNaN(api.getScrollThreshold())).toBe(true)
    expect(wrapper.emitted('update:threshold')).toHaveLength(1)
    expect(wrapper.emitted('update:scrollThreshold')).toHaveLength(2)
    expect(api.setThreshold(null).getThreshold()).toBe(100)
    expect(api.setScrollThreshold(null).getScrollThreshold()).toBe(-1)
    api.setThreshold(null).setScrollThreshold(undefined)
    expect(wrapper.emitted('update:threshold')).toHaveLength(2)
    expect(wrapper.emitted('update:scrollThreshold')).toHaveLength(3)
    wrapper.unmount()
  })

  it('requests enough initial Auto rows to cover the viewport before measuring layout', async () => {
    const originalInnerHeight = window.innerHeight
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 500 })
    const requestedRanges: Array<[number, number]> = []
    const binding = {
      contexts: { value: [] },
      getLength: () => -1,
      requestContexts: async (start = 0, length = 0) => {
        requestedRanges.push([start, length])
        return []
      },
    }
    const wrapper = mount(Ui5GridTable, {
      props: {
        binding,
        rowMode: { type: 'Auto', minRowCount: 2, maxRowCount: 5 },
        threshold: 0,
      },
    })

    try {
      await nextTick()
      await Promise.resolve()
      expect(requestedRanges).toContainEqual([0, 20])
    }
    finally {
      wrapper.unmount()
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: originalInnerHeight })
    }
  })

  it('clears index selection when the known row count changes', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, rowKey: 'ProductId', selectionMode: 'MultiToggle' },
    })
    const api = wrapper.vm as any

    api.setSelectedIndex(1)
    expect(api.getSelectedIndices()).toEqual([1])
    await wrapper.setProps({ rows: [...rows, { ProductId: 'HT-1002', Name: 'Notebook Basic 19' }] })
    await nextTick()
    expect(api.getSelectedIndices()).toEqual([])

    api.setSelectedIndex(1)
    expect(api.getSelectedIndices()).toEqual([1])
    await wrapper.setProps({ rows })
    await nextTick()
    expect(api.getSelectedIndices()).toEqual([])
    wrapper.unmount()

    const contexts = shallowRef(rows.map((row, index) => ({ getObject: () => row, getPath: () => `/Products/${index}` })))
    const unknownLengthBinding = { contexts, getLength: () => -1 }
    const incremental = mount(Ui5GridTable, {
      props: { binding: unknownLengthBinding, rowKey: 'ProductId', selectionMode: 'MultiToggle' },
    })
    await nextTick()
    const incrementalApi = incremental.vm as any
    incrementalApi.setSelectedIndex(1)
    contexts.value = [...contexts.value, { getObject: () => ({ ProductId: 'HT-1002', Name: 'Notebook Basic 19' }), getPath: () => '/Products/2' }]
    await nextTick()
    expect(incrementalApi.getSelectedIndices()).toEqual([1])
    incremental.unmount()
  })

  it('keeps selection index-based when row keys repeat or rows reorder', async () => {
    const duplicateRows = [
      { ProductId: 'duplicate', Name: 'First' },
      { ProductId: 'duplicate', Name: 'Second' },
    ]
    const duplicateWrapper = mount(Ui5GridTable, {
      props: { rows: duplicateRows, rowKey: 'ProductId', selectionMode: 'MultiToggle' },
    })
    const duplicateApi = duplicateWrapper.vm as any
    duplicateApi.setSelectedIndex(0)
    await nextTick()
    expect(duplicateApi.getSelectedIndices()).toEqual([0])
    expect(duplicateWrapper.get('.sapUiTableRowSelectionCell[data-ui5-row-index="0"]').element.closest('[role="row"]')?.getAttribute('aria-selected')).toBe('true')
    expect(duplicateWrapper.get('.sapUiTableRowSelectionCell[data-ui5-row-index="1"]').element.closest('[role="row"]')?.getAttribute('aria-selected')).toBe('false')
    duplicateWrapper.unmount()

    const reorderedWrapper = mount(Ui5GridTable, {
      props: { rows, rowKey: 'ProductId', selectionMode: 'MultiToggle' },
    })
    const reorderedApi = reorderedWrapper.vm as any
    reorderedApi.setSelectedIndex(0)
    await nextTick()
    await reorderedWrapper.setProps({ rows: [...rows].reverse() })
    await nextTick()
    expect(reorderedApi.getSelectedIndices()).toEqual([0])
    expect(reorderedWrapper.get('.sapUiTableRowSelectionCell[data-ui5-row-index="0"]').element.closest('[role="row"]')?.getAttribute('aria-selected')).toBe('true')
    reorderedWrapper.unmount()
  })

  it('implements the public sort, filter, and selection interval APIs', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'MultiToggle' },
      global: { stubs: { teleport: true } },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product', sortProperty: 'Name', filterProperty: 'Name' }),
      },
    })
    await nextTick()
    const api = wrapper.vm as any

    api.setSelectionInterval(0, 0)
    api.sort('Name', 'Descending')
    await nextTick()
    expect(wrapper.findAll('.ui5-grid-table-scroll [role="gridcell"]').map(cell => cell.text())).toEqual(['Notebook Basic 17', 'Notebook Basic 15'])
    expect(api.getSelectedIndices()).toEqual([])
    expect(api.getSortedColumns().map((column: { property: string }) => column.property)).toEqual(['Name'])
    expect(wrapper.emitted('sort')?.[0][0]).toMatchObject({ sortOrder: 'Descending', columnAdded: false })

    api.setSelectionInterval(0, 0)
    api.filter('Name', 'Notebook Basic 15')
    await nextTick()
    expect(wrapper.findAll('.ui5-grid-table-scroll [role="gridcell"]').map(cell => cell.text())).toEqual(['Notebook Basic 15'])
    expect(api.getSelectedIndices()).toEqual([])
    expect(wrapper.emitted('filter')?.[0][0]).toMatchObject({ value: 'Notebook Basic 15' })

    api.filter('Name', '')
    api.setSelectionInterval(0, 1)
    expect(api.getSelectedIndices()).toEqual([0, 1])
    expect(wrapper.emitted('rowSelectionChange')?.at(-1)?.[0]).toMatchObject({ rowIndices: [0, 1], userInteraction: false })
    api.removeSelectionInterval(1, 1)
    expect(api.getSelectedIndices()).toEqual([0])
    api.clearSelection()
    expect(api.isIndexSelected(0)).toBe(false)
  })

  it('matches the SelectionModel interval endpoint assertions', () => {
    const assert = vi.spyOn(console, 'assert').mockImplementation(() => {})
    const wrapper = mount(Ui5GridTable, { props: { rows, selectionMode: 'MultiToggle' } })
    const api = wrapper.vm as any

    api.setSelectionInterval('0', 1)

    expect(assert.mock.calls).toEqual([
      [false, 'iFromIndex must be an integer'],
      [true, 'iToIndex must be an integer'],
    ])
    expect(api.getSelectedIndices()).toEqual([0, 1])
    wrapper.unmount()
    assert.mockRestore()
  })

  it('tracks additive sort criteria by column identity and preserves native sort order', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'Name', label: 'Name', sortProperty: 'Name' }),
          h(Ui5TableColumn, { property: 'Name', label: 'Product Id', sortProperty: 'ProductId' }),
        ],
      },
    })
    await nextTick()
    const api = wrapper.vm as any
    const nameColumn = api.getColumn(0)
    const idColumn = api.getColumn(1)

    api.sort(nameColumn, 'Ascending')
    api.sort(idColumn, 'Ascending', true)
    api.sort(nameColumn, 'Descending', true)
    expect(api.getSortedColumns().map((column: { sortProperty: string }) => column.sortProperty)).toEqual(['Name', 'ProductId'])
    expect(api.getSortedColumns()[0]).toMatchObject({ sortOrder: 'Descending', sorted: true })

    const nameColumnApi = wrapper.findAllComponents(Ui5TableColumn)[0]!.vm as any
    nameColumnApi.setName('Updated Name')
    const updatedNameColumn = api.getColumn(0)
    expect(api.getSortedColumns()[0]).toBe(updatedNameColumn)
    expect(updatedNameColumn).toMatchObject({ sortOrder: 'Descending', sorted: true })
    api.sort(updatedNameColumn, 'None', true)
    expect(api.getSortedColumns().map((column: { sortProperty: string }) => column.sortProperty)).toEqual(['ProductId'])
    expect(idColumn).toMatchObject({ sortOrder: 'Ascending', sorted: true })
    wrapper.unmount()
  })

  it('keeps filters from distinct columns that render the same property', async () => {
    const contexts = shallowRef(rows.map((row, index) => new ODataContext(`/Products(${index + 1})`, row)))
    const binding = {
      contexts,
      getLength: () => contexts.value.length,
      getContexts: (start = 0, length = contexts.value.length) => contexts.value.slice(start, start + length),
      filter: vi.fn(),
    }
    const wrapper = mount(Ui5GridTable, {
      props: { rows, binding, selectionMode: 'None' },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'Name', label: 'Product', filterProperty: 'Name' }),
          h(Ui5TableColumn, { property: 'Name', label: 'Product Id', filterProperty: 'ProductId' }),
        ],
      },
    })
    await nextTick()
    const api = wrapper.vm as any

    api.filter(api.getColumn(0), 'Notebook Basic 15')
    api.filter(api.getColumn(1), 'HT-1001')
    expect(binding.filter).toHaveBeenLastCalledWith([
      { path: 'Name', operator: 'Contains', value1: 'Notebook Basic 15' },
      { path: 'ProductId', operator: 'Contains', value1: 'HT-1001' },
    ], 'Control')

    const productIdColumnApi = wrapper.findAllComponents(Ui5TableColumn)[1]!.vm as any
    productIdColumnApi.setFilterValue('HT-1000')
    expect(binding.filter).toHaveBeenCalledTimes(2)
    api.filter(api.getColumn(0), 'Notebook Basic 15')
    expect(binding.filter).toHaveBeenLastCalledWith([
      { path: 'Name', operator: 'Contains', value1: 'Notebook Basic 15' },
      { path: 'ProductId', operator: 'Contains', value1: 'HT-1000' },
    ], 'Control')
    wrapper.unmount()
  })

  it('honors preventDefault on sort and filter events before changing table state', async () => {
    const onSort = vi.fn((event: { preventDefault: () => void }) => event.preventDefault())
    const onFilter = vi.fn((event: { preventDefault: () => void }) => event.preventDefault())
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'MultiToggle', onSort, onFilter },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product', sortProperty: 'Name', filterProperty: 'Name' }),
      },
    })
    await nextTick()
    const api = wrapper.vm as any

    api.setSelectedIndex(0)
    api.sort('Name', 'Descending')
    expect(onSort).toHaveBeenCalledOnce()
    expect(wrapper.emitted('sort')?.[0]?.[0]).toMatchObject({ defaultPrevented: true, sortOrder: 'Descending' })
    expect(api.getSortedColumns()).toEqual([])
    expect(api.getSelectedIndices()).toEqual([0])
    expect(wrapper.findAll('.ui5-grid-table-scroll [role="gridcell"]').map(cell => cell.text())).toEqual(['Notebook Basic 15', 'Notebook Basic 17'])

    api.filter('Name', 'Notebook Basic 15')
    expect(onFilter).toHaveBeenCalledOnce()
    expect(wrapper.emitted('filter')?.[0]?.[0]).toMatchObject({ defaultPrevented: true, value: 'Notebook Basic 15' })
    expect(api.getSelectedIndices()).toEqual([0])
    expect(wrapper.findAll('.ui5-grid-table-scroll [role="gridcell"]').map(cell => cell.text())).toEqual(['Notebook Basic 15', 'Notebook Basic 17'])
    expect(api.getColumn(0)).toMatchObject({ filterValue: null, filtered: false })
  })

  it('defaults a sorted column to ascending without sorting the rows by itself', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows: [{ Name: 'B' }, { Name: 'A' }], selectionMode: 'None' },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product', sorted: true, sortProperty: 'Name' }),
      },
    })
    await nextTick()
    const column = wrapper.findComponent(Ui5TableColumn).vm as any
    const header = wrapper.find('th.sapUiTableHeaderDataCell')

    expect(column.getSorted()).toBe(true)
    expect(column.getSortOrder()).toBe('Ascending')
    expect(header.attributes('aria-sort')).toBe('ascending')
    expect(header.classes()).toContain('sapUiTableColSorted')
    expect(header.classes()).not.toContain('sapUiTableColSortedD')
    expect(wrapper.find('.sapUiTableDataCell[data-ui5-row-index="0"]').text()).toBe('B')
    expect(wrapper.find('.sapUiTableDataCell[data-ui5-row-index="1"]').text()).toBe('A')
    expect((wrapper.vm as any).getSortedColumns()).toEqual([])
  })

  it('toggles an unsorted column with sortOrder Ascending back to Ascending', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'None' },
      slots: {
        default: () => h(Ui5TableColumn, {
          property: 'Name',
          label: 'Product',
          sorted: false,
          sortOrder: 'Ascending',
          sortProperty: 'Name',
        }),
      },
    })
    await nextTick()

    const column = wrapper.findComponent(Ui5TableColumn).vm as any
    expect(wrapper.find('th.sapUiTableHeaderDataCell').attributes('aria-sort')).toBe('none')
    expect(column.toggleSort()).toBeUndefined()
    await nextTick()

    expect(wrapper.find('th.sapUiTableHeaderDataCell').attributes('aria-sort')).toBe('ascending')
    expect(wrapper.emitted('sort')?.[0]?.[0]).toMatchObject({ sortOrder: 'Ascending' })
    expect(column.getSorted()).toBe(true)

    expect(column.toggleSort()).toBeUndefined()
    await nextTick()
    expect(wrapper.emitted('sort')?.[1]?.[0]).toMatchObject({ sortOrder: 'Descending' })
    wrapper.unmount()
  })

  it('preserves an explicitly supplied sortOrder when sorted is enabled', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows: [{ Name: 'B' }, { Name: 'A' }], selectionMode: 'None' },
      slots: {
        default: () => h(Ui5TableColumn, {
          property: 'Name',
          label: 'Product',
          sorted: true,
          sortOrder: 'None',
          sortProperty: 'Name',
        }),
      },
    })
    await nextTick()

    expect((wrapper.findComponent(Ui5TableColumn).vm as any).getSortOrder()).toBe('None')
    expect(wrapper.find('th.sapUiTableHeaderDataCell').attributes('aria-sort')).toBe('none')
    expect(wrapper.find('.sapUiTableColSorted').exists()).toBe(false)
  })

  it('opens the column menu from Enter on a header instead of sorting', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'MultiToggle' },
      global: { stubs: { teleport: true } },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product', sortProperty: 'Name' }),
      },
    })
    await nextTick()
    const header = wrapper.find('th.sapUiTableHeaderDataCell')

    expect(header.attributes('tabindex')).toBe('0')
    expect(header.attributes('aria-sort')).toBe('none')
    expect(header.attributes('aria-haspopup')).toBe('menu')
    await header.trigger('keydown', { key: 'Enter' })
    await nextTick()
    expect(header.attributes('aria-sort')).toBe('none')
    expect(wrapper.find('.ui5-grid-table-column-menu').exists()).toBe(true)
    expect(wrapper.emitted('sort')).toBeUndefined()
    wrapper.unmount()
  })

  it('opens the column menu from Space on a header after keyup', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'MultiToggle' },
      global: { stubs: { teleport: true } },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product', sortProperty: 'Name' }),
      },
    })
    await nextTick()
    const header = wrapper.find('th.sapUiTableHeaderDataCell')

    await header.trigger('keydown', { key: ' ' })
    await nextTick()
    expect(wrapper.find('.ui5-grid-table-column-menu').exists()).toBe(false)
    await header.trigger('keyup', { key: ' ' })
    await nextTick()
    expect(header.attributes('aria-sort')).toBe('none')
    expect(wrapper.find('.ui5-grid-table-column-menu').exists()).toBe(true)
    expect(wrapper.emitted('sort')).toBeUndefined()
    wrapper.unmount()
  })

  it('aligns the column header and data content when hAlign is set', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'None' },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Quantity', label: 'Quantity', hAlign: 'End' }),
      },
    })
    await nextTick()
    const headerInner = wrapper.get('.sapUiTableHeaderDataCell .sapUiTableCellInner')

    expect((headerInner.element as HTMLElement).style.justifyContent).toBe('flex-end')
    expect(wrapper.get('.sapUiTableDataCell').classes()).toContain('sapUiTableCellEnd')
  })

  it('toggles row selection with Enter and Space on the row selector', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows, selectionMode: 'MultiToggle' },
    })
    const selector = wrapper.find('.sapUiTableRowSelectionCell[data-ui5-row-index="0"]')
    ;(selector.element as HTMLElement).focus()

    const enterDown = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    selector.element.dispatchEvent(enterDown)
    expect(enterDown.defaultPrevented).toBe(true)
    selector.element.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }))
    await nextTick()
    expect(selector.element.closest('[role="row"]')?.getAttribute('aria-selected')).toBe('true')
    expect(wrapper.emitted('rowSelectionChange')?.at(-1)?.[0]).toMatchObject({ rowIndex: 0, userInteraction: true })

    const tabAfterEnter = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
    selector.element.dispatchEvent(tabAfterEnter)
    expect(tabAfterEnter.defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(wrapper.get('.sapUiTableCtrlAfter').element)

    ;(selector.element as HTMLElement).focus()

    selector.element.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }))
    selector.element.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true }))
    await nextTick()
    expect(selector.element.closest('[role="row"]')?.getAttribute('aria-selected')).toBe('false')
    expect(wrapper.emitted('rowSelectionChange')).toHaveLength(2)
    wrapper.unmount()
  })

  it('moves Tab from a row selector to the browser tab boundary and uses arrow keys between selectors', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows, selectionMode: 'MultiToggle' },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product' }, {
          default: ({ row }: { row: { Name: string } }) => h('button', { 'type': 'button', 'data-row-action': row.Name }, row.Name),
        }),
      },
    })
    await nextTick()
    const selector = wrapper.get('.sapUiTableRowSelectionCell[data-ui5-row-index="0"]')
    const nextSelector = wrapper.get('.sapUiTableRowSelectionCell[data-ui5-row-index="1"]')
    const tabBoundary = wrapper.get('.sapUiTableCtrlAfter')

    const selectorElement = selector.element as HTMLElement
    selectorElement.focus()
    await nextTick()
    expect(selector.attributes('tabindex')).toBe('0')
    expect(nextSelector.attributes('tabindex')).toBe('-1')

    const tabEvent = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
    selector.element.dispatchEvent(tabEvent)
    expect(tabEvent.defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(tabBoundary.element)

    selectorElement.focus()
    selector.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
    await nextTick()
    expect(document.activeElement).toBe(nextSelector.element)
    expect(nextSelector.attributes('tabindex')).toBe('0')
    expect(selector.attributes('tabindex')).toBe('-1')
    wrapper.unmount()
  })

  it('restores the last data column on header Tab and its matching header on Shift+Tab', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { rows, selectionMode: 'None' },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'Name', label: 'Product' }),
          h(Ui5TableColumn, { property: 'Category', label: 'Category' }),
        ],
      },
    })
    await nextTick()
    const dataCell = wrapper.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="1"]')
    const dataCellElement = dataCell.element as HTMLElement
    dataCellElement.focus()
    await nextTick()
    const header = wrapper.get('.sapUiTableHeaderDataCell[data-ui5-column-index="0"]')
    const headerElement = header.element as HTMLElement
    headerElement.focus()

    const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
    headerElement.dispatchEvent(tab)
    await nextTick()
    expect(tab.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(dataCell.element)

    const shiftTab = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true })
    dataCellElement.dispatchEvent(shiftTab)
    await nextTick()
    expect(shiftTab.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(wrapper.get('.sapUiTableHeaderDataCell[data-ui5-column-index="1"]').element)
    wrapper.unmount()
  })

  it('extends keyboard row selection with Shift+Space and ArrowDown', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'MultiToggle' },
    })
    const firstSelector = wrapper.find('.sapUiTableRowSelectionCell[data-ui5-row-index="0"]')
    const secondSelector = wrapper.find('.sapUiTableRowSelectionCell[data-ui5-row-index="1"]')

    firstSelector.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift', bubbles: true, shiftKey: true }))
    firstSelector.element.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true, shiftKey: true }))
    firstSelector.element.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true, shiftKey: true }))
    await nextTick()
    expect(firstSelector.element.closest('[role="row"]')?.getAttribute('aria-selected')).toBe('true')

    firstSelector.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true, shiftKey: true }))
    await nextTick()
    expect(firstSelector.element.closest('[role="row"]')?.getAttribute('aria-selected')).toBe('true')
    expect(secondSelector.element.closest('[role="row"]')?.getAttribute('aria-selected')).toBe('true')
    expect(wrapper.emitted('rowSelectionChange')?.at(-1)?.[0]).toMatchObject({ rowIndices: [1], userInteraction: true })

    secondSelector.element.dispatchEvent(new KeyboardEvent('keyup', { key: 'Shift', bubbles: true }))
    wrapper.unmount()
  })

  it('opens an IContextMenu with the row binding context and allows cancellation', async () => {
    const bindingContext = { getObject: () => rows[0] }
    const openAsContextMenu = vi.fn()
    const setBindingContext = vi.fn()
    const contextMenu = { openAsContextMenu, setBindingContext }
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows,
        rowsPath: 'sales>/Products',
        bindingContexts: [bindingContext as any],
        contextMenu,
      },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product' }),
      },
    })
    await nextTick()
    const cell = wrapper.find('.sapUiTableDataCell')
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 })

    cell.element.dispatchEvent(event)

    expect(setBindingContext).toHaveBeenCalledWith(bindingContext, 'sales')
    expect(openAsContextMenu).toHaveBeenCalledWith(event, cell.element)
    expect(event.defaultPrevented).toBe(true)
    expect(wrapper.emitted('cellContextmenu')?.[0][0]).toMatchObject({ rowIndex: 0, columnIndex: 0, rowBindingContext: bindingContext, defaultPrevented: false })
    expect(wrapper.emitted('beforeOpenContextMenu')?.[0][0]).toMatchObject({ rowIndex: 0, columnIndex: 0, contextMenu })
    wrapper.unmount()
  })

  it('passes the rows aggregation model name to an IContextMenu', async () => {
    const model = new JsonModel({ Products: rows })
    const wrapper = mount(Ui5GridTable, {
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product' }),
      },
    })
    const table = wrapper.vm as any
    const openAsContextMenu = vi.fn()
    const setBindingContext = vi.fn()
    table.setModel(model, 'sales')
    table.setContextMenu({ openAsContextMenu, setBindingContext })
    table.bindAggregation('rows', { path: 'sales>/Products' })
    await nextTick()

    const binding = table.getBinding('rows')
    const bindingContext = binding.getContextByIndex(0)
    const cell = wrapper.find('.sapUiTableDataCell')
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 })
    cell.element.dispatchEvent(event)

    expect(setBindingContext).toHaveBeenCalledWith(bindingContext, 'sales')
    expect(openAsContextMenu).toHaveBeenCalledWith(event, cell.element)
    wrapper.unmount()
  })

  it.each([
    ['contextMenu', 'getContextMenu', 'setContextMenu'],
    ['groupHeaderRowContextMenu', 'getGroupHeaderRowContextMenu', 'setGroupHeaderRowContextMenu'],
  ] as const)('%s preserves UI5 aggregation ownership and removal semantics', (aggregation, getter, setter) => {
    const makeMenu = () => ({
      openAsContextMenu: vi.fn(),
      setParent: vi.fn(),
      setModel: vi.fn(),
      setBindingContext: vi.fn(),
      destroy: vi.fn(),
    })
    const initialMenu = makeMenu()
    const wrapper = mount(Ui5GridTable, { props: { [aggregation]: initialMenu } })
    const api = wrapper.vm as any

    expect(toRaw(api[getter]())).toBe(initialMenu)
    const tableParent = initialMenu.setParent.mock.calls.at(-1)?.[0] as { toString: () => string }
    expect(tableParent.toString()).toMatch(/^Element sap\.ui\.table\.Table#ui5-grid-table-/)
    const model = {}
    const context = {}
    api.setModel(model, 'sales').setBindingContext(context, 'sales')
    expect(initialMenu.setModel).toHaveBeenCalledWith(model, 'sales')
    expect(initialMenu.setBindingContext).toHaveBeenCalledWith(context, 'sales')

    const replacement = makeMenu()
    api[setter](replacement)
    expect(initialMenu.setParent).toHaveBeenLastCalledWith(null)
    expect(replacement.setParent).toHaveBeenCalledOnce()
    expect(replacement.setParent.mock.calls[0]?.[0]).toMatchObject({ isDestroyed: expect.any(Function) })
    expect(replacement.setModel).toHaveBeenCalledWith(model, 'sales')
    expect(replacement.setBindingContext).toHaveBeenCalledWith(context, 'sales')
    expect(wrapper.emitted(`update:${aggregation}`)).toEqual([[replacement]])
    api[setter](replacement)
    expect(replacement.setParent).toHaveBeenCalledOnce()
    expect(wrapper.emitted(`update:${aggregation}`)).toEqual([[replacement]])

    expect(api.removeAggregation(aggregation, replacement)).toBeNull()
    expect(replacement.setParent).toHaveBeenLastCalledWith(expect.objectContaining({ toString: expect.any(Function) }))
    expect(replacement.destroy).not.toHaveBeenCalled()

    api.destroyAggregation(aggregation)
    expect(replacement.setParent).toHaveBeenLastCalledWith(null)
    expect(replacement.destroy).toHaveBeenCalledOnce()
    expect(api[getter]()).toBeNull()
    wrapper.unmount()
  })

  it('closes row context menus when the visible row window changes', async () => {
    const openAsContextMenu = vi.fn()
    const close = vi.fn()
    const contextMenu = { openAsContextMenu, close }
    const tableRows = Array.from({ length: 8 }, (_, index) => ({ Name: `Product ${index}` }))
    const wrapper = mount(Ui5GridTable, {
      props: { rows: tableRows, contextMenu, visibleRowCount: 2 },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product' }),
      },
    })
    await nextTick()
    const cell = wrapper.find('.sapUiTableDataCell')
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 })
    cell.element.dispatchEvent(event)

    expect(openAsContextMenu).toHaveBeenCalledOnce()
    expect(close).not.toHaveBeenCalled()

    const table = wrapper.vm as any
    table.setFirstVisibleRow(1)

    expect(close).toHaveBeenCalledOnce()

    await wrapper.setProps({ rows: tableRows.map(row => ({ ...row, Name: `${row.Name} updated` })) })
    await nextTick()

    expect(close).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })

  it('keeps the browser context menu when neither a custom menu nor cell filtering is available', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows },
      slots: { default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product' }) },
    })
    await nextTick()
    const cell = wrapper.find('.sapUiTableDataCell')
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 })

    cell.element.dispatchEvent(event)

    expect(event.defaultPrevented).toBe(false)
    expect(wrapper.emitted('beforeOpenContextMenu')).toBeUndefined()
    expect(wrapper.find('.ui5-grid-table-cell-filter-menu').exists()).toBe(false)
    wrapper.unmount()
  })

  it('honors preventDefault on cellContextmenu without opening a table menu', async () => {
    const onCellContextmenu = vi.fn((event: { preventDefault: () => void }) => event.preventDefault())
    const openAsContextMenu = vi.fn()
    const contextMenu = { openAsContextMenu, setBindingContext: vi.fn() }
    const wrapper = mount(Ui5GridTable, {
      props: { rows, contextMenu, onCellContextmenu },
      slots: { default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product' }) },
    })
    await nextTick()
    const cell = wrapper.find('.sapUiTableDataCell')
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 })

    cell.element.dispatchEvent(event)

    expect(onCellContextmenu).toHaveBeenCalledOnce()
    expect(wrapper.emitted('cellContextmenu')?.[0]?.[0]).toMatchObject({ defaultPrevented: true })
    expect(event.defaultPrevented).toBe(true)
    expect(openAsContextMenu).not.toHaveBeenCalled()
    expect(wrapper.find('.ui5-grid-table-cell-filter-menu').exists()).toBe(false)
    wrapper.unmount()
  })

  it('keeps the browser context menu for columns without a filter menu entry', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, enableCellFilter: true },
      slots: { default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product' }) },
    })
    await nextTick()
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 })
    wrapper.find('.sapUiTableDataCell').element.dispatchEvent(event)

    expect(event.defaultPrevented).toBe(false)
    expect(wrapper.find('.ui5-grid-table-cell-filter-menu').exists()).toBe(false)
    wrapper.unmount()
  })

  it('shows the column visibility menu from a header context menu and keeps one column visible', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, showColumnVisibilityMenu: true },
      global: { stubs: { teleport: true } },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'Name', label: 'Product' }),
          h(Ui5TableColumn, { property: 'Category', label: 'Category' }),
        ],
      },
    })
    await nextTick()
    const header = wrapper.find('.sapUiTableHeaderDataCell')
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2, clientX: 80, clientY: 60 })
    header.element.dispatchEvent(event)
    await nextTick()

    expect(event.defaultPrevented).toBe(true)
    const columnMenuItem = wrapper.get('.ui5-grid-table-column-menu [role="menuitem"]')
    expect(wrapper.get('.ui5-grid-table-column-menu > .sapUiMnuLst').element.tagName).toBe('UL')
    expect(columnMenuItem.element.tagName).toBe('LI')
    expect(columnMenuItem.get('.sapUiMnuItmTxt').text()).toBe('Columns')
    expect(columnMenuItem.classes()).toContain('sapUiMnuItmFirst')
    await columnMenuItem.trigger('click')
    await nextTick()
    expect(wrapper.find('.ui5-grid-table-column-menu .sapUiMnuLst[aria-label="Column menu"]').exists()).toBe(true)
    expect(wrapper.find('.ui5-grid-table-column-submenu .sapUiMnuLst[aria-label="Columns"]').exists()).toBe(true)
    const menuItems = wrapper.findAll('.ui5-grid-table-column-menu [role="menuitemcheckbox"]')
    expect(menuItems.map(item => item.get('.sapUiMnuItmTxt').text())).toEqual(['Product', 'Category'])
    expect(menuItems[0].classes()).toContain('sapUiMnuItmFirst')
    await menuItems[0].trigger('click')
    await nextTick()
    expect(wrapper.emitted('columnVisibility')?.[0]?.[0]).toMatchObject({ column: expect.objectContaining({ property: 'Name' }), newVisible: false })
    expect(wrapper.findAll('.sapUiTableHeaderDataCell')).toHaveLength(1)

    await menuItems[1].trigger('click')
    await nextTick()
    expect(wrapper.get('.ui5-grid-table-column-menu [role="menuitemcheckbox"]').attributes('aria-checked')).toBe('false')
    expect(wrapper.findAll('.sapUiTableHeaderDataCell')).toHaveLength(1)
    wrapper.unmount()
  })

  it('honors preventDefault on the deprecated columnVisibility event', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows,
        showColumnVisibilityMenu: true,
        onColumnVisibility: (event: { preventDefault: () => void }) => event.preventDefault(),
      },
      global: { stubs: { teleport: true } },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'Name', label: 'Product' }),
          h(Ui5TableColumn, { property: 'Category', label: 'Category' }),
        ],
      },
    })
    await nextTick()
    wrapper.find('.sapUiTableHeaderDataCell').element.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 }))
    await nextTick()
    await wrapper.get('.ui5-grid-table-column-menu [role="menuitem"]').trigger('click')
    await nextTick()
    await wrapper.get('.ui5-grid-table-column-menu [role="menuitemcheckbox"]').trigger('click')
    await nextTick()
    expect(wrapper.emitted('columnVisibility')?.[0]?.[0]).toMatchObject({ newVisible: false, defaultPrevented: true })
    expect(wrapper.get('.ui5-grid-table-column-menu [role="menuitemcheckbox"]').attributes('aria-checked')).toBe('true')
    expect(wrapper.findAll('.sapUiTableHeaderDataCell')).toHaveLength(2)
    wrapper.unmount()
  })

  it('builds the generated header menu from the column sort and filter capabilities', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows },
      global: { stubs: { teleport: true } },
      slots: {
        default: () => h(Ui5TableColumn, {
          property: 'Name',
          label: 'Product',
          sortProperty: 'Name',
          filterProperty: 'Name',
        }),
      },
    })
    await nextTick()
    const header = wrapper.find('.sapUiTableHeaderDataCell')
    const openMenu = async () => {
      header.element.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 }))
      await nextTick()
    }

    await openMenu()
    expect(wrapper.findAll('.ui5-grid-table-column-menu .sapUiMnuItm').map(item => item.get('.sapUiMnuItmTxt').text())).toEqual([
      'Sort Ascending',
      'Sort Descending',
      'Filter',
    ])
    await wrapper.get('.ui5-grid-table-column-menu [role="menuitem"]').trigger('click')
    expect(wrapper.emitted('sort')?.at(-1)?.[0]).toMatchObject({ sortOrder: 'Ascending' })

    await openMenu()
    await wrapper.get('.ui5-grid-table-column-menu-filter').setValue('Notebook')
    await wrapper.get('.ui5-grid-table-column-menu-filter').trigger('keydown.enter')
    expect(wrapper.emitted('filter')?.at(-1)?.[0]).toMatchObject({ value: 'Notebook', column: expect.objectContaining({ property: 'Name' }) })
    expect(wrapper.find('.ui5-grid-table-column-menu').exists()).toBe(false)
    wrapper.unmount()
  })

  it('uses the generated custom-filter menu item without applying a filter', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, enableCustomFilter: true },
      global: { stubs: { teleport: true } },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product', filterProperty: 'Name' }),
      },
    })
    await nextTick()
    wrapper.find('.sapUiTableHeaderDataCell').element.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 }))
    await nextTick()
    await wrapper.get('.ui5-grid-table-column-menu [role="menuitem"]').trigger('click')

    expect(wrapper.emitted('customFilter')?.[0]?.[0]).toMatchObject({ column: expect.objectContaining({ property: 'Name' }) })
    expect(wrapper.emitted('filter')).toBeUndefined()
    wrapper.unmount()
  })

  it('adds group and freeze actions when the table enables those capabilities', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, enableGrouping: true, enableColumnFreeze: true },
      global: { stubs: { teleport: true } },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'Name', label: 'Product', sortProperty: 'Name' }),
          h(Ui5TableColumn, { property: 'Category', label: 'Category', sortProperty: 'Category' }),
        ],
      },
    })
    await nextTick()
    const openMenu = async () => {
      const header = wrapper.findAll('.sapUiTableHeaderDataCell')[0]
      header.element.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 }))
      await nextTick()
    }

    await openMenu()
    expect(wrapper.findAll('.ui5-grid-table-column-menu [role="menuitem"]').map(item => item.get('.sapUiMnuItmTxt').text())).toEqual([
      'Sort Ascending',
      'Sort Descending',
      'Group',
      'Freeze to Column',
    ])
    await wrapper.findAll('.ui5-grid-table-column-menu [role="menuitem"]')[2].trigger('click')
    expect(wrapper.emitted('group')?.at(-1)?.[0]).toMatchObject({ column: expect.objectContaining({ property: 'Name' }), type: 'group' })

    await openMenu()
    await wrapper.findAll('.ui5-grid-table-column-menu [role="menuitem"]')[3].trigger('click')
    expect(wrapper.emitted('columnFreeze')?.at(-1)?.[0]).toMatchObject({ column: expect.objectContaining({ property: 'Category' }) })
    expect(wrapper.emitted('update:fixedColumnCount')?.at(-1)?.[0]).toBe(2)
    wrapper.unmount()
  })

  it('extends the computed fixed-column area through the last column header span', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows: [{ a: 'A', b: 'B', c: 'C' }], fixedColumnCount: 1 },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'a', label: 'Group', headerSpan: 2, width: '100px' }),
          h(Ui5TableColumn, { property: 'b', label: 'Second', width: '120px' }),
          h(Ui5TableColumn, { property: 'c', label: 'Third', width: '140px' }),
        ],
      },
    })

    try {
      await nextTick()
      expect((wrapper.vm as any).getFixedColumnCount()).toBe(1)
      expect(wrapper.get('.sapUiTableDataCell[data-ui5-column-index="0"]').element.getAttribute('style')).toContain('position: sticky')
      expect(wrapper.get('.sapUiTableDataCell[data-ui5-column-index="1"]').element.getAttribute('style')).toContain('position: sticky')
      expect((wrapper.get('.sapUiTableDataCell[data-ui5-column-index="0"]').element as HTMLElement).style.left).toBe('0px')
      expect((wrapper.get('.sapUiTableDataCell[data-ui5-column-index="1"]').element as HTMLElement).style.left).toBe('100px')
      expect(wrapper.get('.sapUiTableDataCell[data-ui5-column-index="2"]').element.getAttribute('style')).not.toContain('position: sticky')
    }
    finally {
      wrapper.unmount()
    }
  })

  it('counts hidden columns when deciding which columns belong to the fixed area', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows: [{ hidden: 'Hidden', visible: 'Visible' }], fixedColumnCount: 1, enableColumnFreeze: true },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'hidden', label: 'Hidden', visible: false, width: '100px' }),
          h(Ui5TableColumn, { property: 'visible', label: 'Visible', width: '120px' }),
        ],
      },
    })

    try {
      await nextTick()
      const visibleCell = wrapper.get('.sapUiTableDataCell[data-ui5-column-index="1"]')
      expect(visibleCell.element.getAttribute('style')).not.toContain('position: sticky')

      const api = wrapper.vm as any
      api.freezeColumn(api.getColumn(1))
      await nextTick()
      expect(api.getFixedColumnCount()).toBe(2)
      expect(wrapper.emitted('update:fixedColumnCount')?.at(-1)?.[0]).toBe(2)
      expect(visibleCell.element.getAttribute('style')).toContain('position: sticky')
    }
    finally {
      wrapper.unmount()
    }
  })

  it('validates enableGrouping booleans through both the setter and generic property API', () => {
    const wrapper = mount(Ui5GridTable, { props: { rows } })
    const api = wrapper.vm as any
    const error = `"false" is of type string, expected boolean for property "enableGrouping" of Element sap.ui.table.Table#${api.getId()}`

    expect(() => api.setEnableGrouping('false')).toThrow(error)
    expect(() => api.setProperty('enableGrouping', 'false')).toThrow(error)
    expect(api.getEnableGrouping()).toBe(false)
    expect(wrapper.emitted('update:enableGrouping')).toBeUndefined()
    expect(api.setEnableGrouping(false).getEnableGrouping()).toBe(false)
    expect(wrapper.emitted('update:enableGrouping')).toBeUndefined()

    expect(api.setProperty('enableGrouping', true).getEnableGrouping()).toBe(true)
    expect(api.setProperty('enableGrouping', null).getEnableGrouping()).toBe(false)
    expect(wrapper.emitted('update:enableGrouping')).toEqual([[true], [false]])
    wrapper.unmount()
  })

  it('preserves the groupBy association when grouping is disabled and re-enabled', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, enableGrouping: true },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'Name', label: 'Product', sortProperty: 'Name' }),
          h(Ui5TableColumn, { property: 'ProductId', label: 'Product ID', sortProperty: 'ProductId' }),
        ],
      },
    })
    await nextTick()
    const api = wrapper.vm as any
    api.setEnableGrouping(false)
    expect(api.setGroupBy('Name').getGroupBy()).toBe('Name')
    await nextTick()
    const groupEventCount = wrapper.emitted('group')?.length ?? 0
    const groupByUpdateCount = wrapper.emitted('update:groupBy')?.length ?? 0
    const groupedColumnIsVisible = () => wrapper.findAll('.sapUiTableHeaderDataCell')
      .some(header => header.attributes('data-ui5-column-index') === '0')

    expect(api.getGroupBy()).toBe('Name')
    expect(groupedColumnIsVisible()).toBe(true)
    expect(api.setGroupBy('Name').getGroupBy()).toBe('Name')
    expect(wrapper.emitted('group')).toHaveLength(groupEventCount)
    expect(wrapper.emitted('update:groupBy')).toHaveLength(groupByUpdateCount)

    api.setEnableGrouping(true)
    await nextTick()
    expect(api.getGroupBy()).toBe('Name')
    expect(groupedColumnIsVisible()).toBe(false)
    expect(wrapper.emitted('group')).toHaveLength(groupEventCount)

    api.setEnableGrouping(false)
    await nextTick()
    expect(api.getGroupBy()).toBe('Name')
    expect(groupedColumnIsVisible()).toBe(true)
    expect(wrapper.emitted('group')).toHaveLength(groupEventCount)

    await wrapper.setProps({ enableGrouping: false })
    await nextTick()
    expect(api.getGroupBy()).toBe('Name')
    expect(groupedColumnIsVisible()).toBe(true)
    await wrapper.setProps({ enableGrouping: true })
    await nextTick()
    expect(api.getGroupBy()).toBe('Name')
    expect(groupedColumnIsVisible()).toBe(false)
    wrapper.unmount()
  })

  it('renders expandable JSON group rows and keeps group headers out of row selection', async () => {
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: {
        rows: [
          { Category: 'B', Name: 'B1' },
          { Category: 'A', Name: 'A1' },
          { Category: 'A', Name: 'A2' },
        ],
        enableGrouping: true,
        groupBy: 'Category',
        enableSelectAll: true,
        selectionMode: 'MultiToggle',
      },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'Category', label: 'Category', sortProperty: 'Category' }),
          h(Ui5TableColumn, { property: 'Name', label: 'Name', sortProperty: 'Name' }),
        ],
      },
    })
    await nextTick()
    const api = wrapper.vm as any

    try {
      expect(wrapper.findAll('.sapUiTableCtrl .sapUiTableGroupHeaderRow')).toHaveLength(2)
      expect(wrapper.get('[role="treegrid"]').attributes('aria-rowcount')).toBe('11')
      expect(wrapper.findAll('.sapUiTableGroupHeaderText').map(text => text.text())).toEqual(['A - 2', 'B - 1'])
      expect(wrapper.findAll('.sapUiTableHeaderDataCell').map(cell => cell.text())).toContain('Name')
      expect(api.getBinding('rows').getLength()).toBe(5)

      api.selectAll()
      expect(api.getSelectedIndices()).toEqual([1, 2, 4])

      const firstGroup = wrapper.find('.sapUiTableGroupHeaderRow[data-ui5-group-row-index="0"] .sapUiTableRowSelectionCell')
      await firstGroup.trigger('keydown', { key: 'F4' })
      expect(firstGroup.attributes('aria-expanded')).toBe('false')
      expect(wrapper.findAll('.sapUiTableCtrl .sapUiTableGroupHeaderRow')).toHaveLength(2)
      expect(api.getBinding('rows').getLength()).toBe(3)
      expect(api.getSelectedIndices()).toEqual([2])

      const expandableGroup = wrapper.find('.sapUiTableGroupHeaderRow[data-ui5-group-row-index="0"] .sapUiTableRowSelectionCell')
      await expandableGroup.trigger('keypress', { key: '+' })
      expect(expandableGroup.attributes('aria-expanded')).toBe('true')
      expect(api.getBinding('rows').getLength()).toBe(5)
      expect(api.getSelectedIndices()).toEqual([1, 2, 4])

      await expandableGroup.trigger('keydown', { key: 'ArrowLeft' })
      expect(expandableGroup.attributes('aria-expanded')).toBe('false')
      expect(api.getBinding('rows').getLength()).toBe(3)

      await expandableGroup.trigger('keydown', { key: 'ArrowDown', altKey: true })
      expect(expandableGroup.attributes('aria-expanded')).toBe('true')
      expect(api.getBinding('rows').getLength()).toBe(5)

      await expandableGroup.trigger('keydown', { key: 'ArrowUp', altKey: true })
      expect(expandableGroup.attributes('aria-expanded')).toBe('false')
      expect(api.getBinding('rows').getLength()).toBe(3)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('leaves columns ungrouped when grouping is enabled without a groupBy association', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows,
        enableGrouping: true,
        columnDefinitions: [
          { property: 'ProductId', label: 'Product ID', sortProperty: 'ProductId' },
          { property: 'Name', label: 'Product', sortProperty: 'Name' },
        ],
      },
    })
    const api = wrapper.vm as any

    await nextTick()
    expect(api.getColumns().map((column: { property: string, grouped: boolean }) => [column.property, column.grouped]))
      .toEqual([['ProductId', false], ['Name', false]])
    expect(wrapper.findAll('.sapUiTableDataCell').map(cell => cell.text()).filter(Boolean))
      .toEqual(['HT-1000', 'Notebook Basic 15', 'HT-1001', 'Notebook Basic 17'])
    wrapper.unmount()
  })

  it('does not group by the Vue property when sortProperty is empty', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows: [
          { Category: 'B', Name: 'B1' },
          { Category: 'A', Name: 'A1' },
        ],
        enableGrouping: true,
        groupBy: 'Category',
      },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'Category', label: 'Category' }),
          h(Ui5TableColumn, { property: 'Name', label: 'Name', sortProperty: 'Name' }),
        ],
      },
    })

    try {
      await nextTick()
      expect(wrapper.findAll('.sapUiTableGroupHeaderRow')).toHaveLength(0)
      expect(wrapper.findAll('.sapUiTableDataCell[data-ui5-column-index="1"]').map(cell => cell.text())).toEqual(['B1', 'A1'])
    }
    finally {
      wrapper.unmount()
    }
  })

  it('does not apply deprecated client-list grouping to an OData V4 binding', async () => {
    const fetcher = vi.fn<typeof fetch>(async () => {
      const value = [{ Category: 'Office', ProductId: 'P-100' }]
      return new Response(JSON.stringify({ value }), { status: 200, headers: { 'content-type': 'application/json' } })
    })
    const model = createODataV4Model({ serviceUrl: 'https://example.test/odata', fetch: fetcher })
    const binding = model.bindList('/Products', { pageSize: 8 })
    await binding.requestContexts()
    const baselineAggregation = binding.getAggregation()
    const wrapper = mount(Ui5GridTable, {
      props: { binding, enableGrouping: true, groupBy: 'Category' },
      slots: { default: () => [
        h(Ui5TableColumn, { property: 'Category', label: 'Category', sortProperty: 'Category' }),
        h(Ui5TableColumn, { property: 'ProductId', label: 'Product ID', sortProperty: 'ProductId' }),
      ] },
    })

    try {
      await nextTick()
      expect(fetcher).toHaveBeenCalledTimes(1)
      expect(new URL(String(fetcher.mock.calls[0]![0])).searchParams.has('$apply')).toBe(false)
      expect(wrapper.find('.sapUiTableGroupHeaderRow').exists()).toBe(false)
      expect(binding.getAggregation()).toEqual(baselineAggregation)

      ;(wrapper.vm as any).setGroupBy(undefined)
      await nextTick()
      expect(fetcher).toHaveBeenCalledTimes(1)
      expect(binding.getAggregation()).toEqual(baselineAggregation)
      expect(wrapper.find('.sapUiTableGroupHeaderRow').exists()).toBe(false)
    }
    finally {
      wrapper.unmount()
      binding.destroy()
    }
  })

  it('groups and sorts an externally bound JSONModel list while preserving row contexts', async () => {
    const model = new JsonModel({ Products: [
      { ProductId: 'B-1', Category: 'B' },
      { ProductId: 'A-1', Category: 'A' },
      { ProductId: 'A-2', Category: 'A' },
    ] })
    const initialSorter = { path: 'ProductId', descending: true }
    const binding = model.bindList('/Products', undefined, initialSorter)
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: { binding, enableGrouping: true, groupBy: 'Category' },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'Category', label: 'Category', sortProperty: 'Category' }),
          h(Ui5TableColumn, { property: 'ProductId', label: 'Product ID' }),
        ],
      },
    })

    await nextTick()
    await nextTick()

    try {
      expect(wrapper.findAll('.sapUiTableGroupHeaderText').map(text => text.text())).toEqual(['A - 2', 'B - 1'])
      expect((binding.getContextByIndex(0)?.getObject() as Record<string, unknown>).ProductId).toBe('A-1')
      expect(wrapper.find('.sapUiTableDataCell[data-ui5-row-index="1"][data-ui5-column-index="1"]').text()).toBe('A-1')
      expect(wrapper.find('.sapUiTableDataCell[data-ui5-row-index="2"][data-ui5-column-index="1"]').text()).toBe('A-2')
      expect(wrapper.find('.sapUiTableDataCell[data-ui5-row-index="4"][data-ui5-column-index="1"]').text()).toBe('B-1')

      ;(wrapper.vm as any).setEnableGrouping(false)
      await nextTick()
      await nextTick()
      expect(binding.sorters.value).toEqual([initialSorter])
      expect(binding.getAllCurrentContexts().map(context => (context.getObject() as Record<string, unknown>).ProductId)).toEqual(['B-1', 'A-2', 'A-1'])
      expect(wrapper.findAll('.sapUiTableGroupHeaderRow')).toHaveLength(0)

      ;(wrapper.vm as any).setEnableGrouping(true)
      await nextTick()
      await nextTick()
      expect(binding.sorters.value).toEqual([{ path: 'Category', descending: false }])
      wrapper.unmount()
      expect(binding.sorters.value).toEqual([initialSorter])
    }
    finally {
      wrapper.unmount()
    }
  })

  it('renders SAP OData V4 group and summary row states from node annotations', async () => {
    const expandGroup = vi.fn()
    const collapseGroup = vi.fn()
    const aggregatedRows: Array<Record<string, unknown>> = [
      { 'Region': 'North', '@$ui5.node.level': 1, '@$ui5.node.isExpanded': false },
      { 'Region': 'North', 'Amount': 35, '@$ui5.node.level': 1, '@$ui5.node.isTotal': true },
      { 'Region': 'North', 'Amount': 35, '@$ui5.node.level': 2 },
      { 'Amount': 35, '@$ui5.node.level': 0, '@$ui5.node.isTotal': true },
    ]
    const contexts = shallowRef(aggregatedRows.map((row, index) => ({
      getPath: () => `/BusinessPartners/${index}`,
      getObject: () => row,
      getProperty: (path: string) => row[path],
      ...(index === 0 ? { expand: expandGroup, collapse: collapseGroup } : {}),
    })))
    const binding = {
      contexts,
      getLength: () => aggregatedRows.length,
      getAggregation: () => ({ groupLevels: ['Region'] }),
    }
    const wrapper = mount(Ui5GridTable, {
      attachTo: document.body,
      props: {
        binding,
        selectionMode: 'MultiToggle',
        enableSelectAll: true,
      },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'Region', label: 'Region' }),
          h(Ui5TableColumn, { property: 'Amount', label: 'Amount' }),
        ],
      },
    })

    await nextTick()
    const api = wrapper.vm as any
    const groupHeader = wrapper.get('.ui5-grid-table-row-header .sapUiTableGroupHeaderRow')
    const summaries = wrapper.findAll('.sapUiTableCtrl .sapUiTableSummaryRow')

    try {
      expect(wrapper.findAll('.sapUiTableCtrl .sapUiTableGroupHeaderRow')).toHaveLength(1)
      expect(wrapper.get('[role="treegrid"]').attributes('aria-rowcount')).toBe('11')
      expect(groupHeader.get('.sapUiTableGroupHeaderText').text()).toBe('North')
      expect(groupHeader.get('.sapUiTableRowSelectionCell').attributes('aria-expanded')).toBe('false')
      expect(groupHeader.get('.sapUiTableRowSelectionCell').attributes('aria-level')).toBe('1')
      expect(summaries).toHaveLength(2)
      expect(summaries.map(row => row.attributes('aria-level'))).toEqual(['2', '1'])
      expect(summaries[0]!.text()).toContain('35')

      await groupHeader.get('.sapUiTableGroupHeaderText').trigger('click')
      expect(expandGroup).toHaveBeenCalledOnce()

      aggregatedRows[0]!['@$ui5.node.isExpanded'] = true
      contexts.value = [...contexts.value]
      await nextTick()
      const expandedGroup = wrapper.get('.ui5-grid-table-row-header .sapUiTableGroupHeaderRow')
      await expandedGroup.get('.sapUiTableGroupHeaderText').trigger('click')
      expect(collapseGroup).toHaveBeenCalledOnce()

      api.selectAll()
      expect(api.getSelectedIndices()).toEqual([2])
    }
    finally {
      wrapper.unmount()
    }
  })

  it('opens the group-header context menu with the first grouped row context', async () => {
    const contextB = { getObject: () => ({ Category: 'B', Name: 'B1' }) }
    const contextA = { getObject: () => ({ Category: 'A', Name: 'A1' }) }
    const rowMenu = { openAsContextMenu: vi.fn(), setBindingContext: vi.fn() }
    const groupMenu = { openAsContextMenu: vi.fn(), setBindingContext: vi.fn() }
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows: [
          { Category: 'B', Name: 'B1' },
          { Category: 'A', Name: 'A1' },
        ],
        rowsPath: 'sales>/Products',
        bindingContexts: [contextB as any, contextA as any],
        enableGrouping: true,
        groupBy: 'Category',
        contextMenu: rowMenu,
        groupHeaderRowContextMenu: groupMenu,
      },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'Category', label: 'Category', grouped: true, sortProperty: 'Category' }),
          h(Ui5TableColumn, { property: 'Name', label: 'Name' }),
        ],
      },
    })
    await nextTick()

    const groupCell = wrapper.find('.sapUiTableGroupHeaderRow .sapUiTableDataCell')
    const groupEvent = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 })
    groupCell.element.dispatchEvent(groupEvent)

    expect(groupMenu.setBindingContext).toHaveBeenCalledWith(contextA, 'sales')
    expect(groupMenu.openAsContextMenu).toHaveBeenCalledWith(groupEvent, groupCell.element)
    expect(rowMenu.openAsContextMenu).not.toHaveBeenCalled()
    expect(groupEvent.defaultPrevented).toBe(true)
    const groupMenuEvent = wrapper.emitted('beforeOpenContextMenu')?.[0]?.[0] as any
    expect(groupMenuEvent).toMatchObject({ rowIndex: 0, columnIndex: 0 })
    expect(groupMenuEvent.contextMenu.setBindingContext).toHaveBeenCalledWith(contextA, 'sales')

    const dataCell = wrapper.find('.sapUiTableDataCell[data-ui5-row-index="1"]')
    const rowEvent = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 })
    dataCell.element.dispatchEvent(rowEvent)

    expect(rowMenu.setBindingContext).toHaveBeenCalledWith(contextA, 'sales')
    expect(rowMenu.openAsContextMenu).toHaveBeenCalledWith(rowEvent, dataCell.element)
    expect(groupMenu.openAsContextMenu).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('honors preventDefault on the group event while retaining the association', async () => {
    const bindingModel = new JsonModel({ Products: rows })
    const binding = bindingModel.bindList('/Products')
    const wrapper = mount(Ui5GridTable, {
      props: {
        binding,
        enableGrouping: true,
        onGroup: (event: { preventDefault: () => void }) => event.preventDefault(),
      },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'Name', label: 'Product', sortProperty: 'Name' }),
          h(Ui5TableColumn, { property: 'ProductId', label: 'Product ID', sortProperty: 'ProductId' }),
        ],
      },
    })
    await nextTick()
    const api = wrapper.vm as any
    const columns = wrapper.findAllComponents(Ui5TableColumn)
    const nameColumn = columns[0]!.vm as any
    const nameColumnId = nameColumn.getId()
    const productIdColumnId = (columns[1]!.vm as any).getId()
    expect(nameColumnId).toMatch(/^ui5-table-column-/)
    expect(productIdColumnId).not.toBe(nameColumnId)
    api.setGroupBy('Name')
    await nextTick()

    expect(api.getGroupBy()).toBe('Name')
    expect(wrapper.emitted('group')?.[0]?.[0]).toMatchObject({ type: 'group', groupedColumns: [nameColumnId], defaultPrevented: true })
    expect(binding.sorters.value).toEqual([])
    expect(wrapper.findAll('.sapUiTableHeaderDataCell').some(header => header.attributes('data-ui5-column-index') === '0')).toBe(true)
    expect(wrapper.findAll('.sapUiTableGroupHeaderRow')).toHaveLength(0)
    expect(wrapper.emitted('sort')).toBeUndefined()

    api.setGroupBy(undefined)
    await nextTick()
    expect(api.getGroupBy()).toBeNull()
    expect(wrapper.emitted('group')).toHaveLength(1)
    wrapper.unmount()
  })

  it('groups without firing the table sort event or marking the column sorted', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, enableGrouping: true },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'Name', label: 'Product', sortProperty: 'Name' }),
          h(Ui5TableColumn, { property: 'ProductId', label: 'Product ID', sortProperty: 'ProductId' }),
        ],
      },
    })
    await nextTick()
    const api = wrapper.vm as any
    const nameColumn = wrapper.findAllComponents(Ui5TableColumn)[0]!.vm as any

    api.setGroupBy('Name')
    await nextTick()

    expect(wrapper.emitted('group')).toHaveLength(1)
    expect(wrapper.emitted('sort')).toBeUndefined()
    expect(nameColumn.getGrouped()).toBe(true)
    expect(nameColumn.getSorted()).toBe(false)
    expect(nameColumn.getSortOrder()).toBe('None')
    wrapper.unmount()
  })

  it('opens the default cell-filter context menu and applies the cell value', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, enableCellFilter: true },
      slots: { default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product', filterProperty: 'Name' }) },
    })
    await nextTick()
    const cell = wrapper.find('.sapUiTableDataCell')
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2, clientX: 90, clientY: 60 })

    cell.element.dispatchEvent(event)
    await nextTick()

    expect(event.defaultPrevented).toBe(true)
    expect(wrapper.get('.ui5-grid-table-cell-filter-menu [role="menuitem"]').text()).toBe('Filter')
    expect(wrapper.emitted('beforeOpenContextMenu')).toBeUndefined()
    await wrapper.get('.ui5-grid-table-cell-filter-menu [role="menuitem"]').trigger('click')

    expect(wrapper.emitted('filter')?.at(-1)?.[0]).toMatchObject({ column: expect.objectContaining({ property: 'Name' }), value: 'Notebook Basic 15' })
    expect(wrapper.get('.sapUiTableDataCell').text()).toContain('Notebook Basic 15')
    expect(wrapper.find('.ui5-grid-table-cell-filter-menu').exists()).toBe(false)
    wrapper.unmount()
  })

  it('fires customFilter without applying a filter when enableCustomFilter is enabled', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, enableCellFilter: true, enableCustomFilter: true },
      slots: { default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product', filterProperty: 'Name' }) },
    })
    await nextTick()
    const cell = wrapper.find('.sapUiTableDataCell')
    cell.element.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 }))
    await nextTick()
    await wrapper.get('.ui5-grid-table-cell-filter-menu [role="menuitem"]').trigger('click')

    expect(wrapper.emitted('customFilter')?.[0]?.[0]).toMatchObject({ column: expect.objectContaining({ property: 'Name' }), value: 'Notebook Basic 15' })
    expect(wrapper.emitted('filter')).toBeUndefined()
    expect((wrapper.vm as any).getRowCount()).toBe(rows.length)
    wrapper.unmount()
  })

  it('preserves a null cell value in the customFilter context-menu payload', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows: [{ Name: null }], enableCellFilter: true, enableCustomFilter: true },
      slots: { default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product', filterProperty: 'Name' }) },
    })
    await nextTick()
    const cell = wrapper.find('.sapUiTableDataCell')
    cell.element.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 }))
    await nextTick()
    await wrapper.get('.ui5-grid-table-cell-filter-menu [role="menuitem"]').trigger('click')

    expect(wrapper.emitted('customFilter')?.[0]?.[0]).toMatchObject({ column: expect.objectContaining({ property: 'Name' }), value: null })
    wrapper.unmount()
  })

  it('normalizes deprecated Paginator navigation mode to Scrollbar', async () => {
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const message = `The navigationMode property is deprecated and must not be used anymore. Your setting was defaulted to 'Scrollbar'`
    const wrapper = mount(Ui5GridTable, { props: { rows, navigationMode: 'Paginator' } })
    const api = wrapper.vm as any

    try {
      await nextTick()
      expect(api.getNavigationMode()).toBe('Scrollbar')
      expect(api.getProperty('navigationMode')).toBe('Scrollbar')
      expect(wrapper.emitted('update:navigationMode')?.[0]).toEqual(['Scrollbar'])
      expect(logError).toHaveBeenCalledWith(message)

      api.setNavigationMode('Paginator')
      expect(api.getNavigationMode()).toBe('Scrollbar')
      expect(wrapper.emitted('update:navigationMode')?.at(-1)).toEqual(['Scrollbar'])

      api.setProperty('navigationMode', 'Paginator')
      expect(api.getNavigationMode()).toBe('Paginator')
      expect(wrapper.emitted('update:navigationMode')?.at(-1)).toEqual(['Paginator'])
      expect(() => api.setProperty('navigationMode', 'Invalid')).toThrow(`"Invalid" is of type string, expected sap.ui.table.NavigationMode for property "navigationMode" of Element sap.ui.table.Table#${api.getId()}`)

      await wrapper.setProps({ navigationMode: 'Scrollbar' })
      await wrapper.setProps({ navigationMode: 'Paginator' })
      await nextTick()
      expect(api.getNavigationMode()).toBe('Scrollbar')
      expect(wrapper.emitted('update:navigationMode')?.at(-1)).toEqual(['Scrollbar'])
    }
    finally {
      wrapper.unmount()
      logError.mockRestore()
    }
  })

  it('does not open an IContextMenu when beforeOpenContextMenu is canceled', async () => {
    const openAsContextMenu = vi.fn()
    const contextMenu = { openAsContextMenu }
    const preventOpening = vi.fn((event: { preventDefault: () => void }) => event.preventDefault())
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows,
        contextMenu,
        onBeforeOpenContextMenu: preventOpening,
      } as any,
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product' }),
      },
    })
    await nextTick()
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 })
    wrapper.find('.sapUiTableDataCell').element.dispatchEvent(event)

    expect(preventOpening).toHaveBeenCalledOnce()
    expect(openAsContextMenu).not.toHaveBeenCalled()
    expect(event.defaultPrevented).toBe(false)
    wrapper.unmount()
  })

  it('does not open custom or cell-filter context menus on OData summary rows', async () => {
    const summaryRow = { 'Amount': 35, '@$ui5.node.level': 0, '@$ui5.node.isTotal': true }
    const bindingContext = {
      getPath: () => '/Sales/0',
      getObject: () => summaryRow,
      getProperty: (path: string) => summaryRow[path as keyof typeof summaryRow],
    }
    const contextMenu = { openAsContextMenu: vi.fn(), setBindingContext: vi.fn() }
    const binding = {
      contexts: shallowRef([bindingContext]),
      getLength: () => 1,
      getAggregation: () => ({ groupLevels: ['Region'] }),
    }
    const wrapper = mount(Ui5GridTable, {
      props: { binding, contextMenu, enableCellFilter: true },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Amount', label: 'Amount', filterProperty: 'Amount' }),
      },
    })
    await nextTick()
    const summaryCell = wrapper.get('.sapUiTableSummaryRow .sapUiTableDataCell')
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 })

    summaryCell.element.dispatchEvent(event)

    expect(wrapper.emitted('cellContextmenu')).toHaveLength(1)
    expect(contextMenu.setBindingContext).not.toHaveBeenCalled()
    expect(contextMenu.openAsContextMenu).not.toHaveBeenCalled()
    expect(wrapper.emitted('beforeOpenContextMenu')).toBeUndefined()
    expect(wrapper.find('.ui5-grid-table-cell-filter-menu').exists()).toBe(false)
    expect(event.defaultPrevented).toBe(false)
    wrapper.unmount()
  })

  it('skips OData summary rows in interval and keyboard range selection', async () => {
    const rowObjects = [
      { Name: 'North' },
      { 'Amount': 35, '@$ui5.node.level': 0, '@$ui5.node.isTotal': true },
      { Name: 'South' },
    ]
    const contexts = rowObjects.map((row, index) => ({
      getPath: () => `/Sales/${index}`,
      getObject: () => row,
      getProperty: (path: string) => row[path as keyof typeof row],
    }))
    const binding = {
      contexts: shallowRef(contexts),
      getLength: () => contexts.length,
      getAggregation: () => ({ groupLevels: ['Region'] }),
    }
    const wrapper = mount(Ui5GridTable, {
      props: { binding, selectionMode: 'MultiToggle' },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product' }),
      },
    })
    await nextTick()
    const api = wrapper.vm as any
    const firstSelector = wrapper.get('.sapUiTableRowSelectionCell[data-ui5-row-index="0"]')
    firstSelector.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift', bubbles: true, shiftKey: true }))
    firstSelector.element.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true, shiftKey: true }))
    firstSelector.element.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true, shiftKey: true }))
    firstSelector.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true, shiftKey: true }))
    await nextTick()

    expect(api.getSelectedIndices()).toEqual([0, 2])
    expect(wrapper.get('.sapUiTableSummaryRow').attributes('aria-selected')).toBeUndefined()
    expect(wrapper.get('.sapUiTableSummaryRow').classes()).not.toContain('sapUiTableRowSel')
    api.clearSelection().setSelectionInterval(0, 2)
    expect(api.getSelectedIndices()).toEqual([0, 2])
    wrapper.unmount()
  })

  it('matches SAP selection lead, mode transitions, no-op events, and chainable methods', () => {
    const wrapper = mount(Ui5GridTable, { props: { rows, selectionMode: 'MultiToggle' } })
    const api = wrapper.vm as any

    expect(api.getSelectedIndex()).toBe(-1)
    expect(api.setFirstVisibleRow(0).getFirstVisibleRow()).toBe(0)
    expect(api.setSelectionInterval(0, 1).getSelectedIndex()).toBe(1)
    expect(api.getProperty('selectedIndex')).toBe(1)
    expect(api.getSelectedIndices()).toEqual([0, 1])
    expect(wrapper.emitted('rowSelectionChange')?.at(-1)?.[0]).toMatchObject({ rowIndex: 1, rowIndices: [0, 1] })
    expect(wrapper.emitted('update:selectedIndex')?.at(-1)).toEqual([1])

    const eventCountAfterRange = wrapper.emitted('rowSelectionChange')?.length ?? 0
    expect(api.addSelectionInterval(0, 1).getSelectedIndex()).toBe(1)
    expect(wrapper.emitted('rowSelectionChange')).toHaveLength(eventCountAfterRange)

    // SelectionModel keeps the supplied end index as the lead, including for reversed ranges.
    expect(api.setSelectionInterval(1, 0).getSelectedIndex()).toBe(0)
    expect(api.getSelectedIndices()).toEqual([0, 1])
    expect(api.clearSelection().setSelectionMode('MultiToggle').addSelectionInterval(1, 0).getSelectedIndex()).toBe(0)
    expect(api.getSelectedIndices()).toEqual([0, 1])

    expect(api.setSelectionMode('Single').getSelectedIndex()).toBe(-1)
    expect(api.getSelectedIndices()).toEqual([])
    expect(wrapper.emitted('update:selectedIndex')?.at(-1)).toEqual([-1])
    expect(api.setSelectedIndex(1).getSelectedIndex()).toBe(1)
    expect(() => api.setSelectedIndex(1.5)).toThrow('expected int for property "selectedIndex"')
    const selectionBeforeNaN = api.getSelectedIndices()
    expect(api.setSelectedIndex(Number.NaN)).toBe(api.getInterface())
    expect(Number.isNaN(api.getProperty('selectedIndex'))).toBe(true)
    expect(api.getSelectedIndex()).toBe(1)
    expect(api.getSelectedIndices()).toEqual(selectionBeforeNaN)
    expect(wrapper.emitted('update:selectedIndex')?.at(-1)).toEqual([Number.NaN])
    expect(() => api.setProperty('selectedIndex', '1')).toThrow('expected int for property "selectedIndex"')

    // Single selection intervals use only the end index. Removing another
    // index must leave the selected row and its lead index intact.
    expect(api.removeSelectionInterval(0, 0).getSelectedIndex()).toBe(1)
    expect(api.getSelectedIndices()).toEqual([1])
    expect(api.removeSelectionInterval(0, 1).getSelectedIndex()).toBe(-1)
    expect(api.getSelectedIndices()).toEqual([])

    expect(api.setSelectionMode('MultiToggle').selectAll().getSelectedIndex()).toBe(0)
    expect(api.getSelectedIndices()).toEqual([0, 1])
    expect(api.clearSelection().getSelectedIndex()).toBe(-1)

    api.setSelectionMode('None')
    const eventCountInNoneMode = wrapper.emitted('rowSelectionChange')?.length ?? 0
    expect(api.setSelectedIndex(0).getSelectedIndex()).toBe(-1)
    expect(api.getProperty('selectedIndex')).toBe(0)
    expect(api.setSelectionInterval(0, 1).getSelectedIndices()).toEqual([])
    expect(api.addSelectionInterval(0, 1).getSelectedIndices()).toEqual([])
    expect(api.selectAll().getSelectedIndices()).toEqual([])
    expect(wrapper.emitted('rowSelectionChange')).toHaveLength(eventCountInNoneMode)
  })

  it('delegates row selection and rendered state to a SelectionPlugin', async () => {
    const selectedPluginIndices = new Set<number>()
    const selectionPlugin = {
      type: 'sap.ui.table.plugins.MultiSelectionPlugin',
      isA: (type: string) => type === 'sap.ui.table.plugins.SelectionPlugin',
      setSelected: vi.fn((row: { getIndex: () => number }, selected: boolean) => {
        if (selected)
          selectedPluginIndices.add(row.getIndex())
        else
          selectedPluginIndices.delete(row.getIndex())
      }),
      isSelected: vi.fn((row: { getIndex: () => number }) => selectedPluginIndices.has(row.getIndex())),
    }
    const wrapper = mount(Ui5GridTable, { props: { rows, plugins: [selectionPlugin] } })
    const api = wrapper.vm as any
    const methods: Array<[string, () => unknown]> = [
      ['getSelectedIndex', () => api.getSelectedIndex()],
      ['setSelectedIndex', () => api.setSelectedIndex(0)],
      ['clearSelection', () => api.clearSelection()],
      ['selectAll', () => api.selectAll()],
      ['getSelectedIndices', () => api.getSelectedIndices()],
      ['addSelectionInterval', () => api.addSelectionInterval(0, 1)],
      ['setSelectionInterval', () => api.setSelectionInterval(0, 1)],
      ['removeSelectionInterval', () => api.removeSelectionInterval(0, 1)],
      ['isIndexSelected', () => api.isIndexSelected(0)],
    ]

    for (const [method, invoke] of methods) {
      expect(invoke).toThrowError(`Unsupported operation: sap.ui.table.Table#${method} must not be called if a selection plugin is applied.`)
    }

    const rowSelector = wrapper.get('.sapUiTableRowSelectionCell[data-ui5-row-index="0"]')
    expect(rowSelector.element.closest('[role="row"]')?.getAttribute('aria-selected')).toBe('false')
    await rowSelector.trigger('click')
    expect(selectionPlugin.setSelected).toHaveBeenNthCalledWith(1, expect.objectContaining({
      row: rows[0],
      getIndex: expect.any(Function),
      getBindingContext: expect.any(Function),
    }), true)
    expect(rowSelector.element.closest('[role="row"]')?.getAttribute('aria-selected')).toBe('true')
    expect(api.getProperty('selectedIndex')).toBe(-1)
    await wrapper.setProps({ selectedIndex: 1 })
    expect(api.getProperty('selectedIndex')).toBe(1)
    expect(rowSelector.element.closest('[role="row"]')?.getAttribute('aria-selected')).toBe('true')
    expect(wrapper.get('.sapUiTableRowSelectionCell[data-ui5-row-index="1"]').element.closest('[role="row"]')?.getAttribute('aria-selected')).toBe('false')
    await rowSelector.trigger('click')
    expect(selectionPlugin.setSelected).toHaveBeenNthCalledWith(2, expect.any(Object), false)
    expect(rowSelector.element.closest('[role="row"]')?.getAttribute('aria-selected')).toBe('false')
    expect(wrapper.emitted('rowSelectionChange')).toBeUndefined()
    expect(wrapper.emitted('selectionChange')).toEqual([[[rows[0]], [0]], [[], []]])
    wrapper.unmount()
  })

  it('lets plugin activation own selection mode and restores the selector on deactivation', async () => {
    const showHeaderSelector = shallowRef(false)
    const onActivate = vi.fn((table: { getSelectionMode: () => string, setSelectionModeFromPlugin: (mode: string) => unknown }) => {
      expect(table.getSelectionMode()).toBe('None')
      table.setSelectionModeFromPlugin('MultiToggle')
    })
    const onDeactivate = vi.fn((table: { getSelectionMode: () => string, setSelectionModeFromPlugin: (mode: string) => unknown }) => {
      expect(table.getSelectionMode()).toBe('MultiToggle')
      table.setSelectionModeFromPlugin('None')
    })
    const selectionPlugin = {
      type: 'sap.ui.table.plugins.MultiSelectionPlugin',
      isA: (type: string) => type === 'sap.ui.table.plugins.SelectionPlugin',
      onActivate,
      onDeactivate,
      showHeaderSelector,
      setSelected: vi.fn(),
      isSelected: vi.fn(() => false),
    }
    const wrapper = mount(Ui5GridTable, { props: { rows, selectionMode: 'None', enableSelectAll: false, plugins: [selectionPlugin as never] } })
    const api = wrapper.vm as any
    await nextTick()

    expect(onActivate).toHaveBeenCalledOnce()
    expect(api.getSelectionMode()).toBe('MultiToggle')
    expect(wrapper.find('.ui5-grid-table-row-header').exists()).toBe(true)
    expect(wrapper.find('.ui5-grid-table-select-all').exists()).toBe(false)
    expect(wrapper.emitted('update:selectionMode')?.at(-1)).toEqual(['MultiToggle'])

    showHeaderSelector.value = true
    await nextTick()
    expect(wrapper.find('.ui5-grid-table-select-all').exists()).toBe(true)
    showHeaderSelector.value = false
    await nextTick()
    expect(wrapper.find('.ui5-grid-table-select-all').exists()).toBe(false)

    api.setPlugins([])
    await nextTick()
    expect(onDeactivate).toHaveBeenCalledOnce()
    expect(api.getSelectionMode()).toBe('None')
    expect(wrapper.find('.ui5-grid-table-row-header').exists()).toBe(false)
    expect(wrapper.emitted('update:selectionMode')?.at(-1)).toEqual(['None'])
    wrapper.unmount()
  })

  it('prioritizes deprecated selection plugins but keeps dependent plugin lookup first', async () => {
    const selectedPluginIndices = new Set<number>()
    const legacySelectedPluginIndices = new Set<number>()
    const onActivate = vi.fn()
    const onDeactivate = vi.fn()
    const dependentPlugin = {
      type: 'sap.ui.table.plugins.MultiSelectionPlugin',
      isA: (type: string) => type === 'sap.ui.table.plugins.SelectionPlugin' || type === 'sap.ui.table.plugins.MultiSelectionPlugin',
      onActivate,
      onDeactivate,
      setSelected: vi.fn((row: { getIndex: () => number }, selected: boolean) => {
        if (selected)
          selectedPluginIndices.add(row.getIndex())
        else
          selectedPluginIndices.delete(row.getIndex())
      }),
      isSelected: (row: { getIndex: () => number }) => selectedPluginIndices.has(row.getIndex()),
    }
    const legacyPlugin = {
      type: 'sap.ui.table.plugins.MultiSelectionPlugin',
      isA: (type: string) => type === 'sap.ui.table.plugins.SelectionPlugin' || type === 'sap.ui.table.plugins.MultiSelectionPlugin',
      setSelected: vi.fn((row: { getIndex: () => number }, selected: boolean) => {
        if (selected)
          legacySelectedPluginIndices.add(row.getIndex())
        else
          legacySelectedPluginIndices.delete(row.getIndex())
      }),
      isSelected: (row: { getIndex: () => number }) => legacySelectedPluginIndices.has(row.getIndex()),
    }
    const wrapper = mount(Ui5GridTable, { props: { rows, plugins: [legacyPlugin] } })
    const api = wrapper.vm as any

    api.addDependent(dependentPlugin)
    expect(api.getDependents()).toEqual([dependentPlugin])
    expect(api.getAggregation('dependents')).toEqual([dependentPlugin])
    expect(api.getPlugin('sap.ui.table.plugins.SelectionPlugin')).toBe(dependentPlugin)
    expect(onActivate).toHaveBeenCalledOnce()
    expect(() => api.getSelectedIndices()).toThrow('Unsupported operation: sap.ui.table.Table#getSelectedIndices must not be called if a selection plugin is applied.')

    const rowSelector = wrapper.get('.sapUiTableRowSelectionCell[data-ui5-row-index="0"]')
    await rowSelector.trigger('click')
    expect(legacyPlugin.setSelected).toHaveBeenCalledWith(expect.objectContaining({ getIndex: expect.any(Function) }), true)
    expect(dependentPlugin.setSelected).not.toHaveBeenCalled()
    expect(rowSelector.element.closest('[role="row"]')?.getAttribute('aria-selected')).toBe('true')

    expect(api.removeAggregation('dependents', dependentPlugin)).toBe(dependentPlugin)
    expect(api.getDependents()).toEqual([])
    expect(onDeactivate).toHaveBeenCalledOnce()
    api.setDependents([dependentPlugin])
    expect(api.indexOfDependent(dependentPlugin)).toBe(0)
    expect(onActivate).toHaveBeenCalledTimes(2)
    api.setDependents([])
    expect(onDeactivate).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })

  it('parses UI5 filter operators and wildcard syntax for Column.filter', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows: [
          { Amount: 5, Name: 'Notebook 5' },
          { Amount: 10, Name: 'Notebook 10' },
          { Amount: 15, Name: 'Book 15' },
          { Amount: 25, Name: 'Laptop' },
        ],
        visibleRowCount: 4,
        selectionMode: 'None',
      },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'Amount', filterProperty: 'Amount', filterType: 'sap.ui.model.type.Integer' }),
          h(Ui5TableColumn, { property: 'Name', filterProperty: 'Name', filterType: 'sap.ui.model.type.String' }),
        ],
      },
    })
    await nextTick()
    const [amountColumn, nameColumn] = wrapper.findAllComponents(Ui5TableColumn).map(item => item.vm as any)
    const cellTexts = () => wrapper.findAll('.ui5-grid-table-scroll [role="gridcell"]').map(cell => cell.text()).filter(Boolean)

    amountColumn.filter('>= 10')
    await nextTick()
    expect(cellTexts()).toEqual(['10', 'Notebook 10', '15', 'Book 15', '25', 'Laptop'])
    expect(amountColumn.getFilterValue()).toBe('>= 10')
    expect(amountColumn.getFiltered()).toBe(true)

    amountColumn.filter('10..20')
    await nextTick()
    expect(cellTexts()).toEqual(['10', 'Notebook 10', '15', 'Book 15'])

    amountColumn.filter('')
    nameColumn.filter('*15')
    await nextTick()
    expect(cellTexts()).toEqual(['15', 'Book 15'])
    nameColumn.filter('Note*')
    await nextTick()
    expect(cellTexts()).toEqual(['5', 'Notebook 5', '10', 'Notebook 10'])
    wrapper.unmount()
  })

  it.each([
    'sap.ui.table.plugins.ODataV4Selection',
    'sap.ui.table.plugins.ODataV4SingleSelection',
    'sap.ui.table.plugins.ODataV4MultiSelection',
  ])('rejects the built-in selection API for the %s plugin type', (type) => {
    const wrapper = mount(Ui5GridTable, { props: { rows, plugins: [{ type }] } })

    expect(() => (wrapper.vm as any).getSelectedIndices()).toThrow(
      'Unsupported operation: sap.ui.table.Table#getSelectedIndices must not be called if a selection plugin is applied.',
    )

    wrapper.unmount()
  })

  it.each([
    ['RowSelector', true, false],
    ['Row', true, true],
    ['RowOnly', false, true],
  ] as const)('applies SelectionPlugin clicks for %s selection behavior', async (selectionBehavior, selectBySelector, selectByCell) => {
    const selectionPlugin = {
      type: 'sap.ui.table.plugins.MultiSelectionPlugin',
      isA: (type: string) => type === 'sap.ui.table.plugins.SelectionPlugin',
      isSelected: () => false,
      setSelected: vi.fn(),
    }
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionBehavior, columnDefinitions: [{ property: 'Name', label: 'Name' }], plugins: [selectionPlugin] },
    })
    const rowSelector = wrapper.find('.sapUiTableRowSelectionCell[data-ui5-row-index="0"]')
    const cell = wrapper.get('.sapUiTableDataCell[data-ui5-row-index="0"]')

    if (rowSelector.exists())
      await rowSelector.trigger('click')
    expect(selectionPlugin.setSelected).toHaveBeenCalledTimes(selectBySelector ? 1 : 0)
    await cell.trigger('click')
    expect(selectionPlugin.setSelected).toHaveBeenCalledTimes(Number(selectBySelector) + Number(selectByCell))
    wrapper.unmount()
  })

  it('requests selection of the range endpoint from a plugin on Shift-click', async () => {
    const selectionPlugin = {
      type: 'sap.ui.table.plugins.MultiSelectionPlugin',
      isA: (type: string) => type === 'sap.ui.table.plugins.SelectionPlugin',
      isSelected: () => true,
      setSelected: vi.fn(),
    }
    const wrapper = mount(Ui5GridTable, { props: { rows, plugins: [selectionPlugin] } })

    await wrapper.get('.sapUiTableRowSelectionCell[data-ui5-row-index="1"]').trigger('click', { shiftKey: true })

    expect(selectionPlugin.setSelected).toHaveBeenCalledWith(
      expect.objectContaining({ getIndex: expect.any(Function) }),
      true,
      { range: true },
    )
    wrapper.unmount()
  })

  it('tracks SelectionPlugin change events and delegates the header selector', async () => {
    const selectedPluginIndices = new Set<number>()
    const selectionChangeListeners = new Set<() => void>()
    const fireSelectionChange = () => selectionChangeListeners.forEach(listener => listener())
    const selectionPlugin = {
      type: 'sap.ui.table.plugins.MultiSelectionPlugin',
      isA: (type: string) => type === 'sap.ui.table.plugins.SelectionPlugin',
      isSelected: (row: { getIndex: () => number }) => selectedPluginIndices.has(row.getIndex()),
      selectAll: vi.fn(() => {
        rows.forEach((_, index) => selectedPluginIndices.add(index))
        fireSelectionChange()
      }),
      clearSelection: vi.fn(() => {
        selectedPluginIndices.clear()
        fireSelectionChange()
      }),
      attachSelectionChange: vi.fn((listener: () => void) => selectionChangeListeners.add(listener)),
      detachSelectionChange: vi.fn((listener: () => void) => selectionChangeListeners.delete(listener)),
    }
    const wrapper = mount(Ui5GridTable, {
      props: { rows, plugins: [selectionPlugin], enableSelectAll: true },
    })
    await nextTick()

    const selectAll = wrapper.get('.ui5-grid-table-select-all')
    expect(selectAll.attributes('role')).toBe('checkbox')
    expect(selectAll.attributes('aria-label')).toBe('Select All')
    expect(selectAll.attributes('aria-checked')).toBe('false')
    expect(selectAll.attributes('aria-disabled')).toBe('false')
    await selectAll.trigger('click')
    expect(selectionPlugin.selectAll).toHaveBeenCalledOnce()
    expect(wrapper.emitted('rowSelectionChange')).toBeUndefined()
    expect(wrapper.emitted('update:selectedIndex')).toBeUndefined()
    expect(wrapper.emitted('selectionChange')).toHaveLength(1)
    expect(selectAll.attributes('aria-checked')).toBe('true')
    expect(selectAll.attributes('aria-label')).toBe('Deselect All')
    expect(wrapper.findAll('.ui5-grid-table-scroll tr.sapUiTableContentRow[aria-selected="true"]')).toHaveLength(rows.length)
    expect(wrapper.emitted('selectionChange')?.at(-1)).toEqual([rows, rows.map((_, index) => index)])

    await selectAll.trigger('click')
    expect(selectionPlugin.clearSelection).toHaveBeenCalledOnce()
    expect(wrapper.emitted('rowSelectionChange')).toBeUndefined()
    expect(wrapper.emitted('update:selectedIndex')).toBeUndefined()
    expect(wrapper.emitted('selectionChange')).toHaveLength(2)
    expect(wrapper.findAll('.ui5-grid-table-scroll tr.sapUiTableContentRow[aria-selected="true"]')).toHaveLength(0)
    expect(wrapper.emitted('selectionChange')?.at(-1)).toEqual([[], []])
    expect(selectionPlugin.attachSelectionChange).toHaveBeenCalledOnce()

    wrapper.unmount()
    expect(selectionPlugin.detachSelectionChange).toHaveBeenCalledOnce()
  })

  it('uses SelectionPlugin counts to toggle select-all across unloaded bound rows', async () => {
    const selectedPluginIndices = new Set<number>()
    const selectionChangeListeners = new Set<() => void>()
    const fireSelectionChange = () => selectionChangeListeners.forEach(listener => listener())
    const selectionPlugin = {
      type: 'sap.ui.table.plugins.MultiSelectionPlugin',
      isA: (type: string) => type === 'sap.ui.table.plugins.SelectionPlugin',
      isSelected: (row: { getIndex: () => number }) => selectedPluginIndices.has(row.getIndex()),
      getSelectableCount: () => 4,
      getSelectedCount: () => selectedPluginIndices.size,
      selectAll: vi.fn(() => {
        Array.from({ length: 4 }, (_, index) => selectedPluginIndices.add(index))
        fireSelectionChange()
      }),
      clearSelection: vi.fn(() => {
        selectedPluginIndices.clear()
        fireSelectionChange()
      }),
      attachSelectionChange: (listener: () => void) => selectionChangeListeners.add(listener),
      detachSelectionChange: (listener: () => void) => selectionChangeListeners.delete(listener),
    }
    const binding = {
      getLength: () => 4,
      getContexts: (start = 0) => start === 0 ? [{ getObject: () => rows[0] }] : [],
    }
    const wrapper = mount(Ui5GridTable, {
      props: { binding: binding as never, plugins: [selectionPlugin], enableSelectAll: true },
    })
    await nextTick()
    const headerSelector = wrapper.get('.ui5-grid-table-select-all')

    await headerSelector.trigger('click')
    expect(selectionPlugin.selectAll).toHaveBeenCalledOnce()
    expect(headerSelector.attributes('aria-checked')).toBe('true')
    await headerSelector.trigger('click')
    expect(selectionPlugin.clearSelection).toHaveBeenCalledOnce()
    expect(headerSelector.attributes('aria-checked')).toBe('false')
    wrapper.unmount()
  })

  it('delegates header selection to the native SelectionPlugin hook before selectAll helpers', async () => {
    const selectedPluginIndices = new Set<number>()
    const selectionChangeListeners = new Set<() => void>()
    const fireSelectionChange = () => selectionChangeListeners.forEach(listener => listener())
    const onHeaderSelectorPress = vi.fn(async () => {
      selectedPluginIndices.add(0)
      fireSelectionChange()
    })
    const selectionPlugin = {
      type: 'sap.ui.table.plugins.MultiSelectionPlugin',
      isA: (type: string) => type === 'sap.ui.table.plugins.SelectionPlugin',
      isSelected: (row: { getIndex: () => number }) => selectedPluginIndices.has(row.getIndex()),
      onHeaderSelectorPress,
      selectAll: vi.fn(() => { throw new Error('selectAll cannot bypass the plugin limit') }),
      clearSelection: vi.fn(),
      attachSelectionChange: (listener: () => void) => selectionChangeListeners.add(listener),
      detachSelectionChange: (listener: () => void) => selectionChangeListeners.delete(listener),
    }
    const wrapper = mount(Ui5GridTable, { props: { rows, plugins: [selectionPlugin] } })
    await nextTick()

    try {
      await wrapper.get('.ui5-grid-table-select-all').trigger('click')
      await vi.waitFor(() => expect(wrapper.findAll('.ui5-grid-table-scroll tr.sapUiTableContentRow[aria-selected="true"]')).toHaveLength(1))

      expect(onHeaderSelectorPress).toHaveBeenCalledOnce()
      expect(selectionPlugin.selectAll).not.toHaveBeenCalled()
      expect(selectionPlugin.clearSelection).not.toHaveBeenCalled()
    }
    finally {
      wrapper.unmount()
    }
  })

  it('keeps selection mode controlled by a SelectionPlugin', async () => {
    const selectionPlugin = {
      type: 'sap.ui.table.plugins.MultiSelectionPlugin',
      isA: (type: string) => type === 'sap.ui.table.plugins.SelectionPlugin',
    }
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'Single', plugins: [selectionPlugin] },
    })
    const api = wrapper.vm as any
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})

    try {
      expect(api.setSelectionMode('MultiToggle').getSelectionMode()).toBe('Single')
      expect(api.setSelectionMode('Invalid').getSelectionMode()).toBe('Single')
      await wrapper.setProps({ selectionMode: 'MultiToggle' })
      expect(api.getSelectionMode()).toBe('Single')
      expect(wrapper.emitted('update:selectionMode')).toBeUndefined()
      expect(error).toHaveBeenCalledWith('If a selection plugin is applied to the table, the selection mode is controlled by the plugin.')
      expect(error).toHaveBeenCalledTimes(3)
    }
    finally {
      error.mockRestore()
      wrapper.unmount()
    }
  })

  it('clears selection when the selectionMode prop changes', async () => {
    const wrapper = mount(Ui5GridTable, { props: { rows, selectionMode: 'MultiToggle' } })
    const api = wrapper.vm as any

    try {
      api.setSelectionInterval(1, 2)
      expect(api.getSelectedIndices()).toEqual([1, 2])

      await wrapper.setProps({ selectionMode: 'Single' })
      expect(api.getSelectedIndices()).toEqual([])
      expect(api.getSelectedIndex()).toBe(-1)

      api.setSelectedIndex(1)
      await wrapper.setProps({ selectionMode: 'MultiToggle' })
      expect(api.getSelectedIndices()).toEqual([])
      expect(api.getSelectedIndex()).toBe(-1)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('clears built-in selection when the rows binding is sorted or filtered externally', async () => {
    const model = new JsonModel({ Products: [
      { Name: 'Alpha' },
      { Name: 'Beta' },
      { Name: 'Gamma' },
    ] })
    const binding = model.bindList('/Products')
    const wrapper = mount(Ui5GridTable, { props: { binding, selectionMode: 'MultiToggle' } })
    const api = wrapper.vm as any

    try {
      api.setSelectionInterval(0, 1)
      expect(api.getSelectedIndices()).toEqual([0, 1])

      binding.sort([{ path: 'Name', descending: true }])
      expect(api.getSelectedIndices()).toEqual([])

      api.setSelectedIndex(1)
      binding.filter([{ path: 'Name', operator: 'Contains', value1: 'Alpha' }])
      expect(api.getSelectedIndices()).toEqual([])
    }
    finally {
      wrapper.unmount()
    }
  })

  it('clears built-in selection when the rows binding is replaced or unbound', async () => {
    const firstBinding = new JsonModel({ Products: [{ Name: 'Alpha' }, { Name: 'Beta' }] }).bindList('/Products')
    const secondBinding = new JsonModel({ Customers: [{ Name: 'Gamma' }, { Name: 'Delta' }] }).bindList('/Customers')
    const wrapper = mount(Ui5GridTable, { props: { binding: firstBinding, selectionMode: 'MultiToggle' } })
    const api = wrapper.vm as any

    try {
      api.setSelectedIndex(1)
      expect(api.getSelectedIndex()).toBe(1)
      const eventsBeforeRebind = wrapper.emitted('rowSelectionChange')?.length ?? 0
      const selectionUpdatesBeforeRebind = wrapper.emitted('selectionChange')?.length ?? 0

      api.bindRows(secondBinding)
      expect(api.getBinding().getPath()).toBe('/Customers')
      expect(api.getSelectedIndices()).toEqual([])
      expect(api.getSelectedIndex()).toBe(-1)
      expect(wrapper.emitted('rowSelectionChange')).toHaveLength(eventsBeforeRebind)
      expect(wrapper.emitted('selectionChange')).toHaveLength(selectionUpdatesBeforeRebind)

      api.setSelectedIndex(0)
      const eventsBeforeUnbind = wrapper.emitted('rowSelectionChange')?.length ?? 0
      const selectionUpdatesBeforeUnbind = wrapper.emitted('selectionChange')?.length ?? 0
      api.unbindRows()
      expect(api.getSelectedIndices()).toEqual([])
      expect(api.getSelectedIndex()).toBe(-1)
      expect(wrapper.emitted('rowSelectionChange')).toHaveLength(eventsBeforeUnbind)
      expect(wrapper.emitted('selectionChange')).toHaveLength(selectionUpdatesBeforeUnbind)
    }
    finally {
      wrapper.unmount()
      firstBinding.destroy()
      secondBinding.destroy()
    }
  })

  it('warns and normalizes the deprecated Multi selection mode like OpenUI5', () => {
    const wrapper = mount(Ui5GridTable, { props: { rows, selectionMode: 'Single' } })
    const api = wrapper.vm as any
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})

    try {
      expect(api.setSelectionMode('Multi').getSelectionMode()).toBe('MultiToggle')
      expect(wrapper.emitted('update:selectionMode')?.at(-1)?.[0]).toBe('MultiToggle')
      expect(warning).toHaveBeenCalledWith(`The selection mode 'Multi' is deprecated and must not be used anymore. Your setting was defaulted to selection mode 'MultiToggle'`)
    }
    finally {
      warning.mockRestore()
      wrapper.unmount()
    }
  })

  it('normalizes the deprecated Multi selectionMode prop on initialization and update', async () => {
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(Ui5GridTable, { props: { rows, selectionMode: 'Multi' } })
    const api = wrapper.vm as any

    try {
      expect(api.getSelectionMode()).toBe('MultiToggle')
      expect(warning).toHaveBeenCalledTimes(1)

      await wrapper.setProps({ selectionMode: 'Single' })
      await wrapper.setProps({ selectionMode: 'Multi' })
      expect(api.getSelectionMode()).toBe('MultiToggle')
      expect(warning).toHaveBeenCalledTimes(2)
    }
    finally {
      warning.mockRestore()
      wrapper.unmount()
    }
  })

  it('rejects invalid selection modes with the OpenUI5 managed-property error', () => {
    const wrapper = mount(Ui5GridTable, { props: { rows, selectionMode: 'Single' } })
    const api = wrapper.vm as any

    expect(() => api.setSelectionMode('Multiple')).toThrow(
      `"Multiple" is of type string, expected sap.ui.table.SelectionMode for property "selectionMode" of Element sap.ui.table.Table#${api.getId()}`,
    )
    expect(api.getSelectionMode()).toBe('Single')
    expect(wrapper.emitted('update:selectionMode')).toBeUndefined()
    wrapper.unmount()
  })

  it('retains explicit selection indices that are outside the rendered row range', () => {
    const wrapper = mount(Ui5GridTable, { props: { rows, selectionMode: 'MultiToggle' } })
    const api = wrapper.vm as any

    api.setSelectionInterval(1, 3)
    expect(api.getSelectedIndices()).toEqual([1, 2, 3])
    expect(api.getSelectedIndex()).toBe(3)
    expect(api.isIndexSelected(3)).toBe(true)
    expect(wrapper.emitted('selectionChange')?.at(-1)).toEqual([[rows[1]], [1, 2, 3]])

    api.removeSelectionInterval(2, 2)
    expect(api.getSelectedIndices()).toEqual([1, 3])
    expect(api.getSelectedIndex()).toBe(3)

    api.setSelectedIndex(7)
    expect(api.getSelectedIndices()).toEqual([7])
    expect(api.getSelectedIndex()).toBe(7)
    wrapper.unmount()
  })

  it('gates select-all with enableSelectAll without disabling selection intervals', () => {
    const disabledTable = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'MultiToggle', enableSelectAll: false },
    })
    const disabledApi = disabledTable.vm as any

    expect(disabledTable.find('.ui5-grid-table-select-all').exists()).toBe(false)
    expect(disabledApi.selectAll().getSelectedIndices()).toEqual([])
    expect(disabledApi.addSelectionInterval(0, 0).getSelectedIndices()).toEqual([0])

    const enabledTable = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'MultiToggle', enableSelectAll: true },
    })
    const enabledApi = enabledTable.vm as any

    expect(enabledTable.find('.ui5-grid-table-select-all').exists()).toBe(true)
    expect(enabledApi.selectAll().getSelectedIndices()).toEqual([0, 1])
  })

  it('matches OpenUI5 select-all lead and event for an empty binding', () => {
    const wrapper = mount(Ui5GridTable, { props: { rows: [], selectionMode: 'MultiToggle', enableSelectAll: true } })
    const api = wrapper.vm as any

    api.selectAll()

    expect(api.getSelectedIndices()).toEqual([])
    expect(api.getSelectedIndex()).toBe(0)
    expect(api.getProperty('selectedIndex')).toBe(0)
    expect(wrapper.emitted('rowSelectionChange')?.at(-1)?.[0]).toMatchObject({ rowIndex: 0, rowContext: null, rowIndices: [], selectAll: true })
    wrapper.unmount()
  })

  it('selects the full bound row range, including rows not currently loaded', async () => {
    const loadedContext = { getObject: () => rows[0] }
    const binding = {
      getLength: () => 4,
      getContexts: (start = 0) => start === 0 ? [loadedContext] : [],
    }
    const wrapper = mount(Ui5GridTable, {
      props: { binding: binding as never, selectionMode: 'MultiToggle', enableSelectAll: true },
    })
    const api = wrapper.vm as any

    api.selectAll()

    expect(api.getSelectedIndices()).toEqual([0, 1, 2, 3])
    expect(api.getSelectedIndex()).toBe(0)
    expect(wrapper.emitted('selectionChange')?.at(-1)).toEqual([[rows[0]], [0, 1, 2, 3]])
    expect(wrapper.emitted('rowSelectionChange')?.at(-1)?.[0]).toMatchObject({
      rowIndex: 0,
      rowContext: loadedContext,
      rowIndices: [0, 1, 2, 3],
      selectAll: true,
      userInteraction: false,
    })

    const headerSelector = wrapper.get('.ui5-grid-table-select-all')
    await headerSelector.trigger('click')
    expect(api.getSelectedIndices()).toEqual([])
    expect(wrapper.emitted('rowSelectionChange')?.at(-1)?.[0]).toMatchObject({
      rowIndices: [0, 1, 2, 3],
      selectAll: false,
      userInteraction: true,
    })
    await headerSelector.trigger('click')
    expect(api.getSelectedIndices()).toEqual([0, 1, 2, 3])
    expect(wrapper.emitted('rowSelectionChange')?.at(-1)?.[0]).toMatchObject({
      rowIndices: [0, 1, 2, 3],
      selectAll: true,
      userInteraction: true,
    })
    wrapper.unmount()
  })

  it('supports Vue row and column aggregation methods and returns table binding contexts', async () => {
    const wrapper = mount(Ui5GridTable, { props: { id: 'rows-api-table', rows: [...rows], selectionMode: 'None' } })
    const api = wrapper.vm as any
    api.addColumn({ property: 'Name', label: 'Product', sortProperty: 'Name' })
    await nextTick()

    expect(wrapper.findAll('.ui5-grid-table-scroll [role="gridcell"]').map(cell => cell.text())).toEqual(['Notebook Basic 15', 'Notebook Basic 17'])
    expect(api.getAggregation('rows')).toHaveLength(api.getVisibleRowCount())
    expect(api.getDataRows()).toHaveLength(2)
    expect(api.getColumns().map((column: { property: string }) => column.property)).toEqual(['Name'])
    expect(api.getColumn(0)?.property).toBe('Name')
    expect(api.indexOfColumn('Name')).toBe(0)
    const firstVisibleRow = api.getRows()[0]
    expect(api.getRow(0)).toBe(firstVisibleRow)
    expect(firstVisibleRow.getIndex()).toBe(0)
    expect(firstVisibleRow.getBindingContext()?.getObject()).toMatchObject({ ProductId: 'HT-1000' })
    expect(firstVisibleRow.getCells()).toHaveLength(1)
    expect(firstVisibleRow.getDomRef()).toBeInstanceOf(HTMLTableRowElement)
    expect(firstVisibleRow.getId()).toBe('rows-api-table-rows-row0')
    expect(firstVisibleRow.getDomRef()?.id).toBe(firstVisibleRow.getId())
    expect(firstVisibleRow.getTable().getId()).toBe(api.getId())
    expect(api.indexOfRow(firstVisibleRow)).toBe(0)
    expect(api.indexOfRow(api.getRow(1))).toBe(1)
    expect(api.getRow(2).getIndex()).toBe(2)
    expect(api.getRow(2).getDomRef()).toBeInstanceOf(HTMLTableRowElement)
    expect(api.getDataRow(0)).toMatchObject({ ProductId: 'HT-1000' })
    expect(api.indexOfDataRow(api.getDataRow(1))).toBe(1)
    expect(api.getCellControl(0, 0)).toBeInstanceOf(HTMLElement)
    expect(api.getContextByIndex(0).getProperty('Name')).toBe('Notebook Basic 15')
    expect(api.getContextByIndex(-1)).toBeNull()
    expect(api.getContextByIndex(3)).toBeNull()
    expect(api.exportData().data).toContain('"Notebook Basic 15"')
    expect(api.getBinding('rows').getLength()).toBe(2)

    api.removeColumn('Name')
    await nextTick()
    expect(api.getColumns()).toHaveLength(0)
    expect(api.getAggregation('rows')).toHaveLength(api.getVisibleRowCount())
    expect(api.getDataRows()).toHaveLength(2)
    const removedViewportRow = api.getRow(api.getVisibleRowCount() - 1)
    api.setVisibleRowCount(1)
    await nextTick()
    expect(removedViewportRow.getIndex()).toBe(-1)
    expect(removedViewportRow.getTable()).toBeNull()
  })

  it('keeps the rows aggregation table-managed like OpenUI5', async () => {
    const sourceRows = [...rows]
    const wrapper = mount(Ui5GridTable, { props: { rows: sourceRows, selectionMode: 'None' } })
    const api = wrapper.vm as any
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})

    try {
      expect(api.addRow({ ProductId: 'NEW' }).getId()).toBe(api.getId())
      expect(api.insertRow({ ProductId: 'NEW' }, 0).getId()).toBe(api.getId())
      expect(api.removeRow(0)).toBeNull()
      expect(api.removeAllRows()).toEqual([])
      expect(api.destroyRows().getId()).toBe(api.getId())
      expect(() => api.setAggregation('rows', [{ ProductId: 'REPLACEMENT' }])).toThrow(`Aggregation 'rows' of Element sap.ui.table.Table#${api.getId()} used with wrong cardinality (declared as 0..n)`)
      expect(api.insertAggregation('rows', { ProductId: 'NEW' }, 0).getId()).toBe(api.getId())
      expect(api.removeAggregation('rows', 0)).toBeNull()
      expect(api.removeAllAggregation('rows')).toEqual([])
      expect(api.destroyAggregation('rows').getId()).toBe(api.getId())
      await nextTick()

      expect(api.getRows().filter((row: { getBindingContext: () => { getObject: () => unknown } | null }) => row.getBindingContext()).map((row: { getBindingContext: () => { getObject: () => unknown } | null }) => row.getBindingContext()?.getObject())).toEqual(sourceRows)
      expect(api.getDataRows()).toEqual(sourceRows)
      expect(wrapper.emitted('update:rows')).toBeUndefined()
      expect(error.mock.calls.map(([message]) => message)).toEqual([
        'The control manages the rows aggregation. The method "addRow" cannot be used programmatically!',
        'The control manages the rows aggregation. The method "insertRow" cannot be used programmatically!',
        'The control manages the rows aggregation. The method "removeRow" cannot be used programmatically!',
        'The control manages the rows aggregation. The method "removeAllRows" cannot be used programmatically!',
        'The control manages the rows aggregation. The method "destroyRows" cannot be used programmatically!',
        'The control manages the rows aggregation. The method "insertRow" cannot be used programmatically!',
        'The control manages the rows aggregation. The method "removeRow" cannot be used programmatically!',
        'The control manages the rows aggregation. The method "removeAllRows" cannot be used programmatically!',
        'The control manages the rows aggregation. The method "removeAllRows" cannot be used programmatically!',
      ])
    }
    finally {
      error.mockRestore()
      wrapper.unmount()
    }
  })

  it('exposes row window and title aggregation setters using Vue update events', async () => {
    const wrapper = mount(Ui5GridTable, { props: { rows, visibleRowCount: 2, selectionMode: 'None' } })
    const api = wrapper.vm as any
    api.setVisibleRowCount(1)
    api.setTitle('Inventory')
    api.setFooter('2 items')
    await nextTick()

    expect(wrapper.findAll('.sapUiTableCtrl tbody > .sapUiTableContentRow')).toHaveLength(1)
    expect(wrapper.get('.sapUiTableHdrTitle').text()).toBe('Inventory')
    expect(wrapper.get('.sapUiTableFtr').text()).toBe('2 items')
    expect(wrapper.emitted('update:visibleRowCount')?.[0]).toEqual([1])
    expect(api.getVisibleRowCount()).toBe(1)
    expect(api.getAggregation('footer')).toBe('2 items')

    const rowActions = () => h('button', 'Open')
    const rowSettings = () => ({ class: 'important-row', highlight: 'Success' })
    api.setAggregation('rowActionTemplate', rowActions)
    api.setAggregation('rowSettingsTemplate', rowSettings)
    expect(api.getRowActionTemplate()).toBe(rowActions)
    expect(api.getRowSettingsTemplate()).toBe(rowSettings)
    expect(api.getAggregation('rowActionTemplate')).toBe(rowActions)
    expect(api.getAggregation('rowSettingsTemplate')).toBe(rowSettings)
  })

  it('renders RowSettings highlight indicators and reserves the SAP highlight gutter', async () => {
    const rowSettingsTemplate = ({ row }: { row: Record<string, unknown> }) => ({ highlight: String(row.Highlight) })
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows: [{ ProductId: 'P1', Highlight: 'Success' }, { ProductId: 'P2', Highlight: 'None' }],
        selectionMode: 'MultiToggle',
        rowSettingsTemplate,
      },
    })
    const root = wrapper.get('.sapUiTable')
    const selector = root.get('.ui5-grid-table-row-header')
    const selectorWidth = () => Number.parseFloat((root.element as HTMLElement).style.getPropertyValue('--ui5-vue-table-selector-width'))
    const plainWrapper = mount(Ui5GridTable, { props: { rows: [{ ProductId: 'P1' }], selectionMode: 'MultiToggle' } })
    const plainSelectorWidth = Number.parseFloat((plainWrapper.get('.sapUiTable').element as HTMLElement).style.getPropertyValue('--ui5-vue-table-selector-width'))

    expect(root.classes()).toContain('sapUiTableRowHighlights')
    expect(selector.element.classList.contains('sapUiTableRowHdrScr')).toBe(true)
    expect(selectorWidth()).toBeGreaterThan(0)
    expect(selectorWidth() - plainSelectorWidth).toBe(7)
    expect(selector.find('.sapUiTableRowHighlightSuccess').exists()).toBe(true)
    expect(selector.find('.sapUiTableRowHighlightNone').exists()).toBe(true)
    expect(selector.findAll('.sapUiTableRowHighlight')).toHaveLength(2)
  })

  it('renders RowSettings highlights without enabling row selection', () => {
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows: [{ ProductId: 'P1', Highlight: 'Information' }],
        selectionMode: 'None',
        rowSettingsTemplate: ({ row }: { row: Record<string, unknown> }) => ({ highlight: String(row.Highlight) }),
      },
    })
    const root = wrapper.get('.sapUiTable')
    const selectorWidth = Number.parseFloat((root.element as HTMLElement).style.getPropertyValue('--ui5-vue-table-selector-width'))

    expect(root.classes()).toContain('sapUiTableRowHighlights')
    expect(selectorWidth).toBe(7)
    expect(root.find('.sapUiTableRowHighlightInformation').exists()).toBe(true)
    expect(root.get('.sapUiTableRowSelectionCell').attributes('tabindex')).toBe('-1')
    expect(root.find('.ui5-grid-table-select-all').exists()).toBe(false)
  })

  it('exposes RowSettings highlight text and navigated state to assistive technology', () => {
    const wrapper = mount(Ui5GridTable, {
      props: {
        id: 'row-settings-grid',
        rows: [
          { ProductId: 'P1', Highlight: 'Error', HighlightText: 'Requires review', Navigated: true },
          { ProductId: 'P2', Highlight: 'Success', Navigated: false },
        ],
        columnDefinitions: [{ property: 'ProductId', label: 'Product Id' }],
        selectionMode: 'MultiToggle',
        rowSettingsTemplate: ({ row }: { row: Record<string, unknown> }) => ({
          highlight: String(row.Highlight),
          ...(row.HighlightText ? { highlightText: String(row.HighlightText) } : {}),
          navigated: Boolean(row.Navigated),
        }),
      },
    })
    const root = wrapper.get('.sapUiTable')
    const firstRow = root.get('tr.sapUiTableContentRow[data-ui5-row-index="0"]')
    const firstCell = firstRow.get('.sapUiTableDataCell')
    const describedBy = firstCell.attributes('aria-describedby')?.split(' ') ?? []

    expect(root.classes()).toContain('sapUiTableRowNavIndicator')
    expect(firstRow.attributes('aria-current')).toBe('true')
    expect(root.get('#row-settings-grid-row-0-highlighttext').text()).toBe('Requires review')
    expect(root.get('#row-settings-grid-rownavigatedtext').text()).toBe('Navigated')
    expect(describedBy).toContain('row-settings-grid-row-0-highlighttext')
    expect(describedBy).toContain('row-settings-grid-rownavigatedtext')
    expect(root.get('tr.sapUiTableContentRow[data-ui5-row-index="0"] .sapUiTableRowNavigated').element.parentElement?.getAttribute('data-ui5-row-index')).toBe('0')
    expect(root.find('.sapUiTableRowActionCell').exists()).toBe(false)
    expect(root.find('tr.sapUiTableContentRow[data-ui5-row-index="1"]').attributes('aria-current')).toBeUndefined()
  })

  it('supports the inherited tooltip aggregation without rendering a browser title', async () => {
    const wrapper = mount(Ui5GridTable, { props: { rows: [], selectionMode: 'None' } })
    const api = wrapper.vm as any
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    api.setAggregation('tooltip', 'Table hint')
    await nextTick()

    expect(warn).toHaveBeenCalledWith('The aggregation tooltip is not supported for sap.ui.table.Table')
    expect(api.getTooltip()).toBe('Table hint')
    expect(api.getAggregation('tooltip')).toBe('Table hint')
    expect(api.getTooltip_AsString()).toBe('Table hint')
    expect(api.getTooltip_Text()).toBe('Table hint')
    expect(api.getInterface().getId()).toBe(api.getId())
    expect(api.getAggregation('missingAggregation')).toBeNull()
    const missingAggregationError = `Aggregation "missingAggregation" does not exist in Element sap.ui.table.Table#${api.getId()}`
    expect(() => api.setAggregation('missingAggregation', null)).toThrow(missingAggregationError)
    expect(() => api.addAggregation('missingAggregation', {})).toThrow(missingAggregationError)
    expect(() => api.insertAggregation('missingAggregation', {}, 0)).toThrow(missingAggregationError)
    expect(api.addAggregation('missingAggregation', null).getId()).toBe(api.getId())
    expect(api.insertAggregation('missingAggregation', null, 0).getId()).toBe(api.getId())
    expect(api.removeAggregation('missingAggregation', 0)).toBeNull()
    expect(api.removeAllAggregation('missingAggregation')).toEqual([])
    expect(api.destroyAggregation('missingAggregation').getId()).toBe(api.getId())
    expect(() => api.setAggregation('rows', [])).toThrow(`Aggregation 'rows' of Element sap.ui.table.Table#${api.getId()} used with wrong cardinality (declared as 0..n)`)
    expect(() => api.addAggregation('layoutData', {})).toThrow(`Aggregation 'layoutData' of Element sap.ui.table.Table#${api.getId()} used with wrong cardinality (declared as 0..1)`)
    expect(() => api.insertAggregation('title', {}, 0)).toThrow(`Aggregation 'title' of Element sap.ui.table.Table#${api.getId()} used with wrong cardinality (declared as 0..1)`)
    for (const name of ['title', 'footer', 'noData', 'contextMenu', 'rowMode', 'groupBy'])
      expect(() => api.getProperty(name)).toThrow(`Property "${name}" does not exist in Element sap.ui.table.Table#`)
    expect(() => api.getProperty('tooltip')).toThrow('Property "tooltip" does not exist in Element sap.ui.table.Table#')
    expect(() => api.getProperty('missingProperty')).toThrow('Property "missingProperty" does not exist in Element sap.ui.table.Table#')
    expect(wrapper.attributes('title')).toBeUndefined()

    expect(api.removeAggregation('tooltip')).toBeNull()
    expect(api.getTooltip()).toBe('Table hint')
    warn.mockClear()
    api.setTooltip('Another hint')
    expect(warn).toHaveBeenCalledOnce()
    expect(warn).toHaveBeenCalledWith('The aggregation tooltip is not supported for sap.ui.table.Table')
    api.destroyAggregation('tooltip')
    expect(api.getTooltip()).toBeNull()
    expect(api.destroyTooltip().getTooltip()).toBeNull()

    wrapper.unmount()
    warn.mockRestore()
  })

  it('warns when the unsupported tooltip aggregation is supplied or changed as a prop', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(Ui5GridTable, { props: { rows: [], tooltip: 'Initial hint' } })

    expect(warn).toHaveBeenCalledOnce()
    expect((wrapper.vm as any).getTooltip()).toBe('Initial hint')
    await wrapper.setProps({ tooltip: 'Updated hint' })

    expect(warn).toHaveBeenCalledTimes(2)
    expect((wrapper.vm as any).getTooltip()).toBe('Updated hint')

    wrapper.unmount()
    warn.mockRestore()
  })

  it('supports the inherited Element prop getter and setter', () => {
    const wrapper = mount(Ui5GridTable, { props: { rows: [], width: 'auto' } })
    const api = wrapper.vm as any

    expect(api.prop('width')).toBe('auto')
    api.prop('width', '480px')
    expect(api.getWidth()).toBe('480px')
    expect(api.prop('unknownSetting')).toBeUndefined()

    wrapper.unmount()
  })

  it('supports tooltip controls and destroys them with the table', () => {
    const setParent = vi.fn()
    const destroy = vi.fn()
    const tooltip = { getText: () => 'Control tooltip', setParent, destroy }
    const wrapper = mount(Ui5GridTable, { props: { rows: [], tooltip } })
    const api = wrapper.vm as any

    expect(wrapper.attributes('title')).toBeUndefined()
    expect(api.getAggregation('tooltip')).toBe(tooltip)
    expect(setParent).toHaveBeenCalledWith(expect.objectContaining({ getId: expect.any(Function) }))
    expect(setParent.mock.lastCall?.[0].getId()).toBe(api.getId())
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(api.getTooltip_Text()).toBe('Control tooltip')

    wrapper.unmount()
    expect(setParent).toHaveBeenLastCalledWith(null)
    expect(destroy).toHaveBeenCalledOnce()
  })

  it('covers inherited plugin and drag-drop aggregation APIs and control-valued slots', async () => {
    const wrapper = mount(Ui5GridTable, { props: { rows: [], selectionMode: 'None' } })
    const api = wrapper.vm as any
    expect(api.getTitle()).toBeNull()
    expect(api.getFooter()).toBeNull()
    expect(api.getAggregation('title')).toBeNull()
    expect(api.getAggregation('footer')).toBeNull()
    const firstPlugin = { type: 'sap.ui.table.plugins.SelectionPlugin', id: 'first' }
    const secondPlugin = { type: 'sap.ui.table.plugins.SelectionPlugin', id: 'second' }

    api.addPlugin(firstPlugin)
    api.insertPlugin(secondPlugin, 0)
    expect(api.getPlugins()).toEqual([secondPlugin, firstPlugin])
    expect(api.indexOfPlugin(secondPlugin)).toBe(0)
    expect(api.getPlugin('sap.ui.table.plugins.SelectionPlugin')).toBe(secondPlugin)
    expect(api.removeAggregation('plugin', firstPlugin)).toBe(firstPlugin)
    expect(api.getAggregation('plugins')).toEqual([secondPlugin])
    expect(api.removeAllPlugins()).toEqual([secondPlugin])
    api.addPlugin(secondPlugin)
    api.destroyPlugins()
    expect(api.getPlugins()).toEqual([])

    const firstConfig = { id: 'first-drop' }
    const secondConfig = { id: 'second-drop' }
    api.addAggregation('dragDropConfig', firstConfig)
    api.insertAggregation('dragDropConfig', secondConfig, 0)
    expect(api.getDragDropConfig()).toEqual([secondConfig, firstConfig])
    expect(api.removeAggregation('dragDropConfig', firstConfig)).toBe(firstConfig)
    expect(api.removeAllAggregation('dragDropConfig')).toEqual([secondConfig])

    const title = h('strong', { class: 'api-title' }, 'Stock overview')
    const toolbar = h('button', { class: 'api-toolbar-action' }, 'Refresh')
    const extension = h('span', { class: 'api-extension' }, 'Extra filters')
    const footer = h('span', { class: 'api-footer' }, 'Totals')
    api.setAggregation('title', title)
    api.setAggregation('toolbar', toolbar)
    api.addAggregation('extension', extension)
    api.setAggregation('footer', footer)
    api.setGroupHeaderRowContextMenu({ id: 'group-menu' })
    api.addAriaLabelledBy('grid-description')
    await nextTick()

    expect(wrapper.get('.api-title').text()).toBe('Stock overview')
    expect(wrapper.get('.api-toolbar-action').text()).toBe('Refresh')
    expect(wrapper.get('.api-extension').text()).toBe('Extra filters')
    expect(wrapper.get('.api-footer').text()).toBe('Totals')
    expect(api.getTitle()).toBe(title)
    expect(api.getGroupHeaderRowContextMenu()).toEqual({ id: 'group-menu' })
    expect(wrapper.attributes('aria-labelledby')).toBe(`grid-description ${api.getId()}-title`)
    expect(api.removeAriaLabelledBy('grid-description')).toBe('grid-description')

    api.destroyAggregation('title')
    api.destroyToolbar()
    api.destroyExtension()
    api.destroyFooter()
    api.destroyGroupHeaderRowContextMenu()
    await nextTick()
    expect(wrapper.find('.api-title').exists()).toBe(false)
    expect(wrapper.find('.api-toolbar-action').exists()).toBe(false)
    expect(wrapper.find('.api-extension').exists()).toBe(false)
    expect(wrapper.find('.api-footer').exists()).toBe(false)
    expect(api.getTitle()).toBeNull()
    expect(api.getFooter()).toBeNull()
    expect(wrapper.emitted('update:title')?.at(-1)).toEqual([null])
    expect(wrapper.emitted('update:footer')?.at(-1)).toEqual([null])
    expect(api.getGroupHeaderRowContextMenu()).toBeNull()
  })

  it('suppresses repeat writes to unchanged single table aggregations', () => {
    const wrapper = mount(Ui5GridTable)
    const api = wrapper.vm as any
    const rowActionTemplate = vi.fn(() => null)
    const rowSettingsTemplate = vi.fn(() => ({}))

    api.setTitle('Title').setTitle('Title')
    api.setFooter('Footer').setFooter('Footer')
    api.setToolbar('Toolbar').setToolbar('Toolbar')
    api.setNoData('No data').setNoData('No data')
    api.setCreationRow('Creation row').setCreationRow('Creation row')
    api.setRowActionTemplate(rowActionTemplate).setRowActionTemplate(rowActionTemplate)
    api.setRowSettingsTemplate(rowSettingsTemplate).setRowSettingsTemplate(rowSettingsTemplate)

    for (const [name, value] of [
      ['title', 'Title'],
      ['footer', 'Footer'],
      ['toolbar', 'Toolbar'],
      ['noData', 'No data'],
      ['creationRow', 'Creation row'],
      ['rowActionTemplate', rowActionTemplate],
      ['rowSettingsTemplate', rowSettingsTemplate],
    ] as const) {
      expect(wrapper.emitted(`update:${name}`)).toEqual([[value]])
    }
    wrapper.unmount()
  })

  it('sets plugin parents, inherits table models, and destroys owned plugins with the aggregation', async () => {
    const wrapper = mount(Ui5GridTable, { props: { rows: [] } })
    const api = wrapper.vm as any
    const model = { getProperty: vi.fn() }
    const bindingContext = { getProperty: vi.fn() }
    const setParent = vi.fn()
    const setModel = vi.fn()
    const setBindingContext = vi.fn()
    const destroy = vi.fn()
    const plugin = {
      type: 'sap.ui.table.plugins.SelectionPlugin',
      setParent,
      setModel,
      setBindingContext,
      destroy,
    }

    api.setModel(model)
    api.setBindingContext(bindingContext)
    api.addPlugin(plugin)

    const parent = setParent.mock.calls.at(-1)?.[0] as { toString: () => string }
    expect(parent.toString()).toBe(api.toString())
    expect(setModel).toHaveBeenCalledWith(model, '')
    expect(setBindingContext).toHaveBeenCalledWith(bindingContext, '')
    const replacementModel = { getProperty: vi.fn() }
    const replacementContext = { getProperty: vi.fn() }
    api.setModel(replacementModel)
    api.setBindingContext(replacementContext)
    expect(setModel).toHaveBeenLastCalledWith(replacementModel, undefined)
    expect(setBindingContext).toHaveBeenLastCalledWith(replacementContext, undefined)
    expect(destroy).not.toHaveBeenCalled()

    api.removePlugin(plugin)
    expect(setParent).toHaveBeenLastCalledWith(null)
    api.addPlugin(plugin)
    api.destroyPlugins()
    expect(setParent).toHaveBeenLastCalledWith(null)
    expect(destroy).toHaveBeenCalledOnce()
    expect(api.getPlugins()).toEqual([])

    const propPluginParent = vi.fn()
    const propPlugin = { type: 'sap.ui.table.plugins.SelectionPlugin', setParent: propPluginParent }
    await wrapper.setProps({ plugins: [propPlugin] })
    expect(propPluginParent.mock.calls.at(-1)?.[0]).toMatchObject({ toString: expect.any(Function) })
    await wrapper.setProps({ plugins: [] })
    expect(propPluginParent).toHaveBeenLastCalledWith(null)

    const destroyedOnUnmount = vi.fn()
    const unmountedPlugin = {
      type: 'sap.ui.table.plugins.SelectionPlugin',
      setParent: vi.fn(),
      destroy: destroyedOnUnmount,
    }
    api.addPlugin(unmountedPlugin)
    wrapper.unmount()
    expect(unmountedPlugin.setParent).toHaveBeenLastCalledWith(null)
    expect(destroyedOnUnmount).toHaveBeenCalledOnce()
  })

  it('exposes SAP Table metadata and inherited element string identity', () => {
    const wrapper = mount(Ui5GridTable, { props: { id: 'metadata-table' } })
    const api = wrapper.vm as unknown as { getMetadata: () => typeof ui5GridTableMetadata, toString: () => string, isA: (type: string | string[]) => boolean }
    const metadata = api.getMetadata()
    const missingPublicMethods = metadata.getPublicMethods().filter(name => typeof (api as unknown as Record<string, unknown>)[name] !== 'function')

    expect(missingPublicMethods).toEqual([])
    expect(metadata).toBe(ui5GridTableMetadata)
    expect(metadata.getName()).toBe('sap.ui.table.Table')
    expect(metadata.getLibraryName()).toBe('sap.ui.table')
    expect(metadata.getDefaultAggregationName()).toBe('columns')
    expect(metadata.hasProperty('selectionMode')).toBe(true)
    expect(metadata.getPropertyDefaults()).toMatchObject({ width: 'auto', selectionMode: 'MultiToggle', firstVisibleRow: 0, enableSelectAll: true })
    expect(metadata.getProperty('rowHeight')?.deprecatedSince).toBe('1.119')
    expect(metadata.getProperty('enableGrouping')?.deprecatedSince).toBe('1.118')
    expect(metadata.getProperty('showColumnVisibilityMenu')?.group).toBe('Appearance')
    expect(metadata.getProperty('visibleRowCountMode')).toMatchObject({ since: '1.9.2', deprecatedSince: '1.119' })
    expect(metadata.getProperty('fixedBottomRowCount')).toMatchObject({ since: '1.18.7', deprecatedSince: '1.119' })
    expect(metadata.getProperty('enableColumnFreeze')?.since).toBe('1.21.0')
    expect(metadata.getProperty('enableCellFilter')?.since).toBe('1.21.0')
    expect(metadata.getProperty('showOverlay')?.since).toBe('1.21.2')
    expect(metadata.getProperty('enableSelectAll')?.since).toBe('1.23.0')
    expect(metadata.getProperty('enableCustomFilter')?.since).toBe('1.23.0')
    expect(metadata.getProperty('enableBusyIndicator')?.since).toBe('1.27.0')
    expect(metadata.getProperty('rowActionCount')?.since).toBe('1.45.0')
    expect(metadata.getAggregation('rowMode')?.since).toBe('1.119')
    expect(metadata.getAggregation('contextMenu')?.since).toBe('1.54')
    expect(metadata.getAggregation('plugins')).toMatchObject({ since: '1.64', deprecatedSince: '1.120' })
    expect(metadata.getAllPrivateAggregations()._messageStrip?.since).toBe('1.73')
    expect(metadata.getAllPrivateAggregations()._hiddenDependents?.since).toBe('1.75')
    expect(metadata.hasAggregation('rowMode')).toBe(true)
    expect(metadata.hasAggregation('rows')).toBe(true)
    expect(metadata.hasAggregation('creationRow')).toBe(false)
    expect(metadata.getAllPrivateAggregations()).toHaveProperty('creationRow')
    expect(metadata.hasAssociation('groupBy')).toBe(true)
    expect(metadata.hasEvent('rowSelectionChange')).toBe(true)
    expect(metadata.getEvent('columnResize')?.parameters).toMatchObject({ width: { type: 'sap.ui.core.CSSSize' } })
    expect(api.isA(['sap.ui.table.Table', 'sap.ui.core.Control'])).toBe(true)
    expect(api.toString()).toBe('Element sap.ui.table.Table#metadata-table')
  })

  it('returns OpenUI5-resolved defaults from every public Table property getter', () => {
    const wrapper = mount(Ui5GridTable)
    const api = wrapper.vm as unknown as Record<string, unknown>
    const defaults = ui5GridTableMetadata.getPropertyDefaults()

    for (const name of Object.keys(ui5GridTableMetadata.getAllProperties())) {
      const suffix = name[0]!.toUpperCase() + name.slice(1)
      const getter = api[`get${suffix}`]
      expect(typeof getter, `get${suffix} exists`).toBe('function')
      expect((getter as () => unknown).call(api), `get${suffix} default`).toEqual(defaults[name])
      expect((api.getProperty as (property: string) => unknown)(name), `getProperty(${name}) default`).toEqual(defaults[name])
    }

    wrapper.unmount()
  })

  it('resets every visible Table property to its OpenUI5 default when set to null', () => {
    const wrapper = mount(Ui5GridTable)
    const api = wrapper.vm as any
    const defaults = ui5GridTableMetadata.getPropertyDefaults()
    const properties = Object.values(ui5GridTableMetadata.getAllProperties())
      .filter(property => property.visibility !== 'hidden')

    for (const property of properties) {
      api.setProperty(property.name, null)
      expect(api.getProperty(property.name), property.name).toEqual(defaults[property.name])
    }

    wrapper.unmount()
  })

  it('resolves null property writes to OpenUI5 defaults and rejects aggregation names', () => {
    const wrapper = mount(Ui5GridTable)
    const api = wrapper.vm as any

    expect(api.setProperty('visibleRowCount', null).getVisibleRowCount()).toBe(10)
    expect(api.getProperty('visibleRowCount')).toBe(10)
    expect(api.setProperty('fixedColumnCount', null).getFixedColumnCount()).toBe(0)
    expect(api.setVisibleRowCount(null).getVisibleRowCount()).toBe(10)
    expect(api.setVisibleRowCount(7).setVisibleRowCount(undefined).getVisibleRowCount()).toBe(10)
    expect(api.setFixedColumnCount(null).getFixedColumnCount()).toBe(0)
    expect(api.setSelectionMode(null).getSelectionMode()).toBe('MultiToggle')
    expect(api.getProperty('rowHeight')).toBe(0)
    expect(() => api.setProperty('title', 'Header')).toThrow('Property "title" does not exist')
    expect(() => api.setProperty('rowMode', 'Fixed')).toThrow('Property "rowMode" does not exist')

    api.setAggregation('title', 'Header')
    api.setAggregation('rowMode', 'Fixed')
    expect(api.getTitle()).toBe('Header')
    expect(api.getRowMode()).toBe('Fixed')
    wrapper.unmount()
  })

  it('supports inherited multiple-association APIs with OpenUI5 copy and removal semantics', () => {
    const wrapper = mount(Ui5GridTable)
    const api = wrapper.vm as any

    expect(api.getAssociation('ariaLabelledBy')).toBeNull()
    expect(api.getAssociation('ariaLabelledBy', [])).toEqual([])
    api.addAssociation('ariaLabelledBy', 'grid-caption', true)
      .addAssociation('ariaLabelledBy', { getId: () => 'grid-caption' }, true)
    const associationCopy = api.getAssociation('ariaLabelledBy')
    expect(associationCopy).toEqual(['grid-caption', 'grid-caption'])
    associationCopy.pop()
    expect(api.getAssociation('ariaLabelledBy')).toEqual(['grid-caption', 'grid-caption'])
    expect(api.removeAssociation('ariaLabelledBy', 'grid-caption', true)).toBe('grid-caption')
    expect(api.removeAssociation('ariaLabelledBy', 0, true)).toBe('grid-caption')
    expect(api.removeAssociation('ariaLabelledBy', 'missing', true)).toBeNull()
    expect(api.removeAllAssociation('ariaLabelledBy', true)).toEqual([])

    wrapper.unmount()
  })

  it('binds the rows aggregation through the ManagedObject aggregation API', async () => {
    const model = new JsonModel({ ProductCollection: [{ ProductId: '1', Name: 'First' }, { ProductId: '2', Name: 'Second' }] })
    const wrapper = mount(Ui5GridTable)
    const api = wrapper.vm as any
    api.setModel(model)

    expect(api.bindAggregation('rows', { path: '/ProductCollection' }).getId()).toBe(api.getId())
    const binding = api.getBinding('rows')
    expect(api.getBinding()).toBe(binding)
    expect(api.getBinding(null)).toBe(binding)
    expect(binding).toBeDefined()
    const bindingInfo = api.getBindingInfo('rows')
    expect(bindingInfo.path).toBe('/ProductCollection')
    expect(bindingInfo.binding).toBe(binding)
    await nextTick()
    expect(api.getDataRows().map((row: Record<string, unknown>) => row.ProductId)).toEqual(['1', '2'])

    model.setProperty('/ProductCollection/1/Name', 'Updated')
    await nextTick()
    expect(api.getDataRows()[1]?.Name).toBe('Updated')

    api.unbindAggregation('rows')
    expect(api.getBindingInfo('rows')).toBeUndefined()
    expect(api.getDataRows()).toEqual([])
    expect(binding.destroyed).toBe(true)
    wrapper.unmount()
  })

  it.each([
    ['OData V2', createODataV2Model],
    ['OData V4', createODataV4Model],
  ])('passes list parameters to the %s model when binding rows', (_protocol, createModel) => {
    const model = createModel({
      serviceUrl: 'https://example.test/odata',
      fetch: vi.fn(),
    } as never)
    const bindList = vi.spyOn(model, 'bindList')
    const wrapper = mount(Ui5GridTable)
    const api = wrapper.vm as any
    api.setModel(model)

    api.bindAggregation('rows', { path: '/Products', parameters: { pageSize: 7 } })

    expect(bindList).toHaveBeenCalledWith('/Products', { pageSize: 7 })
    expect(api.getBinding('rows').parameters).toMatchObject({ pageSize: 7 })

    api.unbindAggregation('rows')
    api.setBindingContext(model.createContext('/Parents(1)', { ID: 1 }))
    api.bindAggregation('rows', { path: 'Items', parameters: { pageSize: 3 } })
    expect(bindList).toHaveBeenLastCalledWith('/Parents(1)/Items', { pageSize: 3 })
    wrapper.unmount()
  })

  it('binds column aggregation contexts and detaches the binding on unbind', async () => {
    const first = { property: 'ProductId', label: 'Product' }
    const second = { property: 'Name', label: 'Name' }
    let contexts = [first, second].map(value => ({ getObject: () => value }))
    let changeHandler: (() => void) | undefined
    const binding = {
      getLength: () => contexts.length,
      getContexts: (start = 0, length = contexts.length) => contexts.slice(start, start + length),
      attachChange: vi.fn((handler: () => void) => { changeHandler = handler }),
      detachChange: vi.fn((handler: () => void) => {
        if (handler === changeHandler)
          changeHandler = undefined
      }),
    }
    const wrapper = mount(Ui5GridTable)
    const api = wrapper.vm as any

    api.bindColumns(binding)
    expect(api.getBinding('columns')).toBe(binding)
    expect(api.getColumns().map((column: { property: string }) => column.property)).toEqual(['ProductId', 'Name'])

    const third = { property: 'Category', label: 'Category' }
    contexts = [...contexts, { getObject: () => third }]
    changeHandler?.()
    await nextTick()
    expect(api.getColumns().map((column: { property: string }) => column.property)).toEqual(['ProductId', 'Name', 'Category'])

    api.unbindColumns()
    expect(api.getBinding('columns')).toBeUndefined()
    expect(api.getColumns()).toEqual([])
    expect(binding.detachChange).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('refreshes rows when a non-reactive external row binding fires change', async () => {
    let contexts: Array<{ getObject: () => Record<string, unknown> }> = [
      new ODataContext('/Products(HT-1000)', { ProductId: 'HT-1000' }),
    ]
    let changeHandler: (() => void) | undefined
    const binding = {
      getLength: () => contexts.length,
      getContexts: (start = 0, length = contexts.length) => contexts.slice(start, start + length),
      attachChange: (handler: () => void) => { changeHandler = handler },
      detachChange: (handler: () => void) => {
        if (changeHandler === handler)
          changeHandler = undefined
      },
    }
    const wrapper = mount(Ui5GridTable, {
      props: { binding: binding as never, selectionMode: 'Single', visibleRowCount: 1 },
      slots: { default: () => h(Ui5TableColumn, { property: 'ProductId', label: 'Product' }) },
    })
    const api = wrapper.vm as any

    expect(api.getDataRows().map((row: Record<string, unknown>) => row.ProductId)).toEqual(['HT-1000'])
    api.addSelectionInterval(0, 0)
    contexts = [new ODataContext('/Products(HT-2000)', { ProductId: 'HT-2000' })]
    changeHandler?.()
    await nextTick()

    expect(api.getDataRows().map((row: Record<string, unknown>) => row.ProductId)).toEqual(['HT-2000'])
    expect(api.getSelectedIndices()).toEqual([0])
    wrapper.unmount()
    expect(changeHandler).toBeUndefined()
  })

  it.each([
    {
      label: 'OData V2',
      createModel: (fetcher: typeof fetch) => createODataV2Model({ serviceUrl: 'https://example.test/odata', defaultCountMode: 'None', fetch: fetcher }),
      encode: (items: Array<{ ProductId: string, Name: string }>) => ({ d: { results: items, __count: String(items.length) } }),
    },
    {
      label: 'OData V4',
      createModel: (fetcher: typeof fetch) => createODataV4Model({ serviceUrl: 'https://example.test/odata', fetch: fetcher }),
      encode: (items: Array<{ ProductId: string, Name: string }>) => ({ 'value': items, '@odata.count': items.length }),
    },
  ])('loads and renders table-owned rows from $label', async ({ createModel, encode }) => {
    const requests: URL[] = []
    const model = createModel(async (input: RequestInfo | URL) => {
      requests.push(new URL(input.toString()))
      return new Response(JSON.stringify(encode([
        { ProductId: '1', Name: 'First' },
        { ProductId: '2', Name: 'Second' },
      ])), { headers: { 'content-type': 'application/json' } })
    })
    const wrapper = mount(Ui5GridTable, {
      props: { visibleRowCount: 2, threshold: 0, selectionMode: 'None' },
      slots: { default: () => h(Ui5TableColumn, { property: 'Name', label: 'Name' }) },
    })
    const api = wrapper.vm as any
    api.setModel(model)
    api.bindAggregation('rows', {
      path: '/Products',
      parameters: { pageSize: 2, $filter: 'ProductId ne \'0\'' },
      sorter: { sPath: 'Name', bDescending: true },
      filters: [{ sPath: 'Name', sOperator: 'NE', oValue1: 'Unknown' }],
    })

    await vi.waitFor(() => {
      expect(wrapper.findAll('.ui5-grid-table-scroll [role="gridcell"]').map(cell => cell.text())).toEqual(['First', 'Second'])
    })
    expect(requests[0]?.pathname).toBe('/odata/Products')
    expect(requests[0]?.searchParams.get('$top')).toBe('2')
    expect(requests[0]?.searchParams.get('$orderby')).toBe('Name desc')
    expect(requests[0]?.searchParams.get('$filter')).toContain('ProductId ne \'0\'')
    expect(requests[0]?.searchParams.get('$filter')).toContain('Name ne \'Unknown\'')
    wrapper.unmount()
  })

  it('binds columns through aggregation templates and factories', async () => {
    const model = new JsonModel({ ColumnDefinitions: [{ property: 'ProductId' }, { property: 'Name' }] })
    const wrapper = mount(Ui5GridTable)
    const api = wrapper.vm as any
    const factory = vi.fn((_id: string, context: { getObject: () => Record<string, unknown> }) => ({
      ...context.getObject(),
      label: 'Bound column',
    }))

    api.setModel(model)
    api.bindAggregation('columns', { path: '/ColumnDefinitions', factory })
    await nextTick()
    expect(api.getColumns().map((column: { property: string, label: string }) => [column.property, column.label]))
      .toEqual([['ProductId', 'Bound column'], ['Name', 'Bound column']])
    expect(factory).toHaveBeenCalledWith(expect.stringContaining('column-0'), expect.objectContaining({ getObject: expect.any(Function) }))

    api.unbindAggregation('columns')
    expect(api.getColumns()).toEqual([])
    const setBindingContext = vi.fn()
    const template = {
      clone: vi.fn((id: string) => ({ property: 'TemplateColumn', label: id, setBindingContext })),
    }
    api.bindAggregation('columns', { path: '/ColumnDefinitions' }, template)
    await nextTick()
    expect(template.clone).toHaveBeenCalledTimes(2)
    expect(setBindingContext).toHaveBeenCalledTimes(2)
    expect(api.getColumns().map((column: { property: string }) => column.property)).toEqual(['TemplateColumn', 'TemplateColumn'])
    api.unbindAggregation('columns')
    wrapper.unmount()
  })

  it('implements inherited Element data and customData APIs on the table root', async () => {
    const wrapper = mount(Ui5GridTable, { attrs: { 'data-user-state': 'preserved' } })
    const table = wrapper.vm as any
    const managedData = {
      key: 'managed',
      value: 'kept',
      getKey() { return this.key },
      getValue() { return this.value },
      setParent: vi.fn(),
      destroy: vi.fn(),
    }

    expect(table.data()).toEqual({})
    expect(table.data('missing')).toBeNull()
    const inheritedMethods = ['data', 'getCustomData', 'addCustomData', 'insertCustomData', 'indexOfCustomData', 'removeCustomData', 'removeAllCustomData', 'destroyCustomData', 'getLayoutData', 'setLayoutData', 'destroyLayoutData', 'getFieldHelpDisplay', 'setFieldHelpDisplay', 'indexOfDragDropConfig', 'getIdForLabel', 'getOriginInfo', 'isBusy', 'isFocusable', 'attachFormatError', 'detachFormatError', 'fireFormatError', 'attachModelContextChange', 'detachModelContextChange', 'fireModelContextChange', 'attachParseError', 'detachParseError', 'fireParseError', 'attachValidateFieldGroup', 'detachValidateFieldGroup', 'fireValidateFieldGroup', 'attachValidationError', 'detachValidationError', 'fireValidationError', 'attachValidationSuccess', 'detachValidationSuccess', 'fireValidationSuccess']
    expect(inheritedMethods.filter(name => typeof table[name] !== 'function')).toEqual([])
    const formatError = vi.fn()
    table.attachFormatError(formatError).fireFormatError({ message: 'invalid value' })
    expect(formatError).toHaveBeenCalledOnce()
    expect(table.isBusy()).toBe(table.getBusy())
    table.data({ owner: 'platform', temporary: true })
    table.data('owner', 'team', true)
    await nextTick()
    expect(table.data()).toEqual({ owner: 'team', temporary: true })
    expect(wrapper.element.getAttribute('data-owner')).toBe('team')
    expect(wrapper.element.hasAttribute('data-temporary')).toBe(false)
    expect(wrapper.element.getAttribute('data-user-state')).toBe('preserved')

    table.data('temporary', null)
    table.addCustomData(managedData)
    expect(managedData.setParent.mock.calls[0]?.[0].getMetadata()).toBe(ui5GridTableMetadata)
    expect(table.indexOfCustomData(managedData)).toBe(1)
    expect(table.removeCustomData('managed')).toBe(managedData)
    expect(managedData.setParent.mock.calls.at(-1)?.[0]).toBeNull()

    const layoutData = { setParent: vi.fn(), destroy: vi.fn() }
    const fieldHelpDisplay = { setParent: vi.fn() }
    table.setLayoutData(layoutData).setFieldHelpDisplay(fieldHelpDisplay)
    expect(table.getAggregation('layoutData')).toBe(layoutData)
    expect(table.getAggregation('fieldHelpDisplay')).toBe(fieldHelpDisplay)
    expect(layoutData.setParent.mock.calls.at(-1)?.[0].getMetadata()).toBe(ui5GridTableMetadata)
    const layoutParentCallCount = layoutData.setParent.mock.calls.length
    expect(table.removeAggregation('layoutData', layoutData)).toBeNull()
    expect(layoutData.setParent).toHaveBeenCalledTimes(layoutParentCallCount)
    expect(table.destroyAggregation('layoutData').getId()).toBe(table.getId())
    expect(layoutData.destroy).toHaveBeenCalledOnce()
    table.setFieldHelpDisplay(null)
    expect(layoutData.setParent).toHaveBeenLastCalledWith(null)
    expect(fieldHelpDisplay.setParent).toHaveBeenLastCalledWith(null)

    table.data(null)
    await nextTick()
    expect(table.data()).toEqual({})
    expect(wrapper.element.hasAttribute('data-owner')).toBe(false)
    expect(wrapper.element.getAttribute('data-user-state')).toBe('preserved')
    wrapper.unmount()
  })

  it('implements inherited ManagedObject applySettings and aggregation traversal', () => {
    const wrapper = mount(Ui5GridTable, { props: { id: 'settings-table' } })
    const table = wrapper.vm as any
    const inheritedMethods = ['applySettings', 'findAggregatedObjects', 'findElements', 'addEventDelegate', 'removeEventDelegate', 'attachBrowserEvent', 'detachBrowserEvent', 'allowTextSelection']
    expect(inheritedMethods.filter(name => typeof table[name] !== 'function')).toEqual([])
    const column = { property: 'Name', label: 'Name' }
    const settingsResult = table.applySettings({
      width: '48rem',
      selectionMode: 'None',
      columns: [column],
      ariaLabelledBy: ['table-caption'],
    })

    expect(settingsResult.getMetadata()).toBe(ui5GridTableMetadata)
    expect(table.getWidth()).toBe('48rem')
    expect(table.getSelectionMode()).toBe('None')
    expect(table.getColumns()).toContainEqual(expect.objectContaining({ property: 'Name' }))
    expect(table.getAriaLabelledBy()).toEqual(['table-caption'])
    expect(table.findAggregatedObjects()).toContainEqual(expect.objectContaining({ property: 'Name' }))
    expect(table.findElements(false, (value: unknown) => (value as { property?: string }).property === 'Name')).toEqual(table.getColumns())
    expect(() => table.applySettings({ unexpectedSetting: true })).toThrow('encountered unknown setting \'unexpectedSetting\'')

    const browserListener = { onClick: vi.fn(function (this: unknown) {
      expect(this).toBe(browserListener)
    }) }
    const browserHandler = browserListener.onClick
    table.attachBrowserEvent('click', browserHandler, browserListener)
    wrapper.element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(browserHandler).toHaveBeenCalledOnce()
    table.detachBrowserEvent('click', browserHandler, browserListener)
    wrapper.element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(browserHandler).toHaveBeenCalledOnce()

    const delegateListener = { onkeydown: vi.fn(function (this: unknown) {
      expect(this).toBe(delegateListener)
    }) }
    const delegate = { onkeydown: delegateListener.onkeydown }
    table.addEventDelegate(delegate, delegateListener)
    wrapper.element.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true }))
    expect(delegateListener.onkeydown).toHaveBeenCalledOnce()
    table.removeEventDelegate(delegate)
    wrapper.element.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true }))
    expect(delegateListener.onkeydown).toHaveBeenCalledOnce()
    table.allowTextSelection(false)
    const blockedSelection = new Event('selectstart', { bubbles: true, cancelable: true })
    wrapper.element.dispatchEvent(blockedSelection)
    expect(blockedSelection.defaultPrevented).toBe(true)
    table.allowTextSelection(true)
    const allowedSelection = new Event('selectstart', { bubbles: true, cancelable: true })
    wrapper.element.dispatchEvent(allowedSelection)
    expect(allowedSelection.defaultPrevented).toBe(false)
    wrapper.unmount()
  })

  it('binds table properties through inherited ManagedObject property bindings', async () => {
    const wrapper = mount(Ui5GridTable, { props: { width: 'auto' } })
    const table = wrapper.vm as any
    const model = new JsonModel({ width: '32rem' })
    table.setModel(model).bindProperty('width', '/width')

    expect(table.getWidth()).toBe('32rem')
    expect(table.getBindingPath('width')).toBe('/width')
    expect(table.getBindingInfo('width')).toMatchObject({ path: '/width' })
    expect(table.isBound('width')).toBe(true)
    model.setProperty('/width', '40rem')
    await nextTick()
    expect(table.getWidth()).toBe('40rem')
    table.setWidth('50rem')
    expect(model.getProperty('/width')).toBe('50rem')

    table.unbindProperty('width')
    expect(table.isBound('width')).toBe(false)
    expect(table.getWidth()).toBe('auto')
    expect(() => table.bindProperty('notAProperty', '/value')).toThrow('does not exist')
    wrapper.unmount()
  })

  it('supports the full multiple extension aggregation API', async () => {
    const wrapper = mount(Ui5GridTable)
    const api = wrapper.vm as any
    const filters = h('span', { class: 'extension-filters' }, 'Filters')
    const exportAction = h('button', { class: 'extension-export' }, 'Export')
    const search = h('input', { class: 'extension-search' })

    api.addExtension(filters)
    api.insertExtension(exportAction, 0)
    expect(api.getExtension()).toEqual([exportAction, filters])
    expect(api.indexOfExtension(filters)).toBe(1)
    api.addAggregation('extension', search)
    await nextTick()
    expect(wrapper.get('.extension-export').text()).toBe('Export')
    expect(wrapper.get('.extension-filters').text()).toBe('Filters')
    expect(wrapper.find('.extension-search').exists()).toBe(true)
    expect(api.removeExtension(exportAction)).toBe(exportAction)
    expect(api.removeAllAggregation('extension')).toEqual([filters, search])
    expect(api.getExtension()).toEqual([])
    expect(api.destroyAggregation('extension').getId()).toBe(api.getId())
    wrapper.unmount()
  })

  it('supports inherited Control style class methods on the table root', async () => {
    const wrapper = mount(Ui5GridTable, { props: { id: 'style-class-table' } })
    const api = wrapper.vm as any

    expect(api.addStyleClass('rounded-xl ring-2').getId()).toBe('style-class-table')
    expect(api.hasStyleClass('rounded-xl ring-2')).toBe(true)
    await nextTick()
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['rounded-xl', 'ring-2']))

    expect(api.toggleStyleClass('ring-2 bg-amber-50', false).getId()).toBe('style-class-table')
    expect(api.hasStyleClass('ring-2')).toBe(false)
    expect(api.hasStyleClass('bg-amber-50')).toBe(false)
    expect(api.removeStyleClass('rounded-xl').getId()).toBe('style-class-table')
    await nextTick()
    expect(wrapper.classes()).not.toContain('rounded-xl')
    expect(wrapper.classes()).not.toContain('ring-2')
    expect(wrapper.classes()).not.toContain('bg-amber-50')
  })

  it('runs plugin adapter activation, enable, removal, and unmount lifecycle', async () => {
    const enabled = shallowRef(false)
    const onActivate = vi.fn()
    const onDeactivate = vi.fn()
    const isApplicable = vi.fn((table: { isA: (type: string | string[]) => boolean }) => table.isA(['sap.ui.table.Table', 'sap.m.Table']))
    const plugin = { type: 'test.Plugin', enabled, isApplicable, onActivate, onDeactivate }
    const wrapper = mount(Ui5GridTable, { props: { rows, plugins: [plugin] } })
    const api = wrapper.vm as any

    expect(onActivate).not.toHaveBeenCalled()
    expect(api.isA('sap.ui.table.Table')).toBe(true)
    expect(api.isA(['sap.ui.table.Table', 'sap.m.Table'])).toBe(true)
    expect(api.isA('sap.ui.table.Column')).toBe(false)
    enabled.value = true
    await nextTick()
    expect(isApplicable).toHaveBeenCalledOnce()
    expect(onActivate).toHaveBeenCalledOnce()
    expect(onActivate.mock.calls[0]?.[0]).toMatchObject({
      getBinding: expect.any(Function),
      getColumns: expect.any(Function),
      getRows: expect.any(Function),
    })

    enabled.value = false
    await nextTick()
    expect(onDeactivate).toHaveBeenCalledOnce()

    enabled.value = true
    await nextTick()
    expect(onActivate).toHaveBeenCalledTimes(2)
    api.removePlugin(plugin)
    expect(onDeactivate).toHaveBeenCalledTimes(2)
    wrapper.unmount()
    expect(onDeactivate).toHaveBeenCalledTimes(2)
  })

  it('uses the plugins aggregation selection plugin ahead of dependents and subscribes only to the owner', async () => {
    const createSelectionPlugin = () => {
      let listener: (() => void) | undefined
      return {
        type: 'sap.ui.table.plugins.MultiSelectionPlugin',
        attachSelectionChange: vi.fn((handler: () => void) => { listener = handler }),
        detachSelectionChange: vi.fn((handler: () => void) => {
          if (listener === handler)
            listener = undefined
        }),
        fireSelectionChange: () => listener?.(),
      }
    }
    const aggregationPlugin = createSelectionPlugin()
    const dependentPlugin = createSelectionPlugin()
    const wrapper = mount(Ui5GridTable, { props: { rows, plugins: [aggregationPlugin] } })
    const api = wrapper.vm as any

    api.addDependent(dependentPlugin)
    await nextTick()
    expect(aggregationPlugin.attachSelectionChange).toHaveBeenCalledOnce()
    expect(dependentPlugin.attachSelectionChange).not.toHaveBeenCalled()

    await wrapper.setProps({ plugins: [] })
    expect(aggregationPlugin.detachSelectionChange).toHaveBeenCalledOnce()
    expect(dependentPlugin.attachSelectionChange).toHaveBeenCalledOnce()

    wrapper.unmount()
    expect(dependentPlugin.detachSelectionChange).toHaveBeenCalledOnce()
  })

  it('lets managed UI5 plugins deactivate when GridTable clears their parent on unmount', () => {
    let active = false
    let parent: unknown
    const onActivate = vi.fn()
    const onDeactivate = vi.fn(() => {
      active = false
    })
    const plugin = {
      type: 'test.ManagedPlugin',
      enabled: true,
      isApplicable: () => true,
      isActive: () => active,
      onActivate: vi.fn(() => {
        active = true
        onActivate()
      }),
      onDeactivate,
      setParent(nextParent: unknown) {
        if (active && nextParent !== parent)
          onDeactivate()
        parent = nextParent
        if (nextParent && this.enabled && !active) {
          active = true
          this.onActivate()
        }
        return this
      },
    }
    const wrapper = mount(Ui5GridTable, { props: { rows, plugins: [plugin] } })

    expect(plugin.isActive()).toBe(true)
    expect(onActivate).toHaveBeenCalledOnce()
    wrapper.unmount()
    expect(plugin.isActive()).toBe(false)
    expect(onDeactivate).toHaveBeenCalledOnce()
  })

  it('deactivates plugin adapters with a parent hook that does not manage lifecycle callbacks', () => {
    const setParent = vi.fn()
    const onActivate = vi.fn()
    const onDeactivate = vi.fn()
    const plugin = { type: 'test.ParentAwareAdapter', enabled: true, setParent, onActivate, onDeactivate }
    const wrapper = mount(Ui5GridTable, { props: { rows, plugins: [plugin] } })

    expect(setParent).toHaveBeenCalledWith(expect.objectContaining({ getId: expect.any(Function) }))
    expect(onActivate).toHaveBeenCalledOnce()
    wrapper.unmount()

    expect(setParent).toHaveBeenLastCalledWith(null)
    expect(onDeactivate).toHaveBeenCalledOnce()
  })

  it('does not dispatch row or keyboard selection to a disabled SelectionPlugin', async () => {
    const enabled = shallowRef(true)
    let active = false
    const setSelected = vi.fn()
    const onKeyboardShortcut = vi.fn()
    const onHeaderSelectorPress = vi.fn()
    const plugin = {
      type: 'sap.ui.table.plugins.MultiSelectionPlugin',
      enabled,
      isActive: () => active,
      isSelected: () => false,
      setSelected,
      onKeyboardShortcut,
      onHeaderSelectorPress,
      onActivate: (table: { setSelectionModeFromPlugin: (mode: 'MultiToggle' | 'None') => unknown }) => {
        active = true
        table.setSelectionModeFromPlugin('MultiToggle')
      },
      onDeactivate: (table: { setSelectionModeFromPlugin: (mode: 'MultiToggle' | 'None') => unknown }) => {
        active = false
        table.setSelectionModeFromPlugin('None')
      },
    }
    const wrapper = mount(Ui5GridTable, {
      props: { rows, plugins: [plugin], selectionBehavior: 'Row' },
      slots: { default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product' }) },
    })
    const api = wrapper.vm as any

    expect(active).toBe(true)
    enabled.value = false
    await nextTick()
    expect(api.getSelectionMode()).toBe('None')
    expect(wrapper.find('.ui5-grid-table-select-all').exists()).toBe(false)

    const cell = wrapper.find('.sapUiTableDataCell')
    await cell.trigger('click')
    await cell.trigger('keydown', { key: 'a', ctrlKey: true })

    expect(setSelected).not.toHaveBeenCalled()
    expect(onKeyboardShortcut).not.toHaveBeenCalled()
    expect(onHeaderSelectorPress).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('keeps a plugin active after onActivate throws, matching OpenUI5', () => {
    const enabled = shallowRef(false)
    const activationError = new Error('activation failed')
    const onActivate = vi.fn(() => {
      throw activationError
    })
    const onDeactivate = vi.fn()
    const plugin = { type: 'test.ThrowingPlugin', enabled, onActivate, onDeactivate }
    const wrapper = mount(Ui5GridTable, { props: { rows, plugins: [plugin] } })

    expect(() => {
      enabled.value = true
    }).toThrow(activationError)
    enabled.value = false

    expect(onDeactivate).toHaveBeenCalledOnce()
    wrapper.unmount()
    expect(onDeactivate).toHaveBeenCalledOnce()
  })

  it('includes the OpenUI5 element descriptions when a plugin is not applicable', () => {
    const isApplicable = vi.fn(() => false)
    const onActivate = vi.fn()
    const plugin = { type: 'test.Plugin', id: 'test-plugin', isApplicable, onActivate }
    const wrapper = mount(Ui5GridTable, { props: { id: 'plugin-host', rows } })

    expect(() => (wrapper.vm as any).addPlugin(plugin)).toThrow(
      'Element test.Plugin#test-plugin is not applicable to Element sap.ui.table.Table#plugin-host',
    )
    expect(isApplicable).toHaveBeenCalledOnce()
    expect(onActivate).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('matches OpenUI5 getPlugin type validation and isA lookup', () => {
    const inheritedPlugin = {
      type: 'sap.ui.table.plugins.MultiSelectionPlugin',
      isA: (type: string) => type === 'sap.ui.table.plugins.SelectionPlugin' || type === 'sap.ui.table.plugins.MultiSelectionPlugin',
    }
    const wrapper = mount(Ui5GridTable, { props: { rows, plugins: [inheritedPlugin] } })
    const api = wrapper.vm as any

    expect(api.getPlugin('sap.ui.table.plugins.SelectionPlugin')).toBe(inheritedPlugin)
    expect(api.getPlugin('sap.ui.table.plugins.MultiSelectionPlugin')).toBe(inheritedPlugin)
    expect(() => api.getPlugin()).toThrow('This method can only be used to get plugins of the sap.ui.table library')
    expect(() => api.getPlugin('sap.m.plugins.PluginBase')).toThrow('This method can only be used to get plugins of the sap.ui.table library')
    wrapper.unmount()
  })

  it('applies OpenUI5 row-count constraints supplied by an active plugin', async () => {
    const enabled = shallowRef(true)
    const onDeactivate = vi.fn()
    const plugin = {
      type: 'test.RowCountConstraints',
      enabled,
      onActivate: (table: { setRowCountConstraints: (constraints: { fixedTop?: boolean, fixedBottom?: boolean }) => void }) => {
        table.setRowCountConstraints({ fixedTop: false, fixedBottom: true })
      },
      onDeactivate: (table: { setRowCountConstraints: (constraints: { fixedTop?: boolean, fixedBottom?: boolean }) => void }) => {
        onDeactivate()
        table.setRowCountConstraints({})
      },
    }
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows: Array.from({ length: 12 }, (_, index) => ({ ProductId: `P${index}` })),
        rowMode: { type: 'Fixed', rowCount: 5, fixedTopRowCount: 2 },
        plugins: [plugin],
      },
    })

    const renderedRows = () => wrapper.findAll('.sapUiTableCtrl .sapUiTableContentRow').map(row => Number(row.attributes('data-ui5-row-index')))
    expect(renderedRows()).toEqual([0, 1, 2, 3, 11])
    expect(wrapper.find('.sapUiTableCtrl .sapUiTableRowFirstFixedBottom').attributes('data-ui5-row-index')).toBe('11')

    enabled.value = false
    await nextTick()
    expect(onDeactivate).toHaveBeenCalledOnce()
    expect(renderedRows()).toEqual([0, 1, 2, 3, 4])
    wrapper.unmount()
  })

  it('runs row aggregation drag/drop configs and forwards Vue event context', async () => {
    const dragStart = vi.fn()
    const drop = vi.fn()
    const rows = [{ ProductId: 'HT-1000' }, { ProductId: 'HT-1001' }]
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows,
        selectionMode: 'None',
        visibleRowCount: 2,
        dragDropConfig: [
          { sourceAggregation: 'rows', groupName: 'products', dragStart },
          { targetAggregation: 'rows', groupName: 'products', dropPosition: 'Between', drop },
        ],
      },
    })
    const rowElements = wrapper.findAll('tr.sapUiTableTr.sapUiTableContentRow')
    const dataTransfer = { dropEffect: 'none', setData: vi.fn(), getData: vi.fn() }
    const dispatchDragEvent = (row: typeof rowElements[number], type: string, clientY = 0) => {
      const event = new Event(type, { bubbles: true, cancelable: true })
      Object.defineProperties(event, {
        dataTransfer: { value: dataTransfer },
        clientY: { value: clientY },
      })
      row.element.dispatchEvent(event)
      return event
    }

    expect(rowElements[0]!.attributes('draggable')).toBe('true')
    const startEvent = dispatchDragEvent(rowElements[0]!, 'dragstart')
    expect(startEvent.defaultPrevented).toBe(false)
    expect(dataTransfer.setData).toHaveBeenCalledWith('text/plain', '0')
    expect(dragStart).toHaveBeenCalledWith(expect.objectContaining({
      target: expect.objectContaining({ row: rows[0], index: 0, bindingContext: expect.any(Object) }),
      browserEvent: expect.any(Event),
    }))

    vi.spyOn(rowElements[1]!.element, 'getBoundingClientRect').mockReturnValue({
      x: 0,
      y: 0,
      top: 0,
      right: 100,
      bottom: 32,
      left: 0,
      width: 100,
      height: 32,
      toJSON: () => ({}),
    })
    const dropEvent = dispatchDragEvent(rowElements[1]!, 'drop', 30)
    expect(dropEvent.defaultPrevented).toBe(true)
    expect(drop).toHaveBeenCalledWith(expect.objectContaining({
      draggedControl: expect.objectContaining({ row: rows[0], index: 0, bindingContext: expect.any(Object) }),
      droppedControl: expect.objectContaining({ row: rows[1], index: 1, bindingContext: expect.any(Object) }),
      dropPosition: 'After',
      browserEvent: expect.any(Event),
    }))
    wrapper.unmount()
  })

  it('honors dragEnter cancellation for pointer drops', () => {
    const drop = vi.fn()
    const rows = [{ ProductId: 'HT-1000' }, { ProductId: 'HT-1001' }]
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows,
        selectionMode: 'None',
        visibleRowCount: 2,
        dragDropConfig: [
          { sourceAggregation: 'rows' },
          { targetAggregation: 'rows', dropPosition: 'Between', dragEnter: (event: Ui5TableDropEvent) => event.preventDefault(), drop },
        ],
      },
    })
    const rowElements = wrapper.findAll('tr.sapUiTableTr.sapUiTableContentRow')
    const dataTransfer = { dropEffect: 'none', setData: vi.fn(), getData: vi.fn() }
    const dispatchDragEvent = (row: typeof rowElements[number], type: string, clientY = 0) => {
      const event = new Event(type, { bubbles: true, cancelable: true })
      Object.defineProperties(event, { dataTransfer: { value: dataTransfer }, clientY: { value: clientY } })
      row.element.dispatchEvent(event)
      return event
    }
    vi.spyOn(rowElements[1]!.element, 'getBoundingClientRect').mockReturnValue({
      x: 0,
      y: 0,
      top: 0,
      right: 100,
      bottom: 32,
      left: 0,
      width: 100,
      height: 32,
      toJSON: () => ({}),
    })

    dispatchDragEvent(rowElements[0]!, 'dragstart')
    const dragEnter = dispatchDragEvent(rowElements[1]!, 'dragenter', 24)
    expect(dragEnter.defaultPrevented).toBe(false)
    dispatchDragEvent(rowElements[1]!, 'dragover', 24)
    dispatchDragEvent(rowElements[1]!, 'drop', 24)

    expect(drop).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it.each([
    [0, 'Before'],
    [16, 'After'],
    [32, 'After'],
  ] as const)('redirects a drop at an empty row edge to the last data row (%s px)', async (clientY, expectedPosition) => {
    const rows = [{ ProductId: 'HT-1000' }, { ProductId: 'HT-1001' }]
    const drop = vi.fn()
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows,
        selectionMode: 'None',
        visibleRowCount: 3,
        dragDropConfig: [
          { sourceAggregation: 'rows' },
          { targetAggregation: 'rows', dropPosition: 'Between', drop },
        ],
      },
    })
    const rowElements = wrapper.findAll('tr.sapUiTableTr.sapUiTableContentRow')
    const source = rowElements[0]!
    const lastDataRow = rowElements[1]!
    const emptyTarget = rowElements[2]!
    const dataTransfer = { dropEffect: 'none', setData: vi.fn(), getData: vi.fn() }
    const dispatchDragEvent = (element: typeof source, type: string, y = 0) => {
      const event = new Event(type, { bubbles: true, cancelable: true })
      Object.defineProperties(event, {
        dataTransfer: { value: dataTransfer },
        clientY: { value: y },
      })
      element.element.dispatchEvent(event)
      return event
    }

    vi.spyOn(emptyTarget.element, 'getBoundingClientRect').mockReturnValue({
      x: 0,
      y: 0,
      top: 0,
      right: 100,
      bottom: 32,
      left: 0,
      width: 100,
      height: 32,
      toJSON: () => ({}),
    })
    dispatchDragEvent(source, 'dragstart')
    const dragEnter = dispatchDragEvent(emptyTarget, 'dragenter', clientY)
    expect(dragEnter.defaultPrevented).toBe(true)
    await nextTick()
    expect(lastDataRow.attributes('data-drop-position')).toBe(expectedPosition)

    const dropEvent = dispatchDragEvent(emptyTarget, 'drop', clientY)
    expect(dropEvent.defaultPrevented).toBe(true)
    expect(drop).toHaveBeenCalledWith(expect.objectContaining({
      draggedControl: expect.objectContaining({ row: rows[0], index: 0 }),
      droppedControl: expect.objectContaining({ row: rows[1], index: 1 }),
      dropPosition: expectedPosition,
      browserEvent: expect.any(Event),
    }))
    wrapper.unmount()
  })

  it('rejects dropping onto an empty row when the configured position is On', () => {
    const drop = vi.fn()
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows: [{ ProductId: 'HT-1000' }, { ProductId: 'HT-1001' }],
        selectionMode: 'None',
        visibleRowCount: 3,
        dragDropConfig: [
          { sourceAggregation: 'rows' },
          { targetAggregation: 'rows', dropPosition: 'On', drop },
        ],
      },
    })
    const rowElements = wrapper.findAll('tr.sapUiTableTr.sapUiTableContentRow')
    const dataTransfer = { setData: vi.fn() }
    const dragStart = new Event('dragstart', { bubbles: true, cancelable: true })
    Object.defineProperty(dragStart, 'dataTransfer', { value: dataTransfer })
    rowElements[0]!.element.dispatchEvent(dragStart)
    const dropEvent = new Event('drop', { bubbles: true, cancelable: true })
    Object.defineProperties(dropEvent, { dataTransfer: { value: dataTransfer }, clientY: { value: 16 } })
    rowElements[2]!.element.dispatchEvent(dropEvent)

    expect(dropEvent.defaultPrevented).toBe(false)
    expect(drop).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('reorders rows with Ctrl+Arrow and runs the SAP drag/drop callback sequence', () => {
    const rows = [{ ProductId: 'HT-1000' }, { ProductId: 'HT-1001' }]
    const calls: string[] = []
    const dragStart = vi.fn(event => calls.push(`start:${event.target.index}`))
    const dragEnter = vi.fn(event => calls.push(`enter:${event.droppedControl.index}:${event.dropPosition}`))
    const drop = vi.fn(event => calls.push(`drop:${event.droppedControl.index}:${event.dropPosition}`))
    const dragEnd = vi.fn(event => calls.push(`end:${event.target.index}`))
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows,
        columnDefinitions: [{ property: 'ProductId', label: 'Product' }],
        selectionMode: 'None',
        visibleRowCount: 2,
        dragDropConfig: [
          { sourceAggregation: 'rows', keyboardHandling: true, dragStart, dragEnd },
          { targetAggregation: 'rows', keyboardHandling: true, dropPosition: 'Between', dragEnter, drop },
        ],
      },
    })
    const firstCell = wrapper.find('.sapUiTableDataCell')
    const event = new KeyboardEvent('keydown', { key: 'ArrowDown', ctrlKey: true, bubbles: true, cancelable: true })
    firstCell.element.dispatchEvent(event)

    expect(event.defaultPrevented).toBe(true)
    expect(calls).toEqual(['start:0', 'enter:1:After', 'drop:1:After', 'end:0'])
    expect(drop).toHaveBeenCalledWith(expect.objectContaining({
      draggedControl: expect.objectContaining({ row: rows[0], index: 0 }),
      droppedControl: expect.objectContaining({ row: rows[1], index: 1 }),
      dropPosition: 'After',
      browserEvent: expect.any(Event),
    }))

    calls.length = 0
    const secondCell = wrapper.findAll('.sapUiTableDataCell')[1]!
    const reverseEvent = new KeyboardEvent('keydown', { key: 'ArrowUp', metaKey: true, bubbles: true, cancelable: true })
    secondCell.element.dispatchEvent(reverseEvent)
    expect(reverseEvent.defaultPrevented).toBe(true)
    expect(calls).toEqual(['start:1', 'enter:0:Before', 'drop:0:Before', 'end:1'])
    wrapper.unmount()
  })

  it('skips the keyboard drop when dragEnter prevents the drop configuration', () => {
    const drop = vi.fn()
    const dragEnd = vi.fn()
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows: [{ ProductId: 'HT-1000' }, { ProductId: 'HT-1001' }],
        columnDefinitions: [{ property: 'ProductId', label: 'Product' }],
        selectionMode: 'None',
        visibleRowCount: 2,
        dragDropConfig: [
          { sourceAggregation: 'rows', keyboardHandling: true, dragEnd },
          {
            targetAggregation: 'rows',
            keyboardHandling: true,
            dropPosition: 'Between',
            dragEnter: (event: Ui5TableDropEvent) => event.preventDefault(),
            drop,
          },
        ],
      },
    })
    const event = new KeyboardEvent('keydown', { key: 'ArrowDown', ctrlKey: true, bubbles: true, cancelable: true })
    wrapper.find('.sapUiTableDataCell').element.dispatchEvent(event)

    expect(event.defaultPrevented).toBe(true)
    expect(drop).not.toHaveBeenCalled()
    expect(dragEnd).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('does not enable keyboard reordering unless configured', () => {
    const drop = vi.fn()
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows: [{ ProductId: 'HT-1000' }, { ProductId: 'HT-1001' }],
        columnDefinitions: [{ property: 'ProductId', label: 'Product' }],
        selectionMode: 'None',
        visibleRowCount: 2,
        dragDropConfig: [
          { sourceAggregation: 'rows' },
          { targetAggregation: 'rows', dropPosition: 'Between', drop },
        ],
      },
    })
    const event = new KeyboardEvent('keydown', { key: 'ArrowDown', ctrlKey: true, bubbles: true, cancelable: true })
    wrapper.find('.sapUiTableDataCell').element.dispatchEvent(event)

    expect(drop).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('does not start row drags for disabled configs', async () => {
    const drop = vi.fn()
    const rows = [{ ProductId: 'HT-1000' }, { ProductId: 'HT-1001' }]
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows,
        selectionMode: 'None',
        visibleRowCount: 2,
        dragDropConfig: [
          { sourceAggregation: 'rows', targetAggregation: 'rows', enabled: false, dropPosition: 'On', drop },
        ],
      },
    })
    const rowElements = wrapper.findAll('tr.sapUiTableTr.sapUiTableContentRow')
    expect(rowElements[0]!.attributes('draggable')).toBe('false')

    const event = new Event('dragstart', { bubbles: true, cancelable: true })
    Object.defineProperty(event, 'dataTransfer', { value: { setData: vi.fn() } })
    rowElements[0]!.element.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    expect(drop).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it.each(['On', 'Between', 'OnOrBetween'] as const)('rejects dropping a row onto itself with dropPosition %s', (dropPosition) => {
    const drop = vi.fn()
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows: [{ ProductId: 'HT-1000' }, { ProductId: 'HT-1001' }],
        selectionMode: 'None',
        visibleRowCount: 2,
        dragDropConfig: [{ sourceAggregation: 'rows', targetAggregation: 'rows', dropPosition, drop }],
      },
    })
    const row = wrapper.find('tr.sapUiTableTr.sapUiTableContentRow')
    const dataTransfer = { setData: vi.fn() }
    const makeEvent = (type: string) => {
      const event = new Event(type, { bubbles: true, cancelable: true })
      Object.defineProperty(event, 'dataTransfer', { value: dataTransfer })
      return event
    }

    row.element.dispatchEvent(makeEvent('dragstart'))
    const dropEvent = makeEvent('drop')
    row.element.dispatchEvent(dropEvent)
    expect(dropEvent.defaultPrevented).toBe(false)
    expect(drop).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('exposes SAP property accessors and updates controlled Vue props immediately', async () => {
    const wrapper = mount(Ui5GridTable, { props: { rows, selectionMode: 'MultiToggle' } })
    const api = wrapper.vm as any

    expect(api.getWidth()).toBe('auto')
    expect(api.getSelectionBehavior()).toBe('RowSelector')
    api.setWidth('640px')
    api.setRowHeight(40)
    api.setSelectionBehavior('RowOnly')
    api.setColumnHeaderVisible(false)
    api.setEnableSelectAll(false)
    api.setAssociation('ariaLabelledBy', ['grid-caption'])
    await nextTick()

    expect(wrapper.element.style.width).toBe('640px')
    expect(wrapper.element.style.getPropertyValue('--ui5-vue-table-row-height')).toBe('40px')
    expect(api.getSelectionBehavior()).toBe('RowOnly')
    expect(api.getColumnHeaderVisible()).toBe(false)
    expect(api.getAssociation('ariaLabelledBy')).toEqual(['grid-caption'])
    expect(api.getAriaLabelledBy()).toEqual(['grid-caption'])
    expect(wrapper.attributes('aria-labelledby')).toBe('grid-caption')
    expect(wrapper.emitted('update:width')?.[0]).toEqual(['640px'])
    expect(wrapper.emitted('update:selectionBehavior')?.[0]).toEqual(['RowOnly'])
    api.selectAll()
    expect(api.getSelectedIndices()).toEqual([])

    const tableMethods = [
      'focus',
      'getFocusInfo',
      'applyFocusInfo',
      'setTitle',
      'setFooter',
      'setSelectionMode',
      'setFirstVisibleRow',
      'setTooltip',
      'setNavigationMode',
      'autoResizeColumn',
      'getSortedColumns',
      'sort',
      'filter',
      'getContextByIndex',
      'getSelectedIndex',
      'setSelectedIndex',
      'clearSelection',
      'selectAll',
      'getSelectedIndices',
      'addSelectionInterval',
      'setSelectionInterval',
      'removeSelectionInterval',
      'isIndexSelected',
      'setGroupBy',
      'getBinding',
      'setEnableGrouping',
      'setThreshold',
      'setScrollThreshold',
      'exportData',
      'destroyRowMode',
      'getCellControl',
      'getColumn',
      'indexOfColumn',
      'getRow',
      'indexOfRow',
      'getRowActionTemplate',
      'getRowSettingsTemplate',
      'getPlugins',
      'addPlugin',
      'insertPlugin',
      'removePlugin',
      'removeAllPlugin',
      'destroyPlugin',
      'getDragDropConfig',
      'addDragDropConfig',
      'insertDragDropConfig',
      'removeDragDropConfig',
      'removeAllDragDropConfig',
      'destroyDragDropConfig',
      'getToolbar',
      'setToolbar',
      'destroyToolbar',
      'getExtension',
      'setExtension',
      'destroyExtension',
      'getGroupHeaderRowContextMenu',
      'setGroupHeaderRowContextMenu',
      'destroyGroupHeaderRowContextMenu',
      'destroyTitle',
      'destroyFooter',
      'destroyNoData',
      'destroyCreationRow',
      'destroyRowActionTemplate',
      'destroyRowSettingsTemplate',
      'addAriaLabelledBy',
      'removeAriaLabelledBy',
      'removeAllAriaLabelledBy',
      'getId',
      'getDomRef',
      'getFocusDomRef',
    ]
    expect(tableMethods.every(method => typeof api[method] === 'function')).toBe(true)

    const tableProperties = [
      'width',
      'rowHeight',
      'columnHeaderHeight',
      'columnHeaderVisible',
      'visibleRowCount',
      'firstVisibleRow',
      'selectionMode',
      'selectionBehavior',
      'selectedIndex',
      'editable',
      'navigationMode',
      'threshold',
      'scrollThreshold',
      'showScrollHandle',
      'enableColumnReordering',
      'enableGrouping',
      'showColumnVisibilityMenu',
      'showNoData',
      'visibleRowCountMode',
      'minAutoRowCount',
      'fixedColumnCount',
      'fixedRowCount',
      'fixedBottomRowCount',
      'enableColumnFreeze',
      'enableCellFilter',
      'showOverlay',
      'enableSelectAll',
      'enableCustomFilter',
      'enableBusyIndicator',
      'rowActionCount',
      'alternateRowColors',
    ]
    expect(tableProperties.every(name => typeof api[`get${name[0].toUpperCase()}${name.slice(1)}`] === 'function'
      && typeof api[`set${name[0].toUpperCase()}${name.slice(1)}`] === 'function')).toBe(true)
  })

  it('exposes the SAP-style column methods and derives sorting from the table', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'None' },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product', sortProperty: 'Name' }),
      },
    })
    await nextTick()
    const column = wrapper.getComponent(Ui5TableColumn).vm as any
    expect(column.getIndex()).toBe(0)
    expect(column.getFieldHelpInfo()).toEqual({ label: 'Product' })
    expect(column.isSortableByMenu()).toBe(true)
    expect(column.isFilterableByMenu()).toBe(false)
    expect(column.getCreationTemplate()).toBeNull()
    wrapper.vm.setEnableGrouping(true)
    expect(column.isGroupableByMenu()).toBe(true)
    column.sort(true)
    await nextTick()
    expect(wrapper.findAll('.ui5-grid-table-scroll [role="gridcell"]')[0].text()).toBe('Notebook Basic 17')
    expect(column.shouldRender()).toBe(true)
    column.setCreationTemplate(() => h('input', { class: 'creation-cell' }))
    await nextTick()
    expect(wrapper.find('.sapUiTableCreationRow .creation-cell').exists()).toBe(true)
    column.destroyCreationTemplate()
    await nextTick()
    expect(column.getCreationTemplate()).toBeNull()
    expect(wrapper.find('.sapUiTableCreationRow').exists()).toBe(false)
    column.setVisible(false)
    await nextTick()
    expect(wrapper.findAll('.ui5-grid-table-scroll [role="gridcell"]')).toHaveLength(0)
    column.setWidth('18rem')
    expect(column.getWidth()).toBe('18rem')
    column.setLabel('Product name')
    expect(column.getLabel().getText()).toBe('Product name')
    column.setTemplate('ProductName')
    expect(column.getTemplate()).toBe('ProductName')
    expect(wrapper.vm.getColumns()[0]?.property).toBe('Name')
    column.destroyTemplate()
    await nextTick()
    expect(column.getTemplate()).toBeNull()
    expect(column.shouldRender()).toBe(false)
    expect(['sort', 'toggleSort', 'setFilterType', 'autoResize', 'isSortableByMenu', 'isFilterableByMenu', 'isGroupableByMenu', 'destroyTemplate'].every(method => typeof column[method] === 'function')).toBe(true)

    const columnProperties = [
      'label',
      'width',
      'minWidth',
      'flexible',
      'resizable',
      'hAlign',
      'sorted',
      'sortOrder',
      'sortProperty',
      'filtered',
      'filterProperty',
      'filterValue',
      'filterOperator',
      'defaultFilterOperator',
      'filterType',
      'grouped',
      'visible',
      'name',
      'showFilterMenuEntry',
      'showSortMenuEntry',
      'headerSpan',
      'autoResizable',
      'headerMenu',
      'menu',
    ]
    expect(columnProperties.every(name => typeof column[`get${name[0].toUpperCase()}${name.slice(1)}`] === 'function'
      && typeof column[`set${name[0].toUpperCase()}${name.slice(1)}`] === 'function')).toBe(true)
    expect(typeof column.getMultiLabels).toBe('function')
    expect(column.setMultiLabels).toBeUndefined()
    expect(typeof column.getId()).toBe('string')
    expect(column.setId).toBeUndefined()
  })

  it('does not sort or filter columns with empty SAP property paths', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'None' },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product' }),
      },
    })
    await nextTick()
    const api = wrapper.vm as any
    const column = wrapper.getComponent(Ui5TableColumn).vm as any
    const cellsBefore = wrapper.findAll('.sapUiTableDataCell').map(cell => cell.text())

    api.sort('Name', 'Descending')
    column.sort(true)
    api.filter('Name', 'Notebook')
    column.filter('Notebook')
    await nextTick()

    expect(api.getSortedColumns()).toEqual([])
    expect(column.getSortOrder()).toBe('None')
    expect(column.getSorted()).toBe(false)
    expect(column.getFilterValue()).toBe('')
    expect(column.getFiltered()).toBe(false)
    expect(wrapper.emitted('sort')).toBeUndefined()
    expect(wrapper.emitted('filter')).toBeUndefined()
    expect(wrapper.findAll('.sapUiTableDataCell').map(cell => cell.text())).toEqual(cellsBefore)
    wrapper.unmount()
  })

  it('ignores foreign Column objects that only share a registered property path', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'None' },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product', sortProperty: 'Name', filterProperty: 'Name' }),
      },
    })
    await nextTick()

    const api = wrapper.vm as any
    const foreignColumn = { property: 'Name', sortProperty: 'Name', filterProperty: 'Name' }
    api.sort(foreignColumn, 'Descending')
    api.filter(foreignColumn, 'Notebook')

    expect(wrapper.emitted('sort')).toBeUndefined()
    expect(wrapper.emitted('filter')).toBeUndefined()
    expect(wrapper.get('.sapUiTableDataCell').text()).toContain('Notebook Basic 15')
    wrapper.unmount()
  })

  it('matches the Column template aggregation lifecycle and keeps the data property independent', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows: [{ Name: 'Property value', ProductName: 'Template value' }],
        selectionMode: 'None',
      },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product' }),
      },
    })
    await nextTick()

    const column = wrapper.getComponent(Ui5TableColumn).vm as unknown as Ui5TableColumnApi
    expect(column.getTemplate()).toBe('Name')
    expect(column.shouldRender()).toBe(true)
    expect(wrapper.find('.sapUiTableHeaderDataCell').exists()).toBe(true)
    expect(wrapper.find('.sapUiTableDataCell').text()).toBe('Property value')

    column.setTemplate('ProductName')
    await nextTick()
    expect(column.getTemplate()).toBe('ProductName')
    expect(wrapper.vm.getColumns()[0]?.property).toBe('Name')
    expect(wrapper.find('.sapUiTableDataCell').text()).toBe('Template value')

    column.setTemplate(null)
    await nextTick()
    expect(column.getTemplate()).toBeNull()
    expect(column.shouldRender()).toBe(false)
    expect(wrapper.vm.getColumns()).toHaveLength(1)
    expect(wrapper.find('.sapUiTableHeaderDataCell').exists()).toBe(false)
    expect(wrapper.find('.sapUiTableDataCell').exists()).toBe(false)

    const controlTemplate = ({ value }: { value: unknown }) => h('strong', { class: 'column-control-template' }, String(value))
    column.setTemplate(controlTemplate)
    await nextTick()
    expect(column.getTemplate()).toBe(controlTemplate)
    expect(wrapper.find('.column-control-template').text()).toBe('Property value')

    column.setTemplate('Name')
    await nextTick()
    column.destroyTemplate()
    await nextTick()
    expect(column.getTemplate()).toBeNull()
    expect(column.shouldRender()).toBe(false)
    expect(wrapper.find('.sapUiTableHeaderDataCell').exists()).toBe(false)
    wrapper.unmount()
  })

  it('derives field help text from the name and last unspanned multi-label like OpenUI5', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'None' },
      slots: {
        default: () => h(Ui5TableColumn, {
          property: 'Name',
          label: 'Fallback label',
          name: 'Accessible name',
          multiLabels: ['Group heading', 'Column header'],
          headerSpan: [2, 1],
        }),
      },
    })
    await nextTick()
    const column = wrapper.getComponent(Ui5TableColumn).vm as any

    expect(column.getFieldHelpInfo()).toEqual({ label: 'Accessible name' })
    column.setName(null)
    expect(column.getFieldHelpInfo()).toEqual({ label: 'Column header' })
  })

  it('returns empty field-help text for label controls without getText', () => {
    const wrapper = mount(Ui5TableColumn, { props: { property: 'Name', label: { children: 'not a UI5 text control' } } })
    const column = wrapper.vm as any

    expect(column.getFieldHelpInfo()).toEqual({ label: '' })
    wrapper.unmount()
  })

  it('preserves sort order when clearing the deprecated sorted flag like OpenUI5', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'None' },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', sortProperty: 'Name' }),
      },
    })
    await nextTick()
    const column = wrapper.getComponent(Ui5TableColumn).vm as any

    column.setSorted(true)
    expect(column.getSortOrder()).toBe('Ascending')
    column.setSortOrder('Descending')
    column.setSorted(false)

    expect(column.getSorted()).toBe(false)
    expect(column.getSortOrder()).toBe('Descending')
  })

  it('does not override an explicitly supplied sortOrder when setSorted is called', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'None' },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', sortOrder: 'None' }),
      },
    })
    await nextTick()
    const column = wrapper.getComponent(Ui5TableColumn).vm as any

    column.setSorted(true)

    expect(column.getSorted()).toBe(true)
    expect(column.getSortOrder()).toBe('None')
    wrapper.unmount()
  })

  it('tracks a reactive sortOrder binding before applying the deprecated sorted setter', async () => {
    const wrapper = mount(Ui5TableColumn, { props: { property: 'Name' } })
    const column = wrapper.vm as any

    await wrapper.setProps({ sortOrder: 'None' })
    column.setSorted(true)

    expect(column.getSorted()).toBe(true)
    expect(column.getSortOrder()).toBe('None')
    wrapper.unmount()
  })

  it('does not override a ManagedObject-bound sortOrder when setSorted is called', () => {
    const wrapper = mount(Ui5TableColumn, { props: { property: 'Name' } })
    const column = wrapper.vm as any

    column.bindProperty('sortOrder', { value: 'None' }).setSorted(true)

    expect(column.getSorted()).toBe(true)
    expect(column.getSortOrder()).toBe('None')
    wrapper.unmount()
  })

  it('keeps modern sort and filter properties independent from their deprecated flags', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'None' },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', sortProperty: 'Name' }),
      },
    })
    await nextTick()
    const column = wrapper.getComponent(Ui5TableColumn).vm as any

    column.setSortOrder('Descending')
    expect(column.getSorted()).toBe(false)
    column.setFilterValue('Notebook')

    expect(column.getFilterValue()).toBe('Notebook')
    expect(column.getFiltered()).toBe(false)
  })

  it('throws from autoResize when the column is not rendered like OpenUI5', () => {
    const wrapper = mount(Ui5TableColumn, {
      props: { property: 'Name' },
      global: { config: { warnHandler: () => {} } },
    })
    const column = wrapper.vm as any

    expect(() => column.autoResize()).toThrow('Column is not rendered')
  })

  it('matches UI5 Column typed defaults and nullable label aggregation', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'None' },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', name: 'Display name' }),
      },
    })
    await nextTick()
    const column = wrapper.getComponent(Ui5TableColumn).vm as unknown as Ui5TableColumnApi
    const header = () => wrapper.get('.sapUiTableHeaderDataCell').text()
    const unknownPropertyError = (name: string) => `Property "${name}" does not exist in Element sap.ui.table.Column#${column.getId()}`

    expect(column.getLabel()).toBeNull()
    expect(() => (column as any).getProperty('label')).toThrow(unknownPropertyError('label'))
    expect(() => (column as any).setProperty('label', 'Wrong API')).toThrow(unknownPropertyError('label'))
    expect(() => (column as any).getProperty('template')).toThrow(unknownPropertyError('template'))
    expect(() => (column as any).setProperty('template', null)).toThrow(unknownPropertyError('template'))
    expect(() => (column as any).getProperty('unknown')).toThrow(unknownPropertyError('unknown'))
    expect(() => (column as any).setProperty('unknown', true)).toThrow(unknownPropertyError('unknown'))
    expect(column.setProperty('visible', false).getProperty('visible')).toBe(false)
    expect(column.setProperty('visible', null).getProperty('visible')).toBe(true)
    expect(column.getProperty('width')).toBe('')
    expect(column.getWidth()).toBe('')
    expect(column.setProperty('width', null).getWidth()).toBe('')
    expect(column.getProperty('sortProperty')).toBe('')
    expect(column.setProperty('filterValue', null).getProperty('filterValue')).toBe('')
    expect(column.setFilterValue('Notebook').setProperty('filterValue', null).getFilterValue()).toBe('')
    expect((column as any).setFilterValue(null).getFilterValue()).toBe('')
    expect(column.getFilterProperty()).toBe('')
    expect(column.getFilterOperator()).toBe('')
    expect(column.getDefaultFilterOperator()).toBe('')
    expect(column.getName()).toBe('Display name')
    expect(column.setProperty('name', null).getName()).toBe('')
    expect(column.setProperty('name', 42 as any).getProperty('name')).toBe('42')
    expect(() => (column as any).setProperty('visible', 'false')).toThrow('expected boolean for property "visible"')
    expect(() => (column as any).setProperty('minWidth', 1.5)).toThrow('expected int for property "minWidth"')
    expect(column.setMinWidth(Number.NaN).getMinWidth()).toBeNaN()
    expect(() => (column as any).setProperty('hAlign', 'Middle')).toThrow('expected sap.ui.core.HorizontalAlign for property "hAlign"')
    expect(() => (column as any).setProperty('sortOrder', 'Sideways')).toThrow('expected sap.ui.core.SortOrder for property "sortOrder"')
    expect(() => (column as any).setProperty('width', 'largest')).toThrow('expected sap.ui.core.CSSSize for property "width"')
    column.setProperty('visible', true)
    expect(header()).toBe('')

    column.setLabel('Product')
    await nextTick()
    const generatedLabel = column.getLabel() as { getText: () => string, destroyed: boolean }
    expect(generatedLabel.getText()).toBe('Product')
    expect(header()).toBe('Product')

    column.setLabel('Updated')
    await nextTick()
    expect(column.getLabel()).toBe(generatedLabel)
    expect(generatedLabel.getText()).toBe('Updated')
    expect(header()).toBe('Updated')

    column.setLabel(null)
    await nextTick()
    expect(column.getLabel()).toBeNull()
    expect(generatedLabel.destroyed).toBe(true)
    expect(header()).toBe('')
    column.setLabel('Restored')
    const restoredLabel = column.getLabel() as { destroyed: boolean }
    column.destroyLabel()
    expect(column.getLabel()).toBeNull()
    expect(restoredLabel.destroyed).toBe(true)
    wrapper.unmount()
  })

  it('updates label control header context and preserves aggregation identity', async () => {
    const oldLabel = { getText: () => 'Old label', setIsInColumnHeaderContext: vi.fn() }
    const newLabel = { getText: () => 'New label', setIsInColumnHeaderContext: vi.fn() }
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'None' },
      slots: { default: () => h(Ui5TableColumn, { property: 'Name', label: oldLabel }) },
    })
    await nextTick()
    const column = wrapper.getComponent(Ui5TableColumn).vm as unknown as Ui5TableColumnApi

    expect(oldLabel.setIsInColumnHeaderContext).toHaveBeenCalledWith(true)
    column.setLabel(newLabel)
    expect(column.getLabel()).toBe(newLabel)
    expect(newLabel.setIsInColumnHeaderContext).toHaveBeenCalledWith(true)
    expect(oldLabel.setIsInColumnHeaderContext).toHaveBeenLastCalledWith(false)

    column.setLabel(null)
    expect(newLabel.setIsInColumnHeaderContext).toHaveBeenLastCalledWith(false)
    wrapper.unmount()
  })

  it('exposes pinned OpenUI5 Column metadata and Element identity', () => {
    const wrapper = mount(Ui5TableColumn, { props: { id: 'column-metadata', property: 'Name' } })
    const column = wrapper.vm as unknown as Ui5TableColumnApi
    const metadata = column.getMetadata()
    const missingPublicMethods = metadata.getAllPublicMethods().filter(name => typeof (column as unknown as Record<string, unknown>)[name] !== 'function')

    expect(missingPublicMethods).toEqual([])
    expect(metadata).toBe(ui5TableColumnMetadata)
    expect(metadata.getName()).toBe('sap.ui.table.Column')
    expect(metadata.getLibraryName()).toBe('sap.ui.table')
    expect(metadata.getDefaultAggregationName()).toBe('label')
    expect(metadata.getPropertyDefaults()).toMatchObject({
      width: '',
      minWidth: 0,
      sortProperty: '',
      filterValue: '',
      name: '',
      visible: true,
    })
    expect(metadata.getProperty('flexible')?.deprecatedSince).toBe('1.44')
    expect(metadata.getProperty('sorted')?.deprecatedSince).toBe('1.120')
    expect(metadata.getProperty('grouped')?.deprecatedSince).toBe('1.118')
    expect(metadata.getAggregation('menu')?.deprecatedSince).toBe('1.117')
    expect(metadata.getAssociation('headerMenu')?.since).toBe('1.110')
    expect(metadata.getEvent('columnMenuOpen')).toMatchObject({ allowPreventDefault: true, deprecatedSince: '1.117' })
    expect(metadata.getAllPrivateAggregations()).toHaveProperty('creationTemplate')
    expect(column.isA(['sap.ui.table.Column', 'sap.ui.core.Element'])).toBe(true)
    expect(column.toString()).toBe('Element sap.ui.table.Column#column-metadata')
    wrapper.unmount()
  })

  it('implements inherited Element data and customData aggregation APIs', () => {
    const wrapper = mount(Ui5TableColumn, { props: { property: 'Name' } })
    const column = wrapper.vm as unknown as Ui5TableColumnApi
    const managedData = {
      key: 'managed',
      value: 'team' as unknown,
      getKey() { return this.key },
      getValue() { return this.value },
      setValue(value: unknown) { this.value = value },
      setParent: vi.fn(),
      destroy: vi.fn(),
    }

    expect(column.data()).toEqual({})
    expect(column.data('missing')).toBeNull()
    column.data({ owner: 'platform', temporary: true })
    expect(column.data('owner')).toBe('platform')
    column.data('owner', 'team', true)
    expect(column.data()).toEqual({ owner: 'team', temporary: true })
    expect(column.getCustomData()).toHaveLength(2)
    expect(column.getCustomData()[0].writeToDom).toBe(true)

    column.data('temporary', null)
    expect(column.data('temporary')).toBeNull()
    column.addCustomData(managedData)
    expect(managedData.setParent).toHaveBeenCalledWith(column)
    expect(column.indexOfCustomData(managedData)).toBe(1)
    expect(column.removeCustomData('managed')).toBe(managedData)
    expect(managedData.setParent).toHaveBeenLastCalledWith(null)

    column.data({ first: 1, second: 2 })
    column.data(null)
    expect(column.data()).toEqual({})
    expect(column.getCustomData()).toEqual([])
    wrapper.unmount()
  })

  it('routes inherited Element layoutData, dependents, and dragDropConfig aggregations', () => {
    const wrapper = mount(Ui5TableColumn, { props: { property: 'Name' } })
    const column = wrapper.vm as unknown as Ui5TableColumnApi
    const layoutData = { setParent: vi.fn(), destroy: vi.fn() }
    const dependent = { setParent: vi.fn(), setModel: vi.fn(), setBindingContext: vi.fn(), destroy: vi.fn() }
    const dragDrop = { setParent: vi.fn(), destroy: vi.fn() }
    const model = new JsonModel({ Name: 'Nested' })
    const context = model.getContext('/')
    column.setModel(model).setBindingContext(context)

    expect(column.setLayoutData(layoutData).getLayoutData()).toBe(layoutData)
    expect(layoutData.setParent).toHaveBeenCalledWith(column)
    expect(column.getAggregation('layoutData')).toBe(layoutData)
    expect(() => column.removeAggregation('layoutData', layoutData)).toThrow('is not multiple; use setAggregation')
    expect(column.setAggregation('layoutData', null).getLayoutData()).toBeNull()
    expect(layoutData.setParent).toHaveBeenLastCalledWith(null)

    column.addDependent(dependent).addDragDropConfig(dragDrop)
    expect(column.getDependents()).toEqual([dependent])
    expect(column.getAggregation('dependents')).toEqual([dependent])
    expect(column.indexOfDependent(dependent)).toBe(0)
    expect(column.indexOfAggregation('dragDropConfig', dragDrop)).toBe(0)
    expect(dependent.setParent).toHaveBeenCalledWith(column)
    expect(dependent.setModel).toHaveBeenCalledWith(model, '')
    expect(dependent.setBindingContext).toHaveBeenCalledWith(context, '')
    expect(dragDrop.setParent).toHaveBeenCalledWith(column)
    column.destroyAggregation('dependents').destroyDragDropConfig()
    expect(dependent.destroy).toHaveBeenCalledOnce()
    expect(dragDrop.destroy).toHaveBeenCalledOnce()
    expect(dependent.setParent).toHaveBeenLastCalledWith(null)
    expect(dragDrop.setParent).toHaveBeenLastCalledWith(null)
    wrapper.unmount()
  })

  it('implements inherited ManagedObject settings, traversal, delegates, events, cloning, and destruction', () => {
    const wrapper = mount(Ui5TableColumn, { props: { property: 'Name' } })
    const column = wrapper.vm as unknown as Ui5TableColumnApi
    const delegate = { onAfterRendering: vi.fn() }

    expect(column.applySettings({ visible: false, label: 'Configured label' }).getVisible()).toBe(false)
    expect(column.getVisible()).toBe(false)
    expect((column.getLabel() as { getText: () => string }).getText()).toBe('Configured label')
    expect(column.getOriginInfo('visible')).toBeNull()
    expect(column.isFocusable()).toBe(false)
    expect(column.focus()).toBeUndefined()
    expect(column.findAggregatedObjects()).toContain(column.getLabel())
    expect(column.findElements()).toContain(column.getLabel())
    expect(column.addEventDelegate(delegate).removeEventDelegate(delegate).isDestroyed()).toBe(false)

    const formatError = vi.fn()
    column.attachFormatError(formatError).fireFormatError({ message: 'invalid' })
    expect(formatError).toHaveBeenCalledWith(expect.objectContaining({ message: 'invalid', id: column.getId() }), undefined)
    column.detachFormatError(formatError)

    const copy = column.clone('copy')
    expect(copy).toMatchObject({ id: `${column.getId()}-copy`, property: 'Name', visible: false })
    expect(copy.label).not.toBe(column.getLabel())
    expect(column.clone().id).toMatch(new RegExp(`^${column.getId()}-clone-`))
    expect(column.clone(undefined, undefined, { cloneChildren: false })).toMatchObject({ label: null, multiLabels: [] })

    expect(column.isDestroyed()).toBe(false)
    expect(column.destroy().isDestroyed()).toBe(true)
    expect(column.destroy().isDestroyed()).toBe(true)
    wrapper.unmount()
  })

  it('inherits ManagedObject property binding and rebinds when its model changes', async () => {
    const wrapper = mount(Ui5TableColumn, { props: { property: 'Name' } })
    const column = wrapper.vm as unknown as Ui5TableColumnApi
    const model = new JsonModel({ first: { visible: false }, second: { visible: true } })

    column.setModel(model)
      .setBindingContext(model.getContext('/first'))
      .bindProperty('visible', 'visible')
    expect(column.isBound('visible')).toBe(true)
    expect(column.getBindingInfo('visible')).toMatchObject({ path: 'visible' })
    expect(column.getBindingInfo('visible')?.binding).toBe(column.getBinding('visible'))
    expect(column.getBindingPath('visible')).toBe('visible')
    expect(column.getBinding('visible')).toBeDefined()
    expect(column.getVisible()).toBe(false)

    column.setBindingContext(model.getContext('/second'))
    await nextTick()
    expect(column.getVisible()).toBe(true)

    const replacementModel = new JsonModel({ first: { visible: false }, second: { visible: false } })
    column.setModel(replacementModel)
    expect(column.getVisible()).toBe(false)

    column.unbindProperty('visible')
    expect(column.isBound('visible')).toBe(false)
    expect(column.getVisible()).toBe(true)
    wrapper.unmount()
  })

  it('inherits ManagedObject object binding aliases and follows parent-context changes', async () => {
    const model = new JsonModel({
      Root: { Child: { Name: 'Bound column' } },
      NextRoot: { Child: { Name: 'Rebound column' } },
    })
    let inheritedContext!: ReturnType<typeof provideUi5Models>
    const Parent = defineComponent({
      setup() {
        inheritedContext = provideUi5Models({ '': model }).setBindingContext(model.getContext('/Root'))
        return () => h(Ui5TableColumn, { property: 'Name' })
      },
    })
    const wrapper = mount(Parent)
    const column = wrapper.getComponent(Ui5TableColumn).vm as unknown as Ui5TableColumnApi

    column.bindObject('Child')
    expect(column.getObjectBinding()).toBeDefined()
    expect(column.getElementBinding()).toBe(column.getObjectBinding())
    expect(column.getBindingContextPath()).toBe('/Root/Child')
    expect(column.getBindingContext()?.getObject?.()).toEqual({ Name: 'Bound column' })

    inheritedContext.setBindingContext(model.getContext('/NextRoot'))
    await nextTick()
    expect(column.getBindingContextPath()).toBe('/NextRoot/Child')
    expect(column.getBindingContext()?.getObject?.()).toEqual({ Name: 'Rebound column' })

    column.unbindContext()
    expect(column.getObjectBinding()).toBeUndefined()
    expect(column.getBindingContextPath()).toBe('/NextRoot')
    wrapper.unmount()
  })

  it('binds Column multiLabels to a model list, follows model and context changes, and resets on unbind', async () => {
    const model = new JsonModel({
      Root: { Labels: [{ text: 'First' }, { text: 'Second' }] },
      NextRoot: { Labels: [{ text: 'Next' }] },
    })
    const wrapper = mount(Ui5TableColumn, { props: { property: 'Name' } })
    const column = wrapper.vm as unknown as Ui5TableColumnApi
    const factory = vi.fn((_id: string, context: { getProperty?: (path: string) => unknown }) => ({
      getText: () => context.getProperty?.('text'),
      destroy: vi.fn(),
    }))

    column.setModel(model)
      .setBindingContext(model.getContext('/Root'))
      .bindAggregation('multiLabels', { path: 'Labels', factory })
    expect(column.isBound('multiLabels')).toBe(true)
    expect(column.getBinding('multiLabels')).toBeDefined()
    expect(column.getBindingInfo('multiLabels')).toMatchObject({ path: 'Labels' })
    expect(column.getBindingInfo('multiLabels')?.binding).toBe(column.getBinding('multiLabels'))
    expect(column.getMultiLabels().map(label => (label as { getText: () => string }).getText())).toEqual(['First', 'Second'])

    model.setProperty('/Root/Labels', [{ text: 'Updated' }])
    await nextTick()
    expect(column.getMultiLabels().map(label => (label as { getText: () => string }).getText())).toEqual(['Updated'])

    column.setBindingContext(model.getContext('/NextRoot'))
    await nextTick()
    expect(column.getMultiLabels().map(label => (label as { getText: () => string }).getText())).toEqual(['Next'])

    column.unbindAggregation('multiLabels')
    expect(column.isBound('multiLabels')).toBe(false)
    expect(column.getMultiLabels()).toEqual([])
    wrapper.unmount()
  })

  it('exposes the deprecated menu aggregation accessors from Column metadata', () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows: [{ Name: 'Alpha' }], selectionMode: 'None' },
      slots: { default: () => h(Ui5TableColumn, { id: 'column-menu-api', property: 'Name' }) },
    })
    const column = wrapper.getComponent(Ui5TableColumn).vm as unknown as Ui5TableColumnApi
    const menu = { type: 'sap.ui.unified.Menu', getId: () => 'column-menu' }

    expect(column.setMenu(menu).getMenu()).toBe(menu)
    expect(column.getMenu()).toBe(menu)
    expect(column.getAggregation('menu')).toBe(menu)
    wrapper.unmount()
  })

  it('matches inherited Element tooltip API and renders string tooltips on column headers', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'None' },
      slots: { default: () => h(Ui5TableColumn, { property: 'Name', label: 'Name', tooltip: 'Column details' }) },
    })
    await nextTick()
    const column = wrapper.getComponent(Ui5TableColumn).vm as unknown as Ui5TableColumnApi
    const header = wrapper.get('.sapUiTableHeaderDataCell')

    expect(column.getTooltip()).toBe('Column details')
    expect(column.getTooltip_AsString()).toBe('Column details')
    expect(column.getTooltip_Text()).toBe('Column details')
    expect(column.getInterface().getId()).toBe(column.getId())
    expect(column.prop('width')).toBe(column.getWidth())
    column.prop('width', '240px')
    expect(column.getWidth()).toBe('240px')
    expect(column.prop('unknownSetting')).toBeUndefined()
    expect(header.attributes('title')).toBe('Column details')

    await column.setTooltip('Updated details')
    await nextTick()
    expect(header.attributes('title')).toBe('Updated details')

    const tooltip = { getText: () => 'Tooltip control text', destroy: vi.fn() }
    column.setTooltip(tooltip)
    await nextTick()
    expect(column.getTooltip()).toBe(tooltip)
    expect(column.getTooltip_AsString()).toBeUndefined()
    expect(column.getTooltip_Text()).toBe('Tooltip control text')
    expect(header.attributes('title')).toBeUndefined()

    column.destroyTooltip()
    expect(tooltip.destroy).toHaveBeenCalledOnce()
    expect(column.getTooltip()).toBeNull()
    wrapper.unmount()
  })

  it('exposes prop-based string labels as live Label controls', async () => {
    const labelText = shallowRef('Product')
    const wrapper = mount(defineComponent({
      setup: () => () => h(Ui5GridTable, { rows, selectionMode: 'None' }, {
        default: () => h(Ui5TableColumn, { property: 'Name', label: labelText.value }),
      }),
    }))
    await nextTick()
    const column = wrapper.getComponent(Ui5TableColumn).vm as any
    const label = column.getLabel()

    expect(label.getText()).toBe('Product')
    expect(wrapper.get('.sapUiTableHeaderDataCell').text()).toBe('Product')

    labelText.value = 'Product name'
    await nextTick()

    expect(column.getLabel()).toBe(label)
    expect(label.getText()).toBe('Product name')
    expect(wrapper.get('.sapUiTableHeaderDataCell').text()).toBe('Product name')
    wrapper.unmount()
  })

  it('renders Vue label content and exposes its text like the Column label aggregation', async () => {
    const label = h('span', { class: 'column-label-control' }, 'Product name')
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'None' },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', sortProperty: 'Name', label }),
      },
    })
    await nextTick()
    const column = wrapper.getComponent(Ui5TableColumn).vm as unknown as Ui5TableColumnApi

    expect(wrapper.get('.sapUiTableHeaderDataCell .column-label-control').text()).toBe('Product name')
    expect(column.getLabel()).toBe(label)
    expect(column.getFieldHelpInfo()).toEqual({ label: 'Product name' })
    expect((wrapper.vm as any).exportData().data).toContain('"Product name"')

    const replacementLabel = h('strong', { class: 'replacement-column-label' }, 'Replacement name')
    column.setLabel(replacementLabel)
    await nextTick()
    expect(wrapper.get('.sapUiTableHeaderDataCell .replacement-column-label').text()).toBe('Replacement name')
    expect(column.getLabel()).toBe(replacementLabel)
    wrapper.unmount()
  })

  it('returns null for unset nullable Column properties and associations', () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'None' },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name' }),
      },
    })
    const column = wrapper.getComponent(Ui5TableColumn).vm as any

    expect(column.getFilterType()).toBeNull()
    expect(column.getMenu()).toBeNull()
    expect(column.getHeaderMenu()).toBeNull()
    const menu = { id: 'column-menu' }
    column.setMenu(menu)
    expect(column.getMenu()).toMatchObject(menu)
    column.destroyMenu()
    expect(column.getMenu()).toBeNull()
    wrapper.unmount()
  })

  it('exposes headerMenu as a UI5 association ID while retaining its Vue menu instance', async () => {
    const menu = { getId: () => 'column-menu', openBy: vi.fn() }
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'None' },
      slots: { default: () => h(Ui5TableColumn, { property: 'Name', headerMenu: menu }) },
    })
    await nextTick()
    const column = wrapper.getComponent(Ui5TableColumn).vm as unknown as Ui5TableColumnApi

    expect(column.getHeaderMenu()).toBe('column-menu')
    expect(column.getAssociation('headerMenu')).toBe('column-menu')
    expect(column.setAssociation('headerMenu', 'column-menu').getAssociation('headerMenu')).toBe('column-menu')
    column.openColumnMenu()
    expect(menu.openBy).toHaveBeenCalledOnce()
    expect(wrapper.getComponent(Ui5TableColumn).emitted('update:headerMenu')).toEqual([['column-menu']])
    wrapper.unmount()
  })

  it('destroys control-valued Column aggregations with their SAP lifecycle methods', () => {
    const label = { destroy: vi.fn() }
    const menu = { destroy: vi.fn() }
    const destroyOrder: string[] = []
    let column: any
    const multiLabels = [
      {
        destroy: vi.fn(() => {
          destroyOrder.push('first')
          expect(column.getMultiLabels()).toEqual([])
        }),
      },
      {
        destroy: vi.fn(() => {
          destroyOrder.push('second')
          expect(column.getMultiLabels()).toEqual([])
        }),
      },
    ]
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'None' },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label, menu, multiLabels }),
      },
    })
    column = wrapper.getComponent(Ui5TableColumn).vm as any
    expect(column.getMenu()).toBe(menu)
    expect(column.getMultiLabels()[0]).toBe(multiLabels[0])
    const addedLabel = { destroy: vi.fn() }
    column.addMultiLabel(addedLabel)
    expect(column.getMultiLabels().at(-1)).toBe(addedLabel)

    column.destroyLabel()
    expect(label.destroy).toHaveBeenCalledOnce()
    expect(column.getLabel()).toBeNull()

    column.destroyMenu()
    expect(menu.destroy).toHaveBeenCalledOnce()
    expect(column.getMenu()).toBeNull()

    column.destroyMultiLabels()
    expect(addedLabel.destroy).toHaveBeenCalledOnce()
    multiLabels.forEach(({ destroy }) => expect(destroy).toHaveBeenCalledOnce())
    expect(destroyOrder).toEqual(['second', 'first'])
    expect(column.getMultiLabels()).toEqual([])
    wrapper.unmount()
  })

  it('routes generic ManagedObject aggregation methods through the Column aggregation API', async () => {
    const menu = { destroy: vi.fn() }
    const firstMultiLabel = 'First'
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'None' },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', multiLabels: [firstMultiLabel] }),
      },
    })
    await nextTick()
    const column = wrapper.getComponent(Ui5TableColumn).vm as unknown as Ui5TableColumnApi

    expect(column.getAggregation('label')).toBeNull()
    expect(column.getAggregation('multiLabels')).toEqual([firstMultiLabel])
    expect(column.indexOfAggregation('label', null)).toBe(-2)

    const secondMultiLabel = 'Second'
    const thirdMultiLabel = 'Third'
    expect(column.addAggregation('multiLabels', secondMultiLabel).getId()).toBe(column.getId())
    column.insertAggregation('multiLabels', thirdMultiLabel, 1)
    expect(column.getAggregation('multiLabels')).toEqual([firstMultiLabel, thirdMultiLabel, secondMultiLabel])
    expect(column.indexOfAggregation('multiLabels', thirdMultiLabel)).toBe(1)
    expect(column.removeAggregation('multiLabels', thirdMultiLabel)).toBe(thirdMultiLabel)
    expect(column.removeAllAggregation('multiLabels')).toEqual([firstMultiLabel, secondMultiLabel])

    const replacementLabel = 'Replacement'
    expect(column.setAggregation('label', replacementLabel).getId()).toBe(column.getId())
    expect((column.getAggregation('label') as { getText?: () => string }).getText?.()).toBe(replacementLabel)
    column.setAggregation('menu', menu)
    expect(column.destroyAggregation('menu').getId()).toBe(column.getId())
    expect(menu.destroy).toHaveBeenCalledOnce()
    expect(column.getAggregation('menu')).toBeNull()
    expect(() => column.addAggregation('label', replacementLabel)).toThrow(/is not multiple/)
    expect(() => column.getAggregation('missing')).toThrow(/does not exist/)
    wrapper.unmount()
  })

  it('matches SAP autoResizeColumn visible indexes and column capability checks', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows: [{ Name: 'Long product name', Other: 'Other content', Locked: 'Locked content' }] },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'Hidden', label: 'Hidden', visible: false, width: '3rem', autoResizable: true }),
          h(Ui5TableColumn, { property: 'Name', label: 'Product', width: '4rem', autoResizable: true }),
          h(Ui5TableColumn, { property: 'Other', label: 'Other', width: '5rem', autoResizable: false }),
          h(Ui5TableColumn, { property: 'Locked', label: 'Locked', width: '6rem', resizable: false, autoResizable: true }),
        ],
      },
    })
    await nextTick()

    const api = wrapper.vm as any
    const columns = wrapper.findAllComponents(Ui5TableColumn).map(column => column.vm as any)
    expect(columns.map(column => column.getIndex())).toEqual([0, 1, 2, 3])
    expect(wrapper.findAll('[data-ui5-column-index]').map(cell => cell.attributes('data-ui5-column-index'))).toEqual(['1', '2', '3', '1', '2', '3'])
    const targetContent = wrapper.findAll('[data-ui5-column-index="1"] .sapMText, [data-ui5-column-index="1"] .sapMLabel')
    for (const node of targetContent)
      Object.defineProperty(node.element, 'scrollWidth', { configurable: true, value: 300 })

    expect(api.autoResizeColumn(0)).toBeUndefined()
    expect(columns[1].getWidth()).toBe('304px')
    expect(wrapper.emitted('columnResize')?.[0]?.[0]).toMatchObject({ column: expect.any(Object), width: '304px', defaultPrevented: false })

    api.autoResizeColumn(1)
    api.autoResizeColumn(2)
    expect(columns[2].getWidth()).toBe('5rem')
    expect(columns[3].getWidth()).toBe('6rem')
    expect(wrapper.emitted('columnResize')).toHaveLength(1)

    columns[1].setWidth('4rem')
    expect(columns[1].autoResize()).toBeUndefined()
    expect(columns[1].getWidth()).toBe('304px')
    expect(wrapper.emitted('columnResize')).toHaveLength(2)
    wrapper.unmount()
  })

  it('measures cloned visible cells for autoResize and removes the temporary detector', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows: [{ Name: 'Long product name' }] },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product', width: '4rem', autoResizable: true }),
      },
    })
    await nextTick()
    const table = wrapper.get('.sapUiTable').element
    const sourceInner = wrapper.get('.sapUiTableCellInner').element as HTMLElement
    sourceInner.id = 'auto-resize-source'
    const originalGetBoundingClientRect = HTMLElement.prototype.getBoundingClientRect
    const clonedCellsSeen: HTMLElement[][] = []
    const measureSpy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this.classList.contains('sapUiTableHiddenSizeDetector') && this.classList.contains('sapUiTableHeaderDataCell') && this.classList.contains('sapUiTableDataCell')) {
        const clones = Array.from(this.children) as HTMLElement[]
        clonedCellsSeen.push(clones)
        return { width: 200, height: 1, top: 0, right: 200, bottom: 1, left: 0, x: 0, y: 0, toJSON: () => ({}) } as DOMRect
      }
      return originalGetBoundingClientRect.call(this)
    })

    try {
      const column = wrapper.getComponent(Ui5TableColumn).vm as any
      column.autoResize()

      expect(column.getWidth()).toBe('204px')
      expect(clonedCellsSeen.length).toBe(1)
      expect(clonedCellsSeen[0].length).toBeGreaterThan(0)
      expect(clonedCellsSeen[0].every(clone => !clone.hasAttribute('id'))).toBe(true)
      expect(table.querySelector('.sapUiTableHiddenSizeDetector.sapUiTableHeaderDataCell.sapUiTableDataCell')).toBeNull()
    }
    finally {
      measureSpy.mockRestore()
      wrapper.unmount()
    }
  })

  it('auto-resizes an eligible column from its resize handle on double click', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows: [{ Name: 'Product value', Locked: 'Locked value' }] },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'Name', label: 'Product', width: '4rem', autoResizable: true }),
          h(Ui5TableColumn, { property: 'Locked', label: 'Locked', width: '6rem', autoResizable: false }),
        ],
      },
    })
    await nextTick()
    const content = wrapper.findAll('[data-ui5-column-index="0"] .sapUiTableCellInner')
    for (const node of content)
      Object.defineProperty(node.element, 'scrollWidth', { configurable: true, value: 220 })
    const tableContainer = wrapper.get('.sapUiTableCnt').element
    Object.defineProperty(tableContainer, 'getBoundingClientRect', {
      configurable: true,
      value: () => ({ width: 400, height: 200, top: 0, right: 400, bottom: 200, left: 0, x: 0, y: 0, toJSON: () => ({}) }),
    })

    await wrapper.findAll('.ui5-grid-table-column-resizer')[0].trigger('dblclick')
    expect((wrapper.findAllComponents(Ui5TableColumn)[0].vm as any).getWidth()).toBe('224px')
    expect(wrapper.emitted('columnResize')).toHaveLength(1)

    await wrapper.findAll('.ui5-grid-table-column-resizer')[1].trigger('dblclick')
    expect((wrapper.findAllComponents(Ui5TableColumn)[1].vm as any).getWidth()).toBe('6rem')
    expect(wrapper.emitted('columnResize')).toHaveLength(1)
    wrapper.unmount()
  })

  it('opens the column menu and fires columnSelect only when the menu opens', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'None' },
      global: { stubs: { teleport: true } },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product', sortProperty: 'Name' }),
      },
    })
    await nextTick()

    await wrapper.get('thead th').trigger('click')
    expect(wrapper.emitted('columnSelect')).toBeUndefined()

    const column = wrapper.getComponent(Ui5TableColumn).vm as any
    const menu = { id: 'product-column-menu' }
    column.openColumnMenu(menu)
    await nextTick()
    expect(wrapper.emitted('columnSelect')?.at(-1)?.[0]).toMatchObject({ column: expect.objectContaining({ property: 'Name' }), defaultPrevented: false })
    expect(wrapper.getComponent(Ui5TableColumn).emitted('columnMenuOpen')?.at(-1)?.[0]).toMatchObject({ menu, defaultPrevented: false })
    expect(wrapper.find('.ui5-grid-table-column-menu .sapUiMnuLst[role="menu"][aria-label="Column menu"]').exists()).toBe(true)
    const sortEventsBeforeMenuAction = wrapper.emitted('sort')?.length ?? 0
    await wrapper.get('[role="menuitem"]').trigger('click')
    expect(wrapper.emitted('sort')).toHaveLength(sortEventsBeforeMenuAction + 1)
    expect(wrapper.find('[role="menu"]').exists()).toBe(false)
  })

  it('fires columnMenuOpen before the menu and honors preventDefault for the API and header menu paths', async () => {
    const menu = { id: 'product-column-menu' }
    let menuWasVisibleWhenOpened = true
    let menuOpener: HTMLElement | undefined
    const onColumnMenuOpen = (event: { menu: unknown, defaultPrevented: boolean, preventDefault: () => void }) => {
      menuWasVisibleWhenOpened = Boolean(document.querySelector('.ui5-grid-table-column-menu'))
      const menuAdapter = event.menu as { openBy?: (element: HTMLElement) => void }
      if (menuOpener)
        menuAdapter.openBy?.(menuOpener)
      event.preventDefault()
    }
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'None' },
      global: { stubs: { teleport: true } },
      slots: {
        default: () => h(Ui5TableColumn, {
          property: 'Name',
          label: 'Product',
          sortProperty: 'Name',
          onColumnMenuOpen,
        }),
      },
    })
    await nextTick()
    const column = wrapper.getComponent(Ui5TableColumn)
    menuOpener = wrapper.get('.sapUiTableHeaderDataCell').element as HTMLElement

    column.vm.openColumnMenu(menu)
    await nextTick()
    expect(menuWasVisibleWhenOpened).toBe(false)
    expect(column.emitted('columnMenuOpen')?.[0]?.[0]).toMatchObject({ menu, defaultPrevented: true })
    expect(wrapper.find('.ui5-grid-table-column-menu').exists()).toBe(false)

    await wrapper.get('.sapUiTableHeaderDataCell').trigger('contextmenu', { clientX: 20, clientY: 20 })
    await nextTick()
    expect(column.emitted('columnMenuOpen')).toHaveLength(2)
    const headerMenuEvent = column.emitted('columnMenuOpen')?.[1]?.[0] as { menu: { openBy?: unknown }, defaultPrevented: boolean }
    expect(headerMenuEvent.defaultPrevented).toBe(true)
    expect(typeof headerMenuEvent.menu.openBy).toBe('function')
    expect(wrapper.find('.ui5-grid-table-column-menu').exists()).toBe(true)
    wrapper.unmount()
  })

  it('exposes the UI5 columnMenuOpen attach, detach, and fire methods', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'None' },
      slots: { default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product' }) },
    })
    await nextTick()
    const column = wrapper.getComponent(Ui5TableColumn).vm as unknown as Ui5TableColumnApi
    const listener = { name: 'listener' }
    const menu = { id: 'programmatic-menu' }
    let openedEvent: Ui5ColumnMenuOpenEvent | undefined
    const handler = function (this: unknown, event: Ui5ColumnMenuOpenEvent) {
      expect(this).toBe(listener)
      openedEvent = event
      event.preventDefault()
    }

    const returnedApi = column.attachColumnMenuOpen(handler, listener).fireColumnMenuOpen({ menu })
    expect(returnedApi.getTooltip).toBeTypeOf('function')
    expect(openedEvent).toMatchObject({ menu, defaultPrevented: true })
    expect(wrapper.getComponent(Ui5TableColumn).emitted('columnMenuOpen')).toHaveLength(1)

    column.detachColumnMenuOpen(handler, listener).fireColumnMenuOpen({ menu })
    expect(wrapper.getComponent(Ui5TableColumn).emitted('columnMenuOpen')).toHaveLength(2)
    expect(openedEvent?.defaultPrevented).toBe(true)
    wrapper.unmount()
  })

  it('exposes inherited EventProvider methods for column events', () => {
    const wrapper = mount(Ui5TableColumn, { props: { property: 'Name' } })
    const column = wrapper.vm as unknown as Ui5TableColumnApi
    const listener = { value: 'listener' }
    const menu = { id: 'generic-menu' }
    let event: Ui5TableColumnManagedObjectEvent | undefined
    const handler = vi.fn(function (this: unknown, currentEvent: Ui5TableColumnManagedObjectEvent, data?: unknown) {
      expect(this).toBe(listener)
      expect(data).toBe('event data')
      event = currentEvent
      currentEvent.preventDefault()
    })

    column.attachEvent('columnMenuOpen', 'event data', handler, listener)
    const parameters = { menu }
    expect(column.fireEvent('columnMenuOpen', parameters, true)).toBe(false)
    expect(handler).toHaveBeenCalledOnce()
    expect(event?.getParameter('menu')).toBe(menu)
    expect(event?.getParameter('id')).toBe(column.getId())
    expect(event?.getParameters()).toBe(parameters)
    expect(column.hasListeners('columnMenuOpen')).toBe(true)
    column.detachEvent('columnMenuOpen', handler, listener).fireEvent('columnMenuOpen', { menu })
    expect(handler).toHaveBeenCalledOnce()
    expect(column.hasListeners('columnMenuOpen')).toBe(false)

    const onceHandler = vi.fn()
    column.attachEventOnce('customEvent', onceHandler).fireEvent('customEvent').fireEvent('customEvent')
    expect(onceHandler).toHaveBeenCalledOnce()

    const reentrantOnceHandler = vi.fn(() => column.fireEvent('reentrantEvent'))
    column.attachEventOnce('reentrantEvent', reentrantOnceHandler).fireEvent('reentrantEvent')
    expect(reentrantOnceHandler).toHaveBeenCalledOnce()

    const booleanOverloadHandler = vi.fn()
    column.attachEvent('booleanOverload', booleanOverloadHandler)
    expect(column.fireEvent('booleanOverload', true)).toBe(true)
    expect(booleanOverloadHandler).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('bubbles Column events to the parent table and honors cancelBubble', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'None' },
      slots: { default: () => h(Ui5TableColumn, { property: 'Name' }) },
    })
    await nextTick()
    const table = wrapper.vm as unknown as Pick<Ui5TableColumnApi, 'attachEvent'>
    const column = wrapper.getComponent(Ui5TableColumn).vm as unknown as Ui5TableColumnApi
    const bubbledHandler = vi.fn()
    table.attachEvent('customColumnEvent', bubbledHandler)

    column.fireEvent('customColumnEvent', {}, false, true)
    expect(bubbledHandler).toHaveBeenCalledOnce()
    expect(bubbledHandler.mock.calls[0][0].getSource().getId()).toBe(column.getId())

    const cancelBubble = vi.fn((event: Ui5TableColumnManagedObjectEvent) => event.cancelBubble())
    const stoppedHandler = vi.fn()
    table.attachEvent('stoppedColumnEvent', stoppedHandler)
    column.attachEvent('stoppedColumnEvent', cancelBubble)
    column.fireEvent('stoppedColumnEvent', {}, false, true)
    expect(cancelBubble).toHaveBeenCalledOnce()
    expect(stoppedHandler).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('releases columnMenuOpen listeners when the column is unmounted', () => {
    const wrapper = mount(Ui5TableColumn, { props: { property: 'Name' } })
    const column = wrapper.vm as unknown as Ui5TableColumnApi
    const handler = vi.fn()
    column.attachColumnMenuOpen(handler)

    wrapper.unmount()
    column.fireColumnMenuOpen()

    expect(handler).not.toHaveBeenCalled()
  })

  it('opens a supplied header menu and honors a canceled columnSelect', async () => {
    let cancelColumnSelect = false
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows,
        selectionMode: 'None',
        onColumnSelect: (event: { preventDefault: () => void }) => {
          if (cancelColumnSelect)
            event.preventDefault()
        },
      },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product', sortProperty: 'Name' }),
      },
    })
    await nextTick()
    const column = wrapper.getComponent(Ui5TableColumn)
    const openBy = vi.fn()
    const menu = { openBy }
    column.vm.openColumnMenu(menu)
    expect(openBy).toHaveBeenCalledWith(wrapper.get('thead [data-ui5-column-index="0"]').element)
    expect(column.emitted('columnMenuOpen')?.at(-1)?.[0]).toMatchObject({ menu, defaultPrevented: false })

    cancelColumnSelect = true
    column.vm.openColumnMenu(menu)
    expect(openBy).toHaveBeenCalledTimes(1)
    expect(column.emitted('columnMenuOpen')).toHaveLength(1)
  })

  it('opens the current menu value after Column API changes instead of the original prop', async () => {
    const originalMenu = { openBy: vi.fn(), destroy: vi.fn() }
    const replacementMenu = { openBy: vi.fn(), destroy: vi.fn() }
    const originalHeaderMenu = { openBy: vi.fn() }
    const replacementHeaderMenu = { openBy: vi.fn() }
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'None' },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'Name', label: 'Product', menu: originalMenu }),
          h(Ui5TableColumn, { property: 'Category', label: 'Category', headerMenu: originalHeaderMenu }),
        ],
      },
    })
    await nextTick()
    const [column, headerMenuColumn] = wrapper.findAllComponents(Ui5TableColumn).map(component => component.vm as any)

    column.setMenu(replacementMenu)
    column.openColumnMenu()
    expect(replacementMenu.openBy).toHaveBeenCalledOnce()
    expect(originalMenu.openBy).not.toHaveBeenCalled()

    column.destroyMenu()
    column.openColumnMenu()
    expect(replacementMenu.destroy).toHaveBeenCalledOnce()
    expect(originalMenu.openBy).not.toHaveBeenCalled()
    expect(column.getMenu()).toBeNull()

    headerMenuColumn.setHeaderMenu(replacementHeaderMenu)
    headerMenuColumn.openColumnMenu()
    expect(replacementHeaderMenu.openBy).toHaveBeenCalledOnce()
    expect(originalHeaderMenu.openBy).not.toHaveBeenCalled()

    headerMenuColumn.setHeaderMenu(null)
    headerMenuColumn.openColumnMenu()
    expect(originalHeaderMenu.openBy).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('routes legacy and modern header menus through their respective open events', async () => {
    const legacyOpenBy = vi.fn()
    const legacyMenu = { openBy: legacyOpenBy }
    const legacyWrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'None' },
      slots: {
        default: () => h(Ui5TableColumn, {
          property: 'Name',
          label: 'Product',
          menu: legacyMenu,
        }),
      },
    })
    await nextTick()
    const legacyColumn = legacyWrapper.getComponent(Ui5TableColumn)
    const legacyHeader = legacyWrapper.get('.sapUiTableHeaderDataCell').element
    await legacyWrapper.get('.sapUiTableHeaderDataCell').trigger('contextmenu', { clientX: 24, clientY: 24 })
    expect(legacyOpenBy).toHaveBeenCalledWith(legacyHeader)
    expect(legacyColumn.emitted('columnMenuOpen')).toHaveLength(1)
    legacyWrapper.unmount()

    const modernOpenBy = vi.fn()
    const modernLegacyOpenBy = vi.fn()
    const modernHeaderMenu = { openBy: modernOpenBy, getAriaHasPopupType: () => 'Dialog' }
    const modernLegacyMenu = { openBy: modernLegacyOpenBy }
    const onColumnSelect = vi.fn()
    const modernWrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'None', onColumnSelect },
      slots: {
        default: () => h(Ui5TableColumn, {
          property: 'Name',
          label: 'Product',
          menu: modernLegacyMenu,
          headerMenu: modernHeaderMenu,
        }),
      },
    })
    await nextTick()
    const modernColumn = modernWrapper.getComponent(Ui5TableColumn)
    const modernHeader = modernWrapper.get('.sapUiTableHeaderDataCell').element
    expect(modernWrapper.get('.sapUiTableHeaderDataCell').attributes('aria-haspopup')).toBe('dialog')
    await modernWrapper.get('.sapUiTableHeaderDataCell').trigger('contextmenu', { clientX: 24, clientY: 24 })
    expect(modernOpenBy).toHaveBeenCalledWith(modernHeader)
    expect(modernLegacyOpenBy).not.toHaveBeenCalled()
    expect(onColumnSelect).not.toHaveBeenCalled()
    expect(modernColumn.emitted('columnMenuOpen')).toBeUndefined()
    ;(modernColumn.vm as any).openColumnMenu()
    expect(modernOpenBy).toHaveBeenCalledTimes(2)
    expect(modernLegacyOpenBy).not.toHaveBeenCalled()
    expect(onColumnSelect).not.toHaveBeenCalled()
    modernWrapper.unmount()
  })

  it('does not open a legacy column context menu from a spanning header cell', async () => {
    const onColumnSelect = vi.fn()
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'None', showColumnVisibilityMenu: true, onColumnSelect },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'Name', label: 'Products', headerSpan: [2, 1] }),
          h(Ui5TableColumn, { property: 'Quantity', label: 'Quantity', headerSpan: [2, 1] }),
          h(Ui5TableColumn, { property: 'Status', label: 'Status' }),
        ],
      },
    })
    await nextTick()

    const spanningHeader = wrapper.get('.sapUiTableHeaderDataCell[data-ui5-header-row-index="0"][data-ui5-column-index="0"]')
    expect((spanningHeader.element as HTMLTableCellElement).colSpan).toBe(2)
    await spanningHeader.trigger('contextmenu', { clientX: 24, clientY: 24 })

    expect(onColumnSelect).toHaveBeenCalledOnce()
    expect(wrapper.find('.ui5-grid-table-column-menu').exists()).toBe(false)
    expect(wrapper.findComponent(Ui5TableColumn).emitted('columnMenuOpen')).toBeUndefined()
    wrapper.unmount()
  })

  it('closes menus on other columns before opening the selected column menu', async () => {
    const firstMenu = { openBy: vi.fn(), close: vi.fn() }
    const secondMenu = { openBy: vi.fn(), close: vi.fn() }
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'None' },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'Name', label: 'Product', headerMenu: firstMenu }),
          h(Ui5TableColumn, { property: 'Category', label: 'Category', headerMenu: secondMenu }),
        ],
      },
    })
    await nextTick()

    const columns = wrapper.findAllComponents(Ui5TableColumn)
    columns[0]!.vm.openColumnMenu()
    expect(firstMenu.openBy).toHaveBeenCalledOnce()
    expect(secondMenu.close).toHaveBeenCalledOnce()

    columns[1]!.vm.openColumnMenu()
    expect(firstMenu.close).toHaveBeenCalledOnce()
    expect(secondMenu.openBy).toHaveBeenCalledOnce()
    expect(secondMenu.close).toHaveBeenCalledOnce()

    await wrapper.get('.sapUiTableHeaderDataCell[data-ui5-column-index="0"]').trigger('contextmenu', { clientX: 20, clientY: 20 })
    expect(secondMenu.close).toHaveBeenCalledTimes(2)
    expect(firstMenu.openBy).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })

  it('renders multi-label headers and header spans across the matching column levels', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'None' },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'Name', label: 'Name', multiLabels: ['Products', 'Name'], headerSpan: [2, 1] }),
          h(Ui5TableColumn, { property: 'Quantity', label: 'Quantity', multiLabels: ['Products', 'Quantity'], headerSpan: [2, 1] }),
          h(Ui5TableColumn, { property: 'Status', label: 'Status' }),
        ],
      },
    })
    await nextTick()

    const headerRows = wrapper.findAll('thead tr')
    expect(headerRows).toHaveLength(2)
    expect(headerRows.map(row => row.attributes('aria-rowindex'))).toEqual(['1', '2'])
    expect(headerRows[0].findAll('th').map(cell => cell.text())).toEqual(['Products', 'Status'])
    expect(headerRows[0].find('th').attributes('colspan')).toBe('2')
    expect(headerRows[1].findAll('th').map(cell => cell.text())).toEqual(['Name', 'Quantity', ''])
    expect(wrapper.find('[role="grid"]').attributes('aria-rowcount')).toBe(String(Math.max(rows.length, 10) + 2))
    expect(wrapper.find('.sapUiTableContentRow').attributes('aria-rowindex')).toBe('3')
  })

  it('renders default header labels with the pinned sap.m.Label DOM structure', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows: rows.slice(0, 1), selectionMode: 'None' },
      slots: { default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product' }) },
    })
    await nextTick()

    const label = wrapper.get('.sapUiTableHeaderDataCell .sapMLabel')
    expect(label.element.tagName).toBe('SPAN')
    expect(label.find('.sapMLabelInner').exists()).toBe(true)
    expect(label.find('.sapMLabelTextWrapper > bdi.sapUiSelectable').text()).toBe('Product')
    expect(label.find('.sapMLabelColonAndRequired').attributes('aria-hidden')).toBe('true')
  })

  it('announces required headers and fixed columns to assistive technology', async () => {
    const requiredLabel = { getText: () => 'Product', getRequired: () => true }
    const wrapper = mount(Ui5GridTable, {
      props: { rows: rows.slice(0, 1), selectionMode: 'None', fixedColumnCount: 1 },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'Name', label: requiredLabel }),
          h(Ui5TableColumn, { property: 'ProductId', label: 'ID' }),
        ],
      },
    })
    await nextTick()

    const tableId = wrapper.get('[role="grid"]').attributes('id')!
    const headers = wrapper.findAll('th.sapUiTableHeaderDataCell')
    const requiredFixedLabelIds = headers[0]!.attributes('aria-labelledby')!.split(' ')
    expect(requiredFixedLabelIds).toContain(`${tableId}-header-label-0-0`)
    expect(requiredFixedLabelIds).toContain(`${tableId}-ariafixedcolumn`)
    expect(requiredFixedLabelIds).toContain(`${tableId}-ariarequired`)
    expect(wrapper.get(`#${tableId}-ariafixedcolumn`).text()).toBe(getUi5GridTableMessages('en').TBL_FIXED_COLUMN)
    expect(wrapper.get(`#${tableId}-ariarequired`).text()).toBe(getUi5GridTableMessages('en').TBL_COL_REQUIRED)
    expect(headers[1]!.attributes('aria-labelledby')).not.toContain(`${tableId}-ariafixedcolumn`)
    expect(headers[1]!.attributes('aria-labelledby')).not.toContain(`${tableId}-ariarequired`)

    ;(wrapper.vm as any).setFixedColumnCount(0)
    await nextTick()
    expect(wrapper.find(`#${tableId}-ariafixedcolumn`).exists()).toBe(false)
    expect(headers[0]!.attributes('aria-labelledby')).not.toContain(`${tableId}-ariafixedcolumn`)
    wrapper.unmount()
  })

  it('supports control content and the full multi-label aggregation API', async () => {
    const first = h('strong', { class: 'multi-label-control' }, 'Products')
    const second = 'Name'
    const wrapper = mount(Ui5GridTable, {
      props: { rows: rows.slice(0, 1), selectionMode: 'None' },
      slots: { default: () => h(Ui5TableColumn, { property: 'Name', multiLabels: [first, second] }) },
    })
    await nextTick()

    const column = wrapper.getComponent(Ui5TableColumn).vm as unknown as Ui5TableColumnApi
    expect((column.getParent() as { isA: (typeName: string) => boolean }).isA('sap.ui.table.Table')).toBe(true)
    expect(column.getLabel()).toBeNull()
    expect(wrapper.find('.multi-label-control').element.tagName).toBe('STRONG')
    expect(wrapper.find('.multi-label-control').text()).toBe('Products')
    expect(wrapper.findAll('thead tr')[1].text()).toContain('Name')
    expect(column.getMultiLabels()).toEqual([first, second])
    expect(column.indexOfMultiLabel(second)).toBe(1)
    expect('setMultiLabels' in column).toBe(false)

    const inserted = h('em', { class: 'inserted-multi-label' }, 'Catalog')
    expect(column.insertMultiLabel(inserted, 1)).toBeTruthy()
    await nextTick()
    expect(wrapper.find('.inserted-multi-label').text()).toBe('Catalog')
    expect(column.insertMultiLabel(first, 3)).toBeTruthy()
    expect(column.getMultiLabels()).toEqual([inserted, second, first])
    expect(column.addMultiLabel('Extra')).toBeTruthy()
    expect(column.getMultiLabels()).toEqual([inserted, second, first, 'Extra'])
    expect(column.addMultiLabel(first)).toBeTruthy()
    expect(column.getMultiLabels()).toEqual([inserted, second, 'Extra', first])
    expect(column.removeMultiLabel(1)).toBe(second)
    const idLabel = h('span', { id: 'id-multi-label' }, 'Removable by ID')
    column.addMultiLabel(idLabel)
    expect(column.removeMultiLabel('id-multi-label')).toBe(idLabel)
    expect(column.removeMultiLabel(inserted)).toBe(inserted)
    expect(column.removeMultiLabel('missing')).toBeNull()
    expect(column.removeAllMultiLabels()).toEqual(['Extra', first])
    expect(column.getMultiLabels()).toEqual([])
    column.addMultiLabel('Again')
    expect(column.destroyMultiLabels()).toBeTruthy()
    expect(column.getMultiLabels()).toEqual([])

    wrapper.unmount()
  })

  it('renders and destroys the private column action aggregation', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows: rows.slice(0, 1), selectionMode: 'None' },
      slots: { default: () => [
        h(Ui5TableColumn, { property: 'Name', label: 'Product', headerSpan: 2 }),
        h(Ui5TableColumn, { property: 'ProductId', label: 'ID' }),
      ] },
    })
    await nextTick()

    const column = wrapper.getComponent(Ui5TableColumn).vm as any
    const action = h('button', { id: 'private-column-action', type: 'button' }, 'Generate')
    expect(column.setAggregation('_action', action)).toBeTruthy()
    await nextTick()

    const header = wrapper.get('th[data-ui5-column-index="0"]')
    expect(column.getAggregation('_action')).toBe(action)
    expect(header.find('#private-column-action').exists()).toBe(true)
    expect(header.element.textContent!.indexOf('Generate')).toBeLessThan(header.element.textContent!.indexOf('Product'))

    expect(column.destroyAggregation('_action')).toBeTruthy()
    await nextTick()
    expect(header.find('#private-column-action').exists()).toBe(false)
    wrapper.unmount()
  })

  it('parents and detaches managed label, menu, and multi-label aggregations', () => {
    const wrapper = mount(Ui5TableColumn, { props: { property: 'Name' } })
    const column = wrapper.vm as any
    const makeControl = () => ({
      setParent: vi.fn(),
      destroy: vi.fn(),
      getText: () => 'Label',
    })
    const label = makeControl()
    const replacementLabel = makeControl()
    const menu = makeControl()
    const action = makeControl()
    const multiLabel = makeControl()

    column.setLabel(label)
    expect(label.setParent).toHaveBeenLastCalledWith(column)
    column.setLabel(replacementLabel)
    expect(label.setParent).toHaveBeenLastCalledWith(null)
    expect(replacementLabel.setParent).toHaveBeenLastCalledWith(column)
    column.setMenu(menu)
    expect(menu.setParent).toHaveBeenLastCalledWith(column)
    column.setAggregation('_action', action)
    expect(action.setParent).toHaveBeenCalledWith(expect.objectContaining({ isA: expect.any(Function) }))
    column.addMultiLabel(multiLabel)
    expect(multiLabel.setParent).toHaveBeenLastCalledWith(column)
    expect(column.removeMultiLabel(multiLabel)).toBe(multiLabel)
    expect(multiLabel.setParent).toHaveBeenLastCalledWith(null)

    column.destroyLabel()
    column.destroyMenu()
    column.destroyAggregation('_action')
    expect(replacementLabel.setParent).toHaveBeenLastCalledWith(null)
    expect(replacementLabel.destroy).toHaveBeenCalledOnce()
    expect(menu.setParent).toHaveBeenLastCalledWith(null)
    expect(menu.destroy).toHaveBeenCalledOnce()
    expect(action.setParent).toHaveBeenLastCalledWith(null)
    expect(action.destroy).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('parents and detaches controls supplied through reactive Column aggregation props', async () => {
    const makeControl = () => ({ setParent: vi.fn(), destroy: vi.fn(), getText: () => 'Label' })
    const label = makeControl()
    const multiLabel = makeControl()
    const menu = makeControl()
    const wrapper = mount(Ui5TableColumn, {
      props: { property: 'Name', label, multiLabels: [multiLabel], menu },
    })
    const column = wrapper.vm as any

    expect(label.setParent).toHaveBeenLastCalledWith(column)
    expect(multiLabel.setParent).toHaveBeenLastCalledWith(column)
    expect(menu.setParent).toHaveBeenLastCalledWith(column)

    const nextLabel = makeControl()
    await wrapper.setProps({ label: nextLabel })
    expect(label.setParent).toHaveBeenLastCalledWith(null)
    expect(nextLabel.setParent).toHaveBeenLastCalledWith(column)
    expect(label.destroy).not.toHaveBeenCalled()
    wrapper.unmount()
    expect(nextLabel.setParent).toHaveBeenLastCalledWith(null)
    expect(nextLabel.destroy).toHaveBeenCalledOnce()
    expect(multiLabel.setParent).toHaveBeenLastCalledWith(null)
    expect(multiLabel.destroy).toHaveBeenCalledOnce()
    expect(menu.setParent).toHaveBeenLastCalledWith(null)
    expect(menu.destroy).toHaveBeenCalledOnce()
  })

  it('reports the larger of the bound data and RowMode slot count in the grid row count', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows: rows.slice(0, 2), visibleRowCount: 4 },
      slots: { default: () => h(Ui5TableColumn, { property: 'Name', label: 'Name' }) },
    })
    await nextTick()

    expect(wrapper.get('[role="grid"]').attributes('aria-rowcount')).toBe('5')
    wrapper.unmount()
  })

  it('omits placeholder rows from ARIA row count when NoData is visible and includes them when it is disabled', async () => {
    const noDataWrapper = mount(Ui5GridTable, {
      props: { rows: [], visibleRowCount: 4 },
      slots: { default: () => h(Ui5TableColumn, { property: 'Name', label: 'Name' }) },
    })
    await nextTick()
    expect(noDataWrapper.get('[role="grid"]').attributes('aria-rowcount')).toBe('1')
    noDataWrapper.unmount()

    const noDataDisabledWrapper = mount(Ui5GridTable, {
      props: { rows: [], visibleRowCount: 4, showNoData: false },
      slots: { default: () => h(Ui5TableColumn, { property: 'Name', label: 'Name' }) },
    })
    await nextTick()
    expect(noDataDisabledWrapper.get('[role="grid"]').attributes('aria-rowcount')).toBe('5')
    noDataDisabledWrapper.unmount()
  })

  it('describes the current selection mode to assistive technology', async () => {
    const previousLanguage = document.documentElement.lang
    document.documentElement.lang = 'de'
    const wrapper = mount(Ui5GridTable, {
      attrs: { 'aria-describedby': 'application-help' },
      props: { id: 'products-selection-table', rows, selectionMode: 'MultiToggle' },
      slots: { default: () => h(Ui5TableColumn, { property: 'Name', label: 'Name' }) },
    })
    const api = wrapper.vm as any

    try {
      await nextTick()
      const grid = wrapper.get('[role="grid"]')
      const descriptionId = 'products-selection-table-ariaselection'
      expect(grid.attributes('aria-describedby')).toBe(`application-help ${descriptionId}`)
      expect(wrapper.get(`#${descriptionId}`).text()).toBe('Tabelle mit aktivierter Mehrfachauswahl')
      expect(wrapper.get(`#${descriptionId}`).attributes('aria-hidden')).toBe('true')
      expect(wrapper.get(`#${descriptionId}`).classes()).toContain('sapUiInvisibleText')

      api.setSelectionMode('Single')
      await nextTick()
      expect(wrapper.get('[role="grid"]').attributes('aria-describedby')).toBe(`application-help ${descriptionId}`)
      expect(wrapper.get(`#${descriptionId}`).text()).toBe('Tabelle mit aktivierter Einzelauswahl')

      api.setSelectionMode('None')
      await nextTick()
      expect(wrapper.get('[role="grid"]').attributes('aria-describedby')).toBe('application-help')
      expect(wrapper.find(`#${descriptionId}`).exists()).toBe(false)
    }
    finally {
      wrapper.unmount()
      document.documentElement.lang = previousLanguage
    }
  })

  it('labels the overlay and hides covered table content from assistive technology', async () => {
    const previousLanguage = document.documentElement.lang
    document.documentElement.lang = 'de'
    const wrapper = mount(Ui5GridTable, {
      props: { id: 'overlay-products-table', rows, showOverlay: false, ariaLabelledBy: ['external-table-label'], footer: 'Totals' },
      slots: {
        title: () => h('span', 'Products'),
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Name' }),
      },
    })

    try {
      await nextTick()
      const overlay = wrapper.get('#overlay-products-table-overlay')
      expect(overlay.attributes('role')).toBe('region')
      expect(overlay.attributes('tabindex')).toBe('0')
      expect((overlay.element as HTMLElement).style.display).toBe('none')
      expect(overlay.attributes('aria-labelledby')).toBe('external-table-label overlay-products-table-title overlay-products-table-ariainvalid')
      expect(wrapper.attributes('aria-labelledby')).toBe('external-table-label overlay-products-table-title')
      const rowSelector = wrapper.get('.ui5-grid-table-row-header .sapUiTableRowSelectionCell[data-ui5-row-index="0"]')
      expect(rowSelector.attributes('role')).toBe('gridcell')
      expect(rowSelector.attributes('aria-label')).toBe('Elementauswahl')
      expect(rowSelector.attributes('aria-selected')).toBeUndefined()
      expect(rowSelector.attributes('aria-describedby')).toBeUndefined()
      expect(wrapper.get('#overlay-products-table-ariainvalid').text()).toBe('Ungültige Tabelle')
      expect(wrapper.get('#overlay-products-table-ariainvalid').attributes('aria-hidden')).toBe('true')

      const covered = wrapper.findAll('[data-sap-ui-table-acc-covered="overlay"]')
      expect(covered).toHaveLength(3)
      expect(covered.every(element => element.attributes('aria-hidden') === undefined)).toBe(true)

      ;(wrapper.vm as any).setShowOverlay(true)
      await nextTick()
      expect(overlay.attributes('tabindex')).toBe('0')
      expect((overlay.element as HTMLElement).style.display).toBe('block')
      expect(covered.every(element => element.attributes('aria-hidden') === 'true')).toBe(true)

      ;(wrapper.vm as any).setShowOverlay(false)
      await nextTick()
      expect(covered.every(element => element.attributes('aria-hidden') === undefined)).toBe(true)

      const noDataWrapper = mount(Ui5GridTable, {
        props: { id: 'overlay-empty-table', rows: [], showOverlay: true },
        slots: { default: () => h(Ui5TableColumn, { property: 'Name', label: 'Name' }) },
      })
      await nextTick()
      expect(noDataWrapper.get('.sapUiTableCtrlEmpty').attributes('data-sap-ui-table-acc-covered')).toBe('overlay')
      expect(noDataWrapper.get('.sapUiTableCtrlEmpty').attributes('aria-hidden')).toBe('true')
      noDataWrapper.unmount()
    }
    finally {
      wrapper.unmount()
      document.documentElement.lang = previousLanguage
    }
  })

  it('reports SAP grid column indices for selection, data, and row-action cells', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'MultiToggle', rowActionCount: 2 },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'Name', label: 'Name' }),
          h(Ui5TableColumn, { property: 'Category', label: 'Category' }),
        ],
        rowAction: () => h('button', { type: 'button' }, 'Open'),
      },
    })
    await nextTick()

    expect(wrapper.get('[role="grid"]').attributes('aria-colcount')).toBe('4')
    expect(wrapper.get('[role="grid"]').attributes('aria-multiselectable')).toBe('true')
    expect(wrapper.get('.sapUiTableRowSelectionHeaderCell').attributes('aria-colindex')).toBe('1')
    expect(wrapper.findAll('.sapUiTableHeaderDataCell').map(cell => cell.attributes('aria-colindex'))).toEqual(['2', '3'])
    expect(wrapper.get('.sapUiTableRowSelectionCell[data-ui5-row-index="0"]').attributes('aria-colindex')).toBe('1')
    expect(wrapper.findAll('.sapUiTableDataCell[data-ui5-row-index="0"]').map(cell => cell.attributes('aria-colindex'))).toEqual(['2', '3'])
    expect(wrapper.get('.sapUiTableRowActionHeaderCell').attributes('aria-colindex')).toBe('4')
    expect(wrapper.get('.sapUiTableRowActionHeaderCell').attributes('id')).toBe(`${wrapper.attributes('id')}-rowacthdr`)
    expect(wrapper.get('.sapUiTableRowActionHeaderCell').attributes('aria-label')).toBe('Row Actions')
    expect(wrapper.get('.sapUiTableRowActionCell[data-ui5-row-index="0"]').attributes('aria-colindex')).toBe('4')
    expect(wrapper.get('.sapUiTableRowActionCell[data-ui5-row-index="0"]').attributes('aria-labelledby')).toBe(`${wrapper.attributes('id')}-rowacthdr`)
    wrapper.unmount()

    const noSelectorWrapper = mount(Ui5GridTable, {
      props: { rows, selectionMode: 'None', rowActionCount: 1 },
      slots: {
        default: () => [
          h(Ui5TableColumn, { property: 'Name', label: 'Name' }),
          h(Ui5TableColumn, { property: 'Category', label: 'Category' }),
        ],
        rowAction: () => h('button', { type: 'button' }, 'Open'),
      },
    })
    await nextTick()
    expect(noSelectorWrapper.get('[role="grid"]').attributes('aria-colcount')).toBe('3')
    expect(noSelectorWrapper.find('[role="treegrid"]').exists()).toBe(false)
    expect(noSelectorWrapper.get('.sapUiTableHeaderDataCell').attributes('aria-colindex')).toBe('1')
    expect(noSelectorWrapper.get('.sapUiTableRowActionHeaderCell').attributes('aria-colindex')).toBe('3')
    expect(noSelectorWrapper.get('[role="grid"]').attributes('aria-multiselectable')).toBeUndefined()
    noSelectorWrapper.unmount()
  })

  it('localizes row-selector column header ARIA labels from the pinned UI5 messages', async () => {
    const previousLanguage = document.documentElement.lang
    let selectionWrapper: ReturnType<typeof mount> | undefined
    let groupingWrapper: ReturnType<typeof mount> | undefined
    try {
      document.documentElement.lang = 'de'
      selectionWrapper = mount(Ui5GridTable, {
        props: { id: 'localized-selection-header', rows, selectionMode: 'MultiToggle' },
        slots: { default: () => h(Ui5TableColumn, { property: 'Name', label: 'Name' }) },
      })
      await nextTick()

      expect(selectionWrapper.get('.sapUiTableRowSelectionHeaderCell').attributes('aria-label')).toBe('Auswahlspalte')
      selectionWrapper.unmount()
      selectionWrapper = undefined

      groupingWrapper = mount(Ui5GridTable, {
        props: { id: 'localized-grouping-header', rows, selectionMode: 'None', enableGrouping: true, groupBy: 'Category' },
        slots: { default: () => h(Ui5TableColumn, { property: 'Category', label: 'Category', grouped: true }) },
      })
      await nextTick()

      expect(groupingWrapper.get('.sapUiTableRowSelectionHeaderCell').attributes('aria-label')).toBe('Zeilenkopf')
    }
    finally {
      selectionWrapper?.unmount()
      groupingWrapper?.unmount()
      document.documentElement.lang = previousLanguage
    }
  })
})
