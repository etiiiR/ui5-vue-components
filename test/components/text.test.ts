import type { Ui5TextPublicApi } from '../../packages/ui5-vue/src/ui5Text'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import Ui5Text from '../../packages/ui5-vue/src/Ui5Text.vue'
import { ui5TextMetadata } from '../../packages/ui5-vue/src/ui5TextMetadata'

describe('sap.m.Text', () => {
  it('supports inherited Control style-class methods', async () => {
    const wrapper = mount(Ui5Text, { props: { text: 'Styled text' } })
    const api = wrapper.vm as unknown as Ui5TextPublicApi

    expect(api.addStyleClass('custom-text').hasStyleClass('custom-text')).toBe(true)
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()?.classList.contains('custom-text')).toBe(true)
    expect(api.toggleStyleClass('custom-text').hasStyleClass('custom-text')).toBe(false)
    expect(api.toggleStyleClass('forced-text', true).hasStyleClass('forced-text')).toBe(true)
    expect(api.removeStyleClass('forced-text').hasStyleClass('forced-text')).toBe(false)
    wrapper.unmount()
  })

  afterEach(() => {
    document.documentElement.dir = ''
    document.documentElement.lang = ''
  })

  it('renders escaped text in the SAP default renderer structure', () => {
    const wrapper = mount(Ui5Text, { props: { id: 'description', text: '<b>plain text</b>' } })

    expect(wrapper.element.tagName).toBe('SPAN')
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMText', 'sapUiSelectable', 'sapMTextMaxWidth']))
    expect(wrapper.attributes('dir')).toBe('auto')
    expect(wrapper.text()).toBe('<b>plain text</b>')
    expect(wrapper.find('b').exists()).toBe(false)
  })

  it('maps no-wrap, width, direction, alignment and tooltip properties', () => {
    const wrapper = mount(Ui5Text, {
      props: { text: 'Long text', wrapping: false, width: '12rem', textDirection: 'RTL', textAlign: 'Center', tooltip: 'Description' },
    })

    expect(wrapper.classes()).toContain('sapMTextNoWrap')
    expect(wrapper.classes()).not.toContain('sapMTextMaxWidth')
    expect(wrapper.attributes('dir')).toBe('rtl')
    expect(wrapper.attributes('title')).toBe('Description')
    expect((wrapper.element as HTMLElement).style.width).toBe('12rem')
    expect((wrapper.element as HTMLElement).style.textAlign).toBe('center')
  })

  it('resolves logical alignment to OpenUI5 physical alignment', () => {
    const begin = mount(Ui5Text, { props: { text: 'Begin' } })
    const rtlBegin = mount(Ui5Text, { props: { text: 'Begin', textDirection: 'RTL' } })
    const rtlEnd = mount(Ui5Text, { props: { text: 'End', textDirection: 'RTL', textAlign: 'End' } })

    expect((begin.element as HTMLElement).style.textAlign).toBe('left')
    expect((rtlBegin.element as HTMLElement).style.textAlign).toBe('right')
    expect((rtlEnd.element as HTMLElement).style.textAlign).toBe('left')
  })

  it('supports Initial alignment and reacts to inherited locale direction changes', async () => {
    const initial = mount(Ui5Text, { props: { text: 'Initial', textAlign: 'Initial' } })
    const inherited = mount(Ui5Text, { props: { text: 'Inherited', textAlign: 'Begin' } })

    expect((initial.element as HTMLElement).style.textAlign).toBe('')
    expect((inherited.element as HTMLElement).style.textAlign).toBe('left')

    document.documentElement.dir = 'rtl'
    await new Promise(resolve => setTimeout(resolve, 0))
    await inherited.vm.$nextTick()

    expect((inherited.element as HTMLElement).style.textAlign).toBe('right')
  })

  it('preserves whitespace and clamps text to maxLines', () => {
    const wrapper = mount(Ui5Text, {
      props: { id: 'summary', text: 'one  two\nthree', renderWhitespace: true, maxLines: 2 },
    })
    const inner = wrapper.get('#summary-inner')

    expect(wrapper.classes()).toContain('sapMTextMaxLineWrapper')
    expect(wrapper.classes()).toContain('sapMTextRenderWhitespaceWrap')
    expect(inner.classes()).toEqual(expect.arrayContaining(['sapMTextMaxLine', 'sapMTextLineClamp']))
    expect(inner.element.textContent).toBe('one  two\nthree')
    expect((inner.element as HTMLElement).style.getPropertyValue('-webkit-line-clamp')).toBe('2')
  })

  it('uses the OpenUI5 maxLines condition: wrapping must be enabled and the value must exceed one', () => {
    const singleLine = mount(Ui5Text, { props: { text: 'one', maxLines: 1 } })
    const noWrapping = mount(Ui5Text, { props: { text: 'many lines', maxLines: 3, wrapping: false } })
    const singleApi = singleLine.vm as unknown as Ui5TextPublicApi

    expect(singleLine.classes()).not.toContain('sapMTextMaxLineWrapper')
    expect(singleApi.hasMaxLines()).toBe(false)
    expect(noWrapping.classes()).not.toContain('sapMTextMaxLineWrapper')
  })

  it('resets null property values to the OpenUI5 metadata default', async () => {
    const wrapper = mount(Ui5Text, { props: { text: 'Initial text', wrapping: false, textAlign: 'End' } })
    const api = wrapper.vm as unknown as Ui5TextPublicApi

    expect(api.getProperty('width')).toBe('')
    expect(api.getProperty('maxLines')).toBe(0)
    api.setProperty('text', null)
      .setProperty('wrapping', null)
      .setProperty('textAlign', null)
      .setProperty('width', null)
      .setProperty('maxLines', null)

    expect(api.getProperty('text')).toBe('')
    expect(api.getProperty('wrapping')).toBe(true)
    expect(api.getProperty('textAlign')).toBe('Begin')
    expect(api.getProperty('width')).toBe('')
    expect(api.getProperty('maxLines')).toBe(0)
    expect(wrapper.emitted('update:text')).toEqual([['']])
    expect(wrapper.emitted('update:wrapping')).toEqual([[true]])
    expect(wrapper.emitted('update:textAlign')).toEqual([['Begin']])
    expect(wrapper.emitted('update:width')).toEqual([['']])
    expect(wrapper.emitted('update:maxLines')).toEqual([[0]])

    await wrapper.setProps({ text: null })
    expect(api.getText()).toBe('')
    expect(api.getProperty('text')).toBe('')
  })

  it('renders the localized empty indicator only when requested', () => {
    const off = mount(Ui5Text, { props: { text: '' } })
    const on = mount(Ui5Text, { props: { text: '', emptyIndicatorMode: 'On' } })
    const automatic = mount(Ui5Text, { props: { text: '', emptyIndicatorMode: 'Auto' } })

    expect(off.find('.sapMEmptyIndicator').exists()).toBe(false)
    expect(on.get('.sapMEmptyIndicator').text()).toBe('–Empty Value')
    expect(automatic.get('.sapMEmptyIndicator').classes()).toContain('sapMEmptyIndicatorAuto')
  })

  it('uses the active OpenUI5 resource bundle language for the screen reader text', async () => {
    document.documentElement.lang = 'de-DE'
    const wrapper = mount(Ui5Text, { props: { text: '', emptyIndicatorMode: 'On', maxLines: 2 } })

    await new Promise(resolve => setTimeout(resolve, 0))
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.sapUiPseudoInvisibleText').text()).toBe('Leerer Wert')

    document.documentElement.lang = 'fr-CA'
    await new Promise(resolve => setTimeout(resolve, 0))
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.sapUiPseudoInvisibleText').text()).toBe('Valeur vide')
  })

  it('exposes SAP metadata, generated property methods and text utility APIs', () => {
    const wrapper = mount(Ui5Text, { props: { id: 'api-text', text: 'first\r\nsecond', maxLines: 2 } })
    const api = wrapper.vm as unknown as Ui5TextPublicApi

    expect(api.getMetadata()).toBe(ui5TextMetadata)
    expect(api.isA(['sap.m.Text', 'sap.ui.core.Control'])).toBe(true)
    expect(api.getText()).toBe('first\r\nsecond')
    expect(api.getText(true)).toBe('first\nsecond')
    expect(api.hasMaxLines()).toBe(true)
    expect(api.getDomRef()).toBe(wrapper.element)
    expect(api.getTextDomRef()).toBe(wrapper.get('#api-text-inner').element)
    expect(api.getAccessibilityInfo()).toEqual({ description: 'first\r\nsecond' })
    expect(api.getTextsToBeHyphenated()).toEqual({ main: 'first\nsecond' })
    expect(api.getDomRefsForHyphenatedTexts().main).toBe(wrapper.get('#api-text-inner').element)
    expect(api.getFormFormattedValue()).toBe('first\r\nsecond')
    expect(api.getFormValueProperty()).toBe('text')
    expect(api.hasLabelableHTMLElement()).toBe(false)
    expect(api._getToolbarInteractive()).toBe(false)
  })

  it('supports fluent setters and emits Vue model updates', async () => {
    const wrapper = mount(Ui5Text)
    const api = wrapper.vm as unknown as Ui5TextPublicApi

    const chain = api.setText('updated').setMaxLines(3)
    await wrapper.vm.$nextTick()

    expect(wrapper.text()).toContain('updated')
    expect(wrapper.emitted('update:text')).toEqual([['updated']])
    expect(wrapper.emitted('update:maxLines')).toEqual([[3]])
    expect(api.hasMaxLines()).toBe(true)
    expect(chain.getText()).toBe('updated')
  })

  it('emits the matching Vue update event from every SAP property setter', () => {
    const wrapper = mount(Ui5Text)
    const api = wrapper.vm as unknown as Ui5TextPublicApi
    const updates = {
      visible: false,
      text: 'Updated text',
      textDirection: 'RTL',
      wrapping: false,
      wrappingType: 'Hyphenated',
      textAlign: 'Center',
      width: '12rem',
      maxLines: 3,
      renderWhitespace: true,
      emptyIndicatorMode: 'On',
    } as const

    for (const [name, value] of Object.entries(updates))
      api.setProperty(name as keyof typeof updates, value as never)

    for (const [name, value] of Object.entries(updates)) {
      expect(wrapper.emitted(`update:${name}`)).toEqual([[value]])
      expect(api.getProperty(name as keyof typeof updates)).toBe(value)
    }
  })

  it('reapplies parent property updates to the rendered SAP Text', async () => {
    const wrapper = mount(Ui5Text, { props: { id: 'parent-bound-text', text: 'Initial value', wrapping: false } })
    const api = wrapper.vm as unknown as Ui5TextPublicApi

    await wrapper.setProps({ text: 'Updated by parent', wrapping: true, textDirection: 'RTL', textAlign: 'Center', width: '12rem', maxLines: 2 })
    await wrapper.vm.$nextTick()

    expect(api.getText()).toBe('Updated by parent')
    expect(api.getWrapping()).toBe(true)
    expect(api.getTextDirection()).toBe('RTL')
    expect(api.getTextAlign()).toBe('Center')
    expect(wrapper.get('.sapMText').text()).toBe('Updated by parent')
    expect(wrapper.get('.sapMText').attributes('dir')).toBe('rtl')
    expect((wrapper.element as HTMLElement).style.width).toBe('12rem')
    expect(wrapper.get('.sapMTextMaxLine').text()).toBe('Updated by parent')
  })

  it('uses the inherited Control visible property and SAP hidden placeholder lifecycle', async () => {
    const wrapper = mount(Ui5Text, { props: { id: 'visibility-text', text: 'Visible text' } })
    const api = wrapper.vm as unknown as Ui5TextPublicApi
    const textDomRef = wrapper.element

    expect(api.getVisible()).toBe(true)
    expect(api.getDomRef()).toBe(textDomRef)
    expect(api.getTextDomRef()).toBe(textDomRef)

    api.setVisible(false)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('#sap-ui-invisible-visibility-text').classes()).toContain('sapUiHiddenPlaceholder')
    expect(wrapper.find('#visibility-text').exists()).toBe(false)
    expect(api.getVisible()).toBe(false)
    expect(api.getDomRef()).toBeNull()
    expect(api.getTextDomRef()).toBeNull()
    expect(wrapper.emitted('update:visible')).toEqual([[false]])

    api.setVisible(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('#sap-ui-invisible-visibility-text').exists()).toBe(false)
    expect(api.getDomRef()?.id).toBe('visibility-text')
    expect(api.getTextDomRef()?.textContent).toBe('Visible text')
  })

  it('supports inherited layoutData and TooltipBase aggregations', async () => {
    const initialLayoutData = { id: 'initial' }
    const wrapper = mount(Ui5Text, { props: { layoutData: initialLayoutData } })
    const api = wrapper.vm as unknown as Ui5TextPublicApi
    const nextLayoutData = { id: 'next' }
    const tooltipBase = { getText: () => 'Tooltip object text' }

    expect(api.getLayoutData()).toBe(initialLayoutData)
    expect(api.getAggregation('layoutData')).toBe(initialLayoutData)
    api.setAggregation('layoutData', nextLayoutData)
    expect(api.getLayoutData()).toBe(nextLayoutData)
    expect(wrapper.emitted('update:layoutData')).toEqual([[nextLayoutData]])
    api.destroyAggregation('layoutData')
    expect(api.getLayoutData()).toBeNull()

    api.setAggregation('tooltip', tooltipBase)
    await wrapper.vm.$nextTick()
    expect(api.getTooltip()).toBe(tooltipBase)
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(api.getTooltip_Text()).toBe('Tooltip object text')
    expect(api.getAggregation('tooltip')).toBe(tooltipBase)
    expect(wrapper.attributes('title')).toBeUndefined()
    api.destroyTooltip()
    expect(api.getTooltip()).toBeNull()
    expect(wrapper.emitted('update:tooltip')).toEqual([[tooltipBase], [null]])
    expect(api.getAggregation('missing')).toBeNull()
    expect(() => api.setAggregation('missing', null)).toThrow('Aggregation "missing" does not exist in sap.m.Text')
  })
})
