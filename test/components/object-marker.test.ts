import type { Ui5ObjectMarkerPublicApi } from '../../packages/ui5-vue/src/ui5ObjectMarker'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5ObjectMarker from '../../packages/ui5-vue/src/Ui5ObjectMarker.vue'
import { ui5ObjectMarkerMetadata } from '../../packages/ui5-vue/src/ui5ObjectMarkerMetadata'

describe('sap.m.ObjectMarker', () => {
  it('exposes the inherited TooltipBase string getter', () => {
    const wrapper = mount(Ui5ObjectMarker, { props: { tooltip: 'Marker details' } })

    expect(wrapper.vm.getTooltip_AsString()).toBe('Marker details')
    wrapper.vm.setTooltip(null)
    expect(wrapper.vm.getTooltip_AsString()).toBe('')
  })

  it('supports TooltipBase controls and tooltip aggregation mutation', async () => {
    const tooltipBase = { getText: () => 'Marker help' }
    const wrapper = mount(Ui5ObjectMarker, { props: { type: 'Flagged', tooltip: tooltipBase } })
    const api = wrapper.vm as unknown as Ui5ObjectMarkerPublicApi

    expect(api.getTooltip()).toBe(tooltipBase)
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(api.getTooltip_Text()).toBe('Marker help')
    expect(api.getAggregation('tooltip')).toBe(tooltipBase)
    expect(wrapper.attributes('title')).toBe('Marker help')

    api.setProperty('tooltip', 'Flagged record')
    await wrapper.vm.$nextTick()
    expect(api.getTooltip_AsString()).toBe('Flagged record')
    expect(wrapper.emitted('update:tooltip')).toEqual([['Flagged record']])
    api.destroyTooltip()
    expect(api.getTooltip()).toBeNull()
  })

  it('renders the SAP type icon/text mapping and explicit visibility modes', () => {
    const flagged = mount(Ui5ObjectMarker, { props: { id: 'flag', type: 'Flagged' } })
    const draft = mount(Ui5ObjectMarker, { props: { type: 'Draft' } })
    const locked = mount(Ui5ObjectMarker, { props: { type: 'Locked', visibility: 'IconAndText' } })
    const named = mount(Ui5ObjectMarker, { props: { type: 'LockedBy', additionalInfo: 'Alex', visibility: 'TextOnly' } })

    expect(flagged.get('.sapUiIcon').attributes('data-sap-ui-icon-content')).toBe('\uE0AA')
    expect(flagged.text()).toBe('')
    expect(draft.text()).toBe('Draft')
    expect(draft.findAll('.sapUiIcon')).toHaveLength(0)
    expect(locked.text()).toBe('Locked')
    expect(locked.findAll('.sapUiIcon')).toHaveLength(1)
    expect(named.text()).toBe('Locked by Alex')
    expect(named.findAll('.sapUiIcon')).toHaveLength(0)
  })

  it('switches responsive defaults and formats the other marker types', async () => {
    const wrapper = mount(Ui5ObjectMarker, { props: { type: 'Unsaved' }, attachTo: document.body })
    expect(wrapper.text()).toBe('Unsaved Changes')
    expect(wrapper.findAll('.sapUiIcon')).toHaveLength(1)

    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 500 })
    window.dispatchEvent(new Event('resize'))
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toBe('')
    expect(wrapper.findAll('.sapUiIcon')).toHaveLength(1)
    expect(mount(Ui5ObjectMarker, { props: { type: 'UnsavedBy' } }).text()).toBe('')
    expect(mount(Ui5ObjectMarker, { props: { type: 'Favorite' } }).findAll('.sapUiIcon')).toHaveLength(1)
    wrapper.unmount()
  })

  it('renders interactive links and forwards press payloads', async () => {
    const wrapper = mount(Ui5ObjectMarker, { props: { id: 'press-marker', type: 'Flagged' }, attrs: { onPress: () => {} } })
    const activeIcon = wrapper.get('#press-marker-link-icon')
    expect(activeIcon.classes()).toContain('sapMObjectMarkerActiveIconOnly')
    await activeIcon.trigger('click')
    expect(wrapper.emitted('press')?.[0][0]).toMatchObject({ type: 'Flagged' })
    await activeIcon.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('press')).toHaveLength(2)
  })

  it('exposes SAP metadata, associations and fluent property/event methods', async () => {
    const wrapper = mount(Ui5ObjectMarker, { props: { id: 'api-marker', type: 'Locked' } })
    const api = wrapper.vm as unknown as Ui5ObjectMarkerPublicApi
    const presses: unknown[] = []
    const handler = (event: unknown) => presses.push(event)

    expect(api.getMetadata()).toBe(ui5ObjectMarkerMetadata)
    expect(api.isA(['sap.m.ObjectMarker', 'sap.ui.core.Control'])).toBe(true)
    expect(api.getDomRef()).toBe(wrapper.element)
    api.addAriaLabelledBy('marker-label').addAriaDescribedBy('marker-description')
    api.attachPress(handler)
    await wrapper.vm.$nextTick()
    api.firePress()
    expect(api.setType('LockedBy').setAdditionalInfo('Alex').getType()).toBe('LockedBy')
    expect(api.getAriaLabelledBy()).toEqual(['marker-label'])
    expect(api.getAriaDescribedBy()).toEqual(['marker-description'])
    expect(presses).toHaveLength(1)
    expect(api.getAccessibilityInfo().focusable).toBe(true)
    api.detachPress(handler)
  })

  it('supports inherited layoutData and association removal lifecycle', async () => {
    const destroyed: string[] = []
    const firstLayoutData = { destroy: () => destroyed.push('first') }
    const nextLayoutData = { destroy: () => destroyed.push('next') }
    const wrapper = mount(Ui5ObjectMarker, { props: { type: 'Draft', layoutData: firstLayoutData } })
    const api = wrapper.vm as unknown as Ui5ObjectMarkerPublicApi

    expect(api.getLayoutData()).toBe(firstLayoutData)
    expect(api.getAggregation('layoutData')).toBe(firstLayoutData)
    api.setAggregation('layoutData', nextLayoutData)
    expect(api.getLayoutData()).toBe(nextLayoutData)
    expect(api.removeAggregation('layoutData', firstLayoutData)).toBeNull()
    expect(api.removeAggregation('layoutData')).toBe(nextLayoutData)
    expect(api.getLayoutData()).toBeNull()

    api.setLayoutData(firstLayoutData).destroyLayoutData()
    expect(destroyed).toEqual(['first'])
    api.addAriaLabelledBy('label-one').addAriaLabelledBy('label-two')
    api.addAriaDescribedBy('description-one').addAriaDescribedBy('description-two')
    expect(api.removeAriaLabelledBy('label-one')).toBe('label-one')
    expect(api.removeAriaDescribedBy(0)).toBe('description-one')
    expect(api.getAriaLabelledBy()).toEqual(['label-two'])
    expect(api.getAriaDescribedBy()).toEqual(['description-two'])
    expect(wrapper.emitted('update:layoutData')).toEqual([[nextLayoutData], [null], [firstLayoutData], [null]])
    expect(wrapper.emitted('update:ariaLabelledBy')).toEqual([[['label-one']], [['label-one', 'label-two']], [['label-two']]])
    expect(wrapper.emitted('update:ariaDescribedBy')).toEqual([[['description-one']], [['description-one', 'description-two']], [['description-two']]])
  })

  it('supports UI5 press handler data, listener context, and detach matching', () => {
    const wrapper = mount(Ui5ObjectMarker, { props: { type: 'Favorite' } })
    const api = wrapper.vm as unknown as Ui5ObjectMarkerPublicApi
    const listener = { name: 'listener' }
    const data = { source: 'sap-event-data' }
    const calls: string[] = []
    const handler = function (this: typeof listener, event: { type: string | null }, receivedData?: unknown) {
      calls.push(`${this.name}:${event.type}:${(receivedData as typeof data | undefined)?.source}`)
    }

    api.attachPress(data, handler, listener)
    api.firePress()
    api.detachPress(handler, listener)
    api.firePress()

    expect(calls).toEqual(['listener:Favorite:sap-event-data'])
  })
})
