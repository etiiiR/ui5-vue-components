import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import Ui5CalendarAppointment from '../../packages/ui5-vue/src/Ui5CalendarAppointment.vue'
import { ui5UnifiedCalendarRowEnd, ui5UnifiedCalendarRowIntervals } from '../../packages/ui5-vue/src/ui5UnifiedCalendarRow'
import Ui5UnifiedCalendarRow from '../../packages/ui5-vue/src/Ui5UnifiedCalendarRow.vue'

describe('unified calendar row helpers', () => {
  it('builds hourly, daily and monthly intervals and their end', () => {
    const start = new Date(2026, 10, 25, 22, 0)
    expect(ui5UnifiedCalendarRowIntervals(start, 3, 'Hour').map(date => date.getHours())).toEqual([22, 23, 0])
    expect(ui5UnifiedCalendarRowEnd(start, 3, 'Hour')).toEqual(new Date(2026, 10, 26, 1, 0))
    expect(ui5UnifiedCalendarRowIntervals(new Date(2026, 10, 30), 2, 'Day').map(date => date.getDate())).toEqual([30, 1])
    expect(ui5UnifiedCalendarRowIntervals(new Date(2026, 10, 25), 3, 'Month').map(date => date.getMonth())).toEqual([10, 11, 0])
  })
})

describe('sap.ui.unified.CalendarRow', () => {
  function mountRow() {
    return mount(Ui5UnifiedCalendarRow, {
      props: { id: 'r', startDate: new Date(2026, 10, 25, 8, 0), intervals: 6, intervalType: 'Hour' },
      slots: {
        default: () => [
          h(Ui5CalendarAppointment, { id: 'a1', startDate: new Date(2026, 10, 25, 9, 0), endDate: new Date(2026, 10, 25, 11, 0), title: 'Meeting', text: 'Room 1', type: 'Type01' }),
          h(Ui5CalendarAppointment, { id: 'a2', startDate: new Date(2026, 10, 25, 10, 0), endDate: new Date(2026, 10, 25, 12, 0), title: 'Review', type: 'Type05' }),
        ],
      },
    })
  }

  it('renders the intervals and the appointments of the slot', () => {
    const wrapper = mountRow()
    expect(wrapper.findAll('.sapUiCalendarRowAppsInt')).toHaveLength(6)
    const appointments = wrapper.findAll('.sapUiCalendarApp:not(.sapUiCalendarAppDummy)')
    expect(appointments).toHaveLength(2)
    expect(appointments[0]!.classes()).toEqual(expect.arrayContaining(['sapUiCalendarAppType01']))
    expect(appointments[0]!.get('.sapUiCalendarAppTitle').text()).toBe('Meeting')
    expect(appointments[1]!.classes()).toContain('sapUiCalendarAppType05')
  })

  it('toggles the clicked appointment and deselects the others unless Ctrl is held (CalendarRow#_selectAppointment)', async () => {
    const wrapper = mountRow()
    await wrapper.get('.sapUiCalendarAppType01').trigger('click')
    expect(wrapper.emitted('select')?.[0]).toEqual([{ appointmentId: 'a1', appointments: ['a1'], multiSelect: false, domRefId: 'a1' }])
    expect(wrapper.get('.sapUiCalendarAppType01').classes()).toContain('sapUiCalendarAppSel')
    await wrapper.get('.sapUiCalendarAppType05').trigger('click', { ctrlKey: true })
    expect(wrapper.emitted('select')?.[1]?.[0]).toMatchObject({ appointments: ['a2'], multiSelect: true })
    expect(wrapper.findAll('.sapUiCalendarAppSel')).toHaveLength(2)
    await wrapper.get('.sapUiCalendarAppType05').trigger('click')
    // A plain click deselects the other selected appointment and toggles the clicked one off.
    expect(wrapper.emitted('select')?.[2]?.[0]).toMatchObject({ appointments: ['a1', 'a2'], multiSelect: false })
    expect(wrapper.findAll('.sapUiCalendarAppSel')).toHaveLength(0)
  })

  it('renders icon, tentative, color and description like CalendarRowRenderer#renderAppointment', () => {
    const wrapper = mount(Ui5UnifiedCalendarRow, {
      props: { id: 'r2', startDate: new Date(2026, 10, 25, 8, 0), intervals: 6, appointmentHeight: 'Large' },
      slots: { default: () => [h(Ui5CalendarAppointment, { id: 'x1', startDate: new Date(2026, 10, 25, 9, 0), endDate: new Date(2026, 10, 25, 10, 0), title: 'T', text: 'Room', description: 'Bring slides', icon: 'sap-icon://home', tentative: true, color: '#ff0000', type: 'Type05' })] },
    })
    const app = wrapper.get('#x1')
    expect(app.classes()).toEqual(expect.arrayContaining(['sapUiCalendarAppTent', 'sapUiCalendarAppWithIcon']))
    expect(app.classes()).not.toContain('sapUiCalendarAppType05')
    expect(app.attributes('style')).toContain('border-inline-start-color')
    expect(wrapper.get('#x1-Icon').classes()).toContain('sapUiCalendarAppIcon')
    expect(wrapper.get('#x1-Info').text()).toBe('Bring slides')
  })
})

