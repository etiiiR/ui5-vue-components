import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ResponsiveTableProductsSample from '../../src/samples/ResponsiveTableProductsSample.vue'

const product = {
  ProductId: 'HT-1000',
  Name: 'Notebook Basic 15',
  SupplierName: 'Very Best Screens',
  Width: 30,
  Depth: 18,
  Height: 3,
  DimUnit: 'cm',
  WeightMeasure: 4.2,
  WeightUnit: 'KG',
  Price: 956,
  CurrencyCode: 'EUR',
}

// The SAPUI5 "Products" demo moved out of Ui5ResponsiveTable into a sample app.
describe('responsiveTableProductsSample', () => {
  it('keeps the sap.m.Table renderer structure and accepts root utility classes', () => {
    const wrapper = mount(ResponsiveTableProductsSample, {
      attrs: { class: 'w-full' },
      props: { items: [product] },
    })
    expect(wrapper.get('.sapMList').classes()).toContain('w-full')
    expect(wrapper.get('.sapMListTbl').attributes('role')).toBe('grid')
    expect(wrapper.get('#products-listItem-HT-1000').text()).toContain('Notebook Basic 15')
    expect(wrapper.get('.sapMListTblHeader').text()).toContain('Product')
  })

  it('uses its own checkbox box to toggle sticky options', async () => {
    const wrapper = mount(ResponsiveTableProductsSample, { props: { items: [product] } })
    const box = wrapper.get('#sticky-ColumnHeaders-CbBg')

    await box.trigger('click')
    expect(wrapper.get('#sticky-ColumnHeaders').attributes('aria-checked')).toBe('true')
  })
})
