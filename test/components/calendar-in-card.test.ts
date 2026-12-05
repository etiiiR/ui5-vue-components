import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import Ui5CalendarInCard from '../../packages/ui5-vue/src/Ui5CalendarInCard.vue'
import Ui5PlanningCalendarInCardLegend from '../../packages/ui5-vue/src/Ui5PlanningCalendarInCardLegend.vue'

describe('sap.f.CalendarInCard', () => {
  it('has a plain sapUiCal root and the toolbar header', async () => {
    const wrapper = mount(Ui5CalendarInCard, { props: { id: 'c', locale: 'en-US' } })
    await nextTick()
    await nextTick()
    expect(wrapper.classes()).toContain('sapUiCal')
    expect(wrapper.attributes('role')).toBeUndefined()
    expect(wrapper.attributes('aria-roledescription')).toBeUndefined()
    expect(wrapper.find('.sapUiCalHead').exists()).toBe(false)
    const toolbar = wrapper.get('#c--Head')
    expect(toolbar.attributes('role')).toBe('toolbar')
    const buttons = toolbar.findAll('button')
    expect(buttons).toHaveLength(4)
    expect(buttons[0]!.attributes('title')).toBe('Previous')
    expect(buttons[1]!.text()).toBe('Today')
    expect(buttons[2]!.attributes('title')).toBe('Next')
    expect(buttons[3]!.text()).toMatch(/\w+ \d{4}/)
  })

  it('moves the month with Previous / Next and back with Today, and opens the pickers from the picker button', async () => {
    const wrapper = mount(Ui5CalendarInCard, { props: { id: 'c', locale: 'en-US' } })
    const label = () => wrapper.findAll('#c--Head button')[3]!.text()
    const initial = label()
    await wrapper.findAll('#c--Head button')[2]!.trigger('click')
    expect(label()).not.toBe(initial)
    await wrapper.findAll('#c--Head button')[1]!.trigger('click')
    expect(label()).toBe(initial)
    await wrapper.findAll('#c--Head button')[3]!.trigger('click')
    await nextTick()
    expect(wrapper.find('.sapUiCalMonthPicker, .sapUiCalMonthPicker *, .sapUiCalMonthPick').exists() || label() !== initial).toBe(true)
  })
})

describe('sap.f.PlanningCalendarInCardLegend', () => {
  it('shows the standard items, visibleLegendItemsCount custom items and a "More (n)" item without the group headers', () => {
    const wrapper = mount(Ui5PlanningCalendarInCardLegend, {
      props: { id: 'l', visibleLegendItemsCount: 2, standardItems: ['Today', 'Selected'], items: [1, 2, 3, 4].map(index => ({ text: `Item ${index}`, type: `Type0${index}` as 'Type01' })) },
    })
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapUiUnifiedLegend', 'sapMPlanCalLegend']))
    expect(wrapper.find('.sapMPlanCalLegendHeader').exists()).toBe(false)
    expect(wrapper.findAll('.sapUiUnifiedLegendItem:not(.sapUiCalLegMoreText)').map(item => item.get('.sapUiUnifiedLegendDescription').text())).toEqual(['Today', 'Selected', 'Item 1', 'Item 2'])
    expect(wrapper.get('.sapUiCalLegMoreText .sapUiUnifiedLegendDescription').text()).toBe('More (2)')
  })

  it('shows every item without a visible count', () => {
    const wrapper = mount(Ui5PlanningCalendarInCardLegend, { props: { id: 'l', standardItems: ['Today'], items: [{ text: 'A', type: 'Type01' }] } })
    expect(wrapper.find('.sapUiCalLegMoreText').exists()).toBe(false)
    expect(wrapper.findAll('.sapUiUnifiedLegendItem')).toHaveLength(2)
  })
})
