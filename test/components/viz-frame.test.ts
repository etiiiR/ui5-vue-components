import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5VizFrame from '../../packages/ui5-vue/src/Ui5VizFrame.vue'

describe('sap.viz.ui5.controls.VizFrame', () => {
  it('projects dataset values through the feeds and emits selection events', async () => {
    const wrapper = mount(Ui5VizFrame, {
      props: {
        dataset: {
          dimensions: [{ name: 'Region', value: '{region}' }],
          measures: [{ name: 'Orders', value: '{orders}' }, { name: 'Returns', value: '{returns}' }],
          data: [{ region: 'Central', orders: 62, returns: 4 }],
        },
        feeds: [{ uid: 'valueAxis', type: 'Measure', values: ['Orders'] }],
      },
    })
    await flushPromises()
    expect(wrapper.emitted('renderComplete')).toHaveLength(1)
    expect(wrapper.text()).toContain('Orders')
    expect(wrapper.text()).not.toContain('Returns')
    await wrapper.get('.mdc-chart__label').trigger('click')
    expect(wrapper.emitted('selectData')).toEqual([[{ data: [{ Region: 'Central', Orders: 62 }] }]])
    await wrapper.get('.mdc-chart__label').trigger('click')
    expect(wrapper.emitted('deselectData')).toEqual([[{ data: [{ Region: 'Central', Orders: 62 }] }]])

    wrapper.vm.setVizType('pie')
    await flushPromises()
    expect(wrapper.get('.mdc-chart').attributes('data-visualization')).toBe('Pie')
    expect(wrapper.get('[data-mark] path').attributes('fill')).not.toBe('none')
  })
})
