import type { Ui5InputPublicApi } from '../../packages/ui5-vue/src/ui5Input'
import { JsonModel } from '@ui5-vue/core/models/jsonModel'
import { createODataV2Model } from '@ui5-vue/odata/v2'
import { createODataV4Model } from '@ui5-vue/odata/v4'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import Ui5Input from '../../packages/ui5-vue/src/Ui5Input.vue'
import { ui5InputMetadata } from '../../packages/ui5-vue/src/ui5InputMetadata'
import { getSuggestionColumnLayout } from '../../packages/ui5-vue/src/ui5InputSuggestionLayout'

describe('ui5Input', () => {
  it('distinguishes destruction start from completion while destroying dependents', () => {
    const wrapper = mount(Ui5Input, { props: { id: 'input-destroy-state' } })
    const api = wrapper.vm as unknown as Ui5InputPublicApi
    let stateDuringDependentDestroy: [boolean, boolean] | undefined

    expect(api.isDestroyStarted()).toBe(false)
    expect(api.isDestroyed()).toBe(false)
    api.addDependent({
      destroy() {
        stateDuringDependentDestroy = [api.isDestroyStarted(), api.isDestroyed()]
      },
    })
    api.destroy()

    expect(stateDuringDependentDestroy).toEqual([true, false])
    expect(api.isDestroyed()).toBe(true)
    wrapper.unmount()
  })

  it('calculates SAP auto-popin thresholds in importance order and preserves display order', () => {
    const columns = [
      { label: 'Product', width: '8rem', importance: 'High' },
      { label: 'Supplier', width: '6rem', importance: 'None' },
      { label: 'Product Id', width: '5rem', importance: 'High' },
      { label: 'Category', width: 'auto', autoPopinWidth: 4, importance: 'Low' },
    ]
    const layout = getSuggestionColumnLayout(columns, { autoPopinMode: true, availableWidth: 320 })

    expect(layout.map(column => column.label)).toEqual(['Product', 'Supplier', 'Product Id', 'Category'])
    expect(layout.map(column => column.popin)).toEqual([false, true, false, true])
    expect(layout.map(column => column.minScreenWidth)).toEqual(['', '20.25rem', '14.25rem', '24.25rem'])
  })

  it('uses manual Column demandPopin and screen-size thresholds while auto mode is off', () => {
    const columns = [
      { label: 'Product', importance: 'High' },
      { label: 'Supplier', demandPopin: true, minScreenWidth: 'Tablet' },
    ]

    expect(getSuggestionColumnLayout(columns, { autoPopinMode: false, availableWidth: 599 }).map(column => column.popin)).toEqual([false, true])
    expect(getSuggestionColumnLayout(columns, { autoPopinMode: false, availableWidth: 600 }).map(column => column.popin)).toEqual([false, false])
  })

  it('uses SAP Column getters and excludes invisible suggestion columns', () => {
    const visible = {
      getHeader: () => ({ getText: () => 'Product' }),
      getVisible: () => true,
      getImportance: () => 'High',
      getWidth: () => '120px',
    }
    const invisible = { getLabel: () => 'Secret', getVisible: () => false }
    const layout = getSuggestionColumnLayout([visible, invisible], { autoPopinMode: true, availableWidth: 100 })

    expect(layout).toHaveLength(1)
    expect(layout[0]).toMatchObject({ label: 'Product', index: 0, visible: true, hidden: false, popin: false, demandPopin: false })
  })

  it('inherits InputBase metadata and declares the sap.m.Input API', () => {
    const wrapper = mount(Ui5Input)
    const api = wrapper.vm as any

    expect(api.getMetadata()).toBe(ui5InputMetadata)
    expect(api.getMetadata().getName()).toBe('sap.m.Input')
    expect(api.getMetadata().getParent().getName()).toBe('sap.m.InputBase')
    expect(api.getMetadata().getDefaultAggregationName()).toBe('suggestionItems')
    expect(api.getMetadata().getProperty('showValueHelp').defaultValue).toBe(false)
    expect(api.getMetadata().getProperty('description').defaultValue).toBeNull()
    expect(api.getDescription()).toBe('')
    expect(api.getProperty('description')).toBe('')
    expect(api.getMetadata().getInterfaces()).toContain('sap.ui.core.IAccessKeySupport')
    expect(api.getType()).toBe('Text')
    expect(api.getMaxLength()).toBe(0)
  })

  it('exposes every public sap.m.Input method from the pinned source', () => {
    const wrapper = mount(Ui5Input)
    const api = wrapper.vm as any
    const methods = [
      'addSuggestionItem',
      'bindAggregation',
      'cancelPendingSuggest',
      'clone',
      'closeSuggestions',
      'destroySuggestionItems',
      'getSuggestionItemByKey',
      'getValue',
      'getValueStateLinksForAcc',
      'insertSuggestionItem',
      'onchange',
      'oncompositionend',
      'onfocusin',
      'oninput',
      'onkeydown',
      'onkeyup',
      'onmousedown',
      'onsapenter',
      'onsapescape',
      'onsapfocusleave',
      'ontap',
      'preventChangeOnFocusLeave',
      'removeAllSuggestionItems',
      'removeSuggestionItem',
      'setFilterFunction',
      'setRowResultFunction',
      'setSelectedItem',
      'setSelectedKey',
      'setSelectedRow',
      'setValue',
      'showItems',
      'updateSuggestionItems',
      'updateSuggestionRows',
    ]

    expect(methods.filter(name => typeof api[name] !== 'function')).toEqual([])
    wrapper.unmount()
  })

  it('exposes the inherited public API listed by Input metadata', () => {
    const wrapper = mount(Ui5Input)
    const api = wrapper.vm as any
    const missingMethods = ui5InputMetadata.getAllPublicMethods()
      .filter(name => typeof api[name] !== 'function')

    expect(missingMethods).toEqual([])
    wrapper.unmount()
  })

  it('implements the public IAccessKeySupport focus target and label highlighting methods', () => {
    const label = document.createElement('label')
    label.id = 'input-access-key-label'
    label.innerHTML = '<span class="sapMLabelTextWrapper"><bdi>Search products</bdi></span>'
    document.body.append(label)
    const wrapper = mount(Ui5Input, {
      attachTo: document.body,
      props: { id: 'input-access-key-control', ariaLabelledBy: ['input-access-key-label'] },
    })
    const api = wrapper.vm as any
    const labelText = label.querySelector('.sapMLabelTextWrapper')!

    expect(api.getAccessKeysFocusTarget()).toBe(wrapper.get('input').element)
    api.onAccKeysHighlightStart()
    expect(labelText.classList.contains('sapUiAccKeysHighlighDom')).toBe(true)
    api.onAccKeysHighlightEnd()
    expect(labelText.classList.contains('sapUiAccKeysHighlighDom')).toBe(false)

    wrapper.unmount()
    label.remove()
  })

  it('maps SAP input types and native attributes to InputBase', async () => {
    const wrapper = mount(Ui5Input, {
      props: { type: 'Number', maxLength: 4, autocomplete: false, showValueStateMessage: false, modelValue: '12' },
    })
    const input = wrapper.get('input')

    expect(input.attributes('type')).toBe('number')
    expect(input.attributes('maxlength')).toBe('4')
    expect(input.attributes('autocomplete')).toBe('off')

    const api = wrapper.vm as any
    api.setType('Email')
    api.setMaxLength(8)
    await nextTick()
    const updatedInput = wrapper.get('input')

    expect(api.getType()).toBe('Email')
    expect(updatedInput.attributes('type')).toBe('email')
    expect(updatedInput.attributes('maxlength')).toBe('8')
  })

  it('matches the pinned sap.m.Input public metadata contract', () => {
    const propertyContract = Object.fromEntries(
      Object.entries(ui5InputMetadata.getProperties()).map(([name, property]) => [name, [property.type, property.defaultValue]]),
    )
    expect(propertyContract).toEqual({
      type: ['sap.m.InputType', 'Text'],
      maxLength: ['int', 0],
      dateFormat: ['string', 'YYYY-MM-dd'],
      showValueHelp: ['boolean', false],
      valueHelpIconSrc: ['sap.ui.core.URI', 'sap-icon://value-help'],
      showSuggestion: ['boolean', false],
      valueHelpOnly: ['boolean', false],
      filterSuggests: ['boolean', true],
      maxSuggestionWidth: ['sap.ui.core.CSSSize', null],
      startSuggestion: ['int', 1],
      showTableSuggestionValueHelp: ['boolean', true],
      description: ['string', null],
      descriptionAlign: ['sap.m.InputDescriptionAlign', 'Start'],
      fieldWidth: ['sap.ui.core.CSSSize', '50%'],
      valueLiveUpdate: ['boolean', false],
      selectedKey: ['string', ''],
      textFormatMode: ['sap.m.InputTextFormatMode', 'Value'],
      textFormatter: ['function', null],
      suggestionRowValidator: ['function', null],
      enableSuggestionsHighlighting: ['boolean', true],
      enableTableAutoPopinMode: ['boolean', false],
      autocomplete: ['boolean', true],
      showClearIcon: ['boolean', false],
    })

    expect(Object.fromEntries(
      Object.entries(ui5InputMetadata.getAggregations()).map(([name, aggregation]) => [name, [aggregation.type, aggregation.multiple, aggregation.bindable ?? false]]),
    )).toEqual({
      suggestionItems: ['sap.ui.core.Item', true, false],
      suggestionColumns: ['sap.m.Column', true, true],
      suggestionRows: ['sap.m.ITableItem', true, true],
    })
    expect(Object.fromEntries(
      Object.entries(ui5InputMetadata.getAssociations()).map(([name, association]) => [name, [association.type, association.multiple]]),
    )).toEqual({
      selectedItem: ['sap.ui.core.Item', false],
      selectedRow: ['sap.m.ColumnListItem', false],
    })
    expect(Object.fromEntries(
      Object.entries(ui5InputMetadata.getEvents()).map(([name, event]) => [name, [event.type, Object.fromEntries(Object.entries(event.parameters ?? {}).map(([parameter, metadata]) => [parameter, metadata.type]))]]),
    )).toEqual({
      liveChange: ['sap.m.Input.LiveChangeEvent', { value: 'string', escPressed: 'boolean', previousValue: 'string' }],
      valueHelpRequest: ['sap.m.Input.ValueHelpRequestEvent', { fromSuggestions: 'boolean', fromKeyboard: 'boolean' }],
      suggest: ['sap.m.Input.SuggestEvent', { suggestValue: 'string', suggestionColumns: 'sap.m.ListBase' }],
      suggestionItemSelected: ['sap.m.Input.SuggestionItemSelectedEvent', { selectedItem: 'sap.ui.core.Item', selectedRow: 'sap.m.ColumnListItem' }],
      submit: ['sap.m.Input.SubmitEvent', { value: 'string' }],
    })
    expect(ui5InputMetadata.getDefaultAggregationName()).toBe('suggestionItems')
  })

  it('routes inherited properties to InputBase and Input properties to sap.m.Input', async () => {
    const wrapper = mount(Ui5Input)
    const api = wrapper.vm as any

    api.setProperty('placeholder', 'Search')
    api.setProperty('selectedKey', 'P-100')
    await nextTick()

    expect(api.getProperty('placeholder')).toBe('Search')
    expect(wrapper.get('input').attributes('placeholder')).toBe('Search')
    expect(api.getProperty('selectedKey')).toBe('P-100')
    expect(api.getSelectedKey()).toBe('P-100')
  })

  it('routes the inherited Element prop alias through Input-specific accessors', () => {
    const item = { id: 'item-1', key: 'P-1', text: 'Phone' }
    const wrapper = mount(Ui5Input, { props: { suggestionItems: [item] } })
    const api = wrapper.vm as unknown as Ui5InputPublicApi

    expect(api.prop('selectedKey')).toBe('')
    expect(api.prop('selectedKey', 'P-1').getSelectedKey()).toBe('P-1')
    expect(api.getSelectedKey()).toBe('P-1')
    expect(api.getSelectedItem()).toBe('item-1')
    expect(api.prop('unknown')).toBeUndefined()
    wrapper.unmount()
  })

  it('keeps selected item and row associations independent like sap.m.Input', () => {
    const item = { id: 'item-1', key: 'P-1', text: 'Phone' }
    const row = { id: 'row-2', cells: [{ text: 'Phone' }] }
    const wrapper = mount(Ui5Input, { props: { suggestionItems: [item], suggestionRows: [row] } })
    const api = wrapper.vm as any

    api.setSelectedItem('item-1')
    expect(api.getSelectedItem()).toBe('item-1')
    expect(api.getAssociation('selectedItem')).toBe('item-1')
    api.setSelectedRow('row-2')

    expect(api.getSelectedItem()).toBe('item-1')
    expect(api.getAssociation('selectedItem')).toBe('item-1')
    expect(api.getSelectedRow()).toBe('row-2')
    expect(api.getAssociation('selectedRow')).toBe('row-2')

    api.setSelectedItem(null)
    expect(api.getSelectedItem()).toBeNull()
    expect(api.getSelectedRow()).toBe('row-2')

    api.setSelectedItem('item-1')
    api.setSelectedRow(null)
    expect(api.getSelectedItem()).toBe('item-1')
    expect(api.getSelectedRow()).toBeNull()
  })

  it('retains the selected item object when a row association is also set', () => {
    const item = { id: 'item-1', key: 'P-1', text: 'Phone' }
    const row = { id: 'row-2', cells: [{ text: 'Row phone' }] }
    const wrapper = mount(Ui5Input, { props: { suggestionItems: [item], suggestionRows: [row] } })
    const api = wrapper.vm as any

    api.setRowResultFunction(() => 'Row phone')
    api.setSelectedItem('item-1')
    api.setSelectedRow('row-2')
    api.setValue('Phone')

    expect(api.getSelectedItem()).toBe('item-1')
    expect(api.getSelectedRow()).toBe('row-2')
    wrapper.unmount()
  })

  it('matches SAP key lookup semantics for empty and duplicate suggestion keys', () => {
    const noKeyItem = { id: 'empty-key', text: 'No key' }
    const firstDuplicate = { id: 'duplicate-first', key: 'duplicate', text: 'First' }
    const secondDuplicate = { id: 'duplicate-second', key: 'duplicate', text: 'Second' }
    const wrapper = mount(Ui5Input, { props: { suggestionItems: [noKeyItem, firstDuplicate, secondDuplicate] } })
    const api = wrapper.vm as any

    expect(api.getSuggestionItemByKey('')).toMatchObject(noKeyItem)
    expect(api.getSuggestionItemByKey('duplicate')).toMatchObject(firstDuplicate)
    expect(api.getSuggestionItemByKey(undefined)).toBeUndefined()

    wrapper.unmount()
  })

  it('includes description in SemanticFormElement formatted value and observed properties', () => {
    const wrapper = mount(Ui5Input, { props: { value: '12', description: 'kg' } })
    const api = wrapper.vm as unknown as Ui5InputPublicApi

    expect(api.getFormFormattedValue()).toBe('12 kg')
    expect(api.getFormObservingProperties()).toEqual(['value', 'description'])
    api.setValue('')
    expect(api.getFormFormattedValue()).toBe('kg')
    api.setDescription(null)
    expect(api.getFormFormattedValue()).toBe('')
    wrapper.unmount()
  })

  it('supports generated suggestion item binding methods', () => {
    const wrapper = mount(Ui5Input)
    const api = wrapper.vm as unknown as Ui5InputPublicApi

    expect(api.bindSuggestionItems({ path: '/Products' }).getMetadata()).toBe(api.getMetadata())
    expect(api.getBindingInfo('suggestionItems')).toMatchObject({ path: '/Products' })
    expect(api.unbindSuggestionItems().getMetadata()).toBe(api.getMetadata())
    expect(api.getBindingInfo('suggestionItems')).toBeUndefined()
    wrapper.unmount()
  })

  it('selects the first item for a key and preserves an unmatched SAP selectedKey', async () => {
    const firstDuplicate = { id: 'duplicate-first', key: 'duplicate', text: 'First' }
    const secondDuplicate = { id: 'duplicate-second', key: 'duplicate', text: 'Second' }
    const wrapper = mount(Ui5Input, { props: { suggestionItems: [firstDuplicate, secondDuplicate] } })
    const api = wrapper.vm as any

    expect(api.setSelectedKey('duplicate').getMetadata()).toBe(api.getMetadata())
    await nextTick()
    expect(api.getSelectedItem()).toBe('duplicate-first')
    expect(api.getSelectedKey()).toBe('duplicate')
    expect(wrapper.get('input').element.value).toBe('First')

    api.setSelectedKey('unknown')
    await nextTick()
    expect(api.getSelectedItem()).toBeNull()
    expect(api.getSelectedKey()).toBe('unknown')
    expect(wrapper.get('input').element.value).toBe('')
    wrapper.unmount()
  })

  it('clears an unmatched selectedKey and stale selection associations when value changes', async () => {
    const wrapper = mount(Ui5Input, { props: { suggestionItems: [{ id: 'known', key: 'P-1', text: 'Phone' }] } })
    const api = wrapper.vm as any

    api.setSelectedKey('unknown')
    expect(api.getSelectedKey()).toBe('unknown')
    api.setAssociation('selectedItem', 'stale-item')
    api.setAssociation('selectedRow', 'stale-row')

    api.setValue('Typed value')
    await nextTick()

    expect(api.getSelectedKey()).toBe('')
    expect(wrapper.emitted('propertyChange')?.filter(([name]) => name === 'selectedKey').at(-1)).toEqual(['selectedKey', ''])
    expect(api.getSelectedItem()).toBeNull()
    expect(api.getSelectedRow()).toBeNull()
    expect(wrapper.get('input').element.value).toBe('Typed value')
    wrapper.unmount()
  })

  it('resolves a pending selectedKey as suggestion items arrive, are removed, and return', async () => {
    const item = { id: 'phone', key: 'P-1', text: 'Phone' }
    const wrapper = mount(Ui5Input, { props: { selectedKey: 'P-1', suggestionItems: [] } })
    const api = wrapper.vm as any

    expect(wrapper.get('input').element.value).toBe('')
    api.addSuggestionItem(item)
    await nextTick()
    expect(api.getSelectedItem()).toBe('phone')
    expect(wrapper.get('input').element.value).toBe('Phone')

    api.removeAllSuggestionItems()
    await nextTick()
    expect(api.getSelectedKey()).toBe('P-1')
    expect(wrapper.get('input').element.value).toBe('')

    api.addSuggestionItem(item)
    await nextTick()
    expect(api.getSelectedItem()).toBe('phone')
    expect(wrapper.get('input').element.value).toBe('Phone')
    wrapper.unmount()
  })

  it('resolves and refreshes a pending selectedKey through a JSON suggestion binding', async () => {
    const model = new JsonModel({ Products: [{ id: 'p1', key: 'P-1', text: 'Phone' }] })
    const wrapper = mount(Ui5Input, { props: { selectedKey: 'P-1' } })
    const api = wrapper.vm as any

    api.setModel(model)
    api.bindAggregation('suggestionItems', { path: '/Products' })
    await nextTick()
    expect(api.getSelectedItem()).toBe('p1')
    expect(wrapper.get('input').element.value).toBe('Phone')

    model.setProperty('/Products/0/text', 'Updated Phone')
    await nextTick()
    expect(wrapper.get('input').element.value).toBe('Updated Phone')

    api.unbindAggregation('suggestionItems')
    await nextTick()
    expect(api.getSelectedKey()).toBe('P-1')
    expect(wrapper.get('input').element.value).toBe('')

    await wrapper.setProps({ suggestionItems: [{ id: 'p1', key: 'P-1', text: 'Phone' }] })
    expect(api.getSelectedItem()).toBe('p1')
    expect(wrapper.get('input').element.value).toBe('Phone')
    wrapper.unmount()
  })

  it('inserts, removes, and destroys suggestion items with SAP aggregation semantics', () => {
    const first = { id: 'first', key: '1', text: 'First' }
    const second = { id: 'second', key: '2', text: 'Second' }
    const inserted = { id: 'inserted', key: '3', text: 'Inserted' }
    const destroy = vi.fn()
    const destroyable = { id: 'destroyable', key: '4', text: 'Destroy me', destroy }
    const wrapper = mount(Ui5Input, { props: { suggestionItems: [first, second] } })
    const api = wrapper.vm as any

    expect(api.insertSuggestionItem(inserted, 1).getMetadata()).toBe(api.getMetadata())
    expect(api.getSuggestionItems().map((item: { id: string }) => item.id)).toEqual(['first', 'inserted', 'second'])
    expect(api.removeAllSuggestionItems().map((item: { id: string }) => item.id)).toEqual(['first', 'inserted', 'second'])
    expect(api.getSuggestionItems()).toEqual([])

    api.addSuggestionItem(destroyable)
    expect(api.destroySuggestionItems().getMetadata()).toBe(api.getMetadata())
    expect(destroy).toHaveBeenCalledOnce()
    expect(api.getSuggestionItems()).toEqual([])
    wrapper.unmount()
  })

  it('validates generic aggregation cardinality and ignores empty suggestion additions', () => {
    const item = { id: 'first', key: '1', text: 'First' }
    const wrapper = mount(Ui5Input, { props: { suggestionItems: [item] } })
    const api = wrapper.vm as any

    expect(() => api.setAggregation('suggestionItems', [])).toThrow(`Aggregation 'suggestionItems' of Element sap.m.Input#${api.getId()} used with wrong cardinality (declared as 0..n)`)
    expect(api.addSuggestionItem(null).getMetadata()).toBe(api.getMetadata())
    expect(api.insertSuggestionItem(null, 0).getMetadata()).toBe(api.getMetadata())
    expect(api.addAggregation('suggestionItems', null).getMetadata()).toBe(api.getMetadata())
    expect(api.insertAggregation('suggestionItems', null, 0).getMetadata()).toBe(api.getMetadata())
    expect(api.getSuggestionItems()).toEqual([item])

    wrapper.unmount()
  })

  it('returns defensive suggestion aggregation copies and null for a missing item', () => {
    const first = { id: 'first', key: '1', text: 'First' }
    const second = { id: 'second', key: '2', text: 'Second' }
    const wrapper = mount(Ui5Input, { props: { suggestionItems: [first, second] } })
    const api = wrapper.vm as any

    api.getSuggestionItems().pop()
    expect(api.getSuggestionItems()).toEqual([first, second])
    expect(api.removeSuggestionItem('missing')).toBeNull()
    expect(api.removeAggregation('suggestionItems', 'missing')).toBeNull()
    const secondFromApi = api.getSuggestionItems()[1]
    expect(api.removeSuggestionItem('second')).toBe(secondFromApi)

    const apiItems = api.getSuggestionItems()
    apiItems.pop()
    expect(api.getSuggestionItems()).toEqual([first])

    wrapper.unmount()
  })

  it('preserves current suggestion selections when SAP receives an unknown item or row ID', async () => {
    const item = { id: 'item-1', key: 'P-1', text: 'Phone' }
    const row = { id: 'row-2', cells: [{ text: 'Row phone' }] }
    const wrapper = mount(Ui5Input, {
      props: {
        suggestionItems: [item],
        suggestionColumns: [{ label: 'Product', property: 'Name' }],
        suggestionRows: [row],
      },
    })
    const api = wrapper.vm as any

    api.setSelectedItem('item-1')
    await nextTick()
    api.setSelectedItem('missing-item')
    await nextTick()
    expect(api.getSelectedItem()).toBe('item-1')
    expect(wrapper.get('input').element.value).toBe('Phone')

    api.setSelectedItem(null)
    await nextTick()
    expect(api.getSelectedItem()).toBeNull()
    expect(wrapper.get('input').element.value).toBe('')

    api.setSelectedRow('row-2')
    await nextTick()
    api.setSelectedRow('missing-row')
    await nextTick()
    expect(api.getSelectedRow()).toBe('row-2')
    api.setSelectedRow(null)
    expect(api.getSelectedRow()).toBeNull()

    wrapper.unmount()
  })

  it('keeps generic association writes separate from selection convenience methods', async () => {
    const item = { id: 'item-1', key: 'P-1', text: 'Phone' }
    const row = { id: 'row-2', cells: [{ text: 'Row phone' }] }
    const wrapper = mount(Ui5Input, {
      props: {
        suggestionItems: [item],
        suggestionColumns: [{ label: 'Product', property: 'Name' }],
        suggestionRows: [row],
      },
    })
    const api = wrapper.vm as any

    api.setValue('Manual text')
    await nextTick()
    const associationChain = api.setAssociation('selectedItem', 'item-1')
    expect(associationChain.getMetadata()).toBe(api.getMetadata())
    expect(api.getAssociation('selectedItem')).toBe('item-1')
    expect(api.getSelectedKey()).toBe('')
    expect(wrapper.get('input').element.value).toBe('Manual text')

    api.setAssociation('selectedRow', 'row-2')
    expect(api.getAssociation('selectedItem')).toBe('item-1')
    expect(api.getAssociation('selectedRow')).toBe('row-2')
    expect(wrapper.get('input').element.value).toBe('Manual text')

    wrapper.unmount()
  })

  it('validates enum and scalar values before changing the managed property', () => {
    const wrapper = mount(Ui5Input)
    const api = wrapper.vm as any

    expect(() => api.setType('Textarea')).toThrow('Invalid sap.m.InputType')
    expect(() => api.setMaxLength(1.5)).toThrow('must be an integer')
    expect(api.getType()).toBe('Text')
    expect(api.getMaxLength()).toBe(0)
    expect(Number.isNaN(api.setMaxLength(Number.NaN).getMaxLength())).toBe(true)
    expect(api.setMaxLength(null).getMaxLength()).toBe(0)
  })

  it('validates URI-typed properties like the pinned ManagedObject type', () => {
    const wrapper = mount(Ui5Input, { props: { id: 'input-uri-validation' } })
    const api = wrapper.vm as any

    expect(api.toString()).toBe('Element sap.m.Input#input-uri-validation')
    expect(api.setProperty('valueHelpIconSrc', 'https://example.com/help').getValueHelpIconSrc()).toBe('https://example.com/help')
    expect(() => api.setProperty('valueHelpIconSrc', 42)).toThrow('"42" is of type number, expected sap.ui.core.URI for property "valueHelpIconSrc" of Element sap.m.Input#input-uri-validation')
    expect(() => api.setProperty('valueHelpIconSrc', 'https://example.com/#first\nsecond')).toThrow('expected sap.ui.core.URI for property "valueHelpIconSrc"')
    expect(api.getValueHelpIconSrc()).toBe('https://example.com/help')
    wrapper.unmount()
  })

  it('emits Input liveChange payloads alongside the Vue input event', async () => {
    const wrapper = mount(Ui5Input)
    const api = wrapper.vm as any
    const ui5LiveChange = vi.fn()
    api.attachLiveChange(ui5LiveChange)

    await wrapper.get('input').setValue('typed')

    expect(wrapper.emitted('liveChange')?.at(-1)?.[0]).toEqual({ value: 'typed', previousValue: '' })
    expect(wrapper.emitted('input')?.at(-1)?.[0]).toBe('typed')
    expect(ui5LiveChange).toHaveBeenCalledOnce()
    expect(ui5LiveChange.mock.calls[0]?.[0].getParameter('value')).toBe('typed')
    expect(ui5LiveChange.mock.calls[0]?.[0].getSource().getId()).toBe(api.getId())
    api.detachLiveChange(ui5LiveChange)
  })

  it('defers managed value updates unless valueLiveUpdate is enabled', async () => {
    const deferred = mount(Ui5Input, { props: { modelValue: 'before' } })
    const deferredApi = deferred.vm as any
    const deferredInput = deferred.get('input')

    ;(deferredInput.element as HTMLInputElement).value = 'typed'
    await deferredInput.trigger('input')
    expect(deferredApi.getValue()).toBe('typed')
    expect(deferredApi.getProperty('value')).toBe('before')
    expect(deferred.emitted('update:modelValue')).toBeUndefined()
    expect(deferred.emitted('update:value')).toBeUndefined()
    expect(deferred.emitted('liveChange')?.at(-1)?.[0]).toMatchObject({ value: 'typed' })

    await deferredInput.trigger('keydown', { key: 'Escape' })
    expect((deferredInput.element as HTMLInputElement).value).toBe('before')
    expect(deferredApi.getProperty('value')).toBe('before')
    expect(deferred.emitted('update:modelValue')).toBeUndefined()
    expect(deferred.emitted('update:value')).toBeUndefined()

    ;(deferredInput.element as HTMLInputElement).value = 'typed'
    await deferredInput.trigger('input')
    await deferredInput.trigger('change')
    expect(deferredApi.getProperty('value')).toBe('typed')
    expect(deferred.emitted('update:modelValue')?.at(-1)).toEqual(['typed'])
    expect(deferred.emitted('update:value')?.at(-1)).toEqual(['typed'])
    deferred.unmount()

    const live = mount(Ui5Input, { props: { modelValue: 'before', valueLiveUpdate: true } })
    const liveApi = live.vm as any
    const liveInput = live.get('input')
    ;(liveInput.element as HTMLInputElement).value = 'typed'
    await liveInput.trigger('input')
    expect(liveApi.getProperty('value')).toBe('typed')
    expect(live.emitted('update:modelValue')?.at(-1)).toEqual(['typed'])
    expect(live.emitted('update:value')?.at(-1)).toEqual(['typed'])

    await liveInput.trigger('keydown', { key: 'Escape' })
    expect((liveInput.element as HTMLInputElement).value).toBe('before')
    expect(liveApi.getProperty('value')).toBe('before')
    expect(live.emitted('update:value')?.at(-1)).toEqual(['before'])
    live.unmount()
  })

  it('does not commit or fire liveChange for invalid-marked native input', async () => {
    const wrapper = mount(Ui5Input, { props: { modelValue: 'before', valueLiveUpdate: true } })
    const api = wrapper.vm as any
    const input = wrapper.get('input')
    const element = input.element as HTMLInputElement
    element.value = 'invalid draft'
    const event = Object.assign(new Event('input', { bubbles: true }), { _sapui_invalid: true })

    element.dispatchEvent(event)
    await nextTick()

    expect(api.getProperty('value')).toBe('before')
    expect(api.getDOMValue()).toBe('invalid draft')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('update:value')).toBeUndefined()
    expect(wrapper.emitted('input')).toEqual([['invalid draft', event]])
    expect(wrapper.emitted('liveChange')).toBeUndefined()
    wrapper.unmount()
  })

  it('navigates suggestions with Home/End and ten-item page jumps, clamping at boundaries', async () => {
    const items = Array.from({ length: 15 }, (_, index) => ({ id: `nav-${index}`, key: String(index), text: `Option ${index}` }))
    const wrapper = mount(Ui5Input, { attachTo: document.body, props: { showSuggestion: true, suggestionItems: items } })
    const api = wrapper.vm as unknown as Ui5InputPublicApi
    try {
      api.showItems()
      await nextTick()
      await nextTick()
      const input = wrapper.get('input')
      for (const [key, expected] of [['PageDown', 9], ['PageDown', 14], ['ArrowDown', 14], ['PageUp', 4], ['Home', 0], ['ArrowUp', -1], ['End', 14]] as const) {
        await input.trigger('keydown', { key })
        expect(input.element.value).toBe(expected < 0 ? '' : `Option ${expected}`)
        const selected = document.querySelector('.ui5-input-suggestions [aria-selected="true"]')
        expect(selected?.getAttribute('data-ui5-suggestion-index') ?? null).toBe(expected < 0 ? null : String(expected))
        expect(document.activeElement).toBe(input.element)
        expect(input.attributes('aria-activedescendant') ?? null).toBe(selected?.id ?? null)
        expect(wrapper.classes().includes('sapMFocus')).toBe(expected < 0)
        if (selected)
          expect(selected.classList.contains('sapMLIBFocused')).toBe(true)
      }
      expect(wrapper.emitted('suggestionItemSelected')).toBeUndefined()
      await input.trigger('keydown', { key: 'Enter' })
      expect(api.getSelectedKey()).toBe('14')
    }
    finally {
      wrapper.unmount()
    }
  })

  it('preserves simple-suggestion highlighting while keyboard selection updates the DOM value', async () => {
    const wrapper = mount(Ui5Input, { attachTo: document.body, props: {
      modelValue: 'Notebook',
      showSuggestion: true,
      suggestionItems: [{ text: 'Notebook 15' }, { text: 'Notebook 17' }],
    } })
    try {
      ;(wrapper.vm as unknown as Ui5InputPublicApi).showItems()
      await nextTick()
      await nextTick()
      await wrapper.get('input').trigger('keydown', { key: 'ArrowDown' })
      await wrapper.get('input').trigger('keyup', { key: 'ArrowDown' })
      expect(wrapper.get('input').element.value).toBe('Notebook 15')
      expect(Array.from(document.querySelectorAll('.ui5-input-suggestions .sapMInputHighlight'), node => node.textContent)).toEqual(['Notebook', 'Notebook'])
    }
    finally {
      wrapper.unmount()
    }
  })

  it('keeps keyboard selection separate from the typed query used to highlight tabular suggestions', async () => {
    const wrapper = mount(Ui5Input, { attachTo: document.body, props: {
      modelValue: 'Notebook',
      showSuggestion: true,
      suggestionColumns: [{ label: 'Product' }],
      suggestionRows: [{ id: 'row-notebook', cells: [{ text: 'Notebook Basic 15' }] }],
    } })
    try {
      ;(wrapper.vm as unknown as Ui5InputPublicApi).showItems()
      await nextTick()
      await nextTick()
      await wrapper.get('input').trigger('keydown', { key: 'ArrowDown' })
      expect(wrapper.get('input').element.value).toBe('Notebook Basic 15')
      expect(document.querySelector('.ui5-input-suggestions .sapMInputHighlight')).toBeNull()
    }
    finally {
      wrapper.unmount()
    }
  })

  it('focuses its input when opening suggestions and honors enabled/editable API setters', async () => {
    const wrapper = mount(Ui5Input, { attachTo: document.body, props: { showSuggestion: true, showValueHelp: true, suggestionItems: [{ text: 'Notebook' }] } })
    const api = wrapper.vm as unknown as Ui5InputPublicApi
    try {
      api.showItems()
      await nextTick()
      await nextTick()
      expect(document.activeElement).toBe(wrapper.get('input').element)
      api.closeSuggestions()
      api.setEnabled(false)
      api.showItems()
      await wrapper.get('input').trigger('keydown', { key: 'F4' })
      expect(api._getIsSuggestionPopupOpen()).toBe(false)
      expect(wrapper.emitted('valueHelpRequest')).toBeUndefined()
      api.setEnabled(true)
      api.setEditable(false)
      api.showItems()
      await wrapper.get('input').trigger('keydown', { key: 'ArrowDown', altKey: true })
      expect(api._getIsSuggestionPopupOpen()).toBe(false)
      expect(wrapper.emitted('valueHelpRequest')).toBeUndefined()
    }
    finally {
      wrapper.unmount()
    }
  })

  it.each([
    ['F4', {}],
    ['ArrowDown', { altKey: true }],
    ['ArrowUp', { altKey: true }],
  ])('requests value help for the SAP %s shortcut before suggestion navigation', async (key, modifiers) => {
    const parent = vi.fn()
    const wrapper = mount(Ui5Input, { attachTo: document.body, props: {
      showValueHelp: true,
      showSuggestion: true,
      modelValue: 'Notebook',
      suggestionItems: [{ key: 'first', text: 'Notebook' }],
    } })
    const host = wrapper.element.parentElement!
    host.addEventListener('keydown', parent)
    try {
      const event = new KeyboardEvent('keydown', { key, ...modifiers, bubbles: true, cancelable: true })
      wrapper.get('input').element.dispatchEvent(event)
      await nextTick()
      expect(wrapper.emitted('valueHelpRequest')?.at(-1)?.[0]).toMatchObject({ fromKeyboard: true, fromSuggestions: false, _userInputValue: 'Notebook' })
      expect((wrapper.vm as unknown as Ui5InputPublicApi)._getIsSuggestionPopupOpen()).toBe(false)
      expect(event.defaultPrevented).toBe(true)
      expect(parent).not.toHaveBeenCalled()
    }
    finally {
      host.removeEventListener('keydown', parent)
      wrapper.unmount()
    }
  })

  it.each([
    { showValueHelp: false },
    { showValueHelp: true, enabled: false },
    { showValueHelp: true, editable: false },
  ])('preserves value-help shortcut guards for %o', async (props) => {
    const wrapper = mount(Ui5Input, { props: { ...props, showSuggestion: true, suggestionItems: [{ text: 'Notebook' }] } })
    for (const key of ['F4', 'ArrowDown', 'ArrowUp']) {
      const event = new KeyboardEvent('keydown', { key, altKey: key !== 'F4', bubbles: true, cancelable: true })
      wrapper.get('input').element.dispatchEvent(event)
      await nextTick()
      expect(event.defaultPrevented).toBe(false)
    }
    expect(wrapper.emitted('valueHelpRequest')).toBeUndefined()
    expect((wrapper.vm as unknown as Ui5InputPublicApi)._getIsSuggestionPopupOpen()).toBe(false)
    wrapper.unmount()
  })

  it('does not treat modified F4 or Ctrl/Shift arrow shortcuts as value help or suggestion navigation', async () => {
    const wrapper = mount(Ui5Input, { props: { showValueHelp: true, showSuggestion: true, suggestionItems: [{ text: 'Notebook' }] } })
    for (const [key, modifiers] of [
      ['F4', { altKey: true }],
      ['F4', { ctrlKey: true }],
      ['F4', { shiftKey: true }],
      ['ArrowDown', { ctrlKey: true }],
      ['ArrowUp', { shiftKey: true }],
      ['ArrowDown', { altKey: true, shiftKey: true }],
    ] as const) {
      await wrapper.get('input').trigger('keydown', { key, ...modifiers })
    }
    expect(wrapper.emitted('valueHelpRequest')).toBeUndefined()
    expect((wrapper.vm as unknown as Ui5InputPublicApi)._getIsSuggestionPopupOpen()).toBe(false)
    wrapper.unmount()
  })

  it('forwards the inherited Escape liveChange payload with escPressed', async () => {
    const wrapper = mount(Ui5Input, { props: { modelValue: 'Committed' } })
    const input = wrapper.get('input')

    await input.trigger('focus')
    ;(input.element as HTMLInputElement).value = 'Uncommitted'
    await input.trigger('input')
    await input.trigger('keydown', { key: 'Escape' })

    expect(wrapper.emitted('liveChange')?.at(-1)?.[0]).toEqual({
      value: 'Committed',
      escPressed: true,
      previousValue: 'Uncommitted',
    })
    wrapper.unmount()
  })

  it('supports suggestion aggregation methods, filtering, and list selection', async () => {
    const items = [
      { id: 'phone', key: 'P-1', text: 'Alpha Phone' },
      { id: 'laptop', key: 'L-1', text: 'Beta Laptop' },
    ]
    const wrapper = mount(Ui5Input, { props: { suggestionItems: items } })
    const api = wrapper.vm as any

    expect(api.getSuggestionItems()).toEqual(items)
    expect(api.getSuggestionItemByKey('L-1')).toEqual(items[1])
    const chain = api.addSuggestionItem({ id: 'tablet', key: 'T-1', text: 'Gamma Tablet' })
    expect(chain.getMetadata()).toBe(api.getMetadata())
    expect(api.indexOfSuggestionItem(items[0])).toBe(0)
    expect(api.removeSuggestionItem(2)).toMatchObject({ key: 'T-1' })

    api.showItems((value: string, item: { text: string }) => item.text.toLowerCase().includes(value.toLowerCase()) || value === '')
    await nextTick()
    expect(document.body.querySelectorAll('[role="option"]')).toHaveLength(2)
    document.body.querySelector<HTMLElement>('[role="option"]')!.click()
    await nextTick()

    expect(api.getSelectedItem()).toBe('phone')
    expect(api.getSelectedKey()).toBe('P-1')
    expect(wrapper.get('input').element.value).toBe('Alpha Phone')
    expect(wrapper.emitted('suggestionItemSelected')?.at(-1)?.[0]).toEqual({ selectedItem: items[0] })
    expect(document.body.querySelector('[role="listbox"]')).toBeNull()
  })

  it('highlights matching suggestion words and safely escapes item text', async () => {
    const wrapper = mount(Ui5Input, {
      props: {
        showSuggestion: true,
        suggestionItems: [{ id: 'item-alpha', key: 'A-1', text: 'Blue Alpha <script>alert(1)</script>', additionalText: 'Acme products' }],
      },
    })
    const api = wrapper.vm as any
    await wrapper.get('input').setValue('A')
    api.showItems()
    await nextTick()

    const option = document.body.querySelector('[role="option"]')!
    const highlights = option.querySelectorAll('.sapMInputHighlight')
    expect([...highlights].map(node => node.textContent)).toEqual(['A', 'a', 'a', 'A'])
    expect(option.querySelector('script, img')).toBeNull()
    expect(option.textContent).toContain('Blue Alpha <script>alert(1)</script>')

    api.setEnableSuggestionsHighlighting(false)
    await nextTick()
    expect(option.querySelector('.sapMInputHighlight')).toBeNull()
    wrapper.unmount()
  })

  it('highlights every case-insensitive substring match in suggestion text', async () => {
    const wrapper = mount(Ui5Input, {
      props: {
        showSuggestion: true,
        suggestionItems: [{ id: 'item-repeated-match', key: 'repeated', text: 'Notebook Bob' }],
      },
    })
    const api = wrapper.vm as any
    await wrapper.get('input').setValue('o')
    api.showItems()
    await nextTick()

    const option = document.body.querySelector('[role="option"]')!
    expect([...option.querySelectorAll('.sapMInputHighlight')].map(node => node.textContent)).toEqual(['o', 'o', 'o', 'o'])
    expect(option.textContent).toBe('Notebook Bob')
    wrapper.unmount()
  })

  it('highlights matching words in tabular suggestion cells', async () => {
    const wrapper = mount(Ui5Input, {
      props: {
        showSuggestion: true,
        suggestionColumns: [{ label: 'Product', property: 'name' }],
        suggestionRows: [{ id: 'row-phone', name: 'Blue Phone' }],
      },
    })
    const api = wrapper.vm as any
    await wrapper.get('input').setValue('P')
    api.showItems()
    await nextTick()

    const cell = document.body.querySelector('[role="row"] .sapMText')!
    expect(cell.textContent).toBe('Blue Phone')
    expect(cell.querySelector('.sapMInputHighlight')?.textContent).toBe('P')
    wrapper.unmount()
  })

  it('skips suggestion highlighting beyond SAPUI5\'s 200 rendered text-node threshold', async () => {
    const wrapper = mount(Ui5Input, {
      props: {
        showSuggestion: true,
        suggestionItems: Array.from({ length: 201 }, (_, index) => ({ id: `item-${index}`, key: `${index}`, text: `Alpha ${index}` })),
      },
    })
    const api = wrapper.vm as any
    await wrapper.get('input').setValue('A')
    api.showItems()
    await nextTick()

    expect(document.body.querySelectorAll('[role="option"]')).toHaveLength(201)
    expect(document.body.querySelector('.sapMInputHighlight')).toBeNull()
    wrapper.unmount()
  })

  it('exposes SAP suggestion refresh and pending-suggest methods', async () => {
    vi.useFakeTimers()
    try {
      const wrapper = mount(Ui5Input, {
        props: {
          showSuggestion: true,
          suggestionItems: [{ id: 'phone', key: 'P-1', text: 'Alpha Phone' }],
        },
      })
      const api = wrapper.vm as any

      expect(api.updateSuggestionItems().getMetadata()).toBe(api.getMetadata())
      expect(api.updateSuggestionRows().getMetadata()).toBe(api.getMetadata())
      await wrapper.get('input').setValue('A')
      api.cancelPendingSuggest()
      await vi.advanceTimersByTimeAsync(350)

      expect(wrapper.emitted('suggest')).toBeUndefined()
      wrapper.unmount()
    }
    finally {
      vi.useRealTimers()
    }
  })

  it('applies and resets the public suggestion filter function', async () => {
    vi.useFakeTimers()
    let wrapper: ReturnType<typeof mount> | undefined
    try {
      wrapper = mount(Ui5Input, {
        props: {
          showSuggestion: true,
          suggestionItems: [
            { id: 'phone', key: 'P-1', text: 'Alpha Phone' },
            { id: 'tablet', key: 'T-1', text: 'Beta Tablet' },
          ],
        },
      })
      const api = wrapper.vm as any
      const input = wrapper.get('input')

      expect(api.setFilterFunction((_value: string, item: { text: string }) => item.text.startsWith('Alpha')).getMetadata()).toBe(api.getMetadata())
      await input.setValue('B')
      await vi.advanceTimersByTimeAsync(350)
      expect([...document.body.querySelectorAll('[role="option"]')].map(item => item.textContent?.trim())).toEqual(['Alpha Phone'])

      api.closeSuggestions()
      api.setFilterFunction(null)
      await input.setValue('')
      await input.setValue('B')
      await vi.advanceTimersByTimeAsync(350)
      expect([...document.body.querySelectorAll('[role="option"]')].map(item => item.textContent?.trim())).toEqual(['Beta Tablet'])
    }
    finally {
      wrapper?.unmount()
      vi.useRealTimers()
    }
  })

  it('uses temporary showItems filters and treats falsy filters as show all', async () => {
    const wrapper = mount(Ui5Input, {
      props: {
        suggestionItems: [
          { id: 'alpha', key: 'A', text: 'Alpha Phone' },
          { id: 'beta', key: 'B', text: 'Beta Tablet' },
        ],
      },
    })
    const api = wrapper.vm as any

    api.setFilterFunction((_value: string, item: { text: string }) => item.text.startsWith('Beta'))
    api.showItems(false)
    await nextTick()
    expect([...document.body.querySelectorAll('[role="option"]')].map(item => item.textContent?.trim())).toEqual(['Alpha Phone', 'Beta Tablet'])

    api.closeSuggestions()
    expect(() => api.showItems({ invalid: true })).toThrow(TypeError)
    wrapper.unmount()
  })

  it('forwards public Input event handlers through the Vue control behavior', async () => {
    const wrapper = mount(Ui5Input, {
      props: {
        showSuggestion: true,
        suggestionItems: [{ id: 'phone', key: 'P-1', text: 'Alpha Phone' }],
      },
    })
    const api = wrapper.vm as any
    const input = wrapper.get('input')

    api.showItems()
    await nextTick()
    await nextTick()
    expect(document.body.querySelector('[role="listbox"]')).not.toBeNull()

    api.onsapescape()
    await nextTick()
    await nextTick()
    expect(document.body.querySelector('[role="listbox"]')).toBeNull()

    input.element.value = 'typed by API'
    const inputEvent = new Event('input')
    Object.defineProperty(inputEvent, 'target', { value: input.element })
    api.oninput(inputEvent)
    expect(api.getValue()).toBe('typed by API')
    expect(wrapper.emitted('liveChange')?.at(-1)?.[0]).toMatchObject({ value: 'typed by API' })

    api.onfocusin(new FocusEvent('focus'))
    await nextTick()
    expect(wrapper.classes()).toContain('sapMInputFocused')
    expect(wrapper.emitted('focus')).toHaveLength(1)

    api.showItems()
    await nextTick()
    const mouseEvent = new MouseEvent('mousedown', { bubbles: true })
    const stopPropagation = vi.spyOn(mouseEvent, 'stopPropagation')
    api.onmousedown(mouseEvent)
    expect(stopPropagation).toHaveBeenCalledOnce()

    wrapper.unmount()
  })

  it('uses the pinned List and Table renderer containers for suggestions', async () => {
    const listWrapper = mount(Ui5Input, {
      props: {
        showSuggestion: true,
        suggestionItems: [{ id: 'phone', key: 'P-1', text: 'Alpha Phone' }],
      },
    })
    ;(listWrapper.vm as any).showItems()
    await nextTick()
    await nextTick()

    const listbox = document.body.querySelector('[role="listbox"]')
    expect(listbox?.parentElement?.classList.contains('sapMList')).toBe(true)
    listWrapper.unmount()

    const tableWrapper = mount(Ui5Input, {
      props: {
        showSuggestion: true,
        suggestionColumns: [{ id: 'name', label: 'Product', property: 'Name' }],
        suggestionRows: [{ id: 'phone', cells: [{ text: 'Alpha Phone' }] }],
      },
    })
    ;(tableWrapper.vm as any).showItems()
    await nextTick()
    await nextTick()

    const table = document.body.querySelector('.sapMSuggestionsPopover table.sapMListTbl')
    expect(table?.parentElement?.classList.contains('sapMList')).toBe(true)
    expect(table?.parentElement?.classList.contains('sapMListTblCnt')).toBe(true)
    tableWrapper.unmount()
  })

  it('commits values through the public change, Enter, and focus-leave handlers', async () => {
    const wrapper = mount(Ui5Input)
    const api = wrapper.vm as any
    const input = wrapper.get('input')
    const ui5Submit = vi.fn()
    api.attachSubmit(ui5Submit)

    input.element.value = 'changed'
    const changeEvent = new Event('change')
    Object.defineProperty(changeEvent, 'target', { value: input.element })
    api.onchange(changeEvent)
    expect(wrapper.emitted('change')?.at(-1)?.[0]).toBe('changed')

    await input.setValue('submitted')
    api.onsapenter()
    expect(wrapper.emitted('submit')?.at(-1)?.[0]).toEqual({ value: 'submitted' })
    expect(ui5Submit).toHaveBeenCalledOnce()
    expect(ui5Submit.mock.calls[0]?.[0].getParameter('value')).toBe('submitted')
    api.detachSubmit(ui5Submit)

    await input.setValue('committed on leave')
    api.onsapfocusleave(new FocusEvent('focusout', { relatedTarget: document.body }))
    expect(wrapper.emitted('change')?.at(-1)?.[0]).toBe('committed on leave')

    wrapper.unmount()
  })

  it('commits native Enter before submit and applies Input submit guards', async () => {
    const wrapper = mount(Ui5Input)
    const input = wrapper.get('input')
    input.element.value = 'native Enter value'
    await input.trigger('keydown', { key: 'Enter' })

    expect(wrapper.emitted('change')?.at(-1)?.[0]).toBe('native Enter value')
    expect(wrapper.emitted('submit')?.at(-1)?.[0]).toEqual({ value: 'native Enter value' })
    wrapper.unmount()

    const readOnly = mount(Ui5Input, { props: { editable: false } })
    await readOnly.get('input').trigger('keydown', { key: 'Enter' })
    expect(readOnly.emitted('submit')).toBeUndefined()
    readOnly.unmount()

    const valueHelpOnly = mount(Ui5Input, { props: { showValueHelp: true, valueHelpOnly: true } })
    await valueHelpOnly.get('input').trigger('keydown', { key: 'Enter' })
    expect(valueHelpOnly.emitted('submit')).toBeUndefined()
    valueHelpOnly.unmount()
  })

  it('leaves suggestion navigation and commit keys to active IME composition', async () => {
    const wrapper = mount(Ui5Input, {
      attachTo: document.body,
      props: {
        id: 'ime-suggestions',
        showSuggestion: true,
        suggestionItems: [{ id: 'phone', key: 'P-1', text: 'Alpha Phone' }],
      },
    })
    const api = wrapper.vm as any
    const input = wrapper.get('input').element
    const dispatchComposingKey = (key: string) => {
      const event = new KeyboardEvent('keydown', { key, isComposing: true, bubbles: true, cancelable: true })
      input.dispatchEvent(event)
      return event
    }

    const closedArrow = dispatchComposingKey('ArrowDown')
    expect(closedArrow.defaultPrevented).toBe(false)
    expect(input.getAttribute('aria-expanded')).toBe('false')

    api.showItems()
    await nextTick()
    await nextTick()
    expect(input.getAttribute('aria-expanded')).toBe('true')

    for (const key of ['ArrowDown', 'ArrowUp', 'Enter']) {
      const event = dispatchComposingKey(key)
      expect(event.defaultPrevented).toBe(false)
      expect(input.getAttribute('aria-expanded')).toBe('true')
      expect(input.getAttribute('aria-activedescendant')).toBeNull()
    }
    expect(wrapper.emitted('suggestionItemSelected')).toBeUndefined()

    wrapper.unmount()
  })

  it('runs type ahead after IME composition ends', async () => {
    const wrapper = mount(Ui5Input, {
      attachTo: document.body,
      props: {
        id: 'ime-typeahead',
        showSuggestion: true,
        suggestionItems: [{ id: 'alpha', key: 'A', text: 'Alpha' }],
      },
    })
    const input = wrapper.get('input').element as HTMLInputElement
    input.focus()
    await wrapper.get('input').trigger('keydown', { key: 'a' })
    input.dispatchEvent(new Event('compositionstart', { bubbles: true }))
    input.value = 'a'
    input.setSelectionRange(1, 1)
    expect(input.value).toBe('a')
    input.dispatchEvent(new Event('compositionend', { bubbles: true }))

    expect(input.value).toBe('alpha')
    expect(input.selectionStart).toBe(1)
    expect(input.selectionEnd).toBe(5)

    wrapper.unmount()
  })

  it('routes the public tap handler to value-help requests', () => {
    const wrapper = mount(Ui5Input, { props: { showValueHelp: true, valueHelpOnly: true } })
    const api = wrapper.vm as any

    api.ontap()

    expect(wrapper.emitted('valueHelpRequest')?.at(-1)?.[0]).toMatchObject({ fromSuggestions: false, fromKeyboard: false })
    wrapper.unmount()
  })

  it('uses the public tap event target when opening mobile suggestions', async () => {
    const properties = ['userAgent', 'platform', 'maxTouchPoints'] as const
    const descriptors = new Map(properties.map(property => [property, Object.getOwnPropertyDescriptor(navigator, property)]))
    let wrapper: ReturnType<typeof mount> | undefined
    const valueHelpTarget = document.createElement('button')
    valueHelpTarget.id = 'mobile-value-help-tap-vhi'
    document.body.append(valueHelpTarget)

    try {
      Object.defineProperty(navigator, 'userAgent', { configurable: true, value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148 Safari/604.1' })
      Object.defineProperty(navigator, 'platform', { configurable: true, value: 'iPhone' })
      Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, value: 5 })
      wrapper = mount(Ui5Input, {
        attachTo: document.body,
        props: {
          id: 'mobile-value-help-tap',
          showSuggestion: true,
          showValueHelp: true,
          suggestionItems: [{ key: 'alpha', text: 'Alpha' }],
        },
      })

      const api = wrapper.vm as unknown as Ui5InputPublicApi
      expect(api.isMobileDevice()).toBe(true)
      expect(wrapper.get('input').element.readOnly).toBe(false)
      const event = new MouseEvent('click', { bubbles: true })
      valueHelpTarget.dispatchEvent(event)
      expect(api.shouldSuggetionsPopoverOpenOnMobile()).toBe(true)
      expect(api.shouldSuggetionsPopoverOpenOnMobile(event)).toBe(false)
      api.showItems()
      await nextTick()
      expect(document.body.querySelectorAll('[role="option"]')).toHaveLength(1)
      api.closeSuggestions()
      api.ontap(event)
      await nextTick()

      expect(document.body.querySelectorAll('[role="option"]')).toHaveLength(0)
    }
    finally {
      wrapper?.unmount()
      valueHelpTarget.remove()
      for (const [property, descriptor] of descriptors) {
        if (descriptor)
          Object.defineProperty(navigator, property, descriptor)
        else
          Reflect.deleteProperty(navigator, property)
      }
    }
  })

  it('renders the tabular suggestion value-help footer and fires its request event', async () => {
    const wrapper = mount(Ui5Input, {
      attachTo: document.body,
      props: {
        id: 'suggestion-value-help-footer',
        modelValue: 'Notebook',
        showSuggestion: true,
        suggestionColumns: [{ label: 'Product' }, { label: 'Supplier' }],
        suggestionRows: [{ id: 'row-1', cells: [{ text: 'Notebook Basic 15' }, { text: 'Supplier' }] }],
      },
    })
    const api = wrapper.vm as any
    expect(api.getShowTableSuggestionValueHelp()).toBe(true)

    api.showItems()
    await nextTick()
    await nextTick()

    const popup = document.getElementById('suggestion-value-help-footer-suggestions')!
    expect(popup.classList.contains('sapMPopoverWithoutFooter')).toBe(false)
    const footerButton = popup.querySelector<HTMLButtonElement>('.sapMPopoverFooter button')!
    expect(footerButton.textContent).toMatch(/Show All Items|Alle Elemente anzeigen/)
    footerButton.click()
    await nextTick()

    expect(wrapper.emitted('valueHelpRequest')?.at(-1)?.[0]).toEqual({
      fromSuggestions: true,
      fromKeyboard: false,
      _userInputValue: 'Notebook',
    })
    expect(document.getElementById('suggestion-value-help-footer-suggestions')).toBeNull()

    wrapper.unmount()
  })

  it('localizes the tabular suggestion value-help footer from the UI5 language', async () => {
    const previousLanguage = document.documentElement.lang
    const expectedByLanguage = { 'de-DE': 'Alle Elemente anzeigen', 'fr-FR': 'Afficher tous les éléments' }

    try {
      for (const [language, expectedText] of Object.entries(expectedByLanguage)) {
        document.documentElement.lang = language
        const wrapper = mount(Ui5Input, {
          attachTo: document.body,
          props: {
            id: `suggestion-value-help-footer-${language}`,
            modelValue: 'Notebook',
            showSuggestion: true,
            suggestionColumns: [{ label: 'Product' }],
            suggestionRows: [{ id: 'row-1', cells: [{ text: 'Notebook Basic 15' }] }],
          },
        })
        ;(wrapper.vm as any).showItems()
        await nextTick()
        await nextTick()

        const footerButton = document.querySelector<HTMLButtonElement>(`#suggestion-value-help-footer-${language}-suggestions .sapMPopoverFooter button`)
        expect(footerButton?.textContent?.trim()).toBe(expectedText)
        wrapper.unmount()
      }
    }
    finally {
      document.documentElement.lang = previousLanguage
    }
  })

  it('marks the non-tabular suggestion popup as having no footer', async () => {
    const wrapper = mount(Ui5Input, {
      attachTo: document.body,
      props: {
        id: 'suggestion-list-without-footer',
        modelValue: 'Notebook',
        showSuggestion: true,
        suggestionItems: [{ key: 'HT-1000', text: 'Notebook Basic 15' }],
      },
    })
    const api = wrapper.vm as any
    api.showItems()
    await nextTick()
    await nextTick()

    const popup = document.getElementById('suggestion-list-without-footer-suggestions')!
    expect(popup.classList.contains('sapMPopoverWithoutFooter')).toBe(true)
    expect(popup.querySelector('.sapMPopoverFooter')).toBeNull()

    wrapper.unmount()
  })

  it('updates the value-help icon through the SAP property setter and remains chainable', async () => {
    const wrapper = mount(Ui5Input, { props: { id: 'input-value-help-setter' } })
    const api = wrapper.vm as any
    const iconId = 'input-value-help-setter-vhi'

    expect(api.getShowValueHelp()).toBe(false)
    expect(wrapper.find(`#${iconId}`).exists()).toBe(false)
    expect(api.setShowValueHelp(true).getShowValueHelp()).toBe(true)
    await nextTick()
    expect(api.getShowValueHelp()).toBe(true)
    expect(wrapper.find(`#${iconId}`).exists()).toBe(true)

    expect(api.setShowValueHelp(false).getShowValueHelp()).toBe(false)
    await nextTick()
    expect(api.getShowValueHelp()).toBe(false)
    expect(wrapper.find(`#${iconId}`).exists()).toBe(false)

    wrapper.unmount()
  })

  it('keeps programmatic value and DOM-value methods synchronized with InputBase', async () => {
    const wrapper = mount(Ui5Input, { props: { showClearIcon: true } })
    const api = wrapper.vm as any
    const input = wrapper.get('input')

    api.setValue('controlled by API')
    expect(api.getValue()).toBe('controlled by API')
    expect(api.getDOMValue()).toBe('controlled by API')
    expect(api._getInputValue()).toBe('controlled by API')
    expect(api._getInputValue(42)).toBe('42')

    api.setDOMValue('DOM only')
    expect(api.getDOMValue()).toBe('DOM only')
    expect(api.getValue()).toBe('DOM only')

    api.updateInputFieldOnDesktop('committed from DOM')
    await nextTick()
    expect(input.element.value).toBe('committed from DOM')
    expect(api.getValue()).toBe('committed from DOM')

    wrapper.unmount()
  })

  it('implements Input keyboard helpers, clone settings, and Input accessibility description', async () => {
    const wrapper = mount(Ui5Input, {
      props: {
        id: 'input-api-source',
        valueLiveUpdate: true,
        description: 'Search products',
        showSuggestion: true,
        suggestionItems: [{ id: 'phone', key: 'P-1', text: 'Phone' }],
      },
    })
    const api = wrapper.vm as any
    const input = wrapper.get('input')

    expect(api.getAccessibilityInfo().role).toBe('')
    expect(api.getAccessibilityInfo().description).toContain('Search products')
    const valueHelpTap = new Event('tap')
    Object.defineProperty(valueHelpTap, 'target', { value: { id: `${api.getId()}-vhi` } })
    expect(api.shouldSuggetionsPopoverOpenOnMobile(valueHelpTap)).toBe(false)
    expect(api.isValueHelpOnlyOpener(input.element)).toBe(true)

    api.onkeydown(new KeyboardEvent('keydown', { key: 'a' }))
    await input.setValue('typed')
    api.onkeyup(new KeyboardEvent('keyup', { key: 'a' }))
    expect(api.getValue()).toBe('typed')

    const clone = api.clone('copy')
    expect(clone.props.id).toBe('input-api-source-copy')
    expect(clone.props.modelValue).toBe('typed')
    expect(clone.props.suggestionItems).toEqual([{ id: 'phone', key: 'P-1', text: 'Phone' }])

    input.element.value = 'Prefix Completion'
    input.element.setSelectionRange(3, 3)
    await input.trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.emitted('liveChange')?.at(-1)?.[0]).toMatchObject({ value: 'Prefix Completion', previousValue: 'Pre' })

    wrapper.unmount()
  })

  it('clears suggestion highlight after typing when autocomplete is disabled', async () => {
    const wrapper = mount(Ui5Input, {
      attachTo: document.body,
      props: {
        id: 'input-clear-highlight',
        autocomplete: false,
        showSuggestion: true,
        suggestionItems: [{ id: 'phone', key: 'P-1', text: 'Phone' }],
      },
    })
    const input = wrapper.get('input')
    ;(wrapper.vm as any).showItems()
    await nextTick()
    await nextTick()

    await input.trigger('keydown', { key: 'ArrowDown' })
    expect(input.attributes('aria-activedescendant')).toBe('input-clear-highlight-suggestion-0')
    expect(document.querySelector('#input-clear-highlight-suggestion-0')?.getAttribute('aria-selected')).toBe('true')

    ;(input.element as HTMLInputElement).value = 'P'
    ;(wrapper.vm as any).onkeyup(new KeyboardEvent('keyup', { key: 'p' }))
    await nextTick()

    expect(input.attributes('aria-activedescendant')).toBeUndefined()
    expect(document.querySelector('#input-clear-highlight-suggestion-0')?.getAttribute('aria-selected')).toBe('false')
    wrapper.unmount()
  })

  it('renders the SAP Input description beside the field with configured width and alignment', () => {
    const wrapper = mount(Ui5Input, {
      props: {
        id: 'currency-input',
        modelValue: '12',
        width: '20rem',
        description: 'USD',
        descriptionAlign: 'End',
        fieldWidth: '60%',
      },
    })

    expect(wrapper.classes()).toContain('sapMInputWithDescription')
    expect(wrapper.get('.sapMInputBaseContentWrapper').attributes('style')).toContain('width: 60%')
    expect(wrapper.get('#currency-input-descr').classes()).toContain('sapMInputDescriptionAlignEnd')
    expect(wrapper.get('#currency-input-descr').attributes('style')).toContain('calc(40%)')
    expect(wrapper.get('.sapMInputDescriptionText').text()).toBe('USD')
    wrapper.unmount()
  })

  it('applies SAP prefix autocomplete and selects only the untyped suffix', async () => {
    const wrapper = mount(Ui5Input, {
      attachTo: document.body,
      props: {
        autocomplete: true,
        suggestionItems: [{ id: 'alpha', key: 'A', text: 'Alpha' }],
      },
    })
    const input = wrapper.get('input')
    input.element.focus()

    await input.trigger('keydown', { key: 'A' })
    await input.setValue('A')

    expect(input.element.value).toBe('Alpha')
    expect([input.element.selectionStart, input.element.selectionEnd]).toEqual([1, 5])
    expect(wrapper.emitted('liveChange')?.at(-1)?.[0]).toMatchObject({ value: 'A' })

    await input.trigger('keydown', { key: 'l' })
    await input.setValue('aL')

    expect(input.element.value).toBe('aLpha')
    expect([input.element.selectionStart, input.element.selectionEnd]).toEqual([2, 5])
    expect(wrapper.emitted('liveChange')?.map(([event]) => (event as { value: string }).value)).toEqual(['A', 'aL'])

    wrapper.unmount()
  })

  it('keeps a number editable and skips disabled suggestions during keyboard selection', async () => {
    const wrapper = mount(Ui5Input, {
      attachTo: document.body,
      props: {
        id: 'numeric-suggestions',
        type: 'Number',
        showSuggestion: true,
        suggestionItems: [{ text: '100', enabled: false }, { text: '120' }, { text: '150' }],
      },
    })
    const api = wrapper.vm as unknown as Ui5InputPublicApi
    const input = wrapper.get('input')
    try {
      input.element.focus()
      await input.trigger('keydown', { key: '1' })
      await input.setValue('1')
      expect(input.element.value).toBe('1')
      expect(() => api.selectText(0, 1)).not.toThrow()

      api.showItems()
      await nextTick()
      await input.trigger('keydown', { key: 'ArrowDown' })
      expect(input.attributes('aria-activedescendant')).toBe('numeric-suggestions-suggestion-1')
      expect(input.element.value).toBe('1')
      await input.trigger('keydown', { key: 'Enter' })
      expect(input.element.value).toBe('120')
      expect(wrapper.emitted('submit')).toEqual([[{ value: '120' }]])
    }
    finally {
      wrapper.unmount()
    }
  })

  it('closes an open list when the field becomes read only without consuming ArrowDown', async () => {
    const wrapper = mount(Ui5Input, {
      attachTo: document.body,
      props: { id: 'readonly-suggestions', showSuggestion: true, suggestionItems: [{ text: 'Alpha' }] },
    })
    const api = wrapper.vm as unknown as Ui5InputPublicApi
    try {
      api.showItems()
      await nextTick()
      expect(document.getElementById('readonly-suggestions-suggestions')).not.toBeNull()
      await wrapper.setProps({ editable: false })
      expect(document.getElementById('readonly-suggestions-suggestions')).toBeNull()
      const keydown = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })
      wrapper.get('input').element.dispatchEvent(keydown)
      expect(keydown.defaultPrevented).toBe(false)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('commits the proposed suggestion when focus leaves without an open popup', async () => {
    const platform = Object.getOwnPropertyDescriptor(navigator, 'platform')
    Object.defineProperty(navigator, 'platform', { configurable: true, value: 'Linux x86_64' })
    const wrapper = mount(Ui5Input, {
      attachTo: document.body,
      props: {
        autocomplete: true,
        suggestionItems: [{ id: 'alpha', key: 'A', text: 'Alpha' }],
      },
    })
    const api = wrapper.vm as any
    const input = wrapper.get('input')
    input.element.focus()
    await input.trigger('keydown', { key: 'A' })
    await input.setValue('A')
    expect(input.element.value).toBe('Alpha')

    try {
      api.onsapfocusleave(new FocusEvent('focusout', { relatedTarget: document.body }))

      expect(api.getSelectedItem()).toBe('alpha')
      expect(input.element.value).toBe('Alpha')
      expect([input.element.selectionStart, input.element.selectionEnd]).toEqual([0, 0])
      expect(wrapper.emitted('suggestionItemSelected')?.at(-1)?.[0]).toEqual({ selectedItem: { id: 'alpha', key: 'A', text: 'Alpha' } })
    }
    finally {
      input.element.blur()
      wrapper.unmount()
      if (platform)
        Object.defineProperty(navigator, 'platform', platform)
      else
        Reflect.deleteProperty(navigator, 'platform')
    }
  })

  it('commits the highlighted suggestion when focus leaves the suggestion popup', async () => {
    const platform = Object.getOwnPropertyDescriptor(navigator, 'platform')
    Object.defineProperty(navigator, 'platform', { configurable: true, value: 'Linux x86_64' })
    const wrapper = mount(Ui5Input, {
      attachTo: document.body,
      props: {
        autocomplete: true,
        showSuggestion: true,
        suggestionItems: [{ id: 'alpha', key: 'A', text: 'Alpha' }],
      },
    })
    const api = wrapper.vm as any
    const input = wrapper.get('input')
    input.element.focus()
    try {
      await input.trigger('keydown', { key: 'A' })
      await input.setValue('A')
      api.showItems()
      await nextTick()
      await input.trigger('keydown', { key: 'ArrowDown' })
      api.onsapfocusleave(new FocusEvent('focusout', { relatedTarget: document.body }))

      expect(api.getSelectedItem()).toBe('alpha')
      expect(input.element.value).toBe('Alpha')
      expect(wrapper.emitted('suggestionItemSelected')?.at(-1)?.[0]).toEqual({ selectedItem: { id: 'alpha', key: 'A', text: 'Alpha' } })
    }
    finally {
      input.element.blur()
      wrapper.unmount()
      if (platform)
        Object.defineProperty(navigator, 'platform', platform)
      else
        Reflect.deleteProperty(navigator, 'platform')
    }
  })

  it('restores typed text when Escape closes suggestions after type-ahead', async () => {
    const wrapper = mount(Ui5Input, {
      attachTo: document.body,
      props: {
        autocomplete: true,
        showSuggestion: true,
        suggestionItems: [{ id: 'alpha', key: 'A', text: 'Alpha' }],
      },
    })
    const api = wrapper.vm as any
    const input = wrapper.get('input')
    input.element.focus()

    await input.trigger('keydown', { key: 'A' })
    await input.setValue('A')
    expect(input.element.value).toBe('Alpha')

    api.showItems()
    await nextTick()
    await nextTick()
    await input.trigger('keydown', { key: 'Escape' })
    await nextTick()
    await nextTick()

    expect(input.element.value).toBe('A')
    expect(document.body.querySelector('[role="listbox"]')).toBeNull()
    wrapper.unmount()
  })

  it('clears the type-ahead prefix after selecting a suggestion', async () => {
    const wrapper = mount(Ui5Input, {
      attachTo: document.body,
      props: { autocomplete: true, suggestionItems: [{ id: 'alpha', key: 'A', text: 'Alpha' }] },
    })
    const api = wrapper.vm as any
    const input = wrapper.get('input')
    input.element.focus()

    await input.trigger('keydown', { key: 'A' })
    await input.setValue('A')
    expect(input.element.value).toBe('Alpha')

    api.setSelectedItem('alpha')
    const liveChangeCount = wrapper.emitted('liveChange')?.length ?? 0
    api.onsapright()

    expect(wrapper.emitted('liveChange')).toHaveLength(liveChangeCount)
    wrapper.unmount()
  })

  it('keeps the suggestions popup open when the selected item is cleared', async () => {
    const wrapper = mount(Ui5Input, {
      attachTo: document.body,
      props: { showSuggestion: true, suggestionItems: [{ id: 'alpha', key: 'A', text: 'Alpha' }] },
    })
    const api = wrapper.vm as any
    api.showItems()
    await nextTick()
    await nextTick()
    expect(document.body.querySelector('[role="listbox"]')).not.toBeNull()

    api.setSelectedItem(null)
    await nextTick()
    await nextTick()
    expect(document.body.querySelector('[role="listbox"]')).not.toBeNull()
    wrapper.unmount()
  })

  it('does not autocomplete when disabled or when a match occurs only after the first word', async () => {
    const disabled = mount(Ui5Input, {
      attachTo: document.body,
      props: { autocomplete: false, suggestionItems: [{ id: 'alpha', text: 'Alpha' }] },
    })
    const disabledInput = disabled.get('input')
    disabledInput.element.focus()
    await disabledInput.trigger('keydown', { key: 'a' })
    await disabledInput.setValue('a')
    expect(disabledInput.element.value).toBe('a')
    disabled.unmount()

    const wordMatch = mount(Ui5Input, {
      attachTo: document.body,
      props: { autocomplete: true, suggestionItems: [{ id: 'black-alpha', text: 'Black Alpha' }] },
    })
    const wordMatchInput = wordMatch.get('input')
    wordMatchInput.element.focus()
    await wordMatchInput.trigger('keydown', { key: 'A' })
    await wordMatchInput.setValue('alpha')

    expect(wordMatchInput.element.value).toBe('alpha')
    wordMatch.unmount()
  })

  it('uses the row result function text for tabular typeahead', async () => {
    const row = { id: 'row-alpha', cells: [{ text: 'Alpha Phone' }, { text: 'Acme' }] }
    const wrapper = mount(Ui5Input, {
      attachTo: document.body,
      props: {
        autocomplete: true,
        suggestionColumns: [{ label: 'Product', property: 'Name' }, { label: 'Supplier', property: 'Supplier' }],
        suggestionRows: [row],
      },
    })
    const input = wrapper.get('input')
    input.element.focus()
    wrapper.vm.setRowResultFunction(() => 'Alpha Phone — Acme')

    await input.trigger('keydown', { key: 'A' })
    await input.setValue('A')

    expect(input.element.value).toBe('Alpha Phone — Acme')
    expect([input.element.selectionStart, input.element.selectionEnd]).toEqual([1, 18])
    wrapper.unmount()
  })

  it('reapplies typeahead when refreshed tabular suggestions match the current first cell', async () => {
    const row = { id: 'row-alpha', cells: [{ text: 'A' }, { text: 'Acme' }] }
    const wrapper = mount(Ui5Input, {
      attachTo: document.body,
      props: {
        autocomplete: true,
        suggestionColumns: [{ label: 'Product' }, { label: 'Supplier' }],
        suggestionRows: [row],
      },
    })
    const api = wrapper.vm as any
    const input = wrapper.get('input')
    input.element.focus()
    api.setValue('A')
    api.onkeydown(new KeyboardEvent('keydown', { key: 'A' }))
    api.showItems()
    await nextTick()

    api.setRowResultFunction(() => 'Alpha Phone')
    api.updateSuggestionRows()

    expect(input.element.value).toBe('Alpha Phone')
    expect([input.element.selectionStart, input.element.selectionEnd]).toEqual([1, 11])
    wrapper.unmount()
  })

  it('binds and unbinds suggestion aggregations through a JSON model list binding', async () => {
    const model = new JsonModel({ Products: [
      { id: 'p1', key: 'P-1', text: 'Phone' },
      { id: 'p2', key: 'P-2', text: 'Tablet' },
    ] })
    const wrapper = mount(Ui5Input)
    const api = wrapper.vm as any

    api.setModel(model)
    expect(api.bindAggregation('suggestionItems', { path: '/Products' }).getId()).toBe(api.getId())
    expect(api.isBound('suggestionItems')).toBe(true)
    expect(api.getBinding('suggestionItems')).toBeDefined()
    expect(api.getBindingInfo('suggestionItems')).toMatchObject({ path: '/Products' })
    expect(api.getSuggestionItems().map((item: { text: string }) => item.text)).toEqual(['Phone', 'Tablet'])

    model.setProperty('/Products/0/text', 'Updated Phone')
    await nextTick()
    expect(api.getSuggestionItems()[0].text).toBe('Updated Phone')

    api.bindSuggestionColumns({ path: '/Products' })
    api.bindSuggestionRows({ path: '/Products' })
    expect(api.getSuggestionColumns()).toHaveLength(2)
    expect(api.getSuggestionRows()).toHaveLength(2)
    api.unbindSuggestionColumns()
    api.unbindSuggestionRows()
    expect(api.getSuggestionColumns()).toEqual([])
    expect(api.getSuggestionRows()).toEqual([])

    api.unbindAggregation('suggestionItems')
    expect(api.isBound('suggestionItems')).toBe(false)
    expect(api.getSuggestionItems()).toEqual([])
    wrapper.unmount()
  })

  it('defers a suggestion binding until its JSON model is assigned', async () => {
    const wrapper = mount(Ui5Input, { props: { selectedKey: 'P-1' } })
    const api = wrapper.vm as any
    const model = new JsonModel({ Products: [{ id: 'p1', key: 'P-1', text: 'Phone' }] })

    api.bindAggregation('suggestionItems', { model: 'local', path: '/Products' })
    expect(api.isBound('suggestionItems')).toBe(true)
    expect(api.getBindingInfo('suggestionItems')).toMatchObject({ model: 'local', path: '/Products' })
    expect(api.getBinding('suggestionItems')).toBeUndefined()

    api.setModel(model, 'local')
    await nextTick()
    expect(api.getSuggestionItems()).toHaveLength(1)
    expect(api.getSelectedItem()).toBe('p1')
    expect(wrapper.get('input').element.value).toBe('Phone')

    api.unbindAggregation('suggestionItems')
    await nextTick()
    expect(api.isBound('suggestionItems')).toBe(false)
    expect(wrapper.get('input').element.value).toBe('')
    wrapper.unmount()
  })

  it('resolves named-model syntax in a suggestion aggregation path', () => {
    const wrapper = mount(Ui5Input)
    const api = wrapper.vm as any
    const model = new JsonModel({ Products: [{ id: 'p1', key: 'P-1', text: 'Phone' }] })

    api.setModel(model, 'local')
    api.bindAggregation('suggestionItems', 'local>/Products')

    expect(api.getBindingInfo('suggestionItems')).toMatchObject({ model: 'local', path: '/Products' })
    expect(api.getSuggestionItems().map((item: { text: string }) => item.text)).toEqual(['Phone'])
    wrapper.unmount()
  })

  it('updates only the requested bound suggestion list on its SAP update method', () => {
    const model = new JsonModel({
      Products: [{ id: 'p1', key: 'P-1', text: 'Phone' }],
      Rows: [{ id: 'r1', cells: [{ text: 'Phone' }] }],
    })
    const wrapper = mount(Ui5Input)
    const api = wrapper.vm as any

    api.setModel(model)
    api.bindAggregation('suggestionItems', { path: '/Products' })
    api.bindAggregation('suggestionRows', { path: '/Rows' })
    expect(api.getSuggestionItems()).toHaveLength(1)
    expect(api.getSuggestionRows()).toHaveLength(1)

    const itemBinding = api.getBinding('suggestionItems')
    const rowBinding = api.getBinding('suggestionRows')
    const updateItems = vi.spyOn(itemBinding, 'getContexts')
    const updateRows = vi.spyOn(rowBinding, 'getContexts')

    api.updateSuggestionItems()
    expect(updateItems).toHaveBeenCalled()
    expect(updateRows).not.toHaveBeenCalled()

    api.updateSuggestionRows()
    expect(updateRows).toHaveBeenCalled()
    wrapper.unmount()
  })

  it('loads suggestion aggregations from OData V2 and V4 models assigned after binding', async () => {
    const cases = [
      {
        createModel: createODataV2Model,
        payload: { d: { results: [{ ID: 'p1', ProductName: 'V2 Phone' }], __count: '1' } },
      },
      {
        createModel: createODataV4Model,
        payload: { 'value': [{ ID: 'p2', ProductName: 'V4 Tablet' }], '@odata.count': 1 },
      },
    ]

    for (const { createModel, payload } of cases) {
      const model = createModel({
        serviceUrl: 'https://example.test/odata/',
        fetch: vi.fn(async () => new Response(JSON.stringify(payload), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })),
      })
      const wrapper = mount(Ui5Input)
      const api = wrapper.vm as any

      api.bindAggregation('suggestionItems', { model: 'service', path: '/Products', parameters: { pageSize: 10 } })
      expect(api.isBound('suggestionItems')).toBe(true)
      expect(api.getBinding('suggestionItems')).toBeUndefined()
      api.setModel(model, 'service')
      await vi.waitFor(() => expect(api.getSuggestionItems()).toHaveLength(1))
      expect(api.getSuggestionItems()[0].ProductName).toMatch(/^V[24] /)
      wrapper.unmount()
    }
  })

  it('ignores a suggestion request that resolves after its aggregation was rebound', async () => {
    const wrapper = mount(Ui5Input)
    const api = wrapper.vm as unknown as Ui5InputPublicApi
    const oldRequest = Promise.withResolvers<Array<{ getObject: () => unknown }>>()
    const oldBinding = { requestContexts: () => oldRequest.promise, destroy: vi.fn() }
    const newContexts = [{ getObject: () => ({ text: 'Current' }) }]
    const newBinding = { getContexts: () => newContexts }
    api.setModel({ bindList: (path: string) => path === '/Old' ? oldBinding : newBinding })
    try {
      api.bindAggregation('suggestionItems', '/Old')
      api.bindAggregation('suggestionItems', '/Current')
      oldRequest.resolve([{ getObject: () => ({ text: 'Stale' }) }])
      await oldRequest.promise
      expect(oldBinding.destroy).toHaveBeenCalledOnce()
      expect(api.getSuggestionItems()).toEqual([{ text: 'Current' }])
    }
    finally {
      wrapper.unmount()
    }
  })

  it('moves the value-state message into the suggestion popover header while open', async () => {
    vi.useFakeTimers()
    const wrapper = mount(Ui5Input, {
      attachTo: document.body,
      props: {
        showSuggestion: true,
        valueState: 'Error',
        valueStateText: 'Invalid product',
        suggestionItems: [{ id: 'phone', key: 'P-1', text: 'Alpha Phone' }],
      },
    })
    const api = wrapper.vm as any
    const input = wrapper.get('input')

    try {
      await input.trigger('focus')
      await nextTick()
      expect(document.querySelector('.sapMValueStateMessage')).not.toBeNull()

      api.showItems()
      await nextTick()
      expect(api.shouldValueStateMessageBeOpened()).toBe(false)
      expect(document.querySelector('.sapMValueStateMessage')).toBeNull()
      const valueStateHeader = document.querySelector('.sapMPopoverHeader .sapMValueStateHeaderRoot')
      expect(valueStateHeader?.classList).toContain('sapMValueStateHeaderError')
      expect(valueStateHeader?.textContent).toContain('Invalid product')
      expect(document.querySelector('.sapMPopoverHeader')?.getAttribute('role')).toBeNull()

      api.closeSuggestions()
      api.openValueStateMessage()
      await nextTick()
      expect(document.querySelector('.sapMValueStateMessage')).not.toBeNull()

      await input.setValue('A')
      await vi.advanceTimersByTimeAsync(350)
      await nextTick()
      expect(input.attributes('aria-expanded')).toBe('true')
      expect(document.querySelector('.sapMValueStateMessage')).toBeNull()
    }
    finally {
      wrapper.unmount()
      vi.useRealTimers()
    }
  })

  it('hides the suggestion value-state header when showValueStateMessage is disabled', async () => {
    const wrapper = mount(Ui5Input, {
      attachTo: document.body,
      props: {
        showSuggestion: true,
        showValueStateMessage: false,
        valueState: 'Error',
        suggestionItems: [{ id: 'phone', key: 'P-1', text: 'Alpha Phone' }],
      },
    })
    const api = wrapper.vm as any

    try {
      api.showItems()
      await nextTick()

      const popupHeader = document.querySelector('.sapMPopoverHeader')
      const valueStateHeader = popupHeader?.querySelector('.sapMValueStateHeaderRoot')
      expect(valueStateHeader?.classList).toContain('sapMValueStateHeaderNone')
      expect(popupHeader?.getAttribute('role')).toBe('presentation')
      expect(document.querySelector('.sapMValueStateMessage')).toBeNull()
    }
    finally {
      wrapper.unmount()
    }
  })

  it('returns formatted value-state links from the suggestion header while it is open', async () => {
    const wrapper = mount(Ui5Input, {
      attachTo: document.body,
      props: {
        showSuggestion: true,
        valueState: 'Error',
        suggestionItems: [{ id: 'phone', key: 'P-1', text: 'Alpha Phone' }],
      },
      slots: {
        formattedValueStateText: () => h('a', { href: '#product-help' }, 'Product help'),
      },
    })
    const api = wrapper.vm as any

    try {
      api.showItems()
      await nextTick()

      const popupLink = document.querySelector('.sapMPopoverHeader .sapMValueStateHeaderText a')
      expect(popupLink?.textContent).toBe('Product help')
      expect(api.getValueStateLinksForAcc()).toEqual([popupLink])
    }
    finally {
      wrapper.unmount()
    }
  })

  it('teleports suggestions outside clipping containers and syncs popup accessibility state', async () => {
    const container = document.createElement('div')
    container.style.overflow = 'hidden'
    document.body.append(container)
    const wrapper = mount(Ui5Input, {
      attachTo: container,
      props: {
        id: 'portal-suggestions',
        showSuggestion: true,
        suggestionItems: [{ id: 'phone', key: 'P-1', text: 'Alpha Phone' }],
      },
    })
    const api = wrapper.vm as any
    const input = wrapper.get('input')
    const popupId = 'portal-suggestions-suggestions'

    expect(wrapper.attributes('role')).toBeUndefined()
    expect(input.attributes('aria-haspopup')).toBe('dialog')
    expect(input.attributes('aria-expanded')).toBe('false')

    api.showItems()
    await nextTick()
    await nextTick()
    const popup = document.getElementById(popupId)
    expect(popup).not.toBeNull()
    expect(container.contains(popup)).toBe(false)
    expect(popup?.getAttribute('aria-modal')).toBe('true')
    const popupLabelId = popup?.getAttribute('aria-labelledby')
    expect(popupLabelId).toBe(`${popupId}-label`)
    expect(document.getElementById(popupLabelId!)?.textContent).toBe('Available Values')
    expect(input.attributes('aria-expanded')).toBe('true')
    expect(input.attributes('aria-controls')).toBe(popupId)

    await input.trigger('keydown', { key: 'ArrowDown' })
    await nextTick()
    expect(input.attributes('aria-activedescendant')).toBe('portal-suggestions-suggestion-0')

    api.closeSuggestions()
    await nextTick()
    await nextTick()
    expect(document.getElementById(popupId)).toBeNull()
    expect(input.attributes('aria-expanded')).toBe('false')
    expect(input.attributes('aria-controls')).toBeUndefined()
    expect(input.attributes('aria-activedescendant')).toBeUndefined()

    wrapper.unmount()
    container.remove()
  })

  it('renders simple suggestions like SAP StandardListItem and selects the matching popup width mode', async () => {
    const wrapper = mount(Ui5Input, {
      attachTo: document.body,
      props: {
        id: 'suggestion-standard-list-item',
        showSuggestion: true,
        suggestionItems: [{ id: 'product-1', key: 'P-1', text: 'Notebook Basic 15', additionalText: 'Notebook' }],
      },
    })
    const api = wrapper.vm as any
    const anchor = wrapper.find('.sapMInputBase').element as HTMLElement
    const bounds = vi.spyOn(anchor, 'getBoundingClientRect')
      .mockReturnValue({ x: 0, y: 4, left: 0, top: 4, right: 190, bottom: 40, width: 190, height: 36 } as DOMRect)

    api.showItems()
    await nextTick()
    await nextTick()

    const popup = document.getElementById('suggestion-standard-list-item-suggestions')!
    const row = popup.querySelector('.sapMLIB')!
    const title = row.querySelector('.sapMSLIDiv > .sapMSLITitleOnly')!
    const titleText = title.querySelector('span[aria-live="polite"]')!
    const info = title.querySelector(':scope > .sapMSLIInfo')!
    expect(popup.classList.contains('sapMSuggestionPopoverDefaultWidth')).toBe(true)
    expect(popup.classList.contains('sapMSuggestionPopoverInputWidth')).toBe(false)
    expect(popup.classList.contains('sapMSuggestionsPopoverNoneState')).toBe(true)
    expect(row.classList.contains('sapMSLITitleOnly')).toBe(false)
    expect(row.classList.contains('sapMSLIWrapping')).toBe(true)
    expect(title.tagName).toBe('DIV')
    expect(titleText.textContent).toBe('Notebook Basic 15')
    expect(titleText.id).toBe('suggestion-standard-list-item-suggestion-0-titleText')
    expect(info?.querySelector('.sapMObjStatus')?.classList.contains('sapMSLIInfoTruncate')).toBe(false)
    expect(info?.querySelector('.sapMObjStatusText')?.textContent).toBe('Notebook')

    api.closeSuggestions()
    await nextTick()
    bounds.mockReturnValue({ x: 0, y: 4, left: 0, top: 4, right: 700, bottom: 40, width: 700, height: 36 } as DOMRect)
    api.showItems()
    await nextTick()
    await nextTick()

    // The width mode is measured after the popup reopens, which can take longer than two ticks on slow machines.
    await vi.waitFor(() => {
      const widePopup = document.getElementById('suggestion-standard-list-item-suggestions')!
      expect(widePopup.classList.contains('sapMSuggestionPopoverDefaultWidth')).toBe(false)
      expect(widePopup.classList.contains('sapMSuggestionPopoverInputWidth')).toBe(true)
    })

    wrapper.unmount()
  })

  it('selects tabular suggestions with Enter and applies row result and validator callbacks', async () => {
    const row = { id: 'row-phone', cells: [{ text: 'Alpha Phone' }, { text: 'Acme' }] }
    const item = { id: 'item-phone', key: 'P-1', text: 'Alpha Phone' }
    const wrapper = mount(Ui5Input, {
      props: {
        suggestionColumns: [{ label: 'Product', property: 'Name' }, { label: 'Supplier', property: 'SupplierName' }],
        suggestionRows: [row],
      },
    })
    const api = wrapper.vm as any

    const rowResult = vi.fn(() => 'Selected Alpha Phone')
    const submitHandler = vi.fn()
    api.setRowResultFunction(rowResult)
    api.attachSubmit(submitHandler)
    api.showItems()
    await nextTick()
    expect([...document.body.querySelectorAll('.sapMListTbl .sapMText')].map(element => element.textContent)).toEqual(['Alpha Phone', 'Acme'])
    await wrapper.get('input').trigger('keydown', { key: 'ArrowDown' })
    await wrapper.get('input').trigger('keydown', { key: 'Enter' })
    await nextTick()

    expect(api.getSelectedRow()).toBe('row-phone')
    expect(api.getSelectedKey()).toBe('')
    expect(rowResult).toHaveBeenCalled()
    expect(rowResult.mock.results.at(-1)?.value).toBe('Selected Alpha Phone')
    expect(api.getValue()).toBe('Selected Alpha Phone')
    expect(wrapper.get('input').element.value).toBe('Selected Alpha Phone')
    expect(wrapper.emitted('suggestionItemSelected')?.at(-1)?.[0]).toEqual({ selectedRow: row })
    expect(wrapper.emitted('submit')?.at(-1)?.[0]).toEqual({ value: 'Selected Alpha Phone' })
    expect(submitHandler).toHaveBeenCalledOnce()
    expect(wrapper.find('[role="grid"]').exists()).toBe(false)

    const rowResultChain = api.setRowResultFunction(() => 'Updated Alpha Phone')
    expect(rowResultChain.getMetadata()).toBe(api.getMetadata())
    await nextTick()
    expect(wrapper.get('input').element.value).toBe('Updated Alpha Phone')
    expect(wrapper.emitted('suggestionItemSelected')).toHaveLength(1)

    api.setSuggestionRowValidator(() => item)
    api.setSelectedRow(row)
    await nextTick()
    expect(api.getSelectedKey()).toBe('P-1')
    expect(wrapper.get('input').element.value).toBe('Alpha Phone')
  })
})
