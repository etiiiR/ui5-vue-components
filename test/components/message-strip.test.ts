import type { Ui5MessageStripCloseEvent, Ui5MessageStripPublicApi } from '../../packages/ui5-vue/src/ui5MessageStrip'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { ui5MessageStripMetadata } from '../../packages/ui5-vue/src/ui5MessageStrip'
import Ui5MessageStrip from '../../packages/ui5-vue/src/Ui5MessageStrip.vue'

describe('sap.m.MessageStrip', () => {
  it('renders the SAP root, default type, text and accessible description', () => {
    const wrapper = mount(Ui5MessageStrip, { props: { text: 'Saved.' } })

    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMMsgStrip', 'sapMMsgStripInformation']))
    expect(wrapper.attributes('role')).toBe('note')
    expect(wrapper.text()).toContain('Saved.')
    expect((wrapper.vm as unknown as Ui5MessageStripPublicApi).getAccessibilityInfo()).toEqual({ description: 'Message Strip Information Saved.' })
  })

  it('maps semantic types, icon visibility, custom icons and color scheme classes', () => {
    const wrapper = mount(Ui5MessageStrip, { props: { text: 'Failed', type: 'Error', showIcon: true, customIcon: 'sap-icon://alert', colorSet: 'ColorSet2', colorScheme: 4 } })

    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMMsgStripColorSet2', 'sapMMsgStripColorScheme4']))
    expect(wrapper.find('.sapMMsgStripIcon .sapUiIcon').attributes('data-sap-ui-icon-content')).toBeDefined()
  })

  it('applies custom color-set palette tokens and falls back to scheme 1 for invalid values', () => {
    const wrapper = mount(Ui5MessageStrip, { props: { text: 'Palette', colorSet: 'ColorSet2', colorScheme: 40 } })

    expect(wrapper.classes()).toContain('sapMMsgStripColorScheme1')
    expect((wrapper.element as HTMLElement).style.backgroundColor).toBe('var(--sapIndicationColor_1b_Background)')
    expect((wrapper.element as HTMLElement).style.borderColor).toBe('var(--sapIndicationColor_1b_BorderColor)')
  })

  it('supports the default link aggregation through the Vue API', async () => {
    const wrapper = mount(Ui5MessageStrip, { props: { text: 'Read the notes.' } })
    const api = wrapper.vm as unknown as Ui5MessageStripPublicApi

    api.setLink('Learn more')
    await nextTick()
    expect(api.getLink()).toBe('Learn more')
    expect(wrapper.text()).toContain('Learn more')
    expect(wrapper.emitted('update:link')).toEqual([['Learn more']])
    api.destroyLink()
    await nextTick()
    expect(api.getLink()).toBe(null)
    expect(wrapper.text()).not.toContain('Learn more')
  })

  it('renders only the supported formatted tags and safely removes scripts', () => {
    const wrapper = mount(Ui5MessageStrip, { props: { text: '<strong>Saved</strong><script>alert(1)</script>', enableFormattedText: true } })

    expect(wrapper.get('.sapMFT').element.innerHTML).toBe('<strong>Saved</strong>')
  })

  it('uses translated accessibility strings from the document language', () => {
    const previousLanguage = document.documentElement.lang
    document.documentElement.lang = 'de'
    const wrapper = mount(Ui5MessageStrip, { props: { text: 'Gespeichert', type: 'Success', showCloseButton: true } })

    expect(wrapper.attributes('aria-roledescription')).toBe('Informationsleiste')
    expect(wrapper.get('.sapUiPseudoInvisibleText').text()).toBe('Meldungsleiste für Erfolg Schließbar')
    expect(wrapper.get('button').attributes('aria-label')).toBe('Erfolgsmeldungsleiste schließen')
    expect((wrapper.vm as unknown as Ui5MessageStripPublicApi).getAccessibilityInfo().description).toBe('Meldungsleiste für Erfolg Gespeichert Schließbar')
    wrapper.unmount()
    document.documentElement.lang = previousLanguage
  })

  it('fires a UI5-style close event once and mirrors visible=false', async () => {
    const wrapper = mount(Ui5MessageStrip, { props: { text: 'Closable', showCloseButton: true } })
    const api = wrapper.vm as unknown as Ui5MessageStripPublicApi
    const listener = vi.fn()
    api.attachClose('payload', listener)
    // SAP sets the MESSAGE_STRIP_TITLE tooltip on the internal close button.
    expect(wrapper.get('button').attributes('title')).toBe('Close')

    await wrapper.get('button').trigger('click')

    expect(wrapper.emitted('update:visible')).toEqual([[false]])
    expect(wrapper.emitted('close')).toHaveLength(1)
    expect(listener).toHaveBeenCalledOnce()
    expect((listener.mock.contexts[0] as Ui5MessageStripPublicApi).getId()).toBe(api.getId())
    const event = listener.mock.calls[0][0] as Ui5MessageStripCloseEvent
    expect(event.getSource().getId()).toBe(api.getId())
    expect(listener.mock.calls[0][1]).toBe('payload')
    expect(wrapper.find('.sapMMsgStrip').exists()).toBe(false)
    api.close()
    expect(wrapper.emitted('close')).toHaveLength(2)
  })

  it('waits for the closing transition before hiding and firing close', () => {
    const documentElement = document.documentElement
    const previousMode = documentElement.getAttribute('data-sap-ui-animation-mode')
    documentElement.setAttribute('data-sap-ui-animation-mode', 'full')
    const wrapper = mount(Ui5MessageStrip, { props: { text: 'Animated close' } })
    const api = wrapper.vm as unknown as Ui5MessageStripPublicApi
    const element = wrapper.element as HTMLElement
    element.style.transitionDuration = '200ms'

    api.close()

    expect(element.classList).toContain('sapMMsgStripClosing')
    expect(api.getVisible()).toBe(true)
    expect(wrapper.emitted('close')).toBeUndefined()

    element.dispatchEvent(new Event('transitionend', { bubbles: true }))

    expect(api.getVisible()).toBe(false)
    expect(wrapper.emitted('close')).toHaveLength(1)
    wrapper.unmount()
    if (previousMode === null)
      documentElement.removeAttribute('data-sap-ui-animation-mode')
    else
      documentElement.setAttribute('data-sap-ui-animation-mode', previousMode)
  })

  it('closes immediately in the minimal animation mode', () => {
    const documentElement = document.documentElement
    const previousMode = documentElement.getAttribute('data-sap-ui-animation-mode')
    documentElement.setAttribute('data-sap-ui-animation-mode', 'minimal')
    const wrapper = mount(Ui5MessageStrip)
    const api = wrapper.vm as unknown as Ui5MessageStripPublicApi
    const element = wrapper.element as HTMLElement
    element.style.transitionDuration = '200ms'

    api.close()

    expect(api.getVisible()).toBe(false)
    expect(wrapper.emitted('close')).toHaveLength(1)
    expect(element.classList).not.toContain('sapMMsgStripClosing')
    wrapper.unmount()
    if (previousMode === null)
      documentElement.removeAttribute('data-sap-ui-animation-mode')
    else
      documentElement.setAttribute('data-sap-ui-animation-mode', previousMode)
  })

  it('exposes reflected metadata and chainable property APIs', () => {
    const wrapper = mount(Ui5MessageStrip)
    const api = wrapper.vm as unknown as Ui5MessageStripPublicApi

    expect(api.getMetadata()).toBe(ui5MessageStripMetadata)
    expect(api.isA(['sap.m.MessageStrip', 'sap.ui.core.Control'])).toBe(true)
    api.setType('Warning').setText('Check this value')
    expect(api.getProperty('text')).toBe('Check this value')
    expect(api.getType()).toBe('Warning')
    expect(ui5MessageStripMetadata.getProperty('showIcon')?.defaultValue).toBe(false)
    expect(ui5MessageStripMetadata.getDefaultAggregationName()).toBe('link')
  })

  it('allows the parent to restore visibility after close', async () => {
    const wrapper = mount(Ui5MessageStrip, { props: { showCloseButton: true } })
    await wrapper.get('button').trigger('click')
    await wrapper.setProps({ visible: false })
    await wrapper.setProps({ visible: true })

    expect(wrapper.find('.sapMMsgStrip').exists()).toBe(true)
  })
})
