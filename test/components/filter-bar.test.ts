import type { Ui5FilterBarItem } from '../../packages/ui5-vue/src/ui5FilterBar'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import {
  ui5FilterBarAdvancedGroups,
  ui5FilterBarContainerStyle,
  ui5FilterBarFlatItems,
  ui5FilterBarIdentifier,
  ui5FilterBarLabelId,
  ui5FilterBarMaxItemWidth,
  ui5FilterBarNonAdvancedLayout,
  ui5FilterBarSpacerCount,
} from '../../packages/ui5-vue/src/ui5FilterBar'
import Ui5FilterBar from '../../packages/ui5-vue/src/Ui5FilterBar.vue'
import {
  addUi5AdaptFiltersRow,
  compareUi5AdaptFiltersGroups,
  createUi5AdaptFiltersRows,
  groupUi5AdaptFiltersRows,
  isUi5AdaptFiltersRowShown,
  matchesUi5AdaptFiltersSearch,
  moveUi5AdaptFiltersRow,
  removeUi5AdaptFiltersRow,
  resetUi5AdaptFiltersRows,
  ui5AdaptFiltersIdSuffix,
  ui5AdaptFiltersResult,
} from '../../packages/ui5-vue/src/ui5FilterBarAdaptFilters'
import Ui5FilterGroupItem from '../../packages/ui5-vue/src/Ui5FilterGroupItem.vue'
import Ui5FilterItem from '../../packages/ui5-vue/src/Ui5FilterItem.vue'
import Ui5Input from '../../packages/ui5-vue/src/Ui5Input.vue'
import Ui5SearchField from '../../packages/ui5-vue/src/Ui5SearchField.vue'

function item(name: string, extra: Partial<Ui5FilterBarItem> = {}): Ui5FilterBarItem {
  return { id: name, name, label: name, groupName: 'G1', groupTitle: '', mandatory: false, visible: true, visibleInFilterBar: true, hiddenFilter: false, labelTooltip: null, controlTooltip: null, ...extra }
}

