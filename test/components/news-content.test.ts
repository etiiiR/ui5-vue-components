import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { formatNewsContentHtml } from '../../packages/ui5-vue/src/ui5NewsContent'
import Ui5NewsContent from '../../packages/ui5-vue/src/Ui5NewsContent.vue'

describe('sap.m.NewsContent', () => {
  afterEach(() => vi.useRealTimers())

  it('renders the UI5 root and text aggregation structure with AltText tooltip substitution', () => {
    const wrapper = mount(Ui5NewsContent, { props: { id: 'news', contentText: 'Headline', subheader: 'Summary' } })
    expect(wrapper.classes()).toContain('sapMNwC')
    expect(wrapper.attributes()).toMatchObject({ 'id': 'news', 'role': 'presentation', 'aria-label': 'Headline\nSummary' })
    expect(wrapper.get('#news-title').classes()).toContain('sapMNwCCTxt')
    expect(wrapper.get('#news-content-text').text()).toBe('Headline')
    expect(wrapper.get('#news-subheader-text').text()).toBe('Summary')
  })

  it('preserves nullable SAP property getter values instead of coercing them to empty strings', () => {
    const wrapper = mount(Ui5NewsContent)
    const api = wrapper.vm as unknown as {
      getContentText: () => string | null
      setContentText: (value: string | null) => unknown
      getSubheader: () => string | null
      getProperty: (name: 'contentText' | 'subheader') => string | null
    }

    expect(api.getContentText()).toBe('')
    expect(api.getSubheader()).toBe('')
    expect(api.getProperty('contentText')).toBe('')
    expect(api.getProperty('subheader')).toBe('')
    expect(wrapper.get('.sapMNwCSbh .sapMFT').text()).toBe('null')
    api.setContentText('Temporary')
    api.setContentText(null)
    expect(api.getContentText()).toBe('')
  })

  it('implements inherited visible state with the SAP invisible placeholder', async () => {
    const wrapper = mount(Ui5NewsContent, { props: { id: 'hidden-news', visible: false } })
    const api = wrapper.vm as unknown as {
      getVisible: () => boolean
      setVisible: (value: boolean) => unknown
      getProperty: (name: 'visible') => boolean
      setProperty: (name: 'visible', value: boolean | null) => unknown
    }

    expect(api.getVisible()).toBe(false)
    expect(api.getProperty('visible')).toBe(false)
    expect(wrapper.get('#sap-ui-invisible-hidden-news').classes()).toContain('sapUiHiddenPlaceholder')
    expect(wrapper.find('#hidden-news').exists()).toBe(false)
    api.setVisible(true)
    await nextTick()
    expect(api.getVisible()).toBe(true)
    expect(wrapper.get('#hidden-news').classes()).toContain('sapMNwC')
    expect(wrapper.emitted('update:visible')).toEqual([[true]])
    api.setProperty('visible', false)
    await nextTick()
    expect(api.getProperty('visible')).toBe(false)
    api.setProperty('visible', null)
    await nextTick()
    expect(api.getVisible()).toBe(true)
    expect(wrapper.emitted('update:visible')).toEqual([[true], [false], [true]])
  })

  it('replaces both supported tooltip markers and exposes UI5 style property methods', async () => {
    const wrapper = mount(Ui5NewsContent, { props: { contentText: 'Hello', tooltip: 'News: ((AltText))' } })
    const api = wrapper.vm as unknown as { getAltText: () => string, getTooltip_AsString: () => string, setSubheader: (value: string) => unknown, getSubheader: () => string | null }
    expect(api.getAltText()).toBe('Hello')
    expect(api.getTooltip_AsString()).toBe('News: Hello')
    api.setSubheader('Today')
    expect(api.getSubheader()).toBe('Today')
    await nextTick()
    expect(wrapper.attributes('aria-label')).toBe('News: Hello\nToday')
  })

  it('supports keyboard press only when a press listener is attached', async () => {
    const plain = mount(Ui5NewsContent)
    await plain.trigger('keydown', { key: 'Enter' })
    expect(plain.emitted('press')).toBeUndefined()
    const interactive = mount(Ui5NewsContent, { attrs: { onPress: () => undefined } })
    expect(interactive.attributes('tabindex')).toBe('0')
    await interactive.trigger('keydown', { key: ' ' })
    expect(interactive.emitted('press')).toHaveLength(1)
  })

  it('updates SAP interactive state when the Vue press listener changes', async () => {
    const attached = ref(true)
    const onPress = () => undefined
    const parent = mount(defineComponent({
      setup: () => () => h(Ui5NewsContent, attached.value ? { onPress } : {}),
    }))
    const wrapper = () => parent.getComponent(Ui5NewsContent)

    expect(wrapper().attributes('tabindex')).toBe('0')
    expect(wrapper().classes()).toContain('sapMPointer')

    attached.value = false
    await nextTick()
    expect(wrapper().attributes('tabindex')).toBeUndefined()
    expect(wrapper().classes()).not.toContain('sapMPointer')

    attached.value = true
    await nextTick()
    expect(wrapper().attributes('tabindex')).toBe('0')
    expect(wrapper().classes()).toContain('sapMPointer')
  })

  it('sets the SAP line clamp from the extended text area after rendering', () => {
    vi.useFakeTimers()
    const wrapper = mount(Ui5NewsContent, { props: { contentText: 'A long headline that must be clamped' } })
    const title = wrapper.get('.sapMNwCCTxt').element as HTMLElement
    const text = wrapper.get('.sapMFT').element as HTMLElement
    title.style.height = '48px'
    text.style.fontSize = '16px'
    text.style.lineHeight = '20px'

    vi.runOnlyPendingTimers()

    expect(text.style.webkitLineClamp).toBe('2')
    wrapper.unmount()
  })

  it('fires attachPress handlers with a UI5 event and supports detaching', () => {
    const wrapper = mount(Ui5NewsContent)
    const api = wrapper.vm as unknown as { getId: () => string, attachPress: (handler: (event: { getSource: () => unknown }) => void) => unknown, detachPress: (handler: (event: { getSource: () => unknown }) => void) => unknown, firePress: () => unknown }
    let source: unknown
    const handler = (event: { getSource: () => unknown }) => source = event.getSource()
    api.attachPress(handler)
    api.firePress()
    expect((source as { getId: () => string }).getId()).toBe(api.getId())
    api.detachPress(handler)
    api.firePress()
    expect(wrapper.emitted('press')).toHaveLength(2)
  })

  it('sanitizes unsupported markup, event attributes, and unsafe links from FormattedText', () => {
    expect(formatNewsContentHtml('<b>Bold</b><script>alert(1)</script><a href="javascript:alert(1)" onclick="alert(2)">link</a>'))
      .toBe('Bold<a>link</a>')
  })

  it('supports inherited layoutData aggregation access and lifecycle', () => {
    const destroyed: string[] = []
    const layoutData = { width: '25%', destroy: () => destroyed.push('layoutData') }
    const wrapper = mount(Ui5NewsContent)
    const api = wrapper.vm as unknown as { getAggregation: (name: string) => unknown, setAggregation: (name: string, value: unknown) => unknown, removeAggregation: (name: string) => unknown, setLayoutData: (value: unknown) => unknown, getLayoutData: () => unknown, destroyLayoutData: () => { getId: () => string }, getId: () => string }

    expect(api.getAggregation('layoutData')).toBeNull()
    api.setAggregation('layoutData', layoutData)
    expect(api.getLayoutData()).toBe(layoutData)
    expect(api.getAggregation('layoutData')).toBe(layoutData)
    expect(wrapper.emitted('update:layoutData')).toEqual([[layoutData]])
    expect(api.removeAggregation('layoutData')).toBe(layoutData)
    api.setLayoutData(layoutData)
    expect(api.destroyLayoutData().getId()).toBe(api.getId())
    expect(api.getLayoutData()).toBeNull()
    expect(destroyed).toEqual(['layoutData'])
  })
})
