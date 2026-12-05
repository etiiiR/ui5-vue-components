import type { Ui5P13nChangeEvent, Ui5P13nPanelItem } from '../../packages/ui5-vue/src/ui5P13nPanels'
import { describe, expect, it, vi } from 'vitest'
import { Ui5P13nGroupPanelModel, Ui5P13nPopupModel, Ui5P13nQueryPanelModel, Ui5P13nSelectionPanelModel, Ui5P13nSortPanelModel } from '../../packages/ui5-vue/src/ui5P13nPanels'

function fields(): Ui5P13nPanelItem[] {
  return [
    { name: 'name', label: 'Name', visible: true },
    { name: 'city', label: 'City', visible: false },
    { name: 'zip', label: 'Zip', visible: false },
    { name: 'age', label: 'Age', visible: true },
  ]
}
function track(model: { attachChange: (listener: (event: Ui5P13nChangeEvent) => void) => unknown }) {
  const events: Ui5P13nChangeEvent[] = []
  model.attachChange(event => events.push(event))
  return events
}

describe('sap.m.p13n.SelectionPanel', () => {
  it('keeps the state, active items and selected fields', () => {
    const panel = new Ui5P13nSelectionPanelModel().setP13nData(fields())
    expect(panel.getP13nData()).toHaveLength(4)
    expect(panel.getP13nData(true).map(item => item.name)).toEqual(['name', 'age'])
    expect(panel.getSelectedFields()).toEqual(['name', 'age'])
    expect(panel.getItemByKey('zip')?.label).toBe('Zip')
    expect(panel.selectedCount).toBe(2)
  })
  it('fires Add / Remove for a single row and selects it', () => {
    const panel = new Ui5P13nSelectionPanelModel().setP13nData(fields())
    const events = track(panel)
    panel.selectionChange(['city'], true)
    panel.selectionChange(['name'], false)
    expect(events.map(e => e.reason)).toEqual(['Add', 'Remove'])
    expect(panel.getItemByKey('city')?.visible).toBe(true)
    expect(panel.selectedName).toBe('name')
  })
  it('fires SelectAll / DeselectAll on the visible rows, RangeSelect when filtered or partial', () => {
    const panel = new Ui5P13nSelectionPanelModel().setP13nData(fields())
    const events = track(panel)
    panel.selectionChange([], true, { selectAll: true })
    expect(events[0]!.reason).toBe('SelectAll')
    expect(panel.getSelectedFields()).toHaveLength(4)
    panel.selectionChange(['name', 'city'], false)
    expect(events[1]!.reason).toBe('DeselectAll')
    expect(panel.getSelectedFields()).toEqual([])
    panel.searchText = 'ci'
    panel.selectionChange([], true, { selectAll: true })
    expect(events[2]!.reason).toBe('RangeSelect')
    panel.searchText = ''
    panel.selectionChange(['zip', 'age'], true)
    expect(events[3]!.reason).toBe('RangeSelect')
    panel.selectionChange(['zip'], false, { shiftKey: true })
    expect(events[4]!.reason).toBe('RangeSelect')
  })
  it('filters by search text and "show selected" and moves rows within the visible rows', () => {
    const panel = new Ui5P13nSelectionPanelModel().setP13nData(fields())
    const events = track(panel)
    panel.showSelectedOnly = true
    expect(panel.visibleItems.map(item => item.name)).toEqual(['name', 'age'])
    panel.showSelectedOnly = false
    panel.selectedName = 'age'
    expect(panel.moveButtonsEnabled()).toEqual({ up: true, down: false })
    expect(panel.moveSelected('Up')).toBe(true)
    expect(panel.getP13nData().map(item => item.name)).toEqual(['name', 'city', 'age', 'zip'].toSorted((a, b) => ['name', 'city', 'age', 'zip'].indexOf(a) - ['name', 'city', 'age', 'zip'].indexOf(b)))
    expect(events.at(-1)).toMatchObject({ reason: 'Move' })
    expect(panel.moveItem('age', 2)).toBe(false)
    panel.moveItem('age', 0)
    expect(panel.getP13nData()[0]!.name).toBe('age')
    panel.onReset()
    expect(panel.searchText).toBe('')
  })
})

