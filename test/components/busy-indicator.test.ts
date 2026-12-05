import type { Ui5BusyIndicatorPublicApi } from '../../packages/ui5-vue/src/ui5BusyIndicator'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import Ui5BusyIndicator from '../../packages/ui5-vue/src/Ui5BusyIndicator.vue'
import { ui5BusyIndicatorMetadata } from '../../packages/ui5-vue/src/ui5BusyIndicatorMetadata'

describe('ui5BusyIndicator', () => {
  it('renders the SAP busy-indicator structure and optional label', () => {
    const wrapper = mount(Ui5BusyIndicator, { props: { id: 'busy', text: 'Loading' } })
    expect(wrapper.classes()).toContain('sapMBusyIndicator')
    expect(wrapper.find('.sapMBusyIndicatorBusyArea').exists()).toBe(true)
    expect(wrapper.find('.sapMBusyIndicatorBusyArea').classes()).toContain('sapUiLocalBusy')
    expect(wrapper.find('.sapMBusyIndicatorBusyArea').attributes('aria-busy')).toBe('true')
    expect(wrapper.find('.sapMBusyIndicatorBusyArea .sapUiBlockLayer').attributes('id')).toBe('busy-busyIndicator')
    expect(wrapper.find('.sapMLabel').text()).toBe('Loading')
    expect(wrapper.find('.sapMLabelInner .sapMLabelTextWrapper').text()).toBe('Loading')
    expect(wrapper.find('.sapMLabel').attributes('for')).toBe('busy')
    expect(wrapper.attributes('style')).toContain('font-size: 1rem')
  })

  it('renders a custom image icon and omits the local spinner', () => {
    const wrapper = mount(Ui5BusyIndicator, { props: { customIcon: '/busy.svg', customIconWidth: '32px', customIconHeight: '28px' } })
    expect(wrapper.find('.sapMBsyIndIcon').attributes('src')).toBe('/busy.svg')
    expect((wrapper.find('.sapMBsyIndIcon').element as HTMLElement).style.width).toBe('32px')
    expect((wrapper.find('.sapMBsyIndIcon').element as HTMLElement).style.animationDuration).toBe('')
    expect(wrapper.find('.sapMBusyIndicatorBusyArea').exists()).toBe(false)
  })

  it('uses theme rotation timing at the default speed and applies explicit speeds', async () => {
    const wrapper = mount(Ui5BusyIndicator, { props: { customIcon: '/busy.svg' } })
    const api = wrapper.vm as unknown as Ui5BusyIndicatorPublicApi
    const icon = wrapper.get('.sapMBsyIndIcon')

    expect(api.getCustomIconRotationSpeed()).toBe(1000)
    expect((icon.element as HTMLElement).style.animationDuration).toBe('')

    api.setCustomIconRotationSpeed(450)
    await wrapper.vm.$nextTick()
    expect((icon.element as HTMLElement).style.animationDuration).toBe('450ms')

    api.setCustomIconRotationSpeed(-20)
    await wrapper.vm.$nextTick()
    expect((icon.element as HTMLElement).style.animationDuration).toBe('0ms')

    api.setCustomIconRotationSpeed(1000)
    await wrapper.vm.$nextTick()
    expect((icon.element as HTMLElement).style.animationDuration).toBe('')
  })

  it('supports aria association and fluent public API setters', async () => {
    const wrapper = mount(Ui5BusyIndicator, { props: { ariaLabelledBy: ['loading-label'] } })
    const api = wrapper.vm as unknown as Ui5BusyIndicatorPublicApi
    api.setText('Saving')
    api.setSize('2rem')
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('aria-labelledby')).toBe('loading-label')
    expect(api.getText()).toBe('Saving')
    expect(api.getSize()).toBe('2rem')
    expect(wrapper.find('.sapMLabel').text()).toBe('Saving')
    expect(wrapper.find('.sapMLabelInner .sapMLabelTextWrapper').text()).toBe('Saving')
    expect(wrapper.attributes('style')).toContain('font-size: 2rem')
  })

  it('exposes inherited Control busy state, delay, and indicator size APIs', async () => {
    vi.useFakeTimers()
    const wrapper = mount(Ui5BusyIndicator)
    const api = wrapper.vm as unknown as Ui5BusyIndicatorPublicApi

    expect(api.getBusy()).toBe(true)
    expect(api.isBusy()).toBe(true)
    expect(api.getBusyIndicatorDelay()).toBe(0)
    expect(api.getBusyIndicatorSize()).toBe('Medium')
    expect(api.getProperty('busyIndicatorDelay')).toBe(0)
    expect(wrapper.get('.sapMBusyIndicatorBusyArea').attributes('aria-busy')).toBe('true')

    api.setBusyIndicatorDelay(250).setBusyIndicatorSize('Small')
    await wrapper.vm.$nextTick()
    expect(api.getBusy()).toBe(true)
    expect(api.getBusyIndicatorDelay()).toBe(250)
    expect(api.getBusyIndicatorSize()).toBe('Small')
    expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(false)
    await vi.advanceTimersByTimeAsync(250)
    expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(true)

    api.setBusy(false)
    await wrapper.vm.$nextTick()
    expect(api.getBusy()).toBe(false)
    expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(false)
    expect(wrapper.get('.sapMBusyIndicatorBusyArea').attributes('aria-busy')).toBeUndefined()

    api.setBusy(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(false)
    await vi.advanceTimersByTimeAsync(250)
    expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(true)
    expect(wrapper.find('.sapUiLocalBusyIndicatorAnimation').classes()).toContain('sapUiLocalBusyIndicatorAnimSmall')
    expect(wrapper.emitted('update:busy')).toEqual([[false], [true]])
    vi.useRealTimers()
  })

  it('implements inherited field-group membership and validation events', async () => {
    const wrapper = mount(Ui5BusyIndicator, { props: { id: 'field-group-busy', fieldGroupIds: ['invoice', 'payment'] } })
    const api = wrapper.vm as unknown as Ui5BusyIndicatorPublicApi
    const ids = api.getFieldGroupIds()

    expect(ids).toEqual(['invoice', 'payment'])
    ids.push('mutated-copy')
    expect(api.getFieldGroupIds()).toEqual(['invoice', 'payment'])
    expect(api.checkFieldGroupIds()).toBe(true)
    expect(api.checkFieldGroupIds('invoice,payment')).toBe(true)
    expect(api.checkFieldGroupIds('invoice, payment')).toBe(false)
    expect(api.checkFieldGroupIds([])).toBe(true)
    expect(wrapper.attributes('data-ui5-field-group-ids')).toBe('invoice,payment')

    expect(api.getControlsByFieldGroupId('invoice,payment')).toEqual([])
    expect(api.getControlsByFieldGroupId('invoice,other')).toEqual([])
    let dependentParent: unknown = null
    let dependentAggregation: string | undefined
    const dependent = {
      getId: () => 'dependent-control',
      getDomRef: () => document.createElement('div'),
      getFieldGroupIds: () => ['invoice', 'payment'],
      checkFieldGroupIds: (value?: string | string[]) => {
        const expected = typeof value === 'string' ? (value ? value.split(',') : []) : value
        return Array.isArray(expected) ? expected.every(id => dependent.getFieldGroupIds().includes(id)) : true
      },
      isA: (name: string) => name === 'sap.ui.core.Control',
      getMetadata: () => ({ getAllAggregations: () => ({}) }),
      getAggregation: () => null,
      getParent: () => dependentParent,
      getParentAggregationName: () => dependentAggregation,
      setParent: (parent: unknown, name?: string) => {
        dependentParent = parent
        dependentAggregation = name
      },
      destroy: vi.fn(),
    }
    api.addDependent(dependent)
    expect(api.getDependents()).toEqual([dependent])
    expect(dependent.getParent()).toBeTruthy()
    expect(dependent.getParentAggregationName()).toBe('dependents')
    expect(api.getControlsByFieldGroupId('invoice,payment')).toEqual([dependent])
    expect(api.removeDependent(dependent)).toBe(dependent)
    expect(dependent.getParent()).toBeNull()
    api.insertDependent(dependent, 0)
    expect(api.removeDependent('dependent-control')).toBe(dependent)
    api.insertDependent(dependent, 0).destroyDependents()
    expect(dependent.destroy).toHaveBeenCalledOnce()
    expect(api.getDependents()).toEqual([])

    api.setFieldGroupIds(['invoice', 'payment'])
    expect(wrapper.emitted('update:fieldGroupIds')).toBeUndefined()
    api.setFieldGroupIds(['billing'])
    expect(wrapper.emitted('update:fieldGroupIds')).toEqual([[['billing']]])

    const listener = { name: 'listener' }
    const eventData = { origin: 'manual' }
    const handler = vi.fn(function (this: unknown, event: { getParameter: (name: 'fieldGroupIds') => string[] }, data?: unknown) {
      expect(this).toBe(listener)
      expect(data).toBe(eventData)
      expect(event.getParameter('fieldGroupIds')).toEqual(['invoice'])
    })
    api.attachValidateFieldGroup(eventData, handler, listener)
    const requestedIds = ['invoice']
    api.triggerValidateFieldGroup(requestedIds)
    const event = wrapper.emitted('validateFieldGroup')?.[0]?.[0] as { parameters: { fieldGroupIds: string[] } }
    expect(event.parameters.fieldGroupIds).toEqual(['invoice'])
    expect(event.parameters.fieldGroupIds).toBe(requestedIds)
    expect(handler).toHaveBeenCalledOnce()

    api.detachValidateFieldGroup(handler, listener).fireValidateFieldGroup({ fieldGroupIds: ['payment'] })
    expect(handler).toHaveBeenCalledOnce()
    expect(wrapper.emitted('validateFieldGroup')).toHaveLength(2)
  })

  it('supports inherited custom style-class methods across visibility changes', async () => {
    const wrapper = mount(Ui5BusyIndicator)
    const api = wrapper.vm as unknown as Ui5BusyIndicatorPublicApi

    expect(api.addStyleClass('custom-busy highlighted').getId()).toBe(api.getId())
    expect(api.hasStyleClass('custom-busy highlighted')).toBe(true)
    expect(wrapper.classes()).toContain('custom-busy')
    api.toggleStyleClass('highlighted', false)
    expect(api.hasStyleClass('highlighted')).toBe(false)

    api.setVisible(false)
    await wrapper.vm.$nextTick()
    expect(api.addStyleClass('added-while-hidden').hasStyleClass('added-while-hidden')).toBe(true)
    api.setVisible(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).toContain('custom-busy')
    expect(wrapper.classes()).toContain('added-while-hidden')
    api.removeStyleClass('custom-busy added-while-hidden')
    expect(wrapper.classes()).not.toContain('custom-busy')
  })

  it('exposes the SAP metadata, property methods, and label associations', async () => {
    const wrapper = mount(Ui5BusyIndicator, { props: { id: 'api-busy', ariaLabelledBy: ['initial-label'] } })
    const api = wrapper.vm as unknown as Ui5BusyIndicatorPublicApi
    const associatedControl = { getId: () => 'control-label' }

    expect(api.getMetadata()).toBe(ui5BusyIndicatorMetadata)
    expect(api.isA(['sap.m.BusyIndicator', 'sap.ui.core.Control'])).toBe(true)
    expect(api.toString()).toBe('Control sap.m.BusyIndicator#api-busy')
    expect(api.getAccessibilityInfo()).toEqual({ description: '', focusable: false, type: 'Busy Indicator' })
    expect(api.getAriaLabelledBy()).toEqual(['initial-label'])

    api.addAriaLabelledBy(associatedControl)
    await wrapper.vm.$nextTick()
    expect(api.getAriaLabelledBy()).toEqual(['initial-label', 'control-label'])
    expect(wrapper.attributes('aria-labelledby')).toBe('initial-label control-label')
    expect(api.removeAriaLabelledBy(associatedControl)).toBe('control-label')
    expect(api.removeAllAriaLabelledBy()).toEqual(['initial-label'])
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('aria-labelledby')).toBeUndefined()

    api.setCustomIconRotationSpeed(-30).setCustomIconDensityAware(false).setTextDirection('RTL')
    await wrapper.vm.$nextTick()
    expect(api.getProperty('customIconRotationSpeed')).toBe(-30)
    expect(api.getCustomIconDensityAware()).toBe(false)
    expect(wrapper.emitted('update:customIconRotationSpeed')).toEqual([[-30]])
    expect(wrapper.emitted('update:customIconDensityAware')).toEqual([[false]])
  })

  it('inherits visibility, layoutData, and TooltipBase aggregation behavior', async () => {
    const layoutData = { id: 'layout' }
    const wrapper = mount(Ui5BusyIndicator, { props: { id: 'hidden-busy', layoutData } })
    const api = wrapper.vm as unknown as Ui5BusyIndicatorPublicApi
    const tooltip = { getText: () => 'Busy tooltip' }

    expect(api.getVisible()).toBe(true)
    expect(api.getLayoutData()).toBe(layoutData)
    api.setAggregation('tooltip', tooltip)
    expect(api.getTooltip()).toBe(tooltip)
    expect(api.getTooltip_Text()).toBe('Busy tooltip')
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(api.getAggregation('tooltip')).toBe(tooltip)
    expect(wrapper.attributes('title')).toBeUndefined()

    api.setVisible(false)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('#sap-ui-invisible-hidden-busy').classes()).toContain('sapUiHiddenPlaceholder')
    expect(api.getDomRef()).toBeNull()
    expect(api.getFocusDomRef()).toBeNull()
    expect(api.getVisible()).toBe(false)

    api.destroyAggregation('tooltip')
    api.destroyLayoutData()
    expect(api.getTooltip()).toBeNull()
    expect(api.getLayoutData()).toBeNull()
    expect(wrapper.emitted('update:visible')).toEqual([[false]])
    expect(wrapper.emitted('update:tooltip')).toEqual([[tooltip], [null]])
  })

  it('suppresses unchanged property updates and destroys aggregated objects', () => {
    const wrapper = mount(Ui5BusyIndicator, { props: { text: 'Loading' } })
    const api = wrapper.vm as unknown as Ui5BusyIndicatorPublicApi
    const tooltipDestroy = vi.fn()
    const layoutDataDestroy = vi.fn()
    const tooltip = { getText: () => 'Help', destroy: tooltipDestroy }
    const layoutData = { destroy: layoutDataDestroy }

    api.setText('Loading').setProperty('text', 'Loading')
    api.setSize('1rem')
    expect(wrapper.emitted('update:text')).toBeUndefined()
    expect(wrapper.emitted('update:size')).toBeUndefined()

    api.setTooltip(tooltip)
    api.setTooltip(tooltip)
    api.setLayoutData(layoutData)
    api.setLayoutData(layoutData)
    expect(wrapper.emitted('update:tooltip')).toEqual([[tooltip]])
    expect(wrapper.emitted('update:layoutData')).toEqual([[layoutData]])

    api.destroyTooltip().destroyLayoutData()
    expect(tooltipDestroy).toHaveBeenCalledOnce()
    expect(layoutDataDestroy).toHaveBeenCalledOnce()
    expect(api.getTooltip()).toBeNull()
    expect(api.getLayoutData()).toBeNull()
    expect(wrapper.emitted('update:tooltip')).toEqual([[tooltip], [null]])
    expect(wrapper.emitted('update:layoutData')).toEqual([[layoutData], [null]])
  })

  it('adopts initial and replacement managed aggregations and destroys owned children on teardown', async () => {
    function managedChild(text = '') {
      let parent: unknown = null
      let aggregation: string | undefined
      const destroy = vi.fn()
      return {
        getText: () => text,
        getParent: () => parent,
        getAggregationName: () => aggregation,
        setParent: (nextParent: unknown, nextAggregation?: string) => {
          parent = nextParent
          aggregation = nextAggregation
        },
        destroy,
      }
    }
    const first = managedChild('First')
    const next = managedChild('Next')
    const layoutData = managedChild()
    const wrapper = mount(Ui5BusyIndicator, { props: { tooltip: first, layoutData } })
    const api = wrapper.vm as unknown as Ui5BusyIndicatorPublicApi

    expect((first.getParent() as Ui5BusyIndicatorPublicApi).getId()).toBe(api.getId())
    expect(first.getAggregationName()).toBe('tooltip')
    expect((layoutData.getParent() as Ui5BusyIndicatorPublicApi).getId()).toBe(api.getId())
    expect(layoutData.getAggregationName()).toBe('layoutData')

    api.setTooltip(next)
    expect(first.getParent()).toBeNull()
    expect((next.getParent() as Ui5BusyIndicatorPublicApi).getId()).toBe(api.getId())
    expect(next.getAggregationName()).toBe('tooltip')
    wrapper.unmount()
    expect(first.destroy).not.toHaveBeenCalled()
    expect(next.getParent()).toBeNull()
    expect(layoutData.getParent()).toBeNull()
    expect(next.destroy).toHaveBeenCalledOnce()
    expect(layoutData.destroy).toHaveBeenCalledOnce()
  })
})
