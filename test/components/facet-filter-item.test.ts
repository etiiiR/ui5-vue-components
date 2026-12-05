import type { Ui5FacetFilterItemPublicApi } from '../../packages/ui5-vue/src/ui5FacetFilterItem'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { ref } from 'vue'
import { ui5FacetFilterListWordWrapKey } from '../../packages/ui5-vue/src/ui5FacetFilterItem'
import Ui5FacetFilterItem from '../../packages/ui5-vue/src/Ui5FacetFilterItem.vue'
import { ui5FacetFilterItemMetadata } from '../../packages/ui5-vue/src/ui5FacetFilterItemMetadata'

describe('sap.m.FacetFilterItem', () => {
  it('renders the list option and exposes the SAP property defaults', () => {
    const wrapper = mount(Ui5FacetFilterItem)
    const api = wrapper.vm as unknown as Ui5FacetFilterItemPublicApi

    expect(wrapper.element.tagName).toBe('LI')
    // FacetFilterItem inside the FacetFilterList renders role=listitem like the SAPUI5 1.153 markup.
    expect(wrapper.attributes('role')).toBe('listitem')
    expect(wrapper.attributes('tabindex')).toBe('-1')
    expect(api.getKey()).toBe('')
    expect(api.getText()).toBe('')
    expect(api.getCount()).toBe(0)
    expect(api.getMetadata()).toBe(ui5FacetFilterItemMetadata)
    expect(api.isA(['sap.m.FacetFilterItem', 'sap.m.ListItemBase'])).toBe(true)
  })

  it('keeps deprecated count and replacement counter synchronized with one update per binding', () => {
    const wrapper = mount(Ui5FacetFilterItem)
    const api = wrapper.vm as unknown as Ui5FacetFilterItemPublicApi

    api.setCount(12)
    expect(api.getCount()).toBe(12)
    expect(api.getProperty('count')).toBe(12)
    expect(api.getProperty('counter')).toBe(12)
    expect(wrapper.emitted('update:count')).toEqual([[12]])
    expect(wrapper.emitted('update:counter')).toEqual([[12]])

    api.setCounter(4)
    expect(api.getCount()).toBe(4)
    expect(wrapper.emitted('update:count')).toEqual([[12], [4]])
    expect(wrapper.emitted('update:counter')).toEqual([[12], [4]])
  })

  it('supports active keyboard press and content announcement', async () => {
    const wrapper = mount(Ui5FacetFilterItem, { props: { itemKey: 'berlin', text: 'Berlin', type: 'Active' } })
    const api = wrapper.vm as unknown as Ui5FacetFilterItemPublicApi

    expect(wrapper.attributes('tabindex')).toBe('0')
    expect(api.getContentAnnouncement()).toBe('Berlin . ')
    await wrapper.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('press')).toHaveLength(1)
    expect(api.getKey()).toBe('berlin')
  })

  it('updates bound text and count when props change', async () => {
    const wrapper = mount(Ui5FacetFilterItem, { props: { text: 'Old', count: 1 } })
    const api = wrapper.vm as unknown as Ui5FacetFilterItemPublicApi

    await wrapper.setProps({ text: 'New', count: 3 })
    expect(wrapper.get('.sapMFFLITitle').text()).toBe('New')
    expect(api.getText()).toBe('New')
    expect(api.getCount()).toBe(3)
    expect(api.getProperty('counter')).toBe(3)

    await wrapper.setProps({ counter: 5 })
    expect(api.getCount()).toBe(5)
    expect(api.getProperty('counter')).toBe(5)
  })

  it('renders ListItemBaseRenderer markup with theme classes, counter and parent wordWrap title', () => {
    const wrapper = mount(Ui5FacetFilterItem, { props: { text: 'Berlin', counter: 7, highlight: 'Success' } })
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMLIB', 'sapMLIBFocusable', 'sapMLIBShowSeparator', 'sapMFFLI', 'sapMLIBTypeInactive']))
    expect(wrapper.find('.sapMLIBHighlight.sapMLIBHighlightSuccess').exists()).toBe(true)
    expect(wrapper.get('.sapMLIBContent > .sapMFFLITitle').text()).toBe('Berlin')
    expect(wrapper.get('.sapMLIBCounter').text()).toBe('7')
    const wrapped = mount(Ui5FacetFilterItem, { props: { text: 'Berlin' }, global: { provide: { [ui5FacetFilterListWordWrapKey as symbol]: ref(true) } } })
    expect(wrapped.find('.sapMFFLITitleWrap').exists()).toBe(true)
    expect(wrapped.find('.sapMFFLITitle').exists()).toBe(false)
  })
})
