import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h, nextTick } from 'vue'
import Ui5FCard from '../../packages/ui5-vue/src/Ui5FCard.vue'
import Ui5FCardHeader from '../../packages/ui5-vue/src/Ui5FCardHeader.vue'
import Ui5FCardNumericHeader from '../../packages/ui5-vue/src/Ui5FCardNumericHeader.vue'

describe('sap.f.Card', () => {
  it('is a region labelled by the header title with the hidden card texts', async () => {
    const wrapper = mount(Ui5FCard, {
      props: { id: 'c', width: '360px' },
      slots: { header: () => h(Ui5FCardHeader, { id: 'h', title: 'Card title', subtitle: 'Sub', iconSrc: 'sap-icon://home', statusText: '3 of 10' }), default: () => 'Content' },
    })
    await nextTick()
    expect(wrapper.attributes()).toMatchObject({ 'role': 'region', 'aria-labelledby': 'h-title', 'aria-describedby': 'c-describedByCardTypeText' })
    expect(wrapper.get('#c-contentSection').classes()).toContain('sapFCardContent')
    expect(wrapper.get('#c-ariaText').text()).toBe('Card')
    expect(wrapper.get('#c-ariaContentText').text()).toBe('Card Content')
    const header = wrapper.get('#h')
    expect(header.classes()).toEqual(expect.arrayContaining(['sapFCardHeader', 'sapFCardHeaderHasIcon', 'sapFCardHeaderHasStatusTimeStamp', 'sapFCardHeaderMainPartOnly']))
    expect(wrapper.get('#h-focusable').attributes('aria-labelledby')).toBe('c-ariaText h-subtitle h-status h-icon')
    expect(wrapper.get('#h-title').attributes('role')).toBe('heading')
    expect(wrapper.get('#h-status').text()).toBe('3 of 10')
  })

  it('renders the numeric header with main indicator, side indicators and details', () => {
    const wrapper = mount(Ui5FCard, {
      props: { id: 'n' },
      slots: { header: () => h(Ui5FCardNumericHeader, { id: 'nh', title: 'Sales', subtitle: 'Q4', number: '65.34', scale: 'M', trend: 'Up', state: 'Good', unitOfMeasurement: 'EUR', details: 'Details', sideIndicators: [{ title: 'Target', number: '100', unit: 'K' }] }) },
    })
    expect(wrapper.get('#nh').classes()).toEqual(expect.arrayContaining(['sapFCardNumericHeader', 'sapFCardHeaderHasNumber']))
    expect(wrapper.get('#nh-unitOfMeasurement').text()).toBe('EUR')
    expect(wrapper.get('#nh-indicators-mainIndicator').classes()).toContain('sapMNC')
    expect(wrapper.get('#nh-indicator0').classes()).toContain('sapFCardHeaderSideIndicatorStateNone')
    expect(wrapper.get('#nh-indicator0-number').text()).toBe('100')
    expect(wrapper.get('#nh-details').text()).toBe('Details')
    expect(wrapper.find('#n-contentSection').exists()).toBe(false)
  })
})

describe('sap.f.cards.Header press and line clamps', () => {
  it('fires press on click and on Enter / Space of the header part', async () => {
    const wrapper = mount(Ui5FCardHeader, { props: { id: 'h', title: 'T' } })
    const part = wrapper.get('#h-focusable')
    await part.trigger('click')
    await part.trigger('keydown', { key: 'Enter' })
    await part.trigger('keydown', { key: ' ' })
    await part.trigger('keydown', { key: 'a' })
    expect(wrapper.emitted('press')).toEqual([[{ id: 'h' }], [{ id: 'h' }], [{ id: 'h' }]])
  })

  it('applies titleMaxLines and subtitleMaxLines to the line clamp', () => {
    const wrapper = mount(Ui5FCardHeader, { props: { id: 'h', title: 'T', subtitle: 'S', titleMaxLines: 2, subtitleMaxLines: 1 } })
    expect(wrapper.get('#h-title-inner').attributes('style')).toContain('-webkit-line-clamp: 2')
    expect(wrapper.get('#h-subtitle-inner').attributes('style')).toContain('-webkit-line-clamp: 1')
    const defaults = mount(Ui5FCardHeader, { props: { id: 'd', title: 'T', subtitle: 'S' } })
    expect(defaults.get('#d-title-inner').attributes('style')).toContain('-webkit-line-clamp: 3')
    expect(defaults.get('#d-subtitle-inner').attributes('style')).toContain('-webkit-line-clamp: 2')
  })
})