interface Options { count?: number, groups?: boolean, hidden?: boolean, mandatory?: boolean, search?: boolean, filterItem?: boolean }
function filterBar(props: Record<string, unknown> = {}, options: Options = {}) {
  const { count = 3 } = options
  return mount(Ui5FilterBar, {
    attachTo: document.body,
    props: { id: 'fb', ...props },
    slots: {
      default: () => [
        ...Array.from({ length: count }, (_, index) => h(Ui5FilterGroupItem, {
          id: `fb-g${index}`,
          groupName: options.groups ? `G${index % 2}` : 'G1',
          groupTitle: options.groups ? `Group ${index % 2}` : undefined,
          name: `F${index}`,
          label: `Filter ${index + 1}`,
          visibleInFilterBar: options.hidden ? index !== 1 : true,
          mandatory: Boolean(options.mandatory) && index === 0,
        }, { default: () => h(Ui5Input, { id: `fb-f${index}` }) })),
        ...(options.filterItem ? [h(Ui5FilterItem, { id: 'fb-legacy', name: 'Legacy name', label: 'Legacy' }, { default: () => h(Ui5Input, { id: 'fb-legacy-input' }) })] : []),
      ],
      ...(options.search ? { basicSearch: () => h(Ui5SearchField, { id: 'fb-search' }) } : {}),
    },
  })
}
async function settle() {
  await nextTick()
  await nextTick()
}
function buttonTexts(selector: string) {
  return [...document.querySelectorAll<HTMLButtonElement>(`${selector} > button`)].map(button => button.textContent?.trim())
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('sap.ui.comp.filterbar.FilterBar helpers', () => {
  it('builds ids, widths and spacers like the SAPUI5 1.153 renderer', () => {
    expect(ui5FilterBarIdentifier('__$INTERNAL$')).toBe('___INTERNAL_')
    expect(ui5FilterBarIdentifier('1 a')).toBe('A_1_a')
    expect(ui5FilterBarLabelId('fb', { groupName: 'G1', name: 'F0' })).toBe('fb-filterItem-G1-F0')
    expect(ui5FilterBarMaxItemWidth('15rem')).toBe('30rem')
    expect(ui5FilterBarContainerStyle('12rem', false)).toBeUndefined()
    expect(ui5FilterBarContainerStyle('15rem', false)).toEqual({ 'flex-basis': '15rem', 'max-width': '30rem' })
    expect(ui5FilterBarContainerStyle('15rem', true)).toEqual({ 'flex-basis': '15rem', 'max-width': '15rem' })
    expect(ui5FilterBarSpacerCount([item('a'), item('b'), item('c')])).toBe(3)
    expect(ui5FilterBarSpacerCount([item('a'), item('b', { visibleInFilterBar: false }), item('c')])).toBe(2)
    expect(ui5FilterBarSpacerCount(Array.from({ length: 9 }, (_, index) => item(`f${index}`)))).toBe(8)
  })

  it('orders the filters by group and splits the advanced columns', () => {
    const flat = ui5FilterBarFlatItems([item('a', { groupName: 'G0' }), item('b', { groupName: 'G1' }), item('c', { groupName: 'G0' })])
    expect(flat.map(entry => entry.name)).toEqual(['a', 'c', 'b'])
    const single = ui5FilterBarAdvancedGroups(['a', 'b', 'c', 'd', 'e'].map(name => item(name)))
    expect(single.twoGroups).toBe(true)
    expect(single.groups.map(group => [group.header, group.items.map(entry => entry.name)])).toEqual([[null, ['a', 'b', 'c']], [null, ['d', 'e']]])
    const grouped = ui5FilterBarAdvancedGroups(flat.map(entry => ({ ...entry, groupTitle: `T ${entry.groupName}` })))
    expect(grouped.groups.map(group => group.header)).toEqual(['T G0', 'T G1'])
    const three = ui5FilterBarAdvancedGroups(['G0', 'G1', 'G2'].map(group => item(group, { groupName: group })))
    expect(three.twoGroups).toBe(false)
  })

  it('moves the buttons up to the last line when they fit (FilterBarLayoutMixin)', () => {
    const rect = (x: number, y: number, width: number, height: number) => ({ x, y, width, height }) as DOMRect
    expect(ui5FilterBarNonAdvancedLayout(rect(800, 64, 150, 36), rect(0, 0, 192, 64), rect(400, 0, 192, 64))).toEqual({ buttonsStyle: 'margin-top: -64px', oneLine: true })
    expect(ui5FilterBarNonAdvancedLayout(rect(0, 128, 150, 36), rect(0, 0, 192, 64), rect(400, 64, 192, 64))).toEqual({ buttonsStyle: '', oneLine: false })
  })
})

describe('sap.ui.mdc AdaptFiltersPanel data', () => {
  const items = ['F0', 'F1', 'F2', 'F3'].map((name, index) => item(name, { visibleInFilterBar: index !== 1, groupName: index < 2 ? 'G0' : 'G1', groupTitle: index < 2 ? 'B' : 'A' }))
  it('creates, sorts, adds, removes, moves and resets the rows like SAPUI5', () => {
    const rows = createUi5AdaptFiltersRows(items, new Set(), 'Basic')
    expect(rows.map(row => [row.name, row.position])).toEqual([['F0', 0], ['F2', 2], ['F3', 3], ['F1', -1]])
    expect(isUi5AdaptFiltersRowShown(rows[3]!, false)).toBe(false)
    expect(isUi5AdaptFiltersRowShown(rows[3]!, true)).toBe(true)
    const added = addUi5AdaptFiltersRow(rows, 'F1')
    expect(added.map(row => [row.name, row.position, row.visible])).toEqual([['F0', 0, true], ['F2', 2, true], ['F3', 3, true], ['F1', 4, true]])
    const removed = removeUi5AdaptFiltersRow(added, 'F2')
    expect(ui5AdaptFiltersResult(removed)).toEqual({ visible: { F0: true, F3: true, F1: true, F2: false }, order: ['F0', 'F3', 'F1', 'F2'] })
    expect(moveUi5AdaptFiltersRow(removed, 'F1', 1).map(row => row.name)).toEqual(['F1', 'F0', 'F3', 'F2'])
    expect(resetUi5AdaptFiltersRows(removed, { visible: { F0: true, F1: false, F2: true, F3: true }, order: ['F0', 'F1', 'F2', 'F3'] }).map(row => [row.name, row.position])).toEqual([['F0', 0], ['F2', 1], ['F3', 2], ['F1', -1]])
    expect(groupUi5AdaptFiltersRows(rows, 'Basic').map(group => [group.label, group.rows.map(row => row.name)])).toEqual([['A', ['F2', 'F3']], ['B', ['F0', 'F1']]])
    expect(compareUi5AdaptFiltersGroups({ group: '__$INTERNAL$', groupLabel: 'Z' }, { group: 'G', groupLabel: 'A' })).toBe(-1)
    expect(matchesUi5AdaptFiltersSearch({ label: 'Filter One', tooltip: '' }, 'one')).toBe(true)
    expect(ui5AdaptFiltersIdSuffix('a+b*c d')).toBe('a_ALL_b_ANY_cd')
  })
})

describe('sap.ui.comp.filterbar.FilterBar', () => {
  it('renders the filter bar layout with labels for the controls and the buttons', async () => {
    const wrapper = filterBar({ useToolbar: false })
    await settle()
    const root = document.getElementById('fb')!
    expect([...root.classList]).toEqual(expect.arrayContaining(['sapUiCompFilterBar', 'sapUiCompFilterBarNonPhone', 'sapContrastPlus']))
    expect(root.classList).not.toContain('sapUiCompFilterBarWithToolbar')
    expect(document.querySelectorAll('#fb-items > .sapUiMdcFilterBarLayoutItem')).toHaveLength(3)
    expect(document.querySelectorAll('#fb-items > .sapUiMdcFilterBarLayoutItemSpacer')).toHaveLength(3)
    const label = document.getElementById('fb-filterItem-G1-F0')!
    expect(label.tagName).toBe('LABEL')
    expect(label.classList).toContain('sapUiCompFilterLabel')
    expect(label.getAttribute('for')).toBe('fb-f0-inner')
    expect(document.getElementById('fb-f0-inner')?.getAttribute('aria-labelledby')).toBe('fb-filterItem-G1-F0')
    expect(document.getElementById('fb-f0')?.getAttribute('style')).toContain('width: 100%')
    expect(buttonTexts('#fb-item-buttons')).toEqual(['Go', 'Adapt Filters'])
    expect(document.getElementById('fb-btnGo')?.getAttribute('aria-describedby')).toContain('fb-btnGo-invisibleText')
    expect(document.getElementById('fb-btnGo')?.getAttribute('aria-keyshortcuts')).toBe('Enter')
    expect(document.getElementById('fb-btnGo-invisibleText')?.textContent).toBe('Show Results')
    expect(document.querySelectorAll('#fb-item-buttons > .sapUiHiddenPlaceholder')).toHaveLength(2)
    wrapper.unmount()
  })

  it('renders the default toolbar with the header, the hint text and the collapsed state', async () => {
    let wrapper = filterBar({ header: 'Products' })
    await settle()
    expect(document.getElementById('fb')?.classList).toContain('sapUiCompFilterBarWithToolbar')
    const title = document.getElementById('fb-HeadText')!
    expect([...title.classList]).toEqual(expect.arrayContaining(['sapMH4Style', 'sapUiCompSmartChartHeader']))
    expect(document.getElementById('fb-toolbar')?.getAttribute('aria-labelledby')).toBe('fb-HeadText')
    expect(document.getElementById('fb-btnShowHide')?.textContent).toContain('Hide filter bar')
    expect(document.getElementById('fb-btnFilters')?.textContent).toContain('Filters')
    expect(document.getElementById('fb-item-buttons')).toBeNull()
    document.getElementById('fb-btnShowHide')!.click()
    await settle()
    expect(wrapper.emitted('update:filterBarExpanded')?.[0]).toEqual([false])
    expect(document.getElementById('fb-items')).toBeNull()
    expect(document.getElementById('fb-btnShowHide')?.textContent).toContain('Show filter bar')
    wrapper.unmount()

    wrapper = filterBar({}, { count: 0 })
    await settle()
    expect(document.getElementById('fb-hintText')?.textContent).toBe('Choose which filters to show from the filter settings.')
    expect(document.getElementById('fb-btnFilters')?.getAttribute('disabled')).toBe('disabled')
    wrapper.unmount()
  })

  it('places the basic search, container widths, mandatory and hidden filters', async () => {
    const wrapper = filterBar({ useToolbar: false, filterContainerWidth: '15rem', showClearOnFB: true, showRestoreOnFB: true }, { search: true, hidden: true, mandatory: true })
    await settle()
    const search = document.getElementById('fb-item-basicSearch')!
    expect(search.classList).toContain('sapUiMdcFilterBarLayoutBasicSearch')
    expect([search.style.flexBasis, search.style.maxWidth]).toEqual(['15rem', '30rem'])
    expect(document.querySelectorAll('#fb-items > .sapUiMdcFilterBarLayoutItem')).toHaveLength(2)
    expect(document.getElementById('fb-g1')).toBeNull()
    expect(document.getElementById('fb-filterItem-G1-F0')?.classList).toContain('sapMLabelRequired')
    expect(buttonTexts('#fb-item-buttons')).toEqual(['Go', 'Clear', 'Restore', 'Adapt Filters'])
    wrapper.unmount()
  })

  it('puts the basic search after the separator in the toolbar', async () => {
    const wrapper = filterBar({ header: 'Products' }, { search: true })
    await settle()
    const toolbar = document.getElementById('fb-toolbar')!
    const children = [...toolbar.children]
    const separator = document.getElementById('fb-separator')!
    expect(separator.classList).toContain('sapMTBSeparator')
    expect(children.indexOf(document.getElementById('fb-search')!)).toBe(children.indexOf(separator) + 1)
    expect(document.getElementById('fb-item-basicSearch')).toBeNull()
    wrapper.unmount()
  })

  it('renders the advanced mode groups and the value help "Show All Filters"', async () => {
    let wrapper = filterBar({ advancedMode: true, header: 'Adv' }, { count: 5, groups: true })
    await settle()
    const items = document.getElementById('fb-items')!
    expect([...items.classList]).toEqual(['sapUiCompFilterBarAdvancedItems', 'sapUiCompFilterBarAdvancedItemsTwoGroups'])
    expect([...items.querySelectorAll('h5')].map(header => header.textContent?.trim())).toEqual(['Group 0', 'Group 1'])
    expect(document.getElementById('fb')?.classList).not.toContain('sapContrastPlus')
    expect(document.getElementById('fb-btnShowHide')?.textContent).toContain('Hide Filters')
    expect(document.getElementById('fb-btnFilters')).toBeNull()
    wrapper.unmount()

    wrapper = filterBar({ advancedMode: true, isRunningInValueHelpDialog: true, useToolbar: false }, { count: 9 })
    await settle()
    expect(document.querySelectorAll('#fb-items > .sapUiMdcFilterBarLayoutItem')).toHaveLength(7)
    expect(document.querySelectorAll('#fb-items > .sapUiMdcFilterBarLayoutItemSpacer')).toHaveLength(8)
    document.getElementById('fb-btnShowAll')!.click()
    await settle()
    expect(wrapper.emitted('update:showAllFilters')?.[0]).toEqual([true])
    expect(document.querySelectorAll('#fb-items > .sapUiMdcFilterBarLayoutItem')).toHaveLength(9)
    expect(document.getElementById('fb-showAll-container')).toBeNull()
    wrapper.unmount()
  })

  it('handles the deprecated FilterItem as a filter of the internal group', async () => {
    const wrapper = filterBar({ useToolbar: false }, { count: 0, filterItem: true })
    await settle()
    expect(document.getElementById('fb-legacy__filterGroupItem')?.classList).toContain('sapUiMdcFilterBarLayoutItem')
    expect(document.getElementById('fb-filterItem-___INTERNAL_-Legacy_name')?.textContent).toContain('Legacy')
    wrapper.unmount()
  })

  it('fires search, clear and reset with the selection set and counts the filters with values', async () => {
    const wrapper = filterBar({ useToolbar: false, showClearOnFB: true, showRestoreOnFB: true, getFiltersWithValues: () => ['F0', 'F2'] })
    await settle()
    expect(document.getElementById('fb-btnFilters')?.textContent).toContain('Adapt Filters (2)')
    document.getElementById('fb-btnGo')!.click()
    const search = wrapper.emitted('search')?.[0]?.[0] as { selectionSet: Array<{ getId: () => string }>, firedFromFilterBar: boolean }
    expect(search.firedFromFilterBar).toBe(true)
    expect(search.selectionSet.map(control => control.getId())).toEqual(['fb-f0', 'fb-f1', 'fb-f2'])
    ;(wrapper.vm as unknown as { search: () => void }).search()
    expect((wrapper.emitted('search')?.[1]?.[0] as { firedFromFilterBar: boolean }).firedFromFilterBar).toBe(false)
    document.getElementById('fb-btnClear')!.click()
    expect(wrapper.emitted('clear')).toHaveLength(1)
    expect(wrapper.emitted('assignedFiltersChanged')).toHaveLength(1)
    document.getElementById('fb-btnRestore')!.click()
    expect(wrapper.emitted('reset')).toHaveLength(1)
    expect(wrapper.emitted('initialise')).toHaveLength(1)
    expect(wrapper.emitted('initialized')).toHaveLength(1)
    wrapper.unmount()
  })

  it('shows the SAPUI5 Adapt Filters panel with the controls of the filters on the filter bar', async () => {
    const wrapper = filterBar({ useToolbar: false, getFiltersWithValues: () => ['F2'] }, { hidden: true })
    await settle()
    document.getElementById('fb-btnFilters')!.click()
    await settle()
    expect(wrapper.emitted('filtersDialogBeforeOpen')).toHaveLength(1)
    const dialog = document.getElementById('fb-adapt-filters-dialog')!
    expect(dialog.classList).toContain('sapMP13nPopup')
    expect(dialog.querySelector('h1')?.textContent).toContain('Adapt Filters')
    expect(document.getElementById('fb-adapt-filters-resetBtn')?.getAttribute('disabled')).toBe('disabled')
    expect([...dialog.querySelectorAll('[role=tab]')].map(tab => tab.textContent?.trim())).toEqual(['List', 'Group'])
    expect(document.getElementById('fb-adapt-filters-panel-listView-title')?.textContent).toContain('Filter Values and Visibility')
    // F0 and F2 on the filter bar get rows with their controls; F1 waits in "Add Filter".
    const row = (name: string) => document.getElementById(`fb-adapt-filters-panel-listView-innerP13nList-list-item-${name}`)!
    expect([row('F0').getAttribute('aria-posinset'), row('F0').getAttribute('aria-setsize')]).toEqual(['1', '2'])
    expect(document.getElementById('sap-ui-invisible-fb-adapt-filters-panel-listView-innerP13nList-list-item-F1')?.classList).toContain('sapUiHiddenPlaceholder')
    expect(row('F0').querySelector('#fb-f0')).not.toBeNull()
    expect(document.getElementById('fb-adapt-filters-panel-listView-filterLabel-F0')?.getAttribute('for')).toBe('fb-f0-inner')
    expect(document.getElementById('fb-f0-inner')?.getAttribute('aria-labelledby')).toBe('fb-adapt-filters-panel-listView-filterLabel-F0')
    expect(document.getElementById('fb-adapt-filters-panel-listView-addFilterSection')).not.toBeNull()
    // The filter bar shows clones of the controls meanwhile.
    expect(document.getElementById('fb-f0-__clone0')).not.toBeNull()
    expect([...dialog.querySelectorAll('.sapMDialogFooter button')].map(button => button.textContent?.trim()).filter(Boolean)).toEqual(['OK', 'Filter', 'Cancel'])
    wrapper.unmount()
  })

  it('hides, removes, adds and reorders filters and applies them on OK', async () => {
    const wrapper = filterBar({ useToolbar: false }, { count: 4, hidden: true })
    await settle()
    document.getElementById('fb-btnFilters')!.click()
    await settle()
    const button = (kind: string, name: string) => document.querySelector<HTMLElement>(`button[id="fb-adapt-filters-panel-listView-${kind}-${name}"]`)!
    // Hide F0 (stays in the list), remove F2 (filterChange "deleted" right away).
    button('visibility', 'F0').click()
    await settle()
    expect(button('visibility', 'F0').getAttribute('aria-pressed')).toBe('false')
    button('delete', 'F2').click()
    await settle()
    const removed = wrapper.emitted('filterChange')?.[0]?.[0] as { filterItem: { name: string }, deleted: unknown }
    expect([removed.filterItem.name, removed.deleted != null]).toEqual(['F2', true])
    expect(document.getElementById('fb-adapt-filters-resetBtn')?.getAttribute('disabled')).toBeNull()
    // Add F1 through the "Add Filter" ComboBox.
    const combo = wrapper.findAllComponents({ name: 'Ui5ComboBox' }).find(component => component.attributes('id')?.endsWith('addFilterComboBox') || String(component.props('id') ?? '').endsWith('addFilterComboBox'))!
    combo.vm.$emit('update:selectedKey', 'F1')
    await settle()
    expect((wrapper.emitted('filterChange')?.[1]?.[0] as { added: unknown }).added).not.toBeUndefined()
    // Sort mode: the controls are disabled; Ctrl + Arrow Up moves F3 above F0 (hidden but listed).
    document.getElementById('fb-adapt-filters-panel-listView-sortModeButton-button')!.click()
    await settle()
    expect(document.getElementById('fb-f0-inner')?.hasAttribute('disabled')).toBe(true)
    expect(document.getElementById('fb-adapt-filters-panel-listView-sortIcon-F3')?.classList).toContain('sapUiMDCAdaptFiltersContentSortIcon')
    document.getElementById('fb-adapt-filters-panel-listView-innerP13nList-list-item-F3')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', ctrlKey: true, bubbles: true }))
    await settle()
    document.getElementById('fb-adapt-filters-dialog-confirmBtn')!.click()
    await settle()
    expect(wrapper.emitted('filtersDialogClosed')?.[0]?.[0]).toEqual({ context: 'SEARCH' })
    const shown = [...document.querySelectorAll('#fb-items > .sapUiMdcFilterBarLayoutItem')].map(item => item.id)
    expect(shown).toEqual(['fb-g3', 'fb-g1'])
    expect((wrapper.vm as unknown as { getAllFilterItems: () => Array<{ name: string }> }).getAllFilterItems().map(item => item.name)).toEqual(['F3', 'F0', 'F1', 'F2'])
    wrapper.unmount()
  })

  it('groups the filters, cancels, resets after the warning and checks the required filters on Filter', async () => {
    const wrapper = filterBar({ useToolbar: false }, { count: 3, groups: true, mandatory: true })
    await settle()
    document.getElementById('fb-btnFilters')!.click()
    await settle()
    document.getElementById('fb-adapt-filters-panel-groupTabFilter')!.click()
    await settle()
    expect([...document.querySelectorAll('#fb-adapt-filters-panel-groupView .sapMGHLITitle')].map(title => title.textContent?.trim())).toEqual(['Group 0', 'Group 1'])
    expect(document.getElementById('fb-adapt-filters-panel-groupView-modeButton')).toBeNull()
    // Filter: the required F0 has no value.
    document.getElementById('fb-adapt-filters-dialog-filterBtn')!.click()
    await settle()
    expect(document.getElementById('fb-f0-inner')?.getAttribute('aria-invalid')).toBe('true')
    expect(wrapper.emitted('search')).toBeUndefined()
    // Reset asks first, then restores and fires reset.
    document.querySelector<HTMLElement>('button[id="fb-adapt-filters-panel-groupView-delete-F1"]')!.click()
    await settle()
    document.getElementById('fb-adapt-filters-resetBtn')!.click()
    await settle()
    expect(document.getElementById('fb-adapt-filters-dialog-resetWarning')?.textContent).toContain('You are about to reset')
    document.getElementById('fb-adapt-filters-dialog-resetWarning-ok')!.click()
    await settle()
    expect(wrapper.emitted('reset')).toHaveLength(1)
    expect(document.getElementById('fb-adapt-filters-panel-listView-innerP13nList-list-item-F1')?.classList).toContain('sapMCLI')
    document.getElementById('fb-adapt-filters-dialog-cancelBtn')!.click()
    await settle()
    expect(wrapper.emitted('filtersDialogCancel')).toHaveLength(1)
    expect(wrapper.emitted('cancel')).toHaveLength(1)
    expect(wrapper.emitted('filtersDialogClosed')?.[0]?.[0]).toEqual({ context: 'CANCEL' })
    expect(document.querySelectorAll('#fb-items > .sapUiMdcFilterBarLayoutItem')).toHaveLength(3)
    wrapper.unmount()
  })

  it('fetches and applies variants with the registered filter data', async () => {
    const data = { Name: 'Print' }
    const applied: unknown[] = []
    const wrapper = filterBar({ useToolbar: false, fetchData: () => data, applyData: (value: unknown) => applied.push(value) }, { count: 3, hidden: true })
    await settle()
    const api = wrapper.vm as unknown as { fetchVariant: () => { version: string, filterbar: Array<{ name: string, visibleInFilterBar: boolean }>, filterBarVariant: string }, applyVariant: (variant: object, context?: string, executeOnSelect?: boolean) => void }
    const variant = api.fetchVariant()
    expect(wrapper.emitted('beforeVariantFetch')).toHaveLength(1)
    expect(variant.version).toBe('V3')
    expect(variant.filterbar.map(entry => [entry.name, entry.visibleInFilterBar])).toEqual([['F0', true], ['F1', false], ['F2', true]])
    expect(JSON.parse(variant.filterBarVariant)).toEqual(data)
    api.applyVariant({ filterbar: [{ group: 'G1', name: 'F2', partOfCurrentVariant: true, visibleInFilterBar: true, visible: true }, { group: 'G1', name: 'F1', partOfCurrentVariant: true, visibleInFilterBar: true, visible: true }, { group: 'G1', name: 'F0', partOfCurrentVariant: true, visibleInFilterBar: false, visible: true }], filterBarVariant: '{"Name":"Other"}' }, 'SET_VM_ID', true)
    await settle()
    expect(applied).toEqual([{ Name: 'Other' }])
    expect(wrapper.emitted('afterVariantLoad')?.[0]?.[0]).toEqual({ context: 'SET_VM_ID', executeOnSelect: true })
    expect([...document.querySelectorAll('#fb-items > .sapUiMdcFilterBarLayoutItem')].map(item => item.id)).toEqual(['fb-g2', 'fb-g1'])
    wrapper.unmount()
  })

  it('shows the "Enter" shortcut hint on the Go button (ShortcutHintsMixin)', async () => {
    const wrapper = filterBar({ useToolbar: false })
    await settle()
    const go = document.getElementById('fb-btnGo')!
    vi.spyOn(go, 'getBoundingClientRect').mockReturnValue({ x: 0, y: 0, left: 0, top: 0, width: 40, height: 36, right: 40, bottom: 36, toJSON: () => ({}) } as DOMRect)
    go.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
    expect(document.querySelector('.sapUiHintContainer .sapUiHintText')?.textContent).toBe('Enter')
    go.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
    expect(document.querySelector('.sapUiHintContainer')).toBeNull()
    wrapper.unmount()
  })
})
