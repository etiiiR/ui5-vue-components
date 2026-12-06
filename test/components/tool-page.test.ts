import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, inject, nextTick, ref } from 'vue'
import Ui5Button from '../../packages/ui5-vue/src/Ui5Button.vue'
import Ui5Text from '../../packages/ui5-vue/src/Ui5Text.vue'
import Ui5ToolHeader from '../../packages/ui5-vue/src/Ui5ToolHeader.vue'
import Ui5ToolHeaderUtilitySeparator from '../../packages/ui5-vue/src/Ui5ToolHeaderUtilitySeparator.vue'
import { ui5ToolPageKey, ui5ToolPageMediaRange } from '../../packages/ui5-vue/src/ui5ToolPage'
import Ui5ToolPage from '../../packages/ui5-vue/src/Ui5ToolPage.vue'

function setWindowWidth(width: number) {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: width })
  window.dispatchEvent(new Event('resize'))
}

afterEach(() => {
  setWindowWidth(1024)
  document.body.innerHTML = ''
})

describe('sap.tnt.ToolPage', () => {
  it('renders a header slot added or removed by the parent', async () => {
    const showHeader = ref(false)
    const wrapper = mount(defineComponent({
      setup: () => () => h(Ui5ToolPage, {}, showHeader.value ? { header: () => h('div', 'Header') } : {}),
    }))
    try {
      expect(wrapper.find('.sapTntToolPageHeader').exists()).toBe(false)
      showHeader.value = true
      await nextTick()
      expect(wrapper.get('.sapTntToolPageHeader').text()).toBe('Header')
      showHeader.value = false
      await nextTick()
      expect(wrapper.find('.sapTntToolPageHeader').exists()).toBe(false)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('renders the SAPUI5 1.153 ToolPage DOM', () => {
    setWindowWidth(1024)
    const wrapper = mount(Ui5ToolPage, {
      props: { id: 'tp' },
      slots: { header: () => h('div', { id: 'h' }), mainContents: () => h(Ui5Text, { id: 'main', text: 'Main' }) },
    })
    expect(wrapper.classes()).toEqual(['sapTntToolPage', 'sapTntToolPage-LayoutM'])
    expect(wrapper.find('.sapTntToolPageHeaderWrapper > header > #tp-header.sapTntToolPageHeader > #h').exists()).toBe(true)
    expect(wrapper.get('.sapTntToolPageContentWrapper').classes()).not.toContain('sapTntToolPageAsideCollapsed')
    expect(wrapper.get('#tp-main').classes()).toEqual(['sapTntToolPageMain', 'sapTntToolPageMainBackground-Standard'])
    expect(wrapper.find('#tp-main > .sapTntToolPageMainContent > .sapTntToolPageMainContentWrapper > #main').exists()).toBe(true)
  })

  it('adds the subheader, side content and background design', () => {
    const wrapper = mount(Ui5ToolPage, {
      props: { id: 'tp', contentBackgroundDesign: 'Solid' },
      slots: { header: () => h('div'), subHeader: () => h('div', { id: 'sub' }), sideContent: () => h('nav', { id: 'side' }) },
    })
    expect(wrapper.classes()).toContain('sapTntToolPageWithSideContent')
    expect(wrapper.get('.sapTntToolPageHeaderWrapper').classes()).toContain('sapTntToolPageHeaderWithSubHeaderWrapper')
    expect(wrapper.find('#tp-subHeader > #sub').exists()).toBe(true)
    expect(wrapper.find('#tp-aside.sapTntToolPageAside > .sapTntToolPageAsideContent > #side').exists()).toBe(true)
    expect(wrapper.get('#tp-main').classes()).toContain('sapTntToolPageMainBackground-Solid')
  })

  it('collapses the side content on the S layout unless sideExpanded was set, and after a side selection there', async () => {
    expect([599, 600].map(width => ui5ToolPageMediaRange(width))).toEqual(['S', 'M'])
    expect(ui5ToolPageMediaRange(1200, true)).toBe('S')
    let context: { sideExpanded: { value: boolean }, onSideNavigationItemSelect: () => void } | undefined
    const Side = defineComponent({ setup: () => {
      context = inject(ui5ToolPageKey) as typeof context
      return () => h('nav')
    } })
    setWindowWidth(1024)
    const wrapper = mount(Ui5ToolPage, { attachTo: document.body, props: { id: 'tp' }, slots: { sideContent: () => h(Side) } })
    expect(context?.sideExpanded.value).toBe(true)
    setWindowWidth(500)
    await nextTick()
    expect(wrapper.classes()).toContain('sapTntToolPage-LayoutS')
    expect(wrapper.get('.sapTntToolPageContentWrapper').classes()).toContain('sapTntToolPageAsideCollapsed')
    expect(context?.sideExpanded.value).toBe(false)
    ;(wrapper.vm as unknown as { setSideExpanded: (value: boolean) => void }).setSideExpanded(true)
    await nextTick()
    expect(context?.sideExpanded.value).toBe(true)
    context?.onSideNavigationItemSelect()
    await nextTick()
    expect(wrapper.emitted('update:sideExpanded')?.at(-1)).toEqual([false])
    wrapper.unmount()
  })
})

describe('sap.tnt.ToolHeader', () => {
  it('is an OverflowToolbar with the ToolHeader classes and the overflow button at the utility separator', async () => {
    const wrapper = mount(Ui5ToolHeader, {
      attachTo: document.body,
      props: { id: 'th' },
      slots: { default: () => [h(Ui5Button, { id: 'a', text: 'A' }), h(Ui5ToolHeaderUtilitySeparator), h(Ui5Button, { id: 'b', icon: 'sap-icon://bell' })] },
    })
    await nextTick()
    const root = wrapper.get('#th')
    expect(root.classes()).toEqual(expect.arrayContaining(['sapTntToolHeader', 'sapContrast', 'sapContrastPlus', 'sapMOTB', 'sapMTB']))
    expect([...root.element.children].map(child => child.id)).toEqual(['a', 'th-overflowButtonClone', 'b'])
    wrapper.unmount()
  })

  it('puts the overflow button at the end without a separator', async () => {
    const wrapper = mount(Ui5ToolHeader, { attachTo: document.body, props: { id: 'th2' }, slots: { default: () => [h(Ui5Button, { id: 'c', text: 'C' })] } })
    await nextTick()
    expect([...wrapper.get('#th2').element.children].map(child => child.id)).toEqual(['c', 'th2-overflowButtonClone'])
    wrapper.unmount()
  })
})
