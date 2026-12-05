import type { Ui5DynamicDateRangePublicApi } from '../../packages/ui5-vue/src/ui5DynamicDateRange'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import Ui5DynamicDateRange from '../../packages/ui5-vue/src/Ui5DynamicDateRange.vue'
import { ui5DynamicDateRangeToDates } from '../../packages/ui5-vue/src/ui5DynamicDateRangeDates'
import { ui5DynamicDateRangeMetadata } from '../../packages/ui5-vue/src/ui5DynamicDateRangeMetadata'

const options = [
  { key: 'TODAY', text: 'Today', group: 'Relative' },
  { key: 'YESTERDAY', text: 'Yesterday', group: 'Relative' },
  { key: 'DATERANGE', text: 'Date range', group: 'Specific' },
]

const mounted: Array<{ unmount: () => void }> = []
function mountControl(props: Record<string, unknown> = {}) {
  const wrapper = mount(Ui5DynamicDateRange, { attachTo: document.body, props: { id: 'ddr', options, ...props } })
  mounted.push(wrapper)
  return { wrapper, api: wrapper.vm as unknown as Ui5DynamicDateRangePublicApi }
}
async function openPopover(api: Ui5DynamicDateRangePublicApi) {
  api.open()
  await flushPromises()
}
const optionTitles = () => [...document.querySelectorAll('#ddr-optionsList li.sapMLIB:not(.sapMGHLI)')].map(item => item.querySelector('[id$="-titleText"]')?.textContent?.trim())

afterEach(() => {
  mounted.splice(0).forEach(wrapper => wrapper.unmount())
  document.body.innerHTML = ''
})

