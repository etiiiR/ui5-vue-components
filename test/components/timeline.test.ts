import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5Timeline from '../../packages/ui5-vue/src/Ui5Timeline.vue'

describe('sap.suite.ui.commons.Timeline', () => {
  it('sorts, filters and exposes selection from the displayed entries', async () => {
    const data = [
      { id: '1', dateTime: '2026-11-03T12:00:00Z', title: 'Placed', filterValue: 'Orders' },
      { id: '2', dateTime: '2026-12-03T12:00:00Z', title: 'Dispatched', filterValue: 'Delivery' },
    ]
    const wrapper = mount(Ui5Timeline, { props: { data, growingThreshold: 1, groupByType: 'Month' } })
    const titles = () => wrapper.findAll('.ui5-timeline-entry__title').map(element => element.text())

    expect(titles()).toEqual(['Dispatched'])
    await wrapper.get('.ui5-timeline__more').trigger('click')
    expect(titles()).toEqual(['Dispatched', 'Placed'])
    expect(wrapper.emitted('grow')).toHaveLength(1)
    await wrapper.get('.ui5-timeline__toolbar button').trigger('click')
    expect(titles()).toEqual(['Placed'])
    await wrapper.get('.ui5-timeline-entry__title').trigger('click')
    expect(wrapper.emitted('select')).toEqual([[{ selectedItem: data[0], userAction: true }]])

    await wrapper.get('input').setValue('DISPATCH')
    expect(titles()).toEqual(['Dispatched'])
    await wrapper.get('select').setValue('Orders')
    expect(wrapper.get('[role="status"]').text()).toBe('No timeline entries')
  })
})