it('moves appointment focus and emits quarter-hour selection and drop events', async () => {
  const start = new Date(2026, 10, 25, 8)
  const wrapper = mount(Ui5UnifiedCalendarRow, {
    attachTo: document.body,
    props: { startDate: start, intervals: 3, showSubIntervals: true, enableAppointmentsDragAndDrop: true },
    slots: { default: () => [
      h(Ui5CalendarAppointment, { id: 'first-row-app', startDate: start, endDate: new Date(2026, 10, 25, 8, 30), title: 'First' }),
      h(Ui5CalendarAppointment, { id: 'second-row-app', startDate: new Date(2026, 10, 25, 9), endDate: new Date(2026, 10, 25, 10), title: 'Second' }),
    ] },
  })
  expect(wrapper.get('#first-row-app').attributes('tabindex')).toBe('0')
  await wrapper.get('#first-row-app').trigger('keydown', { key: 'ArrowRight' })
  expect(document.activeElement?.id).toBe('second-row-app')
  expect(wrapper.get('#second-row-app').attributes('tabindex')).toBe('0')
  await wrapper.findAll('.sapUiCalendarRowAppsSubInt')[1]!.trigger('click')
  expect(wrapper.emitted('intervalSelect')?.[0]).toEqual([{ startDate: new Date(2026, 10, 25, 8, 15), endDate: new Date(2026, 10, 25, 8, 30), subInterval: true }])
  await wrapper.get('#first-row-app').trigger('dragstart')
  const target = wrapper.findAll('.sapUiCalendarRowAppsPlaceholder')[6]!
  await target.trigger('dragover')
  await target.trigger('drop')
  expect(wrapper.emitted('appointmentDrop')?.[0]).toEqual([{ appointmentId: 'first-row-app', startDate: new Date(2026, 10, 25, 9, 30), endDate: new Date(2026, 10, 25, 10), copy: false }])
  wrapper.unmount()
})

it('collapses short appointments into a weekly group in Month view', async () => {
  const start = new Date(2026, 10, 1)
  const wrapper = mount(Ui5UnifiedCalendarRow, {
    props: { id: 'grouped-row', startDate: start, intervals: 2, intervalType: 'Month', locale: 'en-US' },
    slots: { default: () => [
      h(Ui5CalendarAppointment, { id: 'first-group-app', startDate: new Date(2026, 10, 2), endDate: new Date(2026, 10, 3) }),
      h(Ui5CalendarAppointment, { id: 'second-group-app', startDate: new Date(2026, 10, 4), endDate: new Date(2026, 10, 5) }),
    ] },
  })
  const group = wrapper.get('[id^="grouped-row-Group-"]')
  expect(group.get('.sapUiCalendarAppTitle').text()).toBe('2')
  await group.trigger('click')
  expect(wrapper.emitted('select')?.[0]?.[0]).toMatchObject({ appointments: ['first-group-app', 'second-group-app'] })
  await wrapper.setProps({ groupAppointmentsMode: 'Expanded' })
  expect(wrapper.find('#first-group-app').exists()).toBe(true)
  expect(wrapper.find('#second-group-app').exists()).toBe(true)
  wrapper.unmount()
})

it('renders programmatic appointments and exposes their selected and tentative descriptions', async () => {
  const startDate = new Date(2026, 10, 25, 8)
  const wrapper = mount(Ui5UnifiedCalendarRow, { props: { id: 'managed-row', startDate } })
  const item = { id: 'managed-appointment', startDate, endDate: new Date(2026, 10, 25, 9), selected: true, tentative: true }
  wrapper.vm.addAppointment(item)
  await wrapper.vm.$nextTick()
  expect(wrapper.get('#managed-appointment').attributes('aria-describedby')).toContain('managed-row-selectedText')
  expect(wrapper.get('#managed-appointment').attributes('aria-describedby')).toContain('managed-row-tentativeText')
  expect(wrapper.vm.getAppointments()).toEqual([item])
  wrapper.vm.removeAppointment(item)
  await wrapper.vm.$nextTick()
  expect(wrapper.find('#managed-appointment').exists()).toBe(false)
  wrapper.unmount()
})
