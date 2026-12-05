import type { Ui5FormattedTextPublicApi } from '../../packages/ui5-vue/src/ui5FormattedTextTypes'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import Ui5FormattedText from '../../packages/ui5-vue/src/Ui5FormattedText.vue'
import { ui5FormattedTextMetadata } from '../../packages/ui5-vue/src/ui5FormattedTextMetadata'
import { convertUi5FormattedTextLinks, sanitizeUi5FormattedText } from '../../packages/ui5-vue/src/ui5FormattedTextPolicy'
import Ui5Link from '../../packages/ui5-vue/src/Ui5Link.vue'

describe('sap.m.FormattedText', () => {
  it('renders the OpenUI5 formatted-text tag set and applies SAP title/link classes', () => {
    const wrapper = mount(Ui5FormattedText, {
      props: { id: 'formatted', htmlText: '<h2>Title</h2><p>Some <strong>bold</strong> <abbr title="User Interface">UI</abbr>.</p><ul><li>One</li></ul><a href="https://example.com">Link</a>' },
    })
    expect(wrapper.classes()).toContain('sapMFT')
    expect(wrapper.get('h2').classes()).toEqual(['sapMTitle', 'sapMTitleStyleH2'])
    expect(wrapper.get('strong').text()).toBe('bold')
    expect(wrapper.find('abbr').element.tagName).toBe('ABBR')
    expect(wrapper.get('ul > li').text()).toBe('One')
    expect(wrapper.get('a').classes()).toContain('sapMLnk')
    expect(wrapper.get('a').attributes('target')).toBe('_blank')
    expect(wrapper.get('h2').element.getAttribute('style')).toContain('position: static')
  })

  it('drops unsupported subtrees, unsafe attributes and executable URL/style values', () => {
    const html = sanitizeUi5FormattedText('<script>alert(1)</script><b>unsupported subtree</b> <a href="javascript:alert(1)" onclick="alert(2)">safe</a> <span style="color:red;background:url(javascript:alert(1))">text</span>')
    const wrapper = mount(Ui5FormattedText, { props: { htmlText: html } })
    expect(wrapper.text()).toBe('safe text')
    expect(wrapper.get('a').attributes()).toMatchObject({ href: '#', class: 'sapMLnk' })
    expect(wrapper.get('a').attributes('onclick')).toBeUndefined()
    expect(wrapper.get('span').attributes('style')).toContain('position: static')
    expect(wrapper.get('span').attributes('style')).not.toContain('background')
  })

  it('honors dimensions, text direction, alignment and the disableStyleAttribute property', async () => {
    const wrapper = mount(Ui5FormattedText, {
      props: { width: '12rem', height: '4rem', textDirection: 'RTL', textAlign: 'Center', disableStyleAttribute: true, htmlText: '<span style="color:red">Styled</span>' },
    })
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMFTOverflowWidth', 'sapMFTOverflowHeight']))
    expect(wrapper.attributes()).toMatchObject({ dir: 'rtl', style: 'width: 12rem; height: 4rem; text-align: center;' })
    expect(wrapper.get('span').attributes('style')).toBe('position: static !important;')
    const api = wrapper.vm as unknown as Ui5FormattedTextPublicApi
    api.setWidth('20rem').setHeight(null).setTextAlign('Right').setTextDirection('LTR')
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('dir')).toBe('ltr')
    expect(wrapper.attributes('style')).toContain('width: 20rem')
    expect(wrapper.attributes('style')).not.toContain('height:')
    expect(wrapper.attributes('style')).toContain('text-align: right')
  })

  it('converts plain links only outside existing anchors and supports the All strategy', () => {
    const protocol = convertUi5FormattedTextLinks('https://one.example <a href="https://two.example">https://two.example</a>', 'ProtocolOnly', '_self')
    expect(protocol).toBe('<a href="https://one.example" target="_self">https://one.example</a> <a href="https://two.example">https://two.example</a>')
    expect(convertUi5FormattedTextLinks('www.sap.com', 'All', '_blank')).toContain('href="//www.sap.com"')
  })

  it('supports controls placeholders and the aggregation API', async () => {
    const first = h(Ui5Link, { id: 'formatted-link', text: 'Details', href: 'https://example.com' })
    const wrapper = mount(Ui5FormattedText, { props: { htmlText: 'See %%0', controls: [first] } })
    const api = wrapper.vm as unknown as Ui5FormattedTextPublicApi
    expect(wrapper.find('#formatted-link').text()).toBe('Details')
    expect(api.getControls()).toHaveLength(1)
    const second = h(Ui5Link, { text: 'More', href: '#more' })
    api.addControl(second)
    await wrapper.vm.$nextTick()
    expect(api.getControls()).toHaveLength(2)
    expect(api.indexOfControl(second)).toBe(1)
    expect(api.removeControl(0)).toBe(first)
    expect(api.removeAllControls()).toEqual([second])
    expect(wrapper.emitted('update:controls')).toHaveLength(3)
  })

  it('exposes metadata, inherited visibility, focus and accessibility helpers', async () => {
    const wrapper = mount(Ui5FormattedText, { props: { id: 'formatted-api', htmlText: '<p>Read <a href="#details">details</a></p>' } })
    const api = wrapper.vm as unknown as Ui5FormattedTextPublicApi
    expect(api.getMetadata()).toBe(ui5FormattedTextMetadata)
    expect(api.isA(['sap.m.FormattedText', 'sap.ui.core.Control'])).toBe(true)
    expect(api.toString()).toBe('Element sap.m.FormattedText#formatted-api')
    expect(api.getFocusDomRef()?.textContent).toBe('details')
    expect(api.getAccessibilityInfo().description).toBe('Read details')
    api.setVisible(false)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('#sap-ui-invisible-formatted-api').classes()).toContain('sapUiHiddenPlaceholder')
    expect(api.getDomRef()).toBeNull()
    expect(wrapper.emitted('update:visible')).toEqual([[false]])
  })
})
