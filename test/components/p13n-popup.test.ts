import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h, nextTick } from 'vue'
import Ui5P13nPopup from '../../packages/ui5-vue/src/Ui5P13nPopup.vue'

describe('sap.m.p13n.Popup', () => {
  const panels = [{ key: 'columns', title: 'Fields' }, { key: 'sort', title: 'Sort' }]
  async function openPopup(props: Record<string, unknown> = {}, onValidate?: () => boolean | void) {
    const wrapper = mount(Ui5P13nPopup, {
      attachTo: document.body,
      props: { id: 'pop', open: true, title: 'Settings', panels, validateBeforeClose: onValidate, ...props },
      slots: { 'panel-columns': () => h('div', { id: 'pc' }, 'columns'), 'panel-sort': () => h('div', { id: 'ps' }, 'sort') },
    })
    await nextTick()
    await nextTick()
    return wrapper
  }

  it('renders the P13n dialog with the title, the inline tabs and the OK / Cancel footer', async () => {
    const wrapper = await openPopup()
    const dialog = document.querySelector('.sapMP13nPopup')
    expect(dialog).not.toBeNull()
    expect(dialog?.textContent).toContain('Settings')
    expect([...document.querySelectorAll('.sapMP13nPopup .sapMITBItem .sapMITHTextContent')].map(tab => tab.textContent?.trim()).slice(0, 2)).toEqual(['Fields', 'Sort'])
    expect([...document.querySelectorAll('.sapMP13nPopup footer .sapMBtn, .sapMP13nPopup .sapMDialogFooter .sapMBtn')].map(button => button.textContent?.trim())).toEqual(['OK', 'Cancel'])
    expect((document.querySelector('#pc') as HTMLElement).parentElement?.style.display).not.toBe('none')
    expect((document.querySelector('#ps') as HTMLElement).parentElement?.style.display).toBe('none')
    wrapper.unmount()
  })

  it('closes with the reason of the pressed footer button', async () => {
    const wrapper = await openPopup()
    const cancel = document.querySelector('#pop-cancel') as HTMLElement
    cancel.click()
    await new Promise(resolve => setTimeout(resolve, 50))
    expect(wrapper.emitted('close')?.[0]).toEqual([{ reason: 'Cancel' }])
    expect(wrapper.emitted('update:open')?.[0]).toEqual([false])
    wrapper.unmount()
  })

  it('keeps the popup open when validateBeforeClose returns false for OK', async () => {
    const wrapper = await openPopup({}, () => false)
    ;(document.querySelector('#pop-ok') as HTMLElement).click()
    await new Promise(resolve => setTimeout(resolve, 50))
    expect(wrapper.emitted('close')).toBeUndefined()
    wrapper.unmount()
  })

  it('puts the title and the Reset button into one header bar and keeps OK and Cancel in the footer (SAPUI5 1.153)', async () => {
    const wrapper = await openPopup({ enableReset: true, resetEnabled: false })
    expect(document.querySelector('#pop-title')?.textContent?.trim()).toBe('Settings')
    expect(document.querySelector('#pop-resetBtn')?.hasAttribute('disabled')).toBe(true)
    expect([...document.querySelectorAll('#pop-footer .sapMBtn')].map(button => button.textContent?.trim())).toEqual(['OK', 'Cancel'])
    wrapper.unmount()
  })

  it('shows the warning strip and the Reset button on request', async () => {
    const wrapper = await openPopup({ warningText: 'Careful', enableReset: true })
    expect(document.querySelector('#pop-warning')?.textContent).toContain('Careful')
    ;(document.querySelector('#pop-resetBtn') as HTMLElement).click()
    expect(wrapper.emitted('reset')).toHaveLength(1)
    wrapper.unmount()
  })
})

describe('sap.m.p13n.Popup reset wiring and Popover mode', () => {
  it('resets the panels (search and filters) before the reset event', async () => {
    const SelectionPanel = (await import('../../packages/ui5-vue/src/Ui5P13nSelectionPanel.vue')).default
    const wrapper = mount(Ui5P13nPopup, {
      attachTo: document.body,
      props: { id: 'rp', open: true, title: 'S', panels: [{ key: 'c', title: 'Fields' }], enableReset: true },
      slots: { 'panel-c': () => h(SelectionPanel, { id: 'rp-sel', showHeader: true, items: [{ name: 'a', label: 'Alpha', visible: true }, { name: 'b', label: 'Beta', visible: false }] }) },
    })
    await nextTick()
    await nextTick()
    const selection = wrapper.findComponent(SelectionPanel)
    const api = selection.vm as unknown as { model: { searchText: string, showSelectedOnly: boolean } }
    api.model.searchText = 'be'
    api.model.showSelectedOnly = true
    ;(document.querySelector('#rp-resetBtn') as HTMLElement).click()
    await nextTick()
    expect(api.model.searchText).toBe('')
    expect(api.model.showSelectedOnly).toBe(false)
    expect(wrapper.emitted('reset')).toHaveLength(1)
    wrapper.unmount()
  })

  it('renders the same content in a popover for mode Popover', async () => {
    const anchor = document.createElement('button')
    document.body.appendChild(anchor)
    const wrapper = mount(Ui5P13nPopup, {
      attachTo: document.body,
      props: { id: 'pp', open: true, title: 'S', mode: 'Popover', source: anchor, panels: [{ key: 'c', title: 'Fields' }] },
      slots: { 'panel-c': () => h('div', { id: 'ppc' }, 'content') },
    })
    await nextTick()
    await nextTick()
    expect(document.querySelector('.sapMP13nPopupPopover')).not.toBeNull()
    expect(document.querySelector('#ppc')?.textContent).toBe('content')
    expect(document.querySelector('#pp-ok')).not.toBeNull()
    wrapper.unmount()
    anchor.remove()
  })
})
