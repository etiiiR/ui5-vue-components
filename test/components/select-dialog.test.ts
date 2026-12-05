import type { Ui5SelectDialogPublicApi } from '../../packages/ui5-vue/src/ui5SelectDialog'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Ui5Dialog from '../../packages/ui5-vue/src/Ui5Dialog.vue'
import Ui5SelectDialog from '../../packages/ui5-vue/src/Ui5SelectDialog.vue'
import { ui5SelectDialogMetadata } from '../../packages/ui5-vue/src/ui5SelectDialogMetadata'

const items = [
  { id: 'alpha', title: 'Alpha', description: 'First item' },
  { id: 'beta', title: 'Beta', description: 'Second item' },
]

function mountOpenDialog(props: Record<string, unknown> = {}) {
  const wrapper = mount(Ui5SelectDialog, { props: { title: 'Choose', items, open: true, ...props } })
  return { wrapper, api: wrapper.vm as unknown as Ui5SelectDialogPublicApi }
}

function dialogElement() {
  return document.body.querySelector<HTMLElement>('.sapMDialog')!
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('sap.m.SelectDialog', () => {
  it('renders the search field in the -subHeader Bar and items as StandardListItems like SelectDialog#init', async () => {
    const { wrapper } = mountOpenDialog({ id: 'sd' })
    await flushPromises()

    const subHeader = document.getElementById('sd-subHeader')
    expect(subHeader?.classList).toContain('sapMIBar')
    expect(subHeader?.querySelector('.sapMBarPH .sapMSF')).not.toBeNull()
    const firstItem = document.querySelector('.sapMList li.sapMSLI')!
    expect(firstItem.querySelector('.sapMSLIDiv > .sapMSLITitle')?.textContent?.trim()).toBe('Alpha')
    expect(firstItem.querySelector('.sapMSLIDiv > .sapMSLIDescription')?.textContent?.trim()).toBe('First item')
    expect(firstItem.querySelector('.sapMLIBTitle')).toBeNull()
    wrapper.unmount()
  })

  it('exposes SelectDialog metadata and renders search/list structure in a Dialog', async () => {
    const { wrapper, api } = mountOpenDialog()
    await flushPromises()

    expect(api.getMetadata()).toBe(ui5SelectDialogMetadata)
    expect(api.isA(['sap.m.SelectDialog', 'sap.m.SelectDialogBase', 'sap.ui.core.Control'])).toBe(true)
    expect(api.isOpen()).toBe(true)
    expect(dialogElement().getAttribute('aria-modal')).toBe('true')
    expect(dialogElement().querySelectorAll('.sapMLIBFocusable')).toHaveLength(2)
    expect(dialogElement().querySelector('input')).not.toBeNull()
    expect(dialogElement().textContent).toContain('Choose')
    expect(wrapper.emitted('update:open')).toBeUndefined()
  })

  it('filters the local items from open(searchValue) and exposes their selection', async () => {
    const { wrapper, api } = mountOpenDialog({ open: false })
    api.open('Beta')
    await wrapper.vm.$nextTick()
    await flushPromises()

    expect(dialogElement().querySelectorAll('.sapMLIBFocusable')).toHaveLength(1)
    expect(dialogElement().textContent).toContain('Beta')
    expect(dialogElement().textContent).not.toContain('Alpha')
    api.setSelectedKeys(['beta'])
    expect(api.getSelectedItem()).toMatchObject({ id: 'beta' })
    expect(api.getSelectedItems()).toMatchObject([{ id: 'beta' }])
  })

  it('renders the SelectDialog custom header, footer buttons and search label like SelectDialog#init', async () => {
    const { wrapper } = mountOpenDialog({ id: 'sd', showClearButton: true })
    await flushPromises()
    const header = document.getElementById('sd-dialog-header')!
    expect(header.classList).toContain('sapMHeader-CTX')
    expect(header.querySelector('#sd-dialog-title')?.textContent?.trim()).toBe('Choose')
    expect(header.querySelector('#sd-clear')?.textContent?.trim()).toBe('Clear')
    expect(document.getElementById('sd-dialog')?.getAttribute('aria-labelledby')).toContain('sd-dialog-title')
    expect(document.getElementById('sd-cancel')?.textContent?.trim()).toBe('Cancel')
    expect(document.getElementById('sd-ok')).toBeNull()
    const searchLabel = document.querySelector('#sd-searchField [aria-labelledby]')?.getAttribute('aria-labelledby')
    expect(document.getElementById(searchLabel!)?.textContent).toBe('Search')
    wrapper.unmount()
  })

  it('passes the SelectDialog#init dialog defaults: 2000px content height, desktop-only drag/resize, phone stretch', async () => {
    const desktop = mountOpenDialog({ draggable: true, resizable: true })
    const desktopDialog = desktop.wrapper.getComponent(Ui5Dialog)
    expect(desktopDialog.props()).toMatchObject({ contentHeight: '2000px', draggable: true, resizable: true, stretch: false })
    desktop.wrapper.unmount()

    const userAgent = vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)')
    Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, get: () => 5 })
    try {
      const phone = mountOpenDialog({ draggable: true, resizable: true })
      expect(phone.wrapper.getComponent(Ui5Dialog).props()).toMatchObject({ draggable: false, resizable: false, stretch: true })
      phone.wrapper.unmount()
    }
    finally {
      userAgent.mockRestore()
      Reflect.deleteProperty(navigator, 'maxTouchPoints')
    }
  })

  it('confirms and closes immediately after a single item selection', async () => {
    const { wrapper } = mountOpenDialog()
    await flushPromises()
    const firstItem = dialogElement().querySelector<HTMLElement>('.sapMLIBFocusable')!
    firstItem.click()
    await wrapper.vm.$nextTick()
    await flushPromises()

    expect(wrapper.emitted('confirm')?.[0]?.[0]).toMatchObject({ parameters: { selectedItem: { id: 'alpha' }, selectedItems: [{ id: 'alpha' }] } })
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false])
    expect(dialogElement()).toBeNull()
  })

  it('keeps multi-selection open until confirm and clears transient selection after confirmation', async () => {
    const { wrapper, api } = mountOpenDialog({ multiSelect: true })
    await flushPromises()
    api.setSelectedKeys(['alpha', 'beta'])
    await wrapper.vm.$nextTick()
    // SelectDialog#_updateSelectionIndicator and the SELECTDIALOGBASE_LISTLABEL list label.
    expect(document.body.querySelector('.sapMListInfoTBarContainer > .sapMListInfoTBar.sapMTB-Info-CTX')?.textContent?.trim()).toBe('Selected: 2')
    expect([...document.body.querySelectorAll('.sapUiInvisibleText')].map(node => node.textContent)).toEqual(expect.arrayContaining(['Available Items', 'Selected items 2']))
    // SelectDialog#_getOkButton (-ok, SELECT_CONFIRM_BUTTON) and the custom header Title (-dialog-title).
    const confirmButton = [...document.body.querySelectorAll('button')].find(button => button.textContent?.trim() === 'Select')!
    expect(confirmButton.closest('[id$="-ok"]')).not.toBeNull()
    confirmButton.click()
    await wrapper.vm.$nextTick()
    await flushPromises()

    expect(wrapper.emitted('confirm')?.[0]?.[0]).toMatchObject({ parameters: { selectedItems: [{ id: 'alpha' }, { id: 'beta' }] } })
    expect(api.getSelectedKeys()).toEqual([])
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false])
    expect(wrapper.findComponent(Ui5Dialog).exists()).toBe(true)
  })

  it('restores the opening selection and emits cancel when cancelled', async () => {
    const { wrapper, api } = mountOpenDialog({ selectedKeys: ['alpha'] })
    await flushPromises()
    api.setSelectedKeys(['beta'])
    const cancelButton = [...document.body.querySelectorAll('button')].find(button => button.textContent?.trim() === 'Cancel')!
    cancelButton.click()
    await wrapper.vm.$nextTick()
    await flushPromises()

    expect(api.getSelectedKeys()).toEqual(['alpha'])
    expect(wrapper.emitted('cancel')).toHaveLength(1)
    expect(wrapper.emitted('confirm')).toBeUndefined()
  })

  it('emits search and liveChange with UI5-shaped parameters', async () => {
    const { wrapper, api } = mountOpenDialog()
    api.open('Alpha')
    await wrapper.vm.$nextTick()
    const input = dialogElement().querySelector<HTMLInputElement>('input')!
    input.value = 'Beta'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await new Promise(resolve => setTimeout(resolve, 350))
    await flushPromises()

    expect(wrapper.emitted('liveChange')?.[0]?.[0]).toMatchObject({ parameters: { value: 'Beta', itemsBinding: undefined } })
    expect(dialogElement().textContent).toContain('Beta')
  })

  it('provides managed property and aggregation methods for Vue consumers', async () => {
    const { wrapper, api } = mountOpenDialog({ open: false })
    api.setTitle('Select a record')
    api.setNoDataText('Nothing here')
    api.setProperty('searchPlaceholder', 'Find')
    api.addItem({ id: 'gamma', title: 'Gamma' })

    expect(api.getTitle()).toBe('Choose')
    expect(api.getProperty('open')).toBe(false)
    expect(api.getItems().map(item => item.id)).toEqual(['alpha', 'beta', 'gamma'])
    expect(wrapper.emitted('update:title')).toEqual([['Select a record']])
    expect(wrapper.emitted('update:noDataText')).toEqual([['Nothing here']])
    expect(wrapper.emitted('update:searchPlaceholder')).toEqual([['Find']])
    expect(wrapper.emitted('update:items')?.at(-1)).toEqual([[...items, { id: 'gamma', title: 'Gamma' }]])
  })
})
