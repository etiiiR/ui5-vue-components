import type { Ui5InputPublicApi } from '../../packages/ui5-vue/src/ui5Input'
import type { Ui5LabelOverflowToolbarConfig, Ui5LabelPublicApi } from '../../packages/ui5-vue/src/ui5Label'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import Ui5Input from '../../packages/ui5-vue/src/Ui5Input.vue'
import Ui5Label from '../../packages/ui5-vue/src/Ui5Label.vue'
import { ui5LabelMetadata } from '../../packages/ui5-vue/src/ui5LabelMetadata'

vi.mock('../../packages/ui5-vue/src/utils/ui5Hyphenation', () => ({
  hyphenateUi5Text: vi.fn(async (text: string) => text.replace('Extraordinary', 'Extra\u00ADordinary')),
}))

describe('sap.m.Label', () => {
  it('supports inherited Control style-class methods', async () => {
    const wrapper = mount(Ui5Label, { props: { text: 'Styled label' } })
    const api = wrapper.vm as unknown as Ui5LabelPublicApi

    expect(api.addStyleClass('custom-label').hasStyleClass('custom-label')).toBe(true)
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()?.classList.contains('custom-label')).toBe(true)
    expect(api.toggleStyleClass('custom-label').hasStyleClass('custom-label')).toBe(false)
    expect(api.toggleStyleClass('forced-label', true).hasStyleClass('forced-label')).toBe(true)
    expect(api.removeStyleClass('forced-label').hasStyleClass('forced-label')).toBe(false)
    wrapper.unmount()
  })

  it('renders SAP label markup and text as a non-associated span by default', () => {
    const wrapper = mount(Ui5Label, { props: { text: 'Product Name' } })

    expect(wrapper.element.tagName).toBe('SPAN')
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMLabel', 'sapMLabelMaxWidth']))
    expect(wrapper.find('.sapMLabelInner').exists()).toBe(true)
    expect(wrapper.get('.sapMLabelTextWrapper bdi').text()).toBe('Product Name')
    expect(wrapper.attributes('id')).toMatch(/^ui5-label-/)
  })

  it('renders an associated native label with required and colon markers', () => {
    const wrapper = mount(Ui5Label, {
      props: { id: 'product-label', text: 'Product', labelFor: 'product-input', required: true, showColon: true },
    })

    expect(wrapper.element.tagName).toBe('LABEL')
    expect(wrapper.attributes('for')).toBe('product-input')
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMLabelRequired', 'sapMLabelShowColon']))
    expect(wrapper.get('.sapMLabelColonAndRequired').attributes('data-colon')).toBe(':')
  })

  it('uses the active resource bundle text for the colon marker', async () => {
    const originalLanguage = document.documentElement.lang
    const wrapper = mount(Ui5Label, { props: { text: 'Label', showColon: true } })
    try {
      document.documentElement.lang = 'fr-CA'
      await new Promise(resolve => setTimeout(resolve, 0))
      await wrapper.vm.$nextTick()
      expect(wrapper.get('.sapMLabelColonAndRequired').attributes('data-colon')).toBe(' :')

      document.documentElement.lang = 'zh-CN'
      await new Promise(resolve => setTimeout(resolve, 0))
      await wrapper.vm.$nextTick()
      expect(wrapper.get('.sapMLabelColonAndRequired').attributes('data-colon')).toBe('：')
    }
    finally {
      document.documentElement.lang = originalLanguage
      wrapper.unmount()
    }
  })

  it('inherits Control visibility and renders the UI5 hidden placeholder', async () => {
    const wrapper = mount(Ui5Label, { props: { id: 'hidden-label', text: 'Hidden label' } })
    const api = wrapper.vm as unknown as Ui5LabelPublicApi

    expect(api.getVisible()).toBe(true)
    expect(api.setVisible(false).getVisible()).toBe(false)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('#sap-ui-invisible-hidden-label').attributes('data-sap-ui')).toBe('sap-ui-invisible-hidden-label')
    expect(wrapper.find('#sap-ui-invisible-hidden-label').attributes('aria-hidden')).toBe('true')
    expect(api.getDomRef()).toBeNull()

    api.setVisible(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('#hidden-label').text()).toContain('Hidden label')
    expect(wrapper.emitted('update:visible')).toEqual([[false], [true]])
  })

  it('supports inherited layoutData and TooltipBase aggregations', async () => {
    const initialLayoutData = { id: 'initial' }
    const wrapper = mount(Ui5Label, { props: { layoutData: initialLayoutData } })
    const api = wrapper.vm as unknown as Ui5LabelPublicApi
    const nextLayoutData = { id: 'next' }
    const tooltipBase = { getText: () => 'Tooltip object text' }

    expect(api.getLayoutData()).toBe(initialLayoutData)
    expect(api.getAggregation('layoutData')).toBe(initialLayoutData)
    api.setAggregation('layoutData', nextLayoutData)
    expect(api.getLayoutData()).toBe(nextLayoutData)
    expect(wrapper.emitted('update:layoutData')).toEqual([[nextLayoutData]])
    api.destroyLayoutData()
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
  })

  it('matches OpenUI5 hidden access-key reference property and renderer class', async () => {
    const wrapper = mount(Ui5Label, { props: { text: 'Product Name', highlightAccKeysRef: true } })
    const api = wrapper.vm as unknown as import('../../packages/ui5-vue/src/ui5Label').Ui5LabelPublicApi

    expect(api.getProperty('highlightAccKeysRef')).toBe(true)
    expect(api.getHighlightAccKeysRef()).toBe(true)
    expect(wrapper.get('.sapMLabelTextWrapper').classes()).toContain('sapUiAccKeysHighlighDom')

    api.setHighlightAccKeysRef(false)
    await wrapper.vm.$nextTick()
    expect(api.getProperty('highlightAccKeysRef')).toBe(false)
    expect(wrapper.get('.sapMLabelTextWrapper').classes()).not.toContain('sapUiAccKeysHighlighDom')
  })

  it('adds overflow margin only for a same-toolbar label and control in the same layout group', () => {
    let targetGroup = 'form-field'
    let toolbarContainsTarget = true
    let isOverflowToolbar = true
    const target = {
      getId: () => 'overflow-input',
      getLayoutData: () => ({ isA: (name: string) => name === 'sap.m.OverflowToolbarLayoutData', getGroup: () => targetGroup }),
    }
    const wrapper = mount(Ui5Label, { props: { text: 'Name', labelFor: target } })
    const api = wrapper.vm as unknown as Ui5LabelPublicApi
    const labelLayoutData = {
      isA: (name: string) => name === 'sap.m.OverflowToolbarLayoutData',
      getGroup: () => 'form-field',
    }
    api.setLayoutData(labelLayoutData)
    const toolbar = {
      isA: (name: string) => isOverflowToolbar && name === 'sap.m.OverflowToolbar',
      indexOfContent: (control: unknown) => toolbarContainsTarget && control === target ? 0 : -1,
    }
    const labelContext = {
      getLabelFor: () => target.getId(),
      getDomRef: api.getDomRef,
      getParent: () => toolbar,
      getLayoutData: api.getLayoutData,
    } as unknown as Parameters<Ui5LabelOverflowToolbarConfig['onBeforeEnterOverflow']>[0]
    const config = api.getOverflowToolbarConfig()

    config.onBeforeEnterOverflow(labelContext)
    expect(wrapper.classes()).toContain('sapMLabelMediumMarginTop')

    targetGroup = 'different-group'
    config.onBeforeEnterOverflow(labelContext)
    expect(wrapper.classes()).not.toContain('sapMLabelMediumMarginTop')

    targetGroup = 'form-field'
    toolbarContainsTarget = false
    config.onBeforeEnterOverflow(labelContext)
    expect(wrapper.classes()).not.toContain('sapMLabelMediumMarginTop')

    toolbarContainsTarget = true
    isOverflowToolbar = false
    config.onBeforeEnterOverflow(labelContext)
    expect(wrapper.classes()).not.toContain('sapMLabelMediumMarginTop')

    wrapper.element.classList.add('sapMLabelMediumMarginTop')
    config.onAfterExitOverflow(api)
    expect(wrapper.classes()).not.toContain('sapMLabelMediumMarginTop')

    expect(api.destroyLayoutData().getLayoutData()).toBeNull()
  })

  it('maps design, width, alignment, direction and wrapping to SAP classes and DOM styles', () => {
    const wrapper = mount(Ui5Label, {
      props: {
        text: 'A longer label',
        design: 'Bold',
        width: '12rem',
        textAlign: 'Center',
        textDirection: 'RTL',
        wrapping: true,
        displayOnly: true,
        vAlign: 'Middle',
        tooltip: 'Label tooltip',
      },
    })

    expect(wrapper.classes()).toContain('sapMLabelWrapped')
    expect(wrapper.classes()).toContain('sapMLabelDisplayOnly')
    expect(wrapper.classes()).not.toContain('sapMLabelMaxWidth')
    expect(wrapper.attributes('dir')).toBe('rtl')
    expect(wrapper.attributes('title')).toBe('Label tooltip')
    expect((wrapper.element as HTMLElement).style.width).toBe('12rem')
    expect((wrapper.element as HTMLElement).style.fontWeight).toBe('bold')
    expect((wrapper.element as HTMLElement).style.textAlign).toBe('center')
    expect((wrapper.element as HTMLElement).style.verticalAlign).toBe('middle')
    expect((wrapper.get('.sapMLabelInner').element as HTMLElement).style.justifyContent).toBe('center')
  })

  it('exposes SAP property defaults and updates through imperative setters', async () => {
    const wrapper = mount(Ui5Label)
    const api = wrapper.vm as unknown as Ui5LabelPublicApi

    expect(api.getDesign()).toBe('Standard')
    expect(api.getText()).toBe('')
    expect(api.getTextAlign()).toBe('Begin')
    expect(api.getTextDirection()).toBe('Inherit')
    expect(api.getWidth()).toBe('')
    expect(api.getRequired()).toBe(false)
    expect(api.getDisplayOnly()).toBe(false)
    expect(api.getWrapping()).toBe(false)
    expect(api.getWrappingType()).toBe('Normal')
    expect(api.getVAlign()).toBe('Inherit')
    expect(api.getShowColon()).toBe(false)
    expect(api.getHighlightAccKeysRef()).toBe(false)

    api.setDesign('Bold').setText('Product').setTextAlign('Center').setTextDirection('RTL').setWidth('12rem').setRequired(true).setDisplayOnly(true).setWrapping(true).setWrappingType('Hyphenated').setVAlign('Top').setShowColon(true).setHighlightAccKeysRef(true)
    await wrapper.vm.$nextTick()

    expect(api.getProperty('design')).toBe('Bold')
    expect(api.getProperty('text')).toBe('Product')
    expect(api.getProperty('textAlign')).toBe('Center')
    expect(api.getProperty('textDirection')).toBe('RTL')
    expect(api.getProperty('width')).toBe('12rem')
    expect(api.getProperty('required')).toBe(true)
    expect(api.getProperty('displayOnly')).toBe(true)
    expect(api.getProperty('wrapping')).toBe(true)
    expect(api.getProperty('wrappingType')).toBe('Hyphenated')
    expect(api.getProperty('vAlign')).toBe('Top')
    expect(api.getProperty('showColon')).toBe(true)
    expect(api.getProperty('highlightAccKeysRef')).toBe(true)
    expect(wrapper.get('.sapMLabelColonAndRequired').attributes('data-colon')).toBe(':')
    expect(wrapper.emitted('update:showColon')).toEqual([[true]])
  })

  it('preserves line breaks in wrapped label text', () => {
    const wrapper = mount(Ui5Label, {
      props: { text: 'First line\nSecond line', width: '10rem', wrapping: true },
    })

    expect(wrapper.classes()).toContain('sapMLabelWrapped')
    expect(wrapper.get('.sapMLabelTextWrapper bdi').text()).toBe('First line\nSecond line')
  })

  it('uses OpenUI5 hyphenation for wrapped labels and restores source text when disabled', async () => {
    const wrapper = mount(Ui5Label, { props: { text: 'Extraordinary', width: '6rem', wrapping: true, wrappingType: 'Hyphenated' } })
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(wrapper.classes()).toContain('sapUiHyphenation')
    expect(wrapper.get('.sapMLabelTextWrapper bdi').text()).toBe('Extra\u00ADordinary')

    await wrapper.setProps({ wrappingType: 'Normal' })
    expect(wrapper.classes()).not.toContain('sapUiHyphenation')
    expect(wrapper.get('.sapMLabelTextWrapper bdi').text()).toBe('Extraordinary')
  })

  it('maps explicit left and right alignment to the label inner flex container', () => {
    const left = mount(Ui5Label, { props: { text: 'Left aligned', textAlign: 'Left' } })
    const right = mount(Ui5Label, { props: { text: 'Right aligned', textAlign: 'Right' } })

    expect((left.get('.sapMLabelInner').element as HTMLElement).style.justifyContent).toBe('left')
    expect((right.get('.sapMLabelInner').element as HTMLElement).style.justifyContent).toBe('right')
  })

  it('uses OpenUI5 physical alignment for LTR and RTL text directions', () => {
    const ltrEnd = mount(Ui5Label, { props: { text: 'End', width: '10rem', textAlign: 'End', textDirection: 'LTR' } })
    const rtlBegin = mount(Ui5Label, { props: { text: 'Begin', width: '10rem', textAlign: 'Begin', textDirection: 'RTL' } })
    const rtlEnd = mount(Ui5Label, { props: { text: 'End', width: '10rem', textAlign: 'End', textDirection: 'RTL' } })
    const rtlLeft = mount(Ui5Label, { props: { text: 'Left', textAlign: 'Left', textDirection: 'RTL' } })
    const rtlRight = mount(Ui5Label, { props: { text: 'Right', textAlign: 'Right', textDirection: 'RTL' } })

    expect((ltrEnd.element as HTMLElement).style.textAlign).toBe('right')
    expect((rtlBegin.element as HTMLElement).style.textAlign).toBe('right')
    expect((rtlEnd.element as HTMLElement).style.textAlign).toBe('left')
    expect((rtlLeft.element as HTMLElement).style.textAlign).toBe('left')
    expect((rtlRight.element as HTMLElement).style.textAlign).toBe('')
  })

  it('renders slotted text and resolves Label-like labelFor associations', () => {
    const wrapper = mount(Ui5Label, {
      props: { labelFor: { getId: () => 'field-id' } },
      slots: { default: 'Slot label' },
    })

    expect(wrapper.attributes('for')).toBe('field-id')
    expect(wrapper.get('.sapMLabelTextWrapper').text()).toBe('Slot label')
  })

  it('exposes SAP metadata, imperative property APIs, update events, and accessibility info', async () => {
    const wrapper = mount(Ui5Label, { props: { text: 'Name' } })
    const api = wrapper.vm as unknown as {
      getMetadata: () => typeof ui5LabelMetadata
      getText: () => string
      setText: (value: string) => unknown
      getRequired: () => boolean
      setRequired: (value: boolean) => unknown
      getAccessibilityInfo: () => { description: string, required: boolean }
      getOverflowToolbarConfig: () => { canOverflow: boolean, propsUnrelatedToSize: string[] }
      getTextsToBeHyphenated: () => { main: string }
      getDomRefsForHyphenatedTexts: () => { main: HTMLElement | null }
      setIsInColumnHeaderContext: (value: boolean) => void
      _getToolbarInteractive: () => boolean
    }
    expect(api.getMetadata()).toBe(ui5LabelMetadata)
    api.setText('Product')
    api.setRequired(true)
    await wrapper.vm.$nextTick()
    expect(api.getText()).toBe('Product')
    expect(wrapper.emitted('update:text')).toEqual([['Product']])
    expect(wrapper.emitted('update:required')).toEqual([[true]])
    expect(api.getAccessibilityInfo()).toEqual({ description: 'Product', required: true })
    api.setIsInColumnHeaderContext(true)
    expect(api.getAccessibilityInfo().required).toBe(false)
    expect(api.getOverflowToolbarConfig()).toMatchObject({ canOverflow: true, propsUnrelatedToSize: ['design', 'required', 'displayOnly'] })
    expect(api.getTextsToBeHyphenated()).toEqual({ main: 'Product' })
    expect(api.getDomRefsForHyphenatedTexts().main).toBe(wrapper.get('bdi').element)
    expect(api._getToolbarInteractive()).toBe(false)
  })

  it('uses an associated control id for the native label target and preserves input-specific label ids', () => {
    const native = mount(Ui5Label, { props: { text: 'Quantity', labelFor: { getId: () => 'input-control', getIdForLabel: () => 'input-native' } } })
    expect(native.element.tagName).toBe('LABEL')
    expect(native.attributes('for')).toBe('input-native')
    const nonLabelable = mount(Ui5Label, { props: { labelFor: { getId: () => 'other-control', hasLabelableHTMLElement: () => false } } })
    expect(nonLabelable.element.tagName).toBe('SPAN')
    expect(nonLabelable.attributes('for')).toBeUndefined()
  })

  it('integrates with Ui5Input native label association and reverse label lookup', () => {
    const input = mount(Ui5Input, { props: { id: 'labelled-input' }, attachTo: document.body })
    const inputApi = input.vm as unknown as {
      getId: () => string
      getIdForLabel: () => string
      hasLabelableHTMLElement: () => boolean
      getLabels: () => HTMLElement[]
    }
    const label = mount(Ui5Label, {
      props: { id: 'input-label', text: 'Product Name', labelFor: inputApi },
      attachTo: document.body,
    })

    expect(label.element.tagName).toBe('LABEL')
    expect(label.attributes('for')).toBe('labelled-input-inner')
    expect(inputApi.getId()).toBe('labelled-input')
    expect(inputApi.hasLabelableHTMLElement()).toBe(true)
    expect(inputApi.getLabels()).toContain(label.element)

    label.unmount()
    input.unmount()
  })

  it('reflects a labeled input required state in the asterisk and accessibility info', async () => {
    const input = mount(Ui5Input, { props: { id: 'required-input', required: false } })
    const inputApi = input.vm as unknown as { getId: () => string, getRequired: () => boolean, setRequired: (value: boolean) => unknown }
    const label = mount(Ui5Label, { props: { text: 'Required field', labelFor: inputApi } })
    const labelApi = label.vm as unknown as Ui5LabelPublicApi

    expect(label.classes()).not.toContain('sapMLabelRequired')
    expect(labelApi.getAccessibilityInfo().required).toBe(false)

    inputApi.setRequired(true)
    await input.vm.$nextTick()
    await label.vm.$nextTick()

    expect(label.classes()).toContain('sapMLabelRequired')
    expect(labelApi.isRequired()).toBe(true)
    expect(labelApi.getAccessibilityInfo()).toEqual({ description: 'Required field', required: true })

    input.unmount()
    label.unmount()
  })

  it('syncs the label initial with the native access key of an opted-in input', async () => {
    const input = mount(Ui5Input, { props: { id: 'access-key-input', highlightAccKeysRef: true } })
    const inputApi = input.vm as unknown as Ui5InputPublicApi
    const label = mount(Ui5Label, { props: { text: 'Product Name', labelFor: inputApi } })
    const labelApi = label.vm as unknown as Ui5LabelPublicApi

    await input.vm.$nextTick()
    await label.vm.$nextTick()
    expect(inputApi.getProperty('accesskey')).toBe('p')
    expect(input.get('input').attributes('accesskey')).toBe('p')

    labelApi.setText('Quantity')
    await label.vm.$nextTick()
    await input.vm.$nextTick()
    expect(inputApi.getProperty('accesskey')).toBe('q')
    expect(input.get('input').attributes('accesskey')).toBe('q')

    inputApi.setProperty('highlightAccKeysRef', false)
    labelApi.setText('Name')
    await label.vm.$nextTick()
    await input.vm.$nextTick()
    expect(inputApi.getProperty('accesskey')).toBe('q')

    label.unmount()
    input.unmount()
  })
})
