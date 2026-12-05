import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5Currency from '../../packages/ui5-vue/src/Ui5Currency.vue'

describe('sap.ui.unified.Currency', () => {
  it('formats the amount in the active locale and renders the currency symbol separately', () => {
    const wrapper = mount(Ui5Currency, { props: { value: 956, currency: 'EUR' } })
    const parts = new Intl.NumberFormat(navigator.language, { style: 'currency', currency: 'EUR' }).formatToParts(0)

    expect(wrapper.classes()).toContain('sapUiUfdCurrency')
    expect(wrapper.find('.sapUiUfdCurrencyAlign').exists()).toBe(true)
    expect(wrapper.find('.sapUiUfdCurrencyValue').text()).toBe(new Intl.NumberFormat(navigator.language, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(956))
    expect(wrapper.find('.sapUiUfdCurrencyCurrency').text()).toBe(parts.find(part => part.type === 'currency')?.value)
  })

  it('renders the ISO code when useSymbol is false', () => {
    const wrapper = mount(Ui5Currency, { props: { value: 12, currency: 'USD', useSymbol: false } })

    expect(wrapper.find('.sapUiUfdCurrencyCurrency').text()).toBe('USD')
  })

  it('uses currency-specific fraction digits and accepts stringValue', () => {
    const wrapper = mount(Ui5Currency, { props: { stringValue: '1234', currency: 'JPY' } })

    expect(wrapper.find('.sapUiUfdCurrencyValue').text()).toBe(new Intl.NumberFormat(navigator.language, { minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(1234))
  })

  it('keeps an empty stringValue empty', () => {
    const wrapper = mount(Ui5Currency, { props: { stringValue: '', currency: 'EUR' } })

    expect(wrapper.find('.sapUiUfdCurrencyValue').text()).toBe('')
  })

  it('supports a tooltip and the SAP wildcard currency', () => {
    const wrapper = mount(Ui5Currency, { props: { value: 10, currency: '*', tooltip: 'Wildcard amount' } })

    expect(wrapper.attributes('title')).toBe('Wildcard amount')
    expect(wrapper.find('.sapUiUfdCurrencyValue').text()).toBe('')
    expect(wrapper.find('.sapUiUfdCurrencyCurrency').text()).toBe('*')
  })
})
