import type { Ui5BarPublicApi } from '../../packages/ui5-vue/src/ui5Bar'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createCommentVNode, h } from 'vue'
import Ui5Bar from '../../packages/ui5-vue/src/Ui5Bar.vue'
import { ui5BarMetadata } from '../../packages/ui5-vue/src/ui5BarMetadata'
import Ui5Text from '../../packages/ui5-vue/src/Ui5Text.vue'

describe('sap.m.Bar', () => {
  it('renders the SAP bar root, three content regions, roles and child marker', () => {
    const wrapper = mount(Ui5Bar, {
      slots: {
        left: () => h(Ui5Text, { text: 'Back' }),
        middle: () => h(Ui5Text, { text: 'Title' }),
        right: () => h(Ui5Text, { text: 'Action' }),
      },
    })

    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMIBar', 'sapMBar', 'sapMBar-CTX', 'sapMContent-CTX', 'sapMBarTitleAlignNone']))
    expect(wrapper.attributes('role')).toBeUndefined()
    expect(wrapper.attributes('data-sap-ui-fastnavgroup')).toBe('true')
    expect(wrapper.findAll('.sapMBarContainer')).toHaveLength(3)
    expect(wrapper.findAll('.sapMBarChild')).toHaveLength(3)
    expect(wrapper.find('.sapMBarPH .sapMText').text()).toBe('Title')
  })

  it('binds BarDesign and TitleAlignment and updates the corresponding SAP classes', async () => {
    const wrapper = mount(Ui5Bar, { props: { design: 'Header', titleAlignment: 'Center' } })
    const api = wrapper.vm as unknown as Ui5BarPublicApi

    expect(wrapper.classes()).toContain('sapMHeader-CTX')
    expect(wrapper.classes()).toContain('sapMBarTitleAlignCenter')
    expect(api.getDesign()).toBe('Header')
    api.setDesign('Footer').setTitleAlignment('Start')
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).toContain('sapMFooter-CTX')
    expect(wrapper.classes()).toContain('sapMBarTitleAlignStart')
    expect(wrapper.emitted('update:design')).toEqual([['Footer']])
    expect(wrapper.emitted('update:titleAlignment')).toEqual([['Start']])
  })

  it('starts the title at the beginning for SAP Horizon Auto alignment', () => {
    const wrapper = mount(Ui5Bar, { props: { titleAlignment: 'Auto' }, slots: { middle: () => 'Title' } })
    expect(wrapper.classes()).toContain('sapMBarTitleAlignAuto')
    expect(wrapper.find('.sapMBarPH').classes()).toContain('sapMBarPH')
  })

  it('marks the directional content areas with SAP RTL classes', () => {
    document.documentElement.dir = 'rtl'
    const wrapper = mount(Ui5Bar, { props: { contentLeft: [h('button')], contentRight: [h('button')] } })

    // BarRenderer only marks the right container.
    expect(wrapper.find('.sapMBarLeft').classes()).not.toContain('sapMRTL')
    expect(wrapper.find('.sapMBarRight').classes()).toContain('sapMRTL')
    expect(wrapper.find('.sapMBarPH').classes()).not.toContain('sapMRTL')

    wrapper.unmount()
    document.documentElement.dir = 'ltr'
  })

  it('treats v-if comment placeholders as empty Bar slot areas', () => {
    const wrapper = mount(Ui5Bar, {
      slots: {
        left: () => createCommentVNode('v-if'),
        middle: () => h('span', 'Title'),
        right: () => h('button', 'Action'),
      },
    })

    expect(wrapper.find('.sapMBarLeft').classes()).toContain('sapMBarEmpty')
    expect(wrapper.find('.sapMBarLeft .sapMBarChild').exists()).toBe(false)
  })

  it('supports the three content aggregation arrays and updates on removal', async () => {
    const left = h('span', { id: 'left-content' }, 'Back')
    const middle = h('span', { id: 'middle-content' }, 'Title')
    const right = h('span', { id: 'right-content' }, 'Action')
    const wrapper = mount(Ui5Bar, { props: { contentLeft: [left], contentMiddle: [middle], contentRight: [right] } })
    const api = wrapper.vm as unknown as Ui5BarPublicApi

    expect(api.getContentLeft()).toHaveLength(1)
    expect(wrapper.find('#middle-content').exists()).toBe(true)
    expect(api.removeContentRight(0)).toBe(right)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('#right-content').exists()).toBe(false)
    expect(api.removeAllContentLeft()).toEqual([left])
    expect(wrapper.emitted('update:contentLeft')?.at(-1)?.[0]).toEqual([])
  })

  it('applies ARIA labelling and matches inherited Control visibility lifecycle', async () => {
    const wrapper = mount(Ui5Bar, {
      props: { id: 'bar-control', ariaLabelledBy: ['page-label'], contentRight: [h('button'), h('button')] },
    })
    const api = wrapper.vm as unknown as Ui5BarPublicApi

    expect(api.getMetadata()).toBe(ui5BarMetadata)
    expect(api.isA(['sap.m.Bar', 'sap.m.IBar', 'sap.ui.core.Control'])).toBe(true)
    expect(api.toString()).toBe('Element sap.m.Bar#bar-control')
    api.addAriaLabelledBy('page-label-2')
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('aria-labelledby')).toBe('page-label page-label-2')
    expect(api.removeAriaLabelledBy(0)).toBe('page-label')
    expect(api.removeAllAriaLabelledBy()).toEqual(['page-label-2'])
    expect(wrapper.attributes('role')).toBe('toolbar')
    api.setVisible(false)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('#sap-ui-invisible-bar-control').classes()).toContain('sapUiHiddenPlaceholder')
    expect(api.getDomRef()).toBeNull()
    expect(wrapper.emitted('update:visible')).toEqual([[false]])
  })

  it('renders the BarRenderer class order and Footer design without page contrast classes', () => {
    const wrapper = mount(Ui5Bar, { props: { design: 'Footer' } })
    expect(wrapper.classes()).toEqual(['sapMIBar', 'sapMIBar-CTX', 'sapMBar', 'sapMFooter-CTX', 'sapMBar-CTX', 'sapMBarTitleAlignNone'])
    expect(wrapper.element.tagName).toBe('DIV')
  })

  it('applies IBar page contexts: tag always, context classes only for design Auto', async () => {
    const wrapper = mount(Ui5Bar)
    const api = wrapper.vm as unknown as Ui5BarPublicApi
    expect(api.isContextSensitive()).toBe(true)
    expect(api.getHTMLTag()).toBe('Div')
    api.applyTagAndContextClassFor('footer')
    await wrapper.vm.$nextTick()
    expect(wrapper.element.tagName).toBe('FOOTER')
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMFooter-CTX', 'sapContrast', 'sapContrastPlus']))
    expect(api.getContext().dialogFooter).toEqual({ contextClass: 'sapMFooter-CTX', tag: 'Footer' })

    const header = mount(Ui5Bar, { props: { design: 'SubHeader' } })
    const headerApi = header.vm as unknown as Ui5BarPublicApi
    headerApi.applyTagAndContextClassFor('header')
    await header.vm.$nextTick()
    expect(header.element.tagName).toBe('HEADER')
    expect(header.classes()).not.toContain('sapMHeader-CTX')
    headerApi.setHTMLTag('Div')
    await header.vm.$nextTick()
    expect(header.element.tagName).toBe('DIV')
  })

  it('marks empty containers only while the bar has content and writes the single-area width', () => {
    const empty = mount(Ui5Bar)
    expect(empty.findAll('.sapMBarEmpty')).toHaveLength(0)
    const rightOnly = mount(Ui5Bar, { slots: { right: () => h('button', 'R') } })
    expect(rightOnly.find('.sapMBarLeft').classes()).toEqual(['sapMBarLeft', 'sapMBarContainer', 'sapMBarEmpty'])
    expect(rightOnly.find('.sapMBarPH').classes()).toContain('sapMBarEmpty')
    expect(rightOnly.find('.sapMBarRight').attributes('style')).toBe('width: 100%;')
  })

  it('renders the internal HBox placeholder for enableFlexBox', () => {
    const wrapper = mount(Ui5Bar, { props: { id: 'fb', enableFlexBox: true }, slots: { middle: () => [h('span', 'A'), h('span', 'B')] } })
    const placeholder = wrapper.get('#fb-BarPH')
    expect(placeholder.classes()).toEqual(['sapMFlexBox', 'sapMHBox', 'sapMFlexBoxJustifyStart', 'sapMFlexBoxAlignItemsCenter', 'sapMFlexBoxWrapNoWrap', 'sapMFlexBoxAlignContentStretch', 'sapMFlexBoxBGTransparent', 'sapMBarPH', 'sapMBarFlexBoxWidth100'])
    expect(placeholder.findAll(':scope > .sapMFlexItem')).toHaveLength(2)
    expect(wrapper.findAll('.sapMBarChild')).toHaveLength(0)
    expect(wrapper.findAll('.sapMBarEmpty')).toHaveLength(0)
  })

  it('supports the internal root accessibility role and aria level', async () => {
    const wrapper = mount(Ui5Bar, { slots: { middle: () => 'Title' } })
    const api = wrapper.vm as unknown as Ui5BarPublicApi
    expect(api._getAccessibilityRole()).toBeUndefined()
    api._setRootAccessibilityRole('heading')._setRootAriaLevel('2')
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes()).toMatchObject({ 'role': 'heading', 'aria-level': '2' })
    expect(api._getRootAriaLevel()).toBe('2')
  })
})
