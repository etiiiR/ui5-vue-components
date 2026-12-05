import type { Ui5ModelBindingContext } from '@ui5-vue/core/ui5ModelContext'
import type { Ui5CalendarPublicApi, Ui5CalendarType, Ui5CalendarWeekNumbering } from '../../packages/ui5-vue/src/ui5Calendar'
import { JsonModel } from '@ui5-vue/core/models/jsonModel'
import { provideUi5Models } from '@ui5-vue/core/ui5ModelContext'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import Ui5Calendar from '../../packages/ui5-vue/src/Ui5Calendar.vue'
import { ui5CalendarMetadata } from '../../packages/ui5-vue/src/ui5CalendarMetadata'
import { Ui5CustomData } from '../../packages/ui5-vue/src/ui5CustomData'
import { Ui5DateRange } from '../../packages/ui5-vue/src/ui5DateRange'

describe('sap.ui.unified.Calendar', () => {
  let originalInnerWidth: PropertyDescriptor | undefined
  afterEach(() => {
    vi.useRealTimers()
    if (originalInnerWidth)
      Object.defineProperty(window, 'innerWidth', originalInnerWidth)
    originalInnerWidth = undefined
  })

  it('matches Calendar property groups, since versions, and association metadata from pinned OpenUI5 1.153', () => {
    const properties = ui5CalendarMetadata.getAllProperties()
    const associations = ui5CalendarMetadata.getAllAssociations()

    expect(properties.months).toMatchObject({ group: 'Appearance', since: '1.28.0' })
    expect(properties.firstDayOfWeek).toMatchObject({ group: 'Appearance', since: '1.28.9' })
    expect(properties.nonWorkingDays).toMatchObject({ group: 'Appearance', since: '1.28.9' })
    expect(properties.minDate).toMatchObject({ group: 'Misc', since: '1.38.0' })
    expect(properties.maxDate).toMatchObject({ group: 'Misc', since: '1.38.0' })
    expect(associations.ariaLabelledBy).toMatchObject({ multiple: true, singularName: 'ariaLabelledBy', since: '1.28.0' })
    expect(associations.legend).toMatchObject({ multiple: false, since: '1.38.5' })
  })

  it('initializes every managed property to its pinned OpenUI5 default', () => {
    const wrapper = mount(Ui5Calendar)
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi

    for (const [name, property] of Object.entries(ui5CalendarMetadata.getAllProperties())) {
      const getterName = `get${name[0]!.toUpperCase()}${name.slice(1)}`
      const setterName = `set${name[0]!.toUpperCase()}${name.slice(1)}`
      const getter = (api as unknown as Record<string, unknown>)[getterName]
      const setter = (api as unknown as Record<string, unknown>)[setterName]
      expect(typeof getter, `${name} getter`).toBe('function')
      expect(typeof setter, `${name} setter`).toBe('function')
      expect((getter as () => unknown).call(api), `${name} default`).toEqual(property.defaultValue)
      const setProperty = setter as (value: null) => unknown
      setProperty.call(api, null)
      expect((getter as () => unknown).call(api), `${name} null reset`).toEqual(property.defaultValue)
    }
    wrapper.unmount()
  })

  it('implements every public method declared by the pinned Calendar metadata', () => {
    const wrapper = mount(Ui5Calendar)
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi
    const missingMethods = ui5CalendarMetadata.getAllPublicMethods().filter((name) => {
      return typeof (api as unknown as Record<string, unknown>)[name] !== 'function'
    })

    expect(missingMethods).toEqual([])
    wrapper.unmount()
  })

  it('renders localized weekdays and all dates for the focused month', () => {
    const wrapper = mount(Ui5Calendar, { props: { locale: 'en-US', modelValue: new Date(2026, 3, 15) } })
    expect(wrapper.classes()).toContain('sapUiCal')
    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toBe('April 2026')
    expect(wrapper.findAll('[role="columnheader"]')).toHaveLength(8)
    expect(wrapper.find('[data-date="2026-04-15"]').attributes('aria-selected')).toBe('true')
    expect(wrapper.find('[data-date="2026-04-15"]').attributes('tabindex')).toBe('0')
    expect(wrapper.get('[data-date="2026-03-29"]').attributes('aria-disabled')).toBe('true')
    expect(wrapper.findAll('.sapUiCalItemSel')).toHaveLength(1)
    wrapper.unmount()
  })

  it('preserves Gregorian years below 0100 in parsed and rendered dates', () => {
    const wrapper = mount(Ui5Calendar, { props: { locale: 'en-US', modelValue: '0001-01-01' } })

    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toBe('January 1')
    expect(wrapper.get('[data-date="0001-01-01"]').attributes('aria-selected')).toBe('true')
    expect((wrapper.vm as unknown as Ui5CalendarPublicApi).getStartDate()?.getFullYear()).toBe(1)
    wrapper.unmount()
  })

  it('accepts valid Date values created in another realm', async () => {
    const iframe = document.createElement('iframe')
    document.body.append(iframe)
    const ForeignDate = (iframe.contentWindow as Window & typeof globalThis).Date
    const date = new ForeignDate(2026, 3, 15)
    const wrapper = mount(Ui5Calendar, {
      props: {
        locale: 'en-US',
        modelValue: date as unknown as Date,
        minDate: new ForeignDate(2026, 3, 1) as unknown as Date,
        maxDate: new ForeignDate(2026, 3, 30) as unknown as Date,
      },
    })
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi

    expect(wrapper.get('[data-date="2026-04-15"]').attributes('aria-selected')).toBe('true')
    expect(api.getMinDate()).toEqual(new Date(2026, 3, 1))
    expect(api.getMaxDate()).toEqual(new Date(2026, 3, 30))

    await wrapper.setProps({
      selectedDates: [{ startDate: new ForeignDate(2026, 3, 12) as unknown as Date, endDate: new ForeignDate(2026, 3, 14) as unknown as Date }],
      specialDates: [{ startDate: new ForeignDate(2026, 3, 18) as unknown as Date, type: 'Type01' }],
    })
    expect(api.getSelectedDates()[0]?.getStartDate()).toEqual(new Date(2026, 3, 12))
    expect(api.getSelectedDates()[0]?.getEndDate()).toEqual(new Date(2026, 3, 14))
    expect(api.getSpecialDates()[0]?.startDate).toEqual(new Date(2026, 3, 18))

    api.setMinDate(new ForeignDate(2026, 3, 2) as unknown as Date)
    expect(api.getMinDate()).toEqual(new Date(2026, 3, 2))
    await wrapper.setProps({ maxDate: new ForeignDate(2026, 3, 29) as unknown as Date })
    expect(api.getMaxDate()).toEqual(new Date(2026, 3, 29))
    wrapper.unmount()
    iframe.remove()
  })

  it('accepts cross-realm Date values in DateRange settings and setters', () => {
    const iframe = document.createElement('iframe')
    document.body.append(iframe)
    const ForeignDate = (iframe.contentWindow as Window & typeof globalThis).Date
    const range = new Ui5DateRange({ startDate: new ForeignDate(2026, 3, 12) as unknown as Date })

    expect(range.getStartDate()?.getTime()).toBe(new Date(2026, 3, 12).getTime())
    expect(range.setEndDate(new ForeignDate(2026, 3, 14) as unknown as Date)).toBe(range)
    expect(range.getEndDate()?.getTime()).toBe(new Date(2026, 3, 14).getTime())
    expect(range.setStartDate(undefined)).toBe(range)
    expect(range.setEndDate(undefined)).toBe(range)
    expect(range.getStartDate()).toBeNull()
    expect(range.getEndDate()).toBeNull()
    iframe.remove()
  })

  it('uses timestamp equality for same-realm DateRange setters', () => {
    const date = new Date(2026, 3, 12)
    const range = new Ui5DateRange({ startDate: date, endDate: date })
    let changes = 0
    range.onChange(() => changes++)

    expect(range.setStartDate(new Date(date.getTime()))).toBe(range)
    expect(range.setEndDate(new Date(date.getTime()))).toBe(range)
    expect(changes).toBe(0)

    range.setStartDate(new Date(2026, 3, 13))
    range.setEndDate(new Date(2026, 3, 13))
    expect(changes).toBe(2)
  })

  it('announces the start, end and interior dates of a selected interval', () => {
    const wrapper = mount(Ui5Calendar, {
      props: {
        locale: 'en-US',
        intervalSelection: true,
        initialFocusedDate: new Date(2026, 3, 15),
        selectedDates: [{ startDate: new Date(2026, 3, 12), endDate: new Date(2026, 3, 19) }],
      },
    })
    expect(wrapper.get('[role="grid"]').attributes('aria-multiselectable')).toBe('true')
    expect(wrapper.get('[data-date="2026-04-12"]').attributes('aria-label')).toContain('First Date of Range')
    expect(wrapper.get('[data-date="2026-04-15"]').attributes('aria-label')).toContain('Part of Range')
    expect(wrapper.get('[data-date="2026-04-19"]').attributes('aria-label')).toContain('Last Date of Range')
    wrapper.unmount()
  })

  it('localizes SAP month navigation, picker navigation, today and week accessibility labels', async () => {
    const wrapper = mount(Ui5Calendar, { props: { locale: 'de-DE', modelValue: new Date(2026, 3, 15), showCurrentDateButton: true } })
    expect(wrapper.get('.sapUiCalHeadPrev').attributes('aria-label')).toBe('Vorheriger Monat')
    expect(wrapper.get('.sapUiCalHeadNext').attributes('aria-label')).toBe('Nächster Monat')
    expect(wrapper.get('.sapUiCalHeadToday').attributes('aria-label')).toBe('Heute')
    expect(wrapper.get('.sapUiCalHeadB1').attributes('aria-label')).toBe('Monat April')
    expect(wrapper.get('.sapUiCalHeadB1').attributes('title')).toBe('Monat April (F4)')
    expect(wrapper.get('.sapUiCalHeadB2').attributes('aria-label')).toBe('Jahr 2026')
    expect(wrapper.get('.sapUiCalHeadB2').attributes('title')).toBe('Jahr 2026 (Umschalt + F4)')
    expect(wrapper.get('.sapUiCalWH.sapUiCalDummy').attributes('aria-label')).toBe('Kalenderwoche')
    // MonthRenderer#renderDayNames: abbreviated visible name, wide name as invisible text
    const firstWeekday = wrapper.get('.sapUiCalWH.sapUiCalFirstWDay')
    expect(firstWeekday.get('[aria-hidden="true"]').text()).toBe('Mo')
    expect(firstWeekday.get('.sapUiPseudoInvisibleText').text()).toBe('Montag')
    const weekNumberCell = wrapper.get('.sapUiCalWeekNum')
    const weekDescriptionIds = weekNumberCell.attributes('aria-labelledby')!.split(' ')
    expect(weekNumberCell.attributes('aria-label')).toBeUndefined()
    expect(weekDescriptionIds).toHaveLength(2)
    expect(wrapper.get(`#${weekDescriptionIds[0]}`).text()).toBe('Kalenderwoche')
    expect(weekDescriptionIds[1]).toBe(weekNumberCell.attributes('id'))

    await wrapper.get('.sapUiCalHeadB1').trigger('click')
    expect(wrapper.get('.sapUiCalHeadNext').attributes('aria-label')).toBe('Nächstes Jahr')
    await wrapper.get('.sapUiCalHeadB2').trigger('click')
    expect(wrapper.get('.sapUiCalHeadNext').attributes('aria-label')).toBe('Nächster Jahresbereich')
    wrapper.unmount()
  })

  it('renders separately anchored month headers for a two-month calendar', async () => {
    const wrapper = mount(Ui5Calendar, { props: { locale: 'en-US', months: 2, modelValue: new Date(2026, 11, 15) } })

    expect(wrapper.classes()).toContain('sapUiCalTwoMonthsTwoColumns')
    expect(wrapper.findAll('.sapUiCalHeadContent')).toHaveLength(2)
    expect(wrapper.get('.sapUiCalHeadB1').attributes('aria-label')).toBe('Month December')
    expect(wrapper.get('.sapUiCalHeadB2').attributes('aria-label')).toBe('Year 2026')
    expect(wrapper.get('.sapUiCalHeadB3').attributes('aria-label')).toBe('Month January')
    expect(wrapper.get('.sapUiCalHeadB4').attributes('aria-label')).toBe('Year 2027')

    await wrapper.get('.sapUiCalHeadB4').trigger('click')
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.sapUiCalHeadB2 .sapUiCalHeadBText').text()).toBe('2017 - 2036')
    wrapper.unmount()
  })

  it('renders month headings and an interval header for three or more months', async () => {
    const wrapper = mount(Ui5Calendar, { props: { locale: 'en-US', months: 3, width: '64rem', modelValue: new Date(2026, 3, 15) } })

    expect(wrapper.get('.sapUiCalHeadB1 .sapUiCalHeadBText').text()).toBe('April\u2009–\u2009June')
    expect(wrapper.findAll('.sapUiCalHeadText').map(node => node.text())).toEqual(['April', 'May', 'June'])
    expect((wrapper.element as HTMLElement).style.getPropertyValue('--ui5-calendar-columns')).toBe('3')

    await wrapper.setProps({ months: 4 })
    expect(wrapper.get('.sapUiCalHeadB1 .sapUiCalHeadBText').text()).toBe('April\u2009–\u2009July')
    expect((wrapper.element as HTMLElement).style.getPropertyValue('--ui5-calendar-columns')).toBe('2')
    wrapper.unmount()
  })

  it('matches OpenUI5 weekday and first-weekday classes on date cells', () => {
    const wrapper = mount(Ui5Calendar, {
      props: {
        locale: 'en-US',
        id: 'calendar-dom-contract',
        initialFocusedDate: new Date(2026, 3, 15),
        firstDayOfWeek: 1,
      },
    })

    expect(wrapper.get('[data-date="2026-04-13"]').classes()).toContain('sapUiCalWDay1')
    expect(wrapper.get('[data-date="2026-04-13"]').classes()).toContain('sapUiCalFirstWDay')
    expect(wrapper.get('[data-date="2026-04-13"]').attributes('data-sap-day')).toBe('20260413')
    expect(wrapper.get('[data-date="2026-04-13"]').attributes('id')).toBe('calendar-dom-contract--Month0-20260413')
    expect(wrapper.get('.sapUiCalMonthView [role="columnheader"]:not(.sapUiCalDummy)').attributes('id')).toBe('calendar-dom-contract--Month0-WH1')
    const weekNumberCell = wrapper.get('.sapUiCalWeekNum')
    const weekNumberId = `calendar-dom-contract--Month0-WNum-${weekNumberCell.text()}`
    expect(weekNumberCell.attributes('id')).toBe(weekNumberId)
    expect(weekNumberCell.attributes('aria-labelledby')).toBe(`calendar-dom-contract-calendarWeekDescription ${weekNumberId}`)
    expect(wrapper.get('#calendar-dom-contract-calendarWeekDescription').text()).toBe('Calendar Week')
    expect(wrapper.get('[data-date="2026-04-12"]').classes()).toContain('sapUiCalWDay0')
    expect(wrapper.get('[data-date="2026-04-12"]').classes()).not.toContain('sapUiCalFirstWDay')
    wrapper.unmount()
  })

  it('switches between the calendar grid and SAP DatePicker at the 320px high-zoom breakpoint', async () => {
    originalInnerWidth = Object.getOwnPropertyDescriptor(window, 'innerWidth')
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 320 })
    const wrapper = mount(Ui5Calendar, { props: { locale: 'en-US', modelValue: new Date(2026, 3, 15) } })
    await wrapper.vm.$nextTick()

    expect(wrapper.classes()).toContain('sapUiCalHighZoom')
    expect(wrapper.find('.sapMDatePicker').exists()).toBe(true)
    expect(wrapper.find('.sapUiCalMonthView').exists()).toBe(false)

    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 321 })
    window.dispatchEvent(new Event('resize'))
    await wrapper.vm.$nextTick()

    expect(wrapper.classes()).not.toContain('sapUiCalHighZoom')
    expect(wrapper.find('.sapMDatePicker').exists()).toBe(false)
    expect(wrapper.find('.sapUiCalMonthView').exists()).toBe(true)
    wrapper.unmount()
  })

  it('renders a full-width localized range field and synchronizes entered dates', async () => {
    originalInnerWidth = Object.getOwnPropertyDescriptor(window, 'innerWidth')
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 320 })
    const wrapper = mount(Ui5Calendar, {
      props: {
        locale: 'en-US',
        intervalSelection: true,
        selectedDates: [{ startDate: new Date(2026, 3, 12), endDate: new Date(2026, 3, 19) }],
      },
    })
    await wrapper.vm.$nextTick()
    const input = wrapper.get('.sapMInputBaseInner')

    expect((input.element as HTMLInputElement).value).toBe('12.04.2026 - 19.04.2026')
    expect(wrapper.get('.sapMInputBase').attributes('style')).toContain('width: 100%')

    await input.setValue('13.04.2026 - 20.04.2026')
    expect(wrapper.emitted('update:selectedDates')?.at(-1)?.[0]).toEqual([
      { startDate: new Date(2026, 3, 13), endDate: new Date(2026, 3, 20) },
    ])
    wrapper.unmount()
  })

  it('exposes UI5 focus APIs for the active date and picker item', async () => {
    const wrapper = mount(Ui5Calendar, { attachTo: document.body, props: { locale: 'en-US', modelValue: new Date(2026, 3, 15) } })
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi

    expect(api.getFocusDomRef()).toBe(wrapper.get('[data-date="2026-04-15"]').element)
    expect(api.isFocusable()).toBe(true)
    api.focus({ preventScroll: true })
    expect(document.activeElement).toBe(wrapper.get('[data-date="2026-04-15"]').element)

    await wrapper.get('.sapUiCalHeadB').trigger('click')
    await wrapper.vm.$nextTick()
    expect(api.getFocusDomRef()).toBe(wrapper.get('.sapUiCalMonthPicker [tabindex="0"]').element)
    api.focus()
    expect(document.activeElement).toBe(api.getFocusDomRef())

    api.setVisible(false)
    await wrapper.vm.$nextTick()
    expect(api.isFocusable()).toBe(false)
    wrapper.unmount()
  })

  it('matches inherited Control busy and blocked APIs, including delayed indicator state', async () => {
    vi.useFakeTimers()
    const wrapper = mount(Ui5Calendar, { attachTo: document.body, props: { locale: 'en-US', modelValue: new Date(2026, 3, 15), busyIndicatorDelay: 0 } })
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi

    expect(api.getBlocked()).toBe(false)
    expect(api.getBusy()).toBe(false)
    expect(api.isBusy()).toBe(false)
    expect(api.getBusyIndicatorDelay()).toBe(0)
    expect(api.getBusyIndicatorSize()).toBe('Medium')
    expect(api.setBlocked(false).getBlocked()).toBe(false)
    expect(api.setBusy(false).getBusy()).toBe(false)
    expect(api.setBusyIndicatorDelay(0).getBusyIndicatorDelay()).toBe(0)
    expect(api.setBusyIndicatorSize('Medium').getBusyIndicatorSize()).toBe('Medium')
    expect(wrapper.emitted('update:blocked')).toBeUndefined()
    expect(wrapper.emitted('update:busy')).toBeUndefined()
    expect(wrapper.emitted('update:busyIndicatorDelay')).toBeUndefined()
    expect(wrapper.emitted('update:busyIndicatorSize')).toBeUndefined()
    expect(api.setBusyIndicatorSize('Large').getBusyIndicatorSize()).toBe('Large')
    expect(() => api.setBusyIndicatorSize('Huge' as never)).toThrow(/BusyIndicatorSize/)
    expect(() => api.setBusyIndicatorDelay(1.5)).toThrow(/expected int/)

    ;(wrapper.get('[data-date="2026-04-15"]').element as HTMLElement).focus()
    api.setBusyIndicatorDelay(25).setBusy(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(false)
    await vi.advanceTimersByTimeAsync(24)
    expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    await wrapper.vm.$nextTick()
    expect(api.getBusy()).toBe(true)
    expect(api.isBusy()).toBe(true)
    expect(wrapper.attributes('aria-busy')).toBe('true')
    expect(wrapper.get('.sapUiLocalBusyIndicator').attributes('role')).toBe('progressbar')
    expect(api.getFocusDomRef()).toBe(wrapper.get('[data-date="2026-04-15"]').element)
    expect(api.isFocusable()).toBe(true)
    expect(wrapper.get('.sapUiCalContent').attributes('inert')).toBeDefined()

    api.setBusy(false)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(false)
    expect(document.activeElement).toBe(wrapper.get('[data-date="2026-04-15"]').element)

    api.setBlocked(true)
    await wrapper.vm.$nextTick()
    expect(api.getBlocked()).toBe(true)
    expect(api.getFocusDomRef()).toBe(wrapper.get('[data-date="2026-04-15"]').element)
    expect(wrapper.get(`#${api.getId()}-blockedLayer`).attributes('tabindex')).toBe('0')
    expect(wrapper.get('.sapUiCalHead').attributes('inert')).toBeDefined()
    expect(wrapper.emitted('update:blocked')).toEqual([[true]])
    api.setBlocked(false)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapUiBlockLayerOnly').exists()).toBe(false)
    expect(wrapper.emitted('update:busy')).toEqual([[true], [false]])
    wrapper.unmount()
  })

  it('implements Element customData aggregation and data() DOM serialization', async () => {
    const initialData = new Ui5CustomData({ key: 'initial', value: 'one', writeToDom: true })
    const wrapper = mount(Ui5Calendar, { props: { id: 'calendar-custom-data', customData: [initialData] } })
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi

    expect(api.getCustomData()).toEqual([initialData])
    expect((initialData.getParent() as Ui5CalendarPublicApi).getId()).toBe(api.getId())
    expect(api.indexOfCustomData(initialData)).toBe(0)
    expect(api.data()).toEqual({ initial: 'one' })
    expect(api.data('initial')).toBe('one')
    expect(wrapper.attributes('data-initial')).toBe('one')

    expect(api.data('count', 3).getId()).toBe(api.getId())
    expect(api.data({ version: 'v2', removed: null }).getId()).toBe(api.getId())
    expect(api.data('dom-key', 'dom-value', true).getId()).toBe(api.getId())
    await wrapper.vm.$nextTick()
    expect(api.data()).toEqual({ 'initial': 'one', 'count': 3, 'version': 'v2', 'dom-key': 'dom-value' })
    expect(wrapper.attributes('data-dom-key')).toBe('dom-value')
    expect(wrapper.attributes('data-count')).toBeUndefined()

    initialData.setValue('updated')
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('data-initial')).toBe('updated')
    expect(api.removeCustomData(initialData.getId())).toBe(initialData)
    expect(api.data('initial')).toBeNull()
    expect(api.removeAllCustomData()).toHaveLength(3)
    expect(api.data()).toEqual({})
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('data-dom-key')).toBeUndefined()

    const lastData = new Ui5CustomData({ key: 'last', value: 'entry', writeToDom: true })
    api.addCustomData(lastData)
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('data-last')).toBe('entry')
    lastData.destroy()
    expect(api.indexOfCustomData(lastData)).toBe(-1)
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('data-last')).toBeUndefined()

    api.addCustomData({ key: 'last', value: 'entry' })
    expect(api.destroyCustomData().getId()).toBe(api.getId())
    expect(api.getCustomData()).toEqual([])
    expect(ui5CalendarMetadata.getAllAggregations().customData?.type).toBe('sap.ui.core.CustomData')
    wrapper.unmount()
  })

  it('exposes inherited Control text selection and Element identity methods', () => {
    const wrapper = mount(Ui5Calendar, { props: { id: 'calendar-element-api' } })
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi

    expect(api.getIdForLabel()).toBe('calendar-element-api')
    expect(api.getInterface().getId()).toBe(api.getId())
    expect(api.toString()).toBe('Element sap.ui.unified.Calendar#calendar-element-api')

    api.allowTextSelection(false)
    const deniedSelection = new Event('selectstart', { bubbles: true, cancelable: true })
    wrapper.element.dispatchEvent(deniedSelection)
    expect(deniedSelection.defaultPrevented).toBe(true)

    api.allowTextSelection(true)
    const allowedSelection = new Event('selectstart', { bubbles: true, cancelable: true })
    wrapper.element.dispatchEvent(allowedSelection)
    expect(allowedSelection.defaultPrevented).toBe(false)
    wrapper.unmount()
  })

  it('implements inherited Element layoutData ownership and destruction', () => {
    const destroyed = vi.fn()
    const createLayoutData = () => {
      let parent: unknown = null
      return {
        getParent: () => parent,
        setParent(value: unknown) {
          parent = value
          return this
        },
        destroy() {
          ;(parent as Ui5CalendarPublicApi | null)?._removeChild(this, 'layoutData')
          destroyed()
        },
      }
    }
    const initialLayoutData = createLayoutData()
    const wrapper = mount(Ui5Calendar, { props: { layoutData: initialLayoutData } })
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi

    expect(api.getLayoutData()).toBe(initialLayoutData)
    expect((initialLayoutData.getParent() as Ui5CalendarPublicApi).getId()).toBe(api.getId())

    const nextLayoutData = createLayoutData()
    expect(api.setLayoutData(nextLayoutData).getLayoutData()).toBe(nextLayoutData)
    expect(initialLayoutData.getParent()).toBeNull()
    expect(destroyed).not.toHaveBeenCalled()
    expect(ui5CalendarMetadata.getAllAggregations().layoutData?.type).toBe('sap.ui.core.LayoutData')

    expect(api.destroyLayoutData().getLayoutData()).toBeNull()
    expect(nextLayoutData.getParent()).toBeNull()
    expect(destroyed).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('implements inherited Element dependents aggregation ownership and lifecycle', () => {
    const destroyed = vi.fn()
    const createDependent = () => {
      let parent: unknown = null
      return {
        getParent: () => parent,
        setParent(value: unknown) {
          parent = value
          return this
        },
        destroy() {
          ;(parent as Ui5CalendarPublicApi | null)?._removeChild(this, 'dependents')
          destroyed()
        },
      }
    }
    const first = createDependent()
    const wrapper = mount(Ui5Calendar, { props: { dependents: [first] } })
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi
    const second = createDependent()
    const third = createDependent()

    expect(api.getDependents()).toEqual([first])
    expect((first.getParent() as Ui5CalendarPublicApi).getId()).toBe(api.getId())
    api.addDependent(second).addDependent(second).insertDependent(third, 1)
    expect(api.getDependents()).toEqual([first, third, second])
    expect(api.indexOfDependent(third)).toBe(1)
    expect(api.removeDependent(third)).toBe(third)
    expect(third.getParent()).toBeNull()
    expect(api.removeAllDependents()).toEqual([first, second])
    expect(destroyed).not.toHaveBeenCalled()
    api.addDependent(second)
    expect(api.destroyDependents().getDependents()).toEqual([])
    expect(destroyed).toHaveBeenCalledTimes(1)
    const externallyDestroyed = createDependent()
    api.addDependent(externallyDestroyed)
    externallyDestroyed.destroy()
    expect(api.getDependents()).toEqual([])
    expect(destroyed).toHaveBeenCalledTimes(2)
    expect(ui5CalendarMetadata.getAllAggregations().dependents?.type).toBe('sap.ui.base.ManagedObject')
    wrapper.unmount()
  })

  it('exposes inherited generic aggregation and association methods with Calendar ownership', () => {
    const wrapper = mount(Ui5Calendar)
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi
    const child = {
      getId: () => 'generic-dependent',
      setParent: vi.fn(function (this: { setParent: (parent: unknown) => unknown }, _parent: unknown) { return this }),
    }
    const otherChild = {
      ...child,
      getId: () => 'generic-dependent-2',
      setParent: vi.fn(function (this: { setParent: (parent: unknown) => unknown }, _parent: unknown) { return this }),
    }
    const label = { getId: () => 'generic-label' }

    expect(api.getAggregation('dependents')).toBeNull()
    expect(api.getAggregation('dependents', [])).toEqual([])
    expect(api.getAggregation('dependents')).toEqual([])
    expect(api.getAggregation('layoutData')).toBeNull()
    expect(api.addAggregation('dependents', child).addAggregation('dependents', otherChild).addAggregation('dependents', child).indexOfAggregation('dependents', child)).toBe(1)
    expect(api.getAggregation('dependents')).toEqual([otherChild, child])
    expect(api.removeAggregation('dependents', 'generic-dependent')).toBe(child)
    expect(api.getDependents()).toEqual([otherChild])

    expect(api.getAssociation('ariaLabelledBy')).toBeNull()
    expect(api.getAssociation('ariaLabelledBy', [])).toEqual([])
    expect(api.addAssociation('ariaLabelledBy', label).getAssociation('ariaLabelledBy')).toEqual(['generic-label'])
    expect(api.removeAssociation('ariaLabelledBy', label)).toBe('generic-label')
    expect(api.removeAllAssociation('ariaLabelledBy')).toEqual([])
    expect(api.setAssociation('legend', 'calendar-legend').getAssociation('legend')).toBe('calendar-legend')

    expect(() => api.setAggregation('dependents', [])).toThrow(/wrong cardinality/)
    expect(() => api.addAggregation('layoutData', child)).toThrow(/wrong cardinality/)
    expect(api.updateAggregation('dependents')).toBeUndefined()
    expect(api.refreshAggregation('dependents')).toBeUndefined()
    wrapper.unmount()
  })

  it('implements inherited Element dragDropConfig aggregation methods and cleanup', () => {
    const destroyed = vi.fn()
    const createConfig = () => {
      let parent: unknown = null
      return {
        getParent: () => parent,
        setParent(value: unknown) {
          parent = value
          return this
        },
        destroy() {
          ;(parent as Ui5CalendarPublicApi | null)?._removeChild(this, 'dragDropConfig')
          destroyed()
        },
      }
    }
    const first = createConfig()
    const wrapper = mount(Ui5Calendar, { props: { dragDropConfig: [first] } })
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi
    const second = createConfig()
    const third = createConfig()

    expect(api.getDragDropConfig()).toEqual([first])
    expect((first.getParent() as Ui5CalendarPublicApi).getId()).toBe(api.getId())
    api.addDragDropConfig(second).addDragDropConfig(second).insertDragDropConfig(third, 1)
    expect(api.getDragDropConfig()).toEqual([first, third, second])
    expect(api.indexOfDragDropConfig(third)).toBe(1)
    expect(api.removeDragDropConfig(third)).toBe(third)
    expect(third.getParent()).toBeNull()
    expect(api.removeAllDragDropConfig()).toEqual([first, second])
    expect(first.getParent()).toBeNull()
    expect(destroyed).not.toHaveBeenCalled()
    api.addDragDropConfig(second)
    expect(api.destroyDragDropConfig().getDragDropConfig()).toEqual([])
    expect(destroyed).toHaveBeenCalledOnce()
    const externallyDestroyed = createConfig()
    api.addDragDropConfig(externallyDestroyed)
    externallyDestroyed.destroy()
    expect(api.getDragDropConfig()).toEqual([])
    expect(destroyed).toHaveBeenCalledTimes(2)
    expect(ui5CalendarMetadata.getAllAggregations().dragDropConfig?.type).toBe('sap.ui.core.dnd.DragDropBase')
    wrapper.unmount()
  })

  it('searches aggregated controls recursively and matches field groups', () => {
    const createControl = (id: string, ids: string[], children: unknown[] = []) => ({
      getId: () => id,
      getFieldGroupIds: () => ids,
      checkFieldGroupIds: (expected?: string | string[]) => {
        const groups = typeof expected === 'string' ? (expected ? expected.split(',') : []) : expected
        return groups ? groups.every(group => ids.includes(group)) : ids.length > 0
      },
      getMetadata: () => ({ getAllAggregations: () => ({ dependents: { multiple: true } }) }),
      getAggregation: (name: string) => name === 'dependents' ? children : undefined,
    })
    const nested = createControl('nested-control', ['dates', 'form'])
    const child = createControl('child-control', ['dates'], [nested])
    const wrapper = mount(Ui5Calendar)
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi
    api.addDependent(child)

    expect(api.findAggregatedObjects()).toEqual([child])
    expect(api.findAggregatedObjects(true)).toEqual([child, nested])
    expect(api.findElements(true)).toEqual([child, nested])
    expect(api.findAggregatedObjects(true, value => (value as { getId: () => string }).getId() === 'nested-control')).toEqual([nested])
    expect(api.getControlsByFieldGroupId('dates')).toEqual([child, nested])
    expect(api.getControlsByFieldGroup(['dates', 'form'])).toEqual([nested])
    expect(api.getControlsByFieldGroupId()).toEqual([child, nested])
    wrapper.unmount()
  })

  it('implements inherited Control visibility, field groups, tooltip, and style classes', async () => {
    const destroy = vi.fn()
    const tooltipControl = { getText: () => 'Calendar help', destroy }
    const wrapper = mount(Ui5Calendar, { props: { modelValue: new Date(2026, 3, 15), fieldGroupIds: ['dates'], tooltip: 'Choose a date' } })
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi

    expect(api.getVisible()).toBe(true)
    expect(api.getFieldGroupIds()).toEqual(['dates'])
    expect(wrapper.attributes('data-ui5-field-group-ids')).toBe('dates')
    expect(api.getTooltip()).toBe('Choose a date')
    expect(api.getTooltip_AsString()).toBe('Choose a date')
    expect(api.getTooltip_Text()).toBe('Choose a date')

    expect(api.setVisible(false).getVisible()).toBe(false)
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).toContain('sapUiHidden')
    expect(wrapper.emitted('update:visible')).toEqual([[false]])
    expect(api.setVisible(true).getVisible()).toBe(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).not.toContain('sapUiHidden')
    api.setVisible(true)
    expect(wrapper.emitted('update:visible')).toEqual([[false], [true]])
    expect(() => api.setVisible('false' as unknown as boolean)).toThrow('expected boolean for property "visible"')
    expect(api.getVisible()).toBe(true)

    expect(api.setFieldGroupIds(['selection', 'dates']).getFieldGroupIds()).toEqual(['selection', 'dates'])
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('data-ui5-field-group-ids')).toBe('selection,dates')
    expect(wrapper.emitted('update:fieldGroupIds')).toEqual([[['selection', 'dates']]])
    expect(api.checkFieldGroupIds()).toBe(true)
    expect(api.checkFieldGroupIds('selection')).toBe(true)
    expect(api.checkFieldGroupIds(['selection', 'missing'])).toBe(false)
    const validateFieldGroup = vi.fn()
    api.attachValidateFieldGroup(validateFieldGroup)
    api.triggerValidateFieldGroup(['selection', 'dates'])
    expect(validateFieldGroup).toHaveBeenCalledOnce()
    expect((wrapper.emitted('validateFieldGroup')?.[0]?.[0] as { getParameter: (name: string) => unknown }).getParameter('fieldGroupIds')).toEqual(['selection', 'dates'])
    const dateCell = wrapper.get('[data-date="2026-04-15"]')
    await dateCell.trigger('keydown', { key: 'Enter', ctrlKey: true })
    await dateCell.trigger('keyup', { key: 'Enter', ctrlKey: true })
    expect(validateFieldGroup).toHaveBeenCalledOnce()
    await dateCell.trigger('keydown', { key: 'Enter' })
    expect(validateFieldGroup).toHaveBeenCalledOnce()
    await dateCell.trigger('keyup', { key: 'Enter' })
    expect(validateFieldGroup).toHaveBeenCalledTimes(2)
    await dateCell.trigger('keyup', { key: 'Enter', metaKey: true })
    expect(validateFieldGroup).toHaveBeenCalledTimes(3)
    const nextField = document.createElement('div')
    nextField.setAttribute('data-ui5-field-group-ids', 'selection')
    await dateCell.trigger('focusout', { relatedTarget: nextField })
    expect(validateFieldGroup).toHaveBeenCalledTimes(4)
    expect((wrapper.emitted('validateFieldGroup')?.[3]?.[0] as { getParameter: (name: string) => unknown }).getParameter('fieldGroupIds')).toEqual(['dates'])

    expect(api.addStyleClass('calendar-custom').hasStyleClass('calendar-custom')).toBe(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).toContain('calendar-custom')
    expect(api.removeStyleClass('calendar-custom').hasStyleClass('calendar-custom')).toBe(false)
    expect(api.toggleStyleClass('calendar-toggle', true).hasStyleClass('calendar-toggle')).toBe(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).toContain('calendar-toggle')

    api.setTooltip(tooltipControl)
    await wrapper.vm.$nextTick()
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(api.getTooltip_Text()).toBe('Calendar help')
    expect(wrapper.attributes('title')).toBe('Calendar help')
    expect(api.destroyTooltip().getTooltip()).toBeNull()
    expect(destroy).toHaveBeenCalledOnce()
    expect(wrapper.emitted('update:tooltip')?.at(-1)).toEqual([null])

    await wrapper.setProps({ visible: false, fieldGroupIds: ['updated'], tooltip: 'Updated help' })
    expect(api.getVisible()).toBe(false)
    expect(api.getFieldGroupIds()).toEqual(['updated'])
    expect(wrapper.attributes('data-ui5-field-group-ids')).toBe('updated')
    expect(api.getTooltip()).toBe('Updated help')
    expect(wrapper.attributes('title')).toBe('Updated help')
  })

  it('renders primary and secondary calendar types and exposes their property APIs', async () => {
    const date = new Date(2026, 3, 15)
    const wrapper = mount(Ui5Calendar, { props: { locale: 'en-US', modelValue: date, primaryCalendarType: 'Islamic', secondaryCalendarType: 'Persian' } })
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi
    const primaryDate = new Intl.DateTimeFormat('en-US-u-ca-islamic', { day: 'numeric' }).format(date)
    const secondaryDate = new Intl.DateTimeFormat('en-US-u-ca-persian', { day: 'numeric' }).format(date)
    const monthStart = api.getStartDate()

    expect(ui5CalendarMetadata.getAllProperties().primaryCalendarType?.type).toBe('sap.base.i18n.date.CalendarType')
    expect(api.getPrimaryCalendarType()).toBe('Islamic')
    expect(api.getSecondaryCalendarType()).toBe('Persian')
    expect(new Intl.DateTimeFormat('en-US-u-ca-islamic', { day: 'numeric' }).format(monthStart)).toBe('1')
    expect(wrapper.findAll('[role="columnheader"]')).toHaveLength(7)
    expect(wrapper.get('[data-date="2026-04-15"] .sapUiCalItemText').text()).toBe(primaryDate)
    expect(wrapper.get('[data-date="2026-04-15"] .sapUiCalItemSecText').text()).toBe(secondaryDate)

    api.setPrimaryCalendarType('Islamic').setSecondaryCalendarType('Persian')
    expect(wrapper.emitted('update:primaryCalendarType')).toBeUndefined()
    expect(wrapper.emitted('update:secondaryCalendarType')).toBeUndefined()

    api.setPrimaryCalendarType('Persian')
    api.setPrimaryCalendarType('Persian')
    api.setSecondaryCalendarType('Persian')
    api.setSecondaryCalendarType('Persian')
    await wrapper.vm.$nextTick()
    expect(api.getPrimaryCalendarType()).toBe('Persian')
    expect(wrapper.find('.sapUiCalMonthSecType').exists()).toBe(false)
    expect(wrapper.find('[data-date="2026-04-15"] .sapUiCalItemSecText').exists()).toBe(false)
    expect(wrapper.emitted('update:primaryCalendarType')).toEqual([['Persian']])
    expect(wrapper.emitted('update:secondaryCalendarType')).toBeUndefined()
    expect(() => api.setPrimaryCalendarType('Invalid' as Ui5CalendarType)).toThrow('expected sap.base.i18n.date.CalendarType for property "primaryCalendarType"')
    expect(() => api.setCalendarWeekNumbering('Invalid' as Ui5CalendarWeekNumbering)).toThrow('expected sap.base.i18n.date.CalendarWeekNumbering for property "calendarWeekNumbering"')
    expect(api.setPrimaryCalendarType(null).getPrimaryCalendarType()).toBeNull()
    expect(api.setCalendarWeekNumbering(null).getCalendarWeekNumbering()).toBeNull()
    wrapper.unmount()
  })

  it('renders the secondary calendar in the month picker and changes its column layout', async () => {
    const wrapper = mount(Ui5Calendar, {
      props: { locale: 'en-US', modelValue: new Date(2026, 3, 15), primaryCalendarType: 'Japanese', secondaryCalendarType: 'Gregorian' },
    })
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi
    await wrapper.get('.sapUiCalHeadContent button:first-child').trigger('click')

    const monthPicker = wrapper.get('.sapUiCalMonthPicker')
    const april = wrapper.get('.sapUiCalMonthPicker [data-picker-value="3"]')
    expect(monthPicker.classes()).toContain('sapUiCalMonthSecType')
    expect(monthPicker.findAll('[role="row"]')).toHaveLength(6)
    expect(monthPicker.find('[role="row"]').findAll('.sapUiCalItem')).toHaveLength(2)
    expect((april.element as HTMLElement).style.width).toBe('50%')
    expect(april.get('.sapUiCalItemSecText').text()).toBe('Apr')
    expect(april.attributes('aria-label')).toContain('Apr 2026')

    api.setSecondaryCalendarType(null)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.sapUiCalMonthPicker').classes()).not.toContain('sapUiCalMonthSecType')
    expect((wrapper.get('.sapUiCalMonthPicker [data-picker-value="3"]').element as HTMLElement).style.width).toBe('33.333333333333336%')
    expect(wrapper.find('.sapUiCalMonthPicker [data-picker-value="3"] .sapUiCalItemSecText').exists()).toBe(false)
    wrapper.unmount()
  })

  it('announces secondary month ranges when a primary calendar month crosses Gregorian month boundaries', async () => {
    const wrapper = mount(Ui5Calendar, {
      props: { locale: 'en-US', modelValue: new Date(2026, 3, 15), primaryCalendarType: 'Islamic', secondaryCalendarType: 'Gregorian' },
    })
    await wrapper.get('.sapUiCalHeadContent button:first-child').trigger('click')
    expect(wrapper.get('.sapUiCalHeadBText').text()).toBe('1447 AH')
    const primaryLabels = wrapper.findAll('.sapUiCalMonthPicker .sapUiCalItem').map(item => item.text())
    expect(primaryLabels).toHaveLength(12)
    expect(primaryLabels[0]).toContain('Muharram')
    expect(primaryLabels[1]).toContain('Safar')
    expect(wrapper.get('.sapUiCalHeadBAddText').text()).toBe('2025\u2009–\u20092026')
    const secondaryLabels = wrapper.findAll('.sapUiCalMonthPicker .sapUiCalItemSecText').map(item => item.text())
    expect(secondaryLabels).toHaveLength(12)
    expect(secondaryLabels.some(label => label.includes('Mar') && label.includes('Apr'))).toBe(true)
    expect(wrapper.findAll('.sapUiCalMonthPicker .sapUiCalItem').some(item => item.attributes('aria-label')?.includes('Mar') && item.attributes('aria-label')?.includes('Apr'))).toBe(true)
    wrapper.unmount()
  })

  it('matches displayDate and focusDate state, focus, month placement, and bounds semantics', async () => {
    const wrapper = mount(Ui5Calendar, {
      attachTo: document.body,
      props: { locale: 'en-US', modelValue: new Date(2026, 3, 15), maxDate: new Date(2027, 0, 31) },
    })
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi
    const previousButton = wrapper.get('.sapUiCalHeadPrev').element as HTMLElement
    previousButton.focus()

    expect((api.displayDate as (value: Date | null) => Ui5CalendarPublicApi)(null).getId()).toBe(api.getId())
    expect(api.displayDate(new Date(2026, 10, 15)).getId()).toBe(api.getId())
    await wrapper.vm.$nextTick()
    expect(api.getStartDate()).toEqual(new Date(2026, 10, 1))
    expect(wrapper.get('[data-date="2026-11-15"]').attributes('tabindex')).toBe('0')
    expect(document.activeElement).toBe(previousButton)
    expect(wrapper.emitted('startDateChange')).toBeUndefined()

    expect(api.focusDate(new Date(2027, 0, 12)).getId()).toBe(api.getId())
    await wrapper.vm.$nextTick()
    expect(document.activeElement).toBe(wrapper.get('[data-date="2027-01-12"]').element)
    expect(api.getStartDate()).toEqual(new Date(2027, 0, 1))
    expect(wrapper.emitted('startDateChange')).toBeUndefined()
    expect(() => api.displayDate(new Date(2027, 1, 1))).toThrow(/minDate and maxDate bounds/)
    expect(() => api.focusDate(new Date(Number.NaN))).toThrow(/valid Date/)
    wrapper.unmount()
  })

  it('packs displayDate into the last available year months like OpenUI5', async () => {
    const viewportDescriptor = Object.getOwnPropertyDescriptor(window, 'visualViewport')
    Object.defineProperty(window, 'visualViewport', {
      configurable: true,
      value: { width: 1024, addEventListener: () => {}, removeEventListener: () => {} },
    })
    const wrapper = mount(Ui5Calendar, {
      attachTo: document.body,
      props: { locale: 'en-US', months: 5, modelValue: new Date(2026, 3, 15) },
    })
    try {
      const api = wrapper.vm as unknown as Ui5CalendarPublicApi
      expect(wrapper.findAll('[role="grid"]')).toHaveLength(5)
      api.displayDate(new Date(2026, 11, 15))
      await wrapper.vm.$nextTick()
      expect(api.getStartDate()).toEqual(new Date(2026, 7, 1))
      expect(wrapper.get('[data-date="2026-12-15"]').attributes('tabindex')).toBe('0')
    }
    finally {
      wrapper.unmount()
      if (viewportDescriptor)
        Object.defineProperty(window, 'visualViewport', viewportDescriptor)
      else
        Reflect.deleteProperty(window, 'visualViewport')
    }
  })

  it('selects a day and emits the Vue model and SAP select event', async () => {
    const wrapper = mount(Ui5Calendar, { props: { locale: 'en-US', modelValue: new Date(2026, 3, 15) } })
    await wrapper.get('[data-date="2026-04-20"]').trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[0]?.[0]).toEqual(new Date(2026, 3, 20))
    expect(wrapper.emitted('update:selectedDates')?.[0]?.[0]).toEqual([{ startDate: new Date(2026, 3, 20), endDate: null }])
    expect((wrapper.emitted('select')?.[0]?.[0] as { type: string }).type).toBe('select')
  })

  it('selects an adjacent-month date by pointer without moving the displayed month or focus', async () => {
    const wrapper = mount(Ui5Calendar, {
      attachTo: document.body,
      props: { locale: 'en-US', modelValue: new Date(2025, 0, 20) },
    })
    const priorFocus = wrapper.get('[data-date="2025-01-20"]')
    const adjacentDate = wrapper.get('[data-date="2024-12-30"]')
    ;(priorFocus.element as HTMLElement).focus()
    const pointerDown = new Event('pointerdown', { bubbles: true })
    Object.defineProperties(pointerDown, { pointerType: { value: 'mouse' }, button: { value: 0 } })
    adjacentDate.element.dispatchEvent(pointerDown)
    const mouseDown = new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 })
    adjacentDate.element.dispatchEvent(mouseDown)
    expect(mouseDown.defaultPrevented).toBe(true)
    ;(adjacentDate.element as HTMLElement).focus()
    await adjacentDate.trigger('click')
    await wrapper.vm.$nextTick()
    await wrapper.setProps({ modelValue: new Date(2024, 11, 30) })
    await wrapper.vm.$nextTick()

    expect((wrapper.vm as unknown as Ui5CalendarPublicApi).getStartDate()).toEqual(new Date(2025, 0, 1))
    expect(wrapper.get('[data-date="2025-01-20"]').attributes('tabindex')).toBe('0')
    expect(wrapper.get('[data-date="2024-12-30"]').classes()).toContain('sapUiCalItemSel')
    expect(wrapper.emitted('startDateChange')).toBeUndefined()
    wrapper.unmount()
  })

  it('exposes UI5 fire methods and preserves preventDefault on weekNumberSelect', () => {
    const wrapper = mount(Ui5Calendar)
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi
    const select = vi.fn()
    const cancel = vi.fn()
    const startDateChange = vi.fn()
    const weekNumberSelect = vi.fn((event: { preventDefault: () => void }) => event.preventDefault())
    const weekDays = { startDate: new Date(2026, 3, 5), endDate: new Date(2026, 3, 11) }

    api.attachSelect(select).attachCancel(cancel).attachStartDateChange(startDateChange).attachWeekNumberSelect(weekNumberSelect)
    expect(api.fireSelect().fireCancel().fireStartDateChange().getId()).toBe(api.getId())
    expect(api.fireWeekNumberSelect({ weekNumber: 15, weekDays })).toBe(false)
    expect(select).toHaveBeenCalledOnce()
    expect(cancel).toHaveBeenCalledOnce()
    expect(startDateChange).toHaveBeenCalledOnce()
    expect(weekNumberSelect).toHaveBeenCalledOnce()
    expect((wrapper.emitted('weekNumberSelect')?.[0]?.[0] as { defaultPrevented: boolean }).defaultPrevented).toBe(true)
    expect(wrapper.emitted('weekNumberSelect')?.[0]?.[0]).toMatchObject({ parameters: { weekNumber: 15, weekDays } })
    wrapper.unmount()
  })

  it('supports generic EventProvider registration, once, detach, and inherited event helpers', () => {
    const wrapper = mount(Ui5Calendar)
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi
    const listener = { calls: 0 }
    const eventData = { marker: 'attached data' }
    const customHandler = vi.fn(function (this: typeof listener, event: { getId: () => string, getParameter: (name: string) => unknown }, data?: unknown) {
      this.calls++
      expect(event.getId()).toBe('calendarCustom')
      expect(event.getParameter('value')).toBe(7)
      expect(data).toBe(eventData)
    })
    const onceHandler = vi.fn()

    expect(api.attachEvent('calendarCustom', eventData, customHandler, listener).getId()).toBe(api.getId())
    expect((api.fireEvent('calendarCustom', { value: 7 }) as Ui5CalendarPublicApi).getId()).toBe(api.getId())
    expect(listener.calls).toBe(1)
    expect(api.detachEvent('calendarCustom', customHandler, listener).getId()).toBe(api.getId())
    api.fireEvent('calendarCustom', { value: 7 })
    expect(customHandler).toHaveBeenCalledOnce()

    api.attachEventOnce('calendarOnce', onceHandler)
    api.fireEvent('calendarOnce')
    api.fireEvent('calendarOnce')
    expect(onceHandler).toHaveBeenCalledOnce()

    const preventDefault = (event: { preventDefault: () => void }) => event.preventDefault()
    api.attachWeekNumberSelect(preventDefault)
    expect(api.fireEvent('weekNumberSelect', { weekNumber: 15 }, true)).toBe(false)
    api.detachWeekNumberSelect(preventDefault)

    const formatHandler = vi.fn()
    api.attachFormatError(formatHandler).fireFormatError({ message: 'format error' })
    expect(formatHandler).toHaveBeenCalledOnce()
    expect(formatHandler.mock.calls[0]?.[0]).toMatchObject({ type: 'formatError', parameters: { message: 'format error' } })
    wrapper.unmount()
  })

  it('exposes its Vue parent and cleans up on explicit or Vue destruction', () => {
    const Parent = defineComponent({
      setup(_props, { expose }) {
        expose({ getId: () => 'calendar-parent' })
        return () => h(Ui5Calendar)
      },
    })
    const parentWrapper = mount(Parent)
    const childApi = parentWrapper.findComponent(Ui5Calendar).vm as unknown as Ui5CalendarPublicApi
    expect((childApi.getParent() as { getId: () => string } | null)?.getId()).toBe('calendar-parent')
    expect(childApi.isDestroyed()).toBe(false)
    parentWrapper.unmount()
    expect(childApi.isDestroyed()).toBe(true)

    const makeChild = () => {
      const child = {
        parent: null as unknown,
        destroyed: false,
        getParent() {
          return this.parent
        },
        setParent(parent: unknown) {
          this.parent = parent
          return this
        },
        destroy() {
          this.destroyed = true
        },
      }
      return child
    }
    const layoutData = makeChild()
    const dependent = makeChild()
    const wrapper = mount(Ui5Calendar, { attachTo: document.body, props: { layoutData, dependents: [dependent] } })
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi
    const root = wrapper.element as HTMLElement

    api.destroy()
    expect(api.isDestroyed()).toBe(true)
    expect(api.getDomRef()).toBeNull()
    expect(root.isConnected).toBe(false)
    expect(layoutData.destroyed).toBe(true)
    expect(dependent.destroyed).toBe(true)
    api.destroy()
    expect(layoutData.destroyed).toBe(true)
    wrapper.unmount()
  })

  it('inherits and overrides ManagedObject models and binding contexts', () => {
    const defaultModel = { name: 'default' }
    const inheritedModel = { name: 'inherited' }
    const inheritedContext = { getPath: () => '/inherited' }
    const Parent = defineComponent({
      setup() {
        provideUi5Models({ default: defaultModel, named: inheritedModel }).setBindingContext(inheritedContext, 'named')
        return () => h(Ui5Calendar)
      },
    })
    const wrapper = mount(Parent)
    const api = wrapper.findComponent(Ui5Calendar).vm as unknown as Ui5CalendarPublicApi
    const contextChange = vi.fn()
    api.attachModelContextChange(contextChange)

    expect(api.getModel()).toBe(defaultModel)
    expect(api.getModel('named')).toBe(inheritedModel)
    expect(api.hasModel()).toBe(true)
    expect(api.hasModel('missing')).toBe(false)
    expect(api.getOwnModels().size).toBe(0)
    expect(api.getBindingContext('named')).toBe(inheritedContext)
    expect(api.getBindingContextPath('named')).toBe('/inherited')

    const ownModel = { name: 'own' }
    api.setModel(ownModel, 'named')
    expect(api.getModel('named')).toBe(ownModel)
    expect(api.getOwnModels().get('named')).toBe(ownModel)
    api.setModel(null, 'named')
    expect(api.getModel('named')).toBe(inheritedModel)
    expect(api.getOwnModels().has('named')).toBe(false)

    const ownContext = { getPath: () => '/own' }
    api.setBindingContext(ownContext, 'named')
    expect(api.getBindingContext('named')).toBe(ownContext)
    expect(api.getBindingContextPath('named')).toBe('/own')
    api.setBindingContext(null, 'named')
    expect(api.getBindingContext('named')).toBeNull()
    expect(api.getBindingContextPath('named')).toBeUndefined()
    api.setBindingContext(undefined, 'named')
    expect(api.getBindingContext('named')).toBe(inheritedContext)
    expect(api.getBindingContextPath('named')).toBe('/inherited')
    expect(contextChange).toHaveBeenCalledTimes(5)
    expect(contextChange.mock.calls.every(([event]) => event.getId() === 'modelContextChange')).toBe(true)
    wrapper.unmount()
  })

  it('binds and unbinds an object context through object, context, and element APIs', () => {
    const contextFor = (path: string) => ({ getPath: () => path, getObject: (subPath?: string) => subPath ? { title: 'Bound calendar' } : { title: 'Bound calendar' } })
    const model = { getContext: (path: string) => contextFor(path) }
    const parentContext = contextFor('/parent')
    const Parent = defineComponent({
      setup() {
        provideUi5Models({ named: model }).setBindingContext(parentContext, 'named')
        return () => h(Ui5Calendar)
      },
    })
    const wrapper = mount(Parent)
    const api = wrapper.findComponent(Ui5Calendar).vm as unknown as Ui5CalendarPublicApi
    const contextChange = vi.fn()
    api.attachModelContextChange(contextChange)

    api.bindObject({ path: 'named>calendar' })
    expect(api.getBindingContextPath('named')).toBe('/parent/calendar')
    expect(api.getObjectBinding('named')?.getPath?.()).toBe('calendar')
    expect(api.getObjectBinding('named')?.getBoundContext?.()).toBe(api.getBindingContext('named'))
    expect(api.getBindingContext('named')?.getObject?.()).toEqual({ title: 'Bound calendar' })
    expect(contextChange).toHaveBeenCalledTimes(1)

    api.unbindObject('named')
    expect(api.getBindingContext('named')).toBe(parentContext)
    expect(contextChange).toHaveBeenCalledTimes(2)
    api.bindElement({ path: '/calendar', model: 'named' })
    expect(api.getElementBinding('named')?.getObject?.()).toEqual({ title: 'Bound calendar' })
    api.unbindElement('named')
    api.bindContext({ path: '/calendar', model: 'named' })
    expect(api.getBindingContextPath('named')).toBe('/calendar')
    api.unbindContext('named')
    expect(api.getBindingContext('named')).toBe(parentContext)
    wrapper.unmount()
  })

  it('binds Calendar properties and exposes property binding state', () => {
    const model = new JsonModel({ calendar: { months: 2 }, nextCalendar: { months: 5 } })
    const Parent = defineComponent({
      setup() {
        provideUi5Models({ named: model }).setBindingContext(model.getContext('/calendar'), 'named')
        return () => h(Ui5Calendar)
      },
    })
    const wrapper = mount(Parent)
    const api = wrapper.findComponent(Ui5Calendar).vm as unknown as Ui5CalendarPublicApi

    api.bindProperty('months', { path: 'named>months' })
    expect(api.getMonths()).toBe(2)
    expect(api.getBinding('months')?.getPath?.()).toBe('months')
    expect(api.isBound('months')).toBe(true)
    expect(api.isBound()).toBe(false)

    model.setProperty('/calendar/months', 3)
    expect(api.getMonths()).toBe(3)
    api.setBindingContext(model.getContext('/nextCalendar'), 'named')
    expect(api.getMonths()).toBe(5)
    model.setProperty('/nextCalendar/months', 6)
    expect(api.getMonths()).toBe(6)
    api.setMonths(7)
    expect(model.getProperty('/nextCalendar/months')).toBe(7)

    api.unbindProperty('months')
    expect(api.getMonths()).toBe(1)
    expect(api.getBinding('months')).toBeUndefined()
    expect(api.isBound('months')).toBe(false)
    expect(api.isBound()).toBe(false)
    wrapper.unmount()
  })

  it('binds multiple Calendar aggregations through list bindings and factories', () => {
    const firstDate = new Date(2026, 3, 17)
    const model = new JsonModel({ dates: [{ startDate: firstDate, type: 'Type03' }] })
    const Parent = defineComponent({
      setup() {
        provideUi5Models({ named: model })
        return () => h(Ui5Calendar)
      },
    })
    const wrapper = mount(Parent)
    const api = wrapper.findComponent(Ui5Calendar).vm as unknown as Ui5CalendarPublicApi
    const factory = vi.fn((_id: string, context: Ui5ModelBindingContext) => context.getObject?.())

    api.bindAggregation('specialDates', { path: 'named>/dates', factory })
    expect(factory).toHaveBeenCalledOnce()
    expect(api.getSpecialDates()).toEqual([{ startDate: firstDate, endDate: null, type: 'Type03', secondaryType: 'None', color: null, ariaHasPopup: 'None', tooltip: undefined }])
    expect(api.getBinding('specialDates')?.getPath?.()).toBe('/dates')
    expect(api.isBound('specialDates')).toBe(true)

    const nextDate = new Date(2026, 3, 22)
    model.setProperty('/dates', [{ startDate: nextDate, type: 'Type04' }])
    expect(api.getSpecialDates()[0]?.startDate).toEqual(nextDate)

    api.unbindAggregation('specialDates')
    expect(api.getSpecialDates()).toEqual([])
    expect(api.isBound('specialDates')).toBe(false)
    expect(api.isBound()).toBe(false)
    api.bindAggregation('specialDates', { path: 'named>/dates', template: { secondaryType: 'Type04' } })
    expect(api.getSpecialDates()).toHaveLength(1)
    expect(api.getSpecialDates()[0]?.secondaryType).toBe('Type04')
    api.unbindAggregation('specialDates', true)
    expect(api.getSpecialDates()).toHaveLength(1)
    expect(api.isBound('specialDates')).toBe(false)
    expect(() => api.bindAggregation('layoutData', { path: '/dates', factory })).toThrow(/single aggregation/)
    expect(() => api.bindAggregation('missing', { path: '/dates', factory })).toThrow(/does not exist/)
    wrapper.unmount()
  })

  it('supports inherited browser events and EventDelegate callbacks with cleanup', async () => {
    const wrapper = mount(Ui5Calendar, { attachTo: document.body, props: { locale: 'en-US', modelValue: new Date(2026, 3, 15) } })
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi
    const browserListener = { calls: 0 }
    const delegateListener = { calls: 0, afterRender: 0 }
    const delegate = {
      onkeydown: vi.fn(function (this: typeof delegateListener) { this.calls++ }),
      onAfterRendering: vi.fn(function (this: typeof delegateListener) { this.afterRender++ }),
    }
    const customEvent = vi.fn(function (this: typeof browserListener) {
      this.calls++
    })

    expect(api.attachBrowserEvent('calendar-custom', customEvent, browserListener).getId()).toBe(api.getId())
    wrapper.element.dispatchEvent(new Event('calendar-custom'))
    expect(customEvent).toHaveBeenCalledOnce()
    expect(browserListener.calls).toBe(1)

    expect(api.addEventDelegate(delegate, delegateListener).getId()).toBe(api.getId())
    await wrapper.get('[data-date="2026-04-15"]').trigger('keydown', { key: 'ArrowRight' })
    expect(delegate.onkeydown).toHaveBeenCalledOnce()
    expect(delegateListener.calls).toBe(1)
    expect(delegate.onAfterRendering).toHaveBeenCalled()
    expect(delegateListener.afterRender).toBeGreaterThan(0)

    expect(api.detachBrowserEvent('calendar-custom', customEvent, browserListener).getId()).toBe(api.getId())
    expect(api.removeEventDelegate(delegate).getId()).toBe(api.getId())
    wrapper.element.dispatchEvent(new Event('calendar-custom'))
    await wrapper.get('[data-date="2026-04-16"]').trigger('keydown', { key: 'ArrowLeft' })
    expect(customEvent).toHaveBeenCalledOnce()
    expect(delegate.onkeydown).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('supports the ariaLabelledBy association API and updates the rendered accessible name', async () => {
    const wrapper = mount(Ui5Calendar, { props: { ariaLabelledBy: ['calendar-title'] } })
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi

    expect(api.getAriaLabelledBy()).toEqual(['calendar-title'])
    expect(wrapper.attributes('aria-labelledby')).toBe('calendar-title')
    expect(api.addAriaLabelledBy('calendar-description').getId()).toBe(api.getId())
    api.addAriaLabelledBy('calendar-description')
    api.setAriaLabelledBy(['calendar-title', 'calendar-description'])
    await wrapper.vm.$nextTick()
    expect(api.getAriaLabelledBy()).toEqual(['calendar-title', 'calendar-description'])
    expect(wrapper.attributes('aria-labelledby')).toBe('calendar-title calendar-description')
    expect(wrapper.emitted('update:ariaLabelledBy')).toEqual([
      [['calendar-title', 'calendar-description']],
      [['calendar-title', 'calendar-description', 'calendar-description']],
      [['calendar-title', 'calendar-description']],
    ])

    expect(api.removeAriaLabelledBy('calendar-title')).toBe('calendar-title')
    expect(api.removeAriaLabelledBy(0)).toBe('calendar-description')
    expect(api.removeAriaLabelledBy('missing')).toBeNull()
    expect(api.getAriaLabelledBy()).toEqual([])
    expect(api.removeAllAriaLabelledBy()).toEqual([])
    await wrapper.setProps({ ariaLabelledBy: ['updated-title'] })
    expect(api.getAriaLabelledBy()).toEqual(['updated-title'])
    expect(wrapper.attributes('aria-labelledby')).toBe('updated-title')
  })

  it('renders the pinned localized Calendar role description', async () => {
    const wrapper = mount(Ui5Calendar)

    expect(wrapper.attributes('role')).toBe('group')
    expect(wrapper.attributes('aria-roledescription')).toBe('Calendar')

    await wrapper.setProps({ locale: 'de-DE' })
    expect(wrapper.attributes('aria-roledescription')).toBe('Kalender')
  })

  it('supports legend association IDs and control references with chainable updates', async () => {
    const legendControl = { getId: () => 'calendar-legend' }
    const wrapper = mount(Ui5Calendar, { props: { legend: 'initial-legend' } })
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi
    const legendMetadata = ui5CalendarMetadata.getAllAssociations().legend

    expect(legendMetadata?.type).toBe('sap.ui.unified.CalendarLegend')
    expect(ui5CalendarMetadata.getAllAggregations()).not.toHaveProperty('legend')
    expect(api.getLegend()).toBe('initial-legend')

    expect(api.setLegend(legendControl).getLegend()).toBe('calendar-legend')
    api.setLegend(legendControl).setLegend('calendar-legend')
    expect(wrapper.emitted('update:legend')?.at(-1)).toEqual([legendControl])
    expect(wrapper.emitted('update:legend')).toHaveLength(1)
    await wrapper.setProps({ legend: 'updated-legend' })
    expect(api.getLegend()).toBe('updated-legend')
  })

  it('renders locale-based week numbers and honors calendar week numbering overrides', async () => {
    const wrapper = mount(Ui5Calendar, { props: { locale: 'en-US', modelValue: new Date(2026, 3, 15) } })
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi

    expect(api.getShowWeekNumbers()).toBe(true)
    expect(wrapper.findAll('.sapUiCalWeekNum:not(.sapUiCalDummy)')).toHaveLength(6)
    expect(wrapper.findAll('[role="row"].sapUiCalRow')).toHaveLength(0)
    expect(wrapper.find('.sapUiCalWH.sapUiCalDummy').attributes('aria-label')).toBe('Calendar Week')
    expect(wrapper.findAll('[role="columnheader"]')).toHaveLength(8)
    expect(api.setShowWeekNumbers(false).getShowWeekNumbers()).toBe(false)
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('.sapUiCalWeekNum:not(.sapUiCalDummy)')).toHaveLength(0)
    api.setShowWeekNumbers(true).setShowWeekNumbersHeader(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapUiCalWH.sapUiCalDummy').text()).toBe('Calendar Weeks')
    expect(wrapper.findAll('[role="columnheader"]')).toHaveLength(8)

    expect(api.setCalendarWeekNumbering('ISO_8601').getCalendarWeekNumbering()).toBe('ISO_8601')
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.sapUiCalWeekNum:not(.sapUiCalDummy)').text()).toBe('14')
  })

  it('uses locale weekends by default and honors an explicitly empty nonWorkingDays list', async () => {
    const arabicWrapper = mount(Ui5Calendar, { props: { locale: 'ar-SA', modelValue: new Date(2026, 3, 15) } })
    const arabicApi = arabicWrapper.vm as unknown as Ui5CalendarPublicApi
    expect(arabicApi.getNonWorkingDays()).toBeNull()
    expect(arabicWrapper.get('[data-date="2026-04-03"]').classes()).toContain('sapUiCalItemWeekEnd')
    expect(arabicWrapper.get('[data-date="2026-04-04"]').classes()).toContain('sapUiCalItemWeekEnd')
    expect(arabicWrapper.get('[data-date="2026-04-02"]').classes()).not.toContain('sapUiCalItemWeekEnd')
    arabicWrapper.unmount()

    const noWeekendWrapper = mount(Ui5Calendar, { props: { locale: 'en-US', modelValue: new Date(2026, 3, 15), nonWorkingDays: [] } })
    const noWeekendApi = noWeekendWrapper.vm as unknown as Ui5CalendarPublicApi
    expect(noWeekendApi.getNonWorkingDays()).toEqual([])
    expect(noWeekendWrapper.get('[data-date="2026-04-04"]').classes()).not.toContain('sapUiCalItemWeekEnd')
    expect(noWeekendWrapper.get('[data-date="2026-04-05"]').classes()).not.toContain('sapUiCalItemWeekEnd')
    await noWeekendWrapper.setProps({ nonWorkingDays: [5] })
    expect(noWeekendApi.getNonWorkingDays()).toEqual([5])
    expect(noWeekendWrapper.get('[data-date="2026-04-03"]').classes()).toContain('sapUiCalItemWeekEnd')
    expect(noWeekendApi.setNonWorkingDays([1]).getNonWorkingDays()).toEqual([1])
    noWeekendApi.setNonWorkingDays([1])
    await noWeekendWrapper.vm.$nextTick()
    expect(noWeekendWrapper.get('[data-date="2026-04-06"]').classes()).toContain('sapUiCalItemWeekEnd')
    expect(noWeekendWrapper.get('[data-date="2026-04-05"]').classes()).not.toContain('sapUiCalItemWeekEnd')
    expect(noWeekendWrapper.emitted('update:nonWorkingDays')).toEqual([[[1]]])
    noWeekendWrapper.unmount()
  })

  it('selects a displayed week and lets weekNumberSelect prevent the default selection', async () => {
    const wrapper = mount(Ui5Calendar, { props: { locale: 'en-US', modelValue: new Date(2026, 3, 15), intervalSelection: true } })
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi
    const handler = vi.fn((event: { preventDefault: () => void }) => event.preventDefault())
    api.attachWeekNumberSelect(handler)

    await wrapper.get('.sapUiCalWeekNum:not(.sapUiCalDummy)').trigger('click')
    const event = wrapper.emitted('weekNumberSelect')?.[0]?.[0] as { getParameter: (name: string) => unknown, defaultPrevented: boolean }
    expect(event.getParameter('weekNumber')).toBe(14)
    const weekDays = event.getParameter('weekDays') as Ui5DateRange
    expect(weekDays).toBeInstanceOf(Ui5DateRange)
    expect(weekDays.getStartDate()).toEqual(new Date(2026, 2, 29))
    expect(weekDays.getEndDate()).toEqual(new Date(2026, 3, 4))
    expect(weekDays.getMetadata().getName()).toBe('sap.ui.unified.DateRange')
    expect(event.defaultPrevented).toBe(true)
    expect(handler).toHaveBeenCalledOnce()
    expect(wrapper.emitted('select')).toBeUndefined()

    api.detachWeekNumberSelect(handler)
    await wrapper.get('.sapUiCalWeekNum:not(.sapUiCalDummy)').trigger('click')
    expect(wrapper.emitted('update:selectedDates')?.[0]?.[0]).toEqual([{ startDate: new Date(2026, 2, 29), endDate: new Date(2026, 3, 4) }])
    expect(wrapper.emitted('select')).toHaveLength(1)

    await wrapper.get('.sapUiCalWeekNum:not(.sapUiCalDummy)').trigger('click')
    expect(wrapper.emitted('weekNumberSelect')?.[2]?.[0]).toMatchObject({ parameters: { weekNumber: 14, weekDays: null } })
    expect(wrapper.emitted('update:selectedDates')?.[1]?.[0]).toEqual([])
    expect(wrapper.emitted('select')).toHaveLength(2)
  })

  it('selects and deselects individual dates from a week in multiple-date mode', async () => {
    const wrapper = mount(Ui5Calendar, {
      props: {
        locale: 'en-US',
        modelValue: new Date(2026, 3, 15),
        singleSelection: false,
        intervalSelection: false,
      },
    })
    const weekNumber = wrapper.get('.sapUiCalWeekNum:not(.sapUiCalDummy)')

    await weekNumber.trigger('click')
    const weekDays = (wrapper.emitted('weekNumberSelect')?.[0]?.[0] as { getParameter: (name: string) => unknown }).getParameter('weekDays')
    expect(weekDays).toBeInstanceOf(Ui5DateRange)
    expect(wrapper.emitted('weekNumberSelect')?.[0]?.[0]).toMatchObject({
      parameters: {
        weekNumber: 14,
        weekDays: { startDate: new Date(2026, 2, 29), endDate: new Date(2026, 3, 4) },
      },
    })
    expect(wrapper.emitted('update:selectedDates')?.[0]?.[0]).toEqual([
      { startDate: new Date(2026, 3, 15), endDate: null },
      { startDate: new Date(2026, 2, 29), endDate: null },
      { startDate: new Date(2026, 2, 30), endDate: null },
      { startDate: new Date(2026, 2, 31), endDate: null },
      { startDate: new Date(2026, 3, 1), endDate: null },
      { startDate: new Date(2026, 3, 2), endDate: null },
      { startDate: new Date(2026, 3, 3), endDate: null },
      { startDate: new Date(2026, 3, 4), endDate: null },
    ])
    expect(wrapper.emitted('select')).toHaveLength(7)

    await weekNumber.trigger('click')
    expect(wrapper.emitted('weekNumberSelect')?.[1]?.[0]).toMatchObject({
      parameters: { weekNumber: 14, weekDays: { startDate: new Date(2026, 2, 29), endDate: null } },
    })
    expect(wrapper.emitted('update:selectedDates')?.[1]?.[0]).toEqual([{ startDate: new Date(2026, 3, 15), endDate: null }])
    expect(wrapper.emitted('select')).toHaveLength(14)
  })

  it('ignores week selection for non-Gregorian calendars and a custom first weekday', async () => {
    const islamicWrapper = mount(Ui5Calendar, { props: { locale: 'en-US', modelValue: new Date(2026, 3, 15), primaryCalendarType: 'Islamic' } })
    expect(islamicWrapper.find('.sapUiCalWeekNum:not(.sapUiCalDummy)').exists()).toBe(false)
    islamicWrapper.unmount()

    const customFirstDayWrapper = mount(Ui5Calendar, { props: { locale: 'en-US', modelValue: new Date(2026, 3, 15), firstDayOfWeek: 1, intervalSelection: true } })
    await customFirstDayWrapper.get('.sapUiCalWeekNum:not(.sapUiCalDummy)').trigger('click')
    expect(customFirstDayWrapper.emitted('weekNumberSelect')).toBeUndefined()
    expect(customFirstDayWrapper.emitted('update:selectedDates')).toBeUndefined()
    customFirstDayWrapper.unmount()
  })

  it('moves focus to the selected week even when the selection event is prevented', async () => {
    const wrapper = mount(Ui5Calendar, {
      attachTo: document.body,
      props: { locale: 'en-US', modelValue: new Date(2026, 3, 15), intervalSelection: true },
    })
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi
    const handler = (event: { preventDefault: () => void }) => event.preventDefault()
    api.attachWeekNumberSelect(handler)

    await wrapper.findAll('.sapUiCalWeekNum:not(.sapUiCalDummy)')[1]!.trigger('click')
    expect(document.activeElement).toBe(wrapper.get('[data-date="2026-04-05"]').element)
    expect(wrapper.emitted('select')).toBeUndefined()
    api.detachWeekNumberSelect(handler)
    wrapper.unmount()
  })

  it('uses initialFocusedDate and provides a current-date shortcut', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 3, 30, 12))
    const wrapper = mount(Ui5Calendar, { props: { locale: 'en-US', modelValue: new Date(2025, 0, 4), initialFocusedDate: new Date(2026, 3, 15), showCurrentDateButton: true } })
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi

    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toBe('April 2026')
    expect(wrapper.get('[data-date="2026-04-15"]').attributes('tabindex')).toBe('0')
    expect(api.getInitialFocusedDate()).toEqual(new Date(2026, 3, 15))
    await wrapper.get('.sapUiCalHeadToday').trigger('click')
    expect(wrapper.get('[data-date="2026-04-30"]').attributes('tabindex')).toBe('0')
    expect(api.getInitialFocusedDate()).toEqual(new Date(2026, 3, 15))
    expect(api.setInitialFocusedDate(new Date(2026, 4, 10)).getInitialFocusedDate()).toEqual(new Date(2026, 4, 10))
  })

  it('clamps the current-date shortcut to min and max dates without a startDateChange event', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 3, 30, 12))
    const wrapper = mount(Ui5Calendar, {
      props: {
        locale: 'en-US',
        initialFocusedDate: new Date(2026, 3, 15),
        minDate: new Date(2026, 3, 10),
        maxDate: new Date(2026, 3, 20),
        showCurrentDateButton: true,
      },
    })

    await wrapper.get('.sapUiCalHeadToday').trigger('click')
    expect(wrapper.get('[data-date="2026-04-20"]').attributes('tabindex')).toBe('0')
    expect(wrapper.emitted('startDateChange')).toBeUndefined()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    await wrapper.setProps({ minDate: new Date(2026, 4, 10), maxDate: null })
    await wrapper.get('.sapUiCalHeadToday').trigger('click')
    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toBe('May 2026')
    expect(wrapper.get('[data-date="2026-05-10"]').attributes('tabindex')).toBe('0')
    expect(wrapper.emitted('startDateChange')).toBeUndefined()
    wrapper.unmount()
  })

  it('exposes the nullable width property through chainable APIs and controlled props', async () => {
    const wrapper = mount(Ui5Calendar, { props: { id: 'calendar-width-api' } })
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi

    expect(api.getWidth()).toBeNull()
    expect(wrapper.get('#calendar-width-api').attributes('style')).toBeUndefined()
    expect(() => api.setWidth('not-a-css-size')).toThrow('expected sap.ui.core.CSSSize for property "width"')
    expect(api.setWidth('32rem').getWidth()).toBe('32rem')
    api.setWidth('32rem')
    await wrapper.vm.$nextTick()
    expect(wrapper.get<HTMLElement>('#calendar-width-api').element.style.width).toBe('32rem')
    expect(wrapper.emitted('update:width')).toEqual([['32rem']])
    await wrapper.setProps({ width: '40rem' })
    expect(api.getWidth()).toBe('40rem')
    expect(wrapper.get<HTMLElement>('#calendar-width-api').element.style.width).toBe('40rem')
    expect(api.setWidth('calc(100% - 1rem)').getWidth()).toBe('calc(100% - 1rem)')
    expect(api.setWidth('').getWidth()).toBe('')
    expect(api.setWidth(null).getWidth()).toBeNull()
    api.setWidth(null)
    await wrapper.vm.$nextTick()
    expect(wrapper.get<HTMLElement>('#calendar-width-api').element.style.width).toBe('')
    expect(wrapper.emitted('update:width')).toEqual([['32rem'], ['calc(100% - 1rem)'], [''], [null]])
    wrapper.unmount()
  })

  it('prevents selecting dates outside the min and max bounds', async () => {
    const wrapper = mount(Ui5Calendar, {
      props: { locale: 'en-US', modelValue: new Date(2026, 3, 15), minDate: new Date(2026, 3, 10), maxDate: new Date(2026, 3, 20) },
    })
    expect(wrapper.get('[data-date="2026-04-09"]').classes()).toContain('sapUiCalItemDsbl')
    expect(wrapper.get('[data-date="2026-04-21"]').classes()).toContain('sapUiCalItemDsbl')
    await wrapper.get('[data-date="2026-04-21"]').trigger('click')
    expect(wrapper.emitted('select')).toBeUndefined()
  })

  it('clamps its initial focused date to the min and max bounds', () => {
    const cases = [
      { modelValue: new Date(2026, 3, 5), minDate: new Date(2026, 3, 10), expected: '2026-04-10' },
      { modelValue: new Date(2026, 3, 30), maxDate: new Date(2026, 3, 20), expected: '2026-04-20' },
    ]

    for (const { expected, ...props } of cases) {
      const wrapper = mount(Ui5Calendar, { props: { locale: 'en-US', ...props } })
      expect(wrapper.get(`[data-date="${expected}"]`).attributes('tabindex')).toBe('0')
      wrapper.unmount()
    }
  })

  it('normalizes conflicting min and max dates to month boundaries', async () => {
    const wrapper = mount(Ui5Calendar, {
      props: {
        locale: 'en-US',
        modelValue: new Date(2026, 3, 15),
        minDate: new Date(2026, 3, 10),
        maxDate: new Date(2026, 3, 15),
      },
    })
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi

    expect(api.setMinDate(new Date(2026, 3, 20)).getMinDate()).toEqual(new Date(2026, 3, 20))
    expect(api.getMaxDate()).toEqual(new Date(2026, 3, 30))
    expect(wrapper.emitted('update:minDate')).toEqual([[new Date(2026, 3, 20)]])
    expect(wrapper.emitted('update:maxDate')).toEqual([[new Date(2026, 3, 30)]])
    await wrapper.vm.$nextTick()
    expect(wrapper.get('[data-date="2026-04-20"]').attributes('tabindex')).toBe('0')

    expect(api.setMaxDate(new Date(2026, 3, 10)).getMaxDate()).toEqual(new Date(2026, 3, 10))
    expect(api.getMinDate()).toEqual(new Date(2026, 3, 1))
    expect(wrapper.emitted('update:minDate')).toEqual([[new Date(2026, 3, 20)], [new Date(2026, 3, 1)]])
    expect(wrapper.emitted('update:maxDate')).toEqual([[new Date(2026, 3, 30)], [new Date(2026, 3, 10)]])

    await wrapper.vm.$nextTick()
    expect(wrapper.get('[data-date="2026-04-10"]').attributes('tabindex')).toBe('0')
    expect(wrapper.get('[data-date="2026-04-01"]').classes()).not.toContain('sapUiCalItemDsbl')
    expect(wrapper.get('[data-date="2026-04-11"]').classes()).toContain('sapUiCalItemDsbl')

    await wrapper.setProps({ minDate: new Date(2026, 3, 25) })
    expect(api.getMinDate()).toEqual(new Date(2026, 3, 25))
    expect(api.getMaxDate()).toEqual(new Date(2026, 3, 30))
    expect(wrapper.get('[data-date="2026-04-25"]').attributes('tabindex')).toBe('0')
    expect(wrapper.emitted('update:maxDate')?.at(-1)).toEqual([new Date(2026, 3, 30)])
    await wrapper.setProps({ maxDate: new Date(2026, 3, 10) })
    expect(api.getMaxDate()).toEqual(new Date(2026, 3, 10))
    expect(api.getMinDate()).toEqual(new Date(2026, 3, 1))
    expect(wrapper.get('[data-date="2026-04-10"]').attributes('tabindex')).toBe('0')
    expect(wrapper.emitted('update:minDate')?.at(-1)).toEqual([new Date(2026, 3, 1)])
  })

  it('does not emit property updates when minDate or maxDate is unchanged', () => {
    const minDate = new Date(2026, 3, 10)
    const maxDate = new Date(2026, 3, 20)
    const wrapper = mount(Ui5Calendar, { props: { minDate, maxDate } })
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi

    expect(api.setMinDate(new Date(minDate)).getMinDate()).toEqual(minDate)
    expect(api.setMaxDate(new Date(maxDate)).getMaxDate()).toEqual(maxDate)
    expect(wrapper.emitted('update:minDate')).toBeUndefined()
    expect(wrapper.emitted('update:maxDate')).toBeUndefined()
    wrapper.unmount()
  })

  it('preserves min and max Date timestamps while applying bounds by calendar day', async () => {
    const minDate = new Date(2026, 3, 10, 15, 30)
    const maxDate = new Date(2026, 3, 20, 9, 45)
    const wrapper = mount(Ui5Calendar, { props: { locale: 'en-US', minDate, maxDate } })
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi

    expect(api.getMinDate()).toEqual(minDate)
    expect(api.getMaxDate()).toEqual(maxDate)
    expect(wrapper.get('[data-date="2026-04-10"]').attributes('aria-disabled')).toBeUndefined()
    expect(wrapper.get('[data-date="2026-04-20"]').attributes('aria-disabled')).toBeUndefined()

    const nextMinDate = new Date(2026, 3, 11, 18, 15)
    api.setMinDate(nextMinDate)
    expect(api.getMinDate()).toEqual(nextMinDate)
    expect(wrapper.emitted('update:minDate')).toEqual([[nextMinDate]])
    const nextMaxDate = new Date(2026, 3, 21, 10, 30)
    api.setMaxDate(nextMaxDate)
    expect(api.getMaxDate()).toEqual(nextMaxDate)
    expect(wrapper.emitted('update:maxDate')).toEqual([[nextMaxDate]])
    await wrapper.setProps({ maxDate: new Date(2026, 3, 22, 8, 5) })
    expect(api.getMaxDate()).toEqual(new Date(2026, 3, 22, 8, 5))
    wrapper.unmount()
  })

  it('disables configured date ranges for mouse and keyboard selection', async () => {
    const wrapper = mount(Ui5Calendar, {
      props: { locale: 'en-US', modelValue: new Date(2026, 3, 15), disabledDates: [{ startDate: new Date(2026, 3, 18), endDate: new Date(2026, 3, 20) }] },
    })
    const disabled = wrapper.get('[data-date="2026-04-19"]')
    expect(disabled.classes()).toContain('sapUiCalItemDsbl')
    expect(wrapper.get('[data-date="2026-04-18"]').classes()).not.toContain('sapUiCalItemDsbl')
    expect(wrapper.get('[data-date="2026-04-20"]').classes()).not.toContain('sapUiCalItemDsbl')
    await disabled.trigger('click')
    await disabled.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('select')).toBeUndefined()
    expect(wrapper.get('[data-date="2026-04-17"]').classes()).not.toContain('sapUiCalItemDsbl')
  })

  it('renders special date type and tooltip and supports UI5 aggregation methods', async () => {
    const special = { startDate: new Date(2026, 3, 22), endDate: new Date(2026, 3, 25), type: 'Type03' as const, secondaryType: 'Working' as const, color: '#ff0000', ariaHasPopup: 'Dialog' as const, tooltip: 'Release window' }
    const wrapper = mount(Ui5Calendar, { props: { locale: 'en-US', modelValue: new Date(2026, 3, 15), specialDates: [special] } })
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi
    expect(wrapper.get('[data-date="2026-04-22"]').classes()).toContain('sapUiCalItemType03')
    expect(wrapper.get('[data-date="2026-04-22"]').attributes('aria-label')).toContain('Type 3')
    expect(wrapper.get('[data-date="2026-04-23"]').attributes('title')).toBe('Release window')
    expect(wrapper.get('[data-date="2026-04-22"]').attributes('aria-haspopup')).toBe('dialog')
    expect((wrapper.get('[data-date="2026-04-22"] .sapUiCalSpecialDate').element as HTMLElement).style.backgroundColor).toBe('rgb(255, 0, 0)')
    expect(wrapper.get('[data-date="2026-04-25"]').classes()).not.toContain('sapUiCalItemWeekEnd')
    expect(api.getSpecialDates()).toEqual([{ ...special, endDate: new Date(2026, 3, 25) }])
    expect(api.addSpecialDate({ startDate: new Date(2026, 3, 25), type: 'Type01' }).getId()).toBe(api.getId())
    const insertedSpecial = { startDate: new Date(2026, 3, 21), type: 'Type02' as const }
    expect(api.insertSpecialDate(insertedSpecial, 0).indexOfSpecialDate(insertedSpecial)).toBe(0)
    expect(api.getSpecialDates()).toHaveLength(3)
    expect(api.removeSpecialDate(1)?.type).toBe('Type03')
    expect(api.removeAllSpecialDates()).toHaveLength(2)

    api.addDisabledDate({ startDate: new Date(2026, 3, 26) })
    const secondDisabled = { startDate: new Date(2026, 3, 27) }
    api.insertDisabledDate(secondDisabled, 0)
    expect(api.indexOfDisabledDate(secondDisabled)).toBe(0)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('[data-date="2026-04-26"]').classes()).toContain('sapUiCalItemDsbl')
    expect(api.removeAllDisabledDates()).toHaveLength(2)
  })

  it('writes special-date CustomData to matching day cells and updates it reactively', async () => {
    const customData = new Ui5CustomData({ key: 'calendar-source', value: 'initial', writeToDom: true })
    const wrapper = mount(Ui5Calendar, {
      props: {
        locale: 'en-US',
        initialFocusedDate: new Date(2026, 3, 15),
        specialDates: [{
          startDate: new Date(2026, 3, 17),
          customData: [customData, { key: 'internal', value: 'not-rendered', writeToDom: false }],
        }],
      },
    })
    const date = wrapper.get('[data-date="2026-04-17"]')
    expect(date.attributes('data-calendar-source')).toBe('initial')
    expect(date.attributes('data-internal')).toBeUndefined()

    customData.setValue('updated')
    await wrapper.vm.$nextTick()
    expect(date.attributes('data-calendar-source')).toBe('updated')

    const api = wrapper.vm as unknown as Ui5CalendarPublicApi
    api.addSpecialDate({
      startDate: new Date(2026, 3, 18),
      customData: [{ key: 'calendar-source', value: 'added', writeToDom: true }],
    })
    await wrapper.vm.$nextTick()
    expect(wrapper.get('[data-date="2026-04-18"]').attributes('data-calendar-source')).toBe('added')
    api.removeSpecialDate(1)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('[data-date="2026-04-18"]').attributes('data-calendar-source')).toBeUndefined()

    wrapper.unmount()
    customData.setValue('detached')
  })

  it('only marks special dates that belong to the rendered month', () => {
    const wrapper = mount(Ui5Calendar, {
      props: {
        locale: 'en-US',
        initialFocusedDate: new Date(2026, 3, 15),
        specialDates: [
          { startDate: new Date(2026, 2, 31), type: 'Type03', customData: [{ key: 'special', value: 'march', writeToDom: true }] },
          { startDate: new Date(2026, 4, 1), type: 'Type04', customData: [{ key: 'special', value: 'may', writeToDom: true }] },
        ],
      },
    })

    for (const date of ['2026-03-31', '2026-05-01']) {
      const cell = wrapper.get(`[data-date="${date}"]`)
      expect(cell.classes()).not.toContain('sapUiCalItemType03')
      expect(cell.classes()).not.toContain('sapUiCalItemType04')
      expect(cell.find('.sapUiCalSpecialDate').exists()).toBe(false)
      expect(cell.attributes('data-special')).toBeUndefined()
    }
    wrapper.unmount()
  })

  it('takes aria-haspopup from the first explicit type among the two UI5 date-type candidates', () => {
    const wrapper = mount(Ui5Calendar, {
      props: {
        locale: 'en-US',
        initialFocusedDate: new Date(2026, 3, 15),
        specialDates: [
          { startDate: new Date(2026, 3, 17), type: 'Type03' },
          { startDate: new Date(2026, 3, 17), type: 'NonWorking', ariaHasPopup: 'Dialog' },
          { startDate: new Date(2026, 3, 18), type: 'Type03' },
          { startDate: new Date(2026, 3, 18), type: 'Type04', ariaHasPopup: 'Menu' },
        ],
      },
    })

    expect(wrapper.get('[data-date="2026-04-17"]').attributes('aria-haspopup')).toBe('dialog')
    expect(wrapper.get('[data-date="2026-04-18"]').attributes('aria-haspopup')).toBeUndefined()
    wrapper.unmount()
  })

  it('does not apply DateTypeRange color to a NonWorking candidate', () => {
    const wrapper = mount(Ui5Calendar, {
      props: {
        locale: 'en-US',
        initialFocusedDate: new Date(2026, 3, 15),
        specialDates: [{ startDate: new Date(2026, 3, 19), type: 'NonWorking', color: '#ff0000' }],
      },
    })
    const cell = wrapper.get('[data-date="2026-04-19"]')

    expect((cell.get('.sapUiCalSpecialDate').element as HTMLElement).style.backgroundColor).toBe('')
    expect(cell.get('.sapUiCalItemText').classes()).not.toContain('sapUiCalItemTextCustomColor')
    wrapper.unmount()
  })

  it('preserves the unbounded integer months property and rejects fractional setter values', async () => {
    const wrapper = mount(Ui5Calendar, { props: { locale: 'en-US', months: 13 } })
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi

    expect(api.getMonths()).toBe(13)
    expect(wrapper.findAll('.sapUiCalMonthView')).toHaveLength(13)
    expect(api.setMonths(14).getMonths()).toBe(14)
    expect(() => api.setMonths(13.5)).toThrow('expected int for property "months"')
    expect(api.getMonths()).toBe(14)
    wrapper.unmount()
  })

  it('emits Vue model updates from the public Calendar property setters', () => {
    const wrapper = mount(Ui5Calendar)
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi
    const initialFocusedDate = new Date(2026, 3, 15)

    api.setFirstDayOfWeek(1)
    api.setFirstDayOfWeek(1)
    api.setMonths(2)
    api.setMonths(2)
    api.setSingleSelection(false)
    api.setSingleSelection(false)
    api.setIntervalSelection(true)
    api.setIntervalSelection(true)
    api.setShowWeekNumbers(false)
    api.setShowWeekNumbers(false)
    api.setShowWeekNumbersHeader(true)
    api.setShowWeekNumbersHeader(true)
    api.setShowCurrentDateButton(true)
    api.setShowCurrentDateButton(true)
    api.setCalendarWeekNumbering('ISO_8601')
    api.setCalendarWeekNumbering('ISO_8601')
    api.setInitialFocusedDate(initialFocusedDate)
    api.setInitialFocusedDate(new Date(initialFocusedDate))
    api.prop('months', 3)
    api.applySettings({ showWeekNumbers: true })

    expect(wrapper.emitted('update:firstDayOfWeek')).toEqual([[1]])
    expect(wrapper.emitted('update:months')).toEqual([[2], [3]])
    expect(wrapper.emitted('update:singleSelection')).toEqual([[false]])
    expect(wrapper.emitted('update:intervalSelection')).toEqual([[true]])
    expect(wrapper.emitted('update:showWeekNumbers')).toEqual([[false], [true]])
    expect(wrapper.emitted('update:showWeekNumbersHeader')).toEqual([[true]])
    expect(wrapper.emitted('update:showCurrentDateButton')).toEqual([[true]])
    expect(wrapper.emitted('update:calendarWeekNumbering')).toEqual([['ISO_8601']])
    expect(wrapper.emitted('update:initialFocusedDate')).toEqual([[initialFocusedDate]])
    expect(() => api.setMonths(Number.NaN)).toThrow('expected int for property "months"')
    expect(() => api.setFirstDayOfWeek(1.5)).toThrow('expected int for property "firstDayOfWeek"')
    expect(() => api.setSingleSelection('false' as unknown as boolean)).toThrow('expected boolean for property "singleSelection"')
    api.setFieldGroupIds('calendar-group' as unknown as string[])
    expect(api.getFieldGroupIds()).toEqual(['calendar-group'])
    expect(api.setBusyIndicatorSize(null as never).getBusyIndicatorSize()).toBe('Medium')
    wrapper.unmount()
  })

  it('navigates months and fires startDateChange', async () => {
    const wrapper = mount(Ui5Calendar, { props: { locale: 'en-US', modelValue: new Date(2026, 3, 15) } })
    await wrapper.get('[aria-label="Next Month"]').trigger('click')
    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toBe('May 2026')
    expect((wrapper.emitted('startDateChange')?.[0]?.[0] as { type: string }).type).toBe('startDateChange')
    expect((wrapper.vm as unknown as Ui5CalendarPublicApi).getStartDate()).toEqual(new Date(2026, 4, 1))
  })

  it('opens month and year pickers, selects a date, and drills into year ranges', async () => {
    const wrapper = mount(Ui5Calendar, { attachTo: document.body, props: { locale: 'en-US', modelValue: new Date(2026, 3, 15) } })
    const monthButton = wrapper.get('.sapUiCalHeadContent button:first-child')
    const yearButton = wrapper.get('.sapUiCalHeadContent button:last-child')

    await monthButton.trigger('click')
    expect(wrapper.findAll('.sapUiCalMonthPicker [role="gridcell"]')).toHaveLength(12)
    expect(wrapper.get('.sapUiCalMonthPicker [data-picker-value="3"]').attributes('aria-selected')).toBe('true')
    await wrapper.get('.sapUiCalMonthPicker [data-picker-value="0"]').trigger('click')
    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toBe('January 2026')
    expect(wrapper.get('[data-date="2026-01-15"]').attributes('tabindex')).toBe('0')

    await yearButton.trigger('click')
    expect(wrapper.findAll('.sapUiCalYearPicker[aria-roledescription="Year Picker"] [role="gridcell"]')).toHaveLength(20)
    await wrapper.get('.sapUiCalYearPicker [data-picker-value="2024"]').trigger('click')
    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toBe('January 2024')
    expect(wrapper.get('[data-date="2024-01-15"]').attributes('tabindex')).toBe('0')

    await yearButton.trigger('click')
    await yearButton.trigger('click')
    expect(wrapper.findAll('.sapUiCalYearPicker[aria-roledescription="Year Range Picker"] [role="gridcell"]')).toHaveLength(8)
    await wrapper.get('.sapUiCalYearPicker [data-picker-value="2034"]').trigger('click')
    expect(wrapper.findAll('.sapUiCalYearPicker[aria-roledescription="Year Picker"] [role="gridcell"]')).toHaveLength(20)
    expect(wrapper.get('.sapUiCalYearPicker [data-picker-value="2044"]').attributes('tabindex')).toBe('0')
    wrapper.unmount()
  })

  it('opens pickers with F4 shortcuts and navigates picker cells by keyboard', async () => {
    const wrapper = mount(Ui5Calendar, { attachTo: document.body, props: { locale: 'en-US', modelValue: new Date(2026, 3, 15) } })
    await wrapper.get('[data-date="2026-04-15"]').trigger('keydown', { key: 'F4' })
    expect(wrapper.find('.sapUiCalMonthPicker').exists()).toBe(true)
    await wrapper.get('.sapUiCalMonthPicker [data-picker-value="3"]').trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(wrapper.get('.sapUiCalMonthPicker [data-picker-value="6"]').element)
    await wrapper.get('.sapUiCalMonthPicker [data-picker-value="6"]').trigger('keydown', { key: 'Enter' })
    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toBe('July 2026')
    await wrapper.get('[data-date="2026-07-15"]').trigger('keydown', { key: 'F4', shiftKey: true })
    expect(wrapper.find('.sapUiCalYearPicker[aria-roledescription="Year Picker"]').exists()).toBe(true)
    await wrapper.get('.sapUiCalYearPicker [tabindex="0"]').trigger('keydown', { key: 'Escape' })
    expect(wrapper.find('.sapUiCalYearPicker').exists()).toBe(false)
    expect(document.activeElement).toBe(wrapper.get('[data-date="2026-07-15"]').element)
    wrapper.unmount()
  })

  it('matches OpenUI5 row-aware Home and End behavior in picker grids', async () => {
    const wrapper = mount(Ui5Calendar, { attachTo: document.body, props: { locale: 'en-US', modelValue: new Date(2026, 3, 15) } })
    const root = wrapper.get('.ui5-vue-calendar')

    await wrapper.get('.sapUiCalHeadContent button:first-child').trigger('click')
    await wrapper.get('.sapUiCalMonthPicker [data-picker-value="4"]').trigger('keydown', { key: 'Home' })
    expect(wrapper.get('.sapUiCalMonthPicker [data-picker-value="3"]').attributes('tabindex')).toBe('0')
    await wrapper.get('.sapUiCalMonthPicker [data-picker-value="4"]').trigger('keydown', { key: 'End' })
    expect(wrapper.get('.sapUiCalMonthPicker [data-picker-value="5"]').attributes('tabindex')).toBe('0')
    await wrapper.get('.sapUiCalMonthPicker [data-picker-value="5"]').trigger('keydown', { key: 'Home', ctrlKey: true })
    expect(wrapper.get('.sapUiCalMonthPicker [data-picker-value="0"]').attributes('tabindex')).toBe('0')
    await wrapper.get('.sapUiCalMonthPicker [data-picker-value="0"]').trigger('keydown', { key: 'End', ctrlKey: true })
    expect(wrapper.get('.sapUiCalMonthPicker [data-picker-value="11"]').attributes('tabindex')).toBe('0')

    await root.trigger('keydown', { key: 'Escape' })
    await wrapper.get('.sapUiCalHeadContent button:last-child').trigger('click')
    let years = wrapper.findAll('.sapUiCalYearPicker[aria-roledescription="Year Picker"] [role="gridcell"]')
    const rowStartYear = years[4]!.attributes('data-picker-value')
    await years[6]!.trigger('keydown', { key: 'Home' })
    expect(wrapper.get(`.sapUiCalYearPicker [data-picker-value="${rowStartYear}"]`).attributes('tabindex')).toBe('0')
    years = wrapper.findAll('.sapUiCalYearPicker[aria-roledescription="Year Picker"] [role="gridcell"]')
    await years[4]!.trigger('keydown', { key: 'End' })
    expect(years[7]!.attributes('tabindex')).toBe('0')
    await years[7]!.trigger('keydown', { key: 'Home', ctrlKey: true })
    expect(years[0]!.attributes('tabindex')).toBe('0')
    await years[0]!.trigger('keydown', { key: 'End', ctrlKey: true })
    expect(years[19]!.attributes('tabindex')).toBe('0')
    wrapper.unmount()
  })

  it('reverses picker horizontal navigation in RTL direction', async () => {
    const wrapper = mount(Ui5Calendar, { attachTo: document.body, props: { locale: 'en-US', modelValue: new Date(2026, 3, 15) } })
    wrapper.element.setAttribute('dir', 'rtl')
    await wrapper.get('.sapUiCalHeadContent button:first-child').trigger('click')
    await wrapper.get('.sapUiCalMonthPicker [data-picker-value="4"]').trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.get('.sapUiCalMonthPicker [data-picker-value="3"]').attributes('tabindex')).toBe('0')
    await wrapper.get('.sapUiCalMonthPicker [data-picker-value="3"]').trigger('keydown', { key: 'ArrowLeft' })
    expect(wrapper.get('.sapUiCalMonthPicker [data-picker-value="4"]').attributes('tabindex')).toBe('0')
    wrapper.unmount()
  })

  it('follows OpenUI5 F4 picker transitions and cancels back to the day view on Escape', async () => {
    const wrapper = mount(Ui5Calendar, { attachTo: document.body, props: { locale: 'en-US', initialFocusedDate: new Date(2026, 3, 15) } })
    const root = wrapper.get('.ui5-vue-calendar')

    await root.trigger('keydown', { key: 'F4' })
    expect(wrapper.find('.sapUiCalMonthPicker').exists()).toBe(true)
    await root.trigger('keydown', { key: 'F4' })
    expect(wrapper.find('.sapUiCalMonthPicker').exists()).toBe(true)
    await root.trigger('keydown', { key: 'F4', shiftKey: true })
    expect(wrapper.find('.sapUiCalYearPicker[aria-roledescription="Year Picker"]').exists()).toBe(true)
    await root.trigger('keydown', { key: 'F4' })
    expect(wrapper.find('.sapUiCalYearPicker[aria-roledescription="Year Picker"]').exists()).toBe(true)
    await root.trigger('keydown', { key: 'F4', shiftKey: true })
    expect(wrapper.find('.sapUiCalYearPicker[aria-roledescription="Year Range Picker"]').exists()).toBe(true)
    await root.trigger('keydown', { key: 'F4', shiftKey: true })
    expect(wrapper.find('.sapUiCalYearPicker[aria-roledescription="Year Range Picker"]').exists()).toBe(true)

    await wrapper.get('.sapUiCalYearPicker[aria-roledescription="Year Range Picker"] [tabindex="0"]').trigger('keydown', { key: 'Escape' })
    expect(wrapper.emitted('cancel')).toHaveLength(1)
    expect(wrapper.find('.sapUiCalYearPicker').exists()).toBe(false)
    expect(document.activeElement).toBe(wrapper.get('[data-date="2026-04-15"]').element)
    wrapper.unmount()
  })

  it('pages year and year-range pickers by the rendered page size and keeps focus', async () => {
    const wrapper = mount(Ui5Calendar, { attachTo: document.body, props: { locale: 'en-US', modelValue: new Date(2026, 3, 15) } })
    const yearButton = wrapper.get('.sapUiCalHeadContent button:last-child')
    await yearButton.trigger('click')

    let yearItems = wrapper.findAll('.sapUiCalYearPicker[aria-roledescription="Year Picker"] [role="gridcell"]')
    const firstYear = Number(yearItems[0]!.attributes('data-picker-value'))
    const focusedYearIndex = yearItems.findIndex(item => item.attributes('tabindex') === '0')
    expect(focusedYearIndex).toBeGreaterThanOrEqual(0)
    await yearItems[focusedYearIndex]!.trigger('keydown', { key: 'PageDown' })
    yearItems = wrapper.findAll('.sapUiCalYearPicker[aria-roledescription="Year Picker"] [role="gridcell"]')
    expect(Number(yearItems[0]!.attributes('data-picker-value'))).toBe(firstYear + 20)
    expect(document.activeElement).toBe(yearItems[focusedYearIndex]!.element)

    await yearItems[focusedYearIndex]!.trigger('keydown', { key: 'PageUp' })
    yearItems = wrapper.findAll('.sapUiCalYearPicker[aria-roledescription="Year Picker"] [role="gridcell"]')
    expect(Number(yearItems[0]!.attributes('data-picker-value'))).toBe(firstYear)
    expect(document.activeElement).toBe(yearItems[focusedYearIndex]!.element)

    await yearButton.trigger('click')
    let rangeItems = wrapper.findAll('.sapUiCalYearPicker[aria-roledescription="Year Range Picker"] [role="gridcell"]')
    const firstRangeYear = Number(rangeItems[0]!.attributes('data-picker-value'))
    const focusedRangeIndex = rangeItems.findIndex(item => item.attributes('tabindex') === '0')
    const focusedRange = rangeItems[focusedRangeIndex]!
    expect(focusedRangeIndex).toBeGreaterThanOrEqual(0)
    await focusedRange.trigger('keydown', { key: 'PageDown' })
    rangeItems = wrapper.findAll('.sapUiCalYearPicker[aria-roledescription="Year Range Picker"] [role="gridcell"]')
    expect(Number(rangeItems[0]!.attributes('data-picker-value'))).toBe(firstRangeYear + 160)
    expect(document.activeElement).toBe(rangeItems[focusedRangeIndex]!.element)

    await rangeItems[focusedRangeIndex]!.trigger('keydown', { key: 'PageUp' })
    rangeItems = wrapper.findAll('.sapUiCalYearPicker[aria-roledescription="Year Range Picker"] [role="gridcell"]')
    expect(Number(rangeItems[0]!.attributes('data-picker-value'))).toBe(firstRangeYear)
    expect(document.activeElement).toBe(rangeItems[focusedRangeIndex]!.element)
    wrapper.unmount()
  }, 10000)

  it('disables and rejects picker values outside min and max dates', async () => {
    const wrapper = mount(Ui5Calendar, {
      attachTo: document.body,
      props: {
        locale: 'en-US',
        modelValue: new Date(2026, 3, 15),
        minDate: new Date(2026, 3, 10),
        maxDate: new Date(2026, 8, 1),
      },
    })
    await wrapper.get('.sapUiCalHeadContent button:first-child').trigger('click')
    const monthPicker = wrapper.get('.sapUiCalMonthPicker')
    expect(monthPicker.get('[data-picker-value="2"]').attributes('aria-disabled')).toBe('true')
    expect(monthPicker.get('[data-picker-value="3"]').attributes('aria-disabled')).toBeUndefined()
    expect(monthPicker.get('[data-picker-value="9"]').attributes('aria-disabled')).toBe('true')
    await monthPicker.get('[data-picker-value="2"]').trigger('click')
    expect(wrapper.find('.sapUiCalMonthPicker').exists()).toBe(true)
    expect(wrapper.emitted('select')).toBeUndefined()

    await wrapper.get('.sapUiCalHeadContent button:last-child').trigger('click')
    const yearPicker = wrapper.get('.sapUiCalYearPicker[aria-roledescription="Year Picker"]')
    expect(yearPicker.get('[data-picker-value="2025"]').attributes('aria-disabled')).toBe('true')
    expect(yearPicker.get('[data-picker-value="2026"]').attributes('aria-disabled')).toBeUndefined()
    expect(yearPicker.get('[data-picker-value="2027"]').attributes('aria-disabled')).toBe('true')
    await yearPicker.get('[data-picker-value="2027"]').trigger('click')
    expect(wrapper.find('.sapUiCalYearPicker[aria-roledescription="Year Picker"]').exists()).toBe(true)

    await wrapper.get('.sapUiCalHeadContent button:last-child').trigger('click')
    const rangePicker = wrapper.get('.sapUiCalYearPicker[aria-roledescription="Year Range Picker"]')
    expect(rangePicker.get('[data-picker-value="1996"]').attributes('aria-disabled')).toBe('true')
    expect(rangePicker.get('[data-picker-value="2016"]').attributes('aria-disabled')).toBeUndefined()
    expect(rangePicker.get('[data-picker-value="2036"]').attributes('aria-disabled')).toBe('true')
    await rangePicker.get('[data-picker-value="2036"]').trigger('click')
    expect(wrapper.find('.sapUiCalYearPicker[aria-roledescription="Year Range Picker"]').exists()).toBe(true)
    wrapper.unmount()
  })

  it('clamps partially valid month and year picker dates to min/max bounds', async () => {
    const monthWrapper = mount(Ui5Calendar, {
      attachTo: document.body,
      props: { locale: 'en-US', modelValue: new Date(2026, 3, 30), maxDate: new Date(2026, 4, 15) },
    })
    await monthWrapper.get('.sapUiCalHeadContent button:first-child').trigger('click')
    await monthWrapper.get('.sapUiCalMonthPicker [data-picker-value="4"]').trigger('click')
    expect(monthWrapper.get('[role="grid"]').attributes('aria-label')).toBe('May 2026')
    expect(document.activeElement).toBe(monthWrapper.get('[data-date="2026-05-15"]').element)
    monthWrapper.unmount()

    const yearWrapper = mount(Ui5Calendar, {
      attachTo: document.body,
      props: { locale: 'en-US', modelValue: new Date(2026, 3, 30), minDate: new Date(2025, 4, 15), maxDate: new Date(2026, 11, 31) },
    })
    await yearWrapper.get('.sapUiCalHeadContent button:last-child').trigger('click')
    await yearWrapper.get('.sapUiCalYearPicker[aria-roledescription="Year Picker"] [data-picker-value="2025"]').trigger('click')
    expect(yearWrapper.get('[role="grid"]').attributes('aria-label')).toBe('May 2025')
    expect(document.activeElement).toBe(yearWrapper.get('[data-date="2025-05-15"]').element)
    yearWrapper.unmount()
  })

  it('preserves the focused month and day when entering a year range', async () => {
    const wrapper = mount(Ui5Calendar, {
      attachTo: document.body,
      props: { locale: 'en-US', modelValue: new Date(2026, 3, 15) },
    })
    await wrapper.get('.sapUiCalHeadContent button:last-child').trigger('click')
    await wrapper.get('.sapUiCalHeadContent button:last-child').trigger('click')
    await wrapper.get('.sapUiCalYearPicker[aria-roledescription="Year Range Picker"] [data-picker-value="2016"]').trigger('click')
    expect(document.activeElement).toBe(wrapper.get('.sapUiCalYearPicker[aria-roledescription="Year Picker"] [data-picker-value="2026"]').element)
    await wrapper.get('.sapUiCalYearPicker[aria-roledescription="Year Picker"] [data-picker-value="2027"]').trigger('click')
    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toBe('April 2027')
    expect(document.activeElement).toBe(wrapper.get('[data-date="2027-04-15"]').element)
    wrapper.unmount()
  })

  it('describes selected interval endpoints using localized invisible text', () => {
    const wrapper = mount(Ui5Calendar, {
      props: {
        locale: 'en-US',
        initialFocusedDate: new Date(2026, 3, 15),
        selectedDates: [{ startDate: new Date(2026, 3, 15), endDate: new Date(2026, 3, 18) }],
      },
    })
    const start = wrapper.get('[data-date="2026-04-15"]')
    const end = wrapper.get('[data-date="2026-04-18"]')
    const startDescriptionId = start.attributes('aria-describedby')!
    const endDescriptionId = end.attributes('aria-describedby')!

    expect(start.classes()).toContain('sapUiCalItemSelStart')
    expect(end.classes()).toContain('sapUiCalItemSelEnd')
    expect(wrapper.get(`#${startDescriptionId}`).text()).toBe('Start Date')
    expect(wrapper.get(`#${endDescriptionId}`).text()).toBe('End Date')
    expect(wrapper.get('[data-date="2026-04-16"]').attributes('aria-describedby')).toBeUndefined()
    wrapper.unmount()

    const singleDate = mount(Ui5Calendar, { props: { initialFocusedDate: new Date(2026, 3, 15), modelValue: new Date(2026, 3, 15) } })
    const selectedDay = singleDate.get('[data-date="2026-04-15"]')
    expect(selectedDay.classes()).not.toContain('sapUiCalItemSelStart')
    expect(selectedDay.attributes('aria-describedby')).toBeUndefined()
    singleDate.unmount()
  })

  it('supports range selection and keyboard date navigation', async () => {
    const wrapper = mount(Ui5Calendar, { attachTo: document.body, props: { locale: 'en-US', modelValue: new Date(2026, 3, 15), intervalSelection: true } })
    await wrapper.get('[data-date="2026-04-16"]').trigger('click')
    expect(wrapper.emitted('update:selectedDates')?.[0]?.[0]).toEqual([{ startDate: new Date(2026, 3, 15), endDate: new Date(2026, 3, 16) }])
    expect(wrapper.emitted('select')).toHaveLength(1)
    await wrapper.get('[data-date="2026-04-20"]').trigger('click')
    expect(wrapper.emitted('update:selectedDates')?.at(-1)?.[0]).toEqual([{ startDate: new Date(2026, 3, 20), endDate: null }])
    expect(wrapper.emitted('select')).toHaveLength(2)
    await wrapper.get('[data-date="2026-04-20"]').trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement).toBe(wrapper.get('[data-date="2026-04-21"]').element)
    wrapper.unmount()
  })

  it('rejects selecting dates when multiple interval selection is configured', async () => {
    const errors: unknown[] = []
    const wrapper = mount(Ui5Calendar, {
      props: {
        locale: 'en-US',
        initialFocusedDate: new Date(2026, 3, 15),
        singleSelection: false,
        intervalSelection: true,
      },
      global: {
        config: {
          errorHandler: (error: unknown) => errors.push(error),
        },
      },
    })

    await wrapper.get('[data-date="2026-04-15"]').trigger('click')
    expect(errors).toHaveLength(1)
    expect(errors[0]).toMatchObject({ message: 'Calender don\'t support multiple interval selection' })
    expect(wrapper.emitted('update:selectedDates')).toBeUndefined()
    wrapper.unmount()
  })

  it('emits the initial date immediately when starting an interval without a prior selection', async () => {
    const wrapper = mount(Ui5Calendar, {
      props: {
        locale: 'en-US',
        initialFocusedDate: new Date(2026, 3, 15),
        intervalSelection: true,
      },
    })

    await wrapper.get('[data-date="2026-04-16"]').trigger('click')
    expect(wrapper.emitted('update:selectedDates')?.[0]?.[0]).toEqual([{ startDate: new Date(2026, 3, 16), endDate: null }])
    expect(wrapper.emitted('update:modelValue')?.[0]?.[0]).toEqual(new Date(2026, 3, 16))
    expect(wrapper.emitted('select')).toHaveLength(1)

    await wrapper.get('[data-date="2026-04-20"]').trigger('click')
    expect(wrapper.emitted('update:selectedDates')?.[1]?.[0]).toEqual([{ startDate: new Date(2026, 3, 16), endDate: new Date(2026, 3, 20) }])
    expect(wrapper.emitted('select')).toHaveLength(2)
    wrapper.unmount()
  })

  it('previews and commits interval selection when dragging across dates', async () => {
    const wrapper = mount(Ui5Calendar, {
      attachTo: document.body,
      props: { locale: 'en-US', initialFocusedDate: new Date(2026, 3, 15), intervalSelection: true },
    })
    const start = wrapper.get('[data-date="2026-04-15"]')
    const end = wrapper.get('[data-date="2026-04-20"]')
    const dispatchMousePointer = (element: Element, type: string) => {
      const event = new MouseEvent(type, { bubbles: true, button: 0, buttons: type === 'pointerup' ? 0 : 1 })
      Object.defineProperty(event, 'pointerType', { value: 'mouse' })
      element.dispatchEvent(event)
    }

    dispatchMousePointer(start.element, 'pointerdown')
    await wrapper.vm.$nextTick()
    expect(start.classes()).toContain('sapUiCalItemSel')
    dispatchMousePointer(end.element, 'pointermove')
    await wrapper.vm.$nextTick()
    expect(wrapper.get('[data-date="2026-04-18"]').classes()).toEqual(expect.arrayContaining(['sapUiCalItemSel', 'sapUiCalItemSelBetween']))
    expect(end.classes()).toContain('sapUiCalItemSelEnd')

    dispatchMousePointer(end.element, 'pointerup')
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:selectedDates')?.[0]?.[0]).toEqual([{ startDate: new Date(2026, 3, 15), endDate: new Date(2026, 3, 20) }])
    expect(wrapper.emitted('select')).toHaveLength(1)
    end.element.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }))
    expect(wrapper.emitted('select')).toHaveLength(1)
    wrapper.unmount()
  })

  it('keeps keyboard focus off disabled dates and supports RTL and month boundary shortcuts', async () => {
    const wrapper = mount(Ui5Calendar, {
      attachTo: document.body,
      props: {
        locale: 'en-US',
        modelValue: new Date(2026, 3, 15),
        maxDate: new Date(2026, 3, 28),
        disabledDates: [
          { startDate: new Date(2026, 3, 1), endDate: new Date(2026, 3, 5) },
          { startDate: new Date(2026, 3, 16) },
        ],
      },
    })

    const date15 = wrapper.get('[data-date="2026-04-15"]')
    ;(date15.element as HTMLElement).focus()
    await date15.trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement).toBe(date15.element)

    wrapper.element.setAttribute('dir', 'rtl')
    await date15.trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement).toBe(wrapper.get('[data-date="2026-04-14"]').element)

    await wrapper.get('[data-date="2026-04-14"]').trigger('keydown', { key: 'Home', ctrlKey: true })
    expect(document.activeElement).toBe(wrapper.get('[data-date="2026-04-01"]').element)

    await wrapper.get('[data-date="2026-04-06"]').trigger('keydown', { key: 'End', metaKey: true })
    expect(document.activeElement).toBe(wrapper.get('[data-date="2026-04-28"]').element)

    await wrapper.get('[data-date="2026-04-28"]').trigger('keydown', { key: 'PageDown' })
    expect(document.activeElement).toBe(wrapper.get('[data-date="2026-04-28"]').element)
    await wrapper.setProps({ maxDate: null })
    await wrapper.get('[data-date="2026-04-28"]').trigger('keydown', { key: 'PageDown' })
    expect(document.activeElement).toBe(wrapper.get('[data-date="2026-05-28"]').element)
    await wrapper.get('[data-date="2026-05-28"]').trigger('keydown', { key: 'PageUp' })
    expect(document.activeElement).toBe(wrapper.get('[data-date="2026-04-28"]').element)
    await wrapper.get('[data-date="2026-04-28"]').trigger('keydown', { key: 'Home' })
    expect(document.activeElement).toBe(wrapper.get('[data-date="2026-04-26"]').element)
    await wrapper.get('[data-date="2026-04-26"]').trigger('keydown', { key: 'End' })
    expect(document.activeElement).toBe(wrapper.get('[data-date="2026-05-02"]').element)
    await wrapper.get('[data-date="2026-05-02"]').trigger('keydown', { key: 'Escape' })
    expect(wrapper.emitted('cancel')).toHaveLength(1)
    wrapper.unmount()
  })

  it('honors OpenUI5 disabled Alt and Meta modifiers in day and picker grids', async () => {
    const wrapper = mount(Ui5Calendar, { attachTo: document.body, props: { locale: 'en-US', modelValue: new Date(2026, 3, 15) } })
    const dispatch = (element: Element, key: string, modifiers: KeyboardEventInit) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...modifiers })
      element.dispatchEvent(event)
      return event
    }
    const date15 = wrapper.get('[data-date="2026-04-15"]')
    ;(date15.element as HTMLElement).focus()
    for (const key of ['ArrowRight', 'Home', 'End']) {
      const event = dispatch(date15.element, key, { altKey: true })
      expect(event.defaultPrevented).toBe(false)
      expect(document.activeElement).toBe(date15.element)
    }

    await wrapper.get('.sapUiCalHeadB1').trigger('click')
    const month = wrapper.get('.sapUiCalMonthPicker [data-picker-value="4"]')
    ;(month.element as HTMLElement).focus()
    for (const [key, modifier] of [['ArrowRight', { altKey: true }], ['ArrowRight', { metaKey: true }], ['Home', { altKey: true }], ['End', { metaKey: true }]] as const) {
      const event = dispatch(month.element, key, modifier)
      expect(event.defaultPrevented).toBe(false)
      expect(document.activeElement).toBe(month.element)
    }

    await wrapper.get('.ui5-vue-calendar').trigger('keydown', { key: 'Escape' })
    await wrapper.get('.sapUiCalHeadB2').trigger('click')
    await wrapper.get('.ui5-vue-calendar').trigger('keydown', { key: 'F4', shiftKey: true })
    const yearRange = wrapper.get('.sapUiCalYearPicker[aria-roledescription="Year Range Picker"] [tabindex="0"]')
    const yearRangeEnd = dispatch(yearRange.element, 'End', { altKey: true })
    expect(yearRangeEnd.defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(yearRange.element)
    wrapper.unmount()
  })

  it('uses rendered primary-calendar month cells for Ctrl+Home and Ctrl+End', async () => {
    const wrapper = mount(Ui5Calendar, {
      attachTo: document.body,
      props: { locale: 'en-US', primaryCalendarType: 'Islamic', initialFocusedDate: new Date(2024, 3, 15) },
    })
    const inMonthDates = () => wrapper.findAll('.sapUiCalMonthView .sapUiCalItem[data-date]')
      .filter(item => !item.classes().includes('sapUiCalItemOtherMonth') && !item.classes().includes('sapUiCalItemDsbl'))
    const expectedFirst = inMonthDates()[0]!.element
    const expectedLast = inMonthDates().at(-1)!.element
    const focusedDate = wrapper.find('.sapUiCalItem[tabindex="0"]')
    ;(focusedDate.element as HTMLElement).focus()

    await focusedDate.trigger('keydown', { key: 'Home', ctrlKey: true })
    expect(document.activeElement).toBe(expectedFirst)
    expect(expectedFirst.classList.contains('sapUiCalItemOtherMonth')).toBe(false)

    await wrapper.get(`[data-date="${(expectedFirst as HTMLElement).dataset.date}"]`).trigger('keydown', { key: 'End', metaKey: true })
    expect(document.activeElement).toBe(expectedLast)
    expect(expectedLast.classList.contains('sapUiCalItemOtherMonth')).toBe(false)
    wrapper.unmount()
  })

  it('uses modified PageUp and PageDown for one-year and ten-year navigation', async () => {
    const wrapper = mount(Ui5Calendar, { attachTo: document.body, props: { locale: 'en-US', initialFocusedDate: new Date(2024, 1, 29) } })

    const leapDay = wrapper.get('[data-date="2024-02-29"]')
    ;(leapDay.element as HTMLElement).focus()
    await leapDay.trigger('keydown', { key: 'PageDown', shiftKey: true })
    expect(document.activeElement).toBe(wrapper.get('[data-date="2025-02-28"]').element)
    expect(wrapper.emitted('startDateChange')).toHaveLength(1)

    await wrapper.get('[data-date="2025-02-28"]').trigger('keydown', { key: 'PageUp', ctrlKey: true })
    expect(document.activeElement).toBe(wrapper.get('[data-date="2015-02-28"]').element)
    expect(wrapper.emitted('startDateChange')).toHaveLength(2)

    await wrapper.get('[data-date="2015-02-28"]').trigger('keydown', { key: 'PageDown', metaKey: true })
    expect(document.activeElement).toBe(wrapper.get('[data-date="2025-02-28"]').element)
    expect(wrapper.emitted('startDateChange')).toHaveLength(3)
    wrapper.unmount()

    const boundedWrapper = mount(Ui5Calendar, {
      attachTo: document.body,
      props: { locale: 'en-US', initialFocusedDate: new Date(2025, 1, 27), maxDate: new Date(2025, 1, 27) },
    })
    const maxDate = boundedWrapper.get('[data-date="2025-02-27"]')
    ;(maxDate.element as HTMLElement).focus()
    await maxDate.trigger('keydown', { key: 'PageDown', shiftKey: true })
    expect(document.activeElement).toBe(maxDate.element)
    boundedWrapper.unmount()
  })

  it('uses Latin calendar month indexes for modified navigation in Arabic locales', async () => {
    const initialDate = new Date(2024, 3, 15)
    const calendarYear = (date: Date) => Number(new Intl.DateTimeFormat('en-US-u-ca-islamic-nu-latn', { year: 'numeric' }).format(date))
    const wrapper = mount(Ui5Calendar, {
      attachTo: document.body,
      props: { locale: 'ar-SA', primaryCalendarType: 'Islamic', initialFocusedDate: initialDate },
    })
    const currentDate = wrapper.get('[data-date="2024-04-15"]')
    ;(currentDate.element as HTMLElement).focus()
    await currentDate.trigger('keydown', { key: 'PageDown', shiftKey: true })
    const focusedDate = document.activeElement as HTMLElement
    expect(focusedDate.matches('[data-date]')).toBe(true)
    expect(calendarYear(new Date(`${focusedDate.dataset.date}T12:00:00`))).toBe(calendarYear(initialDate) + 1)
    wrapper.unmount()
  })

  it('supports modified keyboard selection for consecutive dates and whole weeks', async () => {
    const consecutiveWrapper = mount(Ui5Calendar, {
      attachTo: document.body,
      props: { locale: 'en-US', singleSelection: false, initialFocusedDate: new Date(2026, 3, 15), selectedDates: [{ startDate: new Date(2026, 3, 10) }] },
    })
    const targetDate = consecutiveWrapper.get('[data-date="2026-04-15"]')
    ;(targetDate.element as HTMLElement).focus()
    await targetDate.trigger('keydown', { key: 'Enter', shiftKey: true })
    const selected = consecutiveWrapper.emitted('update:selectedDates')?.at(-1)?.[0] as Array<{ startDate: Date, endDate: Date | null }>
    expect(selected.map(range => range.startDate.getDate())).toEqual([10, 11, 12, 13, 14, 15])
    expect(consecutiveWrapper.emitted('select')).toHaveLength(5)
    consecutiveWrapper.unmount()

    const weekWrapper = mount(Ui5Calendar, {
      attachTo: document.body,
      props: { locale: 'en-US', singleSelection: false, initialFocusedDate: new Date(2026, 3, 15) },
    })
    const wednesday = weekWrapper.get('[data-date="2026-04-15"]')
    ;(wednesday.element as HTMLElement).focus()
    await wednesday.trigger('keydown', { key: ' ', shiftKey: true })
    const weekDays = weekWrapper.emitted('weekNumberSelect')?.[0]?.[0] as { getParameter: (name: string) => unknown }
    expect((weekDays.getParameter('weekDays') as Ui5DateRange).getStartDate()).toEqual(new Date(2026, 3, 12))
    expect((weekDays.getParameter('weekDays') as Ui5DateRange).getEndDate()).toEqual(new Date(2026, 3, 18))
    const weekSelection = weekWrapper.emitted('update:selectedDates')?.at(-1)?.[0] as Array<{ startDate: Date }>
    expect(weekSelection.map(range => range.startDate.getDate())).toEqual([12, 13, 14, 15, 16, 17, 18])
    expect(document.activeElement).toBe(wednesday.element)
    weekWrapper.unmount()
  })

  it('fires the OpenUI5 select event for disabled dates inside modified consecutive selection', async () => {
    const wrapper = mount(Ui5Calendar, {
      attachTo: document.body,
      props: {
        locale: 'en-US',
        singleSelection: false,
        initialFocusedDate: new Date(2026, 3, 15),
        selectedDates: [{ startDate: new Date(2026, 3, 10) }],
        disabledDates: [{ startDate: new Date(2026, 3, 13) }],
      },
    })
    const targetDate = wrapper.get('[data-date="2026-04-15"]')
    ;(targetDate.element as HTMLElement).focus()
    await targetDate.trigger('keydown', { key: 'Enter', shiftKey: true })

    const selected = wrapper.emitted('update:selectedDates')?.at(-1)?.[0] as Array<{ startDate: Date }>
    expect(selected.map(range => range.startDate.getDate())).toEqual([10, 11, 12, 14, 15])
    expect(wrapper.emitted('select')).toHaveLength(5)
    expect(wrapper.emitted('update:selectedDates')).toHaveLength(1)
    wrapper.unmount()
  })

  it('changes the displayed start month when keyboard focus crosses into an adjacent month', async () => {
    const wrapper = mount(Ui5Calendar, {
      attachTo: document.body,
      props: { locale: 'en-US', months: 2, initialFocusedDate: new Date(2026, 3, 30) },
    })
    const lastAprilDate = wrapper.get('[data-date="2026-04-30"]')
    ;(lastAprilDate.element as HTMLElement).focus()
    await lastAprilDate.trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement).toBe(wrapper.get('[data-date="2026-05-01"]').element)
    expect((wrapper.vm as unknown as Ui5CalendarPublicApi).getStartDate()).toEqual(new Date(2026, 4, 1))
    expect(wrapper.emitted('startDateChange')).toHaveLength(1)
    wrapper.unmount()
  })

  it('offers chainable UI5 range, navigation, and selection methods', async () => {
    const wrapper = mount(Ui5Calendar, { props: { locale: 'en-US' } })
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi
    const range = { startDate: new Date(2026, 3, 4) }
    expect(api.isA(['sap.ui.unified.Calendar', 'sap.ui.core.Control'])).toBe(true)
    expect(api.getMetadata()).toBe(ui5CalendarMetadata)
    expect(api.setMinDate(new Date(2026, 3, 1)).getMinDate()).toEqual(new Date(2026, 3, 1))
    expect(api.setMaxDate(new Date(2026, 3, 30)).getMaxDate()).toEqual(new Date(2026, 3, 30))
    expect(api.setMonths(2).getMonths()).toBe(2)
    api.addSelectedDate(range)
    expect(api.getSelectedDates()[0]).toMatchObject({ startDate: range.startDate, endDate: null })
    expect(api.getSelectedDates()[0]).not.toBe(range)
    const addedRange = api.getSelectedDates()[0]!
    const insertedRange = { startDate: new Date(2026, 3, 3) }
    api.insertSelectedDate(insertedRange, 0)
    expect(api.indexOfSelectedDate(insertedRange)).toBe(-1)
    expect(api.indexOfSelectedDate(api.getSelectedDates()[0]!)).toBe(0)
    expect(api.getSelectedDates()[0]?.startDate).toEqual(insertedRange.startDate)
    expect(api.removeSelectedDate(addedRange)?.startDate).toEqual(range.startDate)
    expect(api.removeAllSelectedDates()).toHaveLength(1)
    expect(wrapper.emitted('select')).toBeUndefined()
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()).toBe(wrapper.element)
  })

  it('preserves DateRange aggregation identity, parentage, updates, and destruction', async () => {
    const wrapper = mount(Ui5Calendar)
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi
    const range = new Ui5DateRange({ startDate: new Date(2026, 3, 4) })
    const removedRange = new Ui5DateRange({ startDate: new Date(2026, 3, 8) })

    api.addSelectedDate(range)
    api.addSelectedDate(removedRange)
    expect((range.getParent() as Ui5CalendarPublicApi).getId()).toBe(api.getId())
    expect(api.getSelectedDates()[0]).toBe(range)
    expect(api.removeSelectedDate(removedRange)).toBe(removedRange)
    expect(removedRange.getParent()).toBeNull()

    range.setEndDate(new Date(2026, 3, 6))
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:selectedDates')?.at(-1)?.[0]).toEqual([
      { startDate: new Date(2026, 3, 4), endDate: new Date(2026, 3, 6) },
    ])

    expect(range.destroy()).toBe(range)
    expect(range.getParent()).toBeNull()
    expect(api.getSelectedDates()).toEqual([])
    wrapper.unmount()
  })

  it('implements remaining inherited settings, clone, association, origin, and placement APIs', async () => {
    const wrapper = mount(Ui5Calendar, { attachTo: document.body, props: { id: 'calendar-inherited-methods', locale: 'en-US' } })
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi
    const select = vi.fn()
    const helpElement = { getId: () => 'field-help-element' }
    const range = { startDate: new Date(2026, 3, 15) }

    expect(ui5CalendarMetadata.getAllPublicMethods().filter(name => typeof (api as unknown as Record<string, unknown>)[name] !== 'function')).toEqual([])
    expect(api.applySettings({ months: 2, selectedDates: [range], ariaLabelledBy: ['calendar-label'], fieldHelpDisplay: helpElement, select }).getId()).toBe(api.getId())
    expect(api.getMonths()).toBe(2)
    expect(api.prop('months')).toBe(2)
    expect(api.prop('months', 3).getMonths()).toBe(3)
    expect(api.prop('missing')).toBeUndefined()
    expect(api.getSelectedDates()[0]).toMatchObject({ startDate: range.startDate, endDate: null })
    expect(api.getAriaLabelledBy()).toEqual(['calendar-label'])
    expect(api.getFieldHelpDisplay()).toBe('field-help-element')
    expect(api.setFieldHelpDisplay(null).getFieldHelpDisplay()).toBeNull()
    api.fireSelect()
    expect(select).toHaveBeenCalledOnce()
    expect(api.getOriginInfo('months')).toBeNull()

    const cloned = api.clone('copy')
    expect(cloned.props?.id).toBe('calendar-inherited-methods-copy')
    expect(cloned.props?.months).toBe(3)
    expect(cloned.props?.selectedDates).toEqual(api.getSelectedDates())
    expect(cloned.props?.ariaLabelledBy).toEqual(['calendar-label'])

    const target = document.createElement('div')
    target.id = 'calendar-place-target'
    document.body.appendChild(target)
    expect(api.placeAt(target).getId()).toBe(api.getId())
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()?.parentElement).toBe(target)
    wrapper.unmount()
    target.remove()
  })

  it('supports controlled fieldHelpDisplay association updates', async () => {
    const wrapper = mount(Ui5Calendar, { props: { fieldHelpDisplay: 'initial-help' } })
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi
    const help = { getId: () => 'field-help-element' }

    expect(api.getFieldHelpDisplay()).toBe('initial-help')
    expect(api.setFieldHelpDisplay(help).getFieldHelpDisplay()).toBe('field-help-element')
    api.setFieldHelpDisplay(help)
    api.setFieldHelpDisplay('field-help-element')
    expect(wrapper.emitted('update:fieldHelpDisplay')?.[0]).toEqual([help])
    expect(wrapper.emitted('update:fieldHelpDisplay')).toHaveLength(1)

    await wrapper.setProps({ fieldHelpDisplay: 'updated-help' })
    expect(api.getFieldHelpDisplay()).toBe('updated-help')
    wrapper.unmount()
  })

  it('fires cancel on Escape and supports custom first weekday', async () => {
    const wrapper = mount(Ui5Calendar, { props: { locale: 'en-US', firstDayOfWeek: 1, modelValue: new Date(2026, 3, 15) } })
    expect(wrapper.find('[role="columnheader"]:not(.sapUiCalDummy)').text()).toMatch(/Mon/i)
    await wrapper.get('[data-date="2026-04-15"]').trigger('keydown', { key: 'Escape' })
    expect((wrapper.emitted('cancel')?.[0]?.[0] as { type: string }).type).toBe('cancel')
  })

  it('supports UI5 attach/detach event handlers with data and listener context', async () => {
    const wrapper = mount(Ui5Calendar, { props: { locale: 'en-US', modelValue: new Date(2026, 3, 15) } })
    const api = wrapper.vm as unknown as Ui5CalendarPublicApi
    const calls: string[] = []
    const listener = { name: 'calendar-listener' }
    const handler = function (this: typeof listener, event: { type: string }, data?: unknown) {
      calls.push(`${this.name}:${event.type}:${String(data)}`)
    }

    api.attachSelect('payload', handler, listener)
    await wrapper.get('[data-date="2026-04-20"]').trigger('click')
    api.detachSelect(handler, listener)
    await wrapper.get('[data-date="2026-04-21"]').trigger('click')
    expect(calls).toEqual(['calendar-listener:select:payload'])
  })
})
