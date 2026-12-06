import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5ObjectNumber from '../../packages/ui5-vue/src/Ui5ObjectNumber.vue'

describe('sap.m.ObjectNumber', () => {
  it('supports TooltipBase objects and tooltip aggregation lifecycle', async () => {
    const tooltipBase = { getText: () => 'Number help' }
    const wrapper = mount(Ui5ObjectNumber, { props: { number: '42', tooltip: tooltipBase } })
    const api = wrapper.vm

    expect(api.getTooltip()).toBe(tooltipBase)
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(api.getTooltip_Text()).toBe('Number help')
    expect(api.getAggregation('tooltip')).toBe(tooltipBase)
    expect(wrapper.attributes('title')).toBe('Number help')

    api.setAggregation('tooltip', 'Quantity help')
    await wrapper.vm.$nextTick()
    expect(api.getTooltip_AsString()).toBe('Quantity help')
    expect(wrapper.emitted('update:tooltip')).toEqual([['Quantity help']])
    api.destroyAggregation('tooltip')
    expect(api.getTooltip()).toBeNull()
  })

  it('supports inherited tooltip removal and rejects unknown aggregation setters', () => {
    const destroyed: string[] = []
    const tooltip = { getText: () => 'Number help', destroy: () => destroyed.push('tooltip') }
    const layoutData = { width: '25%' }
    const wrapper = mount(Ui5ObjectNumber, { props: { tooltip } })
    const api = wrapper.vm

    expect(api.getAggregation('unknown')).toBeNull()
    api.setAggregation('layoutData', layoutData)
    expect(api.getLayoutData()).toBe(layoutData)
    expect(api.getAggregation('layoutData')).toBe(layoutData)
    expect(wrapper.emitted('update:layoutData')).toEqual([[layoutData]])
    expect(api.removeAggregation('layoutData')).toBe(layoutData)
    expect(api.getLayoutData()).toBeNull()
    expect(api.removeAggregation('tooltip', {})).toBeNull()
    api.setTooltip(tooltip)
    const removedTooltip = api.removeAggregation('tooltip') as typeof tooltip | null
    expect(removedTooltip?.getText()).toBe('Number help')
    api.setTooltip(tooltip)
    expect(api.destroyAggregation('tooltip').getId()).toBe(api.getId())
    expect(api.getTooltip()).toBeNull()
    expect(destroyed).toEqual(['tooltip'])
    expect(() => api.setAggregation('unknown', null)).toThrow('Aggregation "unknown" does not exist in sap.m.ObjectNumber')
    wrapper.unmount()
  })

  it('renders the number and prefers unit over deprecated numberUnit', () => {
    const wrapper = mount(Ui5ObjectNumber, { props: { id: 'amount', number: '42', numberUnit: 'old', unit: 'new' } })
    const api = wrapper.vm

    expect(api.getUnit()).toBe('new')
    expect(api.getNumberUnit()).toBe('old')
    expect(wrapper.classes()).toContain('sapMObjectNumberStatusNone')
    expect(wrapper.get('#amount-number').element.textContent).toBe('42 ')
    expect(wrapper.get('#amount-unit').text()).toBe('new')
    expect(wrapper.find('#amount-emphasized').exists()).toBe(true)
  })

  it('preserves SAP null defaults for number and unit properties', () => {
    const api = mount(Ui5ObjectNumber).vm

    expect(api.getNumber()).toBe('')
    expect(api.getUnit()).toBe('')
    expect(api.getNumberUnit()).toBe('')
  })

  it('exposes SAP metadata identity and public property definitions', () => {
    const api = mount(Ui5ObjectNumber).vm

    expect(api.getMetadata().getName()).toBe('sap.m.ObjectNumber')
    expect(api.isA(['sap.m.ObjectStatus', 'sap.m.ObjectNumber'])).toBe(true)
    expect(api.getMetadata().getProperties().number).toMatchObject({ type: 'string', defaultValue: null })
    expect(api.getMetadata().getProperties().numberUnit).toMatchObject({ deprecated: true })
    expect(api.getMetadata().getAssociations().ariaLabelledBy).toMatchObject({ multiple: true })
    expect(api.getMetadata().getEvents().press).toMatchObject({ type: 'sap.ui.base.Event' })
    expect(Object.keys(api.getMetadata().getProperties()).sort()).toEqual([
      'active',
      'displayMode',
      'emphasized',
      'emptyIndicatorMode',
      'inverted',
      'maxPrecision',
      'number',
      'numberUnit',
      'reactiveAreaMode',
      'state',
      'textAlign',
      'textDirection',
      'unit',
      'useSymbol',
    ])
    expect(api.getDisplayMode()).toBe('Default')
    expect(api.getMaxPrecision()).toBe(0)
    expect(api.getUseSymbol()).toBe(true)
  })

  it('formats object numbers in the 1.154 display modes', async () => {
    const wrapper = mount(Ui5ObjectNumber, {
      props: { number: '1234.567', unit: 'EUR', displayMode: 'Currency', maxPrecision: 3, useSymbol: false },
    })
    const api = wrapper.vm
    const number = () => wrapper.get('.sapMObjectNumberText').element.textContent
    expect(number()).toBe('1,234.57\u2007')
    expect(wrapper.get('.sapMObjectNumberUnit').text()).toBe('EUR')
    api.setUseSymbol(true)
    await api.$nextTick()
    expect(wrapper.get('.sapMObjectNumberUnit').text()).toBe('€')

    await wrapper.setProps({ unit: 'kg' })
    api.setDisplayMode('Unit').setMaxPrecision(1)
    await api.$nextTick()
    expect(number()).toBe('1,234.6\u2007')
    expect(wrapper.get('.sapMObjectNumberText').attributes('dir')).toBe('ltr')
    expect(wrapper.get('.sapMObjectNumberUnit').text()).toBe('kg')
    expect(wrapper.emitted('update:displayMode')).toEqual([['Unit']])
  })

  it('renders state, inverted and text direction classes and associations', () => {
    const wrapper = mount(Ui5ObjectNumber, {
      props: { id: 'stateful', number: '7', state: 'Warning', inverted: true, textDirection: 'RTL', ariaLabelledBy: ['label'] },
    })

    expect(wrapper.classes()).toContain('sapMObjectNumberStatusWarning')
    expect(wrapper.classes()).toContain('sapMObjectNumberInverted')
    expect(wrapper.attributes('dir')).toBe('rtl')
    expect(wrapper.attributes('aria-labelledby')).toContain('label stateful-number')
    expect(wrapper.get('#stateful-state').text()).toBe('Value State Warning')
  })

  it('supports managed setters and emits press only when active with a value', async () => {
    const wrapper = mount(Ui5ObjectNumber, { props: { number: '42', active: true } })

    expect(wrapper.attributes('role')).toBe('button')
    expect(wrapper.attributes('tabindex')).toBe('0')
    await wrapper.trigger('click')
    expect(wrapper.emitted('press')).toHaveLength(1)
    wrapper.vm.setState('Success')
    wrapper.vm.setNumber('99')
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:state')).toEqual([['Success']])
    expect(wrapper.emitted('update:number')).toEqual([['99']])
    expect(wrapper.get('.sapMObjectNumberText').element.textContent).toBe('99')
  })

  it('supports the reactive area API and renders the overlay class only while active', async () => {
    const wrapper = mount(Ui5ObjectNumber, { props: { number: '42', active: true } })
    const api = wrapper.vm

    expect(api.getReactiveAreaMode()).toBe('Inline')
    expect(wrapper.classes()).not.toContain('sapMLnkLargeReactiveArea')

    api.setReactiveAreaMode('Overlay')
    await wrapper.vm.$nextTick()
    expect(api.getReactiveAreaMode()).toBe('Overlay')
    expect(wrapper.emitted('update:reactiveAreaMode')).toEqual([['Overlay']])
    expect(wrapper.classes()).toContain('sapMLnkLargeReactiveArea')

    api.setActive(false)
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).not.toContain('sapMLnkLargeReactiveArea')
  })

  it('supports the remaining property setters, tooltip and accessibility associations', async () => {
    const wrapper = mount(Ui5ObjectNumber, { props: { id: 'api-number', number: '42', unit: 'items', state: 'Success' } })
    const api = wrapper.vm
    const label = { getId: () => 'number-label' }
    const description = { getId: () => 'number-description' }

    api.setTextDirection('RTL').setTextAlign('End').setInverted(true).setEmptyIndicatorMode('Auto').setTooltip('Number details')
    api.setAriaLabelledBy([label]).addAriaLabelledBy('second-label').removeAriaLabelledBy({ getId: () => 'second-label' })
    api.setAriaDescribedBy([description]).addAriaDescribedBy('second-description').removeAriaDescribedBy({ getId: () => 'second-description' })
    await wrapper.vm.$nextTick()

    expect(api.getTextDirection()).toBe('RTL')
    expect(api.getTextAlign()).toBe('End')
    expect(api.getInverted()).toBe(true)
    expect(api.getEmptyIndicatorMode()).toBe('Auto')
    expect(api.getTooltip()).toBe('Number details')
    expect(api.getTooltip_AsString()).toBe('Number details')
    expect(api.getAriaLabelledBy()).toEqual([label])
    expect(api.getAriaDescribedBy()).toEqual([description])
    expect(api.getAccessibilityInfo().description).toBe('42 items Value State Success')
    expect(wrapper.attributes('dir')).toBe('rtl')
    expect(wrapper.attributes('title')).toBe('Number details')
    expect(wrapper.classes()).toContain('sapMObjectNumberInverted')
    expect(wrapper.emitted('update:textDirection')).toEqual([['RTL']])
    expect(wrapper.emitted('update:ariaLabelledBy')).toHaveLength(3)
    expect(wrapper.emitted('update:ariaDescribedBy')).toHaveLength(3)

    api.removeAllAriaLabelledBy().removeAllAriaDescribedBy()
    expect(api.getAriaLabelledBy()).toEqual([])
    expect(api.getAriaDescribedBy()).toEqual([])
  })

  it('supports Enter and Space keyboard activation and empty indicators', async () => {
    const wrapper = mount(Ui5ObjectNumber, { props: { number: '1', active: true } })
    await wrapper.trigger('keydown', { key: 'Enter' })
    await wrapper.trigger('keyup', { key: 'Enter' })
    await wrapper.trigger('keydown', { key: ' ' })
    await wrapper.trigger('keyup', { key: ' ' })
    expect(wrapper.emitted('press')).toHaveLength(2)

    const empty = mount(Ui5ObjectNumber, { props: { emptyIndicatorMode: 'Auto' } })
    expect(empty.find('.sapMEmptyIndicatorAuto').exists()).toBe(true)
    expect(empty.get('.sapMEmptyIndicator [aria-hidden="true"]').text()).toBe('–')
    expect(empty.get('.sapUiPseudoInvisibleText').text()).toBe('Empty Value')
  })

  it('cancels a Space press after Escape or Shift, including repeated Space keydown', async () => {
    for (const cancelKey of ['Escape', 'Shift']) {
      const wrapper = mount(Ui5ObjectNumber, { props: { number: '1', active: true } })

      await wrapper.trigger('keydown', { key: ' ' })
      await wrapper.trigger('keydown', { key: cancelKey })
      expect(wrapper.classes()).not.toContain('sapMObjectNumberPressed')
      await wrapper.trigger('keydown', { key: ' ' })
      await wrapper.trigger('keyup', { key: ' ' })

      expect(wrapper.emitted('press') ?? []).toHaveLength(0)
      await wrapper.trigger('keydown', { key: ' ' })
      await wrapper.trigger('keyup', { key: ' ' })
      expect(wrapper.emitted('press')).toHaveLength(1)
      wrapper.unmount()
    }
  })

  it('supports the inherited visible property and SAP hidden placeholder', async () => {
    const wrapper = mount(Ui5ObjectNumber, { props: { id: 'invisible-number', number: '18', visible: false } })
    const api = wrapper.vm

    expect(api.getVisible()).toBe(false)
    expect(wrapper.find('#sap-ui-invisible-invisible-number').classes()).toContain('sapUiHiddenPlaceholder')
    expect(api.getDomRef()).toBeNull()

    await wrapper.setProps({ visible: true })
    expect(api.getVisible()).toBe(true)
    expect(wrapper.get('#invisible-number').text()).toContain('18')

    api.setVisible(false)
    await wrapper.vm.$nextTick()
    expect(api.getVisible()).toBe(false)
    expect(api.getDomRef()).toBeNull()
    expect(wrapper.emitted('update:visible')).toEqual([[false]])
  })

  it('supports inherited style-class methods and retains caller and API classes after hide/show', async () => {
    const wrapper = mount(Ui5ObjectNumber, { props: { id: 'styled-number', number: '18', class: 'caller-class' } })
    const api = wrapper.vm

    expect(api.addStyleClass('custom-one custom-two').hasStyleClass('custom-one custom-two')).toBe(true)
    await wrapper.vm.$nextTick()
    expect(api.hasStyleClass('custom-one custom-two')).toBe(true)
    expect(wrapper.get('#styled-number').classes()).toEqual(expect.arrayContaining(['sapMObjectNumber', 'caller-class', 'custom-one', 'custom-two']))

    api.toggleStyleClass('custom-one custom-three')
    await wrapper.vm.$nextTick()
    expect(api.hasStyleClass('custom-one')).toBe(false)
    expect(api.hasStyleClass('custom-three')).toBe(true)

    api.removeStyleClass('custom-two')
    await wrapper.vm.$nextTick()
    expect(api.hasStyleClass('custom-two')).toBe(false)

    api.setVisible(false)
    await wrapper.vm.$nextTick()
    api.setVisible(true)
    await wrapper.vm.$nextTick()

    expect(wrapper.get('#styled-number').classes()).toEqual(expect.arrayContaining(['caller-class', 'custom-three']))
    expect(api.hasStyleClass('custom-three')).toBe(true)
  })
})
