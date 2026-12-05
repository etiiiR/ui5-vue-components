import type { Ui5LinkTileContentPublicApi } from '../../packages/ui5-vue/src/ui5LinkTileContent'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5LinkTileContent from '../../packages/ui5-vue/src/Ui5LinkTileContent.vue'
import { ui5LinkTileContentMetadata } from '../../packages/ui5-vue/src/ui5LinkTileContentMetadata'

describe('sap.m.LinkTileContent', () => {
  it('renders the SAP HBox, icon and link composition', () => {
    const wrapper = mount(Ui5LinkTileContent, { props: { id: 'link-content', iconSrc: 'sap-icon://world', linkText: 'Explore products', linkHref: '/products' } })

    expect(wrapper.find('.sapLTC').exists()).toBe(true)
    expect(wrapper.find('.sapLTCIcon').attributes('data-sap-ui-icon-content')).toBeDefined()
    expect(wrapper.get('.sapMLnk').text()).toBe('Explore products')
    expect(wrapper.get('.sapMLnk').attributes('href')).toBe('/products')
    expect(wrapper.get('.sapLTC').attributes('id')).toBe('link-content-container')
  })

  it('resolves icon names inside SAP icon collections', () => {
    const wrapper = mount(Ui5LinkTileContent, { props: { iconSrc: 'sap-icon://example-collection/world' } })

    expect(wrapper.get('.sapLTCIcon').attributes('data-sap-ui-icon-content')).toBeDefined()
  })

  it('supports the properties and exposes the internal HBox', async () => {
    const wrapper = mount(Ui5LinkTileContent, { props: { id: 'api-link-content' } })
    const api = wrapper.vm as unknown as Ui5LinkTileContentPublicApi

    expect(api.getId()).toBe('api-link-content')
    expect(api.getProperty('linkText')).toBe('')
    expect(api.getProperty('iconSrc')).toBe('')
    expect(api.getProperty('linkHref')).toBe('')
    expect(api.getLinkTileContentInstance()?.isA('sap.m.HBox')).toBe(true)
    api.setLinkText('Browse').setIconSrc('sap-icon://world').setLinkHref('/browse')
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.sapMLnk').text()).toBe('Browse')
    expect(wrapper.get('.sapMLnk').attributes('href')).toBe('/browse')
    expect(wrapper.emitted('update:linkText')).toEqual([['Browse']])
    expect(wrapper.emitted('update:iconSrc')).toEqual([['sap-icon://world']])
    expect(wrapper.emitted('update:linkHref')).toEqual([['/browse']])
  })

  it('emits linkPress with modifier keys and supports direct API firing', async () => {
    const wrapper = mount(Ui5LinkTileContent, { props: { linkText: 'Explore', linkHref: null } })
    const api = wrapper.vm as unknown as Ui5LinkTileContentPublicApi

    await wrapper.get('.sapMLnk').trigger('click', { ctrlKey: true, metaKey: true })
    const event = wrapper.emitted('linkPress')?.[0]?.[0] as { getParameter: (name: 'ctrlKey' | 'metaKey') => boolean, getSource: () => Ui5LinkTileContentPublicApi }
    expect(event.getParameter('ctrlKey')).toBe(true)
    expect(event.getParameter('metaKey')).toBe(true)
    expect(event.getSource().getId()).toBe(api.getId())
    api.fireLinkPress({ ctrlKey: false })
    expect(wrapper.emitted('linkPress')).toHaveLength(2)
  })

  it('forwards the shared Link Space keyboard activation through linkPress', async () => {
    const wrapper = mount(Ui5LinkTileContent, { props: { linkText: 'Activate', linkHref: null } })
    const link = wrapper.get('.sapMLnk')

    await link.trigger('keydown', { key: ' ' })
    expect(wrapper.emitted('linkPress')).toBeUndefined()
    await link.trigger('keyup', { key: ' ' })

    expect(wrapper.emitted('linkPress')).toHaveLength(1)
    const event = wrapper.emitted('linkPress')?.[0]?.[0] as { defaultPrevented: boolean, getSource: () => Ui5LinkTileContentPublicApi }
    expect(event.defaultPrevented).toBe(false)
    expect(event.getSource().getId()).toBe((wrapper.vm as unknown as Ui5LinkTileContentPublicApi).getId())
  })

  it('allows linkPress handlers to prevent the nested link default action', async () => {
    const wrapper = mount(Ui5LinkTileContent, { props: { linkText: 'Explore', linkHref: '/products' } })
    const api = wrapper.vm as unknown as Ui5LinkTileContentPublicApi
    api.attachLinkPress(event => event.preventDefault())

    await wrapper.get('.sapMLnk').trigger('click')

    const event = wrapper.emitted('linkPress')?.[0]?.[0] as { defaultPrevented: boolean }
    expect(event.defaultPrevented).toBe(true)
    expect(api.getMetadata().getEvent('linkPress')?.allowPreventDefault).toBe(true)
  })

  it('uses LinkTileContent as handler context when no listener is supplied', () => {
    const wrapper = mount(Ui5LinkTileContent, { props: { id: 'link-press-context' } })
    const api = wrapper.vm as unknown as Ui5LinkTileContentPublicApi
    let handlerContextId: string | undefined

    api.attachLinkPress(function (this: Ui5LinkTileContentPublicApi) {
      handlerContextId = this.getId()
    })
    api.fireLinkPress()

    expect(handlerContextId).toBe(api.getId())
  })

  it('exposes Element metadata and tooltip aggregation behavior', () => {
    const wrapper = mount(Ui5LinkTileContent, { props: { id: 'element-api', tooltip: 'Browse' } })
    const api = wrapper.vm as unknown as Ui5LinkTileContentPublicApi

    expect(api.getMetadata()).toBe(ui5LinkTileContentMetadata)
    expect(api.getMetadata().getParent()?.getName()).toBe('sap.ui.core.Element')
    expect(api.isA(['sap.m.LinkTileContent', 'sap.ui.core.Element'])).toBe(true)
    expect(api.toString()).toBe('Element sap.m.LinkTileContent#element-api')
    expect(api.getTooltip()).toBe('Browse')
    expect(api.getTooltip_AsString()).toBe('Browse')
  })

  it('keeps inherited TooltipBase values on the Element instead of the internal HBox', async () => {
    const tooltipBase = { getText: () => 'Open product catalog' }
    const wrapper = mount(Ui5LinkTileContent, { props: { tooltip: tooltipBase } })
    const api = wrapper.vm as unknown as Ui5LinkTileContentPublicApi

    expect(api.getTooltip()).toBe(tooltipBase)
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(api.getTooltip_Text()).toBe('Open product catalog')
    expect(api.getAggregation('tooltip')).toBe(tooltipBase)
    expect(wrapper.get('.sapLTC').attributes('title')).toBeUndefined()

    api.setTooltip(tooltipBase)
    expect(api.getTooltip()).toBe(tooltipBase)
    api.setAggregation('tooltip', 'Browse products')
    expect(api.getTooltip()).toBe('Browse products')
    expect(api.getTooltip_AsString()).toBe('Browse products')
    expect(api.getTooltip_Text()).toBe('Browse products')
    expect(wrapper.emitted('update:tooltip')).toEqual([[tooltipBase], ['Browse products']])

    api.destroyAggregation('tooltip')
    expect(api.getTooltip()).toBeNull()
    expect(api.destroyTooltip().getTooltip()).toBeNull()
    expect(wrapper.emitted('update:tooltip')).toEqual([[tooltipBase], ['Browse products'], [null], [null]])
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.sapLTC').attributes('title')).toBeUndefined()
  })
})
