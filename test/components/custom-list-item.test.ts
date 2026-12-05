import type { Ui5CustomListItemPublicApi } from '../../packages/ui5-vue/src/ui5CustomListItem'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import Ui5CustomListItem from '../../packages/ui5-vue/src/Ui5CustomListItem.vue'
import { ui5CustomListItemMetadata } from '../../packages/ui5-vue/src/ui5CustomListItemMetadata'

describe('sap.m.CustomListItem', () => {
  it('keeps the Detail type class without a list item action limit and labels the counter', () => {
    const wrapper = mount(Ui5CustomListItem, { props: { id: 'cli', type: 'DetailAndActive', counter: 7 } })

    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMCLI', 'sapMLIBTypeDetailAndActive', 'sapMLIBActionable']))
    expect(wrapper.get('#cli-counter').attributes('aria-label')).toBe('Counter 7')
  })

  it('renders custom slotted content inside the OpenUI5 list-item structure', () => {
    const wrapper = mount(Ui5CustomListItem, {
      props: { id: 'custom-item', type: 'Navigation', selected: true, highlight: 'Warning', navigated: true },
      slots: { default: () => [h('span', 'Shipment'), h('span', 'Ready')] },
    })

    expect(wrapper.element.tagName).toBe('LI')
    expect(wrapper.attributes()).toMatchObject({ 'id': 'custom-item', 'role': 'listitem', 'tabindex': '-1', 'aria-current': 'true' })
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMLIB', 'sapMCLI', 'sapMLIBTypeNavigation', 'sapMLIBSelected']))
    expect(wrapper.get('.sapMLIBHighlight').classes()).toContain('sapMLIBHighlightWarning')
    expect(wrapper.get('.sapMLIBImgNav').attributes('aria-label')).toBe('Navigation')
    expect(wrapper.get('.sapMLIBContent').text()).toBe('ShipmentReady')
  })

  it('exposes inherited metadata and prefers accDescription for accessibility announcements', async () => {
    const wrapper = mount(Ui5CustomListItem, {
      props: { accDescription: 'Custom announcement' },
      slots: { default: () => h('span', 'Hidden source text') },
    })
    const api = wrapper.vm as unknown as Ui5CustomListItemPublicApi

    expect(api.getMetadata()).toBe(ui5CustomListItemMetadata)
    expect(api.getMetadata().getDefaultAggregationName()).toBe('content')
    expect(api.isA(['sap.m.CustomListItem', 'sap.m.ListItemBase', 'sap.ui.core.Control'])).toBe(true)
    expect(api.getContentAnnouncement()).toBe('Custom announcement')
    expect(api.getAccessibilityInfo().description).toContain('Custom announcement')

    api.setAccDescription(null)
    await wrapper.vm.$nextTick()
    expect(api.getAccDescription()).toBe('')
    expect(api.getContentAnnouncement()).toBe('Hidden source text')
  })

  it('supports chainable content aggregation methods and emits Vue updates', async () => {
    const wrapper = mount(Ui5CustomListItem)
    const api = wrapper.vm as unknown as Ui5CustomListItemPublicApi
    const first = h('span', 'First')
    const second = h('span', 'Second')
    const third = h('span', 'Third')

    api.addContent(first).insertContent(second, 0).setContent([...api.getContent(), third])
    await wrapper.vm.$nextTick()
    expect(api.indexOfContent(second)).toBe(0)
    expect(wrapper.get('.sapMLIBContent').text()).toBe('SecondFirstThird')
    expect(wrapper.emitted('update:content')).toHaveLength(3)
    expect(api.removeContent(1)).toBe(first)
    expect(api.removeAllContent()).toEqual([second, third])
    expect(api.destroyContent().getId()).toBe(api.getId())
  })

  it('keeps inherited press event source and fluent API behavior', async () => {
    const wrapper = mount(Ui5CustomListItem, { props: { type: 'Active' }, slots: { default: () => 'Run task' } })
    const api = wrapper.vm as unknown as Ui5CustomListItemPublicApi
    const handler = vi.fn()

    api.attachPress(handler)
    await wrapper.trigger('click')
    expect(handler).toHaveBeenCalledOnce()
    expect(handler.mock.calls[0]?.[0].getSource()).toBe(handler.mock.calls[0]?.[0].target)
    expect(handler.mock.calls[0]?.[0].getSource().getId()).toBe(api.getId())
    expect(wrapper.emitted('tap')).toHaveLength(1)
    expect(wrapper.emitted('press')).toHaveLength(1)
  })

  it('routes Navigation type activation through the navigation button once', async () => {
    const wrapper = mount(Ui5CustomListItem, { props: { type: 'Navigation' }, slots: { default: () => 'Open item' } })

    await wrapper.get('.sapMLIBImgNav').trigger('click')
    expect(wrapper.emitted('tap')).toHaveLength(1)
    expect(wrapper.emitted('press')).toHaveLength(1)
  })

  it('renders the managed hidden placeholder when invisible', () => {
    const wrapper = mount(Ui5CustomListItem, { props: { id: 'hidden-custom-item', visible: false } })
    const api = wrapper.vm as unknown as Ui5CustomListItemPublicApi

    expect(wrapper.classes()).toContain('sapUiHiddenPlaceholder')
    expect(wrapper.attributes('aria-hidden')).toBe('true')
    expect(api.getDomRef()).toBeNull()
    expect(api.getAccessibilityInfo().focusable).toBe(true)
  })
})
