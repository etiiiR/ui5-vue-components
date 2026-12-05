import type { Ui5ComboBoxChangeManagedEvent, Ui5ComboBoxPublicApi, Ui5ComboBoxSelectionChangeEvent } from '../../packages/ui5-vue/src/ui5ComboBox'
import { JsonModel } from '@ui5-vue/core/models/jsonModel'
import { createODataV2Model, createODataV4Model } from '@ui5-vue/odata'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { ui5ComboBoxMetadata } from '../../packages/ui5-vue/src/ui5ComboBox'
import Ui5ComboBox from '../../packages/ui5-vue/src/Ui5ComboBox.vue'
import { ui5ComboBoxBaseMetadata } from '../../packages/ui5-vue/src/ui5ComboBoxBase'
import { getUi5ComboBoxCloseButtonText } from '../../packages/ui5-vue/src/ui5ComboBoxMessages'
import Ui5ComboBoxTextField from '../../packages/ui5-vue/src/Ui5ComboBoxTextField.vue'

const items = [
  { id: 'cedar', key: 'cedar', text: 'Cedar' },
  { id: 'migros', key: 'migros', text: 'Midtown' },
  { id: 'denner', key: 'denner', text: 'Delta' },
]

describe('ui5ComboBox', () => {
  it('uses a full-screen phone picker with isolated filtering and item selection', async () => {
    const originalWidth = window.innerWidth
    const originalUserAgent = navigator.userAgent
    Object.defineProperty(navigator, 'userAgent', { configurable: true, value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' })
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 })
    const wrapper = mount(Ui5ComboBox, { attachTo: document.body, props: { id: 'phone-supplier', items } })
    const api = wrapper.vm as unknown as Ui5ComboBoxPublicApi

    try {
      wrapper.get('input[role="combobox"]').element.dispatchEvent(new KeyboardEvent('keydown', { key: 'F4', bubbles: true }))
      await nextTick()
      const dialog = document.querySelector<HTMLElement>('#phone-supplier-popup[role="dialog"]')
      expect(dialog).not.toBeNull()
      expect(dialog?.getAttribute('aria-modal')).toBe('true')
      expect(wrapper.get('input[role="combobox"]').attributes('aria-haspopup')).toBe('dialog')
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: 844 })
      window.dispatchEvent(new Event('resize'))
      await nextTick()
      expect(document.querySelector('#phone-supplier-popup[role="dialog"]')).not.toBeNull()

      const search = document.querySelector<HTMLInputElement>('#phone-supplier-popup-input')!
      search.value = 'Midtown'
      search.dispatchEvent(new Event('input', { bubbles: true }))
      await nextTick()
      expect(api.getValue()).toBe('')
      expect(dialog?.querySelectorAll('[role="option"]')).toHaveLength(1)
      expect(dialog?.querySelector('[role="option"]')?.textContent).toContain('Midtown')

      document.querySelector<HTMLElement>('#phone-supplier-popup-list [role="option"]')?.click()
      await nextTick()
      expect(api.getSelectedKey()).toBe('migros')
      expect(api.getValue()).toBe('Midtown')
      expect(document.querySelector('#phone-supplier-popup[role="dialog"]')).toBeNull()
    }
    finally {
      wrapper.unmount()
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth })
      Object.defineProperty(navigator, 'userAgent', { configurable: true, value: originalUserAgent })
    }
  })

  it('commits the phone picker search value when OK is pressed', async () => {
    const originalWidth = window.innerWidth
    const originalUserAgent = navigator.userAgent
    Object.defineProperty(navigator, 'userAgent', { configurable: true, value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' })
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 })
    const wrapper = mount(Ui5ComboBox, { attachTo: document.body, props: { id: 'phone-confirm', items } })
    const api = wrapper.vm as unknown as Ui5ComboBoxPublicApi

    try {
      wrapper.get('input[role="combobox"]').element.dispatchEvent(new KeyboardEvent('keydown', { key: 'F4', bubbles: true }))
      await nextTick()
      const dialog = document.querySelector<HTMLElement>('#phone-confirm-popup[role="dialog"]')
      const search = document.querySelector<HTMLInputElement>('#phone-confirm-popup-input')!
      search.value = 'Midtown'
      search.dispatchEvent(new Event('input', { bubbles: true }))
      await nextTick()
      const okButton = Array.from(dialog?.querySelectorAll<HTMLButtonElement>('button') ?? [])
        .find(button => button.textContent?.trim() === 'OK')
      okButton?.click()
      await nextTick()

      expect(api.getValue()).toBe('Midtown')
      expect(api.getSelectedKey()).toBe('migros')
      expect(document.querySelector('#phone-confirm-popup[role="dialog"]')).toBeNull()
    }
    finally {
      wrapper.unmount()
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth })
      Object.defineProperty(navigator, 'userAgent', { configurable: true, value: originalUserAgent })
    }
  })

  it('uses the localized SAP suggestions close label in the phone picker', async () => {
    const originalWidth = window.innerWidth
    const originalUserAgent = navigator.userAgent
    const originalLanguage = document.documentElement.lang
    Object.defineProperty(navigator, 'userAgent', { configurable: true, value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' })
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 })
    document.documentElement.lang = 'tr-TR'
    const wrapper = mount(Ui5ComboBox, { attachTo: document.body, props: { id: 'phone-localized-confirm', items } })

    try {
      wrapper.get('input[role="combobox"]').element.dispatchEvent(new KeyboardEvent('keydown', { key: 'F4', bubbles: true }))
      await nextTick()
      const dialog = document.querySelector<HTMLElement>('#phone-localized-confirm-popup[role="dialog"]')
      expect(Array.from(dialog?.querySelectorAll<HTMLButtonElement>('button') ?? []).some(button => button.textContent?.trim() === 'Tamam')).toBe(true)
    }
    finally {
      wrapper.unmount()
      document.documentElement.lang = originalLanguage
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth })
      Object.defineProperty(navigator, 'userAgent', { configurable: true, value: originalUserAgent })
    }
  })

  it('resolves SAP close labels for language and regional locale fallbacks', () => {
    expect(getUi5ComboBoxCloseButtonText('zh')).toBe('确定')
    expect(getUi5ComboBoxCloseButtonText('nb-NO')).toBe('OK')
    expect(getUi5ComboBoxCloseButtonText('unknown')).toBe('OK')
  })

  it('keeps the dropdown picker on a narrow desktop viewport', async () => {
    const originalWidth = window.innerWidth
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 })
    const wrapper = mount(Ui5ComboBox, { attachTo: document.body, props: { id: 'narrow-desktop', items } })

    try {
      ;(wrapper.vm as unknown as Ui5ComboBoxPublicApi).showItems()
      await nextTick()
      expect(wrapper.get('input[role="combobox"]').attributes('aria-haspopup')).toBe('dialog')
      expect(document.querySelector('#narrow-desktop-popup[role="dialog"]')).toBeNull()
      expect(document.querySelector('#narrow-desktop-popup .sapMComboBoxList')).not.toBeNull()
    }
    finally {
      wrapper.unmount()
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth })
    }
  })

  it('extends ComboBoxBase metadata and resolves the key for a bound text value', () => {
    const wrapper = mount(Ui5ComboBox, { props: { id: 'supplier', modelValue: 'Midtown', items } })
    const api = wrapper.vm as any

    expect(ui5ComboBoxMetadata.getParent()).toBe(ui5ComboBoxBaseMetadata)
    expect(ui5ComboBoxMetadata.getName()).toBe('sap.m.ComboBox')
    expect(ui5ComboBoxMetadata.getDefaultAggregationName()).toBe('items')
    expect(api.getSelectedKey()).toBe('migros')
    expect(api.getSelectedItem()).toEqual(items[1])
    expect(api.getValue()).toBe('Midtown')
    wrapper.unmount()
  })

  it('exposes every public method in the complete inherited ComboBox API', () => {
    const wrapper = mount(Ui5ComboBox)
    const api = wrapper.vm as unknown as Record<string, unknown>
    const missingMethods = ui5ComboBoxMetadata.getAllPublicMethods().filter(name => typeof api[name] !== 'function')

    expect(missingMethods).toEqual([])
    const setWidthResult = (api.setWidth as (width: string) => { getMetadata: () => { getName: () => string } })('20rem')
    expect(setWidthResult.getMetadata().getName()).toBe('sap.m.ComboBox')
    expect((api.getWidth as () => string)()).toBe('20rem')
    wrapper.unmount()
  })

  it('exposes and dispatches the SAP selectionChange event API', async () => {
    const wrapper = mount(Ui5ComboBox, { props: { items } })
    const api = wrapper.vm as unknown as Ui5ComboBoxPublicApi
    const listener = { name: 'selection-listener' }
    const eventData = { source: 'test' }
    const contexts: unknown[] = []
    const changeContexts: unknown[] = []
    const handler = vi.fn(function (this: unknown, _event: Ui5ComboBoxSelectionChangeEvent, _data?: unknown) {
      contexts.push(this)
    })
    const changeHandler = vi.fn(function (this: unknown, _event: Ui5ComboBoxChangeManagedEvent, _data?: unknown) {
      changeContexts.push(this)
    })

    try {
      expect(ui5ComboBoxMetadata.getAllPublicMethods()).toEqual(expect.arrayContaining([
        'attachChange',
        'detachChange',
        'fireChange',
        'attachSelectionChange',
        'detachSelectionChange',
        'fireSelectionChange',
      ]))
      expect(api.attachChange(eventData, changeHandler, listener).fireChange).toBeTypeOf('function')
      expect(api.fireChange({ value: 'Manual value', itemPressed: true }).fireChange).toBeTypeOf('function')
      expect(changeHandler).toHaveBeenCalledTimes(1)
      expect(changeContexts[0]).toBe(listener)
      expect(changeHandler.mock.calls[0]?.[0].getParameter('value')).toBe('Manual value')
      expect(changeHandler.mock.calls[0]?.[0].getParameter('itemPressed')).toBe(true)
      expect(api.getValue()).toBe('')

      expect(api.attachSelectionChange(eventData, handler, listener).fireSelectionChange).toBeTypeOf('function')
      expect(api.fireSelectionChange({ selectedItem: items[0] }).detachSelectionChange).toBeTypeOf('function')
      expect(api.getSelectedItem()).toBeNull()
      expect(handler).toHaveBeenCalledTimes(1)

      const event = handler.mock.calls[0]?.[0]
      expect(contexts[0]).toBe(listener)
      expect(handler.mock.calls[0]?.[1]).toEqual(eventData)
      expect(event?.type).toBe('selectionChange')
      expect(event?.getSource().getMetadata().getName()).toBe('sap.m.ComboBox')
      expect(event?.getParameter('selectedItem')).toBe(items[0])

      api.setSelectedItem(items[1])
      expect(handler).toHaveBeenCalledTimes(1)
      await wrapper.get('input[role="combobox"]').setValue('Cedar')
      expect(handler).toHaveBeenCalledTimes(2)
      expect(handler.mock.calls[1]?.[0].getParameter('selectedItem')).toEqual(items[0])
      expect(wrapper.emitted('selectionChange')?.at(-1)).toEqual([items[0]])
      expect(changeHandler).toHaveBeenCalledTimes(2)
      expect(changeHandler.mock.calls[1]?.[0].getParameter('value')).toBe('Cedar')
      expect(changeHandler.mock.calls[1]?.[0].getParameter('itemPressed')).toBe(false)

      api.detachSelectionChange(handler, listener)
      api.fireSelectionChange({ selectedItem: items[2] })
      expect(handler).toHaveBeenCalledTimes(2)

      api.detachChange(changeHandler, listener)
      api.fireChange({ value: 'Detached value', itemPressed: false })
      expect(changeHandler).toHaveBeenCalledTimes(2)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('honors selectedItemId props and updates the selection when that prop changes', async () => {
    const wrapper = mount(Ui5ComboBox, { props: { items, selectedItemId: 'migros' } })
    const api = wrapper.vm as any

    expect(api.getSelectedItem()).toEqual(items[1])
    expect(api.getSelectedKey()).toBe('migros')
    expect(api.getValue()).toBe('Midtown')

    await wrapper.setProps({ selectedItemId: 'denner' })
    expect(api.getSelectedItem()).toEqual(items[2])
    expect(api.getSelectedKey()).toBe('denner')
    expect(api.getValue()).toBe('Delta')

    await wrapper.setProps({ selectedItemId: '' })
    expect(api.getSelectedItem()).toBeNull()
    expect(api.getValue()).toBe('')
    wrapper.unmount()
  })

  it('accepts SAP-style item IDs in setSelectedItem and clears unknown IDs', () => {
    const wrapper = mount(Ui5ComboBox, { props: { items } })
    const api = wrapper.vm as any

    api.setSelectedItem('migros')
    expect(api.getSelectedItem()).toEqual(items[1])
    expect(api.getValue()).toBe('Midtown')
    api.setSelectedItem('unknown')
    expect(api.getSelectedItem()).toBeNull()
    expect(api.getSelectedKey()).toBe('')
    expect(api.getValue()).toBe('')

    api.setSelectedItem(null)
    expect(api.getSelectedItem()).toBeNull()
    expect(api.getValue()).toBe('')
    wrapper.unmount()
  })

  it('keeps the current selection when setSelectedKey receives an unknown key', async () => {
    const wrapper = mount(Ui5ComboBox, { props: { items, selectedKey: 'migros' } })
    const api = wrapper.vm as unknown as Ui5ComboBoxPublicApi
    const selectionChange = vi.fn()
    api.attachSelectionChange(selectionChange)

    api.setSelectedKey('not-in-items')
    expect(api.getSelectedKey()).toBe('not-in-items')
    expect(api.getSelectedItem()).toEqual(items[1])
    expect(api.getValue()).toBe('Midtown')
    expect(selectionChange).not.toHaveBeenCalled()
    expect(wrapper.emitted('selectionChange')).toBeUndefined()
    expect(wrapper.emitted('update:selectedKey')).toEqual([['not-in-items']])

    await wrapper.setProps({ selectedKey: 'another-unknown-key' })
    expect(api.getSelectedKey()).toBe('another-unknown-key')
    expect(api.getSelectedItem()).toEqual(items[1])
    expect(api.getValue()).toBe('Midtown')
    expect(selectionChange).not.toHaveBeenCalled()

    api.setSelectedKey('')
    expect(api.getSelectedKey()).toBe('')
    expect(api.getSelectedItem()).toBeNull()
    expect(api.getValue()).toBe('')
    expect(selectionChange).not.toHaveBeenCalled()
    expect(wrapper.emitted('selectionChange')).toBeUndefined()
    wrapper.unmount()
  })

  it('loads items on input and opens filtered suggestions after the async items arrive', async () => {
    const loadItems = vi.fn()
    const wrapper = mount(Ui5ComboBox, {
      attachTo: document.body,
      props: { items: [], onLoadItems: loadItems },
    })

    await wrapper.get('input[role="combobox"]').setValue('Midtown')
    expect(loadItems).toHaveBeenCalledOnce()
    expect(wrapper.emitted('loadItems')).toHaveLength(1)
    expect(document.querySelector('.ui5-combobox-picker')).toBeNull()

    await wrapper.setProps({ items, onLoadItems: loadItems })
    await nextTick()
    expect(document.querySelector('.ui5-combobox-picker')).not.toBeNull()
    expect(document.querySelector('.ui5-combobox-picker')?.textContent).toContain('Midtown')
    expect(document.querySelector('.ui5-combobox-picker')?.textContent).not.toContain('Cedar')
    wrapper.unmount()
  })

  it('exposes UI5 loadItems with the ComboBox as callback context', async () => {
    const wrapper = mount(Ui5ComboBox, { props: { items: [], onLoadItems: vi.fn() } })
    const api = wrapper.vm as unknown as Ui5ComboBoxPublicApi
    const listener = { id: 'loader' }
    const data = { source: 'test' }
    const loadEvent = vi.fn(function (this: unknown, event: { type: string, getSource: () => unknown }, eventData: unknown) {
      expect(this).toBe(listener)
      expect(event.type).toBe('loadItems')
      expect(event.getSource()).toHaveProperty('loadItems')
      expect(eventData).toBe(data)
    })
    const callback = vi.fn(function (this: unknown) {
      expect(this).toMatchObject({
        getItems: expect.any(Function),
        loadItems: expect.any(Function),
      })
    })

    expect(api.loadItems).toBeTypeOf('function')
    api.attachLoadItems(data, loadEvent, listener)
    api.loadItems(callback)
    expect(wrapper.emitted('loadItems')).toHaveLength(1)
    expect(loadEvent).toHaveBeenCalledOnce()
    expect(callback).not.toHaveBeenCalled()
    api.detachLoadItems(loadEvent, listener)
    api.fireLoadItems()
    expect(loadEvent).toHaveBeenCalledOnce()

    await wrapper.setProps({ items: [{ key: 'loaded', text: 'Loaded' }] })
    expect(callback).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('queues loadItems calls made reentrantly by a loadItems listener', async () => {
    const wrapper = mount(Ui5ComboBox, { props: { items: [] } })
    const api = wrapper.vm as unknown as Ui5ComboBoxPublicApi
    const callbackOrder: string[] = []
    const listener = vi.fn(() => api.loadItems(() => callbackOrder.push('nested')))
    api.attachLoadItems(listener)

    api.loadItems(() => callbackOrder.push('initial'))
    expect(listener).toHaveBeenCalledOnce()
    expect(callbackOrder).toEqual([])

    await wrapper.setProps({ items: [{ id: 'loaded-item', key: 'loaded', text: 'Loaded' }] })
    expect(callbackOrder).toEqual(['initial', 'nested'])
    expect(listener).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('propagates loadItems listener errors and stops dispatch like EventProvider', () => {
    const wrapper = mount(Ui5ComboBox, { props: { items: [] } })
    const api = wrapper.vm as unknown as Ui5ComboBoxPublicApi
    const error = new Error('loadItems listener failed')
    const firstListener = vi.fn(() => {
      throw error
    })
    const secondListener = vi.fn()
    api.attachLoadItems(firstListener)
    api.attachLoadItems(secondListener)

    expect(() => api.loadItems()).toThrow(error)
    expect(firstListener).toHaveBeenCalledOnce()
    expect(secondListener).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('updates secondary value rendering and filtering through the public API', async () => {
    const secondaryItems = [
      { id: 'country-us', key: 'us', text: 'United States', additionalText: 'US' },
      { id: 'country-ca', key: 'ca', text: 'Canada', additionalText: 'CA' },
    ]
    const wrapper = mount(Ui5ComboBox, { attachTo: document.body, props: { id: 'secondary-filter-api', items: secondaryItems } })
    const api = wrapper.vm as any
    const input = wrapper.get('input[role="combobox"]')

    try {
      api.setShowSecondaryValues(true)
      api.setShowSecondaryValues(true)
      expect(api.getShowSecondaryValues()).toBe(true)
      expect(wrapper.emitted('update:showSecondaryValues')).toEqual([[true]])
      input.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'F4', bubbles: true }))
      await nextTick()
      expect(document.querySelector('.ui5-combobox-picker .sapMSLIInfo')?.textContent?.trim()).toBe('US')

      api.setFilterSecondaryValues(true)
      api.setFilterSecondaryValues(true)
      expect(api.getFilterSecondaryValues()).toBe(true)
      expect(wrapper.emitted('update:filterSecondaryValues')).toEqual([[true]])
      expect(() => api.setFilterSecondaryValues('true')).toThrow('"true" is of type string, expected boolean for property "filterSecondaryValues" of Element sap.m.ComboBox#secondary-filter-api')
      expect(api.getFilterSecondaryValues()).toBe(true)
      api.setFilterSecondaryValues(null)
      expect(api.getFilterSecondaryValues()).toBe(false)
      expect(wrapper.emitted('update:filterSecondaryValues')).toEqual([[true], [false]])
      await input.setValue('CA')
      await nextTick()
      expect(api.getVisibleItems()).toEqual([secondaryItems[1]])
    }
    finally {
      wrapper.unmount()
    }
  })

  it('validates initial and controlled filterSecondaryValues props like ManagedObject', async () => {
    expect(() => mount(Ui5ComboBox, {
      props: { id: 'invalid-secondary-filter', filterSecondaryValues: 'true' as never },
    })).toThrow('"true" is of type string, expected boolean for property "filterSecondaryValues" of Element sap.m.ComboBox#invalid-secondary-filter')

    let reportedError: unknown
    const wrapper = mount(Ui5ComboBox, {
      props: { id: 'controlled-secondary-filter' },
      global: { config: { errorHandler: (error) => { reportedError = error } } },
    })
    const api = wrapper.vm as unknown as Ui5ComboBoxPublicApi
    try {
      await wrapper.setProps({ filterSecondaryValues: true })
      expect(api.getFilterSecondaryValues()).toBe(true)
      await wrapper.setProps({ filterSecondaryValues: false })
      expect(api.getFilterSecondaryValues()).toBe(false)
      await wrapper.setProps({ filterSecondaryValues: 'invalid' as never })
      expect(reportedError).toEqual(new Error('"invalid" is of type string, expected boolean for property "filterSecondaryValues" of Element sap.m.ComboBox#controlled-secondary-filter'))
      expect(api.getFilterSecondaryValues()).toBe(false)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('shows and activates the SAP clear icon only when enabled and populated', async () => {
    const wrapper = mount(Ui5ComboBox, {
      attachTo: document.body,
      props: { id: 'clearable-supplier', items, selectedKey: 'migros' },
    })
    const api = wrapper.vm as unknown as Ui5ComboBoxPublicApi
    const selectionChange = vi.fn((_event: Ui5ComboBoxSelectionChangeEvent) => {})
    const change = vi.fn((_event: Ui5ComboBoxChangeManagedEvent) => {})
    api.attachSelectionChange(selectionChange)
    api.attachChange(change)

    try {
      expect(wrapper.find('#clearable-supplier-clear').exists()).toBe(false)
      api.setShowClearIcon(true)
      api.setShowClearIcon(true)
      await nextTick()

      const clearIcon = wrapper.get('#clearable-supplier-clear')
      expect(api.getShowClearIcon()).toBe(true)
      expect(clearIcon.classes()).toContain('sapMComboBoxBaseClearIcon')
      expect(clearIcon.attributes('role')).toBe('button')
      expect(clearIcon.attributes('tabindex')).toBeUndefined()
      expect(wrapper.emitted('update:showClearIcon')).toEqual([[true]])

      await clearIcon.trigger('click')
      expect(api.getValue()).toBe('')
      expect(api.getSelectedKey()).toBe('')
      expect(api.getSelectedItem()).toBeNull()
      expect(wrapper.emitted('selectionChange')?.at(-1)).toEqual([null])
      expect(wrapper.emitted('change')?.at(-1)?.[0]).toMatchObject({ value: '', itemPressed: false })
      expect(selectionChange).toHaveBeenCalledTimes(1)
      expect(selectionChange.mock.calls[0]?.[0].getParameter('selectedItem')).toBeNull()
      expect(change).toHaveBeenCalledTimes(1)
      expect(change.mock.calls[0]?.[0].getParameter('value')).toBe('')
      expect(change.mock.calls[0]?.[0].getParameter('itemPressed')).toBe(false)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('syncs clear-icon visibility and max picker height from the public API and props', async () => {
    const wrapper = mount(Ui5ComboBox, {
      attachTo: document.body,
      props: { id: 'bounded-supplier', items, modelValue: 'Midtown', maxPickerHeight: '80px', showClearIcon: true },
    })
    const api = wrapper.vm as unknown as Ui5ComboBoxPublicApi

    try {
      expect(api.getShowClearIcon()).toBe(true)
      expect(api.getMaxPickerHeight()).toBe('80px')
      api.setMaxPickerHeight('80px')
      expect(wrapper.emitted('update:maxPickerHeight')).toBeUndefined()
      api.setMaxPickerHeight('120px')
      expect(wrapper.emitted('update:maxPickerHeight')).toEqual([['120px']])
      api.setMaxPickerHeight('80px')

      const input = wrapper.get('input[role="combobox"]')
      await input.trigger('keydown', { key: 'F4' })
      await nextTick()
      expect(document.querySelector<HTMLElement>('.ui5-combobox-picker')?.style.maxHeight).toBe('80px')

      await wrapper.setProps({ showClearIcon: true, maxPickerHeight: null })
      expect(api.getShowClearIcon()).toBe(true)
      await wrapper.setProps({ showClearIcon: false })
      await nextTick()
      expect(api.getShowClearIcon()).toBe(false)
      expect(api.getMaxPickerHeight()).toBeNull()
      expect(wrapper.find('#bounded-supplier-clear').exists()).toBe(false)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('filters suggestions while typing and commits the keyboard selection to v-model', async () => {
    const wrapper = mount(Ui5ComboBox, {
      attachTo: document.body,
      props: { id: 'supplier', modelValue: 'Cedar', items },
    })
    const input = wrapper.get('input[role="combobox"]')

    ;(input.element as HTMLInputElement).focus()
    await input.setValue('Mi')
    await nextTick()
    expect(wrapper.findComponent(Ui5ComboBoxTextField).emitted('input')).toHaveLength(1)
    expect(wrapper.emitted('input')).toHaveLength(1)
    expect((wrapper.vm as any).getValue()).toBe('Mi')
    expect((wrapper.vm as any).getVisibleItems().map((item: { text: string }) => item.text)).toEqual(['Midtown'])
    expect((wrapper.vm as any).isOpen()).toBe(true)
    const popupId = input.attributes('aria-controls')
    const activeItemId = input.attributes('aria-activedescendant')
    expect(popupId).toBeTruthy()
    expect(activeItemId).toBeTruthy()
    expect(document.getElementById(popupId!)?.querySelector('[role="listbox"]')).not.toBeNull()
    expect(document.getElementById(activeItemId!)?.getAttribute('role')).toBe('option')
    expect(Array.from(document.body.querySelectorAll<HTMLElement>('[role="option"]')).map(option => option.textContent?.trim())).toEqual(['Midtown'])

    await input.trigger('keydown', { key: 'ArrowDown' })
    await input.trigger('keydown', { key: 'Enter' })
    await nextTick()

    expect((wrapper.vm as any).getSelectedKey()).toBe('migros')
    expect(input.element).toHaveProperty('value', 'Midtown')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['Midtown'])
    expect(wrapper.emitted('change')?.at(-1)?.[0]).toMatchObject({ value: 'Midtown', itemPressed: true })
    wrapper.unmount()
  })

  it('typeaheads the selected item after a character keydown while retaining the typed filter', async () => {
    const wrapper = mount(Ui5ComboBox, {
      props: { id: 'supplier-typeahead', modelValue: '', items },
    })
    const api = wrapper.vm as unknown as Ui5ComboBoxPublicApi
    const input = wrapper.get('input[role="combobox"]')
    const selectionChange = vi.fn()
    api.attachSelectionChange(selectionChange)

    await input.trigger('keydown', { key: 'M' })
    await input.setValue('Mi')
    await input.trigger('keydown', { key: 'G' })
    await input.setValue('Mid')

    expect(api.getSelectedKey()).toBe('migros')
    expect(api.getSelectedItem()).toMatchObject(items[1]!)
    expect(api.getValue()).toBe('Midtown')
    expect(api.getVisibleItems()).toEqual([items[1]])
    expect(selectionChange).toHaveBeenCalledOnce()

    await input.trigger('keydown', { key: 'Enter' })

    expect(api.isOpen()).toBe(false)
    expect(api.getSelectedKey()).toBe('migros')
    expect(api.getValue()).toBe('Midtown')
    wrapper.unmount()
  })

  it('does not change selection or close the picker from keyboard input when not editable', async () => {
    const wrapper = mount(Ui5ComboBox, {
      attachTo: document.body,
      props: { items, modelValue: 'Cedar', selectedKey: 'cedar' },
    })
    const api = wrapper.vm as unknown as Ui5ComboBoxPublicApi
    const input = wrapper.get('input[role="combobox"]')

    api.showItems()
    await nextTick()
    await nextTick()
    expect(api.isOpen()).toBe(true)
    await wrapper.setProps({ editable: false })

    await input.trigger('keydown', { key: 'Enter' })
    expect(api.isOpen()).toBe(true)
    expect(api.getSelectedKey()).toBe('cedar')

    api.close()
    await input.trigger('keydown', { key: 'ArrowDown' })
    expect(api.getSelectedKey()).toBe('cedar')
    wrapper.unmount()
  })

  it('hides disabled items from the picker while keeping them in the item aggregation', async () => {
    const disabledItem = { id: 'retired', key: 'retired', text: 'Retired supplier', enabled: false }
    const availableItems = [disabledItem, ...items]
    const wrapper = mount(Ui5ComboBox, { attachTo: document.body, props: { items: availableItems } })
    const input = wrapper.get('input[role="combobox"]')
    const api = wrapper.vm as any

    try {
      ;(input.element as HTMLInputElement).focus()
      await input.trigger('keydown', { key: 'F4' })
      await nextTick()

      expect(Array.from(document.body.querySelectorAll<HTMLElement>('[role="option"]')).map(option => option.textContent?.trim())).toEqual(['Cedar', 'Midtown', 'Delta'])
      expect(api.getVisibleItems()).toEqual(items)
      expect(api.getItemByKey('retired')).toMatchObject(disabledItem)
      expect(api.getItems()).toContainEqual(disabledItem)
      expect(api.getItemAt(0)).toMatchObject(disabledItem)
      expect(api.getEnabledItems()).toEqual(items)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('exposes mutable items aggregation methods with Vue update events', async () => {
    const wrapper = mount(Ui5ComboBox, { props: { items: [items[0]!] } })
    const api = wrapper.vm as any
    const inserted = { id: 'inserted', key: 'inserted', text: 'Inserted' }
    const appended = { id: 'appended', key: 'appended', text: 'Appended' }

    try {
      expect(api.getItems()).toEqual([items[0]])
      expect(api.indexOfItem(items[0])).toBe(0)
      expect(api.addItem(appended).getItems()).toEqual([items[0], appended])
      expect(api.insertItem(inserted, 1).getItems()).toEqual([items[0], inserted, appended])
      expect(api.indexOfItem(inserted)).toBe(1)
      expect(api.indexOfItem({ ...inserted })).toBe(-1)
      expect(wrapper.emitted('update:items')?.at(-1)).toEqual([[items[0], inserted, appended]])

      expect(api.removeItem('inserted')).toMatchObject(inserted)
      expect(api.indexOfItem(inserted)).toBe(-1)
      expect(api.removeItem(0)).toMatchObject(items[0])
      expect(api.removeItem('missing')).toBeNull()
      expect(api.removeAllItems()).toEqual([appended])
      expect(api.getItems()).toEqual([])
      expect(api.destroyItems().getItems()).toEqual([])
      expect(wrapper.emitted('update:items')).toHaveLength(6)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('replaces the items aggregation when the Vue prop changes', async () => {
    const wrapper = mount(Ui5ComboBox, { props: { items: [items[0]!] } })
    const api = wrapper.vm as any
    const replacement = [{ id: 'new', key: 'new', text: 'New option' }]

    await wrapper.setProps({ items: replacement })

    expect(api.getItems()).toEqual(replacement)
    expect(api.getItemAt(0)).toMatchObject(replacement[0])
    wrapper.unmount()
  })

  it('binds items to a named JSON model and reacts to model updates', async () => {
    const wrapper = mount(Ui5ComboBox)
    const api = wrapper.vm as unknown as Ui5ComboBoxPublicApi
    const model = new JsonModel({
      Products: [
        { ID: 'P-1', Name: 'Phone', Available: true },
        { ID: 'P-2', Name: 'Tablet', Available: false },
      ],
    })

    try {
      api.bindAggregation('items', {
        model: 'catalog',
        path: '/Products',
        template: { key: '{ID}', text: '{Name}', enabled: '{Available}' },
      })
      expect(api.isBound('items')).toBe(true)
      expect(api.isBound()).toBe(false)
      expect(api.getBinding('items')).toBeUndefined()
      expect(api.getBindingInfo('items')).toMatchObject({ model: 'catalog', path: '/Products' })

      api.setModel(model, 'catalog')
      await nextTick()
      expect(api.getItems()).toEqual([
        { key: 'P-1', text: 'Phone', enabled: true },
        { key: 'P-2', text: 'Tablet', enabled: false },
      ])
      expect(api.getVisibleItems()).toEqual([{ key: 'P-1', text: 'Phone', enabled: true }])

      model.setProperty('/Products/0/Name', 'Updated Phone')
      await nextTick()
      expect(api.getItems()[0]).toMatchObject({ key: 'P-1', text: 'Updated Phone' })

      expect(api.unbindItems().isBound('items')).toBe(false)
      expect(api.getItems()).toEqual([])
    }
    finally {
      wrapper.unmount()
    }
  })

  it('loads bound ComboBox items through OData V2 and V4 models', async () => {
    const cases = [
      {
        createModel: createODataV2Model,
        payload: { d: { results: [{ ID: 'V2-1', Name: 'V2 Phone' }], __count: '1' } },
      },
      {
        createModel: createODataV4Model,
        payload: { 'value': [{ ID: 'V4-1', Name: 'V4 Tablet' }], '@odata.count': 1 },
      },
    ]

    for (const { createModel, payload } of cases) {
      const model = createModel({
        serviceUrl: 'https://example.test/odata/',
        fetch: vi.fn(async () => new Response(JSON.stringify(payload), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })),
      })
      const wrapper = mount(Ui5ComboBox)
      const api = wrapper.vm as unknown as Ui5ComboBoxPublicApi

      try {
        api.bindItems({
          model: 'service',
          path: '/Products',
          parameters: { pageSize: 10 },
          template: { key: '{ID}', text: '{Name}' },
        })
        api.setModel(model, 'service')

        await vi.waitFor(() => expect(api.getItems()).toHaveLength(1))
        expect(api.getItems()[0]).toMatchObject({
          key: payload.d?.results?.[0]?.ID ?? payload.value?.[0]?.ID,
          text: payload.d?.results?.[0]?.Name ?? payload.value?.[0]?.Name,
        })
      }
      finally {
        wrapper.unmount()
      }
    }
  })

  it('reports inherited property bindings alongside the items aggregation binding', () => {
    const wrapper = mount(Ui5ComboBox)
    const api = wrapper.vm as unknown as Ui5ComboBoxPublicApi
    try {
      api.bindProperty('placeholder', { value: 'Choose a product' })
      api.bindItems({ path: '/Products' })

      expect(api.isBound('placeholder')).toBe(true)
      expect(api.getBindingInfo('placeholder')).toMatchObject({ value: 'Choose a product' })
      expect(api.getBinding('placeholder')?.getValue?.()).toBe('Choose a product')
      expect(api.isBound('items')).toBe(true)
      expect(api.getBindingInfo('items')).toMatchObject({ path: '/Products' })
      expect(api.isBound()).toBe(false)

      api.unbindProperty('placeholder')
      api.unbindItems()
      expect(api.isBound('placeholder')).toBe(false)
      expect(api.isBound('items')).toBe(false)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('rebinds relative OData items when the model binding context changes', async () => {
    const requests: string[] = []
    const model = createODataV4Model({
      serviceUrl: 'https://example.test/odata/',
      groupId: '$direct',
      fetch: vi.fn(async (input) => {
        const url = String(input)
        requests.push(url)
        const secondCategory = url.includes('Categories(2)')
        return new Response(JSON.stringify({
          'value': [{ ID: secondCategory ? 'CTX-2' : 'CTX-1', Name: secondCategory ? 'Second category' : 'First category' }],
          '@odata.count': 1,
        }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }),
    })
    const wrapper = mount(Ui5ComboBox)
    const api = wrapper.vm as unknown as Ui5ComboBoxPublicApi

    try {
      api.setModel(model, 'catalog')
      api.setBindingContext({ getPath: () => '/Categories(1)' }, 'catalog')
      api.bindItems({
        model: 'catalog',
        path: 'Products',
        parameters: { pageSize: 10 },
        template: { key: '{ID}', text: '{Name}' },
      })

      await vi.waitFor(() => expect(api.getItems()).toEqual([{ key: 'CTX-1', text: 'First category' }]))
      expect(requests[0]).toContain('/Categories(1)/Products')

      api.setBindingContext({ getPath: () => '/Categories(2)' }, 'catalog')
      await vi.waitFor(() => expect(api.getItems()).toEqual([{ key: 'CTX-2', text: 'Second category' }]))
      expect(requests).toHaveLength(2)
      expect(requests[1]).toContain('/Categories(2)/Products')

      api.setBindingContext(undefined, 'catalog')
      expect(api.getItems()).toEqual([])
      expect(api.isBound('items')).toBe(true)

      api.setBindingContext({ getPath: () => '/Categories(3)' }, 'catalog')
      await vi.waitFor(() => expect(api.getItems()).toEqual([{ key: 'CTX-1', text: 'First category' }]))
      expect(requests).toHaveLength(3)
      expect(requests[2]).toContain('/Categories(3)/Products')
    }
    finally {
      wrapper.unmount()
    }
  })

  it('updates bound ComboBox items when an OData continuation page is requested', async () => {
    const responses = [
      new Response(JSON.stringify({
        'value': [{ ID: 'PAGE-1', Name: 'First page' }],
        '@odata.count': 2,
        '@odata.nextLink': 'https://example.test/odata/Products?$skiptoken=page-2',
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
      new Response(JSON.stringify({ error: { message: 'Page temporarily unavailable' } }), {
        status: 503,
        statusText: 'Service Unavailable',
        headers: { 'Content-Type': 'application/json' },
      }),
      new Response(JSON.stringify({
        'value': [{ ID: 'PAGE-2', Name: 'Second page' }],
        '@odata.count': 2,
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    ]
    let pageIndex = 0
    const requests: string[] = []
    const model = createODataV4Model({
      serviceUrl: 'https://example.test/odata/',
      groupId: '$direct',
      fetch: vi.fn(async (input) => {
        requests.push(String(input))
        return responses[pageIndex++]!
      }),
    })
    const wrapper = mount(Ui5ComboBox)
    const api = wrapper.vm as unknown as Ui5ComboBoxPublicApi

    try {
      api.bindItems({
        model: 'catalog',
        path: '/Products',
        parameters: { pageSize: 1 },
        template: { key: '{ID}', text: '{Name}' },
      })
      api.setModel(model, 'catalog')

      await vi.waitFor(() => expect(api.getItems()).toEqual([{ key: 'PAGE-1', text: 'First page' }]))
      const binding = api.getBinding('items') as unknown as {
        error: { value: Error | undefined }
        attachDataReceived: (handler: (event: { getParameters: () => { error?: Error } }) => void) => unknown
        requestContexts: (start: number, length: number) => Promise<unknown[]>
      }
      let receivedError: Error | undefined
      binding.attachDataReceived((event) => {
        receivedError = event.getParameters().error
      })
      await expect(binding.requestContexts(1, 1)).rejects.toThrow('Page temporarily unavailable')
      expect(receivedError?.message).toContain('Page temporarily unavailable')
      expect(binding.error.value?.message).toContain('Page temporarily unavailable')
      expect(api.getItems()).toEqual([{ key: 'PAGE-1', text: 'First page' }])

      await binding.requestContexts(1, 1)
      await nextTick()

      expect(api.getItems()).toEqual([
        { key: 'PAGE-1', text: 'First page' },
        { key: 'PAGE-2', text: 'Second page' },
      ])
      expect(requests[1]).toContain('$skiptoken=page-2')
      expect(requests[2]).toContain('$skiptoken=page-2')
      expect(binding.error.value).toBeUndefined()
    }
    finally {
      wrapper.unmount()
    }
  })

  it('aborts stale OData item requests when rebinding and ignores their late responses', async () => {
    let resolveStaleResponse!: (response: Response) => void
    let staleRequestSignal: AbortSignal | undefined
    const staleResponse = new Promise<Response>((resolve) => {
      resolveStaleResponse = resolve
    })
    const staleModel = createODataV4Model({
      serviceUrl: 'https://example.test/odata/',
      groupId: '$direct',
      fetch: vi.fn((_input, init) => {
        staleRequestSignal = init?.signal ?? undefined
        return staleResponse
      }),
    })
    const currentModel = createODataV4Model({
      serviceUrl: 'https://example.test/odata/',
      groupId: '$direct',
      fetch: vi.fn(async () => new Response(JSON.stringify({
        'value': [{ ID: 'CURRENT-1', Name: 'Current result' }],
        '@odata.count': 1,
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })),
    })
    const wrapper = mount(Ui5ComboBox)
    const api = wrapper.vm as unknown as Ui5ComboBoxPublicApi

    try {
      api.bindItems({
        model: 'catalog',
        path: '/Products',
        parameters: { pageSize: 10 },
        template: { key: '{ID}', text: '{Name}' },
      })
      api.setModel(staleModel, 'catalog')

      await vi.waitFor(() => expect(staleRequestSignal).toBeDefined())
      api.setModel(currentModel, 'catalog')

      expect(staleRequestSignal?.aborted).toBe(true)
      await vi.waitFor(() => expect(api.getItems()[0]).toMatchObject({ key: 'CURRENT-1', text: 'Current result' }))
      resolveStaleResponse(new Response(JSON.stringify({
        'value': [{ ID: 'STALE-1', Name: 'Stale result' }],
        '@odata.count': 1,
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }))
      await new Promise(resolve => setTimeout(resolve, 0))

      expect(api.getItems()).toEqual([{ key: 'CURRENT-1', text: 'Current result' }])
      expect(api.getBindingInfo('items')).toMatchObject({ model: 'catalog', path: '/Products' })
    }
    finally {
      wrapper.unmount()
    }
  })

  it('surfaces failed OData item reads through dataReceived and remains safely rebindable', async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({
        error: { message: 'Catalog unavailable' },
      }), {
        status: 503,
        statusText: 'Service Unavailable',
        headers: { 'Content-Type': 'application/json' },
      }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        'value': [{ ID: 'RECOVERED-1', Name: 'Recovered result' }],
        '@odata.count': 1,
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }))
    const failedModel = createODataV4Model({
      serviceUrl: 'https://example.test/odata/',
      groupId: '$direct',
      fetch,
    })
    const recoveredModel = createODataV4Model({
      serviceUrl: 'https://example.test/odata/',
      groupId: '$direct',
      fetch: vi.fn(async () => new Response(JSON.stringify({
        'value': [{ ID: 'RECOVERED-1', Name: 'Recovered result' }],
        '@odata.count': 1,
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })),
    })
    const wrapper = mount(Ui5ComboBox)
    const api = wrapper.vm as unknown as Ui5ComboBoxPublicApi

    try {
      api.bindItems({
        model: 'catalog',
        path: '/Products',
        parameters: { pageSize: 10 },
        template: { key: '{ID}', text: '{Name}' },
      })
      api.setModel(failedModel, 'catalog')
      const failedBinding = api.getBinding('items') as unknown as {
        error: { value: Error | undefined }
        attachDataReceived: (handler: (event: { getParameters: () => { error?: Error } }) => void) => unknown
      }
      let receivedError: Error | undefined
      failedBinding.attachDataReceived((event) => {
        receivedError = event.getParameters().error
      })

      await vi.waitFor(() => expect(receivedError).toBeInstanceOf(Error))
      expect(api.getItems()).toEqual([])
      expect(api.isBound('items')).toBe(true)
      expect(failedBinding.error.value?.message).toContain('Catalog unavailable')

      const failedBindingApi = failedBinding as typeof failedBinding & {
        refresh: () => Promise<unknown>
      }
      await failedBindingApi.refresh()
      await vi.waitFor(() => expect(api.getItems()).toEqual([{ key: 'RECOVERED-1', text: 'Recovered result' }]))
      expect(api.getBinding('items')).toBe(failedBinding)
      expect(failedBinding.error.value).toBeUndefined()
      expect(fetch).toHaveBeenCalledTimes(2)

      api.setModel(recoveredModel, 'catalog')
      await vi.waitFor(() => expect(api.getItems()).toEqual([{ key: 'RECOVERED-1', text: 'Recovered result' }]))
      expect(api.isBound('items')).toBe(true)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('navigates the full item aggregation when the picker is closed', async () => {
    const wrapper = mount(Ui5ComboBox, { attachTo: document.body, props: { modelValue: 'Midtown', items } })
    const input = wrapper.get('input[role="combobox"]')
    ;(input.element as HTMLInputElement).focus()

    await input.trigger('keydown', { key: 'ArrowUp' })
    await nextTick()

    expect((wrapper.vm as any).getSelectedKey()).toBe('cedar')
    expect(input.element).toHaveProperty('value', 'Cedar')
    expect(document.activeElement).toBe(input.element)

    await input.trigger('keydown', { key: 'Escape' })
    expect((wrapper.vm as any).getSelectedKey()).toBe('migros')
    expect(input.element).toHaveProperty('value', 'Midtown')
    wrapper.unmount()
  })

  it('closes an open picker on Escape without discarding the typed value', async () => {
    const wrapper = mount(Ui5ComboBox, { attachTo: document.body, props: { items } })
    const input = wrapper.get('input[role="combobox"]')

    ;(input.element as HTMLInputElement).focus()
    await input.setValue('De')
    expect(document.body.querySelector('[role="listbox"]')).not.toBeNull()
    await input.trigger('keydown', { key: 'Escape' })

    expect(document.body.querySelector('[role="listbox"]')).toBeNull()
    expect(input.element).toHaveProperty('value', 'De')
    expect(document.activeElement).toBe(input.element)
    wrapper.unmount()
  })

  it('selects the current value when F4 opens the picker, matching ComboBoxBase onsapshow', async () => {
    const wrapper = mount(Ui5ComboBox, { attachTo: document.body, props: { modelValue: 'Midtown', items } })
    const input = wrapper.get('input[role="combobox"]')

    ;(input.element as HTMLInputElement).focus()
    await input.trigger('keydown', { key: 'F4' })
    await nextTick()

    expect((wrapper.vm as any).isOpen()).toBe(true)
    expect(input.element).toHaveProperty('selectionStart', 0)
    expect(input.element).toHaveProperty('selectionEnd', 'Midtown'.length)
    expect(document.activeElement).toBe(input.element)
    wrapper.unmount()
  })

  it('selects a clicked option, emits itemPressed, and keeps the input as the focus target', async () => {
    const wrapper = mount(Ui5ComboBox, { attachTo: document.body, props: { items } })
    const input = wrapper.get('input[role="combobox"]')
    const api = wrapper.vm as unknown as Ui5ComboBoxPublicApi
    const selectionChange = vi.fn((_event: Ui5ComboBoxSelectionChangeEvent) => {})
    const change = vi.fn((_event: Ui5ComboBoxChangeManagedEvent) => {})
    api.attachSelectionChange(selectionChange)
    api.attachChange(change)

    ;(input.element as HTMLInputElement).focus()
    await input.trigger('keydown', { key: 'F4' })
    await nextTick()
    expect(wrapper.emitted('keydown')).toHaveLength(1)
    expect((wrapper.vm as any).isOpen()).toBe(true)
    document.body.querySelector<HTMLElement>('[role="option"][id="migros"]')?.click()
    await nextTick()

    expect((wrapper.vm as any).getSelectedKey()).toBe('migros')
    expect(selectionChange).toHaveBeenCalledTimes(1)
    expect(selectionChange.mock.calls[0]?.[0].getParameter('selectedItem')).toEqual(expect.objectContaining({ id: 'migros', key: 'migros' }))
    expect(change).toHaveBeenCalledTimes(1)
    expect(change.mock.calls[0]?.[0].getParameter('value')).toBe('Midtown')
    expect(change.mock.calls[0]?.[0].getParameter('itemPressed')).toBe(true)
    expect(wrapper.emitted('change')?.at(-1)?.[0]).toMatchObject({ value: 'Midtown', itemPressed: true })
    expect(document.activeElement).toBe(input.element)
    wrapper.unmount()
  })

  it('preserves the clicked item when multiple items share the same key', async () => {
    const duplicateItems = [
      { id: 'same-key-first', key: 'shared', text: 'First label' },
      { id: 'same-key-second', key: 'shared', text: 'First label' },
    ]
    const wrapper = mount(Ui5ComboBox, { attachTo: document.body, props: { id: 'duplicate-key-combo', items: duplicateItems } })
    const api = wrapper.vm as unknown as Ui5ComboBoxPublicApi
    const input = wrapper.get('input[role="combobox"]')
    const selectionChange = vi.fn((_event: Ui5ComboBoxSelectionChangeEvent) => {})
    api.attachSelectionChange(selectionChange)

    try {
      await input.trigger('keydown', { key: 'F4' })
      await nextTick()
      const first = document.getElementById('same-key-first')!
      const second = document.getElementById('same-key-second')!
      expect(first.getAttribute('aria-selected')).toBe('false')
      expect(second.getAttribute('aria-selected')).toBe('false')

      second.click()
      await nextTick()

      expect(api.getSelectedItem()).toMatchObject({ id: 'same-key-second', key: 'shared', text: 'First label' })
      expect(api.getSelectedItemId()).toBe('same-key-second')
      expect(api.getValue()).toBe('First label')
      expect(selectionChange).toHaveBeenCalledOnce()
      expect(selectionChange.mock.calls[0]?.[0].getParameter('selectedItem')).toBe(api.getSelectedItem())

      await input.trigger('keydown', { key: 'F4' })
      await nextTick()
      const renderedFirst = document.getElementById('same-key-first')!
      const renderedSecond = document.getElementById('same-key-second')!
      expect(renderedFirst.getAttribute('aria-selected')).toBe('false')
      expect(renderedSecond.getAttribute('aria-selected')).toBe('true')
    }
    finally {
      wrapper.unmount()
    }
  })
})

describe('sap.m.ComboBox class parity', () => {
  it('marks the input with sapMComboBoxInner and omits the TextField marker class', () => {
    const wrapper = mount(Ui5ComboBox, { props: { id: 'cbp' } })
    expect(wrapper.get('#cbp-inner').classes()).toContain('sapMComboBoxInner')
    expect(wrapper.get('#cbp').classes()).not.toContain('sapMComboBoxTextField')
    const field = mount(Ui5ComboBoxTextField, { props: { id: 'tf' } })
    expect(field.get('#tf').classes()).toContain('sapMComboBoxTextField')
    expect(field.get('#tf-inner').classes()).not.toContain('sapMComboBoxInner')
  })
})

describe('sap.m.ComboBox arrow icon parity', () => {
  it('labels the arrow "Select Options" inside an aria-hidden icon container', async () => {
    const wrapper = mount(Ui5ComboBox, { props: { id: 'cba' }, attachTo: document.body })
    await nextTick()
    await nextTick()
    expect(wrapper.get('#cba-arrow').attributes('aria-label')).toBe('Select Options')
    expect(wrapper.get('.sapMInputBaseIconContainer').attributes('aria-hidden')).toBe('true')
    expect(wrapper.find('#cba-arrow .sapUiIconTitle').exists()).toBe(false)
    expect(wrapper.get('#cba-arrow').classes()).not.toContain('sapMComboBoxArrow')
    wrapper.unmount()
  })
})

describe('sap.m.ComboBox SeparatorItem group headers', () => {
  const items = [
    { key: '', text: 'Include', separator: true },
    { key: 'EQ', text: 'equal to' },
    { key: '', text: 'Exclude', separator: true },
    { key: 'NE', text: 'not equal to' },
  ]

  it('renders separators as sapMGHLI group headers that own the next item and cannot be selected', async () => {
    const wrapper = mount(Ui5ComboBox, { props: { id: 'sep', items }, attachTo: document.body })
    await nextTick()
    await nextTick()
    await wrapper.get('#sep-arrow').trigger('click')
    await nextTick()
    const headers = Array.from(document.querySelectorAll<HTMLElement>('.sapMGHLI'))
    expect(headers.map(header => header.textContent?.trim())).toEqual(['Include', 'Exclude'])
    expect(headers[0]!.getAttribute('role')).toBe('group')
    expect(headers[0]!.getAttribute('aria-roledescription')).toBe('Group Header')
    expect(headers[0]!.getAttribute('aria-owns')).toBe(headers[0]!.nextElementSibling?.id)
    headers[0]!.click()
    expect(wrapper.emitted('selectionChange')).toBeUndefined()
    wrapper.unmount()
  })

  it('hides a group header whose items are all filtered out', async () => {
    const wrapper = mount(Ui5ComboBox, { props: { id: 'sepf', items }, attachTo: document.body })
    const input = wrapper.get('#sepf-inner')
    await input.setValue('not')
    await input.trigger('input')
    await nextTick()
    expect(Array.from(document.querySelectorAll('.sapMGHLI')).map(header => header.textContent?.trim())).toEqual(['Exclude'])
    wrapper.unmount()
  })
})
