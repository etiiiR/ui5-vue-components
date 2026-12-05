import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import ResponsiveTableProductsSample from '../../src/samples/ResponsiveTableProductsSample.vue'
import { productsSampleMessages } from '../../src/samples/responsiveTableProductsSampleMessages'

const languages = ['en', 'de', 'fr', 'it'] as const
const product = { ProductId: 'HT-1000', Name: 'Notebook Basic 15', SupplierName: 'Very Best Screens', Width: 30, Depth: 18, Height: 3, DimUnit: 'cm', WeightMeasure: 4.2, WeightUnit: 'KG', Price: 956, CurrencyCode: 'EUR' }

describe('products sample texts', () => {
  const keys = Object.keys(productsSampleMessages.en).sort()

  it('has the same keys in every language and no empty text', () => {
    for (const language of languages) {
      expect(Object.keys(productsSampleMessages[language]).sort()).toEqual(keys)
      for (const text of Object.values(productsSampleMessages[language]))
        expect(text.trim()).not.toBe('')
    }
  })

  it('has no German text with the letter ß (Swiss spelling)', () => {
    expect(Object.values(productsSampleMessages.de).some(text => text.includes('ß'))).toBe(false)
  })
})

describe('products sample follows the document language', () => {
  const previous = document.documentElement.lang
  afterEach(() => {
    document.documentElement.lang = previous
  })

  it.each([
    ['en', 'Products', 'Wide range of available products', 'Product'],
    ['de', 'Produkte', 'Breites Angebot an verfügbaren Produkten', 'Produkt'],
    ['fr', 'Produits', 'Large gamme de produits disponibles', 'Produit'],
    ['it', 'Prodotti', 'Ampia gamma di prodotti disponibili', 'Prodotto'],
  ])('renders title, info toolbar and column header in %s', async (language, title, info, column) => {
    document.documentElement.lang = language
    const wrapper = mount(ResponsiveTableProductsSample, { props: { items: [product] } })
    await flushPromises()

    expect(wrapper.text()).toContain(title)
    expect(wrapper.text()).toContain(info)
    expect(wrapper.get('.sapMListTblHeader').text()).toContain(column)
    wrapper.unmount()
  })

  it('switches when the language of the document changes', async () => {
    document.documentElement.lang = 'en'
    const wrapper = mount(ResponsiveTableProductsSample, { props: { items: [product] } })
    await flushPromises()
    expect(wrapper.text()).toContain('Wide range of available products')

    document.documentElement.lang = 'de'
    await flushPromises()
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(wrapper.text()).toContain('Breites Angebot an verfügbaren Produkten')
    expect(wrapper.text()).not.toContain('Wide range of available products')
    wrapper.unmount()
  })
})