describe('sap.m.DynamicDateRange', () => {
  it('renders the DynamicDateRangeInput with the check-availability value help and opens the -RP options popover', async () => {
    const { wrapper, api } = mountControl({ standardOptions: ['TODAY', 'DATE', 'LASTDAYS', 'LASTWEEKS'] })
    expect(api.getMetadata()).toBe(ui5DynamicDateRangeMetadata)
    expect(api.isA(['sap.m.DynamicDateRange', 'sap.ui.core.Control'])).toBe(true)
    expect(wrapper.get('#ddr').classes()).toContain('sapMDynamicDateRange')
    await flushPromises()
    expect(wrapper.find('#ddr-input').exists()).toBe(true)
    expect(document.getElementById('ddr-input-vhi')).not.toBeNull()
    // DynamicDateRangeInputRenderer#getAccessibilityState: listbox popup, DDR role description, no aria-expanded
    const inner = document.getElementById('ddr-input-inner')!
    const ariaState = () => ['aria-haspopup', 'aria-roledescription', 'aria-expanded', 'aria-controls'].map(name => inner.getAttribute(name))
    expect(ariaState()).toEqual(['listbox', 'Dynamic Date Input', null, null])
    document.getElementById('ddr-input-vhi')!.click()
    await flushPromises()
    expect(ariaState()).toEqual(['listbox', 'Dynamic Date Input', null, null])
    const popover = document.getElementById('ddr-RP-popover')!
    expect(popover.classList).toContain('sapMDDRPopover')
    expect(popover.classList).toContain('sapMDDRAutoSize')
    // Group headers (DDR_OPTIONS_GROUP_n or custom group names), one merged "Last X" entry for LASTDAYS/LASTWEEKS.
    expect([...popover.querySelectorAll('.sapMGHLI')].map(item => item.textContent?.trim())).toEqual(['Single Dates', 'Date Ranges', 'Relative', 'Specific'])
    expect(optionTitles()).toEqual(['Date', 'Last X Days / Weeks', 'Today', 'Yesterday', 'Date range'])
    expect(document.getElementById('ddr-option-TODAY')?.classList).toContain('sapMLIBTypeActive')
    expect(document.getElementById('ddr-option-DATE')?.classList).toContain('sapMLIBTypeNavigation')
  })

  it('applies fixed options directly and emits the structured value and change event', async () => {
    const { wrapper, api } = mountControl()
    await openPopover(api)
    document.getElementById('ddr-option-TODAY')!.click()
    await flushPromises()
    expect(api.getValue()).toEqual({ operator: 'TODAY', values: [] })
    expect(wrapper.emitted('update:value')?.[0]).toEqual([{ operator: 'TODAY', values: [] }])
    expect(wrapper.emitted('change')?.[0]?.[0]).toMatchObject({ parameters: { valid: true, value: { operator: 'TODAY', values: [] } } })
    expect((wrapper.get('#ddr-input input').element as HTMLInputElement).value).toBe('Today')
    expect(document.getElementById('ddr-RP-popover')).toBeNull()
  })

  it('navigates to the value help page for date options, shows the selected dates and applies them', async () => {
    const { wrapper, api } = mountControl({ options: [], standardOptions: ['DATE', 'LASTDAYS'] })
    await openPopover(api)
    document.getElementById('ddr-option-LASTDAYS')!.click()
    await flushPromises()
    const page = document.getElementById('ddr-valueHelpPage')!
    expect(page.classList).toContain('sapMDynamicDateRangePopover')
    expect(page.textContent).toContain('Value for X:')
    expect(document.getElementById('ddr-datesLabel')?.textContent).toContain('Selected:')
    document.getElementById('ddr-apply')!.click()
    await flushPromises()
    expect(api.getValue()).toEqual({ operator: 'LASTDAYS', values: [1] })
    expect((wrapper.get('#ddr-input input').element as HTMLInputElement).value).toMatch(/^Last 1 Day/)

    await openPopover(api)
    document.getElementById('ddr-option-DATE')!.click()
    await flushPromises()
    expect(document.getElementById('ddr-calendar')).not.toBeNull()
    expect(document.getElementById('ddr-datesLabel')?.textContent).toBe('Choose Dates')
    expect(document.getElementById('ddr-apply')?.hasAttribute('disabled') || document.getElementById('ddr-apply')?.classList.contains('sapMBtnDisabled')).toBe(true)
  })

  it('supports programmatic value updates, option lookup and standard option insertion', async () => {
    const { api } = mountControl({ standardOptions: ['TODAY'] })
    api.setValue({ operator: 'DATERANGE', values: ['2026-10-01', '2026-10-20'] })
    expect(api.getValue()).toEqual({ operator: 'DATERANGE', values: ['2026-10-01', '2026-10-20'] })
    expect(api.getOption('TODAY')).toMatchObject({ key: 'TODAY', text: 'Today' })
    expect(api.getOption('NOT_AN_OPTION')).toBeNull()
    api.addStandardOption('NEXTDAYS')
    await openPopover(api)
    expect(optionTitles().some(title => title?.startsWith('Next X Days'))).toBe(true)
  })

  it('clears the value from an emptied input and reports unknown text as a PARSEERROR value', async () => {
    const { wrapper, api } = mountControl({ value: { operator: 'TODAY', values: [] } })
    const input = wrapper.get('#ddr-input input')
    await input.setValue('')
    await input.trigger('change')
    expect(api.getValue()).toBeNull()
    expect(wrapper.emitted('change')?.at(-1)?.[0]).toMatchObject({ parameters: { value: null, valid: true } })
    await input.setValue('nonsense')
    await input.trigger('change')
    expect(api.getValue()).toEqual({ operator: 'PARSEERROR', values: [expect.any(String), 'nonsense'] })
    expect(wrapper.emitted('change')?.at(-1)?.[0]).toMatchObject({ parameters: { valid: false } })
    await input.setValue('yesterday')
    await input.trigger('change')
    expect(api.getValue()).toEqual({ operator: 'YESTERDAY', values: [] })
  })

  it('does not open while disabled and hides the input in hidden-input mode', async () => {
    const disabled = mountControl({ enabled: false })
    disabled.api.open()
    await flushPromises()
    expect(document.getElementById('ddr-RP-popover')).toBeNull()
    disabled.wrapper.unmount()
    const hidden = mountControl({ hideInput: true })
    expect(hidden.wrapper.get('#ddr').classes()).toContain('sapMDDRHiddenInput')
    hidden.api.open()
    await flushPromises()
    expect(document.getElementById('ddr-RP-popover')).toBeNull()
  })

  it('maps Date values back from the current option value', () => {
    const date = new Date('2026-10-20T00:00:00Z')
    const { api } = mountControl({ value: { operator: 'DATE', values: [date] } })
    expect(api.getDomRef()).not.toBeNull()
    expect(api.getValue()?.values).toEqual([date])
    expect(api.toDates()[0]?.getDate()).toBe(date.getDate())
  })

  it('computes the UniversalDateUtils ranges of relative options', () => {
    const [start, end] = ui5DynamicDateRangeToDates({ operator: 'LASTDAYS', values: [3] }, 1)
    const today = new Date()
    expect(Math.round((today.setHours(0, 0, 0, 0) - start!.getTime()) / 86400000)).toBe(3)
    expect(end!.getHours()).toBe(23)
    const [quarterStart] = ui5DynamicDateRangeToDates({ operator: 'QUARTER2', values: [] }, 1)
    expect(quarterStart!.getMonth()).toBe(3)
  })

  it('uses a DynamicDateFormat-like formatter for the displayed value', async () => {
    const { wrapper, api } = mountControl({ value: { operator: 'TODAY', values: [] } })
    expect(api.getFormatter()).toBeNull()
    const formatter = { format: (value: { operator: string }) => `custom ${value.operator}` }
    expect(api.setFormatter(formatter).getFormatter()).toBe(formatter)
    await wrapper.vm.$nextTick()
    expect((wrapper.get('#ddr-input input').element as HTMLInputElement).value).toBe('custom TODAY')
    expect(ui5DynamicDateRangeMetadata.getAllPublicMethods().filter(method => typeof (api as unknown as Record<string, unknown>)[method] !== 'function')).toEqual([])
  })

  it('uses a MonthPicker for SPECIFICMONTH and a month-mode Calendar (CustomMonthPicker) for SPECIFICMONTHINYEAR', async () => {
    const { api } = mountControl({ options: [], standardOptions: ['SPECIFICMONTH', 'SPECIFICMONTHINYEAR'] })
    await openPopover(api)
    document.getElementById('ddr-option-SPECIFICMONTH')!.click()
    await flushPromises()
    const picker = document.getElementById('ddr-month')!
    expect(picker.classList).toContain('sapUiCalMonthPicker')
    expect(picker.querySelectorAll('[role="row"]')).toHaveLength(4)
    document.getElementById('ddr-month-m2')!.click()
    await flushPromises()
    expect(document.getElementById('ddr-month-m2')!.classList).toContain('sapUiCalItemSel')
    document.getElementById('ddr-apply')!.click()
    await flushPromises()
    expect(api.getValue()).toEqual({ operator: 'SPECIFICMONTH', values: [2] })

    api.setValue({ operator: 'SPECIFICMONTHINYEAR', values: [4, 2025] })
    await openPopover(api)
    document.getElementById('ddr-option-SPECIFICMONTHINYEAR')!.click()
    await flushPromises()
    const calendar = document.getElementById('ddr-month')!
    expect(calendar.classList).toContain('sapUiCal')
    expect(calendar.querySelector('.sapUiCalMonthPicker .sapUiCalItemSel')?.getAttribute('data-picker-value')).toBe('4')
    calendar.querySelector<HTMLElement>('.sapUiCalMonthPicker [data-picker-value="7"]')!.click()
    await flushPromises()
    document.getElementById('ddr-apply')!.click()
    await flushPromises()
    expect(api.getValue()).toEqual({ operator: 'SPECIFICMONTHINYEAR', values: [7, 2025] })
  })

  it('suggests matching fixed options and int options for a typed number with their dates, and applies a picked suggestion (DynamicDateRange#_handleSuggest)', async () => {
    // A date containing the typed digit ("Nov 30") must not make "Today" match: suggestions match the text without dates.
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 10, 30, 12))
    onTestFinished(() => {
      vi.useRealTimers()
    })
    const { wrapper, api } = mountControl({ options: [], standardOptions: ['TODAY', 'YESTERDAY', 'LASTDAYS', 'LASTWEEKS'] })
    await flushPromises()
    const input = wrapper.get('#ddr-input input')
    ;(input.element as HTMLInputElement).value = 'yes'
    await input.trigger('input')
    await new Promise(resolve => setTimeout(resolve, 350))
    await flushPromises()
    let options = [...document.querySelectorAll<HTMLElement>('.ui5-input-suggestions [role="option"]')]
    // Like _addSuggestionItem: the option text without the bracketed dates of the input, then the dates.
    expect(options.map(option => option.textContent)).toEqual(['Single Dates', expect.stringMatching(/^Yesterday(?! \()/)])
    expect(options[1]!.textContent).toContain(new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(Date.now() - 864e5)))

    ;(input.element as HTMLInputElement).value = '3'
    await input.trigger('input')
    await new Promise(resolve => setTimeout(resolve, 350))
    await flushPromises()
    options = [...document.querySelectorAll<HTMLElement>('.ui5-input-suggestions [role="option"]')]
    expect(options.map(option => option.textContent)).toEqual(['Date Ranges', expect.stringContaining('Last 3 Days'), expect.stringContaining('Last 3 Weeks')])
    options[2]!.click()
    await flushPromises()
    expect(api.getValue()).toEqual({ operator: 'LASTWEEKS', values: [3] })
    expect(wrapper.emitted('change')?.at(-1)?.[0]).toMatchObject({ parameters: { value: { operator: 'LASTWEEKS', values: [3] }, valid: true } })
  })
})
