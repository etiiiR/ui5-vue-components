import type { Ui5ColumnListItemPublicApi } from '../../packages/ui5-vue/src/ui5ColumnListItem'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import Ui5ColumnListItem from '../../packages/ui5-vue/src/Ui5ColumnListItem.vue'
import { ui5ColumnListItemMetadata } from '../../packages/ui5-vue/src/ui5ColumnListItemMetadata'

describe('sap.m.ColumnListItem', () => {
  it('renders the table row and cell structure with SAP vertical alignment', () => {
    const wrapper = mount(Ui5ColumnListItem, {
      props: { id: 'product-row', vAlign: 'Top', highlight: 'Warning' },
      slots: { default: () => [h('span', 'Laptop'), h('span', '$ 1,299')] },
      attachTo: document.body,
    })

    expect(wrapper.element.tagName).toBe('TR')
    expect(wrapper.attributes()).toMatchObject({ id: 'product-row', role: 'row', tabindex: '-1' })
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMLIB', 'sapMListTblRow', 'sapMListTblRowTop']))
    expect(wrapper.findAll('td')).toHaveLength(4)
    expect(wrapper.findAll('[role="gridcell"]').map(cell => cell.attributes('aria-colindex'))).toEqual(['1', '2'])
    expect(wrapper.text()).toContain('Laptop')
    expect(wrapper.text()).toContain('$ 1,299')
    wrapper.unmount()
  })

  it('exposes metadata and the vAlign property API', async () => {
    const wrapper = mount(Ui5ColumnListItem)
    const api = wrapper.vm as unknown as Ui5ColumnListItemPublicApi

    expect(api.getMetadata()).toBe(ui5ColumnListItemMetadata)
    expect(api.getMetadata().getDefaultAggregationName()).toBe('cells')
    expect(api.getMetadata().isA('sap.m.ListItemBase')).toBe(true)
    expect(api.getVAlign()).toBe('Inherit')
    expect(api.setVAlign('Bottom').getId()).toBe(api.getId())
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).toContain('sapMListTblRowBottom')
    expect(wrapper.emitted('update:vAlign')?.[0]).toEqual(['Bottom'])
  })

  it('supports cell aggregation mutation and chainable managed-object methods', async () => {
    const wrapper = mount(Ui5ColumnListItem)
    const api = wrapper.vm as unknown as Ui5ColumnListItemPublicApi
    const first = h('span', 'First')
    const second = h('span', 'Second')
    const third = h('span', 'Third')

    api.addCell(first).insertCell(second, 0).addCell(third)
    await wrapper.vm.$nextTick()
    expect(api.indexOfCell(second)).toBe(0)
    expect(wrapper.text()).toBe('SecondFirstThird')
    expect(wrapper.emitted('update:cells')).toHaveLength(3)
    expect(api.removeCell(1)).toBe(first)
    expect(api.removeAllCells()).toEqual([second, third])
    expect(api.destroyCells().getId()).toBe(api.getId())
  })

  it('fires inherited press events and renders the navigation affordance', async () => {
    const wrapper = mount(Ui5ColumnListItem, { props: { type: 'Navigation' }, slots: { default: () => h('span', 'Open') } })
    const api = wrapper.vm as unknown as Ui5ColumnListItemPublicApi
    const handler = vi.fn()

    api.attachPress(handler)
    await wrapper.get('.sapMLIBImgNav').trigger('click')
    expect(handler).toHaveBeenCalledOnce()
    expect(wrapper.emitted('press')).toHaveLength(1)
    expect(wrapper.emitted('tap')).toHaveLength(1)
  })

  it('does not render the inherited counter and returns no DOM ref when invisible', () => {
    const wrapper = mount(Ui5ColumnListItem, { props: { visible: false, counter: 5 } })
    const api = wrapper.vm as unknown as Ui5ColumnListItemPublicApi

    expect(wrapper.classes()).toContain('sapUiHiddenPlaceholder')
    expect(wrapper.attributes('aria-hidden')).toBe('true')
    expect(wrapper.find('.sapMLIBCounter').exists()).toBe(false)
    expect(api.getDomRef()).toBeNull()
  })

  it('supports inherited style-class methods and preserves classes across hide/show', async () => {
    const wrapper = mount(Ui5ColumnListItem, { props: { id: 'styled-product-row', class: 'caller-class' } })
    const api = wrapper.vm as unknown as Ui5ColumnListItemPublicApi

    expect(api.addStyleClass('custom-one custom-two').hasStyleClass('custom-one custom-two')).toBe(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('#styled-product-row').classes()).toEqual(expect.arrayContaining(['sapMListTblRow', 'caller-class', 'custom-one', 'custom-two']))

    api.toggleStyleClass('custom-one custom-three')
    await wrapper.vm.$nextTick()
    expect(api.hasStyleClass('custom-one')).toBe(false)
    expect(api.hasStyleClass('custom-three')).toBe(true)

    api.removeStyleClass('custom-two')
    api.setVisible(false)
    await wrapper.vm.$nextTick()
    api.setVisible(true)
    await wrapper.vm.$nextTick()

    expect(wrapper.get('#styled-product-row').classes()).toEqual(expect.arrayContaining(['caller-class', 'custom-three']))
    expect(api.hasStyleClass('custom-three')).toBe(true)
  })
})
