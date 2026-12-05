import type { Ui5FacetFilterPublicApi } from '../../packages/ui5-vue/src/ui5FacetFilter'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import Ui5FacetFilter from '../../packages/ui5-vue/src/Ui5FacetFilter.vue'
import { ui5FacetFilterMetadata } from '../../packages/ui5-vue/src/ui5FacetFilterMetadata'

describe('sap.m.FacetFilter', () => {
  const lists = [{ key: 'region', title: 'Region', items: [{ key: 'eu', text: 'Europe', count: 3 }, { key: 'na', text: 'North America' }] }]

  it('exposes metadata and aggregation methods', () => {
    const wrapper = mount(Ui5FacetFilter, { props: { lists } })
    const api = wrapper.vm as unknown as Ui5FacetFilterPublicApi
    expect(api.getMetadata()).toBe(ui5FacetFilterMetadata)
    expect(api.isA('sap.m.FacetFilter')).toBe(true)
    expect(api.isA('sap.ui.core.Control')).toBe(true)
    expect(api.getType()).toBe('Simple')
    expect(api.getLists()).toHaveLength(1)
    api.addList({ key: 'status', title: 'Status', items: [] })
    expect(api.getLists()).toHaveLength(2)
    expect(api.removeList(1)?.key).toBe('status')
    expect(api.removeAllLists()).toHaveLength(1)
  })

  it('opens a facet popover, filters values, toggles selection and emits list updates like FacetFilter (Simple)', async () => {
    const wrapper = mount(Ui5FacetFilter, { attachTo: document.body, props: { id: 'ff', lists } })
    const root = wrapper.get('#ff')
    expect(root.attributes()).toMatchObject({ 'role': 'toolbar', 'aria-roledescription': 'Filter' })
    expect(root.classes()).toEqual(expect.arrayContaining(['sapMFF', 'sapMFFNoScrolling', 'sapMFFResetSpacer']))
    expect(wrapper.get('#ff-arrowScrollLeft').classes()).toContain('sapMFFArrowScrollLeft')
    expect(wrapper.get('.sapMFFResetDiv #ff-reset').attributes('title')).toBe('Reset Filter')
    const button = wrapper.get('#ff-head #ff-button-region')
    expect(button.text()).toBe('Region')
    expect(document.getElementById(button.attributes('aria-describedby')!.split(' ')[0]!)?.textContent).toContain('Facet Filter')

    await button.trigger('click')
    await flushPromises()
    const popover = document.getElementById('ff-popover')!
    expect(popover.classList).toContain('sapMFFPop')
    expect(popover.querySelector('.sapMFFCheckbar #ff-list-region-selectAll')?.textContent).toContain('All')
    const search = popover.querySelector<HTMLInputElement>('input')!
    search.value = 'north'
    search.dispatchEvent(new Event('input'))
    await flushPromises()
    const rows = popover.querySelectorAll<HTMLElement>('#ff-list-region .sapMLIB')
    expect(rows).toHaveLength(1)
    rows[0]!.click()
    await flushPromises()
    expect(wrapper.emitted('selectionChange')).toHaveLength(1)
    expect(wrapper.emitted('update:lists')?.[0]?.[0]).toMatchObject([{ items: [{ text: 'Europe' }, { key: 'na', selected: true }] }])
    expect(wrapper.get('#ff-button-region').text()).toBe('Region (North America)')
    wrapper.unmount()
  })

  it('renders the summary bar with FacetFilter#_getSummaryText for the Light type', () => {
    const wrapper = mount(Ui5FacetFilter, { props: { id: 'ffl', type: 'Light', lists: [{ ...lists[0]!, items: [{ key: 'eu', text: 'Europe', selected: true }] }] } })
    expect(wrapper.get('.sapMTB').classes()).toEqual(expect.arrayContaining(['sapMTBActive']))
    expect(wrapper.get('#ffl-summaryText').text()).toBe('Filtered by Region (Europe)')
  })

  it('preserves selection when closing and reopening the Simple popover', async () => {
    const wrapper = mount(Ui5FacetFilter, { attachTo: document.body, props: { id: 'ff-close', lists, showPopoverOKButton: true } })
    try {
      await wrapper.get('#ff-close-button-region').trigger('click')
      await flushPromises()
      document.querySelector<HTMLElement>('#ff-close-list-region-item-eu')!.click()
      await flushPromises()
      const updates = wrapper.emitted('selectionChange')?.length
      const popover = document.getElementById('ff-close-popover')!
      ;[...popover.querySelectorAll('button')].find(button => button.textContent?.trim() === 'OK')!.click()
      await flushPromises()
      expect(wrapper.emitted('confirm')).toHaveLength(1)
      expect(wrapper.emitted('selectionChange')).toHaveLength(updates!)
      expect(wrapper.get('#ff-close-button-region').text()).toBe('Region (Europe)')
      await wrapper.get('#ff-close-button-region').trigger('click')
      await flushPromises()
      // role="listitem" carries no aria-selected (ListItemBaseRenderer, as in SAPUI5 1.153): the selection shows as sapMLIBSelected.
      expect(document.querySelector('#ff-close-list-region-item-eu')?.classList.contains('sapMLIBSelected')).toBe(true)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('opens the Light filter dialog with facet and filter items pages like FacetFilter#openFilterDialog', async () => {
    const wrapper = mount(Ui5FacetFilter, { attachTo: document.body, props: { id: 'ffd', type: 'Light', lists } })
    await wrapper.get('.sapMTB').trigger('click')
    await flushPromises()
    const dialog = document.getElementById('ffd-dialog')!
    expect(dialog.classList).toContain('sapMFFDialog')
    expect(document.getElementById(dialog.getAttribute('aria-labelledby')!.split(' ')[0]!)?.textContent).toBe('Available Filter Names')
    const facetRow = dialog.querySelector<HTMLElement>('#ffd-dialog-facetList .sapMLIB')!
    expect(facetRow.textContent).toContain('Region')
    expect(facetRow.classList).toContain('sapMLIBTypeNavigation')
    facetRow.click()
    await new Promise(resolve => setTimeout(resolve, 0))
    await flushPromises()
    const itemsPage = document.getElementById('ffd-dialog-itemsPage')!
    expect(itemsPage.querySelector('.sapMFFCheckbar #ffd-list-region-selectAll')).not.toBeNull()
    expect(itemsPage.querySelectorAll('#ffd-list-region .sapMLIB')).toHaveLength(2)
    // FacetFilterItemRenderer rows (sapMFFLI title, ListItemBase counter, MultiSelect checkbox) and the facet page's Navigation arrow
    const itemRow = itemsPage.querySelector<HTMLElement>('#ffd-list-region li')!
    expect(itemRow.classList).toContain('sapMFFLI')
    expect(itemRow.querySelector('.sapMLIBSelectM')).not.toBeNull()
    expect(itemRow.querySelector('.sapMLIBContent > .sapMFFLITitle')?.textContent?.trim()).toBe('Europe')
    expect(itemRow.querySelector('.sapMLIBCounter')?.textContent?.trim()).toBe('3')
    expect(facetRow.querySelector('.sapMLIBImgNav')).not.toBeNull()
    expect(facetRow.querySelector('.sapMLIBCounter')).toBeNull()
    // Dialog#_hasSingleScrollableContent ignores the invisible label texts next to the NavContainer
    expect(dialog.classList).toContain('sapMDialogVerScrollDisabled')
    ;[...dialog.querySelectorAll('button')].find(button => button.textContent?.trim() === 'OK')!.click()
    await flushPromises()
    expect(wrapper.emitted('confirm')).toHaveLength(1)
    wrapper.unmount()
  })

  it('adds the compact reset button to the summary bar with showReset like FacetFilter#_addResetToSummary', async () => {
    const wrapper = mount(Ui5FacetFilter, { props: { id: 'ffs', showSummaryBar: true, lists } })
    const reset = wrapper.get('#ffs-summaryReset')
    expect(reset.classes()).toEqual(expect.arrayContaining(['sapUiSizeCompact', 'sapMFFRefresh', 'sapMFFBtnHoverable']))
    expect(reset.attributes('title')).toBe('Reset Filter')
    expect(reset.element.previousElementSibling?.classList).toContain('sapMTBSpacer')
    await reset.trigger('click')
    expect(wrapper.emitted('reset')).toHaveLength(1)
    await wrapper.setProps({ showReset: false })
    expect(wrapper.find('#ffs-summaryReset').exists()).toBe(false)
    wrapper.unmount()
  })

  it('supports personalization (add filter button, remove icon) and arrow scrolling like FacetFilter', async () => {
    const wrapper = mount(Ui5FacetFilter, { attachTo: document.body, props: { id: 'ffp', showPersonalization: true, lists: [...lists, { key: 'status', title: 'Status', items: [{ key: 'open', text: 'Open', selected: true }] }] } })
    const add = wrapper.get('#ffp-head #ffp-add')
    expect(add.attributes('title')).toBe('Add Filter')
    expect(document.getElementById(add.attributes('aria-describedby')!)?.textContent).toContain('3')
    expect(wrapper.get('#ffp-button-region').attributes('aria-describedby')).toContain('ffp-ariaRemove')
    const remove = wrapper.get('#ffp-remove-status')
    expect(remove.classes()).toEqual(expect.arrayContaining(['sapMFFLRemoveIcon', 'sapMFFLHiddenRemoveIcon']))
    await remove.trigger('click')
    expect(wrapper.find('#ffp-button-status').exists()).toBe(false)
    expect(wrapper.emitted('update:lists')?.at(-1)?.[0]).toMatchObject([{ key: 'region' }, { key: 'status', active: false, items: [{ selected: false }] }])

    const head = wrapper.get('#ffp-head').element as HTMLElement
    Object.defineProperties(head, { scrollWidth: { configurable: true, value: 800 }, clientWidth: { configurable: true, value: 300 } })
    head.scrollBy = vi.fn()
    head.dispatchEvent(new Event('scroll'))
    await wrapper.vm.$nextTick()
    expect(wrapper.get('#ffp').classes()).toEqual(expect.arrayContaining(['sapMFFScrolling', 'sapMFFNoScrollBack']))
    await wrapper.get('#ffp-arrowScrollRight').trigger('click')
    expect(head.scrollBy).toHaveBeenCalledWith({ left: 264, behavior: 'smooth' })
    await add.trigger('click')
    await flushPromises()
    expect(document.getElementById('ffp-dialog')).not.toBeNull()
    wrapper.unmount()
  })

  it('resets selections and confirms through the public API', () => {
    const wrapper = mount(Ui5FacetFilter, { props: { lists: [{ ...lists[0]!, items: [{ ...lists[0]!.items[0]!, selected: true }] }] } })
    const api = wrapper.vm as unknown as Ui5FacetFilterPublicApi
    api.reset()
    api.confirm()
    expect(wrapper.emitted('reset')).toHaveLength(1)
    expect(wrapper.emitted('confirm')).toHaveLength(1)
    expect(api.getLists()[0]?.items[0]?.selected).toBe(false)
  })

  it('inserts lists at a clamped position like FacetFilter#insertList', () => {
    const wrapper = mount(Ui5FacetFilter, { props: { lists: [{ key: 'a', title: 'A', items: [] }, { key: 'c', title: 'C', items: [] }] } })
    const api = wrapper.vm as unknown as Ui5FacetFilterPublicApi
    api.insertList({ key: 'b', title: 'B', items: [] }, 1).insertList({ key: 'z', title: 'Z', items: [] }, 99)
    expect(api.getLists().map(list => list.key)).toEqual(['a', 'b', 'c', 'z'])
    expect(ui5FacetFilterMetadata.getAllPublicMethods().filter(method => typeof (api as unknown as Record<string, unknown>)[method] !== 'function')).toEqual([])
  })
})
