import type { Ui5GroupHeaderListItemPublicApi } from '../../packages/ui5-vue/src/ui5GroupHeaderListItem'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import Ui5GroupHeaderListItem from '../../packages/ui5-vue/src/Ui5GroupHeaderListItem.vue'
import { ui5GroupHeaderListItemMetadata } from '../../packages/ui5-vue/src/ui5GroupHeaderListItemMetadata'
import Ui5List from '../../packages/ui5-vue/src/Ui5List.vue'
import Ui5ListBase from '../../packages/ui5-vue/src/Ui5ListBase.vue'
import { ui5ListItemBaseMetadata } from '../../packages/ui5-vue/src/ui5ListItemBaseMetadata'
import Ui5StandardListItem from '../../packages/ui5-vue/src/Ui5StandardListItem.vue'

describe('sap.m.GroupHeaderListItem', () => {
  it('renders the group header ARIA state and the nested sub list owning its grouped items', async () => {
    const wrapper = mount(Ui5List, {
      attachTo: document.body,
      slots: { itemControls: () => [h(Ui5GroupHeaderListItem, { id: 'gh', title: 'Hardware' }), h(Ui5StandardListItem, { id: 'm', title: 'Monitor' }), h(Ui5StandardListItem, { id: 'k', title: 'Keyboard' }), h(Ui5GroupHeaderListItem, { id: 'gh2', title: 'Software' })] },
    })
    await wrapper.vm.$nextTick()
    const header = wrapper.get('#gh')

    expect(header.attributes()).toMatchObject({ 'role': 'listitem', 'aria-label': 'Hardware', 'aria-roledescription': 'Group Header' })
    expect(header.attributes('aria-owns')).toBeUndefined()
    expect(header.get('.sapMLIBContent > ul').attributes()).toMatchObject({ 'role': 'list', 'aria-labelledby': 'gh-title', 'aria-owns': 'm k' })
    expect(wrapper.get('#gh2 ul').attributes('aria-owns')).toBeUndefined()
    wrapper.unmount()
  })

  it('owns its grouped items directly in a listbox', async () => {
    const wrapper = mount(Ui5ListBase, {
      props: { ariaRole: 'listbox' },
      attachTo: document.body,
      slots: { itemControls: () => [h(Ui5GroupHeaderListItem, { id: 'gh', title: 'Hardware' }), h(Ui5StandardListItem, { id: 'm', title: 'Monitor' })] },
    })
    await wrapper.vm.$nextTick()

    expect(wrapper.get('#gh').attributes()).toMatchObject({ 'role': 'group', 'aria-owns': 'm' })
    expect(wrapper.find('#gh ul').exists()).toBe(false)
    wrapper.unmount()
  })

  it('renders the group title as a list header and gives count property precedence', () => {
    const wrapper = mount(Ui5GroupHeaderListItem, { props: { id: 'hardware', title: 'Hardware', count: '12 items', counter: 9 } })

    expect(wrapper.element.tagName).toBe('LI')
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMLIB', 'sapMGHLI', 'sapMLIBTypeInactive']))
    expect(wrapper.get('.sapMGHLITitle').text()).toBe('Hardware')
    expect(wrapper.get('.sapMGHLICounter').element.textContent).toBe(' (12 items)')
    expect(wrapper.attributes()).toMatchObject({ role: 'listitem', tabindex: '-1' })
  })

  it('falls back to the inherited counter and omits empty counter content', () => {
    const withFallback = mount(Ui5GroupHeaderListItem, { props: { title: 'Products', counter: 8 } })
    const withoutCounter = mount(Ui5GroupHeaderListItem, { props: { title: 'Empty', counter: 0 } })

    expect(withFallback.get('.sapMGHLICounter').element.textContent).toBe(' (8)')
    expect(withoutCounter.find('.sapMGHLICounter').exists()).toBe(false)
  })

  it('supports title direction and deprecated uppercase rendering', () => {
    const wrapper = mount(Ui5GroupHeaderListItem, { props: { title: 'الأجهزة', titleTextDirection: 'RTL', upperCase: true } })

    expect(wrapper.get('.sapMGHLITitle').attributes('dir')).toBe('rtl')
    expect(wrapper.classes()).toContain('sapMGHLIUpperCase')
  })

  it('exposes the GroupHeaderListItem and inherited metadata APIs', async () => {
    const wrapper = mount(Ui5GroupHeaderListItem, { props: { title: 'Hardware' } })
    const api = wrapper.vm as unknown as Ui5GroupHeaderListItemPublicApi

    expect(api.getMetadata()).toBe(ui5GroupHeaderListItemMetadata)
    expect(api.isA(['sap.m.GroupHeaderListItem', 'sap.m.ListItemBase'])).toBe(true)
    expect(api.isA('sap.m.ITableItem')).toBe(true)
    expect(api.getAccessibilityInfo()).toMatchObject({ type: '', description: 'Hardware', focusable: true })
    expect(ui5GroupHeaderListItemMetadata.getParent()).toBe(ui5ListItemBaseMetadata)
    expect(api.isGroupHeader()).toBe(true)
    expect(api.shouldClearLastValue()).toBe(true)
    expect(api.getMode()).toBe('None')
    expect(api.isSelectable()).toBe(false)
    expect(api.getSelected()).toBe(false)
    api.setTitle('Software').setCount('4')
    api.addStyleClass('custom-group-heading')
    await wrapper.vm.$nextTick()
    expect(api.getContentAnnouncement()).toBe('Software')
    expect(wrapper.emitted('update:title')).toEqual([['Software']])
    expect(wrapper.emitted('update:count')).toEqual([['4']])
    expect(api.hasStyleClass('custom-group-heading')).toBe(true)
    expect(wrapper.classes()).toContain('custom-group-heading')
  })

  it('exposes the inherited fire and attach APIs', () => {
    const wrapper = mount(Ui5GroupHeaderListItem)
    const api = wrapper.vm as unknown as Ui5GroupHeaderListItemPublicApi
    let source: unknown
    const handler = (event: { getSource: () => unknown }) => source = event.getSource()

    expect(api.attachDetailPress(handler).fireDetailPress().getId()).toBe(api.getId())
    expect((source as { getId: () => string }).getId()).toBe(api.getId())
    expect(wrapper.emitted('detailPress')).toHaveLength(1)
  })

  it('exposes the inherited actions aggregation while standalone rendering stays with ListBase', () => {
    const wrapper = mount(Ui5GroupHeaderListItem, { slots: { actions: '<button type="button">More</button>' } })
    const api = wrapper.vm as unknown as Ui5GroupHeaderListItemPublicApi

    expect(wrapper.find('.sapMLIBActions').exists()).toBe(false)
    expect(api.getActions()).toHaveLength(1)
    expect(api.indexOfAction(api.getActions()[0]!)).toBe(0)
  })

  it('tracks its ListBase parent and resolves list/table context', () => {
    const wrapper = mount(Ui5ListBase, {
      slots: {
        itemControls: () => h(Ui5GroupHeaderListItem, { id: 'group-header-parent', title: 'Hardware' }),
      },
    })
    const groupHeader = wrapper.findComponent(Ui5GroupHeaderListItem).vm as unknown as Ui5GroupHeaderListItemPublicApi

    expect(groupHeader.getParent()).toBe(groupHeader.getList())
    expect((groupHeader.getList() as { isA: (name: string) => boolean }).isA('sap.m.ListBase')).toBe(true)
    expect(groupHeader.getTable()).toBeUndefined()
    groupHeader.setParent(null)
    expect(groupHeader.getParent()).toBeNull()
  })
})
