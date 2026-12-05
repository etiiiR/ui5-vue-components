import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import Ui5Button from '../../packages/ui5-vue/src/Ui5Button.vue'
import Ui5OverflowToolbar from '../../packages/ui5-vue/src/Ui5OverflowToolbar.vue'
import Ui5OverflowToolbarTokenizer from '../../packages/ui5-vue/src/Ui5OverflowToolbarTokenizer.vue'

const tokens = ['Alpha', 'Beta', 'Gamma'].map(text => ({ key: text, text }))

describe('sap.m.OverflowToolbarTokenizer', () => {
  it('wraps a Tokenizer with the toolbar tokenizer class', () => {
    const wrapper = mount(Ui5OverflowToolbarTokenizer, { props: { id: 'ott', tokens } })
    // OverflowToolbarTokenizerRenderer: the root wraps the `-inner` tokenizer.
    expect(wrapper.classes()).toEqual(['sapMOverflowToolbarTokenizer'])
    expect(wrapper.get('#ott-inner').classes()).toContain('sapMTokenizer')
    expect(wrapper.classes()).not.toContain('sapMOverflowToolbarTokenizerButton')
    expect(wrapper.findAll('.sapMToken')).toHaveLength(3)
    expect(wrapper.findAll('.sapMHiddenToken')).toHaveLength(0)
  })

  it('exposes the overflow toolbar config and switches to the collapsed button while in the overflow', async () => {
    const wrapper = mount(Ui5OverflowToolbarTokenizer, { props: { tokens } })
    const api = wrapper.vm as unknown as { getOverflowToolbarConfig: () => { canOverflow: boolean, onBeforeEnterOverflow: () => void, onAfterExitOverflow: () => void } }
    const config = api.getOverflowToolbarConfig()
    expect(config.canOverflow).toBe(true)
    config.onBeforeEnterOverflow()
    await nextTick()
    expect(wrapper.classes()).toContain('sapMOverflowToolbarTokenizerButton')
    expect(wrapper.get('.sapMTokenizer').attributes('style')).toContain('width: 100%')
    expect(wrapper.find('.sapMOverflowToolbarTokenizerButton .sapMTokenizer').exists()).toBe(true)
    expect(wrapper.emitted('enterOverflow')).toHaveLength(1)
    config.onAfterExitOverflow()
    await nextTick()
    expect(wrapper.find('.sapMOverflowToolbarTokenizerButton').exists()).toBe(false)
    expect(wrapper.findAll('.sapMHiddenToken')).toHaveLength(0)
  })

  it('works as an item of an OverflowToolbar', async () => {
    const wrapper = mount(Ui5OverflowToolbar, {
      attachTo: document.body,
      slots: { default: () => [h(Ui5Button, { text: 'First' }), h(Ui5OverflowToolbarTokenizer, { tokens }), h(Ui5Button, { text: 'Last' })] },
    })
    await nextTick()
    expect(wrapper.find('.sapMOverflowToolbarTokenizer').exists()).toBe(true)
    expect(wrapper.findAll('.sapMToken')).toHaveLength(3)
    wrapper.unmount()
  })
})

describe('sap.m.OverflowToolbarTokenizer 1.153 structure', () => {
  it('renders the labelText Label and sizes the inner tokenizer to the rest of the width', async () => {
    const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return { width: this.classList.contains('sapMLabel') ? 28 : 0 } as DOMRect
    })
    const wrapper = mount(Ui5OverflowToolbarTokenizer, { props: { id: 'otl', tokens, labelText: 'Tags', width: '300px' } })
    await nextTick()
    await nextTick()
    expect(wrapper.attributes('style')).toContain('width: 300px')
    expect(wrapper.get('.sapMLabel').text()).toContain('Tags')
    expect(wrapper.get('#otl-inner').attributes('style')).toContain('width: calc(100% - 28px)')
    spy.mockRestore()
  })

  it('reports propsUnrelatedToSize and shows the n-More button with the label text in the overflow area', async () => {
    const wrapper = mount(Ui5OverflowToolbarTokenizer, { props: { id: 'oto', tokens, labelText: 'Tags' } })
    const api = wrapper.vm as unknown as { getOverflowToolbarConfig: () => { propsUnrelatedToSize: string[], onBeforeEnterOverflow: () => void } }
    expect(api.getOverflowToolbarConfig().propsUnrelatedToSize).toEqual(['hiddenTokensCount'])
    api.getOverflowToolbarConfig().onBeforeEnterOverflow()
    await nextTick()
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMOverflowToolbarTokenizerButton', 'sapMOverflowToolbarTokenizer']))
    expect(wrapper.attributes('tabindex')).toBe('0')
    const button = wrapper.get('#oto-inner .sapMTokenizerIndicator')
    expect(button.element.tagName).toBe('BUTTON')
    expect(button.text()).toContain('Tags')
    expect(wrapper.find('#oto-inner > span.sapMTokenizerIndicator').exists()).toBe(false)
  })

  it('renders an icon-only n-More button without labelText, like SAPUI5 1.153', async () => {
    const wrapper = mount(Ui5OverflowToolbarTokenizer, { props: { id: 'otn', tokens, inOverflow: true } })
    const button = wrapper.get('.sapMTokenizerIndicator')
    expect(button.find('.sapMBtnIcon').exists()).toBe(true)
    expect(button.find('.sapMBtnContent').exists()).toBe(false)
  })
})
