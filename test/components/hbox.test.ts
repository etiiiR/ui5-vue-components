import type { Ui5HBoxPublicApi } from '../../packages/ui5-vue/src/ui5HBox'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { ui5FlexBoxMetadata } from '../../packages/ui5-vue/src/ui5FlexBoxMetadata'
import Ui5HBox from '../../packages/ui5-vue/src/Ui5HBox.vue'
import { ui5HBoxMetadata } from '../../packages/ui5-vue/src/ui5HBoxMetadata'

describe('sap.m.HBox', () => {
  it('uses the horizontal FlexBox default and preserves SAP item wrappers', () => {
    const wrapper = mount(Ui5HBox, { slots: { default: '<span>First</span><span>Second</span>' } })

    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMFlexBox', 'sapMHBox']))
    expect(wrapper.classes()).not.toContain('sapMVBox')
    expect(wrapper.findAll(':scope > .sapMFlexItem')).toHaveLength(2)
    expect(wrapper.get('.sapMFlexItem').text()).toBe('First')
  })

  it('supports inherited FlexBox props and its HBox metadata/API identity', async () => {
    const updates: string[] = []
    const wrapper = mount(Ui5HBox, {
      props: { id: 'horizontal-layout', gap: '0.5rem' },
      attrs: { 'onUpdate:direction': (value: string) => updates.push(value) },
    })
    const api = wrapper.vm as unknown as Ui5HBoxPublicApi

    expect(wrapper.attributes('id')).toBe('horizontal-layout')
    expect(wrapper.attributes('style')).toContain('gap: 0.5rem')
    expect(api.getMetadata()).toBe(ui5HBoxMetadata)
    expect(api.isA(['sap.m.HBox', 'sap.m.FlexBox'])).toBe(true)
    expect(api.getDirection()).toBe('Row')
    expect(api.getGap()).toBe('0.5rem')
    expect(api.setDirection('RowReverse').getDirection()).toBe('RowReverse')
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).toContain('sapMFlexBoxReverse')
    expect(updates).toEqual(['RowReverse'])
  })

  it('forwards inherited item, style-class, accessibility and visibility APIs fluently', async () => {
    const visibleUpdates: boolean[] = []
    const fieldGroupUpdates: string[][] = []
    const wrapper = mount(Ui5HBox, {
      props: { id: 'hbox-inherited-api' },
      attrs: {
        'onUpdate:visible': (value: boolean) => visibleUpdates.push(value),
        'onUpdate:fieldGroupIds': (value: string[]) => fieldGroupUpdates.push(value),
      },
      slots: { default: '<span>First</span>' },
    })
    const api = wrapper.vm as unknown as Ui5HBoxPublicApi
    const [first] = api.getItems()

    expect(api.getMetadata().getParent()).toBe(ui5FlexBoxMetadata)
    expect(api.getAccessibilityInfo().children).toEqual(api.getItems())
    expect(api.indexOfItem(first!)).toBe(0)
    expect(api.addStyleClass('hbox-custom').hasStyleClass('hbox-custom')).toBe(true)
    expect(api.setFieldGroupIds(['form']).getFieldGroupIds()).toEqual(['form'])
    expect(api.setVisible(false).getVisible()).toBe(false)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapUiHiddenPlaceholder').exists()).toBe(true)
    expect(visibleUpdates).toEqual([false])
    expect(fieldGroupUpdates).toEqual([['form']])
  })
})
