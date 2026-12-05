import type { Ui5TitlePublicApi } from '../../packages/ui5-vue/src/ui5Title'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import Ui5Title from '../../packages/ui5-vue/src/Ui5Title.vue'
import { ui5TitleMetadata } from '../../packages/ui5-vue/src/ui5TitleMetadata'

describe('sap.m.Title', () => {
  it('preserves the native null default for the text property getter', () => {
    const api = mount(Ui5Title).vm

    expect(api.getText()).toBe('')
    expect(api.getProperty('text')).toBe('')
    expect(api.getMetadata().getProperty('text')?.defaultValue).toBeNull()
  })

  it('renders automatic level as a heading with SAP default aria level and style', () => {
    const wrapper = mount(Ui5Title, { props: { text: 'Products' } })

    expect(wrapper.element.tagName).toBe('DIV')
    expect(wrapper.attributes('role')).toBe('heading')
    expect(wrapper.attributes('aria-level')).toBe('2')
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMTitle', 'sapMTitleStyleAuto', 'sapMTitleNoWrap']))
    expect(wrapper.get('span').text()).toBe('Products')
  })

  it('uses semantic heading level and keeps visual style independent', () => {
    const wrapper = mount(Ui5Title, { props: { level: 'H1', titleStyle: 'H3', text: 'Overview' } })

    expect(wrapper.element.tagName).toBe('H1')
    expect(wrapper.attributes('role')).toBeUndefined()
    expect(wrapper.classes()).toContain('sapMTitleStyleH3')
  })

  it('maps width, text alignment, direction, wrapping and tooltip', () => {
    const wrapper = mount(Ui5Title, {
      props: { width: '18rem', textAlign: 'End', textDirection: 'RTL', wrapping: true, tooltip: 'Full title', text: 'عنوان' },
    })

    expect(wrapper.classes()).toContain('sapMTitleWrap')
    expect(wrapper.classes()).not.toContain('sapMTitleMaxWidth')
    expect((wrapper.element as HTMLElement).style.width).toBe('18rem')
    expect((wrapper.element as HTMLElement).style.textAlign).toBe('left')
    expect(wrapper.attributes('title')).toBe('Full title')
    expect(wrapper.get('span').attributes('dir')).toBe('rtl')
  })

  it.each([
    ['Begin', 'LTR', 'left'],
    ['End', 'LTR', 'right'],
    ['Begin', 'RTL', 'right'],
    ['End', 'RTL', 'left'],
    ['Center', 'RTL', 'center'],
  ] as const)('maps SAP text alignment %s in %s direction', (textAlign, textDirection, expected) => {
    const wrapper = mount(Ui5Title, { props: { text: 'Title', width: '12rem', textAlign, textDirection } })
    expect((wrapper.element as HTMLElement).style.textAlign).toBe(expected)
  })

  it('forwards consumer class, style, data and ARIA attributes to the rendered title', () => {
    const wrapper = mount(Ui5Title, {
      props: { text: 'Consumer title' },
      attrs: {
        'class': 'consumer-title',
        'style': { color: 'rgb(255, 0, 0)' },
        'data-testid': 'title-with-consumer-attrs',
        'aria-describedby': 'title-help',
      },
    })

    expect(wrapper.classes()).toContain('consumer-title')
    expect(wrapper.attributes('data-testid')).toBe('title-with-consumer-attrs')
    expect(wrapper.attributes('aria-describedby')).toBe('title-help')
    expect((wrapper.element as HTMLElement).style.color).toBe('rgb(255, 0, 0)')
  })

  it('renders Vue content slot in place of text', () => {
    const wrapper = mount(Ui5Title, { props: { text: 'ignored' }, slots: { default: '<a href="#">Linked title</a>' } })
    expect(wrapper.get('a').text()).toBe('Linked title')
  })

  it('supports the generated content aggregation API and VNode binding', async () => {
    const wrapper = mount(Ui5Title, { props: { id: 'title-content-api', text: 'Fallback title' } })
    const api = wrapper.vm as unknown as Ui5TitlePublicApi
    const content = h('a', { href: '/products' }, 'Products link')

    api.setContent(content)
    await wrapper.vm.$nextTick()
    expect(api.getContent()).toBe(content)
    expect(wrapper.get('#title-content-api-inner a').attributes('href')).toBe('/products')
    expect(wrapper.get('#title-content-api-inner a').text()).toBe('Products link')
    expect(wrapper.emitted('update:content')).toEqual([[content]])

    expect(api.destroyContent().getText()).toBe('Fallback title')
    await wrapper.vm.$nextTick()
    expect(api.getContent()).toBeNull()
    expect(wrapper.get('#title-content-api-inner').text()).toBe('Fallback title')
    expect(wrapper.emitted('update:content')).toEqual([[content], [null]])
  })

  it('resolves an associated core title for rendering and accessibility', async () => {
    const associatedTitle = {
      getId: () => 'core-title-id',
      getText: () => 'Core title text',
      getLevel: () => 'H1' as const,
      getTooltip_AsString: () => 'Core title tooltip',
    }
    const wrapper = mount(Ui5Title, {
      props: { id: 'associated-title', text: 'Local title', level: 'H5', tooltip: 'Local tooltip', title: associatedTitle },
    })
    const api = wrapper.vm as unknown as Ui5TitlePublicApi

    expect(api.getTitle()).toBe('core-title-id')
    expect(wrapper.element.tagName).toBe('H1')
    expect(wrapper.get('#associated-title-inner').text()).toBe('Core title text')
    expect(wrapper.attributes('title')).toBe('Core title tooltip')
    expect(api.getAccessibilityInfo().description).toBe('Core title text')
    expect(api.getTextsToBeHyphenated()).toEqual({ main: 'Core title text' })
    expect(api.getDomRefsForHyphenatedTexts()).toBeUndefined()

    api.setContent(h('strong', 'Assigned content'))
    await wrapper.vm.$nextTick()
    expect(wrapper.element.tagName).toBe('H5')
    expect(wrapper.get('#associated-title-inner').text()).toBe('Assigned content')
    expect(wrapper.attributes('title')).toBe('Local tooltip')

    api.destroyContent()
    await wrapper.vm.$nextTick()
    expect(wrapper.element.tagName).toBe('H1')

    api.setTitle(null)
    await wrapper.vm.$nextTick()
    expect(api.getTitle()).toBeNull()
    expect(wrapper.element.tagName).toBe('H5')
    expect(wrapper.get('#associated-title-inner').text()).toBe('Local title')
    expect(wrapper.attributes('title')).toBe('Local tooltip')
    expect(wrapper.emitted('update:title')).toEqual([[null]])
  })

  it('exposes SAP metadata and the fluent ManagedObject property API', async () => {
    const wrapper = mount(Ui5Title, { props: { id: 'title-api', text: 'Products' } })
    const api = wrapper.vm as unknown as Ui5TitlePublicApi

    expect(api.getMetadata()).toBe(ui5TitleMetadata)
    expect(api.isA(['sap.m.Title', 'sap.ui.core.Control', 'sap.ui.core.ITitle'])).toBe(true)
    expect(ui5TitleMetadata.getDefaultAggregationName()).toBe('content')
    expect(ui5TitleMetadata.getAssociation('title')?.type).toBe('sap.ui.core.Title')
    expect(api.getDomRef()).toBe(wrapper.element)
    expect(api.getTextDomRef()).toBe(wrapper.get('#title-api-inner').element)

    const chain = api.setText('Orders').setWrapping(true).setTitle('core-title-id')
    await wrapper.vm.$nextTick()

    expect(chain.getText()).toBe('Orders')
    expect(api.getWrapping()).toBe(true)
    expect(api.getTitle()).toBe('core-title-id')
    expect(wrapper.emitted('update:text')).toEqual([['Orders']])
    expect(wrapper.emitted('update:wrapping')).toEqual([[true]])
    expect(wrapper.emitted('update:title')).toEqual([['core-title-id']])
    expect(wrapper.get('.sapMTitle').text()).toBe('Orders')
  })

  it('renders the inherited invisible placeholder and supports native hyphenation mode', async () => {
    const wrapper = mount(Ui5Title, { props: { id: 'hidden-title', visible: false } })
    const api = wrapper.vm as unknown as Ui5TitlePublicApi

    expect(wrapper.get('.sapUiHiddenPlaceholder').attributes('id')).toBe('sap-ui-invisible-hidden-title')
    expect(api.getVisible()).toBe(false)
    expect(api.getDomRef()).toBeNull()

    api.setVisible(true).setWrapping(true).setWrappingType('Hyphenated')
    await wrapper.vm.$nextTick()

    expect(wrapper.get('.sapMTitle').classes()).toContain('sapUiHyphenation')
    expect(api.getTextsToBeHyphenated()).toEqual({ main: '' })
    expect(api.getDomRefsForHyphenatedTexts()?.main).toBe(wrapper.get('#hidden-title-inner').element)
  })

  it('supports inherited TooltipBase and layoutData aggregation APIs', async () => {
    const wrapper = mount(Ui5Title, { props: { text: 'Title', tooltip: 'Title help', layoutData: { shrinkable: true } } })
    const api = wrapper.vm as unknown as Ui5TitlePublicApi
    const tooltip = { getText: () => 'Tooltip control text' }

    expect(api.getTooltip_AsString()).toBe('Title help')
    expect(api.getTooltip_Text()).toBe('Title help')
    api.setTooltip(tooltip).setLayoutData({ shrinkable: false })
    await wrapper.vm.$nextTick()
    expect(api.getTooltip()).toBe(tooltip)
    expect(api.getTooltip_AsString()).toBe('')
    expect(api.getTooltip_Text()).toBe('Tooltip control text')
    expect(wrapper.attributes('title')).toBeUndefined()
    expect(api.getAggregation('layoutData')).toEqual({ shrinkable: false })
    api.destroyAggregation('tooltip').destroyLayoutData()
    expect(api.getTooltip()).toBeNull()
    expect(api.getLayoutData()).toBeNull()
    expect(wrapper.emitted('update:tooltip')).toEqual([[tooltip], [null]])
  })

  it('shows the full truncated title with explicit tooltip text only while hovered', async () => {
    const wrapper = mount(Ui5Title, { props: { text: 'A long page title', tooltip: 'More details' } })
    const root = wrapper.element as HTMLElement
    Object.defineProperty(root, 'clientWidth', { configurable: true, value: 80 })
    Object.defineProperty(root, 'scrollWidth', { configurable: true, value: 140 })

    expect(wrapper.attributes('title')).toBe('More details')
    await wrapper.trigger('mouseenter')
    expect(wrapper.attributes('title')).toBe('A long page title - More details')
    await wrapper.trigger('mouseleave')
    expect(wrapper.attributes('title')).toBe('More details')
  })
})
