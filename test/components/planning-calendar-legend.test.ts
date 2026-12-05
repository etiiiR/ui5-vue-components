import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { findUi5PlanningLegendText } from '../../packages/ui5-vue/src/ui5PlanningCalendarLegend'
import Ui5PlanningCalendarLegend from '../../packages/ui5-vue/src/Ui5PlanningCalendarLegend.vue'

const items = [{ text: 'Team meeting', type: 'Type01' as const }, { text: 'Holiday', color: '#ff0000' }]
const appointmentItems = [{ text: 'Call', type: 'Type05' as const }, { text: 'Review' }]

describe('sap.m.PlanningCalendarLegend', () => {
  it('renders the SAPUI5 markup with headers, separators and both item lists', () => {
    const w = mount(Ui5PlanningCalendarLegend, { props: { items, appointmentItems } })
    expect(w.classes()).toEqual(expect.arrayContaining(['sapUiUnifiedLegend', 'sapMPlanCalLegend']))
    expect(w.attributes('role')).toBe('list')
    const headers = w.findAll('.sapMPlanCalLegendHeader')
    expect(headers.map(h => h.text())).toEqual(['Calendar', 'Appointments'])
    expect(headers[0]!.attributes()).toMatchObject({ 'role': 'listitem', 'aria-level': '3' })
    expect(w.findAll('hr')).toHaveLength(2)
    const lists = w.findAll('.sapUiUnifiedLegendItems')
    expect(lists).toHaveLength(2)
    expect(lists[0]!.attributes('style')).toContain('column-width: auto')
    expect(lists[0]!.findAll('.sapUiUnifiedLegendItem')).toHaveLength(6)
    expect(lists[1]!.findAll('.sapUiUnifiedLegendItem')).toHaveLength(2)
  })
  it('gives items without a type the next unused type per list and styles appointment markers as circles', () => {
    const w = mount(Ui5PlanningCalendarLegend, { props: { items, appointmentItems } })
    const [first, second] = w.findAll('.sapUiUnifiedLegendItems')
    expect(first!.findAll('.sapUiUnifiedLegendItem').slice(4).map(i => i.classes()[1])).toEqual(['sapUiCalLegDayType01', 'sapUiCalLegDayType02'])
    expect(first!.findAll('.sapUiUnifiedLegendSquareColor')[5]!.attributes('style')).toContain('background-color: rgb(255, 0, 0)')
    expect(second!.findAll('.sapUiUnifiedLegendItem').map(i => i.classes()[1])).toEqual(['sapUiCalLegDayType05', 'sapUiCalLegDayType01'])
    expect(second!.find('.sapUiUnifiedLegendSquareColor').classes()).toContain('sapMPlanCalLegendAppCircle')
  })
  it('numbers the items and orders aria-owns standard, appointment, custom', () => {
    const w = mount(Ui5PlanningCalendarLegend, { props: { id: 'leg', items, appointmentItems } })
    const first = w.findAll('.sapUiUnifiedLegendItems')[0]!.findAll('.sapUiUnifiedLegendItem')
    expect(first[0]!.attributes()).toMatchObject({ 'aria-posinset': '1', 'aria-setsize': '6' })
    const owns = w.attributes('aria-owns')!.split(' ')
    expect(owns.slice(0, 4)).toEqual(['leg-Today', 'leg-Selected', 'leg-WorkingDay', 'leg-NonWorkingDay'])
    expect(owns[4]).toContain('appointment')
    expect(owns[6]).toContain('item')
  })
  it('supports custom and empty headers and a custom column width', () => {
    const custom = mount(Ui5PlanningCalendarLegend, { props: { items, appointmentItems, itemsHeader: 'Days', appointmentItemsHeader: 'Events', columnWidth: '180px' } })
    expect(custom.findAll('.sapMPlanCalLegendHeader').map(h => h.text())).toEqual(['Days', 'Events'])
    expect(custom.find('.sapUiUnifiedLegendItems').attributes('style')).toContain('column-width: 180px')
    const empty = mount(Ui5PlanningCalendarLegend, { props: { items, appointmentItems, itemsHeader: '', appointmentItemsHeader: '' } })
    expect(empty.findAll('.sapMPlanCalLegendHeader')).toHaveLength(0)
    expect(empty.findAll('hr')).toHaveLength(1)
    const noAppointments = mount(Ui5PlanningCalendarLegend, { props: { items } })
    expect(noAppointments.findAll('.sapMPlanCalLegendHeader').map(h => h.text())).toEqual(['Calendar'])
  })
  it('finds the legend text of an item type', () => {
    expect(findUi5PlanningLegendText({ items, appointmentItems }, { type: 'Type01' })).toBe('Team meeting')
    expect(findUi5PlanningLegendText({ items, appointmentItems }, { type: 'Type05', appointment: true })).toBe('Call')
    expect(findUi5PlanningLegendText({ items, appointmentItems }, { type: 'Type09' })).toBe('Type09')
  })
})
