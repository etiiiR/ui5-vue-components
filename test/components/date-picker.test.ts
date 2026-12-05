import type { Ui5ModelBindingContext } from '@ui5-vue/core/ui5ModelContext'
import type { Ui5DatePickerManagedEvent, Ui5DatePickerPublicApi } from '../../packages/ui5-vue/src/ui5DatePicker'
import type { Ui5SelectPublicApi } from '../../packages/ui5-vue/src/ui5Select'
import { createJsonDateType } from '@ui5-vue/core/models/jsonDateTypes'
import { createJsonModel } from '@ui5-vue/core/models/jsonModel'
import { provideUi5Models } from '@ui5-vue/core/ui5ModelContext'
import { createODataV2PropertyType, createODataV4PropertyType } from '@ui5-vue/odata'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, reactive } from 'vue'
import Ui5CalendarLegend from '../../packages/ui5-vue/src/Ui5CalendarLegend.vue'
import { Ui5CustomData } from '../../packages/ui5-vue/src/ui5CustomData'
import Ui5DatePicker from '../../packages/ui5-vue/src/Ui5DatePicker.vue'
import { getUi5DatePickerFooterLabels } from '../../packages/ui5-vue/src/ui5DatePickerMessages'
import Ui5Select from '../../packages/ui5-vue/src/Ui5Select.vue'

