import type { Ui5BusyDialogPublicApi } from '../../packages/ui5-vue/src/ui5BusyDialog'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5BusyDialog from '../../packages/ui5-vue/src/Ui5BusyDialog.vue'
import { ui5BusyDialogMetadata } from '../../packages/ui5-vue/src/ui5BusyDialogMetadata'

describe('sap.m.BusyDialog', () => {
  it('starts closed and exposes SAP properties, metadata, and a hidden placeholder', () => {
    const wrapper = mount(Ui5BusyDialog, { props: { id: 'busy' } })
    const api = wrapper.vm as unknown as Ui5BusyDialogPublicApi

    expect(wrapper.find('#busy-Dialog').exists()).toBe(false)
    expect(wrapper.get('#busy').classes()).toContain('sapUiHiddenPlaceholder')
    expect(api.getText()).toBe('')
    expect(api.getTitle()).toBe('')
    expect(api.getCustomIconRotationSpeed()).toBe(1000)
    expect(api.getCustomIconWidth()).toBe('44px')
    expect(api.getShowCancelButton()).toBe(false)
    expect(api.getMetadata()).toBe(ui5BusyDialogMetadata)
  })

  it('opens a SAP dialog with the busy indicator, title and text, then closes programmatically', async () => {
    const wrapper = mount(Ui5BusyDialog, { attachTo: document.body, props: { id: 'busy-open', title: 'Loading', text: 'Please wait' } })
    const api = wrapper.vm as unknown as Ui5BusyDialogPublicApi

    api.open()
    await flushPromises()
    expect(document.body.querySelector('#busy-open-Dialog.sapMBusyDialog')).not.toBeNull()
    expect(document.body.querySelector('#busy-open-Dialog-title')?.textContent).toBe('Loading')
    expect(document.body.querySelector('#busy-open-TextLabel')?.textContent).toContain('Please wait')
    expect(document.body.querySelector('#busy-open-busyInd')).not.toBeNull()
    expect(document.body.querySelector('#busy-open-Dialog')?.getAttribute('aria-labelledby')).toBe('busy-open-Dialog-title busy-open-TextLabel')
    api.close()
    await flushPromises()
    expect(wrapper.emitted('close')?.[0]?.[0]).toMatchObject({ parameters: { cancelPressed: false } })
    expect(document.body.querySelector('#busy-open-Dialog')).toBeNull()
    wrapper.unmount()
  })

  it('blocks Escape without cancellation and treats enabled Escape cancellation as user close', async () => {
    const wrapper = mount(Ui5BusyDialog, { attachTo: document.body, props: { id: 'busy-cancel' } })
    const api = wrapper.vm as unknown as Ui5BusyDialogPublicApi

    api.open()
    await flushPromises()
    document.querySelector('#busy-cancel-Dialog')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await wrapper.vm.$nextTick()
    expect(document.body.querySelector('#busy-cancel-Dialog')).not.toBeNull()
    expect(wrapper.emitted('close')).toBeUndefined()

    expect(document.body.querySelector('#busy-cancel-Dialog')?.classList).toContain('sapMBusyDialog-Light')
    expect(document.body.querySelector('#busy-cancel-Dialog')?.getAttribute('aria-labelledby')).toBe('busy-cancel-busyTitleText')
    expect(document.getElementById('busy-cancel-busyTitleText')?.textContent).toBe('Busy')

    api.setShowCancelButton(true)
    await flushPromises()
    expect(document.body.querySelector('#busy-cancelbusyCancelBtn')?.textContent).toContain('Cancel')
    document.querySelector('#busy-cancel-Dialog')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await flushPromises()
    expect(wrapper.emitted('close')?.[0]?.[0]).toMatchObject({ parameters: { cancelPressed: true } })
    expect(document.body.querySelector('#busy-cancel-Dialog')).toBeNull()
    wrapper.unmount()
  })

  it('supports association and style class methods', () => {
    const wrapper = mount(Ui5BusyDialog)
    const api = wrapper.vm as unknown as Ui5BusyDialogPublicApi
    const label = { getId: () => 'loading-label' }

    api.addAriaLabelledBy(label).addStyleClass('custom-dialog')
    expect(api.getAriaLabelledBy()).toEqual(['loading-label'])
    expect(api.hasStyleClass('custom-dialog')).toBe(true)
    expect(api.removeAriaLabelledBy('loading-label')).toBe('loading-label')
    api.toggleStyleClass('custom-dialog', false)
    expect(api.hasStyleClass('custom-dialog')).toBe(false)
  })
})
