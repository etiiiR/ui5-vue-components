import type { Ui5ObjectIdentifierPublicApi } from '../../packages/ui5-vue/src/ui5ObjectIdentifier'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5ObjectIdentifier from '../../packages/ui5-vue/src/Ui5ObjectIdentifier.vue'
import { ui5ObjectIdentifierMetadata } from '../../packages/ui5-vue/src/ui5ObjectIdentifierMetadata'

describe('sap.m.ObjectIdentifier', () => {
  it('preserves the native null defaults for title and text getters', () => {
    const wrapper = mount(Ui5ObjectIdentifier)

    expect(wrapper.vm.getTitle()).toBe('')
    expect(wrapper.vm.getText()).toBe('')
    expect(wrapper.vm.getProperty('title')).toBe('')
    expect(wrapper.vm.getProperty('text')).toBe('')
  })

  it('exposes the inherited TooltipBase string getter', () => {
    const wrapper = mount(Ui5ObjectIdentifier, { props: { tooltip: 'Record details' } })

    expect(wrapper.vm.getTooltip_AsString()).toBe('Record details')
    wrapper.vm.setTooltip(null)
    expect(wrapper.vm.getTooltip_AsString()).toBe('')
  })

  it('supports TooltipBase controls and tooltip aggregation mutation', async () => {
    const tooltipBase = { getText: () => 'Identifier help' }
    const wrapper = mount(Ui5ObjectIdentifier, { props: { title: 'Record', tooltip: tooltipBase } })
    const api = wrapper.vm as unknown as Ui5ObjectIdentifierPublicApi

    expect(api.getTooltip()).toBe(tooltipBase)
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(api.getTooltip_Text()).toBe('Identifier help')
    expect(api.getAggregation('tooltip')).toBe(tooltipBase)
    expect(wrapper.attributes('title')).toBe('Identifier help')

    api.setAggregation('tooltip', 'Record details')
    await wrapper.vm.$nextTick()
    expect(api.getTooltip_AsString()).toBe('Record details')
    expect(wrapper.emitted('update:tooltip')).toEqual([['Record details']])
    api.destroyAggregation('tooltip')
    expect(api.getTooltip()).toBeNull()
  })

  it('renders title and text with the SAP default structure', () => {
    const wrapper = mount(Ui5ObjectIdentifier, { props: { id: 'product', title: 'Notebook Basic 15', text: 'HT-1000' } })

    expect(wrapper.classes()).toContain('sapMObjectIdentifier')
    expect(wrapper.get('#product-title .sapMText').text()).toBe('Notebook Basic 15')
    expect(wrapper.get('#product-text').classes()).toContain('sapMObjectIdentifierTextBellow')
    expect(wrapper.get('#product-text .sapMText').text()).toBe('HT-1000')
  })

  it('renders an active title as a link and forwards press events with the title DOM ref', async () => {
    const wrapper = mount(Ui5ObjectIdentifier, { props: { id: 'active-product', title: 'Notebook Basic 15', text: 'HT-1000', titleActive: true } })
    const link = wrapper.get('#active-product-link')

    expect(link.classes()).toContain('sapMLnk')
    await link.trigger('click')
    expect(wrapper.emitted('titlePress')).toHaveLength(1)
    expect((wrapper.emitted('titlePress')?.[0][0] as { domRef: HTMLElement }).domRef).toBe(link.element)
  })

  it('renders the deprecated badge icons, honors empty indicators and omits invisible controls', () => {
    const badges = mount(Ui5ObjectIdentifier, { props: { badgeAttachments: true, badgeNotes: true, badgePeople: true } })
    const empty = mount(Ui5ObjectIdentifier, { props: { title: 'Product', text: '', emptyIndicatorMode: 'On' } })
    const automatic = mount(Ui5ObjectIdentifier, { props: { text: '', emptyIndicatorMode: 'Auto' } })
    const invisible = mount(Ui5ObjectIdentifier, { props: { visible: false } })

    expect(badges.findAll('.sapMObjectIdentifierIconSpan')).toHaveLength(3)
    expect(empty.get('.sapMEmptyIndicator').text()).toBe('–Empty Value')
    expect(automatic.get('.sapMEmptyIndicator').classes()).toContain('sapMEmptyIndicatorAuto')
    expect(invisible.find('.sapMObjectIdentifier').exists()).toBe(false)
  })

  it('exposes SAP metadata, association methods and fluent setters', async () => {
    const wrapper = mount(Ui5ObjectIdentifier, { props: { id: 'api-product', title: 'Notebook', text: 'HT-1000' } })
    const api = wrapper.vm as unknown as Ui5ObjectIdentifierPublicApi

    expect(api.getMetadata()).toBe(ui5ObjectIdentifierMetadata)
    expect(api.isA(['sap.m.ObjectIdentifier', 'sap.ui.core.Control'])).toBe(true)
    expect(api.getDomRef()).toBe(wrapper.element)
    expect(api.getTitleDomRef()).toBe(wrapper.get('#api-product-txt').element)
    expect(api.getAccessibilityInfo()).toEqual({ type: 'Object Identifier', description: 'Notebook HT-1000', focusable: false })
    api.addAriaLabelledBy('accessible-name')
    expect(api.getAriaLabelledBy()).toEqual(['accessible-name'])
    const chain = api.setTitle('Updated').setText('HT-2000').setTitleActive(true)
    await wrapper.vm.$nextTick()

    expect(chain.getTitle()).toBe('Updated')
    expect(api.getText()).toBe('HT-2000')
    expect(api.getTitleActive()).toBe(true)
    expect(wrapper.emitted('update:title')).toEqual([['Updated']])
    expect(wrapper.emitted('update:text')).toEqual([['HT-2000']])
    expect(wrapper.get('#api-product-link').attributes('aria-labelledby')).toContain('accessible-name')
  })

  it('supports inherited layoutData aggregation access and lifecycle', () => {
    const destroyed: string[] = []
    const layoutData = { width: '25%', destroy: () => destroyed.push('layoutData') }
    const wrapper = mount(Ui5ObjectIdentifier)
    const api = wrapper.vm as unknown as Ui5ObjectIdentifierPublicApi

    expect(api.getAggregation('layoutData')).toBeNull()
    api.setAggregation('layoutData', layoutData)
    expect(api.getLayoutData()).toBe(layoutData)
    expect(api.getAggregation('layoutData')).toBe(layoutData)
    expect(wrapper.emitted('update:layoutData')).toEqual([[layoutData]])
    expect(api.removeAggregation('layoutData')).toBe(layoutData)
    api.setLayoutData(layoutData)
    expect(api.destroyLayoutData().getId()).toBe(api.getId())
    expect(api.getLayoutData()).toBeNull()
    expect(destroyed).toEqual(['layoutData'])
  })
})