describe('date picker', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    document.body.querySelectorAll('.ui5-vue-datepicker-popup').forEach(element => element.remove())
    document.body.querySelectorAll('.ui5-vue-datepicker-phone-backdrop').forEach(element => element.remove())
  })

  it('switches to labeled high-zoom date fields and confirms the drafted date', async () => {
    const originalInnerWidth = window.innerWidth
    const originalVisualViewport = Object.getOwnPropertyDescriptor(window, 'visualViewport')
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 300 })
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: undefined })
    const wrapper = mount(Ui5DatePicker, {
      props: { id: 'high-zoom-date-picker', locale: 'en-US', modelValue: '2026-01-15', minDate: '2026-01-11', maxDate: '2026-01-20' },
    })

    try {
      expect(wrapper.find('.ui5-datepicker-trigger').exists()).toBe(false)
      await wrapper.get('input').trigger('click')
      expect(document.querySelectorAll('.sapMDPHZRow')).toHaveLength(3)
      expect(document.querySelector('#high-zoom-date-picker-hz-year-label')?.textContent).toBe('Year')
      expect(document.querySelector('#high-zoom-date-picker-hz-month-label')?.textContent).toBe('Month')
      expect(document.querySelector('#high-zoom-date-picker-hz-day-label')?.textContent).toBe('Day')
      for (const part of ['year', 'month', 'day']) {
        const label = document.querySelector(`#high-zoom-date-picker-hz-${part}-label`)
        expect(label?.classList.contains('sapMLabelShowColon')).toBe(true)
        const labelTarget = part === 'year' ? 'inner' : 'hiddenInput'
        expect(label?.getAttribute('for')).toBe(`high-zoom-date-picker-hz-${part}-${labelTarget}`)
      }
      expect(document.querySelector('.ui5-vue-datepicker-footer .sapMBtn')).not.toBeNull()
      document.querySelector<HTMLElement>('#high-zoom-date-picker-hz-year .sapMInputBaseIconContainer .sapMInputBaseIcon')?.click()
      await nextTick()
      const yearGrid = document.querySelector('.sapMDPHZYearPicker')
      expect(yearGrid?.getAttribute('role')).toBe('grid')
      expect(yearGrid?.getAttribute('aria-readonly')).toBe('true')
      expect(yearGrid?.getAttribute('aria-roledescription')).toBeTruthy()
      expect(document.querySelectorAll('.sapMDPHZYearPicker [role="row"]')).toHaveLength(4)
      expect(document.querySelectorAll('.sapMDPHZYearPicker [role="gridcell"]')).toHaveLength(8)
      const focusedYear = document.querySelector<HTMLElement>('.sapMDPHZYearPicker [data-sap-year-start="20260101"]')
      expect(focusedYear?.classList.contains('sapUiCalItemSel')).toBe(false)
      expect(focusedYear?.getAttribute('aria-selected')).toBe('false')
      expect(focusedYear?.tabIndex).toBe(0)
      expect(document.activeElement).toBe(focusedYear)
      expect(document.querySelector('.sapUiCalHeadNext')?.hasAttribute('disabled')).toBe(true)
      expect(document.querySelector('#high-zoom-date-picker-hz-year')).not.toBeNull()

      const selectors = wrapper.findAllComponents(Ui5Select)
      const dayPicker = selectors[1]!.vm as unknown as Ui5SelectPublicApi
      dayPicker.setSelectedKey('2026-01-10')
      await nextTick()
      expect(dayPicker.getValueState()).toBe('Error')
      dayPicker.setSelectedKey('2026-01-11')
      await nextTick()
      expect(dayPicker.getValueState()).toBe('None')
      document.querySelector<HTMLElement>('.ui5-vue-datepicker-footer .sapMBtn')?.click()
      await nextTick()
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['2026-01-11'])
      expect(document.querySelector('.ui5-vue-datepicker-popup .sapUiCalMonthView')).toBeNull()

      Object.defineProperty(window, 'innerWidth', { configurable: true, value: 500 })
      window.dispatchEvent(new Event('resize'))
      await nextTick()
      expect(wrapper.find('.ui5-datepicker-trigger').exists()).toBe(true)
    }
    finally {
      wrapper.unmount()
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalInnerWidth })
      if (originalVisualViewport)
        Object.defineProperty(window, 'visualViewport', originalVisualViewport)
      else
        Reflect.deleteProperty(window, 'visualViewport')
    }
  })

  it('reports OpenUI5 date input accessibility information', () => {
    const wrapper = mount(Ui5DatePicker, {
      props: { modelValue: '2026-01-10', locale: 'en-US', required: true },
    })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi

    expect(api.getAccessibilityInfo()).toEqual({
      role: 'textbox',
      type: 'Date Input',
      description: 'Jan 10, 2026   Required',
      focusable: true,
      enabled: true,
      editable: true,
    })
    expect(wrapper.get('input').attributes('aria-roledescription')).toBe('Date Input')
    expect(api.getMetadata().getAllPublicMethods()).toContain('getAccessibilityInfo')

    wrapper.unmount()
  })

  it('uses the pinned DatePicker appointment-2 value-help icon', () => {
    const wrapper = mount(Ui5DatePicker)

    expect(wrapper.get('.ui5-datepicker-trigger .sapUiIcon').attributes('data-sap-ui-icon-content')).toBe('\uE0AE')

    wrapper.unmount()
  })

  it('tracks the remaining inherited API methods against SAP metadata', () => {
    const wrapper = mount(Ui5DatePicker)
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi
    const missing = api.getMetadata().getAllPublicMethods().filter(name => typeof (api as unknown as Record<string, unknown>)[name] !== 'function')
    expect(missing).toHaveLength(0)
    wrapper.unmount()
  })

  it('exposes inherited generic aggregation and association APIs', () => {
    const wrapper = mount(Ui5DatePicker)
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi
    let parent: unknown = null
    const dependent = {
      getId: () => 'generic-picker-dependent',
      getParent: () => parent,
      setParent(value: unknown) {
        parent = value
        return this
      },
    }

    expect(api.getAggregation('dependents')).toBeNull()
    expect(api.getAggregation('dependents', [])).toEqual([])
    expect(api.addAggregation('dependents', dependent).getAggregation('dependents')).toEqual([dependent])
    expect((parent as Ui5DatePickerPublicApi).getId()).toBe(api.getId())
    expect(api.indexOfAggregation('dependents', dependent)).toBe(0)
    expect(api.removeAggregation('dependents', dependent.getId())).toBe(dependent)
    expect(parent).toBeNull()

    expect(api.getAssociation('ariaLabelledBy')).toBeNull()
    expect(api.addAssociation('ariaLabelledBy', 'picker-label').getAssociation('ariaLabelledBy')).toEqual(['picker-label'])
    expect(api.removeAllAssociation('ariaLabelledBy')).toEqual(['picker-label'])
    expect(api.setAssociation('legend', 'picker-legend').getAssociation('legend')).toBe('picker-legend')
    expect(() => api.setAggregation('dependents', [])).toThrow(/wrong cardinality/)
    expect(() => api.addAggregation('layoutData', dependent)).toThrow(/wrong cardinality/)
    wrapper.unmount()
  })

  it('implements inherited Element and InputBase interaction helpers', () => {
    const wrapper = mount(Ui5DatePicker, { attachTo: document.body })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi

    expect(api.getInterface().getId()).toBe(api.getId())
    expect(api.getOriginInfo('value')).toBeNull()
    expect(api.isFocusable()).toBe(true)
    expect(api.allowTextSelection(false).getId()).toBe(api.getId())
    const selection = new Event('selectstart', { bubbles: true, cancelable: true })
    api.getDomRef()?.dispatchEvent(selection)
    expect(selection.defaultPrevented).toBe(true)
    expect(api.allowTextSelection(true).getId()).toBe(api.getId())
    const allowedSelection = new Event('selectstart', { bubbles: true, cancelable: true })
    api.getDomRef()?.dispatchEvent(allowedSelection)
    expect(allowedSelection.defaultPrevented).toBe(false)
    expect(api.setPreferUserInteraction(true)).toBeUndefined()
    expect(api.setEnabled(false).isFocusable()).toBe(false)
    wrapper.unmount()
  })

  it('implements inherited settings, browser event and event delegate APIs', async () => {
    const wrapper = mount(Ui5DatePicker, { attachTo: document.body })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi
    const receiver = { name: 'browser listener', clicks: 0, before: 0, after: 0 }
    const browserHandler = function (this: typeof receiver) {
      this.clicks++
    }
    const delegate = {
      onBeforeRendering(this: typeof receiver) { this.before++ },
      onAfterRendering(this: typeof receiver) { this.after++ },
    }

    expect(api.prop('required')).toBe(false)
    expect(api.prop('notAProperty')).toBeUndefined()
    expect(api.applySettings({ required: true, placeholder: 'Delivery date' }).prop('required')).toBe(true)
    expect(api.prop('placeholder')).toBe('Delivery date')
    api.attachBrowserEvent('click', browserHandler, receiver).addEventDelegate(delegate, receiver)
    api.getDomRef()?.dispatchEvent(new Event('click', { bubbles: true }))
    expect(receiver.clicks).toBe(1)
    api.setEnabled(false)
    await nextTick()
    expect(receiver.before).toBeGreaterThan(0)
    expect(receiver.after).toBeGreaterThan(0)
    api.detachBrowserEvent('click', browserHandler, receiver).removeEventDelegate(delegate)
    api.getDomRef()?.dispatchEvent(new Event('click', { bubbles: true }))
    const afterRemoval = { ...receiver }
    api.setEnabled(true)
    await nextTick()
    expect(receiver.clicks).toBe(afterRemoval.clicks)
    expect(receiver.before).toBe(afterRemoval.before)
    expect(receiver.after).toBe(afterRemoval.after)
    wrapper.unmount()
  })

  it('destroys the control and owned resources through the inherited lifecycle API', async () => {
    const wrapper = mount(Ui5DatePicker, { attachTo: document.body })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi
    let stateDuringChildDestroy: [boolean, boolean] | undefined
    const child = {
      destroyed: false,
      destroy() {
        this.destroyed = true
        stateDuringChildDestroy = [api.isDestroyStarted(), api.isDestroyed()]
      },
    }
    api.setLayoutData(child)

    expect(api.isDestroyed()).toBe(false)
    expect(api.isDestroyStarted()).toBe(false)
    api.destroy()
    expect(stateDuringChildDestroy).toEqual([true, false])
    await nextTick()
    expect(api.isDestroyed()).toBe(true)
    expect(api.getDomRef()).toBeNull()
    expect(child.destroyed).toBe(true)
    expect(document.getElementById(api.getId())).toBeNull()
    api.destroy()
    wrapper.unmount()
  })

  it('inherits, overrides, masks and restores named models and binding contexts', () => {
    const inheritedModel = { name: 'inherited' }
    const inheritedContext = { getPath: () => '/orders/0' }
    const Fixture = defineComponent({
      setup() {
        const context = provideUi5Models({ orders: inheritedModel })
        context.setBindingContext(inheritedContext, 'orders')
        return () => h(Ui5DatePicker)
      },
    })
    const wrapper = mount(Fixture)
    const api = wrapper.getComponent(Ui5DatePicker).vm as unknown as Ui5DatePickerPublicApi
    const localModel = { name: 'local' }
    const localContext = { getPath: () => '/local' }
    let changeEvents = 0
    api.attachEvent('modelContextChange', () => changeEvents++)

    expect(api.getModel('orders')).toBe(inheritedModel)
    expect(api.hasModel('orders')).toBe(true)
    expect(api.hasModel()).toBe(true)
    expect(api.getOwnModels().size).toBe(0)
    expect(api.getBindingContext('orders')).toBe(inheritedContext)
    expect(api.setModel(localModel, 'orders').getModel('orders')).toBe(localModel)
    expect(api.getOwnModels().get('orders')).toBe(localModel)
    expect(api.setModel(undefined, 'orders').getModel('orders')).toBe(inheritedModel)
    expect(api.setBindingContext(null, 'orders').getBindingContext('orders')).toBeNull()
    expect(api.setBindingContext(undefined, 'orders').getBindingContext('orders')).toBe(inheritedContext)
    expect(api.setBindingContext(localContext, 'orders').getBindingContext('orders')).toBe(localContext)
    expect(changeEvents).toBe(5)
    expect(() => api.getModel('')).toThrow(TypeError)
    expect(() => api.setModel('invalid' as never)).toThrow(TypeError)
    wrapper.unmount()
  })

  it('binds object, context and element APIs through the named UI5 model', () => {
    const inheritedContext = { getPath: () => '/orders' }
    let destroyCount = 0
    const model = {
      bindContext(path: string, _parameters?: Record<string, unknown>, parent?: Ui5ModelBindingContext) {
        const context = {
          getPath: () => path.startsWith('/') ? path : `${parent?.getPath() ?? ''}/${path}`,
          getObject: (property?: string) => property === 'id' ? 42 : { id: 42 },
        }
        return {
          getBoundContext: () => context,
          attachChange: () => undefined,
          detachChange: () => undefined,
          destroy: () => destroyCount++,
        }
      },
    }
    const Fixture = defineComponent({
      setup() {
        const context = provideUi5Models({ orders: model })
        context.setBindingContext(inheritedContext, 'orders')
        return () => h(Ui5DatePicker)
      },
    })
    const wrapper = mount(Fixture)
    const api = wrapper.getComponent(Ui5DatePicker).vm as unknown as Ui5DatePickerPublicApi
    api.bindObject({ path: 'items/0', model: 'orders' })

    expect(api.getBindingContext('orders')?.getPath()).toBe('/orders/items/0')
    expect((api.getObjectBinding('orders')?.getBoundContext?.() as { getObject?: (path: string) => unknown } | null | undefined)?.getObject?.('id')).toBe(42)
    expect(api.getObjectBinding('orders')).toBe(api.getElementBinding('orders'))
    api.bindElement({ path: '/orders/1', model: 'orders' })
    expect(api.getBindingContext('orders')?.getPath()).toBe('/orders/1')
    api.unbindContext('orders')
    expect(api.getBindingContext('orders')).toBe(inheritedContext)
    expect(api.getElementBinding('orders')).toBeUndefined()
    expect(destroyCount).toBe(2)
    wrapper.unmount()
  })

  it('binds DatePicker properties and value to named models with two-way updates', async () => {
    const state = reactive({ value: '2026-04-15', required: false })
    const listeners = new Set<() => void>()
    const model = {
      getProperty(path: string) { return state[path.slice(1) as keyof typeof state] },
      setProperty(path: string, value: unknown) {
        state[path.slice(1) as keyof typeof state] = value as never
        for (const listener of listeners)
          listener()
      },
      bindProperty(path: string) {
        const property = path.slice(1) as keyof typeof state
        return {
          getPath: () => path,
          getValue: () => state[property],
          setValue: (value: unknown) => model.setProperty(path, value),
          getBindingMode: () => 'TwoWay' as const,
          attachChange: (listener: () => void) => listeners.add(listener),
          detachChange: (listener: () => void) => listeners.delete(listener),
        }
      },
    }
    const Fixture = defineComponent({
      setup() {
        provideUi5Models({ dates: model })
        return () => h(Ui5DatePicker)
      },
    })
    const wrapper = mount(Fixture)
    const api = wrapper.getComponent(Ui5DatePicker).vm as unknown as Ui5DatePickerPublicApi
    api.bindValue({ path: '/value', model: 'dates' })

    expect(api.getValue()).toBe('2026-04-15')
    expect(api.getBinding('value')?.getPath?.()).toBe('/value')
    expect(api.isBound('value')).toBe(true)
    expect(api.isBound()).toBe(false)
    api.setValue('2026-04-18')
    expect(state.value).toBe('2026-04-18')

    api.unbindValue()
    expect(api.getValue()).toBe('')
    expect(api.isBound('value')).toBe(false)
    api.bindProperty('required', { path: '/required', model: 'dates' })
    expect(api.getRequired()).toBe(false)
    api.setRequired(true)
    expect(state.required).toBe(true)
    api.unbindProperty('required')
    expect(api.isBound()).toBe(false)
    expect(() => api.bindProperty('notAProperty', '/value')).toThrow(/does not exist/)
    wrapper.unmount()
  })

  it.each([
    ['OData V4 Edm.Date', createODataV4PropertyType('Edm.Date', { locale: 'de-DE', pattern: 'dd.MM.yyyy' }), '2026-04-15'],
    ['OData V2 date-only Edm.DateTime', createODataV2PropertyType('Edm.DateTime', { locale: 'de-DE', pattern: 'dd.MM.yyyy' }, { displayFormat: 'Date' }), new Date(Date.UTC(2026, 3, 15))],
  ])('formats and parses a typed %s binding like DateTimeField', async (label, type, initialValue) => {
    const model = createJsonModel({ deliveryDate: initialValue })
    const Fixture = defineComponent({
      setup() {
        provideUi5Models({ dates: model })
        return () => h(Ui5DatePicker, { locale: 'en-US', displayFormat: 'MM/dd/yyyy' })
      },
    })
    const wrapper = mount(Fixture)
    const picker = wrapper.getComponent(Ui5DatePicker)
    const api = picker.vm as unknown as Ui5DatePickerPublicApi
    api.bindValue({ path: '/deliveryDate', model: 'dates', type })
    await nextTick()

    expect(api.getValue()).toBe('15.04.2026')
    expect(api.getDateValue()?.getDate()).toBe(15)
    expect((picker.get('input').element as HTMLInputElement).value).toBe('15.04.2026')

    api.setDateValue(new Date(2026, 3, 20))
    await nextTick()
    await Promise.resolve()
    await nextTick()
    const updatedValue = model.getProperty('/deliveryDate')
    if (label.startsWith('OData V2')) {
      expect(updatedValue).toBeInstanceOf(Date)
      expect((updatedValue as Date).getUTCDate()).toBe(20)
    }
    else {
      expect(updatedValue).toBe('2026-04-20')
    }
    expect(api.getValue()).toBe('20.04.2026')

    await picker.get('input').setValue('21.04.2026')
    await picker.get('input').trigger('blur')
    await nextTick()
    await Promise.resolve()
    const typedValue = model.getProperty('/deliveryDate')
    if (label.startsWith('OData V2')) {
      expect(typedValue).toBeInstanceOf(Date)
      expect((typedValue as Date).getUTCDate()).toBe(21)
    }
    else {
      expect(typedValue).toBe('2026-04-21')
    }
    expect(api.getValue()).toBe('21.04.2026')
    wrapper.unmount()
  })

  it.each([
    ['English fixed day', 'en-US', 'yyyy-MM-dd', 'tomorrow', [2026, 3, 16]],
    ['German relative quantity', 'de-DE', 'dd.MM.yyyy', 'in 2 Tagen', [2026, 3, 17]],
    ['German special relative day', 'de-DE', 'dd.MM.yyyy', 'vorgestern', [2026, 3, 13]],
  ])('parses pinned OpenUI5 relative date input: %s', async (_label, locale, displayFormat, typedValue, expectedDate) => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 3, 15, 10, 30))
    const wrapper = mount(Ui5DatePicker, { props: { locale, displayFormat } })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi

    await wrapper.get('input').setValue(typedValue)
    await wrapper.get('input').trigger('blur')
    await nextTick()

    expect(api.isValidValue()).toBe(true)
    const dateValue = api.getDateValue()
    expect(dateValue && [dateValue.getFullYear(), dateValue.getMonth(), dateValue.getDate()]).toEqual(expectedDate)
    wrapper.unmount()
  })

  it.each([
    ['JSON Date source pattern', createJsonDateType({ locale: 'en-US', source: { pattern: 'yyyy/MM/dd' }, pattern: 'dd.MM.yyyy' }), '2026/04/15', '2026/04/20', '2026/04/21'],
    ['JSON Date timestamp source', createJsonDateType({ locale: 'en-US', UTC: true, source: { pattern: 'timestamp', UTC: true }, pattern: 'dd.MM.yyyy' }), Date.UTC(2026, 3, 15), Date.UTC(2026, 3, 20), Date.UTC(2026, 3, 21)],
  ])('formats and parses a %s binding like DateTimeField', async (_label, type, initialValue, selectedValue, typedValue) => {
    const model = createJsonModel({ deliveryDate: initialValue })
    const Fixture = defineComponent({
      setup() {
        provideUi5Models({ dates: model })
        return () => h(Ui5DatePicker, { locale: 'en-US', displayFormat: 'MM/dd/yyyy' })
      },
    })
    const wrapper = mount(Fixture)
    const picker = wrapper.getComponent(Ui5DatePicker)
    const api = picker.vm as unknown as Ui5DatePickerPublicApi
    api.bindValue({ path: '/deliveryDate', model: 'dates', type })
    await nextTick()

    expect(api.getValue()).toBe('15.04.2026')
    expect(api.getDateValue()?.getDate()).toBe(15)
    expect((picker.get('input').element as HTMLInputElement).value).toBe('15.04.2026')

    api.setDateValue(new Date(2026, 3, 20))
    await nextTick()
    await Promise.resolve()
    await nextTick()
    expect(model.getProperty('/deliveryDate')).toBe(selectedValue)
    expect(api.getValue()).toBe('20.04.2026')

    await picker.get('input').setValue('21.04.2026')
    await picker.get('input').trigger('blur')
    await nextTick()
    await Promise.resolve()
    expect(model.getProperty('/deliveryDate')).toBe(typedValue)
    expect(api.getValue()).toBe('21.04.2026')
    wrapper.unmount()
  })

  it.each([
    ['quarter', createJsonDateType({ locale: 'en-US', source: {}, pattern: 'yyyy QQQQ' }), '2026 2nd quarter', '2026 3rd quarter', '2026-07-01', [2026, 6, 1]],
    ['locale week', createJsonDateType({ locale: 'en-US', source: {}, pattern: 'Y-ww-u' }), '2026-16-4', '2026-17-1', '2026-04-19', [2026, 3, 19]],
  ])('uses DateFormat %s fields from a bound JSON Date type', async (_name, type, initialValue, formattedValue, sourceValue, expectedDate) => {
    const model = createJsonModel({ deliveryDate: '2026-04-15' })
    const Fixture = defineComponent({
      setup() {
        provideUi5Models({ dates: model })
        return () => h(Ui5DatePicker, { locale: 'en-US' })
      },
    })
    const wrapper = mount(Fixture)
    const picker = wrapper.getComponent(Ui5DatePicker)
    const api = picker.vm as unknown as Ui5DatePickerPublicApi
    api.bindValue({ path: '/deliveryDate', model: 'dates', type })
    await nextTick()

    expect(api.getValue()).toBe(initialValue)
    expect((picker.get('input').element as HTMLInputElement).value).toBe(api.getValue())
    api.setValue(formattedValue)
    await nextTick()
    await Promise.resolve()
    expect(model.getProperty('/deliveryDate')).toBe(sourceValue)
    expect([api.getDateValue()?.getFullYear(), api.getDateValue()?.getMonth(), api.getDateValue()?.getDate()]).toEqual(expectedDate)
    wrapper.unmount()
  })

  it('uses a bound OData calendarType for DateFormat and the popup calendar', async () => {
    const model = createJsonModel({ deliveryDate: '2026-04-15' })
    const type = createODataV4PropertyType('Edm.Date', {
      locale: 'en-US',
      pattern: 'yyyy-MM-dd',
      calendarType: 'Islamic',
    })
    const Fixture = defineComponent({
      setup() {
        provideUi5Models({ dates: model })
        return () => h(Ui5DatePicker, { locale: 'en-US', displayFormatType: 'Gregorian' })
      },
    })
    const wrapper = mount(Fixture, { attachTo: document.body })
    const picker = wrapper.getComponent(Ui5DatePicker)
    const api = picker.vm as unknown as Ui5DatePickerPublicApi
    api.bindValue({ path: '/deliveryDate', model: 'dates', type })
    await nextTick()
    const formatCalendarDate = (date: Date) => {
      const parts = new Intl.DateTimeFormat('en-US', { calendar: 'islamic', day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' }).formatToParts(date)
      return `${parts.find(part => part.type === 'year')?.value}-${parts.find(part => part.type === 'month')?.value.padStart(2, '0')}-${parts.find(part => part.type === 'day')?.value.padStart(2, '0')}`
    }

    expect(api.getValue()).toBe(formatCalendarDate(new Date(Date.UTC(2026, 3, 15))))
    expect((picker.get('input').element as HTMLInputElement).value).toBe(api.getValue())

    await picker.get('.ui5-datepicker-trigger').trigger('click')
    await nextTick()
    const popup = document.body.querySelector('.ui5-vue-datepicker-popup')!
    expect(popup.querySelector('[data-date="2026-04-15"] .sapUiCalItemText')?.textContent).toBe(
      new Intl.DateTimeFormat('en-US', { calendar: 'islamic', day: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, 3, 15))),
    )

    api.setDateValue(new Date(2026, 3, 20))
    await nextTick()
    await Promise.resolve()
    await nextTick()
    expect(model.getProperty('/deliveryDate')).toBe('2026-04-20')
    expect(api.getValue()).toBe(formatCalendarDate(new Date(Date.UTC(2026, 3, 20))))
    wrapper.unmount()
  })

  it('uses a JSON Date output calendarType for the popup calendar', async () => {
    const model = createJsonModel({ deliveryDate: new Date(Date.UTC(2026, 3, 15)) })
    const type = createJsonDateType({ locale: 'en-US', pattern: 'yyyy-MM-dd', UTC: true, calendarType: 'Islamic' })
    const Fixture = defineComponent({
      setup() {
        provideUi5Models({ dates: model })
        return () => h(Ui5DatePicker, { locale: 'en-US' })
      },
    })
    const wrapper = mount(Fixture, { attachTo: document.body })
    const picker = wrapper.getComponent(Ui5DatePicker)
    const api = picker.vm as unknown as Ui5DatePickerPublicApi
    api.bindValue({ path: '/deliveryDate', model: 'dates', type })
    await nextTick()

    const date = new Date(Date.UTC(2026, 3, 15))
    const parts = new Intl.DateTimeFormat('en-US', { calendar: 'islamic', day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' }).formatToParts(date)
    const expectedDay = parts.find(part => part.type === 'day')?.value
    const expectedValue = `${parts.find(part => part.type === 'year')?.value}-${parts.find(part => part.type === 'month')?.value.padStart(2, '0')}-${expectedDay?.padStart(2, '0')}`
    expect(api.getValue()).toBe(expectedValue)
    await picker.get('.ui5-datepicker-trigger').trigger('click')
    await nextTick()
    const popup = document.body.querySelector('.ui5-vue-datepicker-popup')!
    expect(popup.querySelector('[data-date="2026-04-15"] .sapUiCalItemText')?.textContent).toBe(expectedDay)
    wrapper.unmount()
  })

  it('binds supported DatePicker aggregations through named list models', () => {
    const boundRange = { startDate: new Date(2026, 3, 20), type: 'Type04' as const }
    let destroyed = 0
    const model = {
      bindList(path: string) {
        expect(path).toBe('/ranges')
        const contexts = [{ getObject: () => boundRange }]
        return {
          getPath: () => path,
          getLength: () => contexts.length,
          getContexts: () => contexts,
          attachChange: () => undefined,
          detachChange: () => undefined,
          destroy: () => destroyed++,
        }
      },
    }
    const Fixture = defineComponent({
      setup() {
        provideUi5Models({ ranges: model })
        return () => h(Ui5DatePicker)
      },
    })
    const wrapper = mount(Fixture)
    const api = wrapper.getComponent(Ui5DatePicker).vm as unknown as Ui5DatePickerPublicApi
    api.bindAggregation('specialDates', {
      path: '/ranges',
      model: 'ranges',
      factory: () => ({ ...boundRange }),
    })

    expect(api.getSpecialDates()).toHaveLength(1)
    expect(api.getSpecialDates()[0]?.type).toBe('Type04')
    expect(api.getBinding('specialDates')?.getPath?.()).toBe('/ranges')
    expect(api.isBound('specialDates')).toBe(true)
    expect(api.isBound()).toBe(false)
    api.unbindAggregation('specialDates')
    expect(api.getSpecialDates()).toEqual([])
    expect(api.isBound()).toBe(false)
    expect(destroyed).toBe(1)
    expect(() => api.bindAggregation('notAnAggregation', { path: '/ranges', factory: () => ({}) })).toThrow(/does not exist/)
    expect(() => api.bindAggregation('specialDates', { path: '/ranges' })).toThrow(/Missing template or factory/)
    wrapper.unmount()
  })

  it('implements the remaining inherited clone, placement and InputBase APIs', async () => {
    const wrapper = mount(Ui5DatePicker, { attachTo: document.body, props: { id: 'date-picker-inherited-api', modelValue: '2026-04-15', specialDates: [{ startDate: new Date(2026, 3, 20), type: 'Type03' }] } })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi
    const clone = api.clone('copy')
    expect(clone.props).toMatchObject({ id: 'date-picker-inherited-api-copy', modelValue: '2026-04-15' })
    expect(clone.props?.specialDates).toHaveLength(1)
    expect(api.setFormattedValueStateText('Use a date in the future').getFormattedValueStateText()).toBe('Use a date in the future')
    expect(wrapper.emitted('update:formattedValueStateText')?.at(-1)).toEqual(['Use a date in the future'])
    expect(api.destroyFormattedValueStateText().getFormattedValueStateText()).toBeNull()
    expect(api.useEnabledPropagator(false)).toBeUndefined()
    api.useEnabledPropagator(true)

    const target = document.createElement('div')
    document.body.appendChild(target)
    expect(api.placeAt(target).getId()).toBe(api.getId())
    await nextTick()
    expect(api.getDomRef()?.parentElement).toBe(target)
    wrapper.unmount()
    target.remove()
  })

  it('supports the inherited ARIA associations as props and fluent APIs', async () => {
    const wrapper = mount(Ui5DatePicker, {
      props: { ariaLabelledBy: ['date-label', 'required-label'], ariaDescribedBy: 'date-help date-format' },
    })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi
    const association = { getId: () => 'calendar-help' }

    expect(wrapper.get('input').attributes('aria-labelledby')).toBe('date-label required-label')
    expect(wrapper.get('input').attributes('aria-describedby')).toBe('date-help date-format')
    expect(api.getAriaLabelledBy()).toEqual(['date-label', 'required-label'])
    expect(api.addAriaLabelledBy(association).addAriaLabelledBy('date-label').getAriaLabelledBy()).toEqual(['date-label', 'required-label', 'calendar-help', 'date-label'])
    expect(api.removeAriaLabelledBy(0)).toBe('date-label')
    expect(wrapper.emitted('update:ariaLabelledBy')?.at(-1)).toEqual([['required-label', 'calendar-help', 'date-label']])

    api.addAriaDescribedBy('calendar-help')
    await nextTick()
    expect(wrapper.get('input').attributes('aria-describedby')).toBe('date-help date-format calendar-help')
    expect(api.removeAllAriaDescribedBy()).toEqual(['date-help', 'date-format', 'calendar-help'])
    expect(wrapper.emitted('update:ariaDescribedBy')?.at(-1)).toEqual([[]])
    wrapper.unmount()
  })

  it('supports inherited tooltip, field-help association and style-class APIs', async () => {
    const wrapper = mount(Ui5DatePicker, { props: { tooltip: 'Choose a delivery date' } })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi
    let tooltipParent: unknown = null
    let tooltipParentAggregation: string | undefined
    const tooltip = {
      getText: () => 'Date help object',
      getParent: () => tooltipParent,
      getParentAggregationName: () => tooltipParentAggregation,
      setParent: (parent: unknown, aggregationName?: string) => {
        tooltipParent = parent
        tooltipParentAggregation = aggregationName
      },
      destroy: vi.fn(),
    }
    const fieldHelp = { getId: () => 'date-field-help' }

    expect(wrapper.get('.sapMDatePicker').attributes('title')).toBe('Choose a delivery date')
    expect(api.getTooltip()).toBe('Choose a delivery date')
    expect(api.getTooltip_AsString()).toBe('Choose a delivery date')
    api.setTooltip(tooltip)
    await nextTick()
    expect(api.getTooltip_Text()).toBe('Date help object')
    expect(wrapper.get('.sapMDatePicker').attributes('title')).toBe('Date help object')
    expect((tooltipParent as Ui5DatePickerPublicApi).getId()).toBe(api.getId())
    expect(tooltipParentAggregation).toBe('tooltip')
    expect(api.setFieldHelpDisplay(fieldHelp).getFieldHelpDisplay()).toBe('date-field-help')
    expect(wrapper.emitted('update:fieldHelpDisplay')).toEqual([[fieldHelp]])

    api.addStyleClass('consumer-date custom-highlight')
    await nextTick()
    expect(api.hasStyleClass('consumer-date custom-highlight')).toBe(true)
    expect(wrapper.get('.sapMDatePicker').classes()).toContain('custom-highlight')
    api.toggleStyleClass('custom-highlight', false).removeStyleClass('consumer-date')
    await nextTick()
    expect(api.hasStyleClass('consumer-date')).toBe(false)
    expect(wrapper.get('.sapMDatePicker').classes()).not.toContain('custom-highlight')

    api.destroyTooltip()
    await nextTick()
    expect(tooltip.destroy).toHaveBeenCalledOnce()
    expect(tooltipParent).toBeNull()
    expect(tooltipParentAggregation).toBeUndefined()
    expect(api.getTooltip()).toBeNull()
    expect(wrapper.get('.sapMDatePicker').attributes('title')).toBeUndefined()
    wrapper.unmount()

    let initialTooltipParent: unknown = null
    const initialTooltip = {
      getText: () => 'Initial tooltip',
      getParent: () => initialTooltipParent,
      setParent: (parent: unknown) => initialTooltipParent = parent,
      destroy: vi.fn(),
    }
    const initialWrapper = mount(Ui5DatePicker, { props: { tooltip: initialTooltip } })
    const initialApi = initialWrapper.vm as unknown as Ui5DatePickerPublicApi
    expect((initialTooltipParent as Ui5DatePickerPublicApi).getId()).toBe(initialApi.getId())
    initialWrapper.unmount()
    expect(initialTooltipParent).toBeNull()
    expect(initialTooltip.destroy).toHaveBeenCalledOnce()
  })

  it('implements inherited customData aggregation and data() DOM semantics', async () => {
    const initial = new Ui5CustomData({ key: 'consumer-date', value: 'first', writeToDom: true })
    const wrapper = mount(Ui5DatePicker, {
      props: {
        id: 'custom-data-picker',
        customData: [initial, { key: 'sap-ui-private', value: 'ignored', writeToDom: true }, { key: 'private', value: 'not-in-dom' }],
      },
    })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi
    const root = wrapper.get('.sapMDatePicker')

    expect(api.getCustomData()).toHaveLength(3)
    expect(api.data()).toEqual({ 'consumer-date': 'first', 'sap-ui-private': 'ignored', 'private': 'not-in-dom' })
    expect(root.attributes('data-consumer-date')).toBe('first')
    expect(root.attributes('data-sap-ui-private')).toBeUndefined()
    expect(root.attributes('data-private')).toBeUndefined()
    expect(api.data('consumer-date')).toBe('first')
    expect((initial.getParent() as Ui5DatePickerPublicApi).getId()).toBe(api.getId())

    initial.setValue('updated')
    await nextTick()
    expect(root.attributes('data-consumer-date')).toBe('updated')

    api.data('runtime-value', 'rendered', true).data({ objectValue: { nested: true } })
    await nextTick()
    expect(api.data('runtime-value')).toBe('rendered')
    expect(root.attributes('data-runtime-value')).toBe('rendered')
    expect(api.data('objectValue')).toEqual({ nested: true })
    expect(api.indexOfCustomData(initial)).toBe(0)
    expect(api.indexOfCustomData(initial.getId())).toBe(0)

    const inserted = new Ui5CustomData({ key: 'inserted', value: 'middle' })
    api.insertCustomData(inserted, 1)
    expect(api.getCustomData()[1]).toBe(inserted)
    expect((inserted.getParent() as Ui5DatePickerPublicApi).getId()).toBe(api.getId())
    expect(api.removeCustomData(inserted.getId())).toBe(inserted)
    expect(inserted.getParent()).toBeNull()
    expect(api.removeAllCustomData()).toHaveLength(5)
    expect(initial.getParent()).toBeNull()
    expect(wrapper.emitted('update:customData')?.length).toBeGreaterThan(0)
    wrapper.unmount()
  })

  it('manages inherited layoutData, dependents, and dragDropConfig aggregation ownership', () => {
    const managedChild = (id: string) => {
      let parent: unknown = null
      let aggregationName: string | undefined
      const destroy = vi.fn()
      return {
        getId: () => id,
        getParent: () => parent,
        getParentAggregationName: () => aggregationName,
        setParent: (value: unknown, aggregation?: string) => {
          parent = value
          aggregationName = aggregation
        },
        destroy,
      }
    }
    const layoutData = managedChild('initial-layout')
    const dependent = managedChild('initial-dependent')
    const dragDropConfig = managedChild('initial-drag-config')
    const wrapper = mount(Ui5DatePicker, { props: { layoutData, dependents: [dependent], dragDropConfig: [dragDropConfig] } })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi
    const assertParent = (child: ReturnType<typeof managedChild>, aggregation: string) => {
      expect((child.getParent() as Ui5DatePickerPublicApi).getId()).toBe(api.getId())
      expect(child.getParentAggregationName()).toBe(aggregation)
    }

    expect(api.getParent()).toBeNull()
    expect(api.getLayoutData()).toBe(layoutData)
    assertParent(layoutData, 'layoutData')
    expect(api.getDependents()).toEqual([dependent])
    assertParent(dependent, 'dependents')
    expect(api.getDragDropConfig()).toEqual([dragDropConfig])
    assertParent(dragDropConfig, 'dragDropConfig')
    expect(api.isA(['sap.m.DatePicker', 'sap.m.InputBase'])).toBe(true)
    expect(api.findAggregatedObjects()).toEqual([layoutData, dependent, dragDropConfig])
    expect(api.findElements(false, child => child === dependent)).toEqual([dependent])

    const replacementLayout = managedChild('replacement-layout')
    api.setLayoutData(replacementLayout)
    expect(layoutData.getParent()).toBeNull()
    assertParent(replacementLayout, 'layoutData')
    api.destroyLayoutData()
    expect(replacementLayout.destroy).toHaveBeenCalledOnce()
    expect(api.getLayoutData()).toBeNull()

    const secondDependent = managedChild('second-dependent')
    const thirdDependent = managedChild('third-dependent')
    api.addDependent(secondDependent).insertDependent(thirdDependent, 1)
    expect(api.getDependents()).toEqual([dependent, thirdDependent, secondDependent])
    expect(api.indexOfDependent(thirdDependent)).toBe(1)
    expect(api.removeDependent(dependent)).toBe(dependent)
    expect(dependent.getParent()).toBeNull()
    expect(api.removeAllDependents()).toEqual([thirdDependent, secondDependent])

    const secondConfig = managedChild('second-drag-config')
    api.addDragDropConfig(secondConfig)
    expect(api.indexOfDragDropConfig(secondConfig)).toBe(1)
    expect(api.removeDragDropConfig(dragDropConfig)).toBe(dragDropConfig)
    expect(dragDropConfig.getParent()).toBeNull()
    api.destroyDragDropConfig()
    expect(secondConfig.destroy).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('implements inherited field groups and validates groups when focus leaves the control', async () => {
    const wrapper = mount(Ui5DatePicker, { props: { fieldGroupIds: ['billing', 'required'] } })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi
    const outside = document.createElement('button')
    document.body.append(outside)

    expect(api.getFieldGroupIds()).toEqual(['billing', 'required'])
    expect(api.checkFieldGroupIds()).toBe(true)
    expect(api.checkFieldGroupIds('billing,required')).toBe(true)
    expect(api.checkFieldGroupIds('billing,missing')).toBe(false)
    expect(wrapper.get('.sapMDatePicker').attributes('data-ui5-field-group-ids')).toBe('billing,required')
    api.setFieldGroupIds(['shipping'])
    await nextTick()
    expect(api.getFieldGroupIds()).toEqual(['shipping'])
    expect(wrapper.emitted('update:fieldGroupIds')?.[0]).toEqual([['shipping']])

    api.triggerValidateFieldGroup(['shipping'])
    expect(wrapper.emitted('validateFieldGroup')?.[0]).toEqual([['shipping']])
    await wrapper.get('input').trigger('focusout', { relatedTarget: outside })
    expect(wrapper.emitted('validateFieldGroup')?.at(-1)).toEqual([['shipping']])

    outside.remove()
    wrapper.unmount()
  })

  it('implements inherited visible state with the SAP hidden placeholder', async () => {
    const wrapper = mount(Ui5DatePicker, { props: { id: 'visible-date-picker' } })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi

    expect(api.getVisible()).toBe(true)
    expect(api.setVisible(false).getVisible()).toBe(false)
    await nextTick()
    expect(wrapper.get('.sapUiHiddenPlaceholder').attributes('id')).toBe('sap-ui-invisible-visible-date-picker')
    expect(wrapper.get('.sapUiHiddenPlaceholder').attributes('data-sap-ui')).toBe('sap-ui-invisible-visible-date-picker')
    expect(wrapper.find('.sapMDatePicker').exists()).toBe(false)
    expect(wrapper.emitted('update:visible')).toEqual([[false]])

    api.setVisible(true)
    await nextTick()
    expect(wrapper.get('.sapMDatePicker').attributes('id')).toBe('visible-date-picker')
    expect(wrapper.emitted('update:visible')).toEqual([[false], [true]])

    api.openBy(document.body)
    await nextTick()
    expect(document.body.querySelector('.ui5-vue-datepicker-popup')).not.toBeNull()
    api.setVisible(false)
    await nextTick()
    expect(document.body.querySelector('.ui5-vue-datepicker-popup')).toBeNull()
    api.openBy(document.body)
    await nextTick()
    expect(document.body.querySelector('.ui5-vue-datepicker-popup')).toBeNull()

    await wrapper.setProps({ visible: false })
    expect(api.getVisible()).toBe(false)
    await wrapper.setProps({ visible: true })
    expect(api.getVisible()).toBe(true)
    wrapper.unmount()
  })

  it('implements inherited blocked and busy states with the Control block layer lifecycle', async () => {
    const wrapper = mount(Ui5DatePicker, { props: { id: 'blocked-date-picker', busyIndicatorDelay: 0 } })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi

    expect(api.getBlocked()).toBe(false)
    expect(api.isBusy()).toBe(false)
    api.openBy(document.body)
    await nextTick()
    expect(document.body.querySelector('.ui5-vue-datepicker-popup')).not.toBeNull()

    api.setBlocked(true)
    await nextTick()
    expect(api.getBlocked()).toBe(true)
    expect(wrapper.get('#blocked-date-picker-blockedLayer').classes()).toContain('sapUiBlockLayerOnly')
    expect(wrapper.get('#blocked-date-picker-content').attributes('inert')).toBeDefined()
    expect(document.body.querySelector('.ui5-vue-datepicker-popup')).toBeNull()
    expect(wrapper.emitted('update:blocked')).toEqual([[true]])

    api.setBlocked(false).setBusy(true)
    await nextTick()
    await nextTick()
    expect(api.getBusy()).toBe(true)
    expect(wrapper.get('#blocked-date-picker-busyIndicator').classes()).toContain('sapUiBlockLayer')
    expect(wrapper.get('.sapMDatePicker').attributes('aria-busy')).toBe('true')
    expect(wrapper.get('#blocked-date-picker-content').attributes('inert')).toBeDefined()
    expect(wrapper.emitted('update:busy')).toEqual([[true]])

    api.setBusyIndicatorSize('Large')
    await nextTick()
    expect(api.getBusyIndicatorSize()).toBe('Large')
    expect(wrapper.get('.sapUiLocalBusyIndicator').classes()).toContain('sapUiLocalBusyIndicatorSizeBig')
    api.setBusy(false)
    await nextTick()
    expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(false)
    expect(wrapper.emitted('update:busy')).toEqual([[true], [false]])
    wrapper.unmount()
  })

  it('honors the inherited busy indicator delay and cancels a pending indicator', async () => {
    vi.useFakeTimers()
    const wrapper = mount(Ui5DatePicker, { props: { busy: true, busyIndicatorDelay: 200 } })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi
    await nextTick()
    expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(false)
    expect(api.getBusyIndicatorDelay()).toBe(200)

    api.setBusy(false)
    await nextTick()
    await vi.advanceTimersByTimeAsync(200)
    await nextTick()
    expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(false)
    expect(wrapper.emitted('update:busyIndicatorDelay')).toBeUndefined()
    expect(api.setBusyIndicatorDelay(25).getBusyIndicatorDelay()).toBe(25)
    expect(wrapper.emitted('update:busyIndicatorDelay')).toEqual([[25]])
    expect(() => api.setBusyIndicatorDelay(1.5)).toThrow('busyIndicatorDelay must be an integer')
    wrapper.unmount()
    vi.useRealTimers()
  })

  it('implements inherited Element and InputBase ID, DOM and focus accessors', async () => {
    const wrapper = mount(Ui5DatePicker, { attachTo: document.body, props: { id: 'date-picker-element-api' } })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi
    const input = wrapper.get('input').element

    expect(api.getId()).toBe('date-picker-element-api')
    expect(api.getDomRef()).toBe(wrapper.get('.sapMDatePicker').element)
    expect(api.getDomRef('inner')).toBe(input)
    expect(api.getFocusDomRef()).toBe(input)
    expect(api.getIdForLabel()).toBe('date-picker-element-api-inner')
    expect(api.hasLabelableHTMLElement()).toBe(true)
    api.focus()
    expect(document.activeElement).toBe(input)

    api.setVisible(false)
    await nextTick()
    expect(api.getDomRef()).toBeNull()
    expect(api.getFocusDomRef()).toBeNull()
    wrapper.unmount()
  })

  it('implements inherited enabled, editable, required, name and placeholder properties', async () => {
    const wrapper = mount(Ui5DatePicker, { props: { name: 'invoiceDate', placeholder: 'Choose a date' } })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi
    const input = wrapper.get('input')

    expect(api.getEnabled()).toBe(true)
    expect(api.getEditable()).toBe(true)
    expect(api.getRequired()).toBe(false)
    expect(api.getName()).toBe('invoiceDate')
    expect(api.getPlaceholder()).toBe('Choose a date')

    api.setEnabled(false)
    await nextTick()
    const disabledCalendarIcon = wrapper.get('.ui5-datepicker-trigger')
    expect(input.attributes('aria-haspopup')).toBeUndefined()
    expect(disabledCalendarIcon.attributes('disabled')).toBeDefined()
    await disabledCalendarIcon.trigger('click')
    expect(wrapper.find('.ui5-vue-datepicker-popup').exists()).toBe(false)

    api.setEditable(false).setRequired(true).setName('deliveryDate').setPlaceholder('Delivery date')
    await nextTick()
    expect(input.attributes('disabled')).toBeDefined()
    expect(input.attributes('readonly')).toBeDefined()
    expect(input.attributes('required')).toBeDefined()
    expect(input.attributes('name')).toBe('deliveryDate')
    expect(input.attributes('placeholder')).toBe('Delivery date')
    expect(api.getAccessibilityInfo()).toMatchObject({ focusable: false, enabled: false, editable: false, description: expect.stringContaining('Delivery date') })
    expect(wrapper.emitted('update:enabled')).toEqual([[false]])
    expect(wrapper.emitted('update:editable')).toEqual([[false]])
    expect(wrapper.emitted('update:required')).toEqual([[true]])
    expect(wrapper.emitted('update:name')).toEqual([['deliveryDate']])
    expect(wrapper.emitted('update:placeholder')).toEqual([['Delivery date']])

    api.setName(null).setPlaceholder(null)
    await nextTick()
    expect(api.getName()).toBe('')
    expect(api.getPlaceholder()).toBe('')
    expect(wrapper.emitted('update:name')?.at(-1)).toEqual([''])
    expect(wrapper.emitted('update:placeholder')?.at(-1)).toEqual([''])
    expect(() => api.setEnabled('false' as never)).toThrow(TypeError)
    expect(() => api.setRequired(1 as never)).toThrow(TypeError)
    wrapper.unmount()
  })

  it('casts inherited string properties like ManagedObject.validateProperty', async () => {
    const wrapper = mount(Ui5DatePicker)
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi

    expect(api.setName(42 as never).getName()).toBe('42')
    expect(api.setPlaceholder(true as never).getPlaceholder()).toBe('true')
    expect(api.setValueStateText(7 as never).getValueStateText()).toBe('7')
    expect(api.setFormattedValueStateText(8 as never).getFormattedValueStateText()).toBe('8')
    expect(api.setDisplayFormat(9 as never).getDisplayFormat()).toBe('9')
    expect(api.setValueFormat(10 as never).getValueFormat()).toBe('10')
    expect(api.setValue(20260415 as never).getValue()).toBe('20260415')

    await wrapper.setProps({ name: 43 as never, placeholder: false as never, modelValue: 20260416 as never })
    expect(api.getName()).toBe('43')
    expect(api.getPlaceholder()).toBe('false')
    expect(api.getValue()).toBe('20260416')
    wrapper.unmount()
  })

  it('renders inherited value-state classes and accessible status text with SAP text alignment', async () => {
    const wrapper = mount(Ui5DatePicker, {
      props: { id: 'date-picker-value-state', locale: 'en-US', ariaDescribedBy: ['date-help'], valueState: 'Error', valueStateText: 'Enter a valid date', textAlign: 'Center', textDirection: 'LTR' },
    })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi
    const input = wrapper.get('input')

    expect(api.getValueState()).toBe('Error')
    expect(api.getValueStateText()).toBe('Enter a valid date')
    expect(api.getTextAlign()).toBe('Center')
    expect(api.getTextDirection()).toBe('LTR')
    expect(wrapper.get('.sapMDatePicker').classes()).toContain('sapMInputBaseState')
    expect(wrapper.get('.sapMInputBaseContentWrapper').classes()).toContain('sapMInputBaseContentWrapperError')
    expect(input.attributes('aria-invalid')).toBe('true')
    expect(input.attributes('aria-errormessage')).toBe('date-picker-value-state-message-sr')
    expect(input.attributes('aria-describedby')).toBe('date-help')
    expect(wrapper.get('#date-picker-value-state-message-sr').text()).toBe('Enter a valid date')
    expect(input.attributes('style')).toContain('text-align: center')
    expect(input.attributes('dir')).toBe('ltr')

    await input.trigger('focus')
    await nextTick()
    expect(document.querySelector('#date-picker-value-state-message')?.classList.contains('sapMValueStateMessageError')).toBe(true)
    expect(document.querySelector('#date-picker-value-state-message-text')?.textContent).toBe('Enter a valid date')

    api.setValueState('Warning').setValueStateText('Review the selected day').setTextAlign('End').setTextDirection('RTL')
    await nextTick()
    expect(wrapper.get('.sapMInputBaseContentWrapper').classes()).toContain('sapMInputBaseContentWrapperWarning')
    expect(input.attributes('aria-invalid')).toBeUndefined()
    expect(input.attributes('aria-describedby')).toBe('date-picker-value-state-message-sr date-help')
    expect(wrapper.get('#date-picker-value-state-message-sr').text()).toBe('Warning issued Review the selected day')
    expect(document.querySelector('#date-picker-value-state-message')?.classList.contains('sapMValueStateMessageWarning')).toBe(true)
    expect(document.querySelector('#date-picker-value-state-message-text')?.textContent).toBe('Review the selected day')
    expect(input.attributes('style')).toContain('text-align: left')
    expect(input.attributes('dir')).toBe('rtl')
    expect(wrapper.emitted('update:valueState')).toEqual([['Warning']])
    expect(wrapper.emitted('update:valueStateText')).toEqual([['Review the selected day']])
    expect(wrapper.emitted('update:textAlign')).toEqual([['End']])
    expect(wrapper.emitted('update:textDirection')).toEqual([['RTL']])

    api.setValueState('None')
    await nextTick()
    expect(wrapper.get('.sapMDatePicker').classes()).not.toContain('sapMInputBaseState')
    expect(input.attributes('aria-describedby')).toBe('date-help')
    expect(wrapper.find('#date-picker-value-state-message-sr').exists()).toBe(false)
    expect(document.querySelector('#date-picker-value-state-message')).toBeNull()
    expect(() => api.setValueState('Invalid' as never)).toThrow(TypeError)
    expect(() => api.setTextAlign('Middle' as never)).toThrow(TypeError)
    api.setValueStateText(null)
    expect(api.getValueStateText()).toBe('')
    wrapper.unmount()
  })

  it('opens the inherited value-state popup on focus and honors showValueStateMessage', async () => {
    const wrapper = mount(Ui5DatePicker, {
      props: { id: 'date-picker-value-state-popup', valueState: 'Information', valueStateText: 'Choose a business date' },
    })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi
    const input = wrapper.get('input')

    expect(api.getShowValueStateMessage()).toBe(true)
    api.setShowValueStateMessage(false)
    await input.trigger('focus')
    await nextTick()
    expect(document.querySelector('#date-picker-value-state-popup-message')).toBeNull()
    expect(wrapper.emitted('update:showValueStateMessage')).toEqual([[false]])

    api.setShowValueStateMessage(true)
    await nextTick()
    expect(document.querySelector('#date-picker-value-state-popup-message')?.classList.contains('sapMValueStateMessageInformation')).toBe(true)
    expect(document.querySelector('#date-picker-value-state-popup-message-text')?.textContent).toBe('Choose a business date')
    expect(() => api.setShowValueStateMessage(1 as never)).toThrow(TypeError)

    await input.trigger('blur')
    await nextTick()
    expect(document.querySelector('#date-picker-value-state-popup-message')).toBeNull()
    wrapper.unmount()
  })

  it('uses the formatted placeholder and input state in accessibility information', () => {
    const wrapper = mount(Ui5DatePicker, {
      props: { locale: 'de-DE', placeholder: 'Datum', enabled: false, editable: false },
    })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi

    expect(api.getAccessibilityInfo()).toEqual({
      role: 'textbox',
      type: 'Datumseingabe',
      description: 'Datum',
      focusable: false,
      enabled: false,
      editable: false,
    })
    expect(wrapper.get('input').attributes('aria-roledescription')).toBe('Datumseingabe')

    api.setValue('invalid')
    expect(api.getAccessibilityInfo().description).toBe('invalid')
    wrapper.unmount()
  })

  it('uses the pinned localized date example for an unset placeholder and respects bounds', () => {
    const wrapper = mount(Ui5DatePicker, {
      props: {
        locale: 'de-DE',
        modelValue: '',
        minDate: new Date(2026, 3, 20),
        maxDate: new Date(2026, 3, 30),
      },
    })

    expect(wrapper.get('input').attributes('placeholder')).toBe('z.B. 30.04.2026')
    wrapper.unmount()
  })

  it('keeps the SAP empty displayFormat property default while formatting with locale medium style', () => {
    const wrapper = mount(Ui5DatePicker, { props: { modelValue: '2026-01-10', locale: 'en-US' } })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi

    expect(api.getMetadata().getProperty('displayFormat')?.defaultValue).toBe('')
    expect(api.getDisplayFormat()).toBe('')
    expect((wrapper.get('input').element as HTMLInputElement).value).toBe('Jan 10, 2026')
    wrapper.unmount()
  })

  it('renders a text date field and SAP calendar rather than the browser date picker', async () => {
    const wrapper = mount(Ui5DatePicker, {
      props: { modelValue: '2026-01-10', locale: 'en-US', ariaLabel: 'Delivery Date', specialDates: undefined },
    })

    expect(wrapper.get('input').attributes('type')).toBe('text')
    expect((wrapper.get('input').element as HTMLInputElement).value).toBe('Jan 10, 2026')
    expect(wrapper.find('.ui5-vue-datepicker-popup').exists()).toBe(false)

    await wrapper.get('.ui5-datepicker-trigger').trigger('click')
    await nextTick()

    const popup = document.body.querySelector('.ui5-vue-datepicker-popup')
    expect(popup?.querySelector('.sapUiCalHead')).not.toBeNull()
    expect(popup?.querySelector('[data-date="2026-01-10"]')?.getAttribute('aria-selected')).toBe('true')
    expect(wrapper.emitted('open')).toHaveLength(1)
    expect(wrapper.emitted('navigate')?.[0]?.[0]).toEqual({
      dateRange: { startDate: new Date(2025, 11, 28), endDate: new Date(2026, 1, 7) },
      afterPopupOpened: true,
    })
    expect(wrapper.emitted('afterValueHelpOpen')).toHaveLength(1)
    popup?.querySelector<HTMLElement>('.sapUiCalHeadNext')?.click()
    await nextTick()
    expect(wrapper.emitted('navigate')?.at(-1)?.[0]).toEqual({
      dateRange: { startDate: new Date(2026, 1, 1), endDate: new Date(2026, 2, 14) },
    })
    popup?.querySelector<HTMLElement>('[data-date="2026-02-10"]')?.click()
    await nextTick()
    expect(wrapper.emitted('afterValueHelpClose')).toHaveLength(1)
    wrapper.unmount()
  })

  it('emits DateTimeField liveChange with the focused value and previous text', async () => {
    const wrapper = mount(Ui5DatePicker, {
      props: { modelValue: '2026-01-10', locale: 'en-US' },
    })
    const input = wrapper.get('input')
    const element = input.element as HTMLInputElement
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi

    await input.trigger('focus')
    element.value = 'Jan 1'
    await input.trigger('input')
    element.value = 'Jan 1'
    await input.trigger('input')
    element.value = 'Jan 12'
    await input.trigger('input')

    expect(wrapper.emitted('liveChange')).toEqual([
      [{ value: 'Jan 1', previousValue: 'Jan 10, 2026' }],
      [{ value: 'Jan 12', previousValue: 'Jan 1' }],
    ])
    expect(api.getMetadata().getEvent('liveChange')?.parameters).toMatchObject({
      value: { name: 'value', type: 'string' },
      previousValue: { name: 'previousValue', type: 'string' },
    })
    wrapper.unmount()
  })

  it('reverts edited input with Escape and marks the liveChange event', async () => {
    const wrapper = mount(Ui5DatePicker, {
      props: { modelValue: '2026-01-10', locale: 'en-US' },
    })
    const input = wrapper.get('input')

    await input.trigger('focus')
    await input.setValue('Jan 12, 2026')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect((wrapper.vm as unknown as Ui5DatePickerPublicApi).getValue()).toBe('2026-01-10')

    await input.trigger('keydown', { key: 'Escape' })

    expect((input.element as HTMLInputElement).value).toBe('Jan 10, 2026')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('liveChange')?.at(-1)).toEqual([{
      value: 'Jan 10, 2026',
      previousValue: 'Jan 12, 2026',
      escPressed: true,
      newValue: 'Jan 10, 2026',
    }])
    wrapper.unmount()
  })

  it('reverts edited input and closes the picker when Escape is pressed while open', async () => {
    const wrapper = mount(Ui5DatePicker, {
      attachTo: document.body,
      props: { modelValue: '2026-01-10', locale: 'en-US' },
    })
    const input = wrapper.get('input')
    input.element.focus()
    await input.setValue('Jan 12, 2026')
    await input.trigger('keydown', { key: 'ArrowDown', altKey: true })
    await nextTick()

    expect(document.body.querySelector('.ui5-vue-datepicker-popup')).not.toBeNull()
    await input.trigger('keydown', { key: 'Escape' })
    await nextTick()

    expect(document.body.querySelector('.ui5-vue-datepicker-popup')).toBeNull()
    expect((input.element as HTMLInputElement).value).toBe('Jan 10, 2026')
    expect(wrapper.emitted('liveChange')?.at(-1)).toEqual([{
      value: 'Jan 10, 2026',
      previousValue: 'Jan 12, 2026',
      escPressed: true,
      newValue: 'Jan 10, 2026',
    }])
    wrapper.unmount()
  })

  it('commits valid typed dates on change and suppresses unchanged blur events', async () => {
    const wrapper = mount(Ui5DatePicker, {
      props: { modelValue: '2026-01-10', displayFormat: 'MM/dd/yyyy', locale: 'en-US' },
    })
    const input = wrapper.get('input')
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi

    await input.trigger('focus')
    await input.setValue('01/12/2026')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(api.getValue()).toBe('2026-01-10')
    expect(api.getDateValue()?.getDate()).toBe(10)

    await input.trigger('blur')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['2026-01-12'])
    expect(api.getDateValue()?.getDate()).toBe(12)
    expect(wrapper.emitted('change')?.at(-1)?.slice(0, 2)).toEqual(['2026-01-12', true])
    wrapper.unmount()

    const unchanged = mount(Ui5DatePicker, { props: { modelValue: '2026-01-10', locale: 'en-US' } })
    await unchanged.get('input').trigger('focus')
    await unchanged.get('input').trigger('blur')
    expect(unchanged.emitted('change')).toBeUndefined()
    unchanged.unmount()
  })

  it('filters keypress characters according to the active date format', async () => {
    const numeric = mount(Ui5DatePicker, {
      props: { modelValue: '2026-01-10', displayFormat: 'MM/dd/yyyy', locale: 'en-US' },
    })
    const numericInput = numeric.get('input').element
    const letter = new KeyboardEvent('keypress', { key: 'x', charCode: 120, bubbles: true, cancelable: true })
    const digit = new KeyboardEvent('keypress', { key: '5', charCode: 53, bubbles: true, cancelable: true })
    const altLetter = new KeyboardEvent('keypress', { key: 'x', charCode: 120, altKey: true, bubbles: true, cancelable: true })
    numericInput.dispatchEvent(letter)
    numericInput.dispatchEvent(digit)
    numericInput.dispatchEvent(altLetter)
    expect(letter.defaultPrevented).toBe(true)
    expect(digit.defaultPrevented).toBe(false)
    expect(altLetter.defaultPrevented).toBe(true)
    numeric.unmount()

    const textual = mount(Ui5DatePicker, {
      props: { modelValue: '2026-01-10', displayFormat: 'MMM d, yyyy', locale: 'en-US' },
    })
    const textualLetter = new KeyboardEvent('keypress', { key: 'x', charCode: 120, bubbles: true, cancelable: true })
    textual.get('input').element.dispatchEvent(textualLetter)
    expect(textualLetter.defaultPrevented).toBe(false)
    textual.unmount()
  })

  it('supports SAP attach/detach/fireLiveChange event APIs with listener data and context', async () => {
    const wrapper = mount(Ui5DatePicker, { props: { modelValue: '2026-01-10', locale: 'en-US' } })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi
    const calls: Array<{ event: Ui5DatePickerManagedEvent, data: unknown, context: unknown }> = []
    const listener = { name: 'listener context' }
    const handler = function (this: typeof listener, event: Ui5DatePickerManagedEvent, data?: unknown) {
      calls.push({ event, data, context: this })
    }

    expect(api.getMetadata().getAllPublicMethods()).toEqual(expect.arrayContaining(['attachLiveChange', 'detachLiveChange', 'fireLiveChange']))
    expect(api.attachLiveChange({ source: 'test' }, handler, listener).getValue()).toBe('2026-01-10')
    await wrapper.get('input').trigger('focus')
    await wrapper.get('input').setValue('Jan 11')
    expect(calls).toHaveLength(1)
    expect(calls[0]?.data).toEqual({ source: 'test' })
    expect(calls[0]?.context).toBe(listener)
    expect(calls[0]?.event.type).toBe('liveChange')
    expect(calls[0]?.event.target.getValue()).toBe('2026-01-10')
    expect(calls[0]?.event.getSource().getValue()).toBe('2026-01-10')
    expect(calls[0]?.event.getParameter('value')).toBe('Jan 11')
    expect(calls[0]?.event.getParameter('previousValue')).toBe('Jan 10, 2026')

    expect(api.detachLiveChange(handler, listener).getValue()).toBe('2026-01-10')
    api.fireLiveChange({ value: 'manual', previousValue: 'Jan 11' })
    expect(calls).toHaveLength(1)
    expect(wrapper.emitted('liveChange')?.at(-1)).toEqual([{ value: 'manual', previousValue: 'Jan 11' }])
    wrapper.unmount()
  })

  it('supports inherited EventProvider one-shot, prevent-default, and component event dispatch', async () => {
    const wrapper = mount(Ui5DatePicker, { props: { modelValue: '2026-01-10', locale: 'en-US' } })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi
    const calls: Array<{ event: Ui5DatePickerManagedEvent, data: unknown, context: unknown }> = []
    const listener = { name: 'one-shot context' }
    const handler = function (this: typeof listener, event: Ui5DatePickerManagedEvent, data?: unknown) {
      calls.push({ event, data, context: this })
    }
    const cancel = (event: Ui5DatePickerManagedEvent) => event.preventDefault()

    expect(api.getMetadata().getAllPublicMethods()).toEqual(expect.arrayContaining(['attachEvent', 'attachEventOnce', 'detachEvent', 'fireEvent']))
    for (const eventName of Object.keys(api.getMetadata().getAllEvents())) {
      const suffix = `${eventName[0]!.toUpperCase()}${eventName.slice(1)}`
      expect(api, eventName).toHaveProperty(`attach${suffix}`)
      expect(api, eventName).toHaveProperty(`detach${suffix}`)
      expect(api, eventName).toHaveProperty(`fire${suffix}`)
    }
    api.attachEventOnce('custom', { source: 'one-shot' }, handler, listener)
    api.fireEvent('custom', { value: 1 })
    api.fireEvent('custom', { value: 2 })
    expect(calls).toHaveLength(1)
    expect(calls[0]?.data).toEqual({ source: 'one-shot' })
    expect(calls[0]?.context).toBe(listener)
    expect(calls[0]?.event.getParameter('value')).toBe(1)

    api.attachEvent('cancelable', cancel)
    expect(api.fireEvent('cancelable', {}, true)).toBe(false)
    api.detachEvent('cancelable', cancel)

    const openEvents: Ui5DatePickerManagedEvent[] = []
    api.attachOpen(event => openEvents.push(event))
    await wrapper.get('.ui5-datepicker-trigger').trigger('click')
    expect(openEvents).toHaveLength(1)
    expect(openEvents[0]?.getSource().getValue()).toBe('2026-01-10')
    wrapper.unmount()
  })

  it('uses initialFocusedDateValue for an unselected popup and clamps it to the date bounds', async () => {
    const initialDate = new Date(2026, 3, 15)
    const wrapper = mount(Ui5DatePicker, {
      attachTo: document.body,
      props: {
        locale: 'en-US',
        showFooter: true,
        initialFocusedDateValue: initialDate,
        minDate: new Date(2026, 3, 20),
        maxDate: new Date(2026, 3, 30),
      },
    })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi

    expect(api.getMetadata().getProperty('initialFocusedDateValue')).toMatchObject({ name: 'initialFocusedDateValue', defaultValue: null, since: '1.54' })
    expect(api.getMetadata().getAllPublicMethods()).toEqual(expect.arrayContaining(['getInitialFocusedDateValue', 'setInitialFocusedDateValue']))
    expect(api.getInitialFocusedDateValue()?.getDate()).toBe(15)
    expect(api.setInitialFocusedDateValue(initialDate).getInitialFocusedDateValue()?.getDate()).toBe(15)
    expect(wrapper.emitted('update:initialFocusedDateValue')).toBeUndefined()

    await wrapper.get('.ui5-datepicker-trigger').trigger('click')
    await nextTick()
    const popup = document.body.querySelector('.ui5-vue-datepicker-popup')!

    expect(popup.querySelector('[data-date="2026-04-20"]')?.getAttribute('tabindex')).toBe('0')
    expect(popup.querySelector('[data-date="2026-04-19"]')?.getAttribute('aria-disabled')).toBe('true')
    expect(popup.querySelector('.sapUiCalItemSel')).toBeNull()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    wrapper.unmount()
  })

  it('returns the selected date in the display format for semantic form submission', async () => {
    const wrapper = mount(Ui5DatePicker, {
      props: {
        locale: 'en-US',
        modelValue: '20260415',
        valueFormat: 'yyyyMMdd',
        displayFormat: 'long',
      },
    })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi

    expect(api.getMetadata().getAllPublicMethods()).toContain('getFormFormattedValue')
    expect(api.getFormFormattedValue()).toBe('April 15, 2026')
    expect(api.getFormValueProperty()).toBe('value')
    expect(api.getFormObservingProperties()).toEqual(['value'])
    expect(api.getFormRenderAsControl()).toBe(false)

    await wrapper.setProps({ modelValue: '' })
    expect(api.getFormFormattedValue()).toBe('')
    wrapper.unmount()
  })

  it('exposes inherited displayFormat and valueFormat property accessors', async () => {
    const wrapper = mount(Ui5DatePicker, {
      props: {
        locale: 'en-US',
        modelValue: '20260415',
        valueFormat: 'yyyyMMdd',
        displayFormat: 'dd.MM.yyyy',
      },
    })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi

    expect(api.getDisplayFormat()).toBe('dd.MM.yyyy')
    expect(api.getValueFormat()).toBe('yyyyMMdd')
    expect(api.getFormFormattedValue()).toBe('15.04.2026')
    expect(api.setDisplayFormat('long').getDisplayFormat()).toBe('long')
    expect(api.getFormFormattedValue()).toBe('April 15, 2026')
    expect(api.setValueFormat('yyyyMMdd').getValueFormat()).toBe('yyyyMMdd')
    api.setDisplayFormat('long')
    expect(wrapper.emitted('update:displayFormat')?.[0]?.[0]).toBe('long')
    expect(wrapper.emitted('update:displayFormat')).toHaveLength(1)
    expect(wrapper.emitted('update:valueFormat')).toBeUndefined()

    await wrapper.setProps({ displayFormat: 'MM/dd/yyyy' })
    expect(api.getDisplayFormat()).toBe('MM/dd/yyyy')
    wrapper.unmount()
  })

  it('updates the open picker mode when displayFormat changes', async () => {
    const wrapper = mount(Ui5DatePicker, {
      attachTo: document.body,
      props: { modelValue: '2026-04-15', locale: 'en-US', displayFormat: 'yyyy-MM-dd' },
    })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi
    await wrapper.get('.ui5-datepicker-trigger').trigger('click')
    await nextTick()
    const popup = document.body.querySelector<HTMLElement>('.ui5-vue-datepicker-popup')!

    expect(popup.querySelector('.sapUiCalMonthView')).not.toBeNull()
    api.setDisplayFormat('yyyy-MM')
    await nextTick()
    expect(popup.querySelector('.ui5-datepicker-months')).not.toBeNull()
    expect(document.activeElement).toBe(popup.querySelector('.ui5-datepicker-months [tabindex="0"]'))

    api.setDisplayFormat('yyyy')
    await nextTick()
    expect(popup.querySelector('.ui5-datepicker-years')).not.toBeNull()
    expect(document.activeElement).toBe(popup.querySelector('.ui5-datepicker-years [tabindex="0"]'))

    await wrapper.setProps({ displayFormat: 'yyyy-MM' })
    await nextTick()
    expect(popup.querySelector('.ui5-datepicker-months')).not.toBeNull()
    expect(document.activeElement).toBe(popup.querySelector('.ui5-datepicker-months [tabindex="0"]'))
    wrapper.unmount()
  }, 10000)

  it('does not emit property updates when DatePicker setters receive their current values', () => {
    const date = new Date(2026, 3, 15)
    const wrapper = mount(Ui5DatePicker, {
      props: {
        locale: 'en-US',
        width: '24rem',
        hideInput: true,
        showFooter: true,
        showCurrentDateButton: true,
        calendarWeekNumbering: 'ISO_8601',
        displayFormatType: 'Islamic',
        secondaryCalendarType: 'Islamic',
        initialFocusedDateValue: date,
        legend: 'calendar-legend',
      },
    })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi

    api.setWidth('24rem')
    api.setHideInput(true)
    api.setShowFooter(true)
    api.setShowCurrentDateButton(true).setCurrentDateButton(true)
    api.setCalendarWeekNumbering('ISO_8601')
    api.setDisplayFormatType('Islamic')
    api.setSecondaryCalendarType('Islamic')
    api.setInitialFocusedDateValue(new Date(date))
    api.setLegend('calendar-legend')

    for (const event of [
      'update:width',
      'update:hideInput',
      'update:showFooter',
      'update:showCurrentDateButton',
      'update:calendarWeekNumbering',
      'update:displayFormatType',
      'update:secondaryCalendarType',
      'update:initialFocusedDateValue',
      'update:legend',
    ]) {
      expect(wrapper.emitted(event), event).toBeUndefined()
    }
    wrapper.unmount()
  })

  it('exposes inherited dateValue accessors and synchronizes the string model', () => {
    const wrapper = mount(Ui5DatePicker, {
      props: {
        locale: 'en-US',
        modelValue: '20260415',
        valueFormat: 'yyyyMMdd',
        displayFormat: 'dd.MM.yyyy',
      },
    })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi
    const selectedDate = new Date(2026, 3, 20, 15, 30)

    expect(api.getDateValue()).toEqual(new Date(2026, 3, 15))
    expect(api.setDateValue(selectedDate).getDateValue()).toEqual(selectedDate)
    expect(wrapper.emitted('update:modelValue')?.[0]?.[0]).toBe('20260420')
    expect(wrapper.emitted('update:dateValue')?.[0]?.[0]).toEqual(selectedDate)

    const changedTime = new Date(2026, 3, 20, 18, 45)
    expect(api.setDateValue(changedTime).getDateValue()).toEqual(changedTime)
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1)
    expect(wrapper.emitted('update:dateValue')?.[1]?.[0]).toEqual(changedTime)

    expect(api.setDateValue(null).getDateValue()).toBeNull()
    expect(wrapper.emitted('update:modelValue')?.[1]?.[0]).toBe('')
    expect(wrapper.emitted('update:dateValue')?.[2]?.[0]).toBeNull()
    const invalidDate = new Date(Number.NaN)
    expect(api.setDateValue(invalidDate).getDateValue()).toBe(invalidDate)
    wrapper.unmount()
  })

  it('exposes inherited value accessors with date parsing and validity updates', () => {
    const wrapper = mount(Ui5DatePicker, {
      props: {
        locale: 'en-US',
        modelValue: '20260415',
        valueFormat: 'yyyyMMdd',
        displayFormat: 'dd.MM.yyyy',
      },
    })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi

    expect(api.getValue()).toBe('20260415')
    expect(api.setValue('20260418').getValue()).toBe('20260418')
    expect(api.getDateValue()).toEqual(new Date(2026, 3, 18))
    expect(api.isValidValue()).toBe(true)
    expect(wrapper.emitted('update:modelValue')?.[0]?.[0]).toBe('20260418')

    api.setValue('not-a-date')
    expect(api.getValue()).toBe('not-a-date')
    expect(api.getDateValue()).toBeNull()
    expect(api.isValidValue()).toBe(false)
    expect(api.getFormFormattedValue()).toBe('')

    api.setValue('')
    expect(api.isValidValue()).toBe(true)
    wrapper.unmount()
  })

  it('supports hideInput and opens by an external control with focus returned after selection', async () => {
    const wrapper = mount(Ui5DatePicker, {
      attachTo: document.body,
      props: { modelValue: '2026-01-10', locale: 'en-US', hideInput: true },
    })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi
    const opener = document.createElement('button')
    opener.textContent = 'Choose date'
    document.body.append(opener)
    opener.getBoundingClientRect = () => ({
      x: 24,
      y: 80,
      left: 24,
      top: 80,
      right: 124,
      bottom: 120,
      width: 100,
      height: 40,
      toJSON: () => ({}),
    })

    expect(wrapper.get('.sapMInputBase').classes()).toContain('sapMDatePickerHiddenInput')
    expect(api.getHideInput()).toBe(true)
    api.openBy(opener)
    await nextTick()

    const popup = document.body.querySelector<HTMLElement>('.ui5-vue-datepicker-popup')!
    expect(wrapper.emitted('open')).toHaveLength(1)
    expect(popup.style.left).toBe('24px')
    expect(popup.style.top).toBe('121px')
    popup.querySelector<HTMLElement>('[data-date="2026-01-11"]')?.click()
    await nextTick()

    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['2026-01-11'])
    expect(document.activeElement).toBe(opener)
    expect(wrapper.find('.ui5-vue-datepicker-popup').exists()).toBe(false)
    opener.remove()
    wrapper.unmount()
  })

  it('sets hideInput through the fluent API and forwards the Vue update event', async () => {
    const wrapper = mount(Ui5DatePicker)
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi

    api.setHideInput(true).getHideInput()
    await nextTick()

    expect(api.getHideInput()).toBe(true)
    expect(wrapper.get('.sapMInputBase').classes()).toContain('sapMDatePickerHiddenInput')
    expect(wrapper.emitted('update:hideInput')).toEqual([[true]])
    expect(api.getMetadata().getName()).toBe('sap.m.DatePicker')
    wrapper.unmount()
  })

  it('stages calendar selection until footer confirmation and discards it on cancel', async () => {
    const wrapper = mount(Ui5DatePicker, {
      attachTo: document.body,
      props: { modelValue: '2026-01-10', locale: 'en-US', showFooter: true },
    })

    await wrapper.get('.ui5-datepicker-trigger').trigger('click')
    await nextTick()
    const popup = document.body.querySelector('.ui5-vue-datepicker-popup')!
    expect(popup.querySelector('.ui5-vue-datepicker-footer')?.textContent).toContain('OK')
    expect(popup.querySelector('.ui5-vue-datepicker-footer')?.textContent).toContain('Cancel')
    popup.querySelector<HTMLElement>('[data-date="2026-01-11"]')?.click()
    await nextTick()

    expect(popup.querySelector('.ui5-vue-datepicker-footer')).not.toBeNull()
    expect(popup.querySelector('[data-date="2026-01-11"]')?.getAttribute('aria-selected')).toBe('true')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()
    popup.querySelectorAll<HTMLButtonElement>('.ui5-vue-datepicker-footer button')[1]!.click()
    await nextTick()

    expect(document.body.querySelector('.ui5-vue-datepicker-popup')).toBeNull()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    await wrapper.get('.ui5-datepicker-trigger').trigger('click')
    await nextTick()
    const reopenedPopup = document.body.querySelector('.ui5-vue-datepicker-popup')!
    reopenedPopup.querySelector<HTMLElement>('[data-date="2026-01-12"]')?.click()
    await nextTick()
    reopenedPopup.querySelector<HTMLButtonElement>('.ui5-vue-datepicker-footer button')?.click()
    await nextTick()

    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['2026-01-12'])
    expect(wrapper.emitted('change')?.at(-1)?.slice(0, 2)).toEqual(['2026-01-12', true])
    expect(document.body.querySelector('.ui5-vue-datepicker-popup')).toBeNull()
    wrapper.unmount()
  })

  it('sets showFooter through the fluent API and forwards the Vue update event', async () => {
    const wrapper = mount(Ui5DatePicker)
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi

    api.setShowFooter(true)
    await nextTick()

    expect(api.getShowFooter()).toBe(true)
    expect(wrapper.emitted('update:showFooter')).toEqual([[true]])
    wrapper.unmount()
  })

  it('renders the Today shortcut, navigates without selecting, and supports both UI5 setters', async () => {
    const wrapper = mount(Ui5DatePicker, { attachTo: document.body, props: { modelValue: '2026-01-10', locale: 'en-US', showCurrentDateButton: true } })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi

    await wrapper.get('.ui5-datepicker-trigger').trigger('click')
    await nextTick()
    const popup = document.body.querySelector('.ui5-vue-datepicker-popup')!
    const todayButton = popup.querySelector<HTMLButtonElement>('.sapUiCalHead .sapUiCalHeadToday')!
    expect(todayButton).toBeTruthy()
    todayButton.click()
    await nextTick()

    const now = new Date()
    const expectedToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()
    expect(popup.querySelector(`[data-date="${expectedToday}"]`)?.getAttribute('tabindex')).toBe('0')
    expect((wrapper.get('input').element as HTMLInputElement).value).toBe('Jan 10, 2026')

    api.setCurrentDateButton(false)
    await nextTick()
    expect(api.getShowCurrentDateButton()).toBe(false)
    expect(wrapper.emitted('update:showCurrentDateButton')).toEqual([[false]])

    api.setShowCurrentDateButton(true)
    await nextTick()
    expect(api.getShowCurrentDateButton()).toBe(true)
    expect(wrapper.emitted('update:showCurrentDateButton')).toEqual([[false], [true]])
    wrapper.unmount()
  })

  it('uses pinned locale messages for calendar navigation and describes the year range', async () => {
    const wrapper = mount(Ui5DatePicker, { attachTo: document.body, props: { modelValue: '2026-04-15', locale: 'de-DE', showCurrentDateButton: true, ariaLabel: 'Lieferdatum' } })
    expect(wrapper.get('.ui5-datepicker-trigger').attributes('aria-label')).toBe('Auswahl öffnen')
    await wrapper.get('.ui5-datepicker-trigger').trigger('click')
    await nextTick()
    const popup = document.body.querySelector('.ui5-vue-datepicker-popup')!
    const popupLabelId = popup.getAttribute('aria-labelledby')!
    expect(popup.getAttribute('role')).toBe('dialog')
    expect(document.getElementById(popupLabelId)?.textContent).toBe('Datum für Lieferdatum auswählen')

    expect(popup.querySelector('.sapUiCalHeadPrev')?.getAttribute('aria-label')).toBe('Vorheriger Monat')
    expect(popup.querySelector('.sapUiCalHeadNext')?.getAttribute('aria-label')).toBe('Nächster Monat')
    expect(popup.querySelector('.sapUiCalHeadToday')?.getAttribute('aria-label')).toBe('Heute')
    expect(popup.querySelector('.sapUiCalDummy')?.getAttribute('aria-label')).toBe('Kalenderwoche')

    ;(popup.querySelector('.sapUiCalHeadB1') as HTMLButtonElement).click()
    await nextTick()
    expect(popup.querySelector('.sapUiCalHeadPrev')?.getAttribute('aria-label')).toBe('Vorheriges Jahr')

    ;(popup.querySelector('.sapUiCalHeadB') as HTMLButtonElement).click()
    await nextTick()
    expect(popup.querySelector('.sapUiCalHeadPrev')?.getAttribute('aria-label')).toBe('Vorheriger Jahresbereich')
    const yearRangeButton = popup.querySelector('.sapUiCalHeadB') as HTMLButtonElement
    const yearRangeLabel = yearRangeButton.textContent?.trim()
    expect(yearRangeLabel).toMatch(/\d/)
    expect(yearRangeButton.getAttribute('aria-label')).toBe(yearRangeLabel)

    wrapper.unmount()
  }, 15_000)

  it('renders special DateTypeRange markers and exposes the aggregation lifecycle', async () => {
    const release = { startDate: new Date(2026, 0, 10), type: 'Type03' as const, tooltip: 'Release', ariaHasPopup: 'Dialog' as const }
    const maintenance = { startDate: new Date(2026, 0, 12), endDate: new Date(2026, 0, 13), type: 'Type04' as const, color: '#e9730c' }
    const wrapper = mount(Ui5DatePicker, {
      attachTo: document.body,
      props: { modelValue: '2026-01-10', locale: 'en-US', specialDates: [release] },
    })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi

    expect(api.getMetadata().getAggregation('specialDates')).toMatchObject({
      name: 'specialDates',
      type: 'sap.ui.unified.DateTypeRange',
      multiple: true,
      singularName: 'specialDate',
    })
    await wrapper.get('.ui5-datepicker-trigger').trigger('click')
    await nextTick()
    let popup = document.body.querySelector('.ui5-vue-datepicker-popup')!
    const releaseCell = popup.querySelector<HTMLElement>('[data-date="2026-01-10"]')!
    expect(releaseCell.classList).toContain('sapUiCalItemType03')
    expect(releaseCell.getAttribute('title')).toBe('Release')
    expect(releaseCell.getAttribute('aria-haspopup')).toBe('dialog')
    expect(releaseCell.querySelector('.sapUiCalSpecialDate')).not.toBeNull()

    expect(api.indexOfSpecialDate(release)).toBe(0)
    api.addSpecialDate(maintenance)
    api.insertSpecialDate({ ...maintenance, startDate: new Date(2026, 0, 14), endDate: undefined, type: 'Type05' }, 1)
    await nextTick()
    expect(api.getSpecialDates()).toHaveLength(3)
    expect(popup.querySelector('[data-date="2026-01-12"]')?.classList).toContain('sapUiCalItemType04')
    expect((popup.querySelector('[data-date="2026-01-12"] .sapUiCalSpecialDate') as HTMLElement).style.backgroundColor).toBe('rgb(233, 115, 12)')
    expect(wrapper.emitted('update:specialDates')).toHaveLength(2)

    expect(api.removeSpecialDate(release)).toMatchObject({ type: 'Type03', tooltip: 'Release' })
    expect(api.removeAllSpecialDates()).toHaveLength(2)
    expect(api.getSpecialDates()).toEqual([])
    api.addSpecialDate(release)
    await nextTick()
    popup = document.body.querySelector('.ui5-vue-datepicker-popup')!
    expect(popup.querySelector('[data-date="2026-01-10"]')?.classList).toContain('sapUiCalItemType03')
    api.destroySpecialDates()
    expect(api.getSpecialDates()).toEqual([])
    wrapper.unmount()
  })

  it('preserves special-date aggregation object identity', () => {
    const release = { startDate: new Date(2026, 3, 17), type: 'Type03' as const }
    const maintenance = { startDate: new Date(2026, 3, 21), type: 'Type04' as const }
    const equalButDifferentRange = { startDate: new Date(2026, 3, 17), type: 'Type03' as const }
    const wrapper = mount(Ui5DatePicker, { props: { specialDates: [release] } })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi

    expect(api.getSpecialDates()[0]).toBe(release)
    expect((api.getAggregation('specialDates') as typeof release[])[0]).toBe(release)
    expect(api.indexOfSpecialDate(release)).toBe(0)
    expect(api.indexOfSpecialDate(equalButDifferentRange)).toBe(-1)

    api.addSpecialDate(maintenance)
    expect(api.getSpecialDates()[1]).toBe(maintenance)
    expect(api.removeSpecialDate(maintenance)).toBe(maintenance)
    expect(api.removeAllSpecialDates()[0]).toBe(release)
    expect(api.removeAllSpecialDates()).toEqual([])

    wrapper.unmount()
  })

  it('renders special DateTypeRange values created in another realm', async () => {
    const iframe = document.createElement('iframe')
    document.body.append(iframe)
    const ForeignDate = (iframe.contentWindow as Window & typeof globalThis).Date
    const specialDate = { startDate: new ForeignDate(2026, 0, 10) as unknown as Date, type: 'Type03' as const }
    const wrapper = mount(Ui5DatePicker, {
      attachTo: document.body,
      props: { modelValue: '2026-01-10', locale: 'en-US', specialDates: [specialDate] },
    })

    await wrapper.get('.ui5-datepicker-trigger').trigger('click')
    await nextTick()

    expect(document.body.querySelector('[data-date="2026-01-10"]')?.classList).toContain('sapUiCalItemType03')
    wrapper.unmount()
    iframe.remove()
  })

  it('uses the pinned sap.m footer labels for exact locales and language fallback', () => {
    expect(getUi5DatePickerFooterLabels('de-AT')).toEqual({ confirm: 'OK', cancel: 'Abbrechen' })
    expect(getUi5DatePickerFooterLabels('fr-CA')).toEqual({ confirm: 'OK', cancel: 'Annuler' })
    expect(getUi5DatePickerFooterLabels('zh-CN')).toEqual({ confirm: '确定', cancel: '取消' })
    expect(getUi5DatePickerFooterLabels('en-US')).toEqual({ confirm: 'OK', cancel: 'Cancel' })
  })

  it('updates its bound ISO date when a calendar day is selected and enforces bounds', async () => {
    const wrapper = mount(Ui5DatePicker, {
      props: {
        modelValue: '2026-01-10',
        locale: 'en-US',
        minDate: '2026-01-10',
        maxDate: '2026-01-20',
      },
    })

    await wrapper.get('.ui5-datepicker-trigger').trigger('click')
    await nextTick()
    const popup = document.body.querySelector('.ui5-vue-datepicker-popup')!
    expect(popup.querySelector('[data-date="2026-01-10"]')?.tagName).toBe('DIV')
    expect(popup.querySelector('.sapUiCalMonthView')?.classList.contains('sapUiCalNoWeekNum')).toBe(false)
    expect(popup.querySelector('.sapUiCalWeekNum')?.getAttribute('role')).toBe('rowheader')
    expect(popup.querySelector('.sapUiCalMonthView .sapUiCalRow')).toBeNull()
    expect(popup.querySelector('[data-date="2026-01-09"]')?.getAttribute('aria-disabled')).toBe('true')
    expect(popup.querySelector('[data-date="2026-01-09"]')?.getAttribute('tabindex')).toBe('-1')

    popup.querySelector<HTMLElement>('[data-date="2026-01-11"]')?.click()
    await nextTick()

    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['2026-01-11'])
    expect(wrapper.emitted('change')?.[0]?.[0]).toBe('2026-01-11')
    expect(document.body.querySelector('.ui5-vue-datepicker-popup')).toBeNull()
  })

  it('supports a Date object model through dateValue and keeps the string model synchronized', async () => {
    const selectedDate = new Date(2026, 0, 10)
    const wrapper = mount(Ui5DatePicker, { props: { dateValue: selectedDate, locale: 'en-US' } })
    expect((wrapper.get('input').element as HTMLInputElement).value).toBe('Jan 10, 2026')

    await wrapper.get('.ui5-datepicker-trigger').trigger('click')
    await nextTick()
    const popup = document.body.querySelector('.ui5-vue-datepicker-popup')!
    expect(popup.querySelector('[data-date="2026-01-10"]')?.getAttribute('aria-selected')).toBe('true')
    popup.querySelector<HTMLElement>('[data-date="2026-01-11"]')?.click()
    await nextTick()

    expect(wrapper.emitted('update:dateValue')?.[0]).toEqual([new Date(2026, 0, 11)])
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['2026-01-11'])
    wrapper.unmount()
  })

  it('preserves years below 100 in the inherited dateValue model', () => {
    const dateValue = new Date(0)
    dateValue.setFullYear(1, 0, 2)
    dateValue.setHours(0, 0, 0, 0)
    const wrapper = mount(Ui5DatePicker, { props: { locale: 'en-US' } })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi

    api.setDateValue(dateValue)
    expect(api.getValue()).toBe('0001-01-02')
    expect(api.getDateValue()?.getFullYear()).toBe(1)
    expect(api.getDateValue()?.getMonth()).toBe(0)
    expect(api.getDateValue()?.getDate()).toBe(2)
    api.setMinDate(dateValue)
    expect(api.getMinDate()?.getFullYear()).toBe(1)
    expect(api.getMinDate()?.getMonth()).toBe(0)
    expect(api.getMinDate()?.getDate()).toBe(2)
    const lastSupportedDate = new Date(0)
    lastSupportedDate.setFullYear(9999, 11, 31)
    lastSupportedDate.setHours(0, 0, 0, 0)
    api.setMaxDate(lastSupportedDate)
    api.setDateValue(lastSupportedDate)
    expect(api.getValue()).toBe('9999-12-31')
    expect(api.getDateValue()?.getFullYear()).toBe(9999)
    expect(api.getMaxDate()?.getFullYear()).toBe(9999)
    wrapper.unmount()
  })

  it('parses and emits valueFormat strings independently of the display format', async () => {
    const wrapper = mount(Ui5DatePicker, {
      props: { modelValue: '20260110', valueFormat: 'yyyyMMdd', displayFormat: 'dd.MM.yyyy', locale: 'de-DE' },
    })
    expect((wrapper.get('input').element as HTMLInputElement).value).toBe('10.01.2026')
    await wrapper.get('.ui5-datepicker-trigger').trigger('click')
    await nextTick()
    const popup = document.body.querySelector('.ui5-vue-datepicker-popup')!
    expect(popup.querySelector('[data-date="2026-01-10"]')?.getAttribute('aria-selected')).toBe('true')
    popup.querySelector<HTMLElement>('[data-date="2026-01-11"]')?.click()
    await nextTick()
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['20260111'])
    expect(wrapper.emitted('change')?.at(-1)?.slice(0, 2)).toEqual(['20260111', true])
    wrapper.unmount()
  })

  it('resolves two-digit valueFormat years using OpenUI5 century boundaries', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 0, 1, 12))
    const cases = [
      ['00', 2000],
      ['49', 2049],
      ['50', 2050],
      ['55', 2055],
      ['56', 1956],
      ['99', 1999],
    ] as const

    for (const [text, expectedYear] of cases) {
      const wrapper = mount(Ui5DatePicker, {
        props: { modelValue: `${text}-01-01`, valueFormat: 'yy-MM-dd', locale: 'en-US' },
      })
      const api = wrapper.vm as unknown as Ui5DatePickerPublicApi
      expect(api.getDateValue()?.getFullYear(), text).toBe(expectedYear)
      wrapper.unmount()
    }
    vi.useRealTimers()
  })

  it('reparses the value model when the valueFormat prop or setter changes', async () => {
    const wrapper = mount(Ui5DatePicker, {
      props: {
        modelValue: '04/05/2026',
        valueFormat: 'MM/dd/yyyy',
        dateValue: new Date(2026, 3, 5),
        displayFormat: 'MM/dd/yyyy',
        locale: 'en-US',
      },
    })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi

    expect([api.getDateValue()?.getFullYear(), api.getDateValue()?.getMonth(), api.getDateValue()?.getDate()]).toEqual([2026, 3, 5])
    await wrapper.setProps({ valueFormat: 'dd/MM/yyyy' })
    expect([api.getDateValue()?.getFullYear(), api.getDateValue()?.getMonth(), api.getDateValue()?.getDate()]).toEqual([2026, 4, 4])
    api.setValueFormat('MM/dd/yyyy')
    expect([api.getDateValue()?.getFullYear(), api.getDateValue()?.getMonth(), api.getDateValue()?.getDate()]).toEqual([2026, 3, 5])
    expect(wrapper.emitted('update:dateValue')).toHaveLength(2)
    expect(api.getValue()).toBe('04/05/2026')
    wrapper.unmount()
  })

  it('parses quoted valueFormat literals and standalone textual month fields', () => {
    const wrapper = mount(Ui5DatePicker, {
      props: {
        modelValue: '2026yearAprday15',
        valueFormat: 'yyyy\'year\'LLL\'day\'dd',
        displayFormat: 'MM/dd/yyyy',
        locale: 'en-US',
      },
    })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi

    expect([api.getDateValue()?.getFullYear(), api.getDateValue()?.getMonth(), api.getDateValue()?.getDate()]).toEqual([2026, 3, 15])
    expect((wrapper.get('input').element as HTMLInputElement).value).toBe('04/15/2026')
    api.setDateValue(new Date(2026, 4, 2))
    expect(api.getValue()).toBe('2026yearMayday02')
    wrapper.unmount()
  })

  it('validates weekday fields when parsing a valueFormat pattern', () => {
    const wrapper = mount(Ui5DatePicker, {
      props: { modelValue: 'Wed, 2026-04-15', valueFormat: 'EEE, yyyy-MM-dd', displayFormat: 'MM/dd/yyyy', locale: 'en-US' },
    })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi

    expect([api.getDateValue()?.getFullYear(), api.getDateValue()?.getMonth(), api.getDateValue()?.getDate()]).toEqual([2026, 3, 15])
    wrapper.unmount()
  })

  it('formats and parses CLDR quarter patterns', () => {
    const wrapper = mount(Ui5DatePicker, {
      props: {
        modelValue: '2026 2nd quarter',
        valueFormat: 'yyyy QQQQ',
        displayFormat: 'yyyy-MM-dd',
        locale: 'en-US',
      },
    })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi

    expect([api.getDateValue()?.getFullYear(), api.getDateValue()?.getMonth(), api.getDateValue()?.getDate()]).toEqual([2026, 3, 1])
    api.setDateValue(new Date(2026, 6, 9))
    expect(api.getValue()).toBe('2026 3rd quarter')
    wrapper.unmount()
  })

  it('formats and parses week-year patterns with locale week numbering', () => {
    const wrapper = mount(Ui5DatePicker, {
      props: {
        modelValue: '2026-W16-4',
        valueFormat: 'Y-\'W\'ww-u',
        displayFormat: 'yyyy-MM-dd',
        locale: 'en-US',
      },
    })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi

    expect([api.getDateValue()?.getFullYear(), api.getDateValue()?.getMonth(), api.getDateValue()?.getDate()]).toEqual([2026, 3, 15])
    api.setDateValue(new Date(2026, 3, 15))
    expect(api.getValue()).toBe('2026-W16-4')
    wrapper.unmount()
  })

  it('formats and parses localized wide and narrow calendar-week labels', () => {
    const narrow = mount(Ui5DatePicker, {
      props: {
        modelValue: 'KW 16 2026-3',
        valueFormat: 'www Y-u',
        displayFormat: 'yyyy-MM-dd',
        locale: 'de-DE',
      },
    })
    const narrowApi = narrow.vm as unknown as Ui5DatePickerPublicApi

    expect([narrowApi.getDateValue()?.getFullYear(), narrowApi.getDateValue()?.getMonth(), narrowApi.getDateValue()?.getDate()]).toEqual([2026, 3, 15])
    narrowApi.setDateValue(new Date(2026, 3, 15))
    expect(narrowApi.getValue()).toBe('KW 16 2026-3')
    narrow.unmount()

    const wide = mount(Ui5DatePicker, {
      props: {
        modelValue: 'Kalenderwoche 16 2026-3',
        valueFormat: 'wwww Y-u',
        displayFormat: 'yyyy-MM-dd',
        locale: 'de-DE',
      },
    })
    const wideApi = wide.vm as unknown as Ui5DatePickerPublicApi

    expect([wideApi.getDateValue()?.getFullYear(), wideApi.getDateValue()?.getMonth(), wideApi.getDateValue()?.getDate()]).toEqual([2026, 3, 15])
    wideApi.setDateValue(new Date(2026, 3, 15))
    expect(wideApi.getValue()).toBe('Kalenderwoche 16 2026-3')
    wide.unmount()
  })

  it('uses DateFormat defaults for missing valueFormat date fields', () => {
    const yearOnly = mount(Ui5DatePicker, { props: { modelValue: '2026', valueFormat: 'yyyy', locale: 'en-US' } })
    const yearOnlyApi = yearOnly.vm as unknown as Ui5DatePickerPublicApi
    expect([yearOnlyApi.getDateValue()?.getFullYear(), yearOnlyApi.getDateValue()?.getMonth(), yearOnlyApi.getDateValue()?.getDate()]).toEqual([2026, 0, 1])
    yearOnly.unmount()

    const monthOnly = mount(Ui5DatePicker, { props: { modelValue: '05', valueFormat: 'MM', locale: 'en-US' } })
    const monthOnlyApi = monthOnly.vm as unknown as Ui5DatePickerPublicApi
    expect([monthOnlyApi.getDateValue()?.getFullYear(), monthOnlyApi.getDateValue()?.getMonth(), monthOnlyApi.getDateValue()?.getDate()]).toEqual([1970, 4, 1])
    monthOnly.unmount()
  })

  it('opens from the keyboard, moves the active day and closes with Escape', async () => {
    const wrapper = mount(Ui5DatePicker, { attachTo: document.body, props: { modelValue: '2026-01-10', locale: 'en-US' } })

    ;(wrapper.get('input').element as HTMLInputElement).focus()
    await wrapper.get('input').trigger('keydown', { key: 'ArrowDown' })
    expect(document.body.querySelector('.ui5-vue-datepicker-popup')).toBeNull()
    await wrapper.get('input').trigger('keydown', { key: 'ArrowDown', altKey: true })
    await nextTick()
    const popup = document.body.querySelector('.ui5-vue-datepicker-popup')!
    expect(popup.querySelector('[data-date="2026-01-10"]')?.getAttribute('tabindex')).toBe('0')

    popup.querySelector<HTMLElement>('[data-date="2026-01-10"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    await nextTick()
    expect(popup.querySelector('[data-date="2026-01-11"]')?.getAttribute('tabindex')).toBe('0')

    popup.querySelector<HTMLElement>('[data-date="2026-01-11"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await nextTick()
    expect(document.body.querySelector('.ui5-vue-datepicker-popup')).toBeNull()
    expect(wrapper.get('input').element).toBe(document.activeElement)
    wrapper.unmount()
  })

  it('closes the popup with Escape when focus is on a calendar header control', async () => {
    const wrapper = mount(Ui5DatePicker, { attachTo: document.body, props: { modelValue: '2026-01-10', locale: 'en-US' } })
    await wrapper.get('.ui5-datepicker-trigger').trigger('click')
    await nextTick()
    const popup = document.body.querySelector<HTMLElement>('.ui5-vue-datepicker-popup')!
    const previousMonth = popup.querySelector<HTMLElement>('.sapUiCalHeadPrev')!
    previousMonth.focus()
    previousMonth.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    await nextTick()

    expect(document.body.querySelector('.ui5-vue-datepicker-popup')).toBeNull()
    expect(wrapper.get('input').element).toBe(document.activeElement)
    wrapper.unmount()
  })

  it('closes on outside pointer input, reclamps after resize, and dismisses on scroll', async () => {
    const originalInnerWidth = window.innerWidth
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1024 })
    const anchor = document.createElement('button')
    document.body.append(anchor)
    vi.spyOn(anchor, 'getBoundingClientRect').mockReturnValue({
      x: 800,
      y: 120,
      width: 100,
      height: 32,
      top: 120,
      right: 900,
      bottom: 152,
      left: 800,
      toJSON: () => ({}),
    } as DOMRect)
    const wrapper = mount(Ui5DatePicker, { attachTo: document.body, props: { modelValue: '2026-01-10', locale: 'en-US' } })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi
    api.openBy(anchor)
    await nextTick()

    const popup = document.body.querySelector<HTMLElement>('.ui5-vue-datepicker-popup')!
    expect(popup.style.left).toBe('701px')

    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 300 })
    window.dispatchEvent(new Event('resize'))
    await nextTick()
    expect(popup.style.left).toBe('0px')

    const outside = document.createElement('button')
    document.body.append(outside)
    outside.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await nextTick()
    expect(document.body.querySelector('.ui5-vue-datepicker-popup')).toBeNull()

    api.openBy(anchor)
    await nextTick()
    window.dispatchEvent(new Event('scroll'))
    await nextTick()
    expect(document.body.querySelector('.ui5-vue-datepicker-popup')).toBeNull()

    wrapper.unmount()
    anchor.remove()
    outside.remove()
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalInnerWidth })
  })

  it('aligns the popup to the field inline end in RTL', async () => {
    const originalInnerWidth = window.innerWidth
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1024 })
    document.documentElement.dir = 'rtl'
    const anchor = document.createElement('button')
    document.body.append(anchor)
    vi.spyOn(anchor, 'getBoundingClientRect').mockReturnValue({
      x: 800,
      y: 120,
      width: 100,
      height: 32,
      top: 120,
      right: 900,
      bottom: 152,
      left: 800,
      toJSON: () => ({}),
    } as DOMRect)
    const wrapper = mount(Ui5DatePicker, { attachTo: document.body, props: { modelValue: '2026-01-10', locale: 'ar' } })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi
    api.openBy(anchor)
    await nextTick()

    const popup = document.body.querySelector<HTMLElement>('.ui5-vue-datepicker-popup')!
    expect(popup.style.left).toBe('578px')

    wrapper.unmount()
    anchor.remove()
    document.documentElement.dir = ''
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalInnerWidth })
  })

  it('uses the full-screen phone dialog shell and localized action footer', async () => {
    vi.stubGlobal('navigator', {
      userAgent: 'Mozilla/5.0 (Linux; Android 15; Mobile) AppleWebKit/537.36 Mobile Safari/537.36',
      platform: 'Linux armv8l',
      maxTouchPoints: 5,
    })
    const wrapper = mount(Ui5DatePicker, {
      attachTo: document.body,
      props: { id: 'phone-date-picker', modelValue: '2026-04-15', locale: 'en-US', ariaLabel: 'Delivery date' },
    })
    expect(wrapper.get('input').attributes('readonly')).toBeDefined()
    expect(wrapper.get('input').attributes('aria-readonly')).toBe('false')
    expect(wrapper.get('input').attributes('aria-haspopup')).toBe('grid')
    expect(wrapper.get('input').attributes('aria-expanded')).toBeUndefined()
    expect(wrapper.get('input').attributes('aria-controls')).toBeUndefined()

    await wrapper.get('.ui5-datepicker-trigger').trigger('click')
    await nextTick()
    expect(wrapper.get('input').attributes('aria-expanded')).toBeUndefined()
    expect(wrapper.get('input').attributes('aria-controls')).toBeUndefined()
    expect(wrapper.get('.ui5-datepicker-trigger').attributes('aria-expanded')).toBeUndefined()
    expect(wrapper.get('.ui5-datepicker-trigger').attributes('aria-controls')).toBeUndefined()
    const popup = document.body.querySelector<HTMLElement>('.ui5-vue-datepicker-phone-dialog')!
    expect(popup.classList.contains('sapMDialogPhone')).toBe(true)
    expect(popup.getAttribute('aria-modal')).toBe('true')
    expect(document.body.querySelector('.ui5-vue-datepicker-phone-backdrop')).not.toBeNull()
    expect(popup.querySelector('.ui5-vue-datepicker-dialog-header')?.textContent).toContain('Delivery date')
    expect(popup.querySelector('.sapMDialogFooter')?.getAttribute('aria-label')).toBe('Footer')
    expect(popup.querySelectorAll('.ui5-vue-datepicker-footer button')).toHaveLength(2)
    expect(popup.querySelector('.ui5-vue-datepicker-footer button')?.hasAttribute('disabled')).toBe(false)

    const cancelButton = popup.querySelector<HTMLElement>('.ui5-vue-datepicker-footer button:last-child')!
    cancelButton.focus()
    cancelButton.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(popup.querySelector('button'))
    popup.querySelector('button')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    await nextTick()
    expect(document.body.querySelector('.ui5-vue-datepicker-phone-dialog')).toBeNull()
    expect(document.activeElement).toBe(wrapper.get('input').element)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    wrapper.unmount()
  })

  it('matches Calendar RTL arrows and Home/End day-grid navigation', async () => {
    const previousDirection = document.documentElement.dir
    document.documentElement.dir = 'rtl'
    const wrapper = mount(Ui5DatePicker, { attachTo: document.body, props: { modelValue: '2026-04-15', locale: 'en-US' } })

    await wrapper.get('input').trigger('keydown', { key: 'ArrowDown', altKey: true })
    await nextTick()
    const popup = document.body.querySelector('.ui5-vue-datepicker-popup')!
    const dispatchKey = async (date: string, key: string, modifiers: Partial<KeyboardEventInit> = {}) => {
      const cell = popup.querySelector<HTMLElement>(`[data-date="${date}"]`)!
      cell.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...modifiers }))
      await nextTick()
    }

    await dispatchKey('2026-04-15', 'ArrowRight')
    expect(popup.querySelector<HTMLElement>('[data-date="2026-04-14"]')?.tabIndex).toBe(0)
    await dispatchKey('2026-04-14', 'Home')
    expect(popup.querySelector<HTMLElement>('[data-date="2026-04-12"]')?.tabIndex).toBe(0)
    await dispatchKey('2026-04-12', 'End')
    expect(popup.querySelector<HTMLElement>('[data-date="2026-04-18"]')?.tabIndex).toBe(0)
    await dispatchKey('2026-04-18', 'Home', { ctrlKey: true })
    expect(popup.querySelector<HTMLElement>('[data-date="2026-03-29"]')?.tabIndex).toBe(0)
    expect(document.activeElement).toBe(popup.querySelector('[data-date="2026-03-29"]'))

    wrapper.unmount()
    document.documentElement.dir = previousDirection
  })

  it('activates the focused calendar gridcell with Enter', async () => {
    const wrapper = mount(Ui5DatePicker, { attachTo: document.body, props: { modelValue: '2026-01-10', locale: 'en-US' } })
    ;(wrapper.get('input').element as HTMLInputElement).focus()
    await wrapper.get('input').trigger('keydown', { key: 'ArrowDown', altKey: true })
    await nextTick()

    const cell = document.body.querySelector<HTMLElement>('.ui5-vue-datepicker-popup [data-date="2026-01-10"]')!
    expect(cell.tagName).toBe('DIV')
    cell.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
    const nextDay = document.body.querySelector<HTMLElement>('.ui5-vue-datepicker-popup [data-date="2026-01-11"]')!
    nextDay.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    await nextTick()

    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['2026-01-11'])
    expect(document.body.querySelector('.ui5-vue-datepicker-popup')).toBeNull()
    wrapper.unmount()
  })

  it('does not publish a duplicate change when Alt+ArrowDown accepts the current date', async () => {
    const wrapper = mount(Ui5DatePicker, { attachTo: document.body, props: { modelValue: '2026-01-10', locale: 'en-US' } })
    await wrapper.get('input').trigger('keydown', { key: 'ArrowDown', altKey: true })
    await nextTick()
    const selectedDay = document.body.querySelector<HTMLElement>('.ui5-vue-datepicker-popup [data-date="2026-01-10"]')!
    selectedDay.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', altKey: true, bubbles: true, cancelable: true }))
    await nextTick()

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()
    expect(document.body.querySelector('.ui5-vue-datepicker-popup')).toBeNull()
    wrapper.unmount()
  })

  it('uses roving focus and grid keyboard navigation in month and year pickers', async () => {
    const wrapper = mount(Ui5DatePicker, { attachTo: document.body, props: { modelValue: '2026-04-15', locale: 'en-US' } })
    await wrapper.get('.ui5-datepicker-trigger').trigger('click')
    await nextTick()
    const popup = document.body.querySelector('.ui5-vue-datepicker-popup')!

    ;(popup.querySelector('.sapUiCalHeadB1') as HTMLButtonElement).click()
    await nextTick()
    const monthGrid = popup.querySelector<HTMLElement>('.ui5-datepicker-months')!
    const april = monthGrid.querySelector<HTMLButtonElement>('[aria-selected="true"]')!
    expect(april.tabIndex).toBe(0)
    expect(monthGrid.querySelectorAll('[tabindex="0"]')).toHaveLength(1)
    april.focus()
    april.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }))
    expect(document.activeElement?.textContent?.trim()).toBe('March')
    ;(document.activeElement as HTMLButtonElement).dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }))
    expect(document.activeElement?.textContent?.trim()).toBe('January')
    ;(document.activeElement as HTMLButtonElement).dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }))
    expect(document.activeElement?.textContent?.trim()).toBe('April')

    ;(document.activeElement as HTMLButtonElement).click()
    await nextTick()
    ;(popup.querySelector('.sapUiCalHeadB2') as HTMLButtonElement).click()
    await nextTick()
    const yearGrid = popup.querySelector<HTMLElement>('.ui5-datepicker-years')!
    const selectedYear = yearGrid.querySelector<HTMLButtonElement>('[aria-selected="true"]')!
    selectedYear.focus()
    selectedYear.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
    expect(document.activeElement?.textContent?.trim()).toBe('2030')
    ;(document.activeElement as HTMLButtonElement).dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }))
    expect(document.activeElement?.textContent?.trim()).toBe('2028')
    ;(document.activeElement as HTMLButtonElement).dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }))
    expect(document.activeElement?.textContent?.trim()).toBe('2031')
    wrapper.unmount()
  }, 15_000)

  it('opens month-only and year-only display formats in their matching picker views', async () => {
    const monthPicker = mount(Ui5DatePicker, {
      attachTo: document.body,
      props: { modelValue: '2026-04-15', locale: 'en-US', displayFormat: 'yyyy-MM' },
    })
    await monthPicker.get('.ui5-datepicker-trigger').trigger('click')
    await nextTick()
    const monthPopup = document.body.querySelector('.ui5-vue-datepicker-popup')!
    expect(monthPopup.querySelector('.ui5-datepicker-months')).not.toBeNull()
    expect(monthPopup.querySelector('.sapUiCalMonthView')).toBeNull()
    const may = [...monthPopup.querySelectorAll<HTMLButtonElement>('.ui5-datepicker-months button')].find(button => button.textContent?.trim() === 'May')!
    may.click()
    await nextTick()
    expect(monthPicker.emitted('update:modelValue')?.at(-1)).toEqual(['2026-05-01'])
    monthPicker.unmount()

    const yearPicker = mount(Ui5DatePicker, {
      attachTo: document.body,
      props: { modelValue: '2026-04-15', locale: 'en-US', displayFormat: 'yyyy' },
    })
    await yearPicker.get('.ui5-datepicker-trigger').trigger('click')
    await nextTick()
    const yearPopup = document.body.querySelector('.ui5-vue-datepicker-popup')!
    expect(yearPopup.querySelector('.ui5-datepicker-years')).not.toBeNull()
    expect(yearPopup.querySelector('.sapUiCalMonthView')).toBeNull()
    const year2028 = [...yearPopup.querySelectorAll<HTMLButtonElement>('.ui5-datepicker-years button')].find(button => button.textContent?.trim() === '2028')!
    year2028.click()
    await nextTick()
    expect(yearPicker.emitted('update:modelValue')?.at(-1)).toEqual(['2028-01-01'])
    yearPicker.unmount()
  })

  it('matches DatePicker PageUp/PageDown shortcuts and calendar F4/Alt selection', async () => {
    const wrapper = mount(Ui5DatePicker, { attachTo: document.body, props: { modelValue: '2026-01-31', locale: 'en-US' } })
    const input = wrapper.get('input')
    await input.trigger('keydown', { key: 'PageUp' })
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['2026-02-01'])

    await input.trigger('keydown', { key: 'PageUp', shiftKey: true })
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['2026-03-01'])

    await input.trigger('keydown', { key: 'PageDown', ctrlKey: true })
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['2025-03-01'])

    await input.trigger('keydown', { key: 'F4' })
    await nextTick()
    const popup = document.body.querySelector('.ui5-vue-datepicker-popup')!
    const day = popup.querySelector<HTMLElement>('[data-date="2025-03-01"]')!
    day.dispatchEvent(new KeyboardEvent('keydown', { key: 'F4', bubbles: true, cancelable: true }))
    await nextTick()
    expect(popup.querySelector('.ui5-datepicker-months')).not.toBeNull()

    const month = popup.querySelector<HTMLElement>('.ui5-datepicker-months [aria-selected="true"]')!
    month.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', altKey: true, bubbles: true, cancelable: true }))
    await nextTick()
    expect(document.body.querySelector('.ui5-vue-datepicker-popup')).toBeNull()
    expect(input.element).toBe(document.activeElement)
    wrapper.unmount()

    const upperBound = mount(Ui5DatePicker, { props: { modelValue: '9999-12-31', locale: 'en-US' } })
    await upperBound.get('input').trigger('keydown', { key: 'PageUp' })
    expect(upperBound.emitted('update:modelValue')).toBeUndefined()
    const lowerBound = mount(Ui5DatePicker, { props: { modelValue: '0001-01-01', locale: 'en-US' } })
    await lowerBound.get('input').trigger('keydown', { key: 'PageDown' })
    expect(lowerBound.emitted('update:modelValue')).toBeUndefined()
    upperBound.unmount()
    lowerBound.unmount()
  })

  it('matches CalendarWeekNumbering modes and exposes the property API', async () => {
    const wrapper = mount(Ui5DatePicker, { props: { modelValue: '2026-04-15', locale: 'en-US', calendarWeekNumbering: 'ISO_8601' } })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi
    expect(api.getCalendarWeekNumbering()).toBe('ISO_8601')
    await wrapper.get('.ui5-datepicker-trigger').trigger('click')
    await nextTick()
    const popup = document.body.querySelector('.ui5-vue-datepicker-popup')!
    const weekdayCells = [...popup.querySelectorAll('.sapUiCalWH:not(.sapUiCalDummy)')]
    expect(weekdayCells[0]?.querySelector('[aria-hidden="true"]')?.textContent?.trim()).toBe('Mon')
    const fridayRow = popup.querySelector('[data-date="2026-04-17"]')?.closest('[role="row"]')
    expect(fridayRow?.querySelector('.sapUiCalWeekNum')?.textContent?.trim()).toBe('16')

    expect(api.setCalendarWeekNumbering('WesternTraditional').getCalendarWeekNumbering()).toBe('WesternTraditional')
    await nextTick()
    expect(api.getCalendarWeekNumbering()).toBe('WesternTraditional')
    expect(wrapper.emitted('update:calendarWeekNumbering')?.at(-1)).toEqual(['WesternTraditional'])
    expect(popup.querySelector('.sapUiCalWH:not(.sapUiCalDummy) [aria-hidden="true"]')?.textContent?.trim()).toBe('Sun')
    expect(() => api.setCalendarWeekNumbering('broken' as never)).toThrow(TypeError)
    wrapper.unmount()
  })

  it('matches PageUp/PageDown modifier behavior for reduced-precision formats', async () => {
    const monthPicker = mount(Ui5DatePicker, {
      props: { modelValue: '2026-04-15', locale: 'en-US', displayFormat: 'yyyy-MM' },
    })
    const monthInput = monthPicker.get('input')
    await monthInput.trigger('keydown', { key: 'PageUp' })
    expect(monthPicker.emitted('update:modelValue')).toBeUndefined()
    await monthInput.trigger('keydown', { key: 'PageUp', shiftKey: true })
    expect(monthPicker.emitted('update:modelValue')?.at(-1)).toEqual(['2026-05-15'])
    await monthInput.trigger('keydown', { key: 'PageDown', altKey: true })
    expect(monthPicker.emitted('update:modelValue')?.at(-1)).toEqual(['2025-05-15'])
    monthPicker.unmount()

    const yearPicker = mount(Ui5DatePicker, {
      props: { modelValue: '2026-04-15', locale: 'en-US', displayFormat: 'yyyy' },
    })
    const yearInput = yearPicker.get('input')
    await yearInput.trigger('keydown', { key: 'PageDown' })
    await yearInput.trigger('keydown', { key: 'PageUp', shiftKey: true })
    expect(yearPicker.emitted('update:modelValue')).toBeUndefined()
    await yearInput.trigger('keydown', { key: 'PageDown', ctrlKey: true, shiftKey: true })
    expect(yearPicker.emitted('update:modelValue')?.at(-1)).toEqual(['2025-04-15'])
    yearPicker.unmount()
  })

  it('renders and updates the secondary calendar day labels through the UI5 property API', async () => {
    const wrapper = mount(Ui5DatePicker, { attachTo: document.body, props: { modelValue: '2026-04-15', locale: 'en-US', secondaryCalendarType: 'Islamic' } })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi
    await wrapper.get('.ui5-datepicker-trigger').trigger('click')
    await nextTick()

    const popup = document.body.querySelector('.ui5-vue-datepicker-popup')!
    const monthView = popup.querySelector('.sapUiCalMonthView')!
    const secondaryLabel = popup.querySelector('[data-date="2026-04-15"] .sapUiCalItemSecText')
    const secondaryMonthFormatter = new Intl.DateTimeFormat('en-US', { calendar: 'islamic', month: 'short', timeZone: 'UTC' })
    const secondaryMonthStart = new Date(Date.UTC(2026, 3, 1))
    const secondaryMonthEnd = new Date(Date.UTC(2026, 4, 0))
    const secondaryYearFormatter = new Intl.DateTimeFormat('en-US', { calendar: 'islamic', year: 'numeric', timeZone: 'UTC' })
    const monthHeader = popup.querySelector('.sapUiCalHeadB1')!
    const yearHeader = popup.querySelector('.sapUiCalHeadB2')!
    expect(monthView.classList).toContain('sapUiCalMonthSecType')
    expect(secondaryLabel?.textContent).toBe(new Intl.DateTimeFormat('en-US', { calendar: 'islamic', day: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, 3, 15))))
    expect(monthHeader.querySelector('.sapUiCalHeadBAddText')?.textContent).toBe(secondaryMonthFormatter.formatRange(secondaryMonthStart, secondaryMonthEnd))
    expect(monthHeader.getAttribute('aria-label')).toContain(new Intl.DateTimeFormat('en-US', { calendar: 'islamic', month: 'long', timeZone: 'UTC' }).formatRange(secondaryMonthStart, secondaryMonthEnd))
    expect(yearHeader.querySelector('.sapUiCalHeadBAddText')?.textContent).toBe(secondaryYearFormatter.formatRange(secondaryMonthStart, secondaryMonthEnd))
    expect(yearHeader.getAttribute('aria-label')).toContain(secondaryYearFormatter.formatRange(secondaryMonthStart, secondaryMonthEnd))
    expect(api.getSecondaryCalendarType()).toBe('Islamic')

    api.setSecondaryCalendarType('Persian')
    await nextTick()
    expect(wrapper.emitted('update:secondaryCalendarType')).toEqual([['Persian']])
    expect(popup.querySelector('[data-date="2026-04-15"] .sapUiCalItemSecText')?.textContent).toBe(new Intl.DateTimeFormat('en-US', { calendar: 'persian', day: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, 3, 15))))
    expect(() => api.setSecondaryCalendarType('invalid' as never)).toThrow(TypeError)
    wrapper.unmount()
  })

  it('shows the secondary calendar year range in the year picker header', async () => {
    const wrapper = mount(Ui5DatePicker, { attachTo: document.body, props: { modelValue: '2026-04-15', locale: 'en-US', secondaryCalendarType: 'Islamic' } })
    await wrapper.get('.ui5-datepicker-trigger').trigger('click')
    await nextTick()
    document.body.querySelector<HTMLElement>('.ui5-vue-datepicker-popup .sapUiCalHeadB2')?.click()
    await nextTick()

    const popup = document.body.querySelector('.ui5-vue-datepicker-popup')!
    const yearRangeText = new Intl.DateTimeFormat('en-US', { calendar: 'islamic', year: 'numeric', timeZone: 'UTC' })
      .formatRange(new Date(Date.UTC(2016, 0, 1)), new Date(Date.UTC(2035, 11, 31)))
    const header = popup.querySelector('.sapUiCalHeadB')!
    expect(header.querySelector('.sapUiCalHeadBAddText')?.textContent).toBe(yearRangeText)
    expect(header.getAttribute('aria-label')).toContain(yearRangeText)
    wrapper.unmount()
  })

  it('sets minDate and maxDate through the UI5 API and updates disabled calendar days', async () => {
    const wrapper = mount(Ui5DatePicker, { attachTo: document.body, props: { modelValue: '2026-04-15', locale: 'en-US' } })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi
    const minDate = new Date(2026, 3, 16)
    const maxDate = new Date(2026, 3, 20)

    expect(api.getMinDate()).toBeNull()
    expect(api.getMaxDate()).toBeNull()
    api.setMinDate(minDate).setMaxDate(maxDate)
    await nextTick()
    expect(api.getMinDate()).toEqual(minDate)
    expect(api.getMaxDate()).toEqual(maxDate)
    expect(wrapper.emitted('update:minDate')).toEqual([[minDate]])
    expect(wrapper.emitted('update:maxDate')).toEqual([[maxDate]])

    api.setMinDate(new Date(2026, 3, 16)).setMaxDate(new Date(2026, 3, 20))
    await nextTick()
    expect(wrapper.emitted('update:minDate')).toEqual([[minDate]])
    expect(wrapper.emitted('update:maxDate')).toEqual([[maxDate]])
    expect(api.isValidValue()).toBe(false)

    await wrapper.get('.ui5-datepicker-trigger').trigger('click')
    await nextTick()
    const popup = document.body.querySelector('.ui5-vue-datepicker-popup')!
    expect(popup.querySelector('[data-date="2026-04-15"]')?.getAttribute('aria-disabled')).toBe('true')
    expect(popup.querySelector('[data-date="2026-04-15"]')?.classList.contains('sapUiCalItemDsbl')).toBe(true)
    expect(popup.querySelector('[data-date="2026-04-16"]')?.getAttribute('aria-disabled')).toBeNull()
    expect(popup.querySelector('[data-date="2026-04-21"]')?.getAttribute('aria-disabled')).toBe('true')
    expect(popup.querySelector('[data-date="2026-04-21"]')?.classList.contains('sapUiCalItemDsbl')).toBe(true)

    expect(() => api.setMinDate(new Date(Number.NaN))).toThrow(TypeError)
    expect(() => api.setMaxDate(new Date(10000, 0, 1))).toThrow(RangeError)
    api.setMinDate(null).setMaxDate(null)
    expect(api.getMinDate()).toBeNull()
    expect(api.getMaxDate()).toBeNull()
    const chainedBoundSetters = api.setMinDate(minDate).setMaxDate(maxDate)
    expect(chainedBoundSetters.getMaxDate()).toEqual(maxDate)
    const chainedBoundReset = api.setMinDate(undefined).setMaxDate(undefined)
    expect(chainedBoundReset.getMinDate()).toBeNull()
    expect(chainedBoundReset.getMaxDate()).toBeNull()
    expect(wrapper.emitted('update:minDate')).toEqual([[minDate], [null], [minDate], [null]])
    expect(wrapper.emitted('update:maxDate')).toEqual([[maxDate], [null], [maxDate], [null]])
    wrapper.unmount()
  })

  it('disables calendar navigation at min and max boundaries in each picker view', async () => {
    const wrapper = mount(Ui5DatePicker, {
      attachTo: document.body,
      props: {
        modelValue: '2026-04-24',
        locale: 'en-US',
        minDate: new Date(2026, 3, 20),
        maxDate: new Date(2026, 3, 30),
      },
    })
    await wrapper.get('.ui5-datepicker-trigger').trigger('click')
    await nextTick()

    const popup = document.body.querySelector<HTMLElement>('.ui5-vue-datepicker-popup')!
    const expectNavigationDisabled = () => {
      for (const selector of ['.sapUiCalHeadPrev', '.sapUiCalHeadNext']) {
        const button = popup.querySelector<HTMLButtonElement>(selector)!
        expect(button.disabled).toBe(true)
        expect(button.classList.contains('sapUiCalDsbl')).toBe(true)
        expect(button.getAttribute('tabindex')).toBe('-1')
      }
    }

    expectNavigationDisabled()
    const initialHeader = popup.querySelector('.sapUiCalHeadB1')?.textContent
    popup.querySelector<HTMLButtonElement>('.sapUiCalHeadPrev')!.click()
    popup.querySelector<HTMLButtonElement>('.sapUiCalHeadNext')!.click()
    await nextTick()
    expect(popup.querySelector('.sapUiCalHeadB1')?.textContent).toBe(initialHeader)

    popup.querySelector<HTMLButtonElement>('.sapUiCalHeadB1')!.click()
    await nextTick()
    expectNavigationDisabled()
    popup.querySelector<HTMLButtonElement>('.sapUiCalHeadB')!.click()
    await nextTick()
    expectNavigationDisabled()

    wrapper.unmount()
  })

  it('preserves minDate and maxDate time values like the UI5 properties', () => {
    const wrapper = mount(Ui5DatePicker)
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi
    const minDate = new Date(2026, 3, 16, 12, 34, 56)
    const maxDate = new Date(2026, 3, 20, 18, 25, 15)

    api.setMinDate(minDate).setMaxDate(maxDate)
    expect(api.getMinDate()).toBe(minDate)
    expect(api.getMaxDate()).toBe(maxDate)
    expect(wrapper.emitted('update:minDate')).toEqual([[minDate]])
    expect(wrapper.emitted('update:maxDate')).toEqual([[maxDate]])

    const sameDayDifferentTime = new Date(2026, 3, 16, 13, 34, 56)
    api.setMinDate(sameDayDifferentTime)
    expect(api.getMinDate()).toBe(sameDayDifferentTime)
    expect(wrapper.emitted('update:minDate')).toEqual([[minDate], [sameDayDifferentTime]])
    wrapper.unmount()
  })

  it('invalidates dateValue against the raw timestamp of a changed date bound', () => {
    const wrapper = mount(Ui5DatePicker)
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi
    const selectedDate = new Date(2026, 3, 16)

    api.setDateValue(selectedDate)
    expect(api.isValidValue()).toBe(true)
    api.setMinDate(new Date(2026, 3, 16, 12))
    expect(api.isValidValue()).toBe(false)
    wrapper.unmount()
  })

  it('returns the normalized minDate and maxDate when the bounds are reversed', () => {
    const wrapper = mount(Ui5DatePicker, {
      props: {
        locale: 'en-US',
        minDate: new Date(2026, 3, 20),
        maxDate: new Date(2026, 3, 10),
      },
    })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi

    expect(api.getMinDate()).toEqual(new Date(2026, 3, 10))
    expect(api.getMaxDate()).toEqual(new Date(2026, 3, 20))
    wrapper.unmount()
  })

  it('associates CalendarLegend and filters DatePicker special dates while a legend item has focus', async () => {
    const specialDates = [
      { startDate: new Date(2026, 3, 17), type: 'Type03' as const },
      { startDate: new Date(2026, 3, 18), type: 'Type04' as const },
    ]
    const Fixture = defineComponent({
      setup() {
        return () => h('div', [
          h(Ui5DatePicker, { id: 'date-picker-with-legend', locale: 'en-US', modelValue: '2026-04-15', specialDates, legend: 'date-picker-legend' }),
          h(Ui5CalendarLegend, { id: 'date-picker-legend', standardItems: [], items: [{ text: 'Release', type: 'Type03' }, { text: 'Maintenance', type: 'Type04' }] }),
        ])
      },
    })
    const wrapper = mount(Fixture, { attachTo: document.body })
    const picker = wrapper.getComponent(Ui5DatePicker)
    const api = picker.vm as unknown as Ui5DatePickerPublicApi
    await picker.get('.ui5-datepicker-trigger').trigger('click')
    await nextTick()
    const popup = document.body.querySelector('.ui5-vue-datepicker-popup')!

    expect(api.getMetadata().getAssociation('legend')).toMatchObject({ name: 'legend', type: 'sap.ui.core.Control', multiple: false })
    expect(api.getLegend()).toBe('date-picker-legend')
    expect(popup.querySelector('[data-date="2026-04-17"]')?.classList).toContain('sapUiCalItemType03')
    expect(popup.querySelector('[data-date="2026-04-18"]')?.classList).toContain('sapUiCalItemType04')

    wrapper.get<HTMLElement>('#date-picker-legend-item-0').element.focus()
    await nextTick()
    expect(popup.querySelector('[data-date="2026-04-17"]')?.classList).toContain('sapUiCalItemType03')
    expect(popup.querySelector('[data-date="2026-04-18"]')?.classList).not.toContain('sapUiCalItemType04')

    api.setLegend(null)
    await nextTick()
    expect(api.getLegend()).toBeNull()
    expect(picker.emitted('update:legend')).toEqual([[null]])
    expect(popup.querySelector('[data-date="2026-04-18"]')?.classList).toContain('sapUiCalItemType04')
    wrapper.unmount()
  })

  it('uses the pinned full-width default and updates width through the fluent API', async () => {
    const wrapper = mount(Ui5DatePicker)
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi

    expect(api.getWidth()).toBe('100%')
    api.setWidth('24rem')
    await nextTick()
    expect(api.getWidth()).toBe('24rem')
    expect(wrapper.get('.sapMDatePicker').attributes('style')).toContain('width: 24rem')
    expect(wrapper.get('.sapMInputBaseContentWrapper').attributes('style')).toContain('width: 100%')
    expect(wrapper.emitted('update:width')).toEqual([['24rem']])
    expect(() => api.setWidth('largest' as never)).toThrow('not a valid sap.ui.core.CSSSize')
    expect(api.getWidth()).toBe('24rem')
    expect(api.setWidth('').getWidth()).toBe('100%')
    await nextTick()
    expect(wrapper.get('.sapMDatePicker').attributes('style')).toContain('width: 100%')
    wrapper.unmount()
  })

  it('validates CSSSize width supplied through Vue props', () => {
    expect(() => mount(Ui5DatePicker, { props: { id: 'invalid-width-picker', width: 'invalid-width' } })).toThrow('"invalid-width" is not a valid sap.ui.core.CSSSize for property "width" of Element sap.m.DatePicker#invalid-width-picker')
  })

  it('tracks committed value validity and rejects dates outside the configured bounds', async () => {
    const wrapper = mount(Ui5DatePicker, {
      props: { locale: 'en-US', displayFormat: 'yyyy-MM-dd', minDate: new Date(2026, 3, 15), maxDate: new Date(2026, 3, 20) },
    })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi
    const input = wrapper.get('input')

    expect(api.isValidValue()).toBe(true)
    expect(api.getMetadata().getAllPublicMethods()).toContain('isValidValue')
    await input.setValue('2026-04-14')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(api.isValidValue()).toBe(true)
    await input.trigger('blur')
    expect(api.isValidValue()).toBe(false)
    expect(wrapper.emitted('change')?.at(-1)?.slice(0, 2)).toEqual(['2026-04-14', false])

    await input.setValue('2026-04-16')
    await input.trigger('blur')
    expect(api.isValidValue()).toBe(true)
    expect(wrapper.emitted('change')?.at(-1)?.slice(0, 2)).toEqual(['2026-04-16', true])

    await input.setValue('')
    await input.trigger('blur')
    expect(api.isValidValue()).toBe(true)
    wrapper.unmount()
  })

  it('uses displayFormatType for date text and the popup calendar, with round-trip parsing', async () => {
    const selectedDate = new Date(Date.UTC(2026, 3, 15))
    const wrapper = mount(Ui5DatePicker, {
      attachTo: document.body,
      props: { id: 'calendar-format-type-api', modelValue: '2026-04-15', locale: 'en-US', displayFormat: 'yyyy-MM-dd', displayFormatType: 'Islamic', secondaryCalendarType: 'Islamic' },
    })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi
    const input = wrapper.get('input')
    const islamicDate = new Intl.DateTimeFormat('en-US', { calendar: 'islamic', day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' }).formatToParts(selectedDate)
    const expectedInput = `${islamicDate.find(part => part.type === 'year')?.value}-${islamicDate.find(part => part.type === 'month')?.value.padStart(2, '0')}-${islamicDate.find(part => part.type === 'day')?.value.padStart(2, '0')}`

    expect(api.getMetadata().getProperty('displayFormatType')).toMatchObject({ name: 'displayFormatType', defaultValue: '', since: '1.28.6' })
    expect(api.getDisplayFormatType()).toBe('Islamic')
    expect((input.element as HTMLInputElement).value).toBe(expectedInput)
    expect(input.element.getAttribute('placeholder')).not.toBe('yyyy-MM-dd')
    expect(input.element.getAttribute('placeholder')).toMatch(/\d/)

    await wrapper.get('.ui5-datepicker-trigger').trigger('click')
    await nextTick()
    const popup = document.body.querySelector('.ui5-vue-datepicker-popup')!
    const cell = popup.querySelector(`[data-date="2026-04-15"]`)
    expect(cell?.querySelector('.sapUiCalItemText')?.textContent).toBe(islamicDate.find(part => part.type === 'day')?.value)
    expect(cell?.querySelector('.sapUiCalItemSecText')).toBeNull()
    expect(popup.querySelector('.sapUiCalMonthView')?.getAttribute('aria-label')).toContain(islamicDate.find(part => part.type === 'year')?.value)

    const typedDate = new Date(Date.UTC(2026, 3, 16))
    const typedIslamicDate = new Intl.DateTimeFormat('en-US', { calendar: 'islamic', day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' }).formatToParts(typedDate)
    const typedInput = `${typedIslamicDate.find(part => part.type === 'year')?.value}-${typedIslamicDate.find(part => part.type === 'month')?.value.padStart(2, '0')}-${typedIslamicDate.find(part => part.type === 'day')?.value.padStart(2, '0')}`
    await input.setValue(typedInput)
    await input.trigger('blur')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['2026-04-16'])
    expect(wrapper.emitted('change')?.at(-1)?.slice(0, 2)).toEqual(['2026-04-16', true])

    api.setDisplayFormatType('Persian')
    await nextTick()
    expect(api.getDisplayFormatType()).toBe('Persian')
    expect(wrapper.emitted('update:displayFormatType')).toEqual([['Persian']])
    const persianDate = new Intl.DateTimeFormat('en-US', { calendar: 'persian', day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' }).formatToParts(typedDate)
    const expectedPersianInput = `${persianDate.find(part => part.type === 'year')?.value.padStart(4, '0')}-${persianDate.find(part => part.type === 'month')?.value.padStart(2, '0')}-${persianDate.find(part => part.type === 'day')?.value.padStart(2, '0')}`
    expect((input.element as HTMLInputElement).value).toBe(expectedPersianInput)
    expect(() => api.setDisplayFormatType('NotACalendar' as never)).toThrow('NotACalendar is not a valid calendar typeElement sap.m.DatePicker#calendar-format-type-api')
    api.setDisplayFormatType(null as never)
    expect(api.getDisplayFormatType()).toBe('')
    expect(wrapper.emitted('update:displayFormatType')).toEqual([['Persian'], ['']])
    wrapper.unmount()
  })

  it('validates initial and controlled displayFormatType values like DatePicker', async () => {
    expect(() => mount(Ui5DatePicker, {
      props: { id: 'invalid-display-calendar', displayFormatType: 'NotACalendar' as never },
    })).toThrow('NotACalendar is not a valid calendar typeElement sap.m.DatePicker#invalid-display-calendar')

    let reportedError: unknown
    const wrapper = mount(Ui5DatePicker, {
      props: { id: 'controlled-display-calendar', displayFormat: 'yyyy-MM-dd' },
      global: { config: { errorHandler: (error) => { reportedError = error } } },
    })
    const api = wrapper.vm as unknown as Ui5DatePickerPublicApi
    try {
      await wrapper.setProps({ displayFormatType: 'Islamic' })
      expect(api.getDisplayFormatType()).toBe('Islamic')
      await wrapper.setProps({ displayFormatType: 'NotACalendar' as never })
      expect(reportedError).toEqual(new Error('NotACalendar is not a valid calendar typeElement sap.m.DatePicker#controlled-display-calendar'))
      expect(api.getDisplayFormatType()).toBe('Islamic')
    }
    finally {
      wrapper.unmount()
    }
  })

  it('parses explicit date patterns and reports invalid calendar dates', async () => {
    const wrapper = mount(Ui5DatePicker, { props: { displayFormat: 'dd.MM.yyyy', locale: 'de-DE' } })
    const input = wrapper.get('input')

    await input.setValue('28.02.2026')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    await input.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['2026-02-28'])
    expect(wrapper.emitted('change')?.at(-1)).toEqual(['2026-02-28', true, expect.anything()])

    await input.setValue('31.02.2026')
    await input.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('change')?.at(-1)?.slice(0, 2)).toEqual(['31.02.2026', false])
    const changesAfterInvalidInput = wrapper.emitted('change')?.length
    await input.trigger('blur')
    expect(wrapper.emitted('change')).toHaveLength(changesAfterInvalidInput ?? 0)
  })
})
