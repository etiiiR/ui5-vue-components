import type { Ui5ExpandableTextPublicApi } from '../../packages/ui5-vue/src/ui5ExpandableText'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5ExpandableText from '../../packages/ui5-vue/src/Ui5ExpandableText.vue'
import { ui5ExpandableTextMetadata } from '../../packages/ui5-vue/src/ui5ExpandableTextMetadata'

describe('sap.m.ExpandableText', () => {
  it('renders a text value without an expand action when it fits the configured limit', () => {
    const wrapper = mount(Ui5ExpandableText, { props: { id: 'short', text: 'Short text', maxCharacters: 10 } })

    expect(wrapper.get('#short').classes()).toContain('sapMExText')
    expect(wrapper.get('#short-string').text()).toBe('Short text')
    expect(wrapper.find('#short-showMoreLink').exists()).toBe(false)
  })

  it('truncates long text and toggles in place with accessible state and v-model event', async () => {
    const wrapper = mount(Ui5ExpandableText, { props: { id: 'long', text: '0123456789abcdefghijklmnop', maxCharacters: 10 } })
    const api = wrapper.vm as unknown as Ui5ExpandableTextPublicApi
    const link = wrapper.get('#long-showMoreLink')

    expect(wrapper.get('#long-string').text()).toBe('0123456789')
    expect(wrapper.get('.sapMExTextEllipsis').element.textContent).toBe('... ')
    expect(link.text()).toBe('Show More')
    expect(link.attributes('role')).toBe('button')
    expect(link.attributes('aria-expanded')).toBe('false')
    await link.trigger('click')
    expect(wrapper.get('#long-string').text()).toBe('0123456789abcdefghijklmnop')
    expect(wrapper.get('#long-showMoreLink').text()).toBe('Show Less')
    expect(wrapper.get('#long-showMoreLink').attributes('aria-expanded')).toBe('true')
    expect(wrapper.emitted('update:expanded')).toEqual([[true]])
    api.setExpanded(false)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('#long-string').text()).toBe('0123456789')
  })

  it('normalizes whitespace, line endings, direction, alignment and empty indicators', () => {
    const wrapper = mount(Ui5ExpandableText, {
      props: { text: 'one  two\r\nthree', renderWhitespace: false, textDirection: 'RTL', textAlign: 'Begin', emptyIndicatorMode: 'On' },
    })
    const api = wrapper.vm as unknown as Ui5ExpandableTextPublicApi

    expect(wrapper.get('.sapMExText').attributes('dir')).toBe('rtl')
    expect((wrapper.get('.sapMExText').element as HTMLElement).style.textAlign).toBe('right')
    expect(api.getText(true)).toBe('one  two\nthree')
    api.setText('')
    return wrapper.vm.$nextTick().then(() => {
      expect(wrapper.get('.sapMEmptyIndicator').text()).toBe('–Empty Value')
      expect(wrapper.get('.sapMExTextString').classes()).toContain('sapUiSelectable')
    })
  })

  it('supports the popover mode and inherited visibility', async () => {
    const wrapper = mount(Ui5ExpandableText, { props: { id: 'popover', text: 'A long text that must be expanded.', maxCharacters: 5, overflowMode: 'Popover' }, attachTo: document.body })
    const api = wrapper.vm as unknown as Ui5ExpandableTextPublicApi

    expect(wrapper.get('#popover-showMoreLink').attributes('aria-haspopup')).toBe('dialog')
    await wrapper.get('#popover-showMoreLink').trigger('click')
    await wrapper.vm.$nextTick()
    expect(document.getElementById('popover-popoverText')!.textContent).toBe('A long text that must be expanded.')
    expect(document.getElementById('popover-popoverText')!.classList).toContain('sapMExTextPopover')
    expect(wrapper.get('#popover-showMoreLink').text()).toBe('Show Less')
    expect(api.getExpanded()).toBe(false)
    api.setVisible(false)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('#popover').exists()).toBe(false)
    expect(wrapper.find('#sap-ui-invisible-popover').exists()).toBe(true)
    wrapper.unmount()
  })

  it('uses localized labels and the localized expander threshold', async () => {
    const originalLanguage = document.documentElement.lang
    const wrapper = mount(Ui5ExpandableText, { props: { id: 'localized', maxCharacters: 10, text: `${'x'.repeat(10)}${'y'.repeat(13)}` } })
    try {
      document.documentElement.lang = 'de-DE'
      await new Promise(resolve => setTimeout(resolve, 0))
      await wrapper.vm.$nextTick()
      expect(wrapper.find('#localized-showMoreLink').exists()).toBe(false)

      wrapper.vm.setText(`${'x'.repeat(10)}${'y'.repeat(15)}`)
      await wrapper.vm.$nextTick()
      expect(wrapper.get('#localized-showMoreLink').text()).toBe('Mehr anzeigen')
      expect(wrapper.get('#localized-showMoreLink').attributes('aria-haspopup')).toBeUndefined()

      wrapper.vm.setOverflowMode('Popover')
      await wrapper.vm.$nextTick()
      expect(wrapper.get('#localized-showMoreLink').attributes('aria-labelledby')).toBe('localized-ariaLabelledBy localized-showMoreLink')
      expect(wrapper.get('#localized-ariaLabelledBy').text()).toBe('Gesamten Text einblenden')
      await wrapper.get('#localized-showMoreLink').trigger('click')
      await wrapper.vm.$nextTick()
      expect(wrapper.get('#localized-ariaLabelledBy').text()).toBe('Popover schließen')
      expect(wrapper.get('#localized-showMoreLink').text()).toBe('Weniger anzeigen')
    }
    finally {
      document.documentElement.lang = originalLanguage
      wrapper.unmount()
    }
  })

  it('exposes the SAP metadata and managed property API', async () => {
    const wrapper = mount(Ui5ExpandableText)
    const api = wrapper.vm as unknown as Ui5ExpandableTextPublicApi

    expect(api.getMetadata()).toBe(ui5ExpandableTextMetadata)
    expect(api.isA(['sap.m.ExpandableText', 'sap.ui.core.Control'])).toBe(true)
    expect(api.getMaxCharacters()).toBe(100)
    expect(api.getOverflowMode()).toBe('InPlace')
    expect(api.getEmptyIndicatorMode()).toBe('Off')
    expect(api.setProperty('maxCharacters', 12).getProperty('maxCharacters')).toBe(12)
    expect(api.getTextDomRef()).toBe(wrapper.get('.sapMExTextString').element)
    expect(api.hasLabelableHTMLElement()).toBe(false)
  })
})
