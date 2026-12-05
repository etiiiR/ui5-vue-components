import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { ui5HeroBannerBackgroundImage, ui5HeroBannerColumns } from '../../packages/ui5-vue/src/ui5HeroBanner'
import Ui5HeroBanner from '../../packages/ui5-vue/src/Ui5HeroBanner.vue'

describe('sap.f.HeroBanner', () => {
  it('renders the banner parts of the web component', () => {
    const wrapper = mount(Ui5HeroBanner, {
      props: { id: 'hb', headerText: 'Welcome', overlineText: 'Overline', text: 'Some text' },
      slots: { actions: () => 'Act', endContent: () => 'end' },
    })
    expect(wrapper.get('[role="banner"]').classes()).toContain('ui5-banner-root')
    expect(wrapper.get('.ui5-banner-overline').text()).toBe('Overline')
    expect(wrapper.get('h2.ui5-banner-heading').text()).toBe('Welcome')
    expect(wrapper.get('.ui5-banner-actions').text()).toBe('Act')
    expect(wrapper.get('.ui5-banner-block-start').text()).toBe('Some text')
    expect(wrapper.get('.ui5-banner-block-end').text()).toBe('end')
    expect(wrapper.get('.ui5-banner-content').classes()).toContain('ui5-banner-columns-first-wider')
  })

  it('omits the overline and actions when empty and maps the columns ratio', () => {
    const wrapper = mount(Ui5HeroBanner, { props: { headerText: 'Plain', columnsRatio: 'Equal' } })
    expect(wrapper.find('.ui5-banner-overline').exists()).toBe(false)
    expect(wrapper.find('.ui5-banner-actions').exists()).toBe(false)
    // The columns ratio takes effect only with end content (HeroBanner template).
    expect(wrapper.get('.ui5-banner-content').classes()).toEqual(['ui5-banner-content'])
    expect(wrapper.find('.ui5-banner-block-start').exists()).toBe(false)
    expect(wrapper.find('.ui5-banner-block-end').exists()).toBe(false)
    const equal = mount(Ui5HeroBanner, { props: { headerText: 'Plain', columnsRatio: 'Equal' }, slots: { endContent: () => 'end' } })
    expect(equal.get('.ui5-banner-content').classes()).toContain('ui5-banner-columns-equal')
    expect(ui5HeroBannerColumns('FirstWider')).toBe('2fr 1fr')
    expect(ui5HeroBannerColumns('Equal')).toBe('1fr 1fr')
  })

  it('applies width, height and the background image', () => {
    const wrapper = mount(Ui5HeroBanner, { props: { width: '400px', height: '200px', backgroundImage: 'a.png' } })
    const style = wrapper.attributes('style') ?? ''
    expect(style).toContain('width: 400px')
    expect(style).toContain('height: 200px')
    expect(style).toContain('a.png')
  })

  it('places the actions under the heading with actionsPlacement BottomStart', () => {
    const wrapper = mount(Ui5HeroBanner, { props: { headerText: 'Hi', actionsPlacement: 'BottomStart' }, slots: { actions: () => 'Act' } })
    expect(wrapper.attributes('data-actions-placement')).toBe('BottomStart')
    expect(wrapper.findAll('.ui5-banner-actions')).toHaveLength(1)
    expect(wrapper.get('.ui5-banner-header-text > .ui5-banner-actions').classes()).toContain('ui5-banner-actions-bottom-start')
  })

  it('makes the actions a grid item when the header is at the bottom with only end content', () => {
    const wrapper = mount(Ui5HeroBanner, { props: { headerText: 'Hi', headerBlockPlacement: 'Bottom' }, slots: { actions: () => 'Act', endContent: () => 'end' } })
    expect(wrapper.attributes('data-header-block-placement')).toBe('Bottom')
    const content = wrapper.get('.ui5-banner-content')
    expect([...content.element.children].map(child => child.className)).toEqual(['ui5-banner-header', 'ui5-banner-block ui5-banner-block-end', 'ui5-banner-actions ui5-banner-actions-grid-item'])
    const withStart = mount(Ui5HeroBanner, { props: { headerText: 'Hi', headerBlockPlacement: 'Bottom', text: 'start' }, slots: { actions: () => 'Act', endContent: () => 'end' } })
    expect(withStart.find('.ui5-banner-actions-grid-item').exists()).toBe(false)
    expect(withStart.get('.ui5-banner-header > .ui5-banner-actions').text()).toBe('Act')
  })

  it('takes a CSS background-image value like the web component and wraps a bare path', () => {
    expect(ui5HeroBannerBackgroundImage('url("x.jpg")')).toBe('url("x.jpg")')
    expect(ui5HeroBannerBackgroundImage('linear-gradient(red, blue)')).toBe('linear-gradient(red, blue)')
    expect(ui5HeroBannerBackgroundImage('a.png')).toBe('url("a.png")')
    expect(ui5HeroBannerBackgroundImage('')).toBeUndefined()
  })
})
