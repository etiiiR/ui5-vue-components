import type { Ui5TextPublicApi } from '../../packages/ui5-vue/src/ui5Text'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { feedContentAltText, resolveFeedContentTooltip, truncateFeedValue } from '../../packages/ui5-vue/src/ui5FeedContent'
import Ui5FeedContent from '../../packages/ui5-vue/src/Ui5FeedContent.vue'
import Ui5Text from '../../packages/ui5-vue/src/Ui5Text.vue'

describe('sap.m.FeedContent', () => {
  it('renders SAP structure, default metadata, and two-line text control', () => {
    const wrapper = mount(Ui5FeedContent, { props: { id: 'feed', contentText: 'Quarterly revenue', subheader: 'Q2', value: '123.4', valueColor: 'Good' } })
    expect(wrapper.classes()).toContain('sapMFC')
    expect(wrapper.attributes()).toMatchObject({ 'role': 'presentation', 'aria-label': 'Quarterly revenue\nQ2\n123.4' })
    expect(wrapper.get('#feed-value').classes()).toContain('Good')
    expect(wrapper.get('#feed-value').text()).toBe('123')
    expect(wrapper.get('#feed-content-text').classes()).toContain('sapMText')
    expect(wrapper.get('#feed-content-text').text()).toBe('Quarterly revenue')
    expect(wrapper.get('#feed-subheader').text()).toBe('Q2')
    expect(wrapper.vm.getAggregation('_contentTextAgr')?.getText()).toBe('Quarterly revenue')
    expect(wrapper.vm.getAggregation('unknown')).toBeNull()
    expect(wrapper.vm.getMetadata().getName()).toBe('sap.m.FeedContent')
    expect(wrapper.vm.getMetadata().getDefaultAggregationName()).toBe('_contentTextAgr')
    expect(wrapper.vm.getMetadata().getProperty('size')?.deprecatedSince).toBe('1.38.0')
  })

  it('matches SAP value truncation and tooltip token substitution', () => {
    expect(truncateFeedValue('123.4', 4)).toBe('123')
    expect(truncateFeedValue('12,34', 4)).toBe('12,3')
    expect(truncateFeedValue('1234', 4)).toBe('1234')
    expect(truncateFeedValue('-12345', 4)).toBe('-123')
    expect(feedContentAltText('Feed', 'News', '42')).toBe('Feed\nNews\n42')
    expect(resolveFeedContentTooltip('Latest: {AltText}; ((AltText))', 'Feed\nNews\n42')).toBe('Latest: Feed\nNews\n42; Feed\nNews\n42')
  })

  it('preserves null defaults from the generated SAP property getters', () => {
    const wrapper = mount(Ui5FeedContent)

    expect(wrapper.vm.getContentText()).toBe('')
    expect(wrapper.vm.getSubheader()).toBe('')
    expect(wrapper.vm.getValue()).toBe('')
    wrapper.vm.setContentText('Feed')
    wrapper.vm.setSubheader('Summary')
    wrapper.vm.setValue('42')
    expect(wrapper.vm.getContentText()).toBe('Feed')
    expect(wrapper.vm.getSubheader()).toBe('Summary')
    expect(wrapper.vm.getValue()).toBe('42')
  })

  it('supports reactive properties, SAP accessors, and integer truncation length', async () => {
    const wrapper = mount(Ui5FeedContent)
    const contentTextAggregation = wrapper.vm.getAggregation('_contentTextAgr')
    expect(wrapper.vm.getSize()).toBe('Auto')
    expect(wrapper.vm.getValueColor()).toBeNull()
    expect(wrapper.vm.getTruncateValueTo()).toBe(4)
    wrapper.vm.setContentText('Updated feed').setSubheader('Today').setValue('456.7').setValueColor('Critical').setTruncateValueTo(3)
    await wrapper.vm.$nextTick()
    expect(contentTextAggregation?.getText()).toBe('Updated feed')
    expect(wrapper.vm.getProperty('value')).toBe('456.7')
    expect(wrapper.get('.sapMFCValue').text()).toBe('456')
    expect(wrapper.get('.sapMFCValue').classes()).toContain('Critical')
    expect(wrapper.emitted('update:contentText')).toEqual([['Updated feed']])
    wrapper.vm.setTruncateValueTo(0)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.sapMFCValue').text()).toBe('')
    expect(() => wrapper.vm.setTruncateValueTo(1.5)).toThrow(TypeError)
    wrapper.unmount()
  })

  it('supports inherited setAggregation and destroyAggregation for the hidden Text aggregation', async () => {
    const wrapper = mount(Ui5FeedContent, { props: { id: 'feed-aggregation', contentText: 'Rendered private text' } })
    const externalText = mount(Ui5Text, { props: { id: 'external-feed-text', text: 'Replacement aggregation text' } })
    const api = wrapper.vm
    const externalTextApi = externalText.vm as unknown as Ui5TextPublicApi

    expect(api.setAggregation('_contentTextAgr', externalTextApi).getId()).toBe(api.getId())
    expect(api.getAggregation('_contentTextAgr')?.getId()).toBe(externalTextApi.getId())
    expect(api.getAltText()).toBe('Replacement aggregation text')
    await wrapper.vm.$nextTick()
    expect(wrapper.get('#feed-aggregation-content-text').text()).toBe('Rendered private text')

    api.setContentText('Updated private text')
    await wrapper.vm.$nextTick()
    expect(wrapper.get('#feed-aggregation-content-text').text()).toBe('Updated private text')
    expect(api.getAltText()).toBe('Replacement aggregation text')

    api.setAggregation('_contentTextAgr', null)
    expect(api.getAggregation('_contentTextAgr')).toBeNull()
    expect(api.getAltText()).toBe('')
    expect(api.destroyAggregation('_contentTextAgr').getId()).toBe(api.getId())

    const defaultAggregationWrapper = mount(Ui5FeedContent, { props: { id: 'feed-destroy-aggregation', contentText: 'Destroy me' } })
    const defaultApi = defaultAggregationWrapper.vm
    expect(defaultApi.getAggregation('_contentTextAgr')?.getText()).toBe('Destroy me')
    expect(defaultApi.destroyAggregation('_contentTextAgr').getId()).toBe(defaultApi.getId())
    expect(defaultApi.getAggregation('_contentTextAgr')).toBeNull()
    await defaultAggregationWrapper.vm.$nextTick()
    expect(defaultAggregationWrapper.find('#feed-destroy-aggregation-content-text').exists()).toBe(false)
    defaultApi.setContentText('still destroyed')
    await defaultAggregationWrapper.vm.$nextTick()
    expect(defaultAggregationWrapper.find('#feed-destroy-aggregation-content-text').exists()).toBe(false)

    expect(() => api.setAggregation('tooltip', null)).toThrow('Aggregation "tooltip" does not exist in sap.m.FeedContent')
    expect(() => api.destroyAggregation('tooltip')).toThrow('Aggregation "tooltip" does not exist in sap.m.FeedContent')
    externalText.unmount()
    wrapper.unmount()
    defaultAggregationWrapper.unmount()
  })

  it('fires press for pointer and keyboard and toggles focus with press listeners', async () => {
    const wrapper = mount(Ui5FeedContent)
    const calls: unknown[] = []
    const context = { id: 'feed-listener' }
    const handler = function (this: typeof context, event: unknown, data?: unknown) {
      calls.push({ context: this, event, data })
    }
    wrapper.vm.attachPress('feed-data', handler, context)
    await wrapper.trigger('click')
    await wrapper.trigger('keydown', { key: 'Enter' })
    await wrapper.trigger('keydown', { key: ' ' })
    expect(wrapper.attributes('tabindex')).toBe('0')
    expect(wrapper.attributes('class')).toContain('sapMPointer')
    expect(calls).toHaveLength(3)
    expect(calls[0]).toMatchObject({ context, data: 'feed-data', event: { type: 'press' } })
    expect(wrapper.emitted('press')).toHaveLength(3)
    wrapper.vm.detachPress(handler, context)
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('tabindex')).toBeUndefined()
    wrapper.unmount()
  })

  it('shows the computed tooltip only while hovered', async () => {
    const wrapper = mount(Ui5FeedContent, { props: { contentText: 'Alerts', value: '5' } })
    expect(wrapper.attributes('title')).toBeUndefined()
    await wrapper.trigger('mouseenter')
    expect(wrapper.attributes('title')).toBe('Alerts\n5')
    await wrapper.trigger('mouseleave')
    expect(wrapper.attributes('title')).toBeUndefined()
  })

  it('supports inherited visible state, property access, and hidden placeholder rendering', async () => {
    const wrapper = mount(Ui5FeedContent, { props: { id: 'hidden-feed', visible: false } })

    expect(wrapper.vm.getVisible()).toBe(false)
    expect(wrapper.vm.getProperty('visible')).toBe(false)
    expect(wrapper.find('#sap-ui-invisible-hidden-feed').classes()).toContain('sapUiHiddenPlaceholder')
    await wrapper.setProps({ visible: true })
    expect(wrapper.find('#hidden-feed').exists()).toBe(true)
    expect(wrapper.vm.getVisible()).toBe(true)
    wrapper.vm.setVisible(false)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('#hidden-feed').exists()).toBe(false)
    expect(wrapper.find('#sap-ui-invisible-hidden-feed').classes()).toContain('sapUiHiddenPlaceholder')
    expect(wrapper.vm.getProperty('visible')).toBe(false)
    expect(wrapper.emitted('update:visible')).toEqual([[false]])
  })

  it('supports inherited Control style-class methods and updates its rendered root', () => {
    const wrapper = mount(Ui5FeedContent)

    wrapper.vm.addStyleClass('custom-feed dense-feed')
    expect(wrapper.vm.hasStyleClass('custom-feed dense-feed')).toBe(true)
    expect(wrapper.classes()).toContain('custom-feed')
    expect(wrapper.classes()).toContain('dense-feed')
    wrapper.vm.toggleStyleClass('dense-feed', false)
    expect(wrapper.classes()).not.toContain('dense-feed')
    wrapper.vm.removeStyleClass('custom-feed')
    expect(wrapper.vm.hasStyleClass('custom-feed')).toBe(false)
    expect(wrapper.classes()).not.toContain('custom-feed')
  })

  it('supports inherited layoutData aggregation access and lifecycle', () => {
    const destroyed: string[] = []
    const layoutData = { width: '25%', destroy: () => destroyed.push('layoutData') }
    const wrapper = mount(Ui5FeedContent)
    const api = wrapper.vm as unknown as { getLayoutData: () => unknown, setLayoutData: (value: unknown) => unknown, getAggregation: (name: string) => unknown, setAggregation: (name: string, value: unknown) => unknown, removeAggregation: (name: string) => unknown, destroyLayoutData: () => { getId: () => string }, getId: () => string }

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
