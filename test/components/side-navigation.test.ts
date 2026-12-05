import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import { ui5NavigationListHighlight, ui5NavigationListNavigationIndex } from '../../packages/ui5-vue/src/ui5NavigationList'
import Ui5NavigationList from '../../packages/ui5-vue/src/Ui5NavigationList.vue'
import Ui5NavigationListGroup from '../../packages/ui5-vue/src/Ui5NavigationListGroup.vue'
import Ui5NavigationListItem from '../../packages/ui5-vue/src/Ui5NavigationListItem.vue'
import Ui5SideNavigation from '../../packages/ui5-vue/src/Ui5SideNavigation.vue'
import Ui5ToolPage from '../../packages/ui5-vue/src/Ui5ToolPage.vue'

function navigation(props: Record<string, unknown> = {}, handlers: Record<string, unknown> = {}) {
  return mount(Ui5SideNavigation, {
    attachTo: document.body,
    props: { id: 'sn', ...props, ...handlers },
    slots: {
      default: () => h(Ui5NavigationList, { id: 'nl' }, () => [
        h(Ui5NavigationListItem, { id: 'home', itemKey: 'home', text: 'Home', icon: 'sap-icon://home' }),
        h(Ui5NavigationListItem, { id: 'people', itemKey: 'people', text: 'People', icon: 'sap-icon://group' }, () => [
          h(Ui5NavigationListItem, { id: 'active', itemKey: 'active', text: 'Active' }),
          h(Ui5NavigationListItem, { id: 'archived', itemKey: 'archived', text: 'Archived' }),
        ]),
        h(Ui5NavigationListGroup, { id: 'grp', text: 'Group' }, () => [
          h(Ui5NavigationListItem, { id: 'g1', itemKey: 'g1', text: 'Reports' }),
        ]),
      ]),
      fixedItem: () => h(Ui5NavigationList, { id: 'fl' }, () => [
        h(Ui5NavigationListItem, { id: 'settings', itemKey: 'settings', text: 'Settings', icon: 'sap-icon://action-settings' }),
      ]),
    },
  })
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('sap.tnt.SideNavigation', () => {
  it('renders the SAPUI5 1.153 SideNavigation and NavigationList DOM', async () => {
    const wrapper = navigation({ selectedKey: 'active' })
    await nextTick()
    const nav = wrapper.get('nav#sn')
    expect(nav.classes()).toEqual(['sapTntSideNavigation', 'sapContrast', 'sapContrastPlus'])
    expect(nav.attributes()).toMatchObject({ 'aria-roledescription': 'Side Navigation', 'data-sap-ui-fastnavgroup': 'true' })
    expect(wrapper.find('#sn-Flexible > #sn-Flexible-Content > ul#nl.sapTntNL').exists()).toBe(true)
    expect(wrapper.get('#nl').attributes()).toMatchObject({ 'role': 'tree', 'aria-roledescription': 'Navigation List Tree', 'aria-label': 'Primary Navigation Menu' })
    expect(wrapper.get('.sapTntSideNavigationSeparator').attributes()).toMatchObject({ 'role': 'separator', 'aria-orientation': 'horizontal' })
    expect(wrapper.get('.sapTntSideNavigationFixed > #fl').attributes('aria-label')).toBe('Footer Navigation Menu')
    // First-level item with sub items: expander, owned subtree, the selected child.
    const people = wrapper.get('#people > .sapTntNLIFirstLevel')
    expect(people.classes()).toEqual(expect.arrayContaining(['sapTntNLI', 'sapTntNLIWithExpander', 'sapTntNLITwoClickAreas']))
    expect(people.classes()).not.toContain('sapTntNLISelected')
    expect(wrapper.get('#active').attributes()).toMatchObject({ id: 'active', role: 'none' })
    expect(wrapper.get('#active').classes()).toEqual(['sapTntNLI', 'sapTntNLISecondLevel', 'sapTntNLISelected'])
    expect(wrapper.get('#active-a').attributes()).toMatchObject({ 'role': 'treeitem', 'aria-selected': 'true', 'aria-current': 'page' })
    expect(wrapper.get('#active').attributes('aria-current')).toBeUndefined()
    expect(wrapper.get('#active').element.closest('ul')?.id).toBe('people-subtree')
    expect(wrapper.get('#active-a').attributes('aria-current')).toBe('page')
    // Group: separators before (first group) and after, header with expander.
    expect(wrapper.get('#grp > .sapTntNLGroup').attributes()).toMatchObject({ 'role': 'treeitem', 'aria-expanded': 'true', 'title': 'Group' })
    expect(wrapper.findAll('#nl > .sapTntNLSeparator')).toHaveLength(2)
    wrapper.unmount()
  })

  it('selects items, fires press / select and keeps one selection across the flexible and fixed lists', async () => {
    const onItemSelect = vi.fn()
    const wrapper = navigation({}, { onItemSelect })
    await wrapper.get('#home > .sapTntNLIFirstLevel').trigger('click')
    expect(onItemSelect).toHaveBeenLastCalledWith({ item: expect.objectContaining({ key: 'home' }) })
    expect(wrapper.get('#home > .sapTntNLIFirstLevel').classes()).toContain('sapTntNLISelected')
    await wrapper.get('#settings > .sapTntNLIFirstLevel').trigger('click')
    expect(wrapper.get('#home > .sapTntNLIFirstLevel').classes()).not.toContain('sapTntNLISelected')
    expect(wrapper.get('#settings > .sapTntNLIFirstLevel').classes()).toContain('sapTntNLISelected')
    expect(wrapper.emitted('update:selectedKey')?.at(-1)).toEqual(['settings'])
    wrapper.unmount()
  })

  it('lets a press listener prevent the selection', async () => {
    const onItemPress = vi.fn((event: { preventDefault: () => void }) => event.preventDefault())
    const onItemSelect = vi.fn()
    const wrapper = navigation({}, { onItemPress, onItemSelect })
    await wrapper.get('#home > .sapTntNLIFirstLevel').trigger('click')
    expect(onItemPress).toHaveBeenCalledTimes(1)
    expect(onItemSelect).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('expands and collapses with the expander and the keyboard; a collapsed parent shows its selected child', async () => {
    const wrapper = navigation({ selectedKey: 'archived' })
    const subtree = () => wrapper.get('#people-subtree')
    await wrapper.get('#people-expandIcon').trigger('click')
    expect(subtree().classes()).toContain('sapTntNLIItemsContainerHidden')
    expect(wrapper.get('#people-a').attributes('aria-expanded')).toBe('false')
    expect(wrapper.get('#people > .sapTntNLIFirstLevel').classes()).toContain('sapTntNLISelected')
    expect(wrapper.get('#active-a').element.closest('.sapTntNLIItemsContainerHidden')).not.toBeNull()
    await wrapper.get('#people > .sapTntNLIFirstLevel').trigger('keydown', { key: 'ArrowRight' })
    expect(subtree().classes()).not.toContain('sapTntNLIItemsContainerHidden')
    await wrapper.get('#people > .sapTntNLIFirstLevel').trigger('keydown', { key: 'ArrowLeft' })
    expect(subtree().classes()).toContain('sapTntNLIItemsContainerHidden')
    await wrapper.get('#grp > .sapTntNLGroup').trigger('click')
    expect(wrapper.get('#grp-subtree').classes()).toContain('sapTntNLIItemsContainerHidden')
    wrapper.unmount()
  })

  it('moves the focus with the ItemNavigation keys over the visible items', async () => {
    expect(ui5NavigationListNavigationIndex({ key: 'PageDown', altKey: false, metaKey: false }, 0, 30)).toBe(10)
    expect(ui5NavigationListNavigationIndex({ key: 'ArrowDown', altKey: true, metaKey: false }, 0, 3)).toBeUndefined()
    const wrapper = navigation()
    await nextTick()
    await nextTick()
    const ids = () => [...document.querySelectorAll<HTMLElement>('#nl [tabindex]')].map(element => `${element.id || element.parentElement?.parentElement?.id}:${element.getAttribute('tabindex')}`)
    // ItemNavigation: the list is the tab stop until an item gets the focus.
    expect(document.getElementById('nl')?.getAttribute('tabindex')).toBe('0')
    expect(ids()[0]).toBe('home-a:-1')
    document.getElementById('nl')!.focus()
    const home = document.getElementById('home-a')!
    expect(document.activeElement).toBe(home)
    await nextTick()
    expect(home.getAttribute('tabindex')).toBe('0')
    expect(document.getElementById('nl')?.getAttribute('tabindex')).toBe('-1')
    home.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
    expect(document.activeElement?.id).toBe('people-a')
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }))
    expect(document.activeElement?.id).toBe('g1-a')
    wrapper.unmount()
  })

  it('renders the collapsed list as a vertical menubar and follows the ToolPage', async () => {
    const wrapper = navigation({ expanded: false, selectedKey: 'active' })
    expect(wrapper.get('nav').classes()).toEqual(expect.arrayContaining(['sapTntSideNavigationNotExpanded', 'sapTntSideNavigationNotExpandedWidth']))
    expect(wrapper.get('#nl').attributes()).toMatchObject({ 'role': 'menubar', 'aria-orientation': 'vertical' })
    expect(wrapper.get('#nl').classes()).toContain('sapTntNLCollapsed')
    expect(wrapper.get('#people').classes()).toContain('sapTntNLINotExpandedTriangle')
    expect(wrapper.get('#people-a').attributes()).toMatchObject({ 'role': 'menuitemradio', 'aria-haspopup': 'tree', 'aria-checked': 'false', 'aria-selected': 'true' })
    expect(wrapper.find('#people-subtree').exists()).toBe(false)
    expect(wrapper.find('#grp > .sapTntNLGroup').exists()).toBe(false)
    wrapper.unmount()

    const page = mount(Ui5ToolPage, { attachTo: document.body, props: { sideExpanded: false }, slots: { sideContent: () => h(Ui5SideNavigation, { id: 'tsn' }, () => h(Ui5NavigationList, () => h(Ui5NavigationListItem, { text: 'A' }))) } })
    expect(page.get('#tsn').classes()).toContain('sapTntSideNavigationNotExpanded')
    page.unmount()
  })

  it('opens a popover with the sub items for a collapsed item and selects the real item from it', async () => {
    const onItemSelect = vi.fn()
    const wrapper = navigation({ expanded: false }, { onItemSelect })
    await wrapper.get('#people-a').trigger('click')
    await nextTick()
    await nextTick()
    const popover = document.querySelector('.sapTntNLPopover')!
    expect([...popover.classList]).toEqual(expect.arrayContaining(['sapContrast', 'sapContrastPlus', 'sapTntNLPopover']))
    expect(wrapper.get('#people > .sapTntNLI').classes()).toContain('sapTntNLIActive')
    const popupList = popover.querySelector('ul.sapTntNL')!
    expect([...popupList.classList]).toEqual(expect.arrayContaining(['sapTntNL', 'sapTntNLPopup']))
    expect(popupList.getAttribute('role')).toBe('tree')
    // The copy of the parent (expanded, no expander) and its sub items, marked as in the popover.
    expect(popover.querySelector('#people-popup .sapTntNLIFirstLevel')?.classList).toContain('sapTntNLIInPopover')
    expect(popover.querySelector('#people-popup-a')?.getAttribute('aria-expanded')).toBe('true')
    expect(popover.querySelector('#sap-ui-invisible-people-popup-expandIcon')).not.toBeNull()
    expect([...popover.querySelectorAll('.sapTntNLISecondLevel')].map(item => item.id)).toEqual(['active-popup', 'archived-popup'])
    ;(popover.querySelector('#archived-popup') as HTMLElement).click()
    await nextTick()
    await nextTick()
    expect(onItemSelect).toHaveBeenLastCalledWith({ item: expect.objectContaining({ key: 'archived', id: 'archived' }) })
    expect(document.querySelector('.sapTntNLPopover')).toBeNull()
    expect(wrapper.get('#people > .sapTntNLI').classes()).toContain('sapTntNLISelected')
    wrapper.unmount()
  })

  it('moves the items that do not fit a collapsed list into the overflow menu', async () => {
    // Layout stub: items are 48px high, the list 200px.
    const offsetHeight = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
      if (this.id === 'onl')
        return 200
      return this.parentElement?.id === 'onl' ? 48 : 0
    })
    const onItemSelect = vi.fn()
    const wrapper = mount(Ui5SideNavigation, {
      attachTo: document.body,
      props: { id: 'osn', expanded: false, selectedKey: 'i5', onItemSelect },
      slots: { default: () => h(Ui5NavigationList, { id: 'onl' }, () => Array.from({ length: 8 }, (_, index) => h(Ui5NavigationListItem, { id: `i${index}`, itemKey: `i${index}`, text: `Item ${index}`, icon: 'sap-icon://home' }))) },
    })
    await nextTick()
    await nextTick()
    const state = () => [...document.querySelectorAll('#onl > li')].map(li => `${li.id}${li.classList.contains('sapTntNLIHidden') ? '(h)' : ''}`).join(' ')
    expect(state()).toBe('i0 i1 i2(h) i3(h) i4(h) i5 i6(h) i7(h) onl-overflow')
    const overflow = wrapper.get('#onl-overflow-a')
    expect(overflow.attributes()).toMatchObject({ 'role': 'menuitem', 'aria-haspopup': 'menu', 'aria-label': 'Displays additional navigation items that are hidden due to limited screen space', 'aria-selected': 'false' })
    expect(wrapper.get('#onl-overflow').classes()).toEqual(['sapTntNLOverflow'])
    await overflow.trigger('click')
    await nextTick()
    await nextTick()
    const menuItems = [...document.querySelectorAll('.sapMMenu .sapMMenuList > li')]
    expect(menuItems.map(item => item.textContent?.trim())).toEqual(['Item 2', 'Item 3', 'Item 4', 'Item 6', 'Item 7'])
    expect(wrapper.get('#onl-overflow > .sapTntNLI').classes()).toContain('sapTntNLIActive')
    ;(menuItems[1] as HTMLElement).click()
    await nextTick()
    await nextTick()
    expect(onItemSelect).toHaveBeenLastCalledWith({ item: expect.objectContaining({ key: 'i3' }) })
    expect(document.querySelector('.sapMMenu')).toBeNull()
    expect(state()).toBe('i0 i1 i2(h) i3 i4(h) i5(h) i6(h) i7(h) onl-overflow')
    wrapper.unmount()
    offsetHeight.mockRestore()
  })

  it('highlights the matching text like sap/base/strings/highlightText', () => {
    expect(ui5NavigationListHighlight('People and peoples', 'peo')).toEqual([
      { text: 'Peo', highlight: true },
      { text: 'ple and ', highlight: false },
      { text: 'peo', highlight: true },
      { text: 'ples', highlight: false },
    ])
    expect(ui5NavigationListHighlight('Home', '')).toEqual([{ text: 'Home', highlight: false }])
  })
})
