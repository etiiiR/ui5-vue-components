import type { Ui5SelectionDetailsPublicApi, Ui5SelectionDetailsSelectionEvent } from '../../packages/ui5-vue/src/ui5SelectionDetails'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import Ui5SelectionDetails from '../../packages/ui5-vue/src/Ui5SelectionDetails.vue'
import { ui5SelectionDetailsMetadata } from '../../packages/ui5-vue/src/ui5SelectionDetailsMetadata'
import { visibleText } from '../helpers/visibleText'

const items = [{ id: 'revenue', title: 'Revenue', lines: [{ label: 'Quarter', value: 'Q4' }, { label: 'Amount', value: 120, unit: 'EUR' }] }]

describe('sap.m.SelectionDetails', () => {
  it('renders a disabled toolbar button when there are no items', () => {
    const wrapper = mount(Ui5SelectionDetails)
    expect(wrapper.find('button').attributes('disabled')).toBeDefined()
    // SelectionDetails#_updateButton: SELECTIONDETAILS_BUTTON_TEXT as text and tooltip, no popup flag on the Transparent button.
    expect(visibleText(wrapper.find('button'))).toBe('Details')
    expect(wrapper.find('button').attributes('title')).toBe('Details')
  })

  it('opens a popover with selection detail lines and UI5 identity', async () => {
    const wrapper = mount(Ui5SelectionDetails, { props: { items } })
    const api = wrapper.vm as unknown as Ui5SelectionDetailsPublicApi
    await wrapper.find('button').trigger('click')
    await flushPromises()

    expect(api.isOpen()).toBe(true)
    expect(api.isEnabled()).toBe(true)
    expect(api.getMetadata()).toBe(ui5SelectionDetailsMetadata)
    expect(api.isA(['sap.m.SelectionDetails', 'sap.ui.core.Control'])).toBe(true)
    expect(document.body.textContent).toContain('Revenue')
    expect(document.body.textContent).toContain('120')
    expect(visibleText(wrapper.find('button'))).toBe('Details (1)')
    const popover = document.body.querySelector('.sapMSD')!
    expect(popover.querySelector('.sapMNav .sapMPage .sapUiFixFlex [id$="-list"] .sapMLIB .sapMLIBContent .sapMSDItemLines .sapMSDItemLine .sapMSDItemLineLabel')).not.toBeNull()
    api.close()
    await flushPromises()
    expect(api.isOpen()).toBe(false)
    expect(wrapper.emitted('beforeClose')?.[0]?.[0]).toMatchObject({ type: 'beforeClose', parameters: {} })
  })

  it('marks items with sapMSDItem and adds the phone page header with a decline close button like SelectionDetails', async () => {
    const desktop = mount(Ui5SelectionDetails, { props: { id: 'sdd', items } })
    await desktop.find('button').trigger('click')
    await flushPromises()
    // SelectionDetailsListItemRenderer.renderLIAttributes
    expect(document.querySelector('#sdd-list li.sapMLIB')?.classList).toContain('sapMSDItem')
    expect(document.querySelector('#sdd-page .sapMSDPageHeader')).toBeNull()
    desktop.unmount()

    const userAgent = vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)')
    Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, get: () => 5 })
    try {
      const phone = mount(Ui5SelectionDetails, { props: { id: 'sdp', items } })
      const api = phone.vm as unknown as Ui5SelectionDetailsPublicApi
      await phone.find('button').trigger('click')
      await flushPromises()
      // SelectionDetails#_getInitialPage / _getPageToolbar on Device.system.phone
      const header = document.querySelector<HTMLElement>('#sdp-page .sapMSDPageHeader')!
      const close = header.querySelector<HTMLElement>('.sapMBtn')!
      expect(close.querySelector('.sapUiIcon')?.getAttribute('data-sap-ui-icon-content')).toBeTruthy()
      close.click()
      await flushPromises()
      expect(api.isOpen()).toBe(false)
      phone.unmount()
    }
    finally {
      userAgent.mockRestore()
      Reflect.deleteProperty(navigator, 'maxTouchPoints')
    }
  })

  it('renders list actions in the page footer toolbar, action groups as navigation items and item actions like SelectionDetails', async () => {
    const navItem = { id: 'nav', enableNav: true, lines: [{ label: 'Revenue', value: 5, unit: 'EUR', lineMarker: '<svg width="16" height="16"><line x1="0" x2="16" y1="8" y2="8" stroke="red"></line></svg>' }], actions: [{ id: 'ia', text: 'Inspect' }] }
    const wrapper = mount(Ui5SelectionDetails, { props: { id: 'sd', items: [navItem], actions: [{ id: 'a', text: 'Share' }], actionGroups: [{ id: 'g', text: 'Group' }] } })
    await wrapper.find('button').trigger('click')
    await flushPromises()
    const item = document.getElementById('sd-item-nav')!
    expect(item.classList).toContain('sapMLIBTypeNavigation')
    expect(item.querySelector('.sapMSDItemLineValue')?.textContent?.replaceAll('\u00A0', ' ').trim()).toBe('5 EUR')
    expect(item.querySelector('.sapMSDItemLineValue')?.classList).toContain('sapMSDItemLineBold')
    expect(item.querySelector('.sapMSDItemLineMarkerContainer svg')).not.toBeNull()
    expect(item.querySelector('.sapMSDItemActions #nav-action-toolbar #nav-action-0')?.textContent?.trim()).toBe('Inspect')
    expect(document.querySelector('.sapMPage footer #sd-action-toolbar #sd-action-0, .sapMPage #sd-action-toolbar #sd-action-0')?.textContent?.trim()).toBe('Share')
    expect(document.getElementById('sd-actionGroup-0')?.className).toContain('sapMSDFirstActionGroup')

    ;(item.querySelector('.sapMLIBContent') as HTMLElement).click()
    expect(wrapper.emitted('navigate')?.[0]?.[0]).toMatchObject({ parameters: { item: navItem, direction: 'to' } })
    ;(document.getElementById('nav-action-0') as HTMLElement).click()
    expect(wrapper.emitted('actionPress')?.[0]?.[0]).toMatchObject({ parameters: { level: 'Item', items: [navItem] } })
    expect(wrapper.emitted('navigate')).toHaveLength(1)
    wrapper.unmount()
  })

  it('navigates to a content page with a back-button header and fires navigate back like SelectionDetails#navTo', async () => {
    const navItem = { id: 'nav', enableNav: true, lines: [{ label: 'Revenue', value: 5 }] }
    const wrapper = mount(Ui5SelectionDetails, { props: { id: 'sdn', items: [navItem] } })
    const api = wrapper.vm as unknown as Ui5SelectionDetailsPublicApi
    await wrapper.find('button').trigger('click')
    await flushPromises()
    ;(document.querySelector('#sdn-item-nav .sapMLIBContent') as HTMLElement).click()
    const content = h('div', { class: 'detail-content' }, 'Detail body')
    api.navTo('Revenue details', content)
    await flushPromises()

    const header = document.querySelector('[id^="sdn-page-for-"] .sapMSDPageHeader')!
    expect(header.textContent).toContain('Revenue details')
    expect(header.querySelector('button')?.getAttribute('title')).toBe('Back')
    expect(document.querySelector('[data-nav-page="active"] .detail-content')?.textContent).toBe('Detail body')

    header.querySelector('button')!.click()
    await flushPromises()
    expect(wrapper.emitted('navigate')?.at(-1)?.[0]).toMatchObject({ parameters: { item: navItem, direction: 'back', content } })
    expect(document.querySelector('[data-nav-page="active"] #sdn-list')).not.toBeNull()
    wrapper.unmount()
  })

  it('updates item aggregation and wrap-label state through the exposed API', async () => {
    const wrapper = mount(Ui5SelectionDetails, { props: { items } })
    const api = wrapper.vm as unknown as Ui5SelectionDetailsPublicApi
    const added = { id: 'margin', title: 'Margin', lines: [{ label: 'Percent', value: 30 }] }
    api.addItem(added)
    api.setWrapLabels(true)
    await wrapper.vm.$nextTick()
    await wrapper.find('button').trigger('click')
    await flushPromises()

    expect(api.getItems()).toHaveLength(2)
    expect(api.getWrapLabels()).toBe(true)
    expect(document.body.querySelector('.sapMSD.sapMSDWrapLabels')).not.toBeNull()
    expect(wrapper.emitted('update:items')?.[0]).toEqual([[...items, added]])
    expect(api.removeItem(added)).toEqual(added)
    expect(api.removeAllItems()).toEqual(items)
    expect(api.isEnabled()).toBe(false)
  })

  it('emits action and before-open events as UI5 event objects', async () => {
    const action = { id: 'export', text: 'Export' }
    const wrapper = mount(Ui5SelectionDetails, { props: { items, actions: [action] } })
    await wrapper.find('button').trigger('click')
    await flushPromises()
    expect(wrapper.emitted('beforeOpen')?.[0]?.[0]).toMatchObject({ type: 'beforeOpen', parameters: {} })
    const exportButton = [...document.body.querySelectorAll('button')].find(button => button.textContent?.trim() === 'Export')!
    exportButton.click()
    expect(wrapper.emitted('actionPress')?.[0]?.[0]).toMatchObject({ parameters: { action, items, level: 'List' } })
  })

  it('connects a selection-change source to the registered item factory', () => {
    const wrapper = mount(Ui5SelectionDetails, { props: { items } })
    const api = wrapper.vm as unknown as Ui5SelectionDetailsPublicApi
    let changeHandler: ((event: Ui5SelectionDetailsSelectionEvent) => void) | undefined
    const listener = {
      attachEvent: (_eventId: string, handler: (event: Ui5SelectionDetailsSelectionEvent) => void) => changeHandler = handler,
      detachEvent: (_eventId: string, handler: (event: Ui5SelectionDetailsSelectionEvent) => void) => {
        if (changeHandler === handler)
          changeHandler = undefined
      },
    }
    const factoryContext = { source: 'chart' }
    const factory = vi.fn((displayData?: unknown[]) => ({ id: 'factory-item', title: String(displayData?.[0]) }))
    api.attachSelectionHandler('selectionChanged', listener)
    api.registerSelectionDetailsItemFactory(factoryContext, factory)
    changeHandler?.({ getParameter: name => name === 'data' ? [{ displayData: ['Selected segment'], data: [{ amount: 17 }] }] : undefined })

    expect(factory).toHaveBeenCalledWith(['Selected segment'], [{ amount: 17 }], undefined, factoryContext, undefined)
    expect(api.getItems()).toEqual([{ id: 'factory-item', title: 'Selected segment' }])
    expect(wrapper.emitted('beforeUpdate')).toHaveLength(1)
    expect(wrapper.emitted('afterUpdate')).toHaveLength(1)
    api.detachSelectionHandler()
    expect(changeHandler).toBeUndefined()
  })

  it('exposes the full SAPUI5 1.153 API with UI5 singular aggregation names', () => {
    const api = mount(Ui5SelectionDetails).vm as unknown as Record<string, unknown>
    expect(ui5SelectionDetailsMetadata.getAllPublicMethods().filter(method => typeof api[method] !== 'function')).toEqual([])
    expect(api.addAction).toBeTypeOf('function')
    expect(api.addActions).toBeUndefined()
  })

  it('manages items and actions through the aggregation API and forwards popover modality', async () => {
    const wrapper = mount(Ui5SelectionDetails, { props: { items } })
    const api = wrapper.vm as unknown as Ui5SelectionDetailsPublicApi
    const first = { id: 'first', title: 'First' }
    api.insertItem(first, 0)
    expect(api.getItems().map(item => item.id)).toEqual(['first', 'revenue'])
    expect(wrapper.emitted('update:items')?.at(-1)?.[0]).toHaveLength(2)
    const approve = { id: 'approve', text: 'Approve' }
    const reject = { id: 'reject', text: 'Reject' }
    api.addAction(approve).insertAction(reject, 0)
    expect(api.getActions()).toEqual([reject, approve])
    expect(api.indexOfAction(approve)).toBe(1)
    expect(api.removeAction(reject)).toBe(reject)
    expect(api.removeAllActions()).toEqual([approve])
    expect(api.destroyActions().getActions()).toEqual([])
    api.setPopoverModal(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'Ui5Popover' }).props('modal')).toBe(true)
  })
})
