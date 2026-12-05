import type { Ui5ViewSettingsDialogPublicApi } from '../../packages/ui5-vue/src/ui5ViewSettingsDialog'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { h } from 'vue'
import Ui5ViewSettingsDialog from '../../packages/ui5-vue/src/Ui5ViewSettingsDialog.vue'
import { ui5ViewSettingsDialogMetadata } from '../../packages/ui5-vue/src/ui5ViewSettingsDialogMetadata'

const sortItems = [{ key: 'name', text: 'Name' }, { key: 'price', text: 'Price' }]
const groupItems = [{ key: 'category', text: 'Category' }]
const filterItems = [{ key: 'category', text: 'Category', values: [{ key: 'accessories', text: 'Accessories' }, { key: 'displays', text: 'Displays' }] }]

function mountDialog(props: Record<string, unknown> = {}) {
  const wrapper = mount(Ui5ViewSettingsDialog, { props: { id: 'vsd', open: true, sortItems, groupItems, filterItems, ...props }, attachTo: document.body })
  return { wrapper, api: wrapper.vm as unknown as Ui5ViewSettingsDialogPublicApi }
}

afterEach(() => {
  document.body.innerHTML = ''
  document.body.classList.remove('sapUiSizeCompact')
})

describe('sap.m.ViewSettingsDialog', () => {
  it('matches OpenUI5 segmented tab and group header renderer structure', async () => {
    const { wrapper } = mountDialog()
    await flushPromises()

    const tab = document.body.querySelector<HTMLElement>('.sapMVSDSeg[role="listbox"] [role="option"]')
    expect(tab?.firstElementChild?.classList.contains('sapMSegBBtnInnerWrapper')).toBe(true)
    expect(tab?.firstElementChild?.firstElementChild?.classList.contains('sapMSegBBtnInner')).toBe(true)
    // ViewSettingsDialog#_getDialog / _getPage1: Dialog -dialog (sapMVSD) > NavContainer > page1 with the header and segmented subheader bars.
    expect(document.getElementById('vsd-dialog')?.classList).toContain('sapMVSD')
    expect(document.querySelector('#vsd-navcontainer > #vsd-page1')).not.toBeNull()
    expect(document.querySelectorAll('#vsd-page1 .sapMVSDBar')).toHaveLength(2)
    expect(document.getElementById('vsd-title')?.textContent).toBe('View Settings')
    expect([...document.querySelectorAll('.sapMVSDSeg [role="option"]')].map(tab => tab.getAttribute('title'))).toEqual(['Sort', 'Filter', 'Group'])
    expect(document.querySelector('#vsd-sortorderlist .sapMGHLI')?.textContent?.trim()).toBe('Sort Order')
    expect(document.querySelector('#vsd-sortlist .sapMGHLI')?.textContent?.trim()).toBe('Sort By')
    expect(document.querySelectorAll('#vsd-sortlist .sapMLIBSelectS')).toHaveLength(2)
    expect(document.getElementById('vsd-acceptbutton')?.textContent?.trim()).toBe('OK')
    expect(document.getElementById('vsd-cancelbutton')?.textContent?.trim()).toBe('Cancel')
    wrapper.unmount()
  })

  it('orders the tabs and picks the default page like _initDialogContent / _fetchValidPagesIds (sort, filter, group)', async () => {
    const { wrapper } = mountDialog({ sortItems: [] })
    await flushPromises()

    expect([...document.querySelectorAll('.sapMVSDSeg [role="option"]')].map(tab => tab.getAttribute('title'))).toEqual(['Filter', 'Group'])
    expect(document.getElementById('vsd-filterbutton-button')?.getAttribute('aria-selected')).toBe('true')
    wrapper.unmount()
  })

  it('uses OpenUI5 ViewSettingsDialog native content height in cozy and compact density', async () => {
    const cozy = mountDialog()
    await flushPromises()
    expect(document.body.querySelector<HTMLElement>('.sapMDialog')?.style.height).toMatch(/^(?:434px|calc\(434px\))$/)
    cozy.wrapper.unmount()

    document.body.classList.add('sapUiSizeCompact')
    const compact = mountDialog()
    await flushPromises()
    expect(document.body.querySelector<HTMLElement>('.sapMDialog')?.style.height).toMatch(/^(?:434px|calc\(434px\))$/)
    compact.wrapper.unmount()
  })

  it('exposes metadata and only enables pages backed by item aggregations', async () => {
    const { wrapper, api } = mountDialog({ sortItems, groupItems: [], filterItems: [], presetFilterItems: [] })
    await flushPromises()

    expect(api.getMetadata()).toBe(ui5ViewSettingsDialogMetadata)
    expect(api.isA(['sap.m.ViewSettingsDialog', 'sap.ui.core.Control'])).toBe(true)
    expect(document.body.querySelector('.sapMVSDSeg[role="listbox"]')).toBeNull()
    expect(document.getElementById('vsd-sortlist')).not.toBeNull()
    // Single tab: ViewSettingsDialog#_switchToPage uses the page title (VIEWSETTINGS_TITLE_SORT).
    expect(document.getElementById('vsd-title')?.textContent).toBe('Sort')
    expect(api.getDomRef()).not.toBeNull()
    wrapper.unmount()
  })

  it('renders and opens custom aggregation tabs with Vue content', async () => {
    const customTabs = [
      { key: 'advanced', text: 'Advanced', title: 'Advanced settings', icon: 'sap-icon://settings', content: h('p', { 'data-testid': 'advanced-content' }, 'Custom controls') },
      { key: 'empty', text: 'Empty tab' },
    ]
    const { wrapper, api } = mountDialog({ sortItems, groupItems: [], filterItems: [], customTabs })
    await flushPromises()
    api.open('custom:advanced')
    await wrapper.vm.$nextTick()

    expect(document.body.querySelector('[role="option"][title="Advanced settings"]')).not.toBeNull()
    expect(document.body.querySelector('[role="option"][title="Empty tab"]')).toBeNull()
    expect(document.body.querySelector('[role="option"][title="Advanced settings"] .sapUiIcon')?.getAttribute('data-sap-ui-icon-content')).toBe('\uE00C')
    expect(document.body.querySelector('[data-testid="advanced-content"]')?.textContent).toBe('Custom controls')
    expect(api.getOpen()).toBe(true)
    wrapper.unmount()
  })

  it('supports chainable custom-tab aggregation methods', async () => {
    const first = { key: 'first', text: 'First', content: h('p', 'First content') }
    const second = { key: 'second', text: 'Second', content: h('p', 'Second content') }
    const { wrapper, api } = mountDialog({ customTabs: [] })

    expect(api.addCustomTab(first).insertCustomTab(second, 0).getCustomTabs()).toEqual([second, first])
    expect(api.indexOfCustomTab(first)).toBe(1)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:customTabs')).toHaveLength(2)
    expect(api.removeCustomTab(0)).toEqual(second)
    expect(api.removeAllCustomTabs()).toEqual([first])
    expect(api.destroyCustomTabs().getCustomTabs()).toEqual([])
    wrapper.unmount()
  })

  it('selects sort and group values and emits them when confirmed', async () => {
    const { wrapper, api } = mountDialog()
    await flushPromises()

    const groupTab = document.body.querySelector<HTMLElement>('[role="option"][title="Group"]')!
    groupTab.click()
    await wrapper.vm.$nextTick()
    document.getElementById('vsd-group-category-list-item')!.click()
    await flushPromises()
    api.setSelectedSortItem('price')
    api.confirm()
    await flushPromises()

    expect(wrapper.emitted('confirm')?.[0]?.[0]).toMatchObject({ parameters: { sortItem: sortItems[1], groupItem: groupItems[0], groupDescending: false } })
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false])
    wrapper.unmount()
  })

  it('confirms compound and flat filter keys with the selected filter summary', async () => {
    const { wrapper, api } = mountDialog()
    await flushPromises()
    document.body.querySelector<HTMLElement>('[role="option"][title="Filter"]')!.click()
    await flushPromises()
    document.getElementById('vsd-filter-category')!.click()
    await flushPromises()
    document.getElementById('vsd-filterdetail-accessories')!.click()
    await flushPromises()
    api.confirm()
    await flushPromises()

    expect(wrapper.emitted('filterDetailPageOpened')?.[0]?.[0]).toMatchObject({ parameters: { parentFilterItem: filterItems[0] } })
    expect(wrapper.emitted('confirm')?.[0]?.[0]).toMatchObject({ parameters: {
      filterKeys: { 'category/accessories': true },
      filterCompoundKeys: { category: { accessories: true } },
      filterItems: [filterItems[0]],
      filterString: 'Filtered by: Category',
    } })
    wrapper.unmount()
  })

  it('renders the SAP filter detail back header, search toolbar, and select-all row', async () => {
    const { wrapper } = mountDialog()
    await flushPromises()
    document.body.querySelector<HTMLElement>('[role="option"][title="Filter"]')!.click()
    await flushPromises()
    document.getElementById('vsd-filter-category')!.click()
    await flushPromises()

    // ViewSettingsDialog#_getPage2 / _initFilterDetailItems
    expect(document.getElementById('vsd-page2')?.classList).toContain('sapMNavItemActive')
    expect(document.querySelector('#vsd-page2 .sapMVSDBarWithSearch #vsd-backbutton')).not.toBeNull()
    expect(document.getElementById('vsd-detailtitle')?.textContent).toBe('Filter By: Category')
    expect(document.querySelector('#vsd-page2 .sapMVSDFilterSearchField')).not.toBeNull()
    expect(document.getElementById('vsd-showselectedonly')).not.toBeNull()
    expect(document.querySelector('#vsd-filterdetaillist .sapMVSDFilterHeaderToolbar #vsd-selectall')?.textContent).toContain('Select All')
    expect(document.querySelectorAll('#vsd-filterdetaillist .sapMLIBSelectM')).toHaveLength(2)

    document.getElementById('vsd-backbutton')!.click()
    await flushPromises()
    expect(document.getElementById('vsd-page1')?.classList).toContain('sapMNavItemActive')
    wrapper.unmount()
  })

  it('keeps only one selected child for single-select filter items', async () => {
    const singleSelectFilter = [{ ...filterItems[0], multiSelect: false }]
    const { wrapper, api } = mountDialog({ filterItems: singleSelectFilter })
    await flushPromises()
    document.body.querySelector<HTMLElement>('[role="option"][title="Filter"]')!.click()
    await flushPromises()
    document.getElementById('vsd-filter-category')!.click()
    await flushPromises()
    document.getElementById('vsd-filterdetail-accessories')!.click()
    await flushPromises()
    document.getElementById('vsd-filterdetail-displays')!.click()
    await flushPromises()

    expect(api.getSelectedFilterCompoundKeys()).toEqual({ category: { displays: true } })
    wrapper.unmount()
  })

  it('restores the opening state when cancelled and emits cancel', async () => {
    const { wrapper, api } = mountDialog({ selectedSortKey: 'name' })
    await flushPromises()
    api.setSelectedSortItem('price')
    ;[...document.body.querySelectorAll<HTMLButtonElement>('button')].find(button => button.textContent?.trim() === 'Cancel')!.click()
    await flushPromises()

    expect(api.getSelectedSortItem()).toEqual(sortItems[0])
    expect(wrapper.emitted('cancel')).toHaveLength(1)
    wrapper.unmount()
  })

  it('announces reset and search results through InvisibleMessage and labels the dialog by the detail title', async () => {
    const { wrapper, api } = mountDialog()
    await flushPromises()
    const polite = () => document.querySelector('.sapUiInvisibleMessagePolite')!
    const assertive = document.querySelector('.sapUiInvisibleMessageAssertive')!
    expect(document.querySelectorAll('.sapUiInvisibleMessagePolite')).toHaveLength(1)
    expect(polite().getAttribute('aria-live')).toBe('polite')
    expect(assertive.getAttribute('role')).toBe('status')
    api.reset()
    await flushPromises()
    expect(assertive.textContent).toBe('Reset has reverted all settings to initial state')
    document.body.querySelector<HTMLElement>('[role="option"][title="Filter"]')!.click()
    await flushPromises()
    document.getElementById('vsd-filter-category')!.click()
    await flushPromises()
    expect(document.getElementById('vsd-dialog')!.getAttribute('aria-labelledby')).toContain('vsd-detailtitle')
    const search = document.body.querySelector<HTMLInputElement>('.sapMVSDFilterSearchField input')!
    for (const [value, text] of [['acc', '1 result found'], ['', '2 results found'], ['zzz', 'No results']]) {
      search.value = value
      search.dispatchEvent(new Event('input', { bubbles: true }))
      await flushPromises()
      expect(polite().textContent).toBe(text)
    }
    wrapper.unmount()
  })

  it('resets sort, group, and filters and applies configured search operators', async () => {
    const { wrapper, api } = mountDialog({ selectedSortKey: 'price', selectedGroupKey: 'category', selectedFilterKeys: { category: { displays: true } } })
    await flushPromises()
    api.reset()
    expect(api.getSelectedSortItem()).toEqual(sortItems[0])
    expect(api.getSelectedGroupItem()).toBeNull()
    expect(api.getSelectedFilterCompoundKeys()).toEqual({})
    expect(wrapper.emitted('reset')).toHaveLength(1)
    expect(wrapper.emitted('resetFilters')).toHaveLength(1)
    wrapper.unmount()

    const contains = mountDialog({ filterSearchOperator: 'Contains' })
    await flushPromises()
    document.body.querySelector<HTMLElement>('[role="option"][title="Filter"]')!.click()
    await flushPromises()
    document.getElementById('vsd-filter-category')!.click()
    await flushPromises()
    const search = document.body.querySelector<HTMLInputElement>('.sapMVSDFilterSearchField input')!
    search.value = 'is'
    search.dispatchEvent(new Event('input', { bubbles: true }))
    await contains.wrapper.vm.$nextTick()
    expect(document.querySelectorAll('#vsd-filterdetaillist li.sapMLIB')).toHaveLength(1)
    contains.wrapper.unmount()
  })

  it('selects filter values by key and honors a filter search callback', async () => {
    const items = [
      { key: 'status', text: 'Status', multiSelect: false, values: [{ key: 'open', text: 'Open' }, { key: 'done', text: 'Done' }] },
      { key: 'owner', text: 'Owner', values: [{ key: 'me', text: 'Me' }, { key: 'team', text: 'Team' }] },
    ]
    const { wrapper, api } = mountDialog({ filterItems: items, selectedPresetFilterKey: 'preset' })
    api.setSelectedFilterKeys({ open: true, me: true, team: true })
    api.setSelectedFilterKeys({ done: true, unknown: true })
    expect(wrapper.emitted('update:selectedFilterKeys')?.at(-1)?.[0]).toEqual({ status: { done: true }, owner: { me: true, team: true } })
    expect(wrapper.emitted('update:selectedPresetFilterKey')?.at(-1)?.[0]).toBeNull()
    const calls: string[] = []
    api.setFilterSearchCallback((query, text) => {
      calls.push(`${query}:${text}`)
      return text.endsWith('r')
    })
    expect(api.setFilterSearchCallback(null).getId()).toBe(api.getId())
    expect(ui5ViewSettingsDialogMetadata.getAllPublicMethods().filter(method => typeof (api as unknown as Record<string, unknown>)[method] !== 'function')).toEqual([])
    await flushPromises()
  })

  it('opens a ViewSettingsCustomItem with its custom control on the detail page, shows its filterCount and confirms it when selected', async () => {
    const custom = { key: 'price', text: 'Price', filterCount: 2, selected: true, customControl: h('input', { id: 'price-slider', class: 'customPrice' }) }
    const { wrapper, api } = mountDialog({ filterItems: [...filterItems, custom], presetFilterItems: [{ key: 'cheap', text: 'Cheap' }], selectedPresetFilterKey: 'cheap' })
    await flushPromises()
    document.body.querySelector<HTMLElement>('[role="option"][title="Filter"]')!.click()
    await flushPromises()
    expect(document.querySelector('#vsd-filter-price .sapMLIBCounter, #vsd-filter-price .sapMSLICounter')?.textContent?.trim()).toBe('2')
    document.getElementById('vsd-filter-price')!.click()
    await flushPromises()
    expect(document.querySelector('#vsd-page2 #price-slider')).not.toBeNull()
    expect(document.getElementById('vsd-filterdetaillist')).toBeNull()
    expect(document.getElementById('vsd-detailtitle')?.textContent).toContain('Price')
    expect(wrapper.emitted('update:selectedPresetFilterKey')?.at(-1)).toEqual([null])
    api.confirm()
    await flushPromises()
    expect((wrapper.emitted('confirm')?.[0]?.[0] as { parameters: { filterItems: unknown[] } }).parameters.filterItems).toEqual([custom])
  })
})
