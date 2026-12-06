import type { Ui5IconTabHeaderPublicApi, Ui5IconTabItem } from '../../packages/ui5-vue/src/ui5IconTabHeader'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Ui5IconTabBar from '../../packages/ui5-vue/src/Ui5IconTabBar.vue'
import { ui5IconTabFirstVisibleItem, ui5IconTabLastVisibleItem } from '../../packages/ui5-vue/src/ui5IconTabHeader'
import Ui5IconTabHeader from '../../packages/ui5-vue/src/Ui5IconTabHeader.vue'

const items: Ui5IconTabItem[] = [{ key: 'all', text: 'All', count: '24' }, { key: 'open', text: 'Open', count: '12' }, { key: 'closed', text: 'Closed', count: '12' }]

describe('sap.m.IconTabHeader', () => {
  it('applies explicit tab density and tracks inherited density changes', async () => {
    const container = document.createElement('div')
    document.body.append(container)
    const wrapper = mount(Ui5IconTabBar, { attachTo: container, props: { items, tabDensityMode: 'Compact' } })
    const header = wrapper.get('.sapMITH')

    try {
      expect(header.classes()).toContain('sapUiSizeCompact')
      await wrapper.setProps({ tabDensityMode: 'Inherit' })
      expect(header.classes()).not.toContain('sapUiSizeCompact')

      container.classList.add('sapUiSizeCompact')
      await flushPromises()
      expect(header.classes()).toContain('sapUiSizeCompact')

      await wrapper.setProps({ tabDensityMode: 'Cozy' })
      expect(header.classes()).not.toContain('sapUiSizeCompact')
    }
    finally {
      wrapper.unmount()
      container.remove()
    }
  })

  it('renders the SAPUI5 1.153 IconTabHeaderRenderer and IconTabFilter markup', () => {
    const wrapper = mount(Ui5IconTabHeader, { props: { id: 'ith', items, selectedKey: 'all' } })
    expect(wrapper.classes()).toEqual(['sapMITH', 'sapContrastPlus', 'sapMITHBackgroundDesignSolid', 'sapMITBTextOnly'])
    expect(wrapper.attributes()).toMatchObject({ role: 'navigation', tabindex: '0' })
    const head = wrapper.get('#ith-head.sapMITBHead[role="tablist"][aria-orientation="horizontal"]')
    const [first, second] = head.findAll('.sapMITBItem')
    expect(first?.classes()).toEqual(['sapMITBItem', 'sapMITBVertical', 'sapMITBFilter', 'sapMITBFilterDefault', 'sapMITBSelected'])
    expect(first?.attributes()).toMatchObject({ 'role': 'tab', 'tabindex': '-1', 'aria-selected': 'true', 'aria-posinset': '1', 'aria-setsize': '3', 'aria-labelledby': 'ith-filter0-count ith-filter0-text' })
    expect(first?.get('.sapMITBFilterWrapper > .sapMITBTab > .sapMITBCount').text()).toBe('24')
    expect(first?.get('.sapMITBFilterWrapper > .sapMITBText.sapMITBBadgeHolder > .sapMITHTextContent').text()).toBe('All')
    expect(first?.find('.sapMITBContentArrow').exists()).toBe(true)
    expect(second?.attributes('aria-selected')).toBe('false')
    // The overflow tab is always rendered (visibility: hidden until it is needed).
    expect(wrapper.get('.sapMITHEndOverflow #ith-overflow[role="button"][aria-haspopup="menu"] .sapMITHTextContent').text()).toBe('More')
  })

  it('renders icons, separators, Inline mode counts and the horizontal design', () => {
    const wrapper = mount(Ui5IconTabHeader, { props: { id: 'ith', items: [
      { key: 'a', text: 'Alpha', icon: 'sap-icon://home', iconColor: 'Positive', count: '3' },
      { key: 'sep', text: '', separator: true },
      { key: 'b', text: 'Beta', icon: 'sap-icon://home', design: 'Horizontal', count: '5' },
    ] } })
    expect(wrapper.classes()).not.toContain('sapMITBTextOnly')
    const icon = wrapper.get('#ith-filter0-icon')
    expect(icon.classes()).toEqual(expect.arrayContaining(['sapUiIcon', 'sapMITBFilterIcon', 'sapMITBBadgeHolder', 'sapMITBFilterPositive']))
    expect(icon.attributes('data-sap-ui-icon-content')).toBeTruthy()
    expect(wrapper.get('#ith-filter1').classes()).toEqual(['sapMITBItem', 'sapMITBSep', 'sapMITBSepLine'])
    expect(wrapper.get('#ith-filter2').classes()).toContain('sapMITBHorizontal')
    expect(wrapper.get('#ith-filter2 .sapMITBHorizontalWrapper .sapMITBCount').text()).toBe('5')

    const inline = mount(Ui5IconTabHeader, { props: { items, mode: 'Inline' } })
    expect(inline.classes()).toEqual(expect.arrayContaining(['sapMITBInLine', 'sapMITBTextOnly']))
    expect(inline.find('.sapMITBTab').exists()).toBe(false)
    expect(inline.get('.sapMITBItem .sapMITHTextContent').text()).toBe('All (24)')
  })

  it('moves focus with arrows (ItemNavigation) and selects with Enter or click', async () => {
    const wrapper = mount(Ui5IconTabHeader, { props: { items, selectedKey: 'all' }, attachTo: document.body })
    const api = wrapper.vm as unknown as Ui5IconTabHeaderPublicApi
    const tabs = wrapper.findAll('[role="tab"]')
    await tabs[0]!.trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement).toBe(tabs[1]!.element)
    expect(api.getSelectedKey()).toBe('all')
    await tabs[1]!.trigger('keydown', { key: 'Enter' })
    expect(api.getSelectedKey()).toBe('open')
    expect(wrapper.emitted('select')?.[0]?.[0]).toMatchObject({ parameters: { key: 'open', previousKey: 'all' } })
    await tabs[2]!.trigger('click')
    expect(api.getSelectedKey()).toBe('closed')
    await tabs[2]!.trigger('click')
    expect(wrapper.emitted('select')).toHaveLength(2)
    expect(wrapper.emitted('selectedItemPress')).toHaveLength(1)
    wrapper.unmount()
  })

  it('keeps the filter rendering when the header is disabled and only sets aria-disabled', () => {
    const wrapper = mount(Ui5IconTabHeader, { props: { items, selectedKey: 'all', enabled: false } })
    expect(wrapper.attributes('aria-disabled')).toBe('true')
    expect(wrapper.get('.sapMITBItem').classes()).toEqual(['sapMITBItem', 'sapMITBVertical', 'sapMITBFilter', 'sapMITBFilterDefault', 'sapMITBSelected'])
  })
})

