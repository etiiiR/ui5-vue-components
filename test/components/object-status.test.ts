import type { Ui5ObjectStatusPressEvent, Ui5ObjectStatusPublicApi } from '../../packages/ui5-vue/src/ui5ObjectStatus'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import Ui5ObjectStatus from '../../packages/ui5-vue/src/Ui5ObjectStatus.vue'
import { ui5ObjectStatusMetadata } from '../../packages/ui5-vue/src/ui5ObjectStatusMetadata'

describe('ui5ObjectStatus', () => {
  it('supports inherited Control style-class methods', async () => {
    const wrapper = mount(Ui5ObjectStatus, { props: { text: 'Ready' } })
    const api = wrapper.vm as unknown as Ui5ObjectStatusPublicApi

    expect(api.addStyleClass('custom-status').hasStyleClass('custom-status')).toBe(true)
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()?.classList.contains('custom-status')).toBe(true)
    expect(api.toggleStyleClass('custom-status').hasStyleClass('custom-status')).toBe(false)
    expect(api.toggleStyleClass('forced-status', true).hasStyleClass('forced-status')).toBe(true)
    expect(api.removeStyleClass('forced-status').hasStyleClass('forced-status')).toBe(false)
    wrapper.unmount()
  })

  it('exposes the inherited TooltipBase string getter', () => {
    const wrapper = mount(Ui5ObjectStatus, { props: { tooltip: 'Status details' } })

    expect(wrapper.vm.getTooltip_AsString()).toBe('Status details')
    wrapper.vm.setTooltip(null)
    expect(wrapper.vm.getTooltip_AsString()).toBe('')
  })

  it('supports TooltipBase controls and the tooltip aggregation lifecycle', async () => {
    const tooltipBase = { getText: () => 'Status help' }
    const wrapper = mount(Ui5ObjectStatus, { props: { text: 'Ready', tooltip: tooltipBase } })
    const api = wrapper.vm as unknown as Ui5ObjectStatusPublicApi

    expect(api.getTooltip()).toBe(tooltipBase)
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(api.getTooltip_Text()).toBe('Status help')
    expect(api.getAggregation('tooltip')).toBe(tooltipBase)
    expect(wrapper.attributes('title')).toBe('Status help')
    expect(api.getAccessibilityInfo().description).toContain('Status help')

    api.setAggregation('tooltip', 'Status details')
    await wrapper.vm.$nextTick()
    expect(api.getTooltip_AsString()).toBe('Status details')
    expect(wrapper.emitted('update:tooltip')).toEqual([['Status details']])
    api.destroyAggregation('tooltip')
    expect(api.getTooltip()).toBeNull()
    expect(api.destroyTooltip().getId()).toBe(api.getId())
  })

  it('supports inherited layoutData aggregation binding and lifecycle methods', async () => {
    const initialLayoutData = { getMetadata: () => ({ getName: () => 'sap.ui.core.LayoutData' }) }
    const wrapper = mount(Ui5ObjectStatus, { props: { text: 'Ready', layoutData: initialLayoutData } })
    const api = wrapper.vm as unknown as Ui5ObjectStatusPublicApi

    expect(api.getLayoutData()).toBe(initialLayoutData)
    expect(api.getAggregation('layoutData')).toBe(initialLayoutData)

    const imperativeLayoutData = { id: 'imperative-layout-data' }
    expect(api.setLayoutData(imperativeLayoutData).getLayoutData()).toBe(imperativeLayoutData)
    expect(api.getAggregation('layoutData')).toBe(imperativeLayoutData)
    expect(wrapper.emitted('update:layoutData')).toEqual([[imperativeLayoutData]])

    const parentLayoutData = { id: 'parent-layout-data' }
    await wrapper.setProps({ layoutData: parentLayoutData })
    expect(api.getLayoutData()).toBe(parentLayoutData)

    api.setAggregation('layoutData', initialLayoutData)
    expect(api.getAggregation('layoutData')).toBe(initialLayoutData)
    api.destroyLayoutData()
    expect(api.getLayoutData()).toBeNull()
    expect(api.destroyAggregation('layoutData').getLayoutData()).toBeNull()
    wrapper.unmount()
  })

  it('supports inherited Control visibility and renders the UI5 hidden placeholder', async () => {
    const wrapper = mount(Ui5ObjectStatus, { props: { id: 'availability', text: 'Available', visible: false } })
    const api = wrapper.vm as unknown as Ui5ObjectStatusPublicApi

    expect(api.getVisible()).toBe(false)
    expect(api.getProperty('visible')).toBe(false)
    expect(wrapper.find('.sapMObjStatus').exists()).toBe(false)
    expect(wrapper.get('.sapUiHiddenPlaceholder').attributes('data-sap-ui')).toBe('sap-ui-invisible-availability')

    api.setVisible(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.sapMObjStatus').text()).toContain('Available')
    expect(wrapper.emitted('update:visible')).toEqual([[true]])

    api.setProperty('visible', false)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMObjStatus').exists()).toBe(false)
    expect(wrapper.emitted('update:visible')).toEqual([[true], [false]])
  })

  it('renders the sap.m.ObjectStatus semantic state structure', () => {
    const wrapper = mount(Ui5ObjectStatus, { props: { text: 'Available', title: 'Stock', state: 'Success' } })

    expect(wrapper.classes()).toContain('sapMObjStatus')
    expect(wrapper.classes()).toContain('sapMObjStatusSuccess')
    expect(wrapper.get('.sapMObjStatusTitle').attributes('data-colon')).toBe(':')
    expect(wrapper.get('.sapMObjStatusText').text()).toBe('Available')
    expect(wrapper.findAll('.sapUiPseudoInvisibleText')).toHaveLength(2)
  })

  it('renders an empty status as the minimal OpenUI5 root when the empty indicator is off', () => {
    const wrapper = mount(Ui5ObjectStatus, { props: { state: 'Error', emptyIndicatorMode: 'Off' } })

    expect(wrapper.classes()).toEqual(['sapMObjStatus'])
    expect(wrapper.attributes('role')).toBeUndefined()
    expect(wrapper.find('.sapUiPseudoInvisibleText').exists()).toBe(false)
    expect(wrapper.text()).toBe('')
  })

  it('uses the active resource bundle colon for the title', async () => {
    const originalLanguage = document.documentElement.lang
    const wrapper = mount(Ui5ObjectStatus, { props: { title: 'Stock', text: 'Available' } })
    try {
      document.documentElement.lang = 'fr-CA'
      await new Promise(resolve => setTimeout(resolve, 0))
      await wrapper.vm.$nextTick()
      expect(wrapper.get('.sapMObjStatusTitle').attributes('data-colon')).toBe(' :')

      document.documentElement.lang = 'zh-CN'
      await new Promise(resolve => setTimeout(resolve, 0))
      await wrapper.vm.$nextTick()
      expect(wrapper.get('.sapMObjStatusTitle').attributes('data-colon')).toBe('：')
    }
    finally {
      document.documentElement.lang = originalLanguage
      wrapper.unmount()
    }
  })

  it('uses pinned OpenUI5 announcement messages for the current locale and status families', async () => {
    const originalLanguage = document.documentElement.lang
    document.documentElement.lang = 'de-DE'
    const wrapper = mount(Ui5ObjectStatus, { props: { text: 'Lager', state: 'Success' } })
    try {
      await new Promise(resolve => setTimeout(resolve, 0))
      await wrapper.vm.$nextTick()
      const api = wrapper.vm as unknown as Ui5ObjectStatusPublicApi
      expect(api.getAccessibilityInfo().description).toBe('Lager Eintrag erfolgreich validiert')
      expect(wrapper.findAll('.sapUiPseudoInvisibleText').at(-1)?.text()).toBe('Eintrag erfolgreich validiert')

      document.documentElement.lang = 'fr-CA'
      await new Promise(resolve => setTimeout(resolve, 0))
      await wrapper.vm.$nextTick()
      expect(api.getAccessibilityInfo().description).toBe('Lager Saisie validée avec succès')
      expect(wrapper.findAll('.sapUiPseudoInvisibleText').at(-1)?.text()).toBe('Saisie validée avec succès')

      document.documentElement.lang = 'de-DE'
      await new Promise(resolve => setTimeout(resolve, 0))
      await wrapper.vm.$nextTick()

      api.setState('Indication04')
      await wrapper.vm.$nextTick()
      expect(api.getAccessibilityInfo().description).toBe('Lager Anzeigefarbe 4')

      api.setState('None').setActive(true)
      await wrapper.vm.$nextTick()
      expect(api.getAccessibilityInfo().description).toBe('Lager Objektstatus-Button')
      expect(wrapper.attributes('aria-roledescription')).toBe('Objektstatus-Button')

      const empty = mount(Ui5ObjectStatus, { props: { emptyIndicatorMode: 'Auto' } })
      expect((empty.vm as unknown as Ui5ObjectStatusPublicApi).getAccessibilityInfo().description).toBe('Leerer Wert')
      expect(empty.get('.sapMEmptyIndicator .sapUiPseudoInvisibleText').text()).toBe('Leerer Wert')
      empty.unmount()

      const iconOnly = mount(Ui5ObjectStatus, { props: { icon: 'sap-icon://accept' } })
      expect(iconOnly.get('.sapMObjStatusIcon').attributes('title')).toBe('Statussymbol')
      iconOnly.unmount()
    }
    finally {
      document.documentElement.lang = originalLanguage
      wrapper.unmount()
    }
  })

  it('renders SAP icon glyphs and emits press for active status', async () => {
    const wrapper = mount(Ui5ObjectStatus, {
      props: { text: 'Available', state: 'Success', icon: 'sap-icon://accept', active: true },
    })

    expect(wrapper.get('.sapMObjStatusIcon .sapUiIcon').attributes('data-sap-ui-icon-content')).toBe('\uE05B')
    expect(wrapper.attributes('role')).toBe('button')
    await wrapper.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('press')).toHaveLength(1)
    expect(wrapper.emitted('press')?.[0]?.[0]).toMatchObject({ type: 'press', parameters: {} })
  })

  it('supports UI5 press event registration, listener data/context, detaching, and explicit firing', async () => {
    const wrapper = mount(Ui5ObjectStatus, { props: { id: 'active-status', text: 'Ready', active: true } })
    const api = wrapper.vm as unknown as Ui5ObjectStatusPublicApi
    const listener = { id: 'listener' }
    const data = { source: 'ui5-api' }
    const handler = vi.fn(function (this: typeof listener, event: Ui5ObjectStatusPressEvent) {
      expect(this).toBe(listener)
      expect(event.getSource()).toBe(event.target)
      expect(event.getId()).toBe('press')
      expect(event.getParameters()).toEqual({})
    })

    api.attachPress(data, handler, listener)
    api.attachPress(data, handler, listener)
    await wrapper.trigger('click')
    expect(handler).toHaveBeenCalledTimes(2)
    expect(handler).toHaveBeenNthCalledWith(1, wrapper.emitted('press')?.[0]?.[0], data)
    api.detachPress(handler, listener)
    api.firePress()
    expect(handler).toHaveBeenCalledTimes(3)
    expect(wrapper.emitted('press')).toHaveLength(2)

    const sourceListenerHandler = vi.fn(function (this: Ui5ObjectStatusPublicApi, event: Ui5ObjectStatusPressEvent) {
      expect(this).toBe(event.target)
    })
    api.attachPress(sourceListenerHandler)
    api.firePress()
    expect(sourceListenerHandler).toHaveBeenCalledOnce()
  })

  it('exposes metadata, fluent property APIs and form/accessibility helpers', async () => {
    const wrapper = mount(Ui5ObjectStatus, { props: { id: 'availability', text: 'Available', title: 'Stock', state: 'Success' } })
    const api = wrapper.vm as unknown as Ui5ObjectStatusPublicApi

    expect(api.getMetadata()).toBe(ui5ObjectStatusMetadata)
    expect(api.isA(['sap.m.ObjectStatus', 'sap.ui.core.Control'])).toBe(true)
    expect(api.getState()).toBe('Success')
    expect(api.isActive()).toBe(false)
    expect(api.isEmpty()).toBe(false)
    expect(api.getFormFormattedValue()).toBe('Available')
    expect(api.getFormValueProperty()).toBe('text')
    expect(api.getFormObservingProperties()).toEqual(['text', 'title'])
    expect(api.getAccessibilityInfo().description).toBe('Stock Available Entry successfully validated')

    const chain = api.setText('Limited').setState('Warning')
    await wrapper.vm.$nextTick()
    expect(chain.getText()).toBe('Limited')
    expect(wrapper.text()).toContain('Limited')
    expect(wrapper.emitted('update:text')).toEqual([['Limited']])
    expect(wrapper.emitted('update:state')).toEqual([['Warning']])
  })

  it('rejects invalid state enum values like the UI5 setter', () => {
    const wrapper = mount(Ui5ObjectStatus)
    const api = wrapper.vm as unknown as Ui5ObjectStatusPublicApi

    expect(() => api.setProperty('state', 'Indication21')).toThrow('not a valid sap.m.ObjectStatus state')
    expect(api.getState()).toBe('None')
  })

  it('renders active-only accessibility associations and provides association helpers', async () => {
    const wrapper = mount(Ui5ObjectStatus, { props: { id: 'active-status', text: 'Ready', active: true } })
    const api = wrapper.vm as unknown as Ui5ObjectStatusPublicApi

    api.addAriaLabelledBy('status-label').addAriaDescribedBy('status-help')
    await wrapper.vm.$nextTick()

    expect(wrapper.attributes('role')).toBe('button')
    expect(wrapper.attributes('aria-labelledby')).toBe('active-status-text status-label')
    expect(wrapper.attributes('aria-describedby')).toBe('status-help')
    expect(api.getAccessibilityInfo().description).toContain('Object Status Button')

    api.removeAriaLabelledBy('status-label').removeAllAriaDescribedBy()
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('aria-labelledby')).toBeUndefined()
    expect(wrapper.attributes('aria-describedby')).toBeUndefined()
  })

  it('does not activate from the title and supports Space cancel semantics', async () => {
    const wrapper = mount(Ui5ObjectStatus, { props: { title: 'Stock', text: 'Available', active: true } })

    await wrapper.get('.sapMObjStatusTitle').trigger('click')
    expect(wrapper.emitted('press')).toBeUndefined()
    await wrapper.trigger('keydown', { key: ' ' })
    await wrapper.trigger('keyup', { key: ' ' })
    expect(wrapper.emitted('press')).toHaveLength(1)
    await wrapper.trigger('keydown', { key: ' ' })
    await wrapper.trigger('keydown', { key: 'Escape' })
    await wrapper.trigger('keyup', { key: ' ' })
    expect(wrapper.emitted('press')).toHaveLength(1)
  })

  it('keeps Space activation canceled when Space repeats after Escape or Shift', async () => {
    for (const cancelKey of ['Escape', 'Shift']) {
      const wrapper = mount(Ui5ObjectStatus, { props: { text: 'Available', active: true } })

      await wrapper.trigger('keydown', { key: ' ' })
      await wrapper.trigger('keydown', { key: cancelKey })
      await wrapper.trigger('keydown', { key: ' ' })
      await wrapper.trigger('keyup', { key: ' ' })

      expect(wrapper.emitted('press') ?? []).toHaveLength(0)
      wrapper.unmount()
    }
  })
})
