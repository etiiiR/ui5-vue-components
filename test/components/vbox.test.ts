import type { Ui5VBoxPublicApi } from '../../packages/ui5-vue/src/ui5VBox'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5VBox from '../../packages/ui5-vue/src/Ui5VBox.vue'
import { ui5VBoxMetadata } from '../../packages/ui5-vue/src/ui5VBoxMetadata'

describe('sap.m.VBox', () => {
  it('uses the vertical FlexBox default and preserves SAP item wrappers', () => {
    const wrapper = mount(Ui5VBox, { slots: { default: '<span>First</span><span>Second</span>' } })

    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMFlexBox', 'sapMVBox']))
    expect(wrapper.findAll(':scope > .sapMFlexItem')).toHaveLength(2)
    expect(wrapper.get('.sapMFlexItem').text()).toBe('First')
  })

  it('supports inherited FlexBox props and its VBox metadata/API identity', async () => {
    const updates: string[] = []
    const wrapper = mount(Ui5VBox, {
      props: { id: 'vertical-layout', gap: '0.5rem' },
      attrs: { 'onUpdate:direction': (value: string) => updates.push(value) },
    })
    const api = wrapper.vm as unknown as Ui5VBoxPublicApi

    expect(wrapper.attributes('id')).toBe('vertical-layout')
    expect(wrapper.attributes('style')).toContain('gap: 0.5rem')
    expect(api.getMetadata()).toBe(ui5VBoxMetadata)
    expect(api.isA(['sap.m.VBox', 'sap.m.FlexBox'])).toBe(true)
    expect(api.getDirection()).toBe('Column')
    expect(api.getGap()).toBe('0.5rem')
    expect(api.setDirection('ColumnReverse').getDirection()).toBe('ColumnReverse')
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).toContain('sapMFlexBoxReverse')
    expect(updates).toEqual(['ColumnReverse'])
  })

  it('delegates the inherited items aggregation API to FlexBox', async () => {
    const wrapper = mount(Ui5VBox, { props: { id: 'vbox-items' } })
    const api = wrapper.vm as unknown as Ui5VBoxPublicApi
    const item = 'Runtime child'

    expect(api.getMetadata().getDefaultAggregationName()).toBe('items')
    expect(api.addItem(item).getItems()).toEqual([item])
    expect(api.indexOfItem(item)).toBe(0)
    expect(api.removeItem(item)).toBe(item)
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll(':scope > .sapMFlexItem')).toHaveLength(0)
    wrapper.unmount()
  })
})