describe('sap.m.IconTabHeader overflow', () => {
  it('hides the tabs that do not fit, shows More and selects hidden tabs from its IconTabBarSelectList', async () => {
    // Layout like SAPUI5 at 25rem: the -head is 336px wide, 265px once the overflow tab is visible; tabs are 51px and 67px.
    const width = vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
      if (this.classList.contains('sapMITBHead'))
        return this.closest('.sapMITHEndOverflowList') ? 265 : 336
      if (this.matches('.sapMITBHead > .sapMITBItem'))
        return this.id.endsWith('filter0') ? 51 : 67
      return 0
    })
    const tabs = Array.from({ length: 10 }, (_, index) => ({ key: `tab${index + 1}`, text: `Tab ${index + 1}`, count: String((index + 1) * 3) }))
    const wrapper = mount(Ui5IconTabHeader, { props: { id: 'ith', items: tabs, selectedKey: 'tab1' }, attachTo: document.body })
    for (let attempt = 0; attempt < 4; attempt++)
      await wrapper.vm.$nextTick()
    const pattern = () => wrapper.findAll('.sapMITBHead > .sapMITBItem').map(tab => tab.classes('sapMITBFilterHidden') ? 'H' : 'V').join('')
    expect(pattern()).toBe('VVVVHHHHHH')
    expect(wrapper.classes()).toContain('sapMITHEndOverflowList')
    const overflow = wrapper.get('#ith-overflow')
    expect(overflow.classes()).toContain('sapMITHOverflowVisible')
    await overflow.trigger('click')
    for (let attempt = 0; attempt < 4; attempt++)
      await wrapper.vm.$nextTick()
    expect(overflow.attributes('aria-expanded')).toBe('true')
    const list = document.querySelector<HTMLElement>('#ith-overflow-selectList.sapMITBSelectList.sapMITBSelectListTextOnly[role="menu"]')!
    const entries = [...list.querySelectorAll<HTMLElement>('li.sapMITBSelectItem[role="menuitem"]')]
    expect(entries.map(entry => entry.textContent?.trim())).toEqual(['Tab 5 (15)', 'Tab 6 (18)', 'Tab 7 (21)', 'Tab 8 (24)', 'Tab 9 (27)', 'Tab 10 (30)'])
    expect([entries[2]!.getAttribute('aria-posinset'), entries[2]!.getAttribute('aria-setsize')]).toEqual(['7', '10'])
    entries[2]!.click()
    for (let attempt = 0; attempt < 10; attempt++)
      await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:selectedKey')?.at(-1)).toEqual(['tab7'])
    // The selected tab is reserved first, so it moves into the strip like SAPUI5 (VVVHHHV*HHH).
    expect(pattern()).toBe('VVVHHHVHHH')
    expect(wrapper.get('#ith-filter6').classes()).toContain('sapMITBSelected')
    width.mockRestore()
    wrapper.unmount()
  })
})

