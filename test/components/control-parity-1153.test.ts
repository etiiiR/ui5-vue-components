import type { Ui5BarPublicApi } from '../../packages/ui5-vue/src/ui5Bar'
import { JsonModel } from '@ui5-vue/core/models/jsonModel'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import Ui5Bar from '../../packages/ui5-vue/src/Ui5Bar.vue'
import Ui5FacetFilterList from '../../packages/ui5-vue/src/Ui5FacetFilterList.vue'
import Ui5FeedInput from '../../packages/ui5-vue/src/Ui5FeedInput.vue'
import Ui5IconTabBar from '../../packages/ui5-vue/src/Ui5IconTabBar.vue'
import Ui5InputListItem from '../../packages/ui5-vue/src/Ui5InputListItem.vue'
import Ui5MaskInput from '../../packages/ui5-vue/src/Ui5MaskInput.vue'
import Ui5MenuItem from '../../packages/ui5-vue/src/Ui5MenuItem.vue'
import { Ui5LinkData } from '../../packages/ui5-vue/src/ui5NavigationPopover'
import Ui5NotificationList from '../../packages/ui5-vue/src/Ui5NotificationList.vue'
import Ui5ObjectListItem from '../../packages/ui5-vue/src/Ui5ObjectListItem.vue'
import Ui5Page from '../../packages/ui5-vue/src/Ui5Page.vue'
import Ui5Slider from '../../packages/ui5-vue/src/Ui5Slider.vue'
import Ui5Tree from '../../packages/ui5-vue/src/Ui5Tree.vue'

