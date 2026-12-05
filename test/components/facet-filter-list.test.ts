import type { Ui5FacetFilterItemPublicApi } from '../../packages/ui5-vue/src/ui5FacetFilterItem'
import type { Ui5FacetFilterListPublicApi } from '../../packages/ui5-vue/src/ui5FacetFilterList'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import Ui5FacetFilterItem from '../../packages/ui5-vue/src/Ui5FacetFilterItem.vue'
import Ui5FacetFilterList from '../../packages/ui5-vue/src/Ui5FacetFilterList.vue'
import { ui5FacetFilterListMetadata } from '../../packages/ui5-vue/src/ui5FacetFilterListMetadata'

describe('sap.m.FacetFilterList', () => {
  it('renders full facet items once and keeps checkbox selection in the parent list', async () => {
    const selected = [] as string[][]
    const wrapper = mount(Ui5FacetFilterList, {
      attrs: { 'class': 'consumer-facets', 'onUpdate:selectedKeys': (keys: string[]) => selected.push(keys) },
      slots: {
        itemControls: () => [
          h(Ui5FacetFilterItem, { id: 'eu', text: 'Europe', selected: true }),
          h(Ui5FacetFilterItem, { id: 'na', text: 'North America' }),
        ],
      },
    })
    const api = wrapper.vm as unknown as Ui5FacetFilterListPublicApi
    expect(wrapper.classes()).toContain('consumer-facets')
    expect(wrapper.findAll('ul > li.sapMFFLI')).toHaveLength(2)
    expect(wrapper.findAll('li li')).toHaveLength(0)
    expect(wrapper.findAll('[role="checkbox"]')).toHaveLength(2)
    expect(api.getSelectedItems().map(item => (item as unknown as Ui5FacetFilterItemPublicApi).getId())).toEqual(['eu'])

    await wrapper.get('#na-selectMulti').trigger('click')
    expect(api.getSelectedItems().map(item => (item as unknown as Ui5FacetFilterItemPublicApi).getId())).toEqual(['eu', 'na'])
    expect(selected.at(-1)).toEqual(['eu', 'na'])
    await wrapper.get('#eu-selectMulti').trigger('click')
    expect(api.getSelectedItems().map(item => (item as unknown as Ui5FacetFilterItemPublicApi).getId())).toEqual(['na'])

    api.setMode('SingleSelectMaster')
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('[role="checkbox"]')).toHaveLength(0)
    await wrapper.get('#eu').trigger('click')
    expect(api.getSelectedItems().map(item => (item as unknown as Ui5FacetFilterItemPublicApi).getId())).toEqual(['eu'])
  })

  it('preserves fallback data rows when the content slot is absent', () => {
    const wrapper = mount(Ui5FacetFilterList, { props: { items: [{ id: 'eu', title: 'Europe' }] } })
    expect(wrapper.text()).toContain('Europe')
    expect(wrapper.findAll('[role="checkbox"]')).toHaveLength(1)
  })

  it('inherits the List contract and defaults to multi selection', () => {
    const wrapper = mount(Ui5FacetFilterList, { props: { id: 'region-facet', title: 'Region' } })
    const api = wrapper.vm as unknown as Ui5FacetFilterListPublicApi

    expect(api.isA(['sap.m.FacetFilterList', 'sap.m.List', 'sap.m.ListBase'])).toBe(true)
    expect(api.getTitle()).toBe('Region')
    expect(api.getMode()).toBe('MultiSelect')
    expect(api.getMultiSelect()).toBe(true)
    api.setDataType('DateTime')
    expect(api.getDataType()).toBe('DateTime')
    expect(wrapper.find('#region-facet.sapMList').exists()).toBe(true)
    expect(ui5FacetFilterListMetadata.getName()).toBe('sap.m.FacetFilterList')
  })

  it('restricts list mode to MultiSelect and SingleSelectMaster and syncs deprecated multiSelect', async () => {
    const wrapper = mount(Ui5FacetFilterList)
    const api = wrapper.vm as unknown as Ui5FacetFilterListPublicApi

    api.setMultiSelect(false)
    await wrapper.vm.$nextTick()
    expect(api.getMode()).toBe('SingleSelectMaster')
    expect(api.getMultiSelect()).toBe(false)
    api.setMode('Delete')
    expect(api.getMode()).toBe('SingleSelectMaster')
    api.setMode('MultiSelect')
    expect(api.getMode()).toBe('MultiSelect')
  })

  it('fires SAP listOpen/search events with preventDefault and listClose parameters', () => {
    const seenEvents: unknown[] = []
    const wrapper = mount(Ui5FacetFilterList, {
      attrs: {
        onListOpen: (event: unknown) => seenEvents.push(event),
        onSearch: (event: unknown) => seenEvents.push(event),
        onListClose: (event: unknown) => seenEvents.push(event),
      },
    })
    const api = wrapper.vm as unknown as Ui5FacetFilterListPublicApi

    api.fireListOpen().fireSearch({ term: 'Walldorf' }).fireListClose({ selectedKeys: { walldorf: 'Walldorf' }, allSelected: false })
    expect(seenEvents).toHaveLength(3)
    expect(seenEvents[0]).toMatchObject({ type: 'listOpen', parameters: {} })
    expect(seenEvents[1]).toMatchObject({ type: 'search', parameters: { term: 'Walldorf' } })
    expect(seenEvents[2]).toMatchObject({ type: 'listClose', parameters: { allSelected: false } })
    const openEvent = seenEvents[0] as { preventDefault: () => void, isDefaultPrevented: () => boolean }
    openEvent.preventDefault()
    expect(openEvent.isDefaultPrevented()).toBe(true)
  })
})