describe('sap.m.IconTabBar', () => {
  const barItems: Ui5IconTabItem[] = [{ key: 'overview', text: 'Overview' }, { key: 'details', text: 'Details' }]

  it('renders the IconTabBarRenderer markup with the selected tab labelling the content', () => {
    const wrapper = mount(Ui5IconTabBar, { props: { id: 'itb', items: barItems, selectedKey: 'overview' }, slots: { content: '<p>Overview content</p>' } })
    expect(wrapper.classes()).toEqual(['sapMITB', 'sapMITBBackgroundDesignSolid'])
    expect(wrapper.find('#itb--header.sapMITH').exists()).toBe(true)
    expect(wrapper.get('#itb--header-filter0').attributes('aria-controls')).toBe('itb-content')
    const content = wrapper.get('#itb-containerContent.sapMITBContainerContent > #itb-content.sapMITBContent[role="tabpanel"]')
    expect(content.attributes('aria-labelledby')).toBe('itb--header-filter0')
    expect(content.text()).toBe('Overview content')
    expect(wrapper.find('.sapMITBExpandButton').exists()).toBe(false)
  })

  it('collapses and expands by pressing the selected tab and hides the selection while collapsed', async () => {
    const wrapper = mount(Ui5IconTabBar, { props: { id: 'itb', items: barItems, selectedKey: 'overview' }, slots: { content: '<p>Overview content</p>' } })
    await wrapper.get('#itb--header-filter0').trigger('click')
    expect(wrapper.emitted('expand')?.[0]?.[0]).toMatchObject({ parameters: { expand: false, collapse: true } })
    expect(wrapper.get('.sapMITBContainerContent').classes()).toContain('sapMITBContentClosed')
    expect(wrapper.get('#itb-content').attributes('style')).toContain('display: none')
    expect(wrapper.find('.sapMITBSelected').exists()).toBe(false)
    // The first press on another tab of a collapsed bar selects it and expands the content.
    await wrapper.get('#itb--header-filter1').trigger('click')
    expect(wrapper.emitted('update:selectedKey')?.at(-1)).toEqual(['details'])
    expect(wrapper.emitted('expand')?.[1]?.[0]).toMatchObject({ parameters: { expand: true, collapse: false } })
    expect(wrapper.get('#itb--header-filter1').classes()).toContain('sapMITBSelected')
  })

  it('does not collapse when it is not expandable', async () => {
    const wrapper = mount(Ui5IconTabBar, { props: { items: barItems, selectedKey: 'overview', expandable: false } })
    await wrapper.get('.sapMITBSelected').trigger('click')
    expect(wrapper.emitted('expand')).toBeUndefined()
    expect(wrapper.get('.sapMITBContainerContent').classes()).not.toContain('sapMITBContentClosed')
  })
})

