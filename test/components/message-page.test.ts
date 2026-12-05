import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import Ui5Button from '../../packages/ui5-vue/src/Ui5Button.vue'
import Ui5MessagePage from '../../packages/ui5-vue/src/Ui5MessagePage.vue'

describe('sap.m.MessagePage', () => {
  it('renders the SAPUI5 markup with the default texts and icon', () => {
    const w = mount(Ui5MessagePage)
    expect(w.attributes('aria-roledescription')).toBe('Message Page')
    expect(w.classes()).toContain('sapMMessagePage')
    expect(w.find('.sapMBar').exists()).toBe(true)
    expect(w.find('.sapMMessagePageInner .sapMMessagePageContentWrapper').exists()).toBe(true)
    const icon = w.get('.sapMMessagePageIcon')
    expect(icon.classes()).toEqual(expect.arrayContaining(['sapUiIcon', 'sapUiIconMirrorInRTL']))
    expect(icon.attributes('style')).toContain('width: 8rem')
    expect(w.get('.sapMMessagePageMainText').text()).toBe('No matching items found.')
    expect(w.get('.sapMMessagePageDescription').text()).toBe('Check the filter settings')
    expect(w.find('.sapMMessagePageButtonsWrapper').exists()).toBe(false)
  })
  it('shows the title, the nav button and fires navButtonPress', async () => {
    const w = mount(Ui5MessagePage, { props: { title: 'Orders', showNavButton: true } })
    expect(w.get('.sapMTitle').text()).toBe('Orders')
    await w.get('.sapMBtn').trigger('click')
    expect(w.emitted('navButtonPress')).toHaveLength(1)
  })
  it('hides the header, supports custom text direction and the button wrapper', () => {
    const w = mount(Ui5MessagePage, { props: { showHeader: false, textDirection: 'RTL', icon: '' }, slots: { buttons: () => [h(Ui5Button, { text: 'Retry' })] } })
    expect(w.find('.sapMBar').exists()).toBe(false)
    expect(w.attributes('dir')).toBe('rtl')
    expect(w.find('.sapMMessagePageIcon').exists()).toBe(false)
    expect(w.get('.sapMMessagePageButtonsWrapper').text()).toContain('Retry')
  })
  it('renders a formatted description and custom text slots', () => {
    const w = mount(Ui5MessagePage, { props: { enableFormattedText: true, description: 'a <strong>b</strong>' }, slots: { customText: () => h('a', { class: 'custom' }, 'Custom') } })
    expect(w.find('.sapMFT').exists()).toBe(true)
    expect(w.find('.sapMMessagePageMainText').exists()).toBe(false)
    expect(w.get('.custom').text()).toBe('Custom')
  })
})
