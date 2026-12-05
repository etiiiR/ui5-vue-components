import type { Ui5PdfViewerPublicApi } from '../../packages/ui5-vue/src/ui5PdfViewer'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Ui5PdfViewer from '../../packages/ui5-vue/src/Ui5PdfViewer.vue'

const source = 'https://example.com/sample.pdf'

function setPdfViewerEnabled(value: boolean) {
  Object.defineProperty(navigator, 'pdfViewerEnabled', { configurable: true, get: () => value })
}

describe('sap.m.PDFViewer', () => {
  beforeEach(() => {
    // Desktop device (Device.system.desktop): a fine pointer that can hover.
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({ matches: query.includes('pointer: fine'), media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  })
  afterEach(() => {
    Reflect.deleteProperty(navigator, 'pdfViewerEnabled')
    vi.restoreAllMocks()
  })

  it('renders the PDFViewerRenderer toolbar with the Download OverflowToolbarButton in Link mode', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    const wrapper = mount(Ui5PdfViewer, { props: { id: 'pv', source, displayType: 'Link', title: 'Invoice' } })
    const viewer = wrapper.get('#pv')
    expect(viewer.attributes()).toMatchObject({ 'role': 'document', 'aria-label': 'PDF Viewer' })
    // Link mode never embeds the document, so the control height is auto.
    expect(viewer.attributes('style')).toContain('height: auto')
    expect(wrapper.get('#pv-overflowToolbar.sapMOTB').classes()).toContain('sapUiTinyMarginBottom')
    expect(wrapper.get('#pv-overflowToolbar-title').text()).toBe('Invoice')
    const download = wrapper.get('#pv-toolbarDownloadButton')
    expect(download.attributes('title')).toBe('Download')
    expect(wrapper.find('iframe').exists()).toBe(false)
    await download.trigger('click')
    expect(open).toHaveBeenCalledWith(source, '_blank', 'noopener,noreferrer')
  })

  it('shows the non-trusted IllustratedMessage with a Download button for untrusted embedded sources', () => {
    setPdfViewerEnabled(true)
    const wrapper = mount(Ui5PdfViewer, { props: { id: 'pv', source, displayType: 'Embedded' } })
    const message = wrapper.get('.sapMPDFViewerNonTrustedIllustratedMessage .sapMIllustratedMessage')
    const messageText = message.text().replace(/\u00A0/g, ' ')
    expect(messageText).toContain('The PDF cannot be displayed')
    expect(messageText).toContain('Download the file to view it.')
    expect(wrapper.get('#pv-popupDownloadButton').text()).toBe('Download')
    expect(wrapper.find('iframe').exists()).toBe(false)
  })

  it('embeds trusted sources in an iframe with #view=FitH and fires loaded after a successful fetch', async () => {
    setPdfViewerEnabled(true)
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('', { status: 200 }))
    const wrapper = mount(Ui5PdfViewer, { props: { id: 'pv', source: `${source}#page=2`, displayType: 'Embedded', isTrustedSource: true } })
    const frame = wrapper.get('#pv-iframe.sapMPDFViewerContent')
    expect(frame.attributes('src')).toBe(`${source}#view=FitH`)
    expect(frame.classes()).toEqual(expect.arrayContaining(['sapMPDFViewerLoading', 'sapMPDFViewerReducedContent']))
    expect(frame.attributes('aria-label')).toBe('PDF Viewer Content')
    await frame.trigger('load')
    await flushPromises()
    expect(wrapper.emitted('loaded')).toHaveLength(1)
    expect(wrapper.get('#pv-iframe').classes()).not.toContain('sapMPDFViewerLoading')
  })

  it('switches to the error IllustratedMessage and disables Download when loading fails', async () => {
    setPdfViewerEnabled(true)
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('', { status: 404 }))
    const wrapper = mount(Ui5PdfViewer, { props: { id: 'pv', source, displayType: 'Embedded', isTrustedSource: true, errorPlaceholderMessage: 'Not available' } })
    await wrapper.get('#pv-iframe').trigger('load')
    await flushPromises()
    expect(wrapper.emitted('error')).toHaveLength(1)
    expect(wrapper.get('.sapMPDFViewerError.sapMPDFViewerEmbeddedContent').text().replace(/\u00A0/g, ' ')).toContain('Not available')
    expect(wrapper.get('#pv-toolbarDownloadButton').attributes('disabled')).toBeDefined()
  })

  it('renders the error message when the browser has no PDF plug-in', () => {
    setPdfViewerEnabled(false)
    const wrapper = mount(Ui5PdfViewer, { props: { source, displayType: 'Embedded', isTrustedSource: true } })
    // IllustratedMessage keeps the last word on the line with a non-breaking space.
    expect(wrapper.get('.sapMPDFViewerError').text().replace(/\u00A0/g, ' ')).toContain('The PDF file could not be loaded.')
  })

  it('exposes width, height and source setters', () => {
    const wrapper = mount(Ui5PdfViewer, { props: { source } })
    const api = wrapper.vm as unknown as Ui5PdfViewerPublicApi
    expect(api.setSource('https://example.com/other.pdf').getSource()).toBe('https://example.com/other.pdf')
    expect(api.setWidth('20rem').getWidth()).toBe('20rem')
    expect(api.setHeight('10rem').getHeight()).toBe('10rem')
    expect(wrapper.emitted('update:source')).toEqual([['https://example.com/other.pdf']])
  })

  it('opens trusted embeddable sources in the desktop popup with popupButtons, Download and Close (_openOnDesktop)', async () => {
    setPdfViewerEnabled(true)
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('', { status: 200 }))
    const wrapper = mount(Ui5PdfViewer, {
      props: { id: 'pv', source, displayType: 'Embedded', isTrustedSource: true, title: 'Invoice' },
      slots: { popupButtons: '<button id="custom-popup-button" type="button">Approve</button>' },
      attachTo: document.body,
    })
    const api = wrapper.vm as unknown as Ui5PdfViewerPublicApi
    await flushPromises()
    expect(document.querySelector('#pv-popup')).toBeNull()
    expect(document.body.querySelector('#pv-overflowToolbar')).not.toBeNull()
    api.open()
    await flushPromises()
    await new Promise(resolve => setTimeout(resolve, 100))
    await flushPromises()
    const popup = document.querySelector<HTMLElement>('#pv-popup')!
    expect(popup.classList).toContain('sapUiContentPadding')
    expect(popup.textContent).toContain('Invoice')
    // The viewer itself moves into the popup at 100% and without its toolbar.
    const viewer = popup.querySelector<HTMLElement>('#pv[role="document"]')!
    expect(viewer.style.width).toBe('100%')
    expect(viewer.style.height).toBe('100%')
    expect(viewer.querySelector('#pv-overflowToolbar')).toBeNull()
    expect(viewer.querySelector('#pv-iframe')).not.toBeNull()
    const buttons = [...popup.querySelectorAll('#custom-popup-button, #pv-popupDownloadButton, #pv-popup-popupCloseButton')].map(button => button.textContent?.trim())
    expect(buttons).toEqual(['Approve', 'Download', 'Close'])
    popup.querySelector<HTMLElement>('#pv-popup-popupCloseButton')!.click()
    await flushPromises()
    await new Promise(resolve => setTimeout(resolve, 400))
    await flushPromises()
    expect(document.body.querySelector('#pv-overflowToolbar')).not.toBeNull()
    wrapper.unmount()
  })

  it('opens untrusted or Link sources in a new window instead (_openOnMobile)', () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    const wrapper = mount(Ui5PdfViewer, { props: { source, displayType: 'Embedded' } })
    ;(wrapper.vm as unknown as Ui5PdfViewerPublicApi).open()
    expect(open).toHaveBeenCalledWith(source, '_blank', 'noopener,noreferrer')
  })
})
