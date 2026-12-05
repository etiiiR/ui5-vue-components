import type { Ui5BreadcrumbsPublicApi } from '../../packages/ui5-vue/src/ui5Breadcrumbs'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5Breadcrumbs from '../../packages/ui5-vue/src/Ui5Breadcrumbs.vue'
import { ui5BreadcrumbsMetadata } from '../../packages/ui5-vue/src/ui5BreadcrumbsMetadata'

describe('sap.m.Breadcrumbs', () => {
  it('renders SAP navigation structure, link trail, current page and separators', () => {
    const wrapper = mount(Ui5Breadcrumbs, {
      props: {
        id: 'breadcrumbs',
        links: [
          { id: 'home', text: 'Home', href: '#home' },
          { id: 'catalog', text: 'Catalog', href: '#catalog' },
        ],
        currentLocationText: 'Details',
      },
    })

    expect(wrapper.element.tagName).toBe('NAV')
    expect(wrapper.attributes('id')).toBe('breadcrumbs')
    expect(wrapper.classes()).toContain('sapMBreadcrumbs')
    expect(wrapper.findAll('ol > li')).toHaveLength(3)
    expect(wrapper.findAll('.sapMBreadcrumbsSeparator')).toHaveLength(2)
    expect(wrapper.findAll('.sapMBreadcrumbsSeparator').map(node => node.text())).toEqual(['/', '/'])
    expect(wrapper.find('#home').attributes('href')).toBe('#home')
    expect(wrapper.find('#catalog').attributes('href')).toBe('#catalog')
    expect(wrapper.find('li .sapMBreadcrumbsCurrentLocation').attributes('aria-current')).toBe('page')
    expect(wrapper.find('li .sapMBreadcrumbsCurrentLocation').text()).toBe('Details')
  })

  it('renders a Link aggregation as the current location when supplied', () => {
    const wrapper = mount(Ui5Breadcrumbs, {
      props: {
        links: [{ text: 'Home', href: '#home' }],
        currentLocation: { id: 'current-link', text: 'Current', href: '#current' },
      },
    })

    const currentLocation = wrapper.find('#current-link')
    expect(currentLocation.element.tagName).toBe('A')
    expect(currentLocation.attributes('href')).toBe('#current')
    expect(currentLocation.classes()).toContain('sapMBreadcrumbsCurrentLocation')
    expect(currentLocation.attributes('aria-current')).toBe('page')
    expect(wrapper.findAll('.sapMBreadcrumbsSeparator')).toHaveLength(1)
  })

  it('updates separator style and links through the Vue binding API', async () => {
    const wrapper = mount(Ui5Breadcrumbs, { props: { links: [{ text: 'Home' }], currentLocationText: 'Catalog' } })
    const api = wrapper.vm as unknown as Ui5BreadcrumbsPublicApi

    api.setSeparatorStyle('GreaterThan').addLink({ text: 'Products', href: '#products' })
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('.sapMBreadcrumbsSeparator').map(node => node.text())).toEqual(['>', '>'])
    expect(api.getLinks().map(link => link.text)).toEqual(['Home', 'Products'])
    expect(wrapper.emitted('update:separatorStyle')).toEqual([['GreaterThan']])
    expect(wrapper.emitted('update:links')?.at(-1)?.[0]).toEqual([
      { text: 'Home' },
      { text: 'Products', href: '#products' },
    ])
  })

  it('supports aggregation-style insert/remove operations and current location text', async () => {
    const wrapper = mount(Ui5Breadcrumbs)
    const api = wrapper.vm as unknown as Ui5BreadcrumbsPublicApi
    const first = { id: 'first', text: 'First' }
    const second = { id: 'second', text: 'Second' }

    api.addLink(second).insertLink(first, 0).setCurrentLocationText('Current')
    await wrapper.vm.$nextTick()
    expect(api.indexOfLink(first)).toBe(0)
    expect(api.getCurrentLocationText()).toBe('Current')
    expect(api.removeLink('second')).toEqual(second)
    expect(api.removeAllLinks()).toEqual([first])
    await wrapper.vm.$nextTick()
    expect(api.getLinks()).toEqual([])
    expect(wrapper.findAll('.sapMBreadcrumbsItem')).toHaveLength(1)
    expect(wrapper.emitted('update:currentLocationText')).toEqual([['Current']])
  })

  it('exposes control metadata and inherited visibility with a hidden placeholder', async () => {
    const wrapper = mount(Ui5Breadcrumbs, { props: { id: 'crumb-api' } })
    const api = wrapper.vm as unknown as Ui5BreadcrumbsPublicApi

    expect(api.getMetadata()).toBe(ui5BreadcrumbsMetadata)
    expect(api.isA(['sap.m.Breadcrumbs', 'sap.m.IBreadcrumbs', 'sap.ui.core.Control'])).toBe(true)
    expect(api.toString()).toBe('Element sap.m.Breadcrumbs#crumb-api')
    api.setVisible(false)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('#sap-ui-invisible-crumb-api').classes()).toContain('sapUiHiddenPlaceholder')
    expect(api.getDomRef()).toBeNull()
    expect(wrapper.emitted('update:visible')).toEqual([[false]])
  })
})
