import type { Ui5CalendarDateTypeRange } from '../../packages/ui5-vue/src/ui5Calendar'
import type { Ui5DateRangeSelectionPublicApi } from '../../packages/ui5-vue/src/ui5DateRangeSelection'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Ui5Calendar from '../../packages/ui5-vue/src/Ui5Calendar.vue'
import Ui5DatePicker from '../../packages/ui5-vue/src/Ui5DatePicker.vue'
import { getUi5LocaleDateRangeDelimiter, splitUi5DateRangeValue } from '../../packages/ui5-vue/src/ui5DateRangeSelection'
import Ui5DateRangeSelection from '../../packages/ui5-vue/src/Ui5DateRangeSelection.vue'
import { ui5DateRangeSelectionMetadata } from '../../packages/ui5-vue/src/ui5DateRangeSelectionMetadata'

describe('date range selection', () => {
  it('clears controlled date properties when both become null', async () => {
    const wrapper = mount(Ui5DateRangeSelection, {
      props: { dateValue: new Date(2026, 9, 19), secondDateValue: new Date(2026, 9, 24) },
    })
    await wrapper.setProps({ dateValue: null, secondDateValue: null })
    const api = wrapper.vm as unknown as Ui5DateRangeSelectionPublicApi
    expect(api.getDateValue()).toBeNull()
    expect(api.getSecondDateValue()).toBeNull()
    expect(wrapper.get('input').element.value).toBe('')
    wrapper.unmount()
  })

  it('removes an association without mutating the supplied array', () => {
    const labels = ['label-a', 'label-b']
    const update = vi.fn()
    const wrapper = mount(Ui5DateRangeSelection, {
      props: { ariaLabelledBy: labels },
      attrs: { 'onUpdate:ariaLabelledBy': update },
    })
    const api = wrapper.vm as unknown as Ui5DateRangeSelectionPublicApi
    expect(api.removeAriaLabelledBy('label-a')).toBe('label-a')
    expect(labels).toEqual(['label-a', 'label-b'])
    expect(api.getAriaLabelledBy()).toEqual(['label-b'])
    expect(update).toHaveBeenCalledWith(['label-b'])
    wrapper.unmount()
  })

  it('uses the localized phone dialog title and honors an accessible label', async () => {
    const userAgent = vi.spyOn(window, 'navigator', 'get').mockReturnValue({ userAgent: 'iPhone', platform: 'iPhone', maxTouchPoints: 1, language: 'en-US' } as Navigator)
    const wrapper = mount(Ui5DateRangeSelection, { attachTo: document.body, props: { locale: 'en-US' } })
    try {
      await wrapper.get('.ui5-date-range-selection-trigger').trigger('click')
      expect(document.body.querySelector('.ui5-date-range-selection-header')?.textContent).toBe('Select')
      await wrapper.setProps({ ariaLabel: 'Booking dates' })
      expect(document.body.querySelector('.ui5-date-range-selection-header')?.textContent).toBe('Booking dates')
    }
    finally {
      wrapper.unmount()
      userAgent.mockRestore()
    }
  })

  it('binds two dates as one range value and propagates date changes', () => {
    const wrapper = mount(Ui5DateRangeSelection, { props: { singleField: false, locale: 'en-US', modelValue: '2026-10-19 - 2026-10-24' } })
    const pickers = wrapper.findAllComponents(Ui5DatePicker)
    expect(pickers).toHaveLength(2)
    expect(pickers[0]?.props('modelValue')).toBe('2026-10-19')
    expect(pickers[1]?.props('modelValue')).toBe('2026-10-24')
    pickers[0]?.vm.$emit('update:modelValue', '2026-10-20')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['Oct 20, 2026 - Oct 24, 2026'])
    pickers[1]?.vm.$emit('update:modelValue', '2026-10-26')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['Oct 20, 2026 - Oct 26, 2026'])
  })

  it('supports alternate delimiters and range getters/setters', () => {
    const wrapper = mount(Ui5DateRangeSelection, { props: { modelValue: '2026-01-01 / 2026-01-31', delimiter: '/' } })
    const api = wrapper.vm as unknown as Ui5DateRangeSelectionPublicApi
    expect(api.getStartDate()).toBe('2026-01-01')
    expect(api.getEndDate()).toBe('2026-01-31')
    api.setValue('2026-02-01 / 2026-02-28')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['2026-02-01 / 2026-02-28'])
  })

  it('parses complete ISO ranges when the date pattern and range delimiter both contain dashes', () => {
    const wrapper = mount(Ui5DateRangeSelection, { props: { modelValue: '2026-10-19-2026-10-24' } })
    const api = wrapper.vm as unknown as { getDateValue: () => Date | null, getSecondDateValue: () => Date | null }
    expect(api.getDateValue()).toEqual(new Date(2026, 9, 19))
    expect(api.getSecondDateValue()).toEqual(new Date(2026, 9, 24))
  })

  it('uses the locale range delimiter when the delimiter property is empty', () => {
    const wrapper = mount(Ui5DateRangeSelection, { props: { delimiter: '', locale: 'en-US', dateValue: new Date(2026, 9, 19), secondDateValue: new Date(2026, 9, 24) } })
    const api = wrapper.vm as unknown as { getDelimiter: () => string, getValue: () => string }
    expect(api.getDelimiter()).toBe('')
    // CLDR 1.153 en intervalFormatFallback '{0}\u2009–\u2009{1}', joined with plain spaces like DateRangeSelection#_formatValue.
    expect(api.getValue()).toBe('Oct 19, 2026 \u2009\u2013\u2009 Oct 24, 2026')
  })

  it('renders a single range field with the localized date range accessible name', () => {
    const wrapper = mount(Ui5DateRangeSelection, { props: { locale: 'en-US', modelValue: '2026-10-19 - 2026-10-24' } })
    const input = wrapper.get('input')
    expect(wrapper.findAllComponents(Ui5DatePicker)).toHaveLength(0)
    expect(input.attributes('aria-roledescription')).toBe('Date Range Input')
    expect(input.element.value).toContain('Oct 19, 2026')
    expect(input.element.value).toContain('Oct 24, 2026')
  })

  it('preserves consumer classes and inline style overrides on the field root', () => {
    const wrapper = mount(Ui5DateRangeSelection, {
      attrs: {
        class: 'w-80 rounded-none text-right',
        style: { color: 'rgb(255, 0, 0)', borderRadius: '0px' },
      },
    })
    const root = wrapper.get('.sapMInputBase')
    expect(root.classes()).toEqual(expect.arrayContaining(['w-80', 'rounded-none', 'text-right']))
    expect(root.attributes('style')).toContain('color: rgb(255, 0, 0)')
    expect(root.attributes('style')).toContain('border-radius: 0px')
    wrapper.unmount()
  })

  it('opens and dismisses the inherited value-state message on field focus', async () => {
    const wrapper = mount(Ui5DateRangeSelection, {
      attachTo: document.body,
      props: { valueState: 'Warning', valueStateText: 'Review this date range.' },
    })
    const input = wrapper.get('input')
    await input.trigger('focus')
    await nextTick()

    const message = document.body.querySelector('.sapMValueStateMessageWarning')
    expect(message?.textContent).toContain('Review this date range.')
    expect(input.attributes('aria-describedby')).toContain('message-sr')

    await input.trigger('blur')
    await nextTick()
    expect(document.body.querySelector('.sapMValueStateMessageWarning')).toBeNull()
    wrapper.unmount()
  })

  it('supports dateValue and secondDateValue APIs with deprecated aliases', () => {
    const wrapper = mount(Ui5DateRangeSelection, { props: { locale: 'en-US', dateValue: new Date(2026, 9, 19), secondDateValue: new Date(2026, 9, 24) } })
    const api = wrapper.vm as unknown as Ui5DateRangeSelectionPublicApi
    expect(api.getDateValue()).toEqual(new Date(2026, 9, 19))
    expect(api.getSecondDateValue()).toEqual(new Date(2026, 9, 24))
    expect(api.getFrom()).toEqual(new Date(2026, 9, 19))
    expect(api.getTo()).toEqual(new Date(2026, 9, 24))
    api.setSecondDateValue(new Date(2026, 9, 26))
    expect(wrapper.emitted('update:secondDateValue')?.at(-1)?.[0]).toEqual(new Date(2026, 9, 26))
    expect(api.getValue()).toBe('Oct 19, 2026 - Oct 26, 2026')
    expect(api.getEndDate()).toBe('2026-10-26')
  })

  it('parses localized medium date ranges typed into the field', async () => {
    const wrapper = mount(Ui5DateRangeSelection, { props: { locale: 'en-US', modelValue: '2026-10-19 - 2026-10-24' } })
    const api = wrapper.vm as unknown as Ui5DateRangeSelectionPublicApi
    const changeParameters: unknown[][] = []
    const inputParameters: unknown[][] = []
    const liveChangeParameters: unknown[][] = []
    api.attachChange(event => changeParameters.push([
      event.getParameter('valid'),
      event.getParameter('from'),
      event.getParameter('to'),
    ]))
    api.attachInput(event => inputParameters.push([event.getParameter('value')]))
    api.attachLiveChange(event => liveChangeParameters.push([
      event.getParameter('value'),
      event.getParameter('previousValue'),
    ]))
    const input = wrapper.get('input')
    input.element.value = 'Oct 20, 2026 - Oct 25, 2026'
    await input.trigger('input')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect((wrapper.vm as unknown as { getDateValue: () => Date | null }).getDateValue()).toEqual(new Date(2026, 9, 19))
    await input.trigger('change')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['Oct 20, 2026 - Oct 25, 2026'])
    expect(wrapper.emitted('update:dateValue')?.at(-1)?.[0]).toEqual(new Date(2026, 9, 20))
    const selectedEnd = wrapper.emitted('update:secondDateValue')?.at(-1)?.[0] as Date
    expect(selectedEnd.getFullYear()).toBe(2026)
    expect(selectedEnd.getMonth()).toBe(9)
    expect(selectedEnd.getDate()).toBe(25)
    expect(selectedEnd.getHours()).toBe(23)
    expect(selectedEnd.getMilliseconds()).toBe(999)
    expect(changeParameters).toEqual([[true, new Date(2026, 9, 20), selectedEnd]])
    expect(inputParameters).toEqual([['Oct 20, 2026 - Oct 25, 2026']])
    expect(liveChangeParameters).toEqual([['Oct 20, 2026 - Oct 25, 2026', 'Oct 19, 2026 - Oct 24, 2026']])
  })

  it('keeps invalid typed values visible and reports them as invalid', async () => {
    const wrapper = mount(Ui5DateRangeSelection, { props: { modelValue: '2026-10-19 - 2026-10-24' } })
    const input = wrapper.get('input')
    await input.setValue('Oct 40, 2026 - Oct 45, 2026')
    expect(input.element.value).toBe('Oct 40, 2026 - Oct 45, 2026')
    expect((wrapper.vm as unknown as { isValidValue: () => boolean }).isValidValue()).toBe(false)
    expect(wrapper.emitted('change')?.at(-1)?.[1]).toBe(false)
    const api = wrapper.vm as unknown as { setValue: (value: string) => unknown }
    api.setValue('invalid value')
    await nextTick()
    expect(input.element.value).toBe('invalid value')
  })

  it('updates the value when controlled date properties change', async () => {
    const wrapper = mount(Ui5DateRangeSelection, { props: { locale: 'en-US', dateValue: new Date(2026, 9, 19), secondDateValue: new Date(2026, 9, 24) } })
    await wrapper.setProps({ dateValue: new Date(2026, 9, 20), secondDateValue: new Date(2026, 9, 25) })
    const api = wrapper.vm as unknown as { getValue: () => string, getDateValue: () => Date | null, getSecondDateValue: () => Date | null }
    expect(api.getValue()).toBe('Oct 20, 2026 - Oct 25, 2026')
    expect(api.getDateValue()).toEqual(new Date(2026, 9, 20))
    expect(api.getSecondDateValue()).toEqual(new Date(2026, 9, 25))
  })

  it('uses DateInterval binding parse and format methods', async () => {
    const wrapper = mount(Ui5DateRangeSelection)
    const formatDate = (date: Date) => `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`
    const intervalType = {
      getName: () => 'sap.ui.model.type.DateInterval',
      parseValue: (value: string) => value.split(' to ').map((value) => {
        const [year, month, day] = value.split('-').map(Number)
        return new Date(Date.UTC(year!, month! - 1, day!))
      }),
      formatValue: (value: unknown) => {
        const [start, end] = value as [Date, Date | null]
        return `${formatDate(start)} to ${end ? formatDate(end) : ''}`
      },
      oFormatOptions: { UTC: true },
    }
    const api = wrapper.vm as unknown as { bindProperty: (name: string, info: { value: string, type: typeof intervalType }) => unknown, getDateValue: () => Date | null, getSecondDateValue: () => Date | null }
    api.bindProperty('value', { value: '2026-10-19 to 2026-10-24', type: intervalType })
    expect(api.getDateValue()).toEqual(new Date(2026, 9, 19))
    expect(api.getSecondDateValue()).toEqual(new Date(2026, 9, 24))
    await nextTick()
    expect(wrapper.get('input').element.value).toBe('2026-10-19 to 2026-10-24')
  })

  it('selects a calendar range only after confirming when the footer is enabled', async () => {
    const wrapper = mount(Ui5DateRangeSelection, { props: { showFooter: true } })
    const api = wrapper.vm as unknown as Ui5DateRangeSelectionPublicApi
    const changeParameters: unknown[][] = []
    api.attachChange(event => changeParameters.push([
      event.getParameter('valid'),
      event.getParameter('from'),
      event.getParameter('to'),
    ]))
    await wrapper.get('.ui5-date-range-selection-trigger').trigger('click')
    const calendar = wrapper.findComponent(Ui5Calendar)
    expect(calendar.exists()).toBe(true)
    calendar.vm.$emit('update:selectedDates', [{ startDate: new Date(2026, 9, 19), endDate: new Date(2026, 9, 24) }])
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    await nextTick()
    const confirm = document.body.querySelector<HTMLButtonElement>('.ui5-vue-date-range-selection-popup .sapMBtnEmphasized')
    expect(confirm).not.toBeNull()
    confirm?.click()
    await nextTick()
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['Oct 19, 2026 - Oct 24, 2026'])
    expect(changeParameters).toEqual([[true, new Date(2026, 9, 19), new Date(2026, 9, 24, 23, 59, 59, 999)]])
    wrapper.unmount()
  })

  it('commits a range from two calendar clicks and closes the popover', async () => {
    const wrapper = mount(Ui5DateRangeSelection, {
      attachTo: document.body,
      props: {
        locale: 'en-US',
        dateValue: new Date(2026, 9, 19),
        secondDateValue: new Date(2026, 9, 24),
      },
    })
    const api = wrapper.vm as unknown as Ui5DateRangeSelectionPublicApi

    await wrapper.get('.ui5-date-range-selection-trigger').trigger('click')
    const start = document.body.querySelector<HTMLElement>('.ui5-vue-date-range-selection-popup [data-date="2026-10-20"]')
    expect(start).not.toBeNull()
    start!.click()
    await nextTick()

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(document.body.querySelector('.ui5-vue-date-range-selection-popup')).not.toBeNull()

    const end = document.body.querySelector<HTMLElement>('.ui5-vue-date-range-selection-popup [data-date="2026-10-25"]')
    expect(end).not.toBeNull()
    end!.click()
    await nextTick()

    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['Oct 20, 2026 - Oct 25, 2026'])
    expect(api.getDateValue()).toEqual(new Date(2026, 9, 20))
    expect(api.getSecondDateValue()).toEqual(new Date(2026, 9, 25, 23, 59, 59, 999))
    expect(document.body.querySelector('.ui5-vue-date-range-selection-popup')).toBeNull()
    expect(document.activeElement).toBe(wrapper.get('input').element)
    wrapper.unmount()
  })

  it('selects month ranges when the display format omits the day', async () => {
    const wrapper = mount(Ui5DateRangeSelection, {
      props: {
        displayFormat: 'MMM yyyy',
        dateValue: new Date(2026, 9, 19),
        secondDateValue: new Date(2026, 11, 24),
      },
    })
    await wrapper.get('input').trigger('keydown', { key: 'ArrowDown', altKey: true })
    const calendar = wrapper.findComponent(Ui5Calendar)
    expect(calendar.find('.sapUiCalMonthPicker').exists()).toBe(true)
    await calendar.get('.sapUiCalMonthPicker [data-picker-value="1"]').trigger('click')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    await calendar.get('.sapUiCalMonthPicker [data-picker-value="4"]').trigger('click')
    const api = wrapper.vm as unknown as Ui5DateRangeSelectionPublicApi
    expect(api.getDateValue()).toEqual(new Date(2026, 1, 1))
    expect(api.getSecondDateValue()).toEqual(new Date(2026, 4, 31, 23, 59, 59, 999))
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['Feb 2026 - May 2026'])
    wrapper.unmount()
  })

  it('selects year ranges when the display format only includes the year', async () => {
    const wrapper = mount(Ui5DateRangeSelection, {
      props: {
        displayFormat: 'yyyy',
        dateValue: new Date(2026, 9, 19),
        secondDateValue: new Date(2026, 11, 24),
      },
    })
    await wrapper.get('input').trigger('keydown', { key: 'ArrowDown', altKey: true })
    const calendar = wrapper.findComponent(Ui5Calendar)
    const yearPicker = '.sapUiCalYearPicker[aria-roledescription="Year Picker"]'
    expect(calendar.find(yearPicker).exists()).toBe(true)
    await calendar.get(`${yearPicker} [data-picker-value="2024"]`).trigger('click')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    await calendar.get(`${yearPicker} [data-picker-value="2028"]`).trigger('click')
    const api = wrapper.vm as unknown as Ui5DateRangeSelectionPublicApi
    expect(api.getDateValue()).toEqual(new Date(2024, 0, 1))
    expect(api.getSecondDateValue()).toEqual(new Date(2028, 11, 31, 23, 59, 59, 999))
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['2024 - 2028'])
    wrapper.unmount()
  })

  it('parses custom LDML patterns with quoted text and localized month names', async () => {
    const wrapper = mount(Ui5DateRangeSelection, {
      props: {
        displayFormat: 'd MMMM \'of\' yyyy',
        locale: 'en-US',
        dateValue: new Date(2026, 9, 19),
        secondDateValue: new Date(2026, 9, 24),
      },
    })
    const api = wrapper.vm as unknown as Ui5DateRangeSelectionPublicApi
    expect(wrapper.get('input').element.value).toBe('19 October of 2026 - 24 October of 2026')

    const input = wrapper.get('input')
    input.element.value = '20 October of 2026 - 25 October of 2026'
    await input.trigger('change')

    expect(api.isValidValue()).toBe(true)
    expect(api.getDateValue()).toEqual(new Date(2026, 9, 20))
    expect(api.getSecondDateValue()).toEqual(new Date(2026, 9, 25, 23, 59, 59, 999))
    wrapper.unmount()
  })

  it('parses Japanese calendar year and era fields in the localized date style', async () => {
    const wrapper = mount(Ui5DateRangeSelection, {
      props: {
        displayFormat: 'medium',
        displayFormatType: 'Japanese',
        locale: 'en-US',
        dateValue: new Date(2026, 9, 19),
        secondDateValue: new Date(2026, 9, 24),
      },
    })
    const api = wrapper.vm as unknown as Ui5DateRangeSelectionPublicApi
    const displayedRange = wrapper.get('input').element.value
    const changedRange = displayedRange.replace('19', '20').replace('24', '25')

    const input = wrapper.get('input')
    input.element.value = changedRange
    await input.trigger('change')

    expect(api.isValidValue()).toBe(true)
    expect(api.getDateValue()).toEqual(new Date(2026, 9, 20))
    expect(api.getSecondDateValue()).toEqual(new Date(2026, 9, 25, 23, 59, 59, 999))
    wrapper.unmount()
  })

  it('formats and parses custom patterns using the selected calendar system', async () => {
    const wrapper = mount(Ui5DateRangeSelection, {
      props: {
        displayFormat: 'd MMMM yyyy',
        displayFormatType: 'Islamic',
        locale: 'en-US',
        dateValue: new Date(2026, 2, 20),
        secondDateValue: new Date(2026, 2, 21),
      },
    })
    const api = wrapper.vm as unknown as Ui5DateRangeSelectionPublicApi
    expect(wrapper.get('input').element.value).toBe('1 Shawwal 1447 - 2 Shawwal 1447')

    const input = wrapper.get('input')
    input.element.value = '3 Shawwal 1447 - 4 Shawwal 1447'
    await input.trigger('change')

    expect(api.isValidValue()).toBe(true)
    expect(api.getDateValue()).toEqual(new Date(2026, 2, 22))
    expect(api.getSecondDateValue()).toEqual(new Date(2026, 2, 23, 23, 59, 59, 999))
    wrapper.unmount()
  })

  it('inherits DatePicker metadata and exposes range properties', () => {
    expect(ui5DateRangeSelectionMetadata.getName()).toBe('sap.m.DateRangeSelection')
    expect(ui5DateRangeSelectionMetadata.getParent()?.getName()).toBe('sap.m.DatePicker')
    expect(ui5DateRangeSelectionMetadata.getProperty('delimiter')?.defaultValue).toBe('-')
    expect(ui5DateRangeSelectionMetadata.getProperty('secondDateValue')).toBeDefined()
    expect(ui5DateRangeSelectionMetadata.getProperty('from')?.deprecated).toBe(true)
  })

  it('splits typed values like sap.m.DateRangeSelection#_parseValue', () => {
    expect(splitUi5DateRangeValue('Oct 20, 2026 \u2013 Oct 25, 2026', '-')).toEqual(['Oct 20, 2026', 'Oct 25, 2026'])
    expect(splitUi5DateRangeValue('Oct 20, 2026 \u2014 Oct 25, 2026', '-')).toEqual(['Oct 20, 2026', 'Oct 25, 2026'])
    expect(splitUi5DateRangeValue('20.10.2026 25.10.2026', '-')).toEqual(['20.10.2026', '25.10.2026'])
    expect(splitUi5DateRangeValue('20-10-2026 - 25-10-2026', '-').map(part => part.trim())).toEqual(['20-10-2026', '25-10-2026'])
    expect(splitUi5DateRangeValue(' - Oct 20, 2026 - ', '-')).toEqual(['Oct 20, 2026'])
    expect(splitUi5DateRangeValue('a/b/c', '/')).toEqual(['a/b/c'])
    expect(getUi5LocaleDateRangeDelimiter('en-US')).toBe('\u2009\u2013\u2009')
  })

  it('accepts dash variants, patterns containing the delimiter and an empty locale delimiter', async () => {
    const wrapper = mount(Ui5DateRangeSelection, { props: { locale: 'en-US', modelValue: '' } })
    await wrapper.get('input').setValue('Oct 20, 2026 \u2013 Oct 25, 2026')
    expect(wrapper.emitted('update:secondDateValue')?.at(-1)?.[0]).toEqual(new Date(2026, 9, 25, 23, 59, 59, 999))
    const patterned = mount(Ui5DateRangeSelection, { props: { locale: 'en-US', displayFormat: 'dd-MM-yyyy' } })
    await patterned.get('input').setValue('25-10-2026 - 20-10-2026')
    expect(patterned.emitted('update:dateValue')?.at(-1)?.[0]).toEqual(new Date(2026, 9, 20))
    expect(patterned.emitted('update:secondDateValue')?.at(-1)?.[0]).toEqual(new Date(2026, 9, 25, 23, 59, 59, 999))
    const locale = mount(Ui5DateRangeSelection, { props: { locale: 'en-US', delimiter: '', dateValue: new Date(2026, 9, 19), secondDateValue: new Date(2026, 9, 24) } })
    expect(locale.get('input').element.value).toBe('Oct 19, 2026 \u2009\u2013\u2009 Oct 24, 2026')
    expect((locale.vm as any).getDelimiter()).toBe('')
  })

  it('maps every inherited property getter to its SAP metadata default', () => {
    const wrapper = mount(Ui5DateRangeSelection)
    const api = wrapper.vm as unknown as Record<string, unknown>
    const toGetter = (name: string) => `get${name[0]!.toUpperCase()}${name.slice(1)}`
    for (const [name, defaultValue] of Object.entries(ui5DateRangeSelectionMetadata.getPropertyDefaults())) {
      const getter = api[toGetter(name)]
      expect(typeof getter, name).toBe('function')
      expect((getter as () => unknown)(), name).toEqual(defaultValue)
    }

    expect((api.getSpecialDates as () => unknown[])()).toEqual([])
    expect((api.getAriaLabelledBy as () => unknown[])()).toEqual([])
    expect((api.getAriaDescribedBy as () => unknown[])()).toEqual([])
    wrapper.unmount()
  })

  it('preserves special-date aggregation and association APIs', () => {
    const wrapper = mount(Ui5DateRangeSelection)
    const api = wrapper.vm as unknown as Ui5DateRangeSelectionPublicApi
    const first: Ui5CalendarDateTypeRange = { startDate: new Date(2026, 9, 19), endDate: new Date(2026, 9, 20), type: 'Type01' }
    const second: Ui5CalendarDateTypeRange = { startDate: new Date(2026, 9, 24), endDate: new Date(2026, 9, 25), type: 'Type02' }

    api.addSpecialDate(first).insertSpecialDate(second, 0)
    expect(api.getSpecialDates()).toEqual([second, first])
    expect(api.indexOfSpecialDate(first)).toBe(1)
    expect(api.removeSpecialDate(0)).toBe(second)
    expect(api.removeAllSpecialDates()).toEqual([first])
    expect(api.getSpecialDates()).toEqual([])

    api.setLegend({ getId: () => 'calendar-legend' })
    api.addAriaLabelledBy('range-label').addAriaDescribedBy({ getId: () => 'range-description' })
    expect(api.getLegend()).toBe('calendar-legend')
    expect(api.getAriaLabelledBy()).toEqual(['range-label'])
    expect(api.getAriaDescribedBy()).toEqual(['range-description'])
    expect(api.removeAriaLabelledBy('range-label')).toBe('range-label')
    expect(api.removeAllAriaDescribedBy()).toEqual(['range-description'])
    wrapper.unmount()
  })

  it('exposes inherited DatePicker APIs and applies inherited property setters', async () => {
    const wrapper = mount(Ui5DateRangeSelection, {
      props: {
        locale: 'en-US',
        displayFormat: 'MMM d, y',
        dateValue: new Date(2026, 9, 19),
        secondDateValue: new Date(2026, 9, 24),
      },
    })
    const api = wrapper.vm as unknown as Ui5DateRangeSelectionPublicApi
    const exposed = wrapper.vm as unknown as Record<string, unknown>
    for (const method of ui5DateRangeSelectionMetadata.getAllPublicMethods())
      expect(typeof exposed[method], method).toBe('function')

    expect(api.getSecondaryCalendarType()).toBeNull()
    expect(api.getValueState()).toBe('None')
    expect(() => api.setValueState('Invalid' as never)).toThrow(TypeError)
    expect(() => api.setDisplayFormatType('Islamic-Civil' as never)).toThrow(TypeError)
    expect(() => api.setCalendarWeekNumbering('US' as never)).toThrow(TypeError)
    expect(api.getDisplayFormat()).toBe('MMM d, y')
    api.setDisplayFormat('yyyy-MM')
    expect(api.getValue()).toBe('2026-10 - 2026-10')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['2026-10 - 2026-10'])

    const minDate = new Date(2026, 9, 1)
    api.setMinDate(minDate)
    expect(api.getMinDate()).toEqual(minDate)
    api.setDateValue(new Date(2026, 9, 19))
    expect(wrapper.emitted('update:dateValue')).toBeUndefined()
    api.setShowCurrentDateButton(true)
    api.setWidth('24rem')
    await nextTick()
    expect(wrapper.get('.sapMInputBase').attributes('style')).toContain('width: 24rem')
    expect(api.getShowCurrentDateButton()).toBe(true)
    wrapper.unmount()
  })

  it('accepts each DatePicker enum set through the inherited property APIs', () => {
    const wrapper = mount(Ui5DateRangeSelection)
    const api = wrapper.vm as unknown as Record<string, unknown>
    const enumCases = [
      ['busyIndicatorSize', 'Small'],
      ['valueState', 'Information'],
      ['textAlign', 'Center'],
      ['textDirection', 'RTL'],
      ['displayFormatType', 'Japanese'],
      ['calendarWeekNumbering', 'ISO_8601'],
      ['secondaryCalendarType', 'Islamic'],
    ] as const

    for (const [name, value] of enumCases) {
      const suffix = `${name[0]!.toUpperCase()}${name.slice(1)}`
      const setter = api[`set${suffix}`]
      const getter = api[`get${suffix}`]
      expect(typeof setter, name).toBe('function')
      expect(typeof getter, name).toBe('function')
      const setProperty = setter as (next: string) => unknown
      setProperty(value)
      expect((getter as () => unknown)(), name).toBe(value)
    }

    wrapper.unmount()
  })

  it('retains the unsupported valueFormat API and matches OpenUI5 warning behavior', () => {
    const wrapper = mount(Ui5DateRangeSelection)
    const api = wrapper.vm as unknown as Ui5DateRangeSelectionPublicApi
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(api.setValueFormat('yyyyMMdd')).toHaveProperty('getValueFormat')
    expect(api.getValueFormat()).toBe('yyyyMMdd')
    expect(warning).toHaveBeenCalledWith('Property valueFormat is not supported in sap.m.DateRangeSelection control.')
    warning.mockRestore()
    wrapper.unmount()
  })

  it('changes the delimiter property without rewriting the existing value', () => {
    const wrapper = mount(Ui5DateRangeSelection, {
      props: {
        dateValue: new Date(2026, 9, 19),
        secondDateValue: new Date(2026, 9, 24),
      },
    })
    const api = wrapper.vm as unknown as Ui5DateRangeSelectionPublicApi
    const originalValue = api.getValue()
    api.setDelimiter('/')
    expect(api.getDelimiter()).toBe('/')
    expect(api.getValue()).toBe(originalValue)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    wrapper.unmount()
  })

  it('opens the range calendar by keyboard and restores focus when dismissed', async () => {
    const wrapper = mount(Ui5DateRangeSelection, { attachTo: document.body })
    const api = wrapper.vm as unknown as Ui5DateRangeSelectionPublicApi
    const managedEvents: string[] = []
    api.attachOpen(() => managedEvents.push('open'))
    api.attachAfterValueHelpOpen(() => managedEvents.push('afterOpen'))
    api.attachNavigate(event => managedEvents.push(`navigate:${String(event.getParameter('afterPopupOpened'))}`))
    api.attachClose(() => managedEvents.push('close'))
    api.attachAfterValueHelpClose(() => managedEvents.push('afterClose'))
    const input = wrapper.get('input')
    await input.trigger('keydown', { key: 'ArrowDown', altKey: true })
    await nextTick()
    expect(document.body.querySelector('.ui5-vue-date-range-selection-popup')).not.toBeNull()
    const popup = document.body.querySelector<HTMLElement>('.ui5-vue-date-range-selection-popup')!
    popup.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await nextTick()
    expect(document.body.querySelector('.ui5-vue-date-range-selection-popup')).toBeNull()
    expect(document.activeElement).toBe(input.element)
    expect(managedEvents).toEqual(['open', 'afterOpen', 'navigate:true', 'close', 'afterClose'])
    wrapper.unmount()
  })

  it('selects a range by keyboard and restores focus to the input', async () => {
    const wrapper = mount(Ui5DateRangeSelection, {
      attachTo: document.body,
      props: {
        locale: 'en-US',
        dateValue: new Date(2026, 9, 19),
        secondDateValue: new Date(2026, 9, 24),
      },
    })
    const input = wrapper.get('input')
    await input.trigger('keydown', { key: 'F4' })
    await nextTick()
    await nextTick()
    expect(document.activeElement?.getAttribute('data-date')).toBe('2026-10-19')

    const pressCalendarKey = async (key: string) => {
      document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
      await nextTick()
      await nextTick()
    }
    await pressCalendarKey('ArrowRight')
    await pressCalendarKey('Enter')
    expect(document.activeElement?.getAttribute('data-date')).toBe('2026-10-20')
    expect(input.element.value).toBe('Oct 19, 2026 - Oct 24, 2026')

    await pressCalendarKey('ArrowRight')
    await pressCalendarKey('Enter')
    expect(input.element.value).toBe('Oct 20, 2026 - Oct 21, 2026')
    expect(document.body.querySelector('.ui5-vue-date-range-selection-popup')).toBeNull()
    expect(document.activeElement).toBe(input.element)
    wrapper.unmount()
  })

  it('focuses the first selected day when opening the range calendar', async () => {
    const wrapper = mount(Ui5DateRangeSelection, {
      attachTo: document.body,
      props: {
        dateValue: new Date(2026, 9, 19),
        secondDateValue: new Date(2026, 9, 24),
      },
    })

    await wrapper.get('input').trigger('click')
    await nextTick()
    await nextTick()

    expect(document.activeElement?.getAttribute('data-date')).toBe('2026-10-19')
    wrapper.unmount()
  })
})