describe('sap.m.p13n.SortPanel and GroupPanel', () => {
  const sortFields = (): Ui5P13nPanelItem[] => [
    { name: 'name', label: 'Name', sorted: true, descending: false },
    { name: 'city', label: 'City', sorted: false },
    { name: 'age', label: 'Age', sorted: false },
  ]
  it('builds a row per sorted item and an empty row, and enables only free items', () => {
    const panel = new Ui5P13nSortPanelModel().setP13nData(sortFields())
    expect(panel.rows.map(row => row.key)).toEqual(['name', ''])
    expect(panel.availableItems(0).map(item => item.enabled)).toEqual([true, true, true])
    expect(panel.availableItems(1).map(item => item.enabled)).toEqual([false, true, true])
    expect(panel.removeVisible(0)).toBe(true)
    expect(panel.removeVisible(1)).toBe(false)
  })
  it('selecting a key adds the sort, fires Add and SortOrder and appends an empty row', () => {
    const panel = new Ui5P13nSortPanelModel().setP13nData(sortFields())
    const events = track(panel)
    panel.selectKey(1, 'city', true)
    expect(events.map(e => e.reason)).toEqual(['Add', 'SortOrder'])
    expect(panel.getItemByKey('city')).toMatchObject({ sorted: true, descending: true })
    expect(panel.rows.map(row => row.key)).toEqual(['name', 'city', ''])
    panel.changeOrder('name', true)
    expect(events.at(-1)).toMatchObject({ reason: 'SortOrder' })
  })
  it('replaces a key in a row, removes rows and keeps one empty row', () => {
    const panel = new Ui5P13nSortPanelModel().setP13nData(sortFields())
    const events = track(panel)
    panel.selectKey(0, 'age')
    expect(events.slice(0, 2).map(e => `${e.reason}:${(e.item as Ui5P13nPanelItem).name}`)).toEqual(['Remove:name', 'Add:age'])
    expect(panel.getItemByKey('name')?.sorted).toBe(false)
    panel.removeRow(0)
    expect(panel.rows.map(row => row.key)).toEqual([''])
    expect(panel.getP13nData(true)).toHaveLength(0)
  })
  it('does not add rows when all entries are used or the query limit is reached', () => {
    const all = new Ui5P13nSortPanelModel().setP13nData([{ name: 'a', label: 'A', sorted: true }])
    expect(all.rows).toEqual([])
    const limited = new Ui5P13nSortPanelModel()
    limited.queryLimit = 1
    limited.setP13nData(sortFields())
    expect(limited.rows.map(row => row.key)).toEqual(['name'])
  })
  it('moves rows but not the template row', () => {
    const panel = new Ui5P13nSortPanelModel().setP13nData([{ name: 'a', label: 'A', sorted: true }, { name: 'b', label: 'B', sorted: true }, { name: 'c', label: 'C', sorted: false }])
    const events = track(panel)
    expect(panel.rows.map(row => row.key)).toEqual(['a', 'b', ''])
    expect(panel.moveRow(0, 1)).toBe(true)
    expect(panel.rows.map(row => row.key)).toEqual(['b', 'a', ''])
    expect(events[0]).toMatchObject({ reason: 'Move' })
    expect(panel.moveRow(2, 0)).toBe(false)
  })
  it('the group panel changes showIfGrouped and uses the grouped attribute', () => {
    const panel = new Ui5P13nGroupPanelModel().setP13nData([{ name: 'city', label: 'City', grouped: true, showIfGrouped: false }, { name: 'age', label: 'Age', grouped: false }])
    const events = track(panel)
    expect(panel.rows.map(row => row.key)).toEqual(['city', ''])
    panel.changeShowIfGrouped('city', true)
    expect(events[0]).toMatchObject({ reason: 'showifgrouped', item: { name: 'city', showIfGrouped: true } })
    expect(new Ui5P13nQueryPanelModel('grouped').presenceAttribute).toBe('grouped')
  })
})

describe('sap.m.p13n.Popup', () => {
  it('requires a source in Popover mode and opens', () => {
    const popup = new Ui5P13nPopupModel()
    popup.open()
    expect(popup.isOpen).toBe(true)
    const popover = new Ui5P13nPopupModel()
    popover.mode = 'Popover'
    expect(() => popover.open()).toThrow('Please provide a source control!')
    popover.open({ source: {}, enableReset: true })
    expect(popover.resetEnabled).toBe(true)
  })
  it('closes with the reason, calling onBeforeClose of the panels', async () => {
    const onBeforeClose = vi.fn()
    const popup = new Ui5P13nPopupModel()
    popup.panels = [{ onBeforeClose }]
    popup.open()
    expect(await popup.close('Cancel')).toBe(true)
    expect(onBeforeClose).toHaveBeenCalledWith('Cancel')
    expect(popup.closeReasons).toEqual(['Cancel'])
    expect(await popup.close('Ok')).toBe(false)
  })
  it('validates before Ok: false keeps it open, a thrown error does not trap the user, Cancel skips validation', async () => {
    const popup = new Ui5P13nPopupModel()
    popup.validateBeforeClose = vi.fn(async () => false)
    popup.open()
    expect(await popup.close('Ok')).toBe(false)
    expect(popup.isOpen).toBe(true)
    expect(await popup.close('Escape')).toBe(true)
    const throwing = new Ui5P13nPopupModel()
    throwing.validateBeforeClose = () => {
      throw new Error('boom')
    }
    throwing.open()
    expect(await throwing.close('Ok')).toBe(true)
  })
  it('resets the panels and calls the reset function', () => {
    const onReset = vi.fn()
    const reset = vi.fn()
    const popup = new Ui5P13nPopupModel()
    popup.panels = [{ onReset }]
    popup.reset = reset
    popup.resetPanels()
    expect(onReset).toHaveBeenCalled()
    expect(reset).toHaveBeenCalled()
  })
})
