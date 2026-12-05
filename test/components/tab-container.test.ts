import type { Ui5TabContainerEvent, Ui5TabContainerPublicApi } from '../../packages/ui5-vue/src/ui5TabContainer'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5TabContainer from '../../packages/ui5-vue/src/Ui5TabContainer.vue'
import { ui5TabContainerMetadata } from '../../packages/ui5-vue/src/ui5TabContainerMetadata'

const items = [
  { key: 'one', name: 'One', content: 'First content' },
  { key: 'two', name: 'Two', modified: true, content: 'Second content' },
]

describe('sap.m.TabContainer', () => {
  it('renders its first tab and matching panel by default', () => {
    const wrapper = mount(Ui5TabContainer, { props: { id: 'tabs', items } })
    expect(wrapper.get('[role="tablist"]').element.children).toHaveLength(2)
    expect(wrapper.get('[role="tab"][aria-selected="true"]').text()).toContain(
      'One',
    )
    expect(wrapper.get('[role="tabpanel"]').text()).toContain('First content')
  })

  it('selects tabs with click and arrow keys and emits SAP style events', async () => {
    const wrapper = mount(Ui5TabContainer, { props: { items } })
    await wrapper.get('[data-tab-index="1"]').trigger('click')
    expect(wrapper.emitted('itemSelect')?.[0]?.[0]).toMatchObject({
      parameters: { item: items[1] },
    })
    expect(wrapper.get('[role="tabpanel"]').text()).toContain('Second content')
    // ItemNavigation: arrows only move focus, Enter selects the focused tab.
    await wrapper
      .get('[data-tab-index="1"]')
      .trigger('keydown', { key: 'ArrowLeft' })
    expect(wrapper.get('[role="tab"][aria-selected="true"]').text()).toContain('Two')
    await wrapper.get('[data-tab-index="0"]').trigger('keydown', { key: 'Enter' })
    expect(wrapper.get('[role="tab"][aria-selected="true"]').text()).toContain('One')
  })

  it('renders the SAPUI5 1.153 TabStrip markup', () => {
    const wrapper = mount(Ui5TabContainer, { props: { id: 'tc', showAddNewButton: true, items: [{ key: 'one', name: 'One', additionalText: '4', modified: true, icon: 'sap-icon://home' }, { key: 'two', name: 'A tab name longer than twenty-five characters' }] } })
    expect(wrapper.classes()).toContain('sapUiShowAddNewButton')
    expect(wrapper.find('.sapMTabStripContainer > #tc--tabstrip.sapMTabStrip.sapContrastPlus > #tc--tabstrip-tabsContainer.sapMTSTabsContainer[tabindex="0"] > #tc--tabstrip-tabs.sapMTSTabs[role="tablist"]').exists()).toBe(true)
    const [first, second] = wrapper.findAll('.sapMTabStripItem')
    expect(first?.classes()).toEqual(expect.arrayContaining(['sapMTabStripItemSelected', 'sapMTabStripItemModified']))
    expect(first?.attributes()).toMatchObject({ 'aria-posinset': '1', 'aria-setsize': '2', 'aria-controls': 'tc-content', 'tabindex': '-1' })
    expect(first?.get('.sapMTabContIcon').attributes('data-sap-ui-icon-content')).toBeTruthy()
    expect(first?.get('.sapMTSTexts .sapMTabStripItemAddText').text()).toBe('4')
    expect(first?.find('.sapMTabStripItemLabel .sapMTabStripItemModifiedSymbol').exists()).toBe(true)
    expect(first?.get('.sapMTSItemCloseBtnCnt .sapMBtn.sapMTabStripSelectListItemCloseBtn').attributes()).toMatchObject({ 'title': 'Close', 'aria-hidden': 'true', 'tabindex': '-1' })
    expect(second?.get('.sapMTabStripItemLabel').text()).toBe('A tab name longer than tw...')
    expect(wrapper.get('.sapMTSTouchArea .sapMBtn.sapMTSAddNewTabBtn').attributes('title')).toBe('Add New Tab')
  })

  it('keeps the tab when itemClose or itemSelect is prevented', async () => {
    const wrapper = mount(Ui5TabContainer, { props: { items, onItemClose: (event: Ui5TabContainerEvent) => event.preventDefault(), onItemSelect: (event: Ui5TabContainerEvent) => event.preventDefault() } })
    const api = wrapper.vm as unknown as Ui5TabContainerPublicApi
    await wrapper.get('[data-tab-index="0"] .sapMTabStripSelectListItemCloseBtn').trigger('click')
    expect(api.getItems()).toHaveLength(2)
    await wrapper.get('[data-tab-index="1"]').trigger('click')
    expect(api.getSelectedItem()?.key).toBe('one')
  })

  it('supports adding, inserting, removing and destroying item aggregations', () => {
    const wrapper = mount(Ui5TabContainer, { props: { items } })
    const api = wrapper.vm as unknown as Ui5TabContainerPublicApi
    const third = { key: 'three', name: 'Three' }
    expect(api.addItem(third).getItems()).toHaveLength(3)
    api.insertItem({ key: 'zero', name: 'Zero' }, 0)
    expect(api.getItems()[0]?.key).toBe('zero')
    expect(api.removeItem('three')?.name).toBe('Three')
    expect(api.destroyItems().getItems()).toEqual([])
  })

  it('closes a tab and chooses the adjacent item', async () => {
    const wrapper = mount(Ui5TabContainer, { props: { items } })
    const api = wrapper.vm as unknown as Ui5TabContainerPublicApi
    await wrapper
      .get('[data-tab-index="0"] .sapMTabStripSelectListItemCloseBtn')
      .trigger('click')
    expect(wrapper.emitted('itemClose')).toHaveLength(1)
    expect(api.getItems()).toHaveLength(1)
    expect(api.getSelectedItem()?.key).toBe('two')
  })

  it('exposes the native metadata, selected item and configurable appearance', () => {
    const wrapper = mount(Ui5TabContainer, {
      props: {
        items,
        selectedItem: 'two',
        showAddNewButton: true,
        backgroundDesign: 'Solid',
      },
    })
    const api = wrapper.vm as unknown as Ui5TabContainerPublicApi
    expect(api.getMetadata()).toBe(ui5TabContainerMetadata)
    expect(api.getSelectedItem()?.key).toBe('two')
    expect(wrapper.find('.sapMTSAddNewTabBtn').exists()).toBe(true)
    expect(wrapper.get('.sapMTabContainerContent').classes()).toContain(
      'sapMTabContainerContentSolid',
    )
    expect(api.setBackgroundDesign('Transparent').getBackgroundDesign()).toBe(
      'Transparent',
    )
  })

  it('emits the add tab event and suppresses hidden rendering', async () => {
    const wrapper = mount(Ui5TabContainer, {
      props: { items, showAddNewButton: true },
    })
    await wrapper.get('.sapMTSAddNewTabBtn').trigger('click')
    expect(wrapper.emitted('addNewButtonPress')).toHaveLength(1)
    await wrapper.setProps({ visible: false })
    expect(wrapper.find('.sapMTabContainer').exists()).toBe(false)
  })
})
