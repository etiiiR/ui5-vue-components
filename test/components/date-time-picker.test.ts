import type { Ui5DateTimePickerPublicApi } from '../../packages/ui5-vue/src/ui5DateTimePicker'
import { provideUi5Models } from '@ui5-vue/core/ui5ModelContext'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, shallowRef } from 'vue'
import Ui5DateTimePicker from '../../packages/ui5-vue/src/Ui5DateTimePicker.vue'
import { ui5DateTimePickerMetadata } from '../../packages/ui5-vue/src/ui5DateTimePickerMetadata'

const isoValueFormat = 'yyyy-MM-dd\'T\'HH:mm:ss'

describe('dateTimePicker', () => {
  it('renders as one DatePicker input with the DateTimePicker icon and accessible popup contract', () => {
    const wrapper = mount(Ui5DateTimePicker, {
      props: {
        id: 'meeting',
        modelValue: '2026-10-19T14:30:00',
        valueFormat: isoValueFormat,
        locale: 'en-US',
      },
    })

    expect(wrapper.findAll('input')).toHaveLength(1)
    expect(wrapper.get('#meeting').classes()).toContain('sapMDTP')
    expect(wrapper.get('#meeting-inner').attributes('aria-haspopup')).toBe('dialog')
    expect(wrapper.get('.ui5-datepicker-trigger .sapUiIcon').attributes('data-sap-ui-icon-content')).toBe('\uE22A')
    expect((wrapper.get('#meeting-inner').element as HTMLInputElement).value).toBe('Oct 19, 2026, 2:30:00 PM')
  })

  it('uses the medium date-time format when no value format is supplied', () => {
    const wrapper = mount(Ui5DateTimePicker, {
      props: {
        id: 'default-format',
        modelValue: 'Oct 19, 2026, 2:30:00 PM',
        locale: 'en-US',
      },
    })

    expect((wrapper.get('#default-format-inner').element as HTMLInputElement).value).toBe('Oct 19, 2026, 2:30:00 PM')
  })

  it('preserves the bound timestamp and reformats its wall time when a timezone changes', async () => {
    let boundValue: unknown = '2026-10-19T16:30:00 Europe/Berlin'
    const type = {
      getName: () => 'sap.ui.model.odata.type.DateTimeWithTimezone',
      getFormatOptions: () => ({ pattern: isoValueFormat, showTimezone: true }),
      formatValue: vi.fn(),
      parseValue: vi.fn(),
      validateValue: vi.fn(),
    }
    const binding = {
      aValues: [boundValue, 'Europe/Berlin'],
      getType: () => type,
      getValue: () => boundValue,
      setValue: vi.fn((value: unknown) => { boundValue = value }),
      attachChange: vi.fn(),
      detachChange: vi.fn(),
      destroy: vi.fn(),
    }
    const model = { bindProperty: vi.fn(() => binding) }
    const apiRef = shallowRef<Ui5DateTimePickerPublicApi>()
    const Host = defineComponent({
      setup() {
        provideUi5Models({ state: model })
        return () => h(Ui5DateTimePicker, {
          id: 'bound-timezone',
          ref: apiRef,
          locale: 'en-US',
          valueFormat: isoValueFormat,
        })
      },
    })
    const wrapper = mount(Host)
    const api = apiRef.value!

    api.bindProperty('value', { model: 'state', path: '/Timestamp', type: type as never })
    await nextTick()

    expect(api.getDateValue()?.toISOString()).toBe('2026-10-19T14:30:00.000Z')
    expect((wrapper.get('#bound-timezone-inner').element as HTMLInputElement).value).toBe('Oct 19, 2026, 4:30:00 PM')

    api.setTimezone('America/New_York')
    await nextTick()

    expect(api.getValue()).toBe('2026-10-19T10:30:00 America/New_York')
    expect(boundValue).toBe('2026-10-19T10:30:00 America/New_York')
    expect((wrapper.get('#bound-timezone-inner').element as HTMLInputElement).value).toBe('Oct 19, 2026, 10:30:00 AM')
    expect(api.getDateValue()?.toISOString()).toBe('2026-10-19T14:30:00.000Z')
    wrapper.unmount()
  })

  it('uses the timezone from a typed dateValue binding', async () => {
    const boundDate = new Date('2026-10-19T14:30:00.000Z')
    const type = {
      getName: () => 'sap.ui.model.odata.type.DateTimeWithTimezone',
      getFormatOptions: () => ({ pattern: isoValueFormat, showTimezone: true }),
      formatValue: vi.fn(),
      parseValue: vi.fn(),
      validateValue: vi.fn(),
    }
    const binding = {
      aValues: [boundDate, 'Europe/Berlin'],
      getType: () => type,
      getValue: () => boundDate,
      setValue: vi.fn(),
      attachChange: vi.fn(),
      detachChange: vi.fn(),
      destroy: vi.fn(),
    }
    const model = { bindProperty: vi.fn(() => binding) }
    const apiRef = shallowRef<Ui5DateTimePickerPublicApi>()
    const Host = defineComponent({
      setup() {
        provideUi5Models({ state: model })
        return () => h(Ui5DateTimePicker, {
          id: 'bound-date-value-timezone',
          ref: apiRef,
          locale: 'en-US',
          valueFormat: isoValueFormat,
        })
      },
    })
    const wrapper = mount(Host)
    const api = apiRef.value!

    api.bindProperty('dateValue', { model: 'state', path: '/Timestamp', type: type as never })
    await nextTick()

    expect(api.getValue()).toBe('2026-10-19T16:30:00 Europe/Berlin')
    expect((wrapper.get('#bound-date-value-timezone-inner').element as HTMLInputElement).value).toBe('Oct 19, 2026, 4:30:00 PM')
    expect(api.getDateValue()?.toISOString()).toBe(boundDate.toISOString())
    wrapper.unmount()
  })

  it('opens one calendar and clock popup, then commits an edited time with the selected date', async () => {
    const onUpdate = vi.fn()
    const wrapper = mount(Ui5DateTimePicker, {
      attachTo: document.body,
      props: {
        'id': 'meeting',
        'modelValue': '2026-10-19T14:30:00',
        'valueFormat': isoValueFormat,
        'locale': 'en-US',
        'onUpdate:modelValue': onUpdate,
      },
    })

    await wrapper.get('.ui5-datepicker-trigger').trigger('click')
    const popup = document.body.querySelector('#meeting-calendar')
    expect(popup?.classList.contains('sapMDateTimePopup')).toBe(true)
    expect(popup?.querySelector('.sapMDateTimePopupCont')).not.toBeNull()
    expect(popup?.querySelector('.sapUiCal')).not.toBeNull()
    expect(popup?.querySelector('.sapMTPCClocks')).not.toBeNull()
    expect(popup?.querySelector('.sapMTPClock.sapMTPCFadeIn')).not.toBeNull()

    const hour = popup?.querySelector('#meeting-Clocks-button-hour')
    expect(hour).not.toBeNull()
    hour?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }))
    await wrapper.vm.$nextTick()

    const setButton = [...(popup?.querySelectorAll('button') ?? [])].find(button => button.textContent?.trim() === 'OK')
    expect(setButton).toBeDefined()
    setButton?.click()
    await wrapper.vm.$nextTick()

    expect(onUpdate).toHaveBeenCalledWith('2026-10-19T15:30:00')
    wrapper.unmount()
  })

  it('shows the timezone label, describes it, and opens its translated label popover', async () => {
    const wrapper = mount(Ui5DateTimePicker, {
      attachTo: document.body,
      props: {
        id: 'meeting',
        modelValue: '2026-10-19T14:30:00',
        valueFormat: isoValueFormat,
        locale: 'en-US',
        showTimezone: true,
        timezone: 'Europe/Berlin',
      },
    })

    expect(wrapper.get('#meeting').classes()).toContain('sapMDTPWithTimezone')
    expect(wrapper.get('#meeting-timezoneID').text()).toContain('Central European')
    expect(wrapper.get('#meeting-inner').attributes('aria-describedby')).toContain('meeting-timezoneID')
    expect(wrapper.get('.sapMInputBaseContentWrapper').find('#meeting-timezoneLabel').exists()).toBe(true)

    await wrapper.get('#meeting-timezoneLabel').trigger('click')
    const popover = document.body.querySelector('#meeting-timezonePopover')
    expect(popover?.textContent).toContain('Central European')
    expect(popover?.classList.contains('sapMResponsivePopover')).toBe(true)
    expect(popover?.querySelector('button')).toBeNull()
    popover?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await wrapper.vm.$nextTick()
    expect(document.body.querySelector('#meeting-timezonePopover')).toBeNull()
    wrapper.unmount()
  })

  it('uses a full-screen timezone dialog with an OK button on phone devices', async () => {
    const originalUserAgent = Object.getOwnPropertyDescriptor(navigator, 'userAgent')
    const originalPlatform = Object.getOwnPropertyDescriptor(navigator, 'platform')
    const originalMaxTouchPoints = Object.getOwnPropertyDescriptor(navigator, 'maxTouchPoints')
    Object.defineProperty(navigator, 'userAgent', { configurable: true, value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' })
    Object.defineProperty(navigator, 'platform', { configurable: true, value: 'iPhone' })
    Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, value: 5 })

    const wrapper = mount(Ui5DateTimePicker, {
      attachTo: document.body,
      props: {
        id: 'phone-meeting',
        modelValue: '2026-10-19T14:30:00',
        valueFormat: isoValueFormat,
        locale: 'en-US',
        showTimezone: true,
        timezone: 'Europe/Berlin',
      },
    })

    try {
      await wrapper.get('#phone-meeting-timezoneLabel').trigger('click')
      const popup = document.body.querySelector('#phone-meeting-timezonePopover')
      expect(popup?.classList.contains('sapMDialog')).toBe(true)
      expect(document.body.querySelector('.ui5-vue-datepicker-timezone-backdrop')).not.toBeNull()
      const closeButton = popup?.querySelector('button') as HTMLButtonElement
      expect(closeButton.textContent).toBe('OK')
      expect(document.activeElement).toBe(closeButton)
      closeButton.click()
      await wrapper.vm.$nextTick()
      expect(document.body.querySelector('#phone-meeting-timezonePopover')).toBeNull()
      expect(document.activeElement).toBe(wrapper.get('#phone-meeting-timezoneLabel').element)
    }
    finally {
      wrapper.unmount()
      for (const [key, descriptor] of [['userAgent', originalUserAgent], ['platform', originalPlatform], ['maxTouchPoints', originalMaxTouchPoints]] as const) {
        if (descriptor)
          Object.defineProperty(navigator, key, descriptor)
        else
          Reflect.deleteProperty(navigator, key)
      }
    }
  })

  it('keeps timezone properties unset until they are configured', () => {
    const wrapper = mount(Ui5DateTimePicker, {
      props: {
        id: 'meeting',
        modelValue: '2026-10-19T14:30:00',
        valueFormat: isoValueFormat,
        locale: 'en-US',
      },
    })
    const api = wrapper.vm.$.parent?.exposed as Ui5DateTimePickerPublicApi

    expect(api.getShowTimezone()).toBeUndefined()
    expect(api.getTimezone()).toBeUndefined()
    wrapper.unmount()
  })

  it('switches between date and time inputs in high-zoom mode', async () => {
    const originalWidth = window.innerWidth
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 280 })
    const wrapper = mount(Ui5DateTimePicker, {
      attachTo: document.body,
      props: {
        id: 'zoom-meeting',
        modelValue: '2026-10-19T14:30:00',
        valueFormat: isoValueFormat,
        locale: 'en-US',
      },
    })

    try {
      await wrapper.get('#zoom-meeting-inner').trigger('click')
      const popup = document.body.querySelector('#zoom-meeting-calendar')
      expect(popup?.querySelector('.sapMDPHZInputs')).not.toBeNull()
      expect(popup?.querySelector('.sapMDTPTimeZoomInputs')).not.toBeNull()
      expect((popup?.querySelector('.sapMDTPTimeZoomInputs') as HTMLElement).style.display).toBe('none')

      const timeTab = popup?.querySelector('#zoom-meeting-Switch-Clk-button') as HTMLElement
      expect(timeTab).not.toBeNull()
      timeTab.click()
      await wrapper.vm.$nextTick()

      expect((popup?.querySelector('.sapMDPHZInputs') as HTMLElement).style.display).toBe('none')
      expect((popup?.querySelector('.sapMDTPTimeZoomInputs') as HTMLElement).style.display).not.toBe('none')
    }
    finally {
      wrapper.unmount()
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth })
    }
  })

  it('forwards the inherited API and exposes DateTimePicker-specific methods', () => {
    const onMinutesStep = vi.fn()
    const onTimezone = vi.fn()
    const wrapper = mount(Ui5DateTimePicker, {
      props: {
        'id': 'meeting',
        'modelValue': '2026-10-19T14:30:00',
        'valueFormat': isoValueFormat,
        'locale': 'en-US',
        'minutesStep': 5,
        'secondsStep': 10,
        'showCurrentTimeButton': true,
        'timezone': 'Europe/Berlin',
        'onUpdate:minutesStep': onMinutesStep,
        'onUpdate:timezone': onTimezone,
      },
    })
    const api = wrapper.vm.$.parent?.exposed as Ui5DateTimePickerPublicApi

    expect(api.getMetadata().getName()).toBe('sap.m.DateTimePicker')
    expect(api.getIconSrc()).toBe('sap-icon://date-time')
    expect(api.getId()).toBe('meeting')
    expect(api.getMinutesStep()).toBe(5)
    expect(api.getSecondsStep()).toBe(10)
    expect(api.getShowCurrentTimeButton()).toBe(true)
    expect(api.getTimezone()).toBe('Europe/Berlin')
    expect(api.getShowTimezone()).toBeUndefined()
    expect(api.getValue()).toBe('2026-10-19T14:30:00')
    expect(api.getShowFooter()).toBe(false)
    expect(api.setShowFooter(true)).toBe(api)
    expect(api.getShowFooter()).toBe(false)

    api.setMinutesStep(15)
    api.setTimezone('America/New_York')
    expect(api.getMinutesStep()).toBe(15)
    expect(api.getTimezone()).toBe('America/New_York')
    expect(onMinutesStep).toHaveBeenCalledWith(15)
    expect(onTimezone).toHaveBeenCalledWith('America/New_York')
  })

  it('inherits DatePicker metadata and adds the 1.153.0 DateTimePicker properties', () => {
    expect(ui5DateTimePickerMetadata.getName()).toBe('sap.m.DateTimePicker')
    expect(ui5DateTimePickerMetadata.getParent()?.getName()).toBe('sap.m.DatePicker')
    expect(ui5DateTimePickerMetadata.getProperty('minutesStep')?.defaultValue).toBe(1)
    expect(ui5DateTimePickerMetadata.getProperty('secondsStep')?.defaultValue).toBe(1)
    expect(ui5DateTimePickerMetadata.getProperty('showCurrentTimeButton')?.defaultValue).toBe(false)
    expect(ui5DateTimePickerMetadata.getProperty('showTimezone')?.defaultValue).toBeUndefined()
    expect(ui5DateTimePickerMetadata.getProperty('timezone')?.defaultValue).toBeUndefined()
    expect(ui5DateTimePickerMetadata.getProperty('timezone')).toBeDefined()
    expect(ui5DateTimePickerMetadata.getProperty('minDate')).toBeDefined()
  })
})
