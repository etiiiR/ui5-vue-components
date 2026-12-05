import type { Ui5TableSelectDialogPublicApi } from '../../packages/ui5-vue/src/ui5TableSelectDialog'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { ui5SelectDialogBaseMetadata } from '../../packages/ui5-vue/src/ui5SelectDialogBaseMetadata'
import Ui5TableSelectDialog from '../../packages/ui5-vue/src/Ui5TableSelectDialog.vue'
import { ui5TableSelectDialogMetadata } from '../../packages/ui5-vue/src/ui5TableSelectDialogMetadata'

const columns = [
  { key: 'name', label: 'Name' },
  { key: 'category', label: 'Category' },
]
const items = [
  { id: 'one', name: 'Keyboard', category: 'Input' },
  { id: 'two', name: 'Display', category: 'Screen' },
]

function mountDialog(props: Record<string, unknown> = {}) {
  const wrapper = mount(Ui5TableSelectDialog, { props: { title: 'Choose item', columns, items, open: true, ...props }, attachTo: document.body })
  return { wrapper, api: wrapper.vm as unknown as Ui5TableSelectDialogPublicApi }
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('sap.m.TableSelectDialog', () => {
  it('exposes TableSelectDialog metadata and renders column headers and rows', async () => {
    const { wrapper, api } = mountDialog()
    await flushPromises()

    expect(api.getMetadata()).toBe(ui5TableSelectDialogMetadata)
    expect(api.getMetadata().getPropertyDefaults()).toMatchObject({ growing: true, rememberSelections: false, showClearButton: false, confirmButtonText: '', draggable: false, resizable: false })
    expect(api.isA(['sap.m.TableSelectDialog', 'sap.m.SelectDialogBase', 'sap.ui.core.Control'])).toBe(true)
    expect(api.isOpen()).toBe(true)
    expect(document.body.querySelector('.sapMDialog')?.textContent).toContain('Choose item')
    expect(document.body.querySelectorAll('.sapMListTblCnt .sapMListTblHeaderCell')).toHaveLength(2)
    expect(document.body.querySelectorAll('tr[id^="responsive-listItem-"]')).toHaveLength(2)
    wrapper.unmount()
  })

  it('renders the TableSelectDialog#init structure: custom header, search sub header, sap.m.Table and localized buttons', async () => {
    const { wrapper } = mountDialog({ id: 'tsd', multiSelect: true, showClearButton: true })
    await flushPromises()
    expect(document.querySelector('#tsd-dialog #tsd-dialog-header.sapMHeader-CTX #tsd-dialog-title')?.textContent?.trim()).toBe('Choose item')
    expect(document.querySelector('#tsd-dialog-header #tsd-clear')?.textContent?.trim()).toBe('Clear')
    expect(document.querySelector('#tsd-subHeader #tsd-searchField')).not.toBeNull()
    expect(document.querySelector('#tsd-table.sapMListTblCnt .sapMListUl')?.classList).toContain('sapMListModeMultiSelect')
    expect(document.getElementById('tsd-ok')?.textContent?.trim()).toBe('Select')
    expect(document.getElementById('tsd-cancel')?.textContent?.trim()).toBe('Cancel')
    wrapper.unmount()
  })

  it('filters rows across displayed columns and emits the search event', async () => {
    const { wrapper } = mountDialog()
    await flushPromises()
    const search = document.body.querySelector<HTMLInputElement>('.sapMSFI')!
    search.value = 'screen'
    search.dispatchEvent(new Event('input', { bubbles: true }))
    search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await wrapper.vm.$nextTick()

    expect(document.body.querySelectorAll('tr[id^="responsive-listItem-"]')).toHaveLength(1)
    expect(document.body.querySelector('.sapMListTblCnt')?.textContent).toContain('Display')
    expect(document.body.querySelector('.sapMListTblCnt')?.textContent).not.toContain('Keyboard')
    expect(wrapper.emitted('search')?.[0]?.[0]).toMatchObject({ parameters: { value: 'screen' } })
    wrapper.unmount()
  })

  it('selects and confirms a row with keyboard activation in single-select mode', async () => {
    const { wrapper, api } = mountDialog()
    await flushPromises()
    const row = document.body.querySelector<HTMLElement>('tr[id^="responsive-listItem-"]')!
    row.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await flushPromises()

    expect(api.getSelectedKeys()).toEqual([])
    expect(wrapper.emitted('selectionChange')?.[0]?.[0]).toMatchObject({ parameters: { listItem: items[0], selected: true } })
    expect(wrapper.emitted('confirm')?.[0]?.[0]).toMatchObject({ parameters: { selectedItem: items[0], selectedItems: [items[0]] } })
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false])
    wrapper.unmount()
  })

  it('retains multi-selection until confirm and reports the selected rows', async () => {
    const { wrapper, api } = mountDialog({ multiSelect: true })
    await flushPromises()
    document.body.querySelector<HTMLElement>('tr[id^="responsive-listItem-"]')!.click()
    document.body.querySelectorAll<HTMLElement>('tr[id^="responsive-listItem-"]')[1]!.click()
    await wrapper.vm.$nextTick()

    expect(api.getSelectedItems()).toEqual(items)
    expect(api.getSelectedKeys()).toEqual(['one', 'two'])
    expect(wrapper.emitted('confirm')).toBeUndefined()
    const buttons = [...document.body.querySelectorAll('button')]
    buttons.find(button => button.textContent?.trim() === 'Select')!.click()
    await flushPromises()
    expect(wrapper.emitted('confirm')?.[0]?.[0]).toMatchObject({ parameters: { selectedItems: items, selectedContexts: items } })
    expect(api.getSelectedKeys()).toEqual([])
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false])
    wrapper.unmount()
  })

  it('supports controlled selection, clearSelection and cancel', async () => {
    const { wrapper, api } = mountDialog({ multiSelect: true, selectedKeys: ['two'] })
    await flushPromises()
    expect(api.getSelectedItems()).toEqual([items[1]])
    api.clearSelection()
    expect(wrapper.emitted('update:selectedKeys')?.[0]).toEqual([[]])
    ;[...document.body.querySelectorAll('button')].find(button => button.textContent?.trim() === 'Cancel')?.click()
    await flushPromises()
    expect(wrapper.emitted('cancel')).toHaveLength(1)
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false])
    wrapper.unmount()
  })

  it('renders the empty state when search has no matches', async () => {
    const { wrapper } = mountDialog({ noDataText: 'Nothing found' })
    await flushPromises()
    const search = document.body.querySelector<HTMLInputElement>('.sapMSFI')!
    search.value = 'missing'
    search.dispatchEvent(new Event('input', { bubbles: true }))
    await wrapper.vm.$nextTick()
    expect(document.body.querySelector('.sapMListTblRowNoData')?.textContent).toContain('Nothing found')
    wrapper.unmount()
  })

  it('supports clear button, confirmation text, and persistent selection', async () => {
    const { wrapper, api } = mountDialog({ multiSelect: true, showClearButton: true, confirmButtonText: 'Apply', rememberSelections: true })
    await flushPromises()
    document.body.querySelector<HTMLElement>('tr[id^="responsive-listItem-"]')!.click()
    expect(document.body.textContent).toContain('Apply')
    expect(api.getShowClearButton()).toBe(true)
    expect(api.getRememberSelections()).toBe(true)
    await wrapper.vm.$nextTick()
    ;[...document.body.querySelectorAll('button')].find(button => button.textContent?.trim() === 'Clear')!.click()
    expect(api.getSelectedKeys()).toEqual([])
    await wrapper.vm.$nextTick()
    document.body.querySelectorAll<HTMLElement>('tr[id^="responsive-listItem-"]')[1]!.click()
    ;[...document.body.querySelectorAll('button')].find(button => button.textContent?.trim() === 'Apply')!.click()
    await flushPromises()
    expect(api.getSelectedKeys()).toEqual(['two'])
    wrapper.unmount()
  })

  it('restores the opening selection on cancel without confirming', async () => {
    const { wrapper, api } = mountDialog({ multiSelect: true, rememberSelections: true, selectedKeys: ['two'] })
    await flushPromises()
    document.body.querySelector<HTMLElement>('tr[id^="responsive-listItem-"]')!.click()
    ;[...document.body.querySelectorAll('button')].find(button => button.textContent?.trim() === 'Cancel')!.click()
    await flushPromises()
    expect(api.getSelectedKeys()).toEqual(['two'])
    expect(wrapper.emitted('confirm')).toBeUndefined()
    wrapper.unmount()
  })

  it('treats Escape as cancel and restores the opening selection', async () => {
    const { wrapper, api } = mountDialog({ multiSelect: true, rememberSelections: true, selectedKeys: ['two'] })
    await flushPromises()
    document.body.querySelectorAll<HTMLElement>('tr[id^="responsive-listItem-"]')[0]!.click()
    expect(api.getSelectedKeys()).toEqual(['two', 'one'])

    document.body.querySelector<HTMLElement>('.sapMDialog')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    await flushPromises()

    expect(api.isOpen()).toBe(false)
    expect(api.getSelectedKeys()).toEqual(['two'])
    expect(wrapper.emitted('confirm')).toBeUndefined()
    expect(wrapper.emitted('cancel')).toHaveLength(1)
    wrapper.unmount()
  })

  it('returns visible selected items but keeps filtered selections in selectedContexts', async () => {
    const { wrapper } = mountDialog({ multiSelect: true, rememberSelections: true, selectedKeys: ['one', 'two'] })
    await flushPromises()
    const search = document.body.querySelector<HTMLInputElement>('.sapMSFI')!
    search.value = 'keyboard'
    search.dispatchEvent(new Event('input', { bubbles: true }))
    await wrapper.vm.$nextTick()
    ;[...document.body.querySelectorAll('button')].find(button => button.textContent?.trim() === 'Select')!.click()
    await flushPromises()
    expect(wrapper.emitted('confirm')?.[0]?.[0]).toMatchObject({ parameters: { selectedItems: [items[0]], selectedContexts: items } })
    wrapper.unmount()
  })

  it('supports growing in threshold sized pages', async () => {
    const manyItems = Array.from({ length: 25 }, (_, index) => ({ id: String(index), name: `Item ${index}`, category: 'Item' }))
    const { wrapper, api } = mountDialog({ items: manyItems, growing: true, growingThreshold: 10 })
    await flushPromises()
    expect(api.getGrowing()).toBe(true)
    expect(api.getGrowingThreshold()).toBe(10)
    expect(document.body.querySelectorAll('tr[id^="responsive-listItem-"]').length).toBe(10)
    // GrowingEnablement trigger of the internal table (TableSelectDialog#setGrowing also sets growingScrollToLoad)
    const trigger = document.body.querySelector<HTMLElement>('.sapMGrowingList > .sapMCLI')!
    const triggerId = trigger.id
    expect(trigger.getAttribute('role')).toBe('button')
    expect(document.getElementById(`${triggerId}Text`)!.textContent).toBe('More')
    expect(document.getElementById(`${triggerId}Info`)!.textContent!.trim()).toBe('[ 10 / 25 ]')
    expect(document.getElementById(`${triggerId}Message`)!.textContent!.trim()).toBe('Load more rows. Currently 10 of 25 rows are available.')
    trigger.click()
    await flushPromises()
    expect(document.body.querySelectorAll('tr[id^="responsive-listItem-"]')).toHaveLength(20)
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await flushPromises()
    expect(document.body.querySelectorAll('tr[id^="responsive-listItem-"]')).toHaveLength(25)
    expect(triggerId).toMatch(/-table-trigger$/)
    expect(document.body.querySelector('.sapMGrowingList')).toBeNull()
    wrapper.unmount()
  })

  it('implements the SelectDialogBase contract including updateDialogAriaDescribedBy', async () => {
    const wrapper = mount(Ui5TableSelectDialog, { attachTo: document.body, props: { id: 'tsd-aria', multiSelect: true, items: [{ id: 'a', cells: ['A'] }, { id: 'b', cells: ['B'] }] } })
    const api = wrapper.vm as unknown as Record<string, (...args: unknown[]) => unknown>
    expect(ui5SelectDialogBaseMetadata.getAllPublicMethods().filter(method => typeof api[method] !== 'function')).toEqual([])
    expect(api.updateDialogAriaDescribedBy!()).toBeDefined()
    expect(wrapper.findComponent({ name: 'Ui5Dialog' }).props('ariaDescribedBy')).toEqual([])
    api.setSelectedKeys!(['a'])
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'Ui5Dialog' }).props('ariaDescribedBy')).toEqual(['tsd-aria-selection-description'])
    api.open!()
    await wrapper.vm.$nextTick()
    // TableSelectDialog#_updateSelectionIndicator texts and the SELECTDIALOGBASE_LISTLABEL table label.
    expect(document.getElementById('tsd-aria-selection-description')?.textContent).toBe('Selected items 1')
    expect(document.querySelector('.sapMListTblCnt .sapMListInfoTBar')?.textContent?.trim()).toBe('Selected: 1')
    expect(document.getElementById(document.querySelector('.sapMListTblCnt .sapMListUl')!.getAttribute('aria-labelledby')!)?.textContent).toBe('Available Items')
    wrapper.unmount()
  })

  it('renders the sticky table, the hidden local busy indicator and forwards setBusy to the dialog with a disabled search field', async () => {
    const { wrapper, api } = mountDialog({ busyIndicatorDelay: 0 })
    await flushPromises()
    const table = document.querySelector<HTMLElement>('[id$="-table"].sapMList')!
    expect(table.classList.contains('sapMSticky4')).toBe(true)
    const indicator = document.querySelector<HTMLElement>('.sapMTableSelectDialogBusyIndicator')!
    expect(indicator.id).toMatch(/-busyIndicator$/)
    expect(indicator.style.display).toBe('none')
    expect(api.getBusy()).toBe(false)
    api.setBusy(true)
    await flushPromises()
    expect(api.getBusy()).toBe(true)
    expect(document.querySelector('.sapMTableSelectDialog [id$="-searchField"]')!.classList.contains('sapMSFDisabled')).toBe(true)
    expect(wrapper.emitted('update:busy')).toEqual([[true]])
    wrapper.unmount()
  })
})