describe('sAPUI5 1.153 control API differences', () => {
  it('inserts Bar content in each area and reports the updated order', () => {
    const wrapper = mount(Ui5Bar)
    const api = wrapper.vm as unknown as Ui5BarPublicApi
    const node = h('span', 'New')
    for (const side of ['Left', 'Middle', 'Right'] as const) {
      api[`addContent${side}`](h('span', 'Existing'))
      api[`insertContent${side}`](node, -1)
      expect(api[`getContent${side}`]()[0]).toBe(node)
      expect(wrapper.emitted(`update:content${side}`)).toHaveLength(2)
    }
    wrapper.unmount()
  })

  it('inserts a FeedInput action and emits the resulting order', () => {
    const wrapper = mount(Ui5FeedInput)
    const action = { id: 'action', icon: 'sap-icon://add' }
    wrapper.vm.insertAction(action, 5)
    expect(wrapper.vm.getActions()).toEqual([action])
    expect(wrapper.emitted('update:actions')).toHaveLength(1)
    wrapper.unmount()
  })

  it('attaches and detaches a facet search listener with data and context', () => {
    const onSearch = vi.fn()
    const wrapper = mount(Ui5FacetFilterList, { attrs: { onSearch } })
    const listener = {}
    const data = { facet: 'status' }
    const handler = vi.fn()
    wrapper.vm.attachSearch(data, handler, listener)
    wrapper.vm.fireSearch({ term: 'open' })
    expect(handler).toHaveBeenCalledWith(expect.objectContaining({ parameters: { term: 'open' } }), data)
    expect(handler.mock.contexts[0]).toBe(listener)
    wrapper.vm.detachSearch(handler, listener).fireSearch({ term: 'closed' })
    expect(handler).toHaveBeenCalledTimes(1)
    expect(onSearch).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })

  it('edits rendered input, menu and page aggregations', async () => {
    const inputItem = mount(Ui5InputListItem, { slots: { default: () => h('input', { id: 'original' }) } })
    const menuItem = mount(Ui5MenuItem)
    const page = mount(Ui5Page)
    inputItem.vm.insertContent(h('input', { id: 'inserted' }), 0)
    menuItem.vm.addEndContent(h('button', { id: 'end' }, 'End'))
    menuItem.vm.addAriaDescribedBy('description')
    page.vm.addContent(h('div', { id: 'content' }, 'Content'))
    page.vm.setFooter(h('div', { id: 'footer-content' }, 'Footer'))
    await nextTick()
    expect(inputItem.findAll('input').map(input => input.attributes('id'))).toEqual(['inserted', 'original'])
    expect(menuItem.get('#end').text()).toBe('End')
    expect(page.get('#content').text()).toBe('Content')
    expect(page.get('#footer-content').text()).toBe('Footer')
    expect(menuItem.vm.removeAllAriaDescribedBy()).toEqual(['description'])
    expect(inputItem.vm.removeContent('original')?.props?.id).toBe('original')
    menuItem.vm.destroyEndContent()
    page.vm.destroyContent().destroyFooter()
    await nextTick()
    expect(inputItem.findAll('input')).toHaveLength(1)
    expect(menuItem.find('#end').exists()).toBe(false)
    expect(page.find('#content').exists()).toBe(false)
    expect(page.find('#footer-content').exists()).toBe(false)
    inputItem.unmount()
    menuItem.unmount()
    page.unmount()
  })

  it('clears IconTabBar items and selection using the aggregation API', () => {
    const items = [{ key: 'one', text: 'One' }, { key: 'two', text: 'Two' }]
    const wrapper = mount(Ui5IconTabBar, { props: { items, selectedKey: 'two' } })
    expect(wrapper.vm.removeAllItems()).toEqual(items)
    expect(wrapper.vm.getSelectedItem()).toBeNull()
    expect(wrapper.vm.getSelectedKey()).toBe('')
    wrapper.vm.addItem(items[0]!)
    wrapper.vm.destroyItems()
    expect(wrapper.vm.getItems()).toEqual([])
    wrapper.unmount()
  })

  it('replaces the rule for a mask symbol at the requested index', () => {
    const first = { maskFormatSymbol: 'X', regex: '[A-Z]' }
    const second = { maskFormatSymbol: 'Y', regex: '[0-9]' }
    const replacement = { maskFormatSymbol: 'X', regex: '[a-z]' }
    const wrapper = mount(Ui5MaskInput, { props: { mask: 'XY', rules: [first, second] } })
    wrapper.vm.insertRule(replacement, 1)
    expect(wrapper.vm.getRules()[1]).toEqual(replacement)
    expect(wrapper.vm.getRules()).toContainEqual(second)
    expect(wrapper.vm.getRules().filter(rule => rule.maskFormatSymbol === 'X')).toEqual([replacement])
    wrapper.vm.setPreferUserInteraction(true)
    wrapper.unmount()
  })

  it('updates ObjectListItem attributes in order and returns the removed attribute', () => {
    const first = { text: 'First' }
    const second = { text: 'Second' }
    const wrapper = mount(Ui5ObjectListItem, { props: { attributes: [second] } })
    wrapper.vm.insertAttribute(first, 0)
    expect(wrapper.vm.getAttributes()).toEqual([first, second])
    expect(wrapper.vm.removeAttribute(second)).toEqual(second)
    expect(wrapper.vm.getAttributes()).toEqual([first])
    expect(wrapper.emitted('update:attributes')).toHaveLength(2)
    wrapper.unmount()
  })

  it('reads the slider value through the semantic form interface', () => {
    const wrapper = mount(Ui5Slider)
    wrapper.vm.setValue(13)
    expect(wrapper.vm.getFormFormattedValue()).toBe(13)
    expect(wrapper.vm.getFormValueProperty()).toBe('value')
    expect(wrapper.vm.getFormObservingProperties()).toEqual(['value'])
    expect(wrapper.vm.getFormRenderAsControl()).toBe(false)
    wrapper.unmount()
  })

  it('round trips link visibility without changing serialized navigation data', () => {
    const link = new Ui5LinkData({ href: '#Object-display', initiallyVisible: true })
    expect(link.getInitiallyVisible()).toBe(true)
    expect(link.getVisibleChangedByUser()).toBe(false)
    expect(link.setVisibleChangedByUser(true)).toBe(link)
    expect(link.getVisibleChangedByUser()).toBe(true)
    expect(link.getJson()).toMatchObject({ href: '#Object-display', visible: true })
    expect(link.getJson()).not.toHaveProperty('visibleChangedByUser')
  })

  it('delegates notification selection to the owning ListBase', async () => {
    const wrapper = mount(Ui5NotificationList, { props: { items: [{ id: 'notification', title: 'Notification' }] } })
    wrapper.vm.setMode('MultiSelect').setSelectedItemById('notification')
    await nextTick()
    expect(wrapper.vm.getSelectedItems()).toHaveLength(1)
    expect(wrapper.vm.getSelectedContexts()).toEqual([])
    wrapper.vm.removeSelections()
    expect(wrapper.vm.getSelectedItem()).toBeNull()
    wrapper.unmount()
  })

  it('selects and rebinds a model-backed tree through its ref', async () => {
    const model = new JsonModel<object>({ first: [{ title: 'First' }], second: [{ title: 'Second' }] })
    const wrapper = mount(Ui5Tree, { props: { model, path: '/first', mode: 'MultiSelect' } })
    wrapper.vm.selectAll()
    expect(wrapper.vm.getSelectedItem()?.getId()).toBe(wrapper.vm.getItemControls()[0]?.getId())
    expect(wrapper.vm.getSelectedContextPaths()).toEqual(['/first/0'])
    wrapper.vm.unbindItems().bindItems('/second')
    await nextTick()
    expect(wrapper.text()).toContain('Second')
    expect(wrapper.vm.getSelectedItems()).toEqual([])
    wrapper.unmount()
  })
})
