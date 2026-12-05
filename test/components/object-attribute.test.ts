import type { Ui5ObjectAttributePressEvent, Ui5ObjectAttributePublicApi } from '../../packages/ui5-vue/src/ui5ObjectAttribute'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import Ui5ObjectAttribute from '../../packages/ui5-vue/src/Ui5ObjectAttribute.vue'
import { ui5ObjectAttributeMetadata } from '../../packages/ui5-vue/src/ui5ObjectAttributeMetadata'

describe('sap.m.ObjectAttribute', () => {
  it('preserves null defaults from the generated SAP property getters', () => {
    const wrapper = mount(Ui5ObjectAttribute)
    const api = wrapper.vm as unknown as Ui5ObjectAttributePublicApi

    expect(api.getTitle()).toBe('')
    expect(api.getText()).toBe('')
    expect(api.getActive()).toBe(false)
    api.setTitle('Company').setText('Northwind').setActive(true)
    expect(api.getTitle()).toBe('Company')
    expect(api.getText()).toBe('Northwind')
    expect(api.getActive()).toBe(true)
    api.setActive(null)
    expect(api.getActive()).toBe(false)
  })

  it('renders escaped title and text in the SAP control structure', () => {
    const wrapper = mount(Ui5ObjectAttribute, { props: { id: 'customer', title: 'Customer', text: '<strong>Northwind</strong>' } })

    expect(wrapper.classes()).toContain('sapMObjectAttributeDiv')
    expect(wrapper.find('#customer-title').exists()).toBe(false)
    expect(wrapper.get('.sapMText').text()).toBe('Customer: <strong>Northwind</strong>')
    expect(wrapper.find('strong').exists()).toBe(false)
    expect(wrapper.attributes('dir')).toBeUndefined()
  })

  it('renders active text as a keyboard accessible link and emits SAP press events', async () => {
    const wrapper = mount(Ui5ObjectAttribute, { props: { id: 'active-attribute', title: 'Customer', text: 'Northwind', active: true, ariaHasPopup: 'Dialog' } })
    const text = wrapper.get('#active-attribute-text')
    const api = wrapper.vm as unknown as Ui5ObjectAttributePublicApi

    expect(wrapper.classes()).toContain('sapMObjectAttributeActive')
    expect(text.attributes()).toMatchObject({ 'tabindex': '0', 'role': 'link', 'aria-label': 'Customer Northwind', 'aria-haspopup': 'dialog' })
    await text.trigger('click')
    expect(wrapper.emitted('press')).toHaveLength(1)
    await text.trigger('keydown', { key: ' ' })
    expect(wrapper.emitted('press')).toHaveLength(1)
    await text.trigger('keyup', { key: ' ' })
    expect(wrapper.emitted('press')).toHaveLength(2)
    await text.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('press')).toHaveLength(3)
    await text.trigger('keyup', { key: 'Enter' })
    expect(wrapper.emitted('press')).toHaveLength(3)

    const press = wrapper.emitted('press')?.[0]?.[0] as Ui5ObjectAttributePressEvent
    expect(press.getId()).toBe('press')
    expect(press.getSource().getId()).toBe(api.getId())
    expect(press.getSource().getMetadata()).toBe(api.getMetadata())
    expect(press.getParameter('domRef')).toBe(wrapper.element)
    expect(press.getParameters()).toEqual({ domRef: wrapper.element })
    const space = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })
    text.element.dispatchEvent(space)
    expect(space.defaultPrevented).toBe(true)
  })

  it('keeps inactive values non-interactive and hides empty values unless requested', () => {
    const inactive = mount(Ui5ObjectAttribute, { props: { title: 'Customer', text: 'Northwind' } })
    const empty = mount(Ui5ObjectAttribute, { props: { title: '', text: '' } })

    expect(inactive.classes()).not.toContain('sapMObjectAttributeActive')
    expect(empty.classes()).toContain('sapUiHidden')
    expect(inactive.get('.sapMText').text()).toBe('Customer: Northwind')
  })

  it('renders slot content as a custom aggregation without replacing the slot event contract', async () => {
    const wrapper = mount(Ui5ObjectAttribute, { slots: { default: '<a class="sapMLnk">Details</a>' } })
    const api = wrapper.vm as unknown as Ui5ObjectAttributePublicApi

    expect(wrapper.classes()).toContain('sapMObjectAttributeActive')
    expect(wrapper.get('.sapMObjectAttributeText .sapMLnk').text()).toBe('Details')
    expect(api.getFocusDomRef()).toBe(wrapper.get('.sapMLnk').element)
    await wrapper.get('.sapMLnk').trigger('click')
    expect(wrapper.emitted('press')).toBeUndefined()
  })

  it('does not turn custom Text content into an active link', async () => {
    const wrapper = mount(Ui5ObjectAttribute, { props: { active: true }, slots: { default: '<span class="sapMText">Details</span>' } })
    const api = wrapper.vm as unknown as Ui5ObjectAttributePublicApi

    expect(wrapper.classes()).not.toContain('sapMObjectAttributeActive')
    expect(wrapper.get('.sapMText').text()).toBe('Details')
    expect(api.getFocusDomRef()).toBe(wrapper.element)
    await wrapper.get('.sapMText').trigger('click')
    expect(wrapper.emitted('press')).toBeUndefined()
  })

  it('supports inherited visible=false placeholder and fluent setters', async () => {
    const wrapper = mount(Ui5ObjectAttribute, { props: { id: 'hidden-attribute', visible: false } })
    const api = wrapper.vm as unknown as Ui5ObjectAttributePublicApi

    expect(api.getVisible()).toBe(false)
    expect(api.getDomRef()).toBeNull()
    expect(wrapper.get('.sapUiHiddenPlaceholder').attributes('id')).toBe('sap-ui-invisible-hidden-attribute')

    api.setVisible(true).setTitle('Status').setText('Ready')
    await wrapper.vm.$nextTick()

    expect(api.getVisible()).toBe(true)
    expect(wrapper.get('.sapMText').text()).toBe('Status: Ready')
    expect(wrapper.emitted('update:visible')).toEqual([[true]])
  })

  it('exposes metadata, DOM references, and fluent managed property setters', async () => {
    const wrapper = mount(Ui5ObjectAttribute, { props: { id: 'api-attribute', title: 'Customer', text: 'Northwind', active: true } })
    const api = wrapper.vm as unknown as Ui5ObjectAttributePublicApi

    expect(api.getMetadata()).toBe(ui5ObjectAttributeMetadata)
    expect(api.isA(['sap.m.ObjectAttribute', 'sap.ui.core.Control'])).toBe(true)
    expect(api.getDomRef()).toBe(wrapper.element)
    expect(api.getFocusDomRef()).toBe(wrapper.get('#api-attribute-text').element)
    expect(api.getPopupAnchorDomRef()).toBe(wrapper.get('#api-attribute-text').element)
    expect(api.getAccessibilityInfo()).toEqual({ description: 'Customer Northwind', focusable: true, role: 'link' })
    const chain = api.setText('Contoso').setActive(false)
    await wrapper.vm.$nextTick()

    expect(chain.getText()).toBe('Contoso')
    expect(api.getActive()).toBe(false)
    expect(wrapper.emitted('update:text')).toEqual([['Contoso']])
    expect(wrapper.emitted('update:active')).toEqual([[false]])
    expect(wrapper.get('.sapMText').text()).toBe('Customer: Contoso')
  })

  it('exposes the inherited TooltipBase string getter', () => {
    const wrapper = mount(Ui5ObjectAttribute, { props: { tooltip: 'Customer details' } })

    expect(wrapper.vm.getTooltip_AsString()).toBe('Customer details')
    wrapper.vm.setTooltip(null)
    expect(wrapper.vm.getTooltip_AsString()).toBe('')
  })

  it('supports TooltipBase objects and tooltip aggregation mutation', async () => {
    const tooltipBase = { getText: () => 'Attribute help' }
    const wrapper = mount(Ui5ObjectAttribute, { props: { title: 'Customer', text: 'Northwind', tooltip: tooltipBase } })
    const api = wrapper.vm as unknown as Ui5ObjectAttributePublicApi

    expect(api.getTooltip()).toBe(tooltipBase)
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(api.getTooltip_Text()).toBe('Attribute help')
    expect(api.getAggregation('tooltip')).toBe(tooltipBase)
    expect(wrapper.attributes('title')).toBe('Attribute help')

    api.setAggregation('tooltip', 'Customer details')
    await wrapper.vm.$nextTick()
    expect(api.getTooltip_AsString()).toBe('Customer details')
    expect(wrapper.emitted('update:tooltip')).toEqual([['Customer details']])
    api.destroyAggregation('tooltip')
    expect(api.getTooltip()).toBeNull()
  })

  it('supports customContent aggregation access, mutation, removal, and destruction', async () => {
    const wrapper = mount(Ui5ObjectAttribute, { props: { id: 'custom-content-api', text: 'Fallback' } })
    const api = wrapper.vm as unknown as Ui5ObjectAttributePublicApi
    const customContent = h('a', { class: 'sapMLnk', href: '#details' }, 'Details')

    expect(api.getAggregation('customContent')).toBeNull()
    expect(api.setAggregation('customContent', customContent).getId()).toBe(api.getId())
    await wrapper.vm.$nextTick()
    expect(api.getCustomContent()).toBe(customContent)
    expect(wrapper.get('a.sapMLnk').text()).toBe('Details')

    expect(api.removeAggregation('customContent')).toBe(customContent)
    await wrapper.vm.$nextTick()
    expect(api.getCustomContent()).toBeNull()
    expect(wrapper.find('a.sapMLnk').exists()).toBe(false)
    expect(wrapper.get('.sapMText').text()).toBe('Fallback')

    api.setCustomContent(customContent)
    await wrapper.vm.$nextTick()
    api.destroyCustomContent()
    await wrapper.vm.$nextTick()
    expect(wrapper.find('a.sapMLnk').exists()).toBe(false)
    expect(api.destroyAggregation('customContent').getId()).toBe(api.getId())
  })

  it('supports inherited layoutData aggregation access and lifecycle', () => {
    const destroyed: string[] = []
    const layoutData = { width: '25%', destroy: () => destroyed.push('layoutData') }
    const wrapper = mount(Ui5ObjectAttribute)
    const api = wrapper.vm as unknown as Ui5ObjectAttributePublicApi

    expect(api.getAggregation('layoutData')).toBeNull()
    api.setAggregation('layoutData', layoutData)
    expect(api.getLayoutData()).toBe(layoutData)
    expect(api.getAggregation('layoutData')).toBe(layoutData)
    expect(wrapper.emitted('update:layoutData')).toEqual([[layoutData]])
    expect(api.removeAggregation('layoutData')).toBe(layoutData)
    expect(api.getLayoutData()).toBeNull()

    api.setLayoutData(layoutData)
    expect(api.destroyLayoutData().getId()).toBe(api.getId())
    expect(api.getLayoutData()).toBeNull()
    expect(destroyed).toEqual(['layoutData'])
    expect(() => api.setAggregation('unknown', null)).toThrow('Aggregation "unknown" does not exist in sap.m.ObjectAttribute')
  })
})