describe('sap.m.IconTabHeader StartAndEnd overflow', () => {
  it('finds the first and last visible items like _findFirstVisibleItem / _findLastVisibleItem', () => {
    const strip = Array.from({ length: 6 }, () => ({ size: 50, separator: false }))
    expect(ui5IconTabFirstVisibleItem(strip, 200, 50)).toBe(3)
    expect(ui5IconTabFirstVisibleItem(strip, 200, 50, 1)).toBe(0)
    expect(ui5IconTabLastVisibleItem(strip, 200, 50)).toBe(2)
    expect(ui5IconTabLastVisibleItem(strip, 200, 50, 2)).toBe(4)
    // A separator at the end of the strip moves into the overflow.
    expect(ui5IconTabLastVisibleItem([{ size: 50, separator: false }, { size: 50, separator: true }, { size: 50, separator: false }], 150, 50)).toBe(0)
  })

  it('keeps the tab order with overflow tabs on both ends around a middle selection', async () => {
    // Layout stub: tabs are 67px, the -head is 400px minus 50px per visible overflow tab (300px with both).
    const offsetWidth = vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
      if (this.classList.contains('sapMITBHead')) {
        const root = this.closest('.sapMITH')
        return 400 - (root?.classList.contains('sapMITHStartOverflowList') ? 50 : 0) - (root?.classList.contains('sapMITHEndOverflowList') ? 50 : 0)
      }
      return this.classList.contains('sapMITBFilter') && this.parentElement?.classList.contains('sapMITBHead') ? 67 : 0
    })
    const tabs = Array.from({ length: 12 }, (_, index) => ({ id: `ith-f${index + 1}`, key: `tab${index + 1}`, text: `Tab ${index + 1}` }))
    const shown = (wrapper: ReturnType<typeof mount>) => wrapper.findAll('.sapMITBHead > .sapMITBFilter').filter(tab => !tab.classes('sapMITBFilterHidden')).map(tab => tab.attributes('id'))
    const settle = async () => {
      for (let i = 0; i < 12; i++)
        await nextTick()
    }
    const wrapper = mount(Ui5IconTabHeader, { attachTo: document.body, props: { id: 'ith', mode: 'Inline', tabsOverflowMode: 'StartAndEnd', selectedKey: 'tab6', items: tabs } })
    await settle()
    expect(shown(wrapper)).toEqual(['ith-f3', 'ith-f4', 'ith-f5', 'ith-f6'])
    expect(wrapper.get('#ith-startOverflow').classes()).toContain('sapMITHOverflowVisible')
    expect(wrapper.get('#ith-overflow').classes()).toContain('sapMITHOverflowVisible')
    expect(wrapper.get('#ith').classes()).toEqual(expect.arrayContaining(['sapMITHStartOverflowList', 'sapMITHEndOverflowList']))
    expect(wrapper.get('#ith-startOverflow-text').text()).toBe('+2')
    expect(wrapper.get('#ith-overflow-text').text()).toBe('+6')

    await wrapper.get('#ith-startOverflow').trigger('click')
    await settle()
    expect(document.querySelectorAll('#ith-startOverflow-selectList li').length).toBe(2)

    await wrapper.setProps({ selectedKey: 'tab12' })
    await settle()
    expect(shown(wrapper)).toEqual(['ith-f8', 'ith-f9', 'ith-f10', 'ith-f11', 'ith-f12'])
    expect(wrapper.get('#ith-overflow').classes()).not.toContain('sapMITHOverflowVisible')

    await wrapper.setProps({ selectedKey: 'tab1' })
    await settle()
    expect(shown(wrapper)).toEqual(['ith-f1', 'ith-f2', 'ith-f3', 'ith-f4', 'ith-f5'])
    expect(wrapper.get('#ith-startOverflow').classes()).not.toContain('sapMITHOverflowVisible')
    wrapper.unmount()
    offsetWidth.mockRestore()
  })
})
