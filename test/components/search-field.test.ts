import type { Ui5SearchFieldPublicApi } from '../../packages/ui5-vue/src/ui5SearchField'
import { getUi5SearchPlaceholderText } from '@ui5-vue/core/ui5Locale'
import { provideUi5Models } from '@ui5-vue/core/ui5ModelContext'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import Ui5SearchField from '../../packages/ui5-vue/src/Ui5SearchField.vue'
import { ui5SearchFieldMetadata } from '../../packages/ui5-vue/src/ui5SearchFieldMetadata'

describe('sap.m.SearchField', () => {
  it('renders the SAP search-field structure, defaults, and density classes', () => {
    const wrapper = mount(Ui5SearchField, { props: { id: 'search-products' } })
    expect(wrapper.classes()).toContain('sapMSF')
    expect(wrapper.find('form.sapMSFF').exists()).toBe(true)
    expect(wrapper.find('input.sapMSFI').attributes()).toMatchObject({ 'type': 'search', 'placeholder': 'Search', 'role': 'searchbox', 'aria-label': 'Search' })
    expect(wrapper.find('.sapMSFS').exists()).toBe(true)
    expect(wrapper.find('.sapMSFR').exists()).toBe(true)
    expect(wrapper.attributes('id')).toBe('search-products')
  })

  it('emits liveChange, change, and search with UI5 parameter names', async () => {
    const wrapper = mount(Ui5SearchField)
    const input = wrapper.find('input')
    await input.setValue('Notebook')
    await input.trigger('keydown', { key: 'Enter' })

    expect(wrapper.emitted('update:modelValue')).toEqual([['Notebook']])
    expect(wrapper.emitted('liveChange')).toEqual([[{ newValue: 'Notebook' }]])
    expect(wrapper.emitted('change')).toEqual([[{ value: 'Notebook' }]])
    expect(wrapper.emitted('search')?.[0]?.[0]).toMatchObject({ query: 'Notebook', searchButtonPressed: false, clearButtonPressed: false, refreshButtonPressed: false })
  })

  it('fires clear-button search and restores values with Escape', async () => {
    const wrapper = mount(Ui5SearchField, { props: { value: 'Initial' } })
    await wrapper.find('input').trigger('focus')
    await wrapper.find('input').setValue('Edited')
    await wrapper.find('input').trigger('keydown', { key: 'Escape' })
    expect(wrapper.find('input').element.value).toBe('Initial')
    expect(wrapper.emitted('search')?.at(-1)?.[0]).toMatchObject({ query: 'Initial', escPressed: true })

    await wrapper.find('.sapMSFR').trigger('click')
    expect(wrapper.find('input').element.value).toBe('')
    expect(wrapper.emitted('search')?.at(-1)?.[0]).toMatchObject({ query: '', clearButtonPressed: true })
  })

  it('supports refresh and hidden-search-button behavior', async () => {
    const search = mount(Ui5SearchField)
    await search.find('.sapMSFS').trigger('click')
    expect(search.emitted('search')?.[0]?.[0]).toMatchObject({ searchButtonPressed: true, refreshButtonPressed: false })

    const refresh = mount(Ui5SearchField, { props: { showRefreshButton: true } })
    await refresh.find('.sapMSFS').trigger('click')
    expect(refresh.emitted('search')?.[0]?.[0]).toMatchObject({ refreshButtonPressed: true, searchButtonPressed: false })

    const hidden = mount(Ui5SearchField, { props: { showSearchButton: false } })
    expect(hidden.find('.sapMSFS').exists()).toBe(false)
    expect(hidden.find('form').classes()).toContain('sapMSFNS')
  })

  it('offers suggestions on focus, supports keyboard selection, and fires the selected item', async () => {
    const item = { key: 'p1', text: 'Notebook Basic 15', description: 'Product' }
    const wrapper = mount(Ui5SearchField, { props: { enableSuggestions: true, suggestionItems: [item] } })
    await wrapper.find('input').trigger('focus')
    expect(wrapper.emitted('suggest')).toEqual([[{ suggestValue: '' }]])
    expect(wrapper.find('[role="listbox"]').exists()).toBe(true)
    await wrapper.find('input').trigger('keydown', { key: 'ArrowDown' })
    await wrapper.find('input').trigger('keydown', { key: 'Enter' })
    expect(wrapper.find('input').element.value).toBe(item.text)
    expect(wrapper.emitted('search')?.[0]?.[0]).toMatchObject({ query: item.text, suggestionItem: item })
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false)
  })

  it('exposes API metadata, fluent setters, aggregation methods, and search listeners', async () => {
    const wrapper = mount(Ui5SearchField, { props: { id: 'api-search', enableSuggestions: true } })
    const api = wrapper.vm as unknown as Ui5SearchFieldPublicApi
    const handler = vi.fn()
    const changeHandler = vi.fn()
    const liveChangeHandler = vi.fn()
    const suggestHandler = vi.fn()
    api.attachSearch(handler).attachChange(changeHandler).attachLiveChange(liveChangeHandler).attachSuggest(suggestHandler)
    api.setValue('After').setProperty('width', '20rem').setAriaLabelledBy('search-label').addAriaDescribedBy('search-hint')
    api.addSuggestionItem({ text: 'First' }).insertSuggestionItem({ text: 'Zero' }, 0)
    await wrapper.vm.$nextTick()
    await wrapper.find('input').trigger('focus')
    await wrapper.find('input').setValue('Lookup')
    await wrapper.find('input').trigger('keydown', { key: 'Enter' })

    expect(api.getMetadata()).toBe(ui5SearchFieldMetadata)
    expect(api.isA(['sap.m.SearchField', 'sap.ui.core.Control'])).toBe(true)
    expect(api.toString()).toBe('Element sap.m.SearchField#api-search')
    expect(api.getWidth()).toBe('20rem')
    expect(api.getProperty('width')).toBe('20rem')
    expect(api.getAriaLabelledBy()).toEqual(['search-label'])
    expect(api.getAriaDescribedBy()).toEqual(['search-hint'])
    expect(api.getSuggestionItems().map(item => item.text)).toEqual(['Zero', 'First'])
    expect(handler).toHaveBeenCalledOnce()
    expect(changeHandler).toHaveBeenCalledOnce()
    expect(liveChangeHandler).toHaveBeenCalledOnce()
    expect(suggestHandler).toHaveBeenCalledOnce()
    expect(api.removeSuggestionItem(0)?.text).toBe('Zero')
    expect(api.removeAllSuggestionItems()).toHaveLength(1)
  })

  it('matches SearchField focus, accessibility, form, and toolbar APIs', () => {
    const wrapper = mount(Ui5SearchField, { attachTo: document.body, props: { id: 'search-field-inherited-api', modelValue: 'Notebook' } })
    const api = wrapper.vm as unknown as Ui5SearchFieldPublicApi

    expect(api.getWidth()).toBe('100%')
    expect(api.getPopupAnchorDomRef()?.id).toBe('search-field-inherited-api-F')
    expect(api.getFormFormattedValue()).toBe('Notebook')
    expect(api.getFormValueProperty()).toBe('value')
    expect(api.getFormObservingProperties()).toEqual(['value'])
    expect(api.getFormRenderAsControl()).toBe(false)
    expect(api.getFormDoNotAdjustWidth()).toBe(false)
    expect(api.hasLabelableHTMLElement()).toBe(true)
    expect(api.getOverflowToolbarConfig()).toEqual({ canOverflow: true, autoCloseEvents: ['search'], propsUnrelatedToSize: ['enabled', 'value', 'selectOnFocus'] })
    expect(api.getAccessibilityInfo()).toMatchObject({ role: 'textbox', type: 'Input', description: 'Notebook', focusable: true, enabled: true, editable: true })
    expect(api.isFocusable()).toBe(true)
    const input = api.getInputElement()!
    input.focus()
    input.setSelectionRange(2, 2)
    expect(api.getFocusInfo()).toMatchObject({ id: 'search-field-inherited-api', cursorPos: 2 })
    api.applyFocusInfo({ cursorPos: 4 })
    expect(document.activeElement).toBe(input)
    expect(input.selectionStart).toBe(4)
    api.setEnabled(false)
    expect(api.isFocusable()).toBe(false)
    wrapper.unmount()
  })

  it('inherits named model and binding context APIs and manages style classes', async () => {
    const parentModel = { name: 'parent' }
    const localModel = { name: 'local' }
    const parentContext = { getPath: () => '/Products' }
    const localContext = { getPath: () => '/Products/1' }
    const wrapper = mount(defineComponent({
      setup() {
        provideUi5Models({ catalog: parentModel }).setBindingContext(parentContext, 'catalog')
        return () => h(Ui5SearchField, { id: 'search-field-managed-api' })
      },
    }))
    const api = wrapper.findComponent(Ui5SearchField).vm as unknown as Ui5SearchFieldPublicApi

    expect(api.getModel('catalog')).toBe(parentModel)
    expect(api.hasModel('catalog')).toBe(true)
    expect(api.getOwnModels().has('catalog')).toBe(false)
    expect(api.getBindingContext('catalog')).toBe(parentContext)
    expect(api.getBindingContextPath('catalog')).toBe('/Products')
    api.setModel(localModel, 'catalog').setBindingContext(localContext, 'catalog')
    expect(api.getModel('catalog')).toBe(localModel)
    expect(api.getBindingContextPath('catalog')).toBe('/Products/1')
    expect(api.addStyleClass('custom-search highlighted').getId()).toBe(api.getId())
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()?.classList.contains('custom-search')).toBe(true)
    expect(api.hasStyleClass('custom-search highlighted')).toBe(true)
    api.removeStyleClass('custom-search')
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()?.classList.contains('custom-search')).toBe(false)
    wrapper.unmount()
  })

  it('supports inherited tooltip text and tooltip control aggregation APIs', () => {
    const tooltip = { getText: () => 'Search help', destroy: vi.fn() }
    const wrapper = mount(Ui5SearchField)
    const api = wrapper.vm as unknown as Ui5SearchFieldPublicApi

    expect(api.setTooltip(tooltip).getId()).toBe(api.getId())
    expect(api.getTooltip()).toBe(tooltip)
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(api.getTooltip_Text()).toBe('Search help')
    api.destroyTooltip()
    expect(tooltip.destroy).toHaveBeenCalledOnce()
    expect(api.getTooltip()).toBeNull()
    expect(wrapper.emitted('update:tooltip')?.at(-1)).toEqual([null])
    wrapper.unmount()
  })

  it('exposes OpenUI5 property, aggregation, association, and event metadata', () => {
    expect(ui5SearchFieldMetadata.getName()).toBe('sap.m.SearchField')
    expect(ui5SearchFieldMetadata.getPropertyDefaults()).toMatchObject({ value: '', width: '', enabled: true, showSearchButton: true, enableSuggestions: false })
    expect(ui5SearchFieldMetadata.getProperty('selectOnFocus')?.deprecatedSince).toBe('1.38')
    expect(ui5SearchFieldMetadata.getDefaultAggregationName()).toBe('suggestionItems')
    expect(ui5SearchFieldMetadata.getAggregation('suggestionItems')?.type).toBe('sap.m.SuggestionItem')
    expect(ui5SearchFieldMetadata.hasAssociation('ariaControls')).toBe(true)
    expect(ui5SearchFieldMetadata.getEvent('search')?.parameters).toHaveProperty('escPressed')
  })

  it('implements inherited Element.prop getter and chainable setter semantics', () => {
    const wrapper = mount(Ui5SearchField, { props: { placeholder: 'Before' } })
    const api = wrapper.vm as unknown as Ui5SearchFieldPublicApi

    expect(api.getMetadata().getAllPublicMethods()).toContain('prop')
    expect(api.prop('placeholder')).toBe('Before')
    expect(api.prop('placeholder', 'After')?.getId()).toBe(api.getId())
    expect(api.getPlaceholder()).toBe('After')
    expect(wrapper.emitted('update:placeholder')).toEqual([['After']])
    expect(api.prop('unknown')).toBeUndefined()
    expect(api.prop('unknown', 'ignored')).toBeUndefined()
    wrapper.unmount()
  })

  it('clones its properties and suggestions, and supports inherited placeAt positions', async () => {
    const wrapper = mount(Ui5SearchField, { attachTo: document.body, props: { id: 'source-search', modelValue: 'notebook', suggestionItems: [{ key: 'n1', text: 'Notebook' }] } })
    const api = wrapper.vm as unknown as Ui5SearchFieldPublicApi
    const clone = api.clone('copy')
    const cloneProps = clone.props as Record<string, unknown>

    expect(api.getMetadata().getAllPublicMethods()).toEqual(expect.arrayContaining(['clone', 'placeAt']))
    expect(clone.type).toMatchObject({ __name: 'Ui5SearchField' })
    expect(cloneProps.id).toBe('source-search-copy')
    expect(cloneProps.modelValue).toBe('notebook')
    expect(cloneProps.suggestionItems).toEqual([{ key: 'n1', text: 'Notebook' }])
    expect(cloneProps.suggestionItems).not.toBe(api.getSuggestionItems())

    const target = document.createElement('div')
    target.innerHTML = '<span>First</span><span>Last</span>'
    document.body.appendChild(target)
    expect(api.placeAt(target, 'first').getId()).toBe(api.getId())
    await wrapper.vm.$nextTick()
    expect(target.firstElementChild).toBe(api.getDomRef())
    expect(target.children[1]?.textContent).toBe('First')
    expect(target.children[2]?.textContent).toBe('Last')
    target.remove()
    wrapper.unmount()
  })

  it('uses SAP translated default placeholder text', () => {
    expect(getUi5SearchPlaceholderText('de-DE')).toBe('Suchen')
    expect(getUi5SearchPlaceholderText('en-US')).toBe('Search')
  })
})
