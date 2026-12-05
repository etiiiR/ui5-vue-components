import type { Ui5MultiComboBoxPublicApi, Ui5MultiComboBoxSelectionChangeEvent } from '../../packages/ui5-vue/src/ui5MultiComboBox'
import { createJsonModel } from '@ui5-vue/core/models/jsonModel'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { shallowRef } from 'vue'
import Ui5MultiComboBox from '../../packages/ui5-vue/src/Ui5MultiComboBox.vue'
import { ui5MultiComboBoxMetadata } from '../../packages/ui5-vue/src/ui5MultiComboBoxMetadata'

const option = (text: string) => [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(item => item.textContent?.includes(text))!

const items = [
  { key: 'a', text: 'Alpha' },
  { key: 'b', text: 'Beta' },
  { key: 'c', text: 'Gamma', enabled: false },
]

describe('multi combo box', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    document.body.querySelectorAll('.ui5-multicombobox-picker').forEach(element => element.remove())
  })

  it('renders selected keys as tokens and toggles matching list values', async () => {
    const wrapper = mount(Ui5MultiComboBox, { props: { modelValue: ['a'], items, ariaLabel: 'Categories' } })
    expect(wrapper.find('.sapMToken').text()).toContain('Alpha')
    ;(wrapper.vm as unknown as Ui5MultiComboBoxPublicApi).open()
    await flushPromises()
    const beta = option('Beta')
    expect(beta.querySelectorAll('.sapMLIBSelectM')).toHaveLength(1)
    beta.click()
    await flushPromises()
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([['a', 'b']])
    expect((wrapper.emitted('selectionChange')?.at(-1)?.[0] as Ui5MultiComboBoxSelectionChangeEvent).getParameters()).toMatchObject({ changedItem: items[1], selected: true })
  })

  it('filters items, supports select-all, and closes with Escape', async () => {
    const wrapper = mount(Ui5MultiComboBox, { props: { items, showSelectAll: true } })
    await wrapper.get('input').setValue('a')
    await flushPromises()
    expect(document.body.querySelectorAll('.ui5-multicombobox-picker [role="option"]')).toHaveLength(1)
    document.body.querySelector<HTMLElement>('.sapMMultiComboBoxSelectAll [role="checkbox"]')!.click()
    await flushPromises()
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([['a']])
    await wrapper.get('input').trigger('keydown', { key: 'Escape' })
    expect(document.body.querySelector('.ui5-multicombobox-picker')).toBeNull()
  })

  it('exposes SAP metadata and imperative selected-key methods', () => {
    const wrapper = mount(Ui5MultiComboBox, { props: { items, selectedKeys: ['b'] } })
    expect(ui5MultiComboBoxMetadata.getName()).toBe('sap.m.MultiComboBox')
    expect(ui5MultiComboBoxMetadata.getParent()?.getName()).toBe('sap.m.ComboBoxBase')
    expect(ui5MultiComboBoxMetadata.getProperty('showSelectAll')?.defaultValue).toBe(false)
    const api = wrapper.vm as unknown as Ui5MultiComboBoxPublicApi
    expect(api.getSelectedKeys()).toEqual(['b'])
    api.setSelectedKeys(['a', 'b'])
    expect(wrapper.emitted('update:selectedKeys')?.at(-1)).toEqual([['a', 'b']])
    expect(api.getSelectedKeys()).toEqual(['a', 'b'])
    expect(wrapper.emitted('selectionChange')).toBeUndefined()
    wrapper.unmount()
  })

  it('keeps local selections across repeated interactions without requiring a v-model listener', async () => {
    const wrapper = mount(Ui5MultiComboBox, { props: { items } })
    const api = wrapper.vm as unknown as Ui5MultiComboBoxPublicApi
    api.open()
    await flushPromises()
    option('Alpha').click()
    option('Beta').click()
    await flushPromises()
    expect(api.getSelectedKeys()).toEqual(['a', 'b'])
    expect(wrapper.findAll('.sapMToken')).toHaveLength(2)
    option('Alpha').click()
    await flushPromises()
    expect(api.getSelectedKeys()).toEqual(['b'])
    wrapper.unmount()
  })

  it('retains unresolved keys until corresponding items arrive and uses the first duplicate key', async () => {
    const first = { id: 'first-a', key: 'a', text: 'First A' }
    const duplicate = { id: 'second-a', key: 'a', text: 'Second A' }
    const wrapper = mount(Ui5MultiComboBox, { props: { items: [], selectedKeys: ['a', 'unknown'] } })
    const api = wrapper.vm as unknown as Ui5MultiComboBoxPublicApi
    expect(api.getSelectedKeys()).toEqual(['a', 'unknown'])
    expect(api.getSelectedItems()).toEqual([])
    await wrapper.setProps({ items: [first, duplicate] })
    expect(api.getSelectedItems()).toEqual([first])
    expect(api.getSelectedKeys()).toEqual(['a', 'unknown'])
    api.addSelectedKeys(['a', 'other'])
    expect(api.getSelectedKeys()).toEqual(['a', 'unknown', 'other'])
    expect(wrapper.emitted('selectionChange')).toBeUndefined()
    wrapper.unmount()
  })

  it('supports empty keys and ID-based association operations independently of duplicate keys', async () => {
    const first = { id: 'empty-1', key: '', text: 'First empty' }
    const second = { id: 'empty-2', key: '', text: 'Second empty' }
    const wrapper = mount(Ui5MultiComboBox, { props: { items: [first, second] } })
    const api = wrapper.vm as unknown as Ui5MultiComboBoxPublicApi
    api.setSelectedItems(['empty-1', second])
    expect(api.getSelectedKeys()).toEqual(['', ''])
    expect(api.getAssociation('selectedItems')).toEqual(['empty-1', 'empty-2'])
    expect(api.getProperty('hasSelection')).toBe(true)
    expect(api.isItemSelected(first)).toBe(true)
    expect(api.isItemSelected(second)).toBe(true)
    expect(api.removeSelectedItem('empty-1')).toBe(first)
    expect(api.getSelectedKeys()).toEqual([''])
    expect(api.removeAllSelectedItems()).toEqual(['empty-2'])
    expect(api.getSelectedItems()).toEqual([])
    api.setSelectedKeys([''])
    await flushPromises()
    expect(api.getSelectedItems()).toEqual([first])
    expect(wrapper.find('.sapMToken').text()).toContain('First empty')
    wrapper.unmount()
  })

  it('matches SAP key removal return values and preserves unresolved keys when clearing the association', () => {
    const wrapper = mount(Ui5MultiComboBox, { props: { items, selectedKeys: ['a', 'unresolved'] } })
    const api = wrapper.vm as unknown as Ui5MultiComboBoxPublicApi
    // Native returns an existing item even when it was not selected.
    expect(api.removeSelectedKeys(['b', 'missing'])).toEqual([items[1]])
    expect(api.getSelectedKeys()).toEqual(['a', 'unresolved'])
    api.removeAllSelectedItems()
    expect(api.getSelectedKeys()).toEqual(['unresolved'])
    api.setSelectedKeys(null)
    expect(api.getSelectedKeys()).toEqual([])
    expect(wrapper.emitted('selectionChange')).toBeUndefined()
    wrapper.unmount()
  })

  it('synchronizes item aggregation mutations and destroys items only when requested', () => {
    const destroy = vi.fn()
    const lazy = { id: 'lazy', key: 'later', text: 'Loaded later', destroy }
    const wrapper = mount(Ui5MultiComboBox, { props: { items, selectedKeys: ['later'] } })
    const api = wrapper.vm as unknown as Ui5MultiComboBoxPublicApi
    expect(api.addItem(lazy)).toBe(api.getInterface())
    expect(api.getSelectedItems()).toEqual([lazy])
    expect(api.getLastItem()).toBe(lazy)
    expect(api.getItemByKey('later')).toBe(lazy)
    expect(api.removeItem('lazy')).toBe(lazy)
    expect(api.getSelectedKeys()).toEqual([])
    expect(destroy).not.toHaveBeenCalled()
    api.insertItem(lazy, 0).addSelectedItem(lazy)
    expect(api.getFirstItem()).toBe(lazy)
    expect(api.indexOfItem(lazy)).toBe(0)
    expect(api.getEnabledItems()).toEqual([lazy, items[0], items[1]])
    api.destroyItems()
    expect(destroy).toHaveBeenCalledOnce()
    expect(api.getItems()).toEqual([])
    expect(api.getSelectedKeys()).toEqual([])
    wrapper.unmount()
  })
  it('forwards inherited field setters to the visible input and keeps selections independent from its value', async () => {
    const wrapper = mount(Ui5MultiComboBox, { props: { items } })
    const api = wrapper.vm as unknown as Ui5MultiComboBoxPublicApi
    expect(api.getWidth()).toBe('100%')
    api.setValue('Query')
    expect(api.getValue()).toBe('Query')
    expect(api.getSelectedKeys()).toEqual([])
    api.setSelectedKeys(['a'])
    expect(api.getValue()).toBe('')
    api.setEnabled(false)
    await flushPromises()
    expect(wrapper.get('input').attributes('disabled')).toBeDefined()
    api.open()
    expect(api.isOpen()).toBe(false)
    api.setEnabled(true)
    api.setEditable(false)
    api.setShowButton(false)
    await flushPromises()
    expect(wrapper.get('input').attributes('readonly')).toBeDefined()
    expect(api.getArrowIcon().getVisible()).toBe(false)
    expect(api.getSelectedKeys()).toEqual(['a'])
    wrapper.unmount()
  })

  it('keeps focus separate from opening the suggestions and updates base presentation properties', async () => {
    const wrapper = mount(Ui5MultiComboBox, { props: { items } })
    const api = wrapper.vm as unknown as Ui5MultiComboBoxPublicApi
    await wrapper.get('input').trigger('focus')
    expect(api.isOpen()).toBe(false)
    api.setShowSelectAll(true).setShowSecondaryValues(true)
    api.open()
    await flushPromises()
    expect(api.getShowSelectAll()).toBe(true)
    expect(document.querySelector('.sapMMultiComboBoxSelectAll')).not.toBeNull()
    api.close()
    wrapper.unmount()
  })
  it('dispatches managed events through Vue emits, named listeners and generic once listeners', async () => {
    const handler = vi.fn()
    const once = vi.fn()
    const listener = {}
    const data = { origin: 'consumer' }
    const wrapper = mount(Ui5MultiComboBox, { props: { items } })
    const api = wrapper.vm as unknown as Ui5MultiComboBoxPublicApi
    api.attachSelectionChange(data, handler, listener)
    api.attachEventOnce('selectionChange', once)
    api.open()
    await flushPromises()
    option('Alpha').click()
    await flushPromises()
    const event = handler.mock.calls[0]![0] as Ui5MultiComboBoxSelectionChangeEvent
    expect(event.getId()).toBe('selectionChange')
    expect(event.getSource().getId()).toBe(api.getId())
    expect(event.getParameter('changedItem')).toBe(items[0])
    expect(handler.mock.calls[0]![1]).toBe(data)
    expect(handler.mock.contexts[0]).toBe(listener)
    expect(wrapper.emitted('selectionChange')).toHaveLength(1)
    option('Beta').click()
    await flushPromises()
    expect(handler).toHaveBeenCalledTimes(2)
    expect(once).toHaveBeenCalledOnce()
    api.detachSelectionChange(handler, listener)
    api.setSelectedKeys([])
    expect(handler).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })
  it('restores the original selection when the phone dialog is cancelled', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (Linux; Android 15; Pixel 9) Mobile')
    const wrapper = mount(Ui5MultiComboBox, { attachTo: document.body, props: { items, selectedKeys: ['a'] } })
    const api = wrapper.vm as unknown as Ui5MultiComboBoxPublicApi
    api.open()
    await flushPromises()
    const dialog = document.querySelector<HTMLElement>('.sapMMultiComboBoxPicker.sapMDialog')!
    expect(dialog.querySelector('h1')?.textContent).toBe('Select')
    expect(document.activeElement).toBe(dialog)
    option('Beta').click()
    await flushPromises()
    expect(api.getSelectedKeys()).toEqual(['a', 'b'])
    dialog.querySelector<HTMLButtonElement>('.sapMDialogHeader button')!.click()
    await flushPromises()
    expect(api.getSelectedKeys()).toEqual(['a'])
    expect(api.isOpen()).toBe(false)
    wrapper.unmount()
  })

  it('keeps phone selections when the user confirms the dialog', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (Linux; Android 15; Pixel 9) Mobile')
    const finish = vi.fn()
    const wrapper = mount(Ui5MultiComboBox, { attachTo: document.body, props: { items } })
    const api = wrapper.vm as unknown as Ui5MultiComboBoxPublicApi
    api.attachSelectionFinish(finish)
    api.open()
    await flushPromises()
    option('Beta').click()
    await flushPromises()
    document.querySelector<HTMLButtonElement>('.sapMMultiComboBoxPicker .sapMDialogFooter button')!.click()
    await flushPromises()
    expect(api.getSelectedKeys()).toEqual(['b'])
    expect(finish).toHaveBeenCalledOnce()
    expect(finish.mock.calls[0]![0].getParameter('selectedItems')).toEqual([items[1]])
    wrapper.unmount()
  })
  it('binds JSON items and preserves selected keys while the collection refreshes', async () => {
    const model = createJsonModel({ rows: [{ code: 'a', label: 'Alpha' }] })
    const wrapper = mount(Ui5MultiComboBox, { props: { selectedKeys: ['a'] } })
    const api = wrapper.vm as unknown as Ui5MultiComboBoxPublicApi
    api.setModel(model, 'catalog')
    api.bindItems('catalog>/rows', { key: '{catalog>code}', text: '{catalog>label}' })
    await flushPromises()
    expect(api.isBound('items')).toBe(true)
    expect(api.getBindingInfo('items')).toMatchObject({ model: 'catalog', path: '/rows' })
    expect(api.getSelectedItems()[0]?.text).toBe('Alpha')
    model.setProperty('/rows', [{ code: 'a', label: 'Updated Alpha' }, { code: 'b', label: 'Beta' }])
    await flushPromises()
    expect(api.getSelectedKeys()).toEqual(['a'])
    expect(api.getSelectedItems()[0]?.text).toBe('Updated Alpha')
    expect(api.getItems()).toHaveLength(2)
    api.unbindItems()
    expect(api.getItems()).toEqual([])
    expect(api.getSelectedKeys()).toEqual([])
    wrapper.unmount()
  })

  it('waits for an OData context, forwards query parameters, and ignores stale responses', async () => {
    const firstContexts = shallowRef<Array<{ getPath: () => string, getObject: () => unknown }>>([])
    let resolveFirst!: (contexts: typeof firstContexts.value) => void
    const firstBinding = { contexts: firstContexts, requestContexts: vi.fn(() => new Promise<typeof firstContexts.value>(resolve => resolveFirst = resolve)), destroy: vi.fn() }
    const firstModel = { bindList: vi.fn(() => firstBinding) }
    const secondBinding = { contexts: shallowRef([{ getPath: () => '/new/0', getObject: () => ({ key: 'new', text: 'Current data' }) }]), requestContexts: vi.fn(async () => secondBinding.contexts.value), destroy: vi.fn() }
    const secondModel = { bindList: vi.fn(() => secondBinding) }
    const wrapper = mount(Ui5MultiComboBox)
    const api = wrapper.vm as unknown as Ui5MultiComboBoxPublicApi
    api.setModel(firstModel)
    api.bindItems({ path: 'Products', parameters: { $select: 'key,text', $top: 20 } })
    expect(firstModel.bindList).not.toHaveBeenCalled()
    api.setBindingContext({ getPath: () => '/Orders(1)' })
    expect(firstModel.bindList).toHaveBeenCalledWith('/Orders(1)/Products', { $select: 'key,text', $top: 20 })
    api.setModel(secondModel)
    await flushPromises()
    expect(api.getItems()[0]?.key).toBe('new')
    resolveFirst([{ getPath: () => '/old/0', getObject: () => ({ key: 'old', text: 'Stale data' }) }])
    await flushPromises()
    expect(api.getItems()[0]?.key).toBe('new')
    expect(firstBinding.destroy).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('supports custom filtering, showItems and lazy load callbacks through ComboBoxBase', async () => {
    const wrapper = mount(Ui5MultiComboBox, { props: { selectedKeys: ['a'] } })
    const api = wrapper.vm as unknown as Ui5MultiComboBoxPublicApi
    const loaded = vi.fn()
    api.attachLoadItems(() => api.addItem(items[0]))
    api.loadItems(loaded)
    await flushPromises()
    expect(loaded).toHaveBeenCalledOnce()
    expect(api.getSelectedKeys()).toEqual(['a'])
    expect(api.getSelectedItems()).toEqual([items[0]])
    api.addItem(items[1])
    api.showItems((_value, item) => item?.key === 'b')
    await flushPromises()
    expect([...document.querySelectorAll('[role="option"]')].map(row => row.textContent)).toEqual(['Beta'])
    api.close()
    api.setFilterFunction((_value, item) => item?.key === 'a')
    await wrapper.get('input').setValue('unmatched')
    await flushPromises()
    expect([...document.querySelectorAll('[role="option"]')].map(row => row.textContent)).toEqual(['Alpha'])
    wrapper.unmount()
  })
  it('traverses without opening, toggles with F4, and commits exact text with Enter', async () => {
    const wrapper = mount(Ui5MultiComboBox, { attachTo: document.body, props: { items } })
    const api = wrapper.vm as unknown as Ui5MultiComboBoxPublicApi
    const input = wrapper.get('input')
    await input.trigger('keydown', { key: 'ArrowDown' })
    await flushPromises()
    expect(api.isOpen()).toBe(false)
    expect(api.getValue()).toBe('Alpha')
    await input.trigger('keydown', { key: 'ArrowDown' })
    expect(api.getValue()).toBe('Beta')
    await input.trigger('keydown', { key: 'ArrowUp' })
    expect(api.getValue()).toBe('Alpha')
    await input.trigger('keydown', { key: 'Enter' })
    expect(api.getSelectedKeys()).toEqual(['a'])
    expect(wrapper.emitted('selectionFinish')).toHaveLength(1)
    await input.trigger('keydown', { key: 'F4' })
    expect(api.isOpen()).toBe(true)
    await input.trigger('keydown', { key: 'F4' })
    expect(api.isOpen()).toBe(false)
    wrapper.unmount()
  })
  it('completes prefixes, preserves the typed filter, and ignores composition on Enter', async () => {
    const wrapper = mount(Ui5MultiComboBox, { props: { items } })
    const api = wrapper.vm as unknown as Ui5MultiComboBoxPublicApi
    await wrapper.get('input').setValue('Al')
    await flushPromises()
    expect(api.getValue()).toBe('Alpha')
    expect((wrapper.get('input').element as HTMLInputElement).selectionStart).toBe(2)
    expect(document.querySelectorAll('.ui5-multicombobox-picker [role="option"]')).toHaveLength(1)
    await wrapper.get('input').trigger('keydown', { key: 'Enter', isComposing: true })
    expect(api.getSelectedKeys()).toEqual([])
    await wrapper.get('input').trigger('keydown', { key: 'Enter' })
    expect(api.getSelectedKeys()).toEqual(['a'])
    expect(api.isOpen()).toBe(false)
    wrapper.unmount()
  })
  it('focuses a token before deleting it and supports selecting all tokens', async () => {
    const wrapper = mount(Ui5MultiComboBox, { attachTo: document.body, props: { items, selectedKeys: ['a', 'b'] } })
    const api = wrapper.vm as unknown as Ui5MultiComboBoxPublicApi
    await wrapper.get('input').trigger('keydown', { key: 'Backspace' })
    expect(api.getSelectedKeys()).toEqual(['a', 'b'])
    expect(document.activeElement?.classList.contains('sapMToken')).toBe(true)
    await wrapper.findAll('.sapMToken')[1]!.trigger('keydown', { key: 'Backspace' })
    expect(api.getSelectedKeys()).toEqual(['a'])
    await wrapper.get('input').trigger('keydown', { key: 'a', ctrlKey: true })
    await wrapper.get('input').trigger('keydown', { key: 'Delete' })
    expect(api.getSelectedKeys()).toEqual([])
    wrapper.unmount()
  })
  it('renders the clear icon and exposes MultiComboBox accessibility and form contracts', async () => {
    const wrapper = mount(Ui5MultiComboBox, { props: { items, selectedKeys: ['a'], showClearIcon: true } })
    const api = wrapper.vm as unknown as Ui5MultiComboBoxPublicApi
    expect(wrapper.get('input').attributes()).toMatchObject({ 'aria-haspopup': 'dialog', 'aria-autocomplete': 'both', 'aria-roledescription': 'Multi Value Combo Box' })
    expect(api.getAccessibilityInfo()).toMatchObject({ type: 'Multi Combo Box', description: 'Alpha' })
    expect(api.getFormFormattedValue()).toBe('Alpha')
    expect(api.getFormObservingProperties()).toEqual(['value', 'selectedKeys'])
    api.setValue('hello')
    await flushPromises()
    expect(wrapper.find('.sapMComboBoxBaseClearIcon').exists()).toBe(true)
    await wrapper.get('.sapMComboBoxBaseClearIcon').trigger('click')
    expect(api.getValue()).toBe('')
    expect(api.getSelectedKeys()).toEqual(['a'])
    wrapper.unmount()
  })
  it('exposes the pinned public inventory, generic aggregation access and inherited field associations', async () => {
    const label = document.createElement('span')
    label.id = 'multi-label'
    label.textContent = 'Categories'
    document.body.append(label)
    const wrapper = mount(Ui5MultiComboBox, { attachTo: document.body, props: { items, class: 'w-80 custom-multi', style: { maxWidth: '280px' } } })
    const api = wrapper.vm as unknown as Ui5MultiComboBoxPublicApi
    const missing = ui5MultiComboBoxMetadata.getAllPublicMethods().filter(name => typeof Reflect.get(api, name) !== 'function')
    expect(missing).toEqual([])
    expect(api.getAggregation('items')).toEqual(items)
    api.addAriaLabelledBy('multi-label').setTooltip('Choose categories')
    await flushPromises()
    expect(wrapper.get('input').attributes('aria-labelledby')).toContain('multi-label')
    expect(api.getDomRef()?.classList.contains('custom-multi')).toBe(true)
    expect(api.getDomRef()?.getAttribute('style')).toContain('max-width: 280px')
    expect(api.getTooltip()).toBe('Choose categories')
    api.addAssociation('selectedItems', { ...items[0], getId: () => 'associated-a' })
    expect(api.getAssociation('selectedItems')).toHaveLength(1)
    expect(api.getSelectedKeys()).toEqual(['a'])
    wrapper.unmount()
    label.remove()
  })
})
