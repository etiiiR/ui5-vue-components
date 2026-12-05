import type { Ui5WheelSliderPublicApi } from '../../packages/ui5-vue/src/ui5WheelSlider'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import Ui5WheelSlider from '../../packages/ui5-vue/src/Ui5WheelSlider.vue'
import { ui5WheelSliderMetadata } from '../../packages/ui5-vue/src/ui5WheelSliderMetadata'

const items = [
  { key: '01', text: '01' },
  { key: '02', text: '02' },
  { key: '03', text: '03' },
]

describe('sap.m.WheelSlider', () => {
  it('supports inherited Control visibility and SAP hidden placeholder rendering', async () => {
    const wrapper = mount(Ui5WheelSlider, { props: { id: 'hidden-wheel', visible: false, items: [{ key: '1', text: 'One' }] } })
    const api = wrapper.vm as unknown as Ui5WheelSliderPublicApi

    expect(api.getVisible()).toBe(false)
    expect(api.getProperty('visible')).toBe(false)
    expect(api.getDomRef()).toBeNull()
    expect(wrapper.get('.sapUiHiddenPlaceholder').attributes('data-sap-ui')).toBe('sap-ui-invisible-hidden-wheel')
    expect(wrapper.find('.sapMWS').exists()).toBe(false)

    api.setVisible(true)
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()).toBe(wrapper.element)
    expect(wrapper.find('.sapMWS').exists()).toBe(true)
    expect(wrapper.emitted('update:visible')).toEqual([[true]])

    api.setProperty('visible', false)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMWS').exists()).toBe(false)
    expect(wrapper.emitted('update:visible')).toEqual([[true], [false]])
  })

  it('renders the list renderer and accessibility relations', () => {
    const wrapper = mount(Ui5WheelSlider, { props: { id: 'hours', label: 'Hours', selectedKey: '02', items } })
    const api = wrapper.vm as unknown as Ui5WheelSliderPublicApi

    expect(wrapper.classes()).toContain('sapMWS')
    expect(wrapper.attributes()).toMatchObject({ 'id': 'hours', 'tabindex': '0', 'role': 'list', 'aria-labelledby': 'hours-label', 'aria-describedby': 'hours-valDescription', 'aria-expanded': 'false' })
    expect(wrapper.get('#hours-label').text()).toBe('Hours')
    expect(wrapper.findAll('.sapMWSItem')).toHaveLength(121)
    expect(wrapper.findAll('.sapMWSItemSelected')).toHaveLength(1)
    expect(api.getMetadata()).toBe(ui5WheelSliderMetadata)
    expect(api.getMetadata().getDefaultAggregationName()).toBe('items')
    expect(api.isA('sap.ui.core.Control')).toBe(true)
    expect(api.getSelectedItemIndex()).toBe(1)
    wrapper.unmount()
  })

  it('supports the properties and item aggregation ManagedObject API', async () => {
    const wrapper = mount(Ui5WheelSlider)
    const api = wrapper.vm as unknown as Ui5WheelSliderPublicApi
    const first = { key: 'a', text: 'Alpha' }
    const second = { key: 'b', text: 'Beta' }

    api.addItem(first).insertItem(second, 0)
    api.setLabel('Month').setIsCyclic(false).setSelectedKey('b')
    await wrapper.vm.$nextTick()
    expect(api.getItems()).toEqual([second, first])
    expect(api.indexOfItem(first)).toBe(1)
    expect(api.getSelectedItemIndex()).toBe(0)
    expect(wrapper.text()).toContain('Month')
    expect(wrapper.classes()).toContain('sapMWSShort')
    expect(api.removeItem(0)).toBe(second)
    expect(api.removeAllItems()).toEqual([first])
    expect(api.destroyItems().getId()).toBe(api.getId())
  })

  it('selects by click and emits selectedKeyChange with SAP event parameters', async () => {
    const wrapper = mount(Ui5WheelSlider, { props: { items, selectedKey: '01', isExpanded: true } })
    const api = wrapper.vm as unknown as Ui5WheelSliderPublicApi
    const listener = vi.fn()
    api.attachSelectedKeyChange(listener)

    await wrapper.findAll('.sapMWSItem')[2]?.trigger('click')
    expect(api.getSelectedKey()).toBe('03')
    expect(wrapper.emitted('selectedKeyChange')?.[0]?.[0]).toMatchObject({ type: 'selectedKeyChange', parameters: { newKey: '03' } })
    expect(listener).toHaveBeenCalledOnce()
    expect(listener.mock.calls[0]?.[0].getId()).toBe('selectedKeyChange')
    expect(listener.mock.calls[0]?.[0].getParameter('newKey')).toBe('03')
    api.detachSelectedKeyChange(listener)
  })

  it('supports cyclic arrow keys and clamps non-cyclic boundaries', async () => {
    const cyclic = mount(Ui5WheelSlider, { props: { items, selectedKey: '01', isExpanded: true } })
    const api = cyclic.vm as unknown as Ui5WheelSliderPublicApi
    await cyclic.trigger('keydown', { key: 'ArrowUp' })
    expect(api.getSelectedKey()).toBe('03')
    await cyclic.trigger('keydown', { key: 'ArrowDown' })
    expect(api.getSelectedKey()).toBe('01')
    cyclic.unmount()

    const bounded = mount(Ui5WheelSlider, { props: { items, selectedKey: '01', isExpanded: true, isCyclic: false } })
    const boundedApi = bounded.vm as unknown as Ui5WheelSliderPublicApi
    await bounded.trigger('keydown', { key: 'ArrowUp' })
    expect(boundedApi.getSelectedKey()).toBe('01')
    await bounded.trigger('keydown', { key: 'PageDown' })
    expect(boundedApi.getSelectedKey()).toBe('03')
    bounded.unmount()
  })

  it('fires expanded and collapsed events and lets the container collapse it', async () => {
    const wrapper = mount(Ui5WheelSlider, { props: { items, isExpanded: false } })
    const api = wrapper.vm as unknown as Ui5WheelSliderPublicApi
    const expanded = vi.fn()
    const collapsed = vi.fn()
    api.attachExpanded(expanded).attachCollapsed(collapsed)

    api.setIsExpanded(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).toContain('sapMWSExpanded')
    expect(expanded).toHaveBeenCalledOnce()
    expect(expanded.mock.calls[0]?.[0].getId()).toBe('expanded')
    wrapper.element.dispatchEvent(new CustomEvent('ui5-wheel-slider-collapse'))
    await wrapper.vm.$nextTick()
    expect(api.getIsExpanded()).toBe(false)
    expect(collapsed).toHaveBeenCalledOnce()
    wrapper.unmount()
  })
})

describe('sap.m.WheelSlider list margins', () => {
  it('uses inline margins on the content list like WheelSliderRenderer (no padding) and relies on theme CSS', async () => {
    const wrapper = mount(Ui5WheelSlider, { props: { id: 'ws', isCyclic: false, items: [{ key: '1', text: '1' }, { key: '2', text: '2' }] } })
    await wrapper.vm.$nextTick()
    const list = wrapper.get('#ws-content')
    expect(list.attributes('style') ?? '').not.toContain('padding')
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMWS', 'sapMWSShort']))
    expect(wrapper.get('.sapMWSInner').classes()).not.toContain('SliderValues2')
  })
})
