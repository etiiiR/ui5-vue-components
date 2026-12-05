import type { Ui5RatingIndicatorPublicApi } from '../../packages/ui5-vue/src/ui5RatingIndicator'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { Ui5CustomData } from '../../packages/ui5-vue/src/ui5CustomData'
import Ui5Label from '../../packages/ui5-vue/src/Ui5Label.vue'
import Ui5RatingIndicator from '../../packages/ui5-vue/src/Ui5RatingIndicator.vue'
import { ui5RatingIndicatorMetadata } from '../../packages/ui5-vue/src/ui5RatingIndicatorMetadata'

describe('ui5RatingIndicator', () => {
  it('uses the pinned OpenUI5 rating accessibility messages for the document locale', () => {
    document.documentElement.lang = 'de'
    const wrapper = mount(Ui5RatingIndicator, { props: { value: 2.5 } })
    const api = wrapper.vm as unknown as Ui5RatingIndicatorPublicApi

    expect(wrapper.attributes('aria-roledescription')).toBe('Bewertungssterne')
    expect(wrapper.attributes('aria-valuetext')).toBe('2.5 von 5')
    expect(api.getAccessibilityInfo()).toMatchObject({ type: 'Bewertung', description: '2.5 von 5' })

    wrapper.unmount()
    document.documentElement.lang = ''
  })

  it('exposes pinned OpenUI5 metadata, interface identity and accessibility info', () => {
    const wrapper = mount(Ui5RatingIndicator, { props: { id: 'metadata-rating', value: 3.5, maxValue: 7 } })
    const api = wrapper.vm as unknown as Ui5RatingIndicatorPublicApi

    expect(api.getMetadata()).toBe(ui5RatingIndicatorMetadata)
    expect(api.isA(['sap.m.RatingIndicator', 'sap.m.Input'])).toBe(true)
    const exposed = api.getInterface()
    expect(exposed.getInterface()).toBe(exposed)
    expect(exposed.toString()).toBe('Element sap.m.RatingIndicator#metadata-rating')
    expect(ui5RatingIndicatorMetadata.getPropertyDefaults()).toMatchObject({ maxValue: 5, value: 0, visualMode: 'Half', required: false })
    expect(ui5RatingIndicatorMetadata.getPropertyDefaults()).toMatchObject({ iconSize: '', iconSelected: '', iconUnselected: '', iconHovered: '' })
    expect([api.getIconSize(), api.getIconSelected(), api.getIconUnselected(), api.getIconHovered()]).toEqual(['', '', '', ''])
    expect(ui5RatingIndicatorMetadata.getAllAssociations()).toHaveProperty('ariaLabelledBy')
    expect(ui5RatingIndicatorMetadata.getAllAssociations()).toHaveProperty('fieldHelpDisplay')
    expect(ui5RatingIndicatorMetadata.getAllEvents()).toHaveProperty('liveChange')
    expect(api.getAccessibilityInfo()).toEqual({ role: 'slider', type: 'Rating', description: '3.5 out of 7', focusable: true, enabled: true, editable: true })
    expect(wrapper.attributes('aria-roledescription')).toBe('Rating Indicator')
    wrapper.unmount()
  })

  it('exposes chainable APIs for icon, required, association and tooltip metadata', async () => {
    const wrapper = mount(Ui5RatingIndicator)
    const api = wrapper.vm as unknown as Ui5RatingIndicatorPublicApi
    const labelledBy = { getId: () => 'rating-label' }

    api.setIconSize('2rem').setIconSelected('sap-icon://heart').setRequired(true)
    api.setAriaLabelledBy([labelledBy]).setAriaDescribedBy(['rating-help']).setTooltip('Rate this item')
    await nextTick()

    expect(api.getIconSize()).toBe('2rem')
    expect(api.getIconSelected()).toBe('sap-icon://heart')
    expect(api.getRequired()).toBe(true)
    expect(wrapper.attributes('aria-description')).toBe('Required')
    expect(wrapper.attributes('aria-required')).toBeUndefined()
    expect(wrapper.attributes('aria-labelledby')).toBe('rating-label')
    expect(wrapper.attributes('aria-describedby')).toBe('rating-help')
    expect(api.getTooltip_AsString()).toBe('Rate this item')
    expect(api.setProperty('iconHovered', 'sap-icon://heart')).toBe(api.getInterface())
    const tooltipBase = { getText: () => 'Tooltip object text', destroy: vi.fn() }
    api.setTooltip(tooltipBase)
    expect(api.getTooltip()).toBe(tooltipBase)
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(api.getTooltip_Text()).toBe('Tooltip object text')
    await nextTick()
    expect(wrapper.attributes('title')).toBeUndefined()

    api.addAriaLabelledBy('second-label')
    await nextTick()
    expect(api.getAriaLabelledBy()).toEqual([labelledBy, 'second-label'])
    api.removeAriaLabelledBy(labelledBy)
    await nextTick()
    expect(api.getAriaLabelledBy()).toEqual(['second-label'])
    api.removeAllAriaDescribedBy()
    await nextTick()
    expect(api.getAriaDescribedBy()).toEqual([])
    api.destroyTooltip()
    expect(api.getTooltip()).toBeNull()
    expect(tooltipBase.destroy).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('supports the inherited fieldHelpDisplay association as an ID or Element reference', async () => {
    const wrapper = mount(Ui5RatingIndicator)
    const api = wrapper.vm as unknown as Ui5RatingIndicatorPublicApi
    const fieldHelp = { getId: () => 'rating-field-help' }

    expect(api.getFieldHelpDisplay()).toBeNull()
    expect(api.setFieldHelpDisplay(fieldHelp)).toBe(api.getInterface())
    expect(api.getFieldHelpDisplay()).toBe('rating-field-help')
    expect(wrapper.emitted('update:fieldHelpDisplay')?.at(-1)).toEqual([fieldHelp])
    expect(api.setFieldHelpDisplay(null)).toBe(api.getInterface())
    expect(api.getFieldHelpDisplay()).toBeNull()
    expect(wrapper.emitted('update:fieldHelpDisplay')?.at(-1)).toEqual([null])

    await wrapper.setProps({ fieldHelpDisplay: 'external-help' })
    expect(api.getFieldHelpDisplay()).toBe('external-help')
    wrapper.unmount()
  })

  it('supports inherited Control visibility, busy and field-group properties', async () => {
    const wrapper = mount(Ui5RatingIndicator, { props: { fieldGroupIds: ['review', 'rating'] } })
    const api = wrapper.vm as unknown as Ui5RatingIndicatorPublicApi

    api.addStyleClass('rating-custom-class')
    expect(api.hasStyleClass('rating-custom-class')).toBe(true)
    expect(wrapper.classes()).toContain('rating-custom-class')
    expect(api.isFocusable()).toBe(true)
    expect(api.getVisible()).toBe(true)
    expect(api.getBusy()).toBe(false)
    expect(api.getBusyIndicatorDelay()).toBe(1000)
    expect(api.getBusyIndicatorSize()).toBe('Medium')
    expect(api.getFieldGroupIds()).toEqual(['review', 'rating'])
    expect(api.checkFieldGroupIds()).toBe(true)
    expect(api.checkFieldGroupIds('review,rating')).toBe(true)
    expect(api.checkFieldGroupIds(['review', 'missing'])).toBe(false)
    expect(api.getControlsByFieldGroupId('review')).toEqual([])
    const validateFieldGroup = vi.fn()
    api.attachValidateFieldGroup(validateFieldGroup).triggerValidateFieldGroup(['review'])
    expect(validateFieldGroup.mock.calls[0]?.[0]).toMatchObject({ type: 'validateFieldGroup', parameters: { fieldGroupIds: ['review'] } })
    expect(wrapper.emitted('validateFieldGroup')).toHaveLength(1)
    api.detachValidateFieldGroup(validateFieldGroup)

    api.setVisible(false)
    await nextTick()
    expect(api.getDomRef()).toBeNull()
    expect(wrapper.find('.sapUiHiddenPlaceholder').exists()).toBe(true)
    api.setVisible(true).setBusyIndicatorDelay(0).setBusy(true)
    await nextTick()
    expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(true)
    expect(wrapper.attributes('aria-busy')).toBe('true')
    expect(wrapper.attributes('data-ui5-field-group-ids')).toBe('review,rating')
    expect(wrapper.emitted('update:visible')).toEqual([[false], [true]])
    expect(api.isBusy()).toBe(true)
    api.removeStyleClass('rating-custom-class')
    expect(api.hasStyleClass('rating-custom-class')).toBe(false)
    wrapper.unmount()
  })

  it('validates inherited field groups on an unmodified Enter keyup', async () => {
    const wrapper = mount(Ui5RatingIndicator, { props: { fieldGroupIds: ['review', 'rating'] } })
    const api = wrapper.vm as unknown as Ui5RatingIndicatorPublicApi
    const validateFieldGroup = vi.fn()
    const root = wrapper.get('[role="slider"]')

    api.attachValidateFieldGroup(validateFieldGroup)
    await root.trigger('keyup', { key: 'Enter', ctrlKey: true })
    await root.trigger('keyup', { key: 'Enter', altKey: true })
    await root.trigger('keyup', { key: 'Enter', shiftKey: true })
    expect(validateFieldGroup).not.toHaveBeenCalled()

    await root.trigger('keyup', { key: 'Enter' })
    expect(validateFieldGroup).toHaveBeenCalledOnce()
    expect(validateFieldGroup.mock.calls[0]?.[0].getParameter('fieldGroupIds')).toEqual(['review', 'rating'])

    await root.trigger('keyup', { key: 'Enter', metaKey: true })
    expect(validateFieldGroup).toHaveBeenCalledTimes(2)
    api.detachValidateFieldGroup(validateFieldGroup)
    wrapper.unmount()
  })

  it('keeps rating interactive until the delayed busy block appears', async () => {
    const wrapper = mount(Ui5RatingIndicator, { props: { busyIndicatorDelay: 100 } })
    const api = wrapper.vm as unknown as Ui5RatingIndicatorPublicApi
    const root = wrapper.get('[role="slider"]')

    vi.useFakeTimers()
    try {
      api.setBusy(true)
      await nextTick()
      await root.trigger('keydown', { key: 'ArrowRight' })
      expect(api.getValue()).toBe(1)

      await vi.advanceTimersByTimeAsync(100)
      await nextTick()
      expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(true)
      await root.trigger('keydown', { key: 'ArrowRight' })
      expect(api.getValue()).toBe(1)
    }
    finally {
      vi.useRealTimers()
      wrapper.unmount()
    }
  })

  it('implements inherited tooltip, customData, layoutData and child aggregations', async () => {
    class ManagedChild {
      parent: unknown = null
      aggregation: string | undefined
      destroyed = false

      getParent() { return this.parent }
      setParent(parent: unknown, aggregation?: string) {
        this.parent = parent
        this.aggregation = aggregation
      }

      destroy() { this.destroyed = true }
    }
    const wrapper = mount(Ui5RatingIndicator)
    const api = wrapper.vm as unknown as Ui5RatingIndicatorPublicApi
    const layout = new ManagedChild()
    const dependent = new ManagedChild()
    const dragDrop = new ManagedChild()
    const customData = new Ui5CustomData({ key: 'test', value: 'value', writeToDom: true })

    api.setLayoutData(layout)
    api.addDependent(dependent)
    api.addDragDropConfig(dragDrop)
    api.addCustomData(customData)
    expect(api.getAggregation('layoutData')).toBe(layout)
    expect(api.getAggregation('dependents')).toEqual([dependent])
    expect(api.getAggregation('dragDropConfig')).toEqual([dragDrop])
    expect(api.getAggregation('customData')).toEqual([customData])
    expect(layout.getParent()).toBe(api.getInterface())
    expect(dependent.aggregation).toBe('dependents')
    expect(dragDrop.aggregation).toBe('dragDropConfig')
    expect(customData.getParent()).toBe(api.getInterface())
    await nextTick()
    expect(wrapper.attributes('data-test')).toBe('value')

    expect(api.removeDependent(dependent)).toBe(dependent)
    expect(dependent.getParent()).toBeNull()
    api.destroyAggregation('layoutData')
    api.destroyAggregation('dependents')
    api.destroyAggregation('dragDropConfig')
    api.destroyAggregation('customData')
    expect(layout.destroyed).toBe(true)
    expect(dragDrop.destroyed).toBe(true)
    expect(customData.getParent()).toBeNull()
    wrapper.unmount()
  })

  it('does not emit property updates when setters keep their current values', () => {
    const wrapper = mount(Ui5RatingIndicator)
    const api = wrapper.vm as unknown as Ui5RatingIndicatorPublicApi

    api.setMaxValue(5)
      .setVisualMode('Half')
      .setIconSize(null)
      .setIconSelected(null)
      .setIconUnselected(null)
      .setIconHovered(null)
      .setTooltip(null)

    for (const property of ['maxValue', 'visualMode', 'iconSize', 'iconSelected', 'iconUnselected', 'iconHovered', 'tooltip'])
      expect(wrapper.emitted(`update:${property}`)).toBeUndefined()
    wrapper.unmount()
  })

  it('inherits and tracks required state from associated labels', async () => {
    const label = mount(Ui5Label, { props: { id: 'rating-required-label', labelFor: 'rating-required', required: true } })
    const rating = mount(Ui5RatingIndicator, { props: { id: 'rating-required' } })

    expect(rating.attributes('aria-description')).toBe('Required')
    await label.setProps({ required: false })
    expect(rating.attributes('aria-description')).toBeUndefined()
    await label.setProps({ required: true })
    expect(rating.attributes('aria-description')).toBe('Required')

    rating.unmount()
    label.unmount()
  })

  it('tracks a required label mounted after the rating indicator', async () => {
    const rating = mount(Ui5RatingIndicator, { props: { id: 'late-rating-required' } })
    expect(rating.attributes('aria-description')).toBeUndefined()

    const label = mount(Ui5Label, { props: { id: 'late-rating-label', labelFor: 'late-rating-required', required: true } })
    await nextTick()

    expect(rating.attributes('aria-description')).toBe('Required')
    label.unmount()
    await nextTick()
    expect(rating.attributes('aria-description')).toBeUndefined()
    rating.unmount()
  })

  it('supports UI5 change and liveChange attach, fire and detach APIs', () => {
    const wrapper = mount(Ui5RatingIndicator)
    const api = wrapper.vm as unknown as Ui5RatingIndicatorPublicApi
    const listener = { changes: 0 }
    const handler = vi.fn(function (this: typeof listener, event: { getParameter: (name: 'value') => number }, data?: unknown) {
      this.changes += event.getParameter('value')
      expect(data).toBe('drag')
    })

    api.attachLiveChange('drag', handler, listener).fireLiveChange({ value: 2.5 })
    expect(listener.changes).toBe(2.5)
    expect(wrapper.emitted('liveChange')?.[0]?.[0]).toMatchObject({ type: 'liveChange', value: 2.5 })
    api.detachLiveChange(handler, listener).fireLiveChange({ value: 1 })
    expect(listener.changes).toBe(2.5)
    wrapper.unmount()
  })

  it('validates maxValue as a managed int without truncating invalid values', () => {
    expect(() => mount(Ui5RatingIndicator, { props: { id: 'rating-max-int', maxValue: 2.5 } })).toThrow(
      '"2.5" is of type number, expected int for property "maxValue" of Control sap.m.RatingIndicator#rating-max-int',
    )

    const wrapper = mount(Ui5RatingIndicator, { props: { maxValue: 3 } })
    const api = wrapper.vm as unknown as Ui5RatingIndicatorPublicApi
    expect(() => api.setMaxValue(2.5)).toThrow(/expected int for property "maxValue"/)
    expect(api.getMaxValue()).toBe(3)
    wrapper.unmount()
  })

  it('validates imperative properties with their pinned UI5 data types', () => {
    const api = mount(Ui5RatingIndicator).vm as unknown as Ui5RatingIndicatorPublicApi

    expect(() => api.setEnabled(1 as unknown as boolean)).toThrow(/expected boolean for property "enabled"/)
    expect(() => api.setIconSize('2foo')).toThrow(/expected sap.ui.core.CSSSize for property "iconSize"/)
    expect(() => api.setIconSelected('bad#uri\n')).toThrow(/expected sap.ui.core.URI for property "iconSelected"/)
    expect(() => api.setVisualMode('Invalid' as 'Half')).toThrow(/expected sap.m.RatingIndicatorVisualMode for property "visualMode"/)
    expect(api.setMaxValue(Number.NaN).getMaxValue()).toBeNaN()
  })

  it('renders SAP slider semantics and accessible value', () => {
    const wrapper = mount(Ui5RatingIndicator, { props: { id: 'rating', value: 2.5, maxValue: 7, required: true } })
    expect(wrapper.attributes()).toMatchObject({ 'id': 'rating', 'role': 'slider', 'aria-valuemin': '0', 'aria-valuemax': '7', 'aria-valuenow': '2.5', 'aria-valuetext': '2.5 of 7', 'aria-roledescription': 'Rating Indicator', 'aria-description': 'Required' })
    expect(wrapper.attributes('aria-required')).toBeUndefined()
    expect(wrapper.findAll('.sapMRISel .sapMRIIconSel')).toHaveLength(7)
    expect((wrapper.element as HTMLElement).style.width).toBe('186px')
    expect((wrapper.get('.sapMRISel').element as HTMLElement).style.width).toBe('66px')
    expect((wrapper.get('.sapMRIUnselWrapper').element as HTMLElement).style.width).toBe('120px')
    expect(wrapper.get('.sapMRIIconSel').attributes('data-sap-ui-icon-content')).toBe('\uE065')
  })

  it('rounds values to half or full visual mode and emits v-model updates', async () => {
    const wrapper = mount(Ui5RatingIndicator)
    const api = wrapper.vm as unknown as Ui5RatingIndicatorPublicApi
    api.setValue(2.2)
    expect(api.getValue()).toBe(2)
    await wrapper.setProps({ visualMode: 'Half' })
    api.setValue(2.3)
    expect(api.getValue()).toBe(2.5)
    expect(wrapper.emitted('update:value')?.map(args => args[0])).toEqual([2, 2.5])
  })

  it('resets the value when setValue receives null or undefined', () => {
    const wrapper = mount(Ui5RatingIndicator, { props: { value: 3.5 } })
    const api = wrapper.vm as unknown as Ui5RatingIndicatorPublicApi

    expect(api.setValue(null).getValue()).toBe(0)
    expect(api.setValue(2).setValue(undefined).getValue()).toBe(0)
    wrapper.unmount()
  })

  it('emits a value update when a new maxValue clamps the rating', async () => {
    const wrapper = mount(Ui5RatingIndicator, { props: { value: 4.5, maxValue: 5 } })

    await wrapper.setProps({ maxValue: 3 })

    expect(wrapper.emitted('update:value')).toEqual([[3]])
    expect((wrapper.vm as unknown as Ui5RatingIndicatorPublicApi).getValue()).toBe(3)
    wrapper.unmount()
  })

  it('clamps after the render scheduled by the maxValue setter', async () => {
    const wrapper = mount(Ui5RatingIndicator, { props: { value: 4.5, maxValue: 5 } })
    const api = wrapper.vm as unknown as Ui5RatingIndicatorPublicApi

    api.setMaxValue(3)
    expect(api.getValue()).toBe(4.5)

    await nextTick()
    expect(api.getValue()).toBe(3)
    expect(wrapper.emitted('update:value')).toEqual([[3]])
    wrapper.unmount()
  })

  it('preserves the rating when a prop update exceeds maxValue', async () => {
    const wrapper = mount(Ui5RatingIndicator, { props: { value: 2, maxValue: 5 } })

    await wrapper.setProps({ value: 6 })

    expect((wrapper.vm as unknown as Ui5RatingIndicatorPublicApi).getValue()).toBe(2)
    expect(wrapper.attributes('aria-valuenow')).toBe('2')
    expect(wrapper.emitted('update:value')).toBeUndefined()
    wrapper.unmount()
  })

  it('applies simultaneous value and maxValue prop updates without a stale clamp', async () => {
    const wrapper = mount(Ui5RatingIndicator, { props: { value: 4.5, maxValue: 5 } })

    await wrapper.setProps({ value: 2, maxValue: 3 })

    expect((wrapper.vm as unknown as Ui5RatingIndicatorPublicApi).getValue()).toBe(2)
    expect(wrapper.emitted('update:value')).toBeUndefined()
    wrapper.unmount()
  })

  it('preserves the stored rating when the visual mode changes', () => {
    const wrapper = mount(Ui5RatingIndicator, { props: { value: 2.5, visualMode: 'Half' } })
    const api = wrapper.vm as unknown as Ui5RatingIndicatorPublicApi

    api.setVisualMode('Full')
    expect(api.getVisualMode()).toBe('Full')
    expect(api.getValue()).toBe(2.5)
    expect(wrapper.emitted('update:value')).toBeUndefined()
    wrapper.unmount()
  })

  it('changes by keyboard and supports Home/End, Enter and Space', async () => {
    const wrapper = mount(Ui5RatingIndicator, { attachTo: document.body, props: { value: 2 } })
    const root = wrapper.element as HTMLElement
    const bubbledKeys: string[] = []
    document.body.addEventListener('keydown', event => bubbledKeys.push((event as KeyboardEvent).key), { once: true })
    root.focus()
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
    await nextTick()
    expect(bubbledKeys).toEqual([])
    expect(wrapper.attributes('aria-valuenow')).toBe('3')
    await wrapper.trigger('keydown', { key: 'Home' })
    expect(wrapper.attributes('aria-valuenow')).toBe('0')
    await wrapper.trigger('keydown', { key: 'End' })
    expect(wrapper.attributes('aria-valuenow')).toBe('5')
    await wrapper.trigger('keydown', { key: ' ' })
    expect(wrapper.attributes('aria-valuenow')).toBe('0')
    wrapper.unmount()
  })

  it('accepts numpad digit shortcuts like the SAPUI5 keyup handler', async () => {
    const wrapper = mount(Ui5RatingIndicator, { attachTo: document.body, props: { maxValue: 9 } })
    const root = wrapper.element as HTMLElement

    root.dispatchEvent(new KeyboardEvent('keyup', { key: '7', code: 'Numpad7', bubbles: true }))
    await nextTick()
    expect(wrapper.attributes('aria-valuenow')).toBe('7')
    wrapper.unmount()
  })

  it('previews and commits a pointer rating', async () => {
    const wrapper = mount(Ui5RatingIndicator, { attachTo: document.body })
    const root = wrapper.element as HTMLElement
    vi.spyOn(root, 'getBoundingClientRect').mockReturnValue({ x: 0, y: 0, left: 0, top: 0, right: 100, bottom: 24, width: 100, height: 24, toJSON: () => ({}) })
    root.dispatchEvent(new PointerEvent('pointerdown', { clientX: 60, bubbles: true, button: 0, pointerId: 1 }))
    root.dispatchEvent(new PointerEvent('pointermove', { clientX: 60, bubbles: true }))
    expect(wrapper.emitted('liveChange')?.at(-1)?.[0]).toMatchObject({ type: 'liveChange', value: 3 })
    await nextTick()
    expect(wrapper.attributes('aria-valuenow')).toBe('3')
    expect(wrapper.attributes('aria-valuetext')).toBe('3 of 5')
    root.dispatchEvent(new PointerEvent('pointerup', { clientX: 60, bubbles: true }))
    await nextTick()
    expect(wrapper.attributes('aria-valuenow')).toBe('3')
    expect(wrapper.emitted('change')?.at(-1)?.[0]).toMatchObject({ type: 'change', value: 3 })
    wrapper.unmount()
  })

  it('commits a pointer rating on cancellation like UI5 touchcancel', async () => {
    const wrapper = mount(Ui5RatingIndicator, { attachTo: document.body, props: { value: 2 } })
    const root = wrapper.element as HTMLElement
    vi.spyOn(root, 'getBoundingClientRect').mockReturnValue({ x: 0, y: 0, left: 0, top: 0, right: 100, bottom: 24, width: 100, height: 24, toJSON: () => ({}) })
    root.dispatchEvent(new PointerEvent('pointerdown', { clientX: 60, bubbles: true, button: 0, pointerId: 1 }))
    root.dispatchEvent(new PointerEvent('pointercancel', { clientX: 60, bubbles: true, pointerId: 1 }))

    await nextTick()
    expect(wrapper.attributes('aria-valuenow')).toBe('3')
    expect(wrapper.emitted('change')?.at(-1)?.[0]).toMatchObject({ type: 'change', value: 3 })
    wrapper.unmount()
  })

  it('prevents interaction when disabled, read-only or display-only', async () => {
    const states: Array<{ enabled?: boolean, editable?: boolean, displayOnly?: boolean }> = [{ enabled: false }, { editable: false }, { displayOnly: true }]
    for (const props of states) {
      const wrapper = mount(Ui5RatingIndicator, { props })
      expect(wrapper.classes().includes('sapMPointer')).toBe(props.enabled !== false && !props.displayOnly)
      expect(wrapper.find('.sapMRIIconReadOnly').exists()).toBe(props.editable === false)
      await wrapper.trigger('keydown', { key: 'ArrowRight' })
      wrapper.element.dispatchEvent(new PointerEvent('pointerdown', { clientX: 80, bubbles: true, button: 0, pointerId: 1 }))
      wrapper.element.dispatchEvent(new PointerEvent('pointerup', { clientX: 80, bubbles: true, pointerId: 1 }))
      expect(wrapper.attributes('aria-valuenow')).toBe('0')
      expect(wrapper.emitted('change')).toBeUndefined()
    }
  })

  it('renders image icon URIs through SAP image icon elements', () => {
    const wrapper = mount(Ui5RatingIndicator, { props: { value: 2, iconSelected: '/assets/rating-full.svg', iconUnselected: '/assets/rating-empty.svg' } })
    expect(wrapper.get('.sapMRISel img.sapMRIIconSel').attributes('src')).toBe('/assets/rating-full.svg')
    expect(wrapper.get('.sapMRIUnsel img.sapMRIIconUnsel').attributes('src')).toBe('/assets/rating-empty.svg')
  })
})
