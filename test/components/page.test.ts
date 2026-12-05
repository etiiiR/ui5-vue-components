import type { Ui5PagePublicApi } from '../../packages/ui5-vue/src/ui5Page'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import Ui5Bar from '../../packages/ui5-vue/src/Ui5Bar.vue'
import Ui5Button from '../../packages/ui5-vue/src/Ui5Button.vue'
import Ui5Page from '../../packages/ui5-vue/src/Ui5Page.vue'
import { ui5PageMetadata } from '../../packages/ui5-vue/src/ui5PageMetadata'

describe('sap.m.Page', () => {
  it('renders SAP page structure with a title, scrollable content and fixed footer', () => {
    const wrapper = mount(Ui5Page, {
      props: { id: 'orders', title: 'Orders' },
      slots: { default: '<p>Order content</p>', footer: '<div class="sapMIBar">Footer actions</div>' },
    })

    expect(wrapper.classes()).toContain('sapMPage')
    expect(wrapper.classes()).toContain('sapMPageWithHeader')
    expect(wrapper.classes()).toContain('sapMPageWithFooter')
    expect(wrapper.get('.sapMPageHeader .sapMTitle').text()).toBe('Orders')
    expect(wrapper.get('#orders-cont').classes()).toContain('sapMPageEnableScrolling')
    expect(wrapper.get('.sapMPageFooter').text()).toContain('Footer actions')
  })

  it('renders the default header bar when title and custom header are empty', () => {
    const wrapper = mount(Ui5Page, { slots: { default: 'Content' } })

    expect(wrapper.classes()).toContain('sapMPageWithHeader')
    expect(wrapper.find('.sapMPageHeader .sapMBar').exists()).toBe(true)
    expect(wrapper.find('.sapMPageHeader .sapMTitle').exists()).toBe(false)
  })

  it('renders custom header, subheader and honors visibility and scrolling flags', () => {
    const wrapper = mount(Ui5Page, {
      props: { showHeader: false, showSubHeader: true, showFooter: false, enableScrolling: false },
      slots: { customHeader: '<div class="custom">Custom header</div>', subHeader: '<div>Filters</div>', footer: '<div>Footer</div>' },
    })

    expect(wrapper.find('.sapMPageHeader').exists()).toBe(false)
    expect(wrapper.find('.sapMPageSubHeader').text()).toBe('Filters')
    expect(wrapper.find('.sapMPageFooter').exists()).toBe(true)
    expect(wrapper.find('.sapMPageFooter').classes()).toContain('sapUiHidden')
    expect(wrapper.get('section').classes()).not.toContain('sapMPageEnableScrolling')
    expect(wrapper.classes()).toContain('sapMPageWithSubHeader')
  })

  it('fires navButtonPress and reflects exposed API property updates', async () => {
    const wrapper = mount(Ui5Page, { props: { id: 'p', title: 'Initial', showNavButton: true } })
    const api = wrapper.vm as unknown as Ui5PagePublicApi

    await wrapper.get('#p-navButton').trigger('click')
    expect(wrapper.emitted('navButtonPress')).toHaveLength(1)
    expect(wrapper.emitted('navButtonTap')).toHaveLength(1)
    expect(wrapper.get('#p-navButton .sapUiIcon').attributes('data-sap-ui-icon-content')).toBeDefined()
    expect(api.getId()).toBeTruthy()
    expect(api.getDomRef()).toBe(wrapper.element)
    expect(api.getMetadata()).toBe(ui5PageMetadata)
    expect(api.isA(['sap.m.Page', 'sap.ui.core.Control'])).toBe(true)
    expect(api.getTitle()).toBe('Initial')
    expect(api.getNavButtonType()).toBe('Back')
    expect(api.setTitle('Updated').getTitle()).toBe('Updated')
    expect(wrapper.emitted('update:title')).toEqual([['Updated']])
    expect(api.getContent()).toHaveLength(0)
    expect(api.getFooter()).toBeNull()
  })

  it('applies the PageRenderer IBar contexts to header, subheader and footer bars', () => {
    const wrapper = mount(Ui5Page, {
      props: { id: 'pg', title: 'T' },
      slots: {
        subHeader: () => h(Ui5Bar, { id: 'sub' }),
        footer: () => h(Ui5Bar, { id: 'foot' }, { left: () => [h(Ui5Button, { text: 'a' }), h(Ui5Button, { text: 'b' })] }),
      },
    })
    const header = wrapper.get('#pg-intHeader')
    expect(header.element.tagName).toBe('DIV')
    expect(header.classes()).toEqual(expect.arrayContaining(['sapMIBar-CTX', 'sapMHeader-CTX', 'sapMPageHeader', 'sapContrastPlus']))
    expect(header.attributes('aria-labelledby')).toBeUndefined()
    expect(wrapper.get('#pg-intHeader-InvisibleText').text()).toBe('Header actions')
    expect(wrapper.get('#sub').classes()).toEqual(expect.arrayContaining(['sapMSubHeader-CTX', 'sapContrastPlus']))
    expect(wrapper.get('#foot').classes()).toEqual(expect.arrayContaining(['sapMFooter-CTX', 'sapContrast', 'sapContrastPlus']))
    expect(wrapper.get('#foot').attributes('aria-labelledby')).toBe('foot-InvisibleText')
    expect(wrapper.get('#foot-InvisibleText').text()).toBe('Footer actions')
    expect(wrapper.get('#pg-cont').attributes('tabindex')).toBeUndefined()
  })

  it('renders landmark roles and swaps landmark parts to div elements', () => {
    const wrapper = mount(Ui5Page, {
      props: { landmarkInfo: { rootLabel: 'Orders', headerRole: 'None' } },
      slots: { subHeader: '<div>Sub</div>', footer: '<div>Foot</div>' },
    })
    expect(wrapper.attributes()).toMatchObject({ 'role': 'region', 'aria-label': 'Orders' })
    expect(wrapper.get('.sapMPageHeader').element.tagName).toBe('DIV')
    expect(wrapper.get('.sapMPageHeader').attributes('role')).toBeUndefined()
    expect(wrapper.get('.sapMPageSubHeader').element.tagName).toBe('DIV')
    expect(wrapper.get('section').attributes('role')).toBe('main')
    expect(wrapper.get('.sapMPageFooter').attributes('role')).toBe('region')
  })

  it('animates a floating footer on showFooter changes', async () => {
    vi.useFakeTimers()
    const wrapper = mount(Ui5Page, { props: { floatingFooter: true }, slots: { footer: '<div>Foot</div>' } })
    await wrapper.setProps({ showFooter: false })
    expect(wrapper.get('.sapMPageFooter').classes()).toEqual(['sapMPageFooter', 'sapMPageFloatingFooter', 'sapMPageFooterControlHide'])
    expect(wrapper.classes()).not.toContain('sapMPageWithFooter')
    vi.advanceTimersByTime(350)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.sapMPageFooter').classes()).toContain('sapUiHidden')
    await wrapper.setProps({ showFooter: true })
    expect(wrapper.get('.sapMPageFooter').classes()).toEqual(['sapMPageFooter', 'sapMPageFloatingFooter', 'sapMPageFooterControlShow'])
    vi.useRealTimers()
  })

  it('matches the pinned Page property, aggregation and event metadata', () => {
    expect(ui5PageMetadata.getName()).toBe('sap.m.Page')
    expect(ui5PageMetadata.getDefaultAggregationName()).toBe('content')
    expect(ui5PageMetadata.getProperty('enableScrolling')?.defaultValue).toBe(true)
    expect(ui5PageMetadata.getProperty('backgroundDesign')?.defaultValue).toBe('Standard')
    expect(ui5PageMetadata.getAggregation('customHeader')?.type).toBe('sap.m.IBar')
    expect(ui5PageMetadata.getAggregation('headerContent')?.multiple).toBe(true)
    expect(ui5PageMetadata.getEvent('navButtonPress')).toBeDefined()
  })
})
