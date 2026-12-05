import type { Ui5GenericTagPublicApi } from '../../packages/ui5-vue/src/ui5GenericTag'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Ui5GenericTag from '../../packages/ui5-vue/src/Ui5GenericTag.vue'
import { ui5GenericTagMetadata } from '../../packages/ui5-vue/src/ui5GenericTagMetadata'
import Ui5ObjectNumber from '../../packages/ui5-vue/src/Ui5ObjectNumber.vue'

describe('sap.m.GenericTag', () => {
  it('resolves inherited getDomRef suffixes to named inner DOM nodes', () => {
    const wrapper = mount(Ui5GenericTag, { attachTo: document.body, props: { id: 'suffix-tag', valueState: 'Error' } })
    const api = wrapper.vm as unknown as Ui5GenericTagPublicApi

    expect(api.getDomRef()).toBe(wrapper.element)
    expect(api.getDomRef('text')).toBe(wrapper.get('#suffix-tag-text').element)
    expect(api.getDomRef('errorIcon')).toBe(wrapper.get('#suffix-tag-errorIcon').element)
    expect(api.getDomRef('missing')).toBeNull()

    wrapper.unmount()
  })

  it('tracks ObjectNumber value changes and detaches listeners when the aggregation changes', async () => {
    const firstValue = mount(Ui5ObjectNumber, { props: { id: 'first-value', number: '12', unit: 'USD' } })
    const secondValue = mount(Ui5ObjectNumber, { props: { id: 'second-value', number: '4', unit: 'EUR' } })
    const wrapper = mount(Ui5GenericTag, { props: { value: firstValue.vm } })
    const api = wrapper.vm as unknown as Ui5GenericTagPublicApi
    const invalidated = vi.fn()
    api.attachEvent('_valueChanged', invalidated)

    expect(wrapper.get('.sapMGenericTagValue .sapMObjectNumberInner').text()).toBe('12 USD')
    firstValue.vm.setNumber('24')
    await nextTick()
    expect(wrapper.get('.sapMGenericTagValue .sapMObjectNumberInner').text()).toBe('24 USD')
    expect(invalidated).toHaveBeenCalledTimes(1)
    await firstValue.setProps({ number: '30' })
    await nextTick()
    expect(wrapper.get('.sapMGenericTagValue .sapMObjectNumberInner').text()).toBe('30 USD')
    expect(invalidated).toHaveBeenCalledTimes(2)

    api.setValue(secondValue.vm)
    expect(invalidated).toHaveBeenCalledTimes(3)
    firstValue.vm.setNumber('36')
    expect(invalidated).toHaveBeenCalledTimes(3)
    secondValue.vm.setNumber('8')
    await nextTick()
    expect(wrapper.get('.sapMGenericTagValue .sapMObjectNumberInner').text()).toBe('8 EUR')
    expect(invalidated).toHaveBeenCalledTimes(4)

    api.destroyValue()
    secondValue.vm.setNumber('10')
    await nextTick()
    expect(invalidated).toHaveBeenCalledTimes(5)
    expect(wrapper.find('.sapMGenericTagValue').exists()).toBe(false)
    wrapper.unmount()
    firstValue.unmount()
    secondValue.unmount()
  })

  it('supports inherited Control visibility and SAP hidden placeholder rendering', async () => {
    const wrapper = mount(Ui5GenericTag, { props: { id: 'hidden-tag', text: 'Revenue', visible: false } })
    const api = wrapper.vm as unknown as Ui5GenericTagPublicApi

    expect(api.getVisible()).toBe(false)
    expect(api.getProperty('visible')).toBe(false)
    expect(api.getDomRef()).toBeNull()
    expect(wrapper.get('.sapUiHiddenPlaceholder').attributes('data-sap-ui')).toBe('sap-ui-invisible-hidden-tag')
    expect(wrapper.find('.sapMGenericTag').exists()).toBe(false)

    api.setVisible(true)
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()).toBe(wrapper.element)
    expect(wrapper.get('.sapMGenericTagText').text()).toBe('Revenue')
    expect(wrapper.emitted('update:visible')).toEqual([[true]])
    api.setProperty('visible', false)
    await wrapper.vm.$nextTick()
    expect(api.getProperty('visible')).toBe(false)
    expect(wrapper.find('.sapMGenericTag').exists()).toBe(false)
    expect(wrapper.emitted('update:visible')).toEqual([[true], [false]])
  })

  it('renders inherited busy and blocked states with delay, focus, and press suppression', async () => {
    vi.useFakeTimers()
    const wrapper = mount(Ui5GenericTag, { props: { id: 'busy-tag', busy: true, busyIndicatorDelay: 100 } })
    const api = wrapper.vm as unknown as Ui5GenericTagPublicApi

    expect(api.getBusy()).toBe(true)
    expect(api.isBusy()).toBe(true)
    expect(api.getBusyIndicatorDelay()).toBe(100)
    expect(wrapper.attributes('aria-busy')).toBeUndefined()
    await vi.advanceTimersByTimeAsync(99)
    expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('aria-busy')).toBe('true')
    expect(wrapper.get('[role="progressbar"]').attributes('aria-valuetext')).toBe('Please wait')
    expect(api.getFocusDomRef()).toBe(wrapper.get('.sapUiLocalBusyIndicator').element)
    await wrapper.trigger('click')
    expect(wrapper.emitted('press')).toBeUndefined()

    api.setBusy(false).setBlocked(true)
    await wrapper.vm.$nextTick()
    expect(api.getBusy()).toBe(false)
    expect(api.getBlocked()).toBe(true)
    expect(api.getFocusDomRef()).toBe(wrapper.get('.sapUiBlockLayerOnly').element)
    await wrapper.trigger('click')
    expect(wrapper.emitted('press')).toBeUndefined()

    wrapper.unmount()
    vi.useRealTimers()
  })

  it('exposes the inherited TooltipBase string getter', () => {
    const wrapper = mount(Ui5GenericTag, { props: { tooltip: 'Tag details' } })

    expect(wrapper.vm.getTooltip_AsString()).toBe('Tag details')
    wrapper.vm.setTooltip(null)
    expect(wrapper.vm.getTooltip_AsString()).toBe('')
  })

  it('supports TooltipBase controls and tooltip aggregation mutation', async () => {
    const tooltipBase = { getText: () => 'Tag help' }
    const wrapper = mount(Ui5GenericTag, { props: { text: 'Revenue', tooltip: tooltipBase } })
    const api = wrapper.vm as unknown as Ui5GenericTagPublicApi

    expect(api.getTooltip()).toBe(tooltipBase)
    expect(() => api.getProperty('tooltip' as never)).toThrow(/Property "tooltip" does not exist in Element sap\.m\.GenericTag#/)
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(api.getTooltip_Text()).toBe('Tag help')
    expect(api.getAggregation('tooltip')).toBe(tooltipBase)
    expect(wrapper.attributes('title')).toBe('Tag help')

    api.setTooltip('Revenue details')
    await wrapper.vm.$nextTick()
    expect(api.getTooltip_AsString()).toBe('Revenue details')
    expect(wrapper.emitted('update:tooltip')).toEqual([['Revenue details']])
    api.destroyAggregation('tooltip')
    expect(api.getTooltip()).toBeNull()
  })

  it('exposes the default value aggregation through inherited aggregation methods', () => {
    const value = mount(Ui5ObjectNumber, { props: { number: '12', unit: 'USD' } })
    const wrapper = mount(Ui5GenericTag)
    const api = wrapper.vm as unknown as Ui5GenericTagPublicApi

    expect(api.getAggregation('value', value.vm)).toBe(value.vm)
    expect(api.getValue()).toBe(value.vm)
    expect(api.removeAggregation('value', value.vm)).toBeNull()
    expect(api.getValue()).toBe(value.vm)
    expect(api.setAggregation('value', null).getValue()).toBeNull()
    expect(api.getAggregation('value')).toBeNull()

    wrapper.unmount()
    value.unmount()
  })

  it('supports inherited Element association APIs and fieldHelpDisplay', () => {
    const wrapper = mount(Ui5GenericTag, { props: { id: 'association-tag' } })
    const api = wrapper.vm as unknown as Ui5GenericTagPublicApi
    const label = { getId: () => 'association-label' }
    const fieldHelp = { getId: () => 'association-field-help' }

    expect(ui5GenericTagMetadata.getAssociation('fieldHelpDisplay')?.multiple).toBeFalsy()
    expect(api.getAssociation('fieldHelpDisplay')).toBeNull()
    expect(api.getAssociation('ariaLabelledBy', [])).toEqual([])
    expect(wrapper.emitted('update:ariaLabelledBy')).toBeUndefined()
    expect(api.addAssociation('ariaLabelledBy', label).getId()).toBe(api.getId())
    expect(api.getAssociation('ariaLabelledBy')).toEqual(['association-label'])
    expect(api.removeAssociation('ariaLabelledBy', label)).toBe('association-label')
    expect(api.removeAllAssociation('ariaLabelledBy')).toEqual([])
    expect(api.setAssociation('fieldHelpDisplay', fieldHelp).getId()).toBe(api.getId())
    expect(api.getFieldHelpDisplay()).toBe('association-field-help')
    expect(api.getAssociation('fieldHelpDisplay')).toBe('association-field-help')
    expect(api.setFieldHelpDisplay(null).getFieldHelpDisplay()).toBeNull()
    expect(wrapper.emitted('update:fieldHelpDisplay')).toEqual([[fieldHelp], [null]])
    expect(() => api.addAssociation('fieldHelpDisplay', fieldHelp)).toThrow(/wrong cardinality/)
    expect(() => api.getAssociation('unknown')).toThrow(/does not exist/)
    wrapper.unmount()
  })

  it('matches EventProvider once, data, listener context, detaching and default prevention', () => {
    const wrapper = mount(Ui5GenericTag)
    const api = wrapper.vm as unknown as Ui5GenericTagPublicApi
    const listener = { onEvent: vi.fn(function (this: unknown, event: { getParameter: (name: string) => unknown, preventDefault: () => void }, data?: unknown) {
      expect(this).toBe(listener)
      expect(event.getParameter('value')).toBe(42)
      expect(data).toEqual({ source: 'test' })
      event.preventDefault()
    }) }

    api.attachEventOnce('custom', { source: 'test' }, listener.onEvent, listener)
    expect(api.fireEvent('custom', { value: 42 }, true)).toBe(false)
    expect(api.fireEvent('custom', { value: 42 }, true)).toBe(true)
    expect(listener.onEvent).toHaveBeenCalledOnce()

    const regular = vi.fn()
    api.attachEvent('custom', regular, listener)
    api.detachEvent('custom', regular, listener)
    api.fireEvent('custom')
    expect(regular).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('reports UI5, press, and Vue event listeners and clears one-shot registrations', () => {
    const wrapper = mount(Ui5GenericTag)
    const api = wrapper.vm as unknown as Ui5GenericTagPublicApi
    const press = vi.fn()
    const once = vi.fn()

    expect(api.getMetadata().getAllPublicMethods()).toContain('hasListeners')
    expect(api.hasListeners('press')).toBe(false)
    expect(api.hasListeners('custom')).toBe(false)
    api.attachPress(press)
    expect(api.hasListeners('press')).toBe(true)
    api.detachPress(press)
    expect(api.hasListeners('press')).toBe(false)
    api.attachEventOnce('custom', once)
    expect(api.hasListeners('custom')).toBe(true)
    api.fireEvent('custom')
    expect(once).toHaveBeenCalledOnce()
    expect(api.hasListeners('custom')).toBe(false)
    wrapper.unmount()
    expect(api.hasListeners('press')).toBe(false)

    const vueWrapper = mount(Ui5GenericTag, { props: { onPress: vi.fn() } })
    const vueApi = vueWrapper.vm as unknown as Ui5GenericTagPublicApi
    expect(vueApi.hasListeners('press')).toBe(true)
    vueWrapper.unmount()
    expect(vueApi.hasListeners('press')).toBe(false)
  })

  it('supports inherited destruction and prevents events after destroy', async () => {
    const wrapper = mount(Ui5GenericTag, { props: { id: 'destroyed-tag' } })
    const api = wrapper.vm as unknown as Ui5GenericTagPublicApi
    const press = vi.fn()

    api.attachPress(press)
    expect(api.isDestroyed()).toBe(false)
    const destroyedApi = api.destroy()
    expect(destroyedApi.isDestroyed()).toBe(true)
    expect(api.getDomRef()).toBeNull()
    expect(api.firePress().isDestroyed()).toBe(true)
    await wrapper.vm.$nextTick()

    expect(press).not.toHaveBeenCalled()
    expect(wrapper.get('.sapUiHiddenPlaceholder').attributes('data-sap-ui')).toBe('sap-ui-invisible-destroyed-tag')
  })

  it('reports destruction start before value cleanup completes', () => {
    const wrapper = mount(Ui5GenericTag)
    const api = (wrapper.vm as unknown as Ui5GenericTagPublicApi).getInterface()
    const stateDuringValueCleanup: Array<[boolean, boolean]> = []
    const value = {
      attachEvent: vi.fn(),
      detachEvent: vi.fn(() => stateDuringValueCleanup.push([api.isDestroyStarted(), api.isDestroyed()])),
    }

    expect(api.isDestroyStarted()).toBe(false)
    api.setValue(value)
    api.destroy()

    expect(stateDuringValueCleanup).toEqual([[true, false]])
    expect(api.isDestroyStarted()).toBe(true)
    expect(api.isDestroyed()).toBe(true)
    wrapper.unmount()
  })

  it('renders native status structure and accessibility relations', () => {
    const wrapper = mount(Ui5GenericTag, { props: { id: 'tag', text: 'Revenue', status: 'Success' } })
    expect(wrapper.classes()).toContain('sapMGenericTagSuccess')
    expect(wrapper.attributes()).toMatchObject({ 'role': 'button', 'tabindex': '0', 'aria-roledescription': 'Object Tag' })
    expect(wrapper.get('#tag-text').text()).toBe('Revenue')
    expect(wrapper.get('.sapMGenericTagIcon').attributes('data-sap-ui-icon-content')).toBe('\uE1C1')
    expect(wrapper.get('.sapMGenericTagIcon').attributes('style')).toContain('font-family: SAP-icons')
    expect(wrapper.attributes('aria-labelledby')).toContain('tag-text')
    expect(wrapper.attributes('aria-labelledby')).toContain('tag-status')
  })

  it('mirrors the Information status icon like the UI5 Icon renderer', () => {
    const information = mount(Ui5GenericTag, { props: { text: 'Information', status: 'Information' } })
    expect(information.get('.sapMGenericTagIcon').classes()).toContain('sapUiIconMirrorInRTL')

    const success = mount(Ui5GenericTag, { props: { text: 'Success', status: 'Success' } })
    expect(success.get('.sapMGenericTagIcon').classes()).not.toContain('sapUiIconMirrorInRTL')
  })

  it('references only existing value and status labels in renderer order', () => {
    const empty = mount(Ui5GenericTag, { props: { id: 'empty-tag', text: 'Revenue' } })
    expect(empty.attributes('aria-labelledby')).toBe('empty-tag-text')

    const value = mount(Ui5ObjectNumber, { props: { id: 'success-value', state: 'Success', number: '12' } })
    const matchingStatus = mount(Ui5GenericTag, { props: { id: 'matching-tag', text: 'Revenue', status: 'Success', value: value.vm } })
    expect(matchingStatus.attributes('aria-labelledby')).toBe('matching-tag-text success-value')

    const differentStatus = mount(Ui5GenericTag, { props: { id: 'different-tag', text: 'Revenue', status: 'Warning', value: value.vm } })
    expect(differentStatus.attributes('aria-labelledby')).toBe('different-tag-status different-tag-text success-value')

    empty.unmount()
    matchingStatus.unmount()
    differentStatus.unmount()
    value.unmount()
  })

  it('uses the pinned sap.m locale messages for role and status descriptions', () => {
    const previousLanguage = document.documentElement.lang
    document.documentElement.lang = 'de'
    const wrapper = mount(Ui5GenericTag, { props: { id: 'localized-tag', text: 'Umsatz', status: 'Warning' } })

    expect(wrapper.attributes('aria-roledescription')).toBe('Objekt-Tag')
    expect(wrapper.get('#localized-tag-status').text()).toBe('Wertzustand Warnung')

    wrapper.unmount()
    document.documentElement.lang = previousLanguage
  })

  it('exposes inherited style-class methods on the public API', async () => {
    const wrapper = mount(Ui5GenericTag)
    const api = wrapper.vm as unknown as Ui5GenericTagPublicApi

    api.addStyleClass('consumer-class second-class')
    await nextTick()
    expect(api.hasStyleClass('consumer-class second-class')).toBe(true)
    expect(wrapper.classes()).toContain('consumer-class')

    api.toggleStyleClass('consumer-class')
    await nextTick()
    expect(api.hasStyleClass('consumer-class')).toBe(false)
    expect(wrapper.classes()).not.toContain('consumer-class')

    api.removeStyleClass('second-class')
    await nextTick()
    expect(api.hasStyleClass('second-class')).toBe(false)
    expect(wrapper.classes()).not.toContain('second-class')
    wrapper.unmount()
  })

  it('supports full and status-icon-hidden design plus value-state error override', () => {
    const normal = mount(Ui5GenericTag, { props: { text: 'Value', status: 'Warning', valueState: 'Error', value: { number: '42', unit: 'USD' } } })
    expect(normal.find('.sapMGenericTagIcon').element).toBeTruthy()
    expect(normal.find('.sapMGenericTagErrorIcon').element).toBeTruthy()
    expect(normal.get('.sapMGenericTagErrorIcon').attributes('style')).toContain('font-family: SAP-icons')
    expect(normal.html()).not.toContain('sapMGenericTagValue')
    const hidden = mount(Ui5GenericTag, { props: { text: 'Hidden icon', status: 'Warning', design: 'StatusIconHidden' } })
    expect(hidden.html()).not.toContain('sapMGenericTagIcon')
    expect(hidden.classes()).toContain('sapMGenericTagWarning')
  })

  it('provides the OverflowToolbar contract and overflow styling hooks', () => {
    const wrapper = mount(Ui5GenericTag)
    const api = wrapper.vm as unknown as Ui5GenericTagPublicApi
    const config = api.getOverflowToolbarConfig()

    expect(config.canOverflow).toBe(true)
    expect(config.invalidationEvents).toEqual(['_valueChanged'])
    config.onBeforeEnterOverflow(api)
    expect(wrapper.classes()).toContain('sapMGenericTagOverflowToolbar')
    config.onAfterExitOverflow(api)
    expect(wrapper.classes()).not.toContain('sapMGenericTagOverflowToolbar')
  })

  it('supports the inherited Element prop getter and setter alias', () => {
    const wrapper = mount(Ui5GenericTag, { props: { text: 'Initial' } })
    const api = wrapper.vm as unknown as Ui5GenericTagPublicApi

    expect(api.prop('text')).toBe('Initial')
    expect(api.prop('text', 'Changed').getText()).toBe('Changed')
    expect(api.getText()).toBe('Changed')
    expect(wrapper.emitted('update:text')).toEqual([['Changed']])
    expect(api.prop('unknown')).toBeUndefined()
  })

  it('matches the SAP default aggregation, hidden icons, and toolbar interfaces', () => {
    const metadata = ui5GenericTagMetadata

    expect(metadata.getDefaultAggregationName()).toBe('value')
    expect(metadata.getDefaultAggregation()).toMatchObject({ name: 'value', type: 'sap.m.ObjectNumber' })
    expect(metadata.getAllPrivateAggregations()).toMatchObject({
      _statusIcon: { type: 'sap.ui.core.Icon', visibility: 'hidden' },
      _errorIcon: { type: 'sap.ui.core.Icon', visibility: 'hidden' },
    })
    expect(metadata.getInterfaces()).toEqual([
      'sap.m.IOverflowToolbarContent',
      'sap.m.IOverflowToolbarFlexibleContent',
      'sap.m.IToolbarInteractiveControl',
    ])
    expect(metadata.isInstanceOf('sap.m.IOverflowToolbarContent')).toBe(true)
    expect(metadata.isInstanceOf('sap.m.IToolbarInteractiveControl')).toBe(true)
    expect(metadata.isInstanceOf('sap.m.IOverflowToolbarFlexibleContent')).toBe(true)
  })

  it('reacts to consumer status, design, and tooltip updates', async () => {
    const wrapper = mount(Ui5GenericTag, { props: { id: 'reactive-tag', text: 'Revenue', status: 'Warning', tooltip: 'Initial details' } })
    expect(wrapper.attributes('title')).toBe('Initial details')
    expect(wrapper.find('.sapMGenericTagIcon').exists()).toBe(true)

    await wrapper.setProps({ status: 'Success', design: 'StatusIconHidden', tooltip: 'Updated details' })

    expect(wrapper.classes()).toContain('sapMGenericTagSuccess')
    expect(wrapper.find('.sapMGenericTagIcon').exists()).toBe(false)
    expect(wrapper.attributes('title')).toBe('Updated details')
    expect(wrapper.attributes('aria-labelledby')).toContain('reactive-tag-text')
  })

  it('fires once on click, Enter down, and Space up and maintains active keyboard state', async () => {
    const wrapper = mount(Ui5GenericTag, { props: { text: 'Activate' } })
    await wrapper.trigger('click')
    const enterDown = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    wrapper.element.dispatchEvent(enterDown)
    expect(enterDown.defaultPrevented).toBe(false)
    await nextTick()
    expect(wrapper.classes()).toContain('sapMGenericTagActive')
    wrapper.element.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true, cancelable: true }))
    await nextTick()
    expect(wrapper.classes()).not.toContain('sapMGenericTagActive')
    const spaceDown = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })
    wrapper.element.dispatchEvent(spaceDown)
    expect(spaceDown.defaultPrevented).toBe(true)
    wrapper.element.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true }))
    expect(wrapper.emitted('press')).toHaveLength(3)
  })

  it('maintains the pressed state throughout touch and clears it on end or cancel', async () => {
    const wrapper = mount(Ui5GenericTag, { props: { text: 'Touch' } })

    await wrapper.trigger('touchstart')
    expect(wrapper.classes()).toContain('sapMGenericTagActive')
    await wrapper.trigger('touchend')
    expect(wrapper.classes()).not.toContain('sapMGenericTagActive')

    await wrapper.trigger('touchstart')
    expect(wrapper.classes()).toContain('sapMGenericTagActive')
    await wrapper.trigger('touchcancel')
    expect(wrapper.classes()).not.toContain('sapMGenericTagActive')
    wrapper.unmount()
  })

  it.each(['Shift', 'Escape'])('cancels Space activation interrupted by %s', async (key) => {
    const wrapper = mount(Ui5GenericTag, { props: { text: 'Do not activate' } })

    await wrapper.trigger('keydown', { key: ' ' })
    await wrapper.trigger('keydown', { key })
    await wrapper.trigger('keyup', { key })
    await wrapper.trigger('keyup', { key: ' ' })
    expect(wrapper.emitted('press')).toBeUndefined()

    await wrapper.trigger('keydown', { key: ' ' })
    await wrapper.trigger('keyup', { key: ' ' })
    expect(wrapper.emitted('press')).toHaveLength(1)
    wrapper.unmount()
  })

  it('exposes fluent property and association APIs with matching update events', async () => {
    const wrapper = mount(Ui5GenericTag, { props: { id: 'api-tag', text: 'Before' } })
    const api = wrapper.vm as unknown as Ui5GenericTagPublicApi
    const result = api.setText('After').setStatus('Information').setValueState('Error').addAriaLabelledBy('external-label')
    await wrapper.vm.$nextTick()
    expect(result.getText()).toBe('After')
    expect(api.getText()).toBe('After')
    expect(api.getStatus()).toBe('Information')
    expect(api.getValueState()).toBe('Error')
    expect(api.getAriaLabelledBy()).toEqual(['external-label'])
    expect(wrapper.attributes('aria-labelledby')).toContain('external-label')
    expect(wrapper.emitted('update:text')).toEqual([['After']])
    expect(wrapper.emitted('update:status')).toEqual([['Information']])
    expect(wrapper.emitted('update:valueState')).toEqual([['Error']])
    expect(api.getMetadata()).toBe(ui5GenericTagMetadata)
    expect(api.isA(['sap.m.GenericTag', 'sap.ui.core.Control'])).toBe(true)
    expect(api.getAccessibilityInfo().description).toContain('After')
    expect(api.getInterface().getId()).toBe('api-tag')
    expect(api.toString()).toBe('Element sap.m.GenericTag#api-tag')
    expect(api.isDestroyed()).toBe(false)
    api.allowTextSelection(true)
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()?.classList.contains('sapUiSelectable')).toBe(true)
    api.allowTextSelection(false)
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()?.classList.contains('sapUiSelectable')).toBe(false)
    const missingPublicMethods = ui5GenericTagMetadata.getPublicMethods().filter(method => typeof (api as unknown as Record<string, unknown>)[method] !== 'function')
    expect(missingPublicMethods).toEqual([])
    api.setValue({ number: '42' }).destroyValue()
    expect(api.getValue()).toBeNull()
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual([null])
    const press = vi.fn()
    api.attachPress(press)
    api.firePress()
    expect(press).toHaveBeenCalledOnce()
    api.detachPress(press)
    api.firePress()
    expect(press).toHaveBeenCalledOnce()
    wrapper.unmount()
    expect(api.isDestroyed()).toBe(true)
  })

  it('implements inherited field-group validation APIs', () => {
    const wrapper = mount(Ui5GenericTag, { props: { fieldGroupIds: ['shipping', 'billing'] } })
    const api = wrapper.vm as unknown as Ui5GenericTagPublicApi
    const validate = vi.fn()

    expect(api.getFieldGroupIds()).toEqual(['shipping', 'billing'])
    expect(api.checkFieldGroupIds()).toBe(true)
    expect(api.checkFieldGroupIds('shipping,billing')).toBe(true)
    expect(api.checkFieldGroupIds('shipping, billing')).toBe(false)
    expect(api.checkFieldGroupIds([])).toBe(true)

    api.attachValidateFieldGroup(validate)
    api.setFieldGroupIds(['inventory'])
    expect(api.getProperty('fieldGroupIds')).toEqual(['inventory'])
    expect(wrapper.emitted('update:fieldGroupIds')).toEqual([[['inventory']]])
    api.triggerValidateFieldGroup(['inventory'])
    expect(validate.mock.calls[0]?.[0].getParameter('fieldGroupIds')).toEqual(['inventory'])
    expect(wrapper.emitted('validateFieldGroup')?.[0]?.[0]).toMatchObject({ type: 'validateFieldGroup' })

    api.detachValidateFieldGroup(validate)
    api.triggerValidateFieldGroup(['inventory'])
    expect(validate).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('returns inherited ManagedObject property origin information', () => {
    const sourcedText = Object.assign(Reflect.construct(String, ['Revenue']), { originInfo: { source: 'resource bundle', locale: 'en' } })
    const wrapper = mount(Ui5GenericTag, { props: { text: sourcedText as unknown as string } })
    const api = wrapper.vm as unknown as Ui5GenericTagPublicApi

    expect(api.getOriginInfo('text')).toBe(sourcedText.originInfo)
    expect(api.getOriginInfo('status')).toBeNull()
    wrapper.unmount()
  })

  it('exposes Control label targeting and Element focusability', () => {
    const wrapper = mount(Ui5GenericTag, { attachTo: document.body, props: { id: 'shipment-tag' } })
    const api = wrapper.vm as unknown as Ui5GenericTagPublicApi
    const element = wrapper.element as HTMLElement
    const originalElementsFromPoint = document.elementsFromPoint
    const elementsFromPoint = vi.fn(() => [element])
    Object.defineProperty(document, 'elementsFromPoint', { configurable: true, value: elementsFromPoint })
    vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({ x: 10, y: 10, width: 100, height: 24 } as DOMRect)
    Object.defineProperty(element, 'offsetWidth', { configurable: true, value: 100 })
    Object.defineProperty(element, 'offsetHeight', { configurable: true, value: 24 })

    try {
      expect(api.getIdForLabel()).toBe('shipment-tag')
      expect(api.isFocusable()).toBe(true)

      const blockLayer = document.createElement('div')
      blockLayer.className = 'sapUiBlockLayer'
      elementsFromPoint.mockReturnValue([blockLayer, element])
      expect(api.isFocusable()).toBe(false)

      elementsFromPoint.mockReturnValue([element])
      element.hidden = true
      expect(api.isFocusable()).toBe(false)
    }
    finally {
      wrapper.unmount()
      if (originalElementsFromPoint)
        Object.defineProperty(document, 'elementsFromPoint', { configurable: true, value: originalElementsFromPoint })
      else
        delete (document as Partial<Document>).elementsFromPoint
    }
  })

  it('renders the value as a SAP ObjectNumber and keeps the active class reactive', async () => {
    const wrapper = mount(Ui5GenericTag, { attachTo: document.body, props: { id: 'v', text: 'Cost', status: 'Error', value: { id: 'cost', number: '315', unit: 'K', state: 'Error', emphasized: true } } })

    expect(wrapper.get('#cost').classes()).toEqual(expect.arrayContaining(['sapMObjectNumber', 'sapMObjectNumberStatusError', 'sapMObjectNumberEmph', 'sapMGenericTagValue']))
    expect(wrapper.get('#cost-number').text()).toBe('315')
    expect(wrapper.attributes('aria-labelledby')).toBe('v-text cost')
    expect(wrapper.get('#v-statusIcon').attributes()).toMatchObject({ 'role': 'presentation', 'aria-label': 'Error' })
    expect(wrapper.get('#v-statusIcon .sapUiIconTitle').attributes('title')).toBe('Error')

    await wrapper.trigger('keydown', { key: ' ' })
    expect(wrapper.classes()).toContain('sapMGenericTagActive')
    await wrapper.setProps({ text: 'Costs' })
    expect(wrapper.classes()).toContain('sapMGenericTagActive')
    await wrapper.trigger('keyup', { key: ' ' })
    expect(wrapper.classes()).not.toContain('sapMGenericTagActive')
    expect(wrapper.emitted('press')).toHaveLength(1)
    wrapper.unmount()
  })
})
