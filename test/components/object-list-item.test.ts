import type { Ui5ObjectListItemPublicApi } from '../../packages/ui5-vue/src/ui5ObjectListItem'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5ObjectListItem from '../../packages/ui5-vue/src/Ui5ObjectListItem.vue'

describe('sap.m.ObjectListItem initial Vue integration', () => {
  it('renders the ObjectListItemRenderer content wrapper and labels the item by its parts', () => {
    const wrapper = mount(Ui5ObjectListItem, { props: {
      id: 'oli',
      title: 'Notebook',
      intro: 'Laptop',
      number: '12',
      icon: 'sap-icon://laptop',
      attributes: [{ title: 'Maker', text: 'SAP' }, { text: '' }],
      firstStatus: { text: 'Available', state: 'Success' },
    } })

    expect(wrapper.get('#oli-content').classes()).toEqual(['sapMLIBContent'])
    expect(wrapper.attributes('aria-labelledby')).toBe('oli-intro oli-titleText oli-ObjectNumber oli-attribute-0 oli-firstStatus')
    expect(wrapper.get('#oli-img').attributes()).toMatchObject({ role: 'presentation', class: 'sapUiIcon sapMObjLIcon sapUiIconMirrorInRTL' })
    expect(wrapper.get('#oli-titleText').classes()).toContain('sapMObjLTitle')
    expect(wrapper.get('#oli-titleText-inner').attributes('style')).toContain('-webkit-line-clamp: 2')
    expect(wrapper.findAll('.sapMObjLAttrRow')).toHaveLength(1)
  })

  it('renders SAP object summary, object number, attributes and statuses', () => {
    const wrapper = mount(Ui5ObjectListItem, {
      props: {
        id: 'product',
        title: 'Notebook',
        intro: 'Business device',
        number: '123',
        numberUnit: 'EUR',
        attributes: [{ title: 'Brand', text: 'SAP' }],
        firstStatus: { text: 'In stock', state: 'Success' },
        markers: [{ type: 'Favorite' }],
      },
    })
    expect(wrapper.attributes('role')).toBe('listitem')
    expect(wrapper.get('.sapMObjLIntro').text()).toBe('Business device')
    expect(wrapper.get('.sapMObjLTitle').text()).toBe('Notebook')
    expect(wrapper.get('.sapMObjectNumberText').text()).toContain('123')
    expect(wrapper.get('.sapMObjLAttrDiv').text()).toContain('Brand: SAP')
    expect(wrapper.get('.sapMObjStatusText').text()).toBe('In stock')
    expect(wrapper.find('.sapMObjStatusMarker').exists()).toBe(true)
  })

  it('exposes inherited list item and object aggregation APIs', () => {
    const wrapper = mount(Ui5ObjectListItem, { props: { title: 'Notebook', type: 'Navigation', attributes: [{ text: 'Details' }] } })
    const api = wrapper.vm as unknown as Ui5ObjectListItemPublicApi
    expect(api.isA(['sap.m.ObjectListItem', 'sap.m.ListItemBase'])).toBe(true)
    expect(api.getTitle()).toBe('Notebook')
    expect(api.getEffectiveType()).toBe('Navigation')
    expect(api.getAttributes()).toHaveLength(1)
    api.addAttribute({ text: 'Warranty' })
    expect(api.getAttributes()).toHaveLength(2)
    expect(api.removeAllAttributes()).toHaveLength(2)
    expect(api.getAttributes()).toHaveLength(0)
  })

  it('forwards inherited tap and press interactions only for actionable items', async () => {
    const inactive = mount(Ui5ObjectListItem, { props: { title: 'Static item' } })
    await inactive.trigger('click')
    expect(inactive.emitted('tap')).toHaveLength(1)
    expect(inactive.emitted('press')).toBeUndefined()

    const active = mount(Ui5ObjectListItem, { props: { title: 'Navigable item', type: 'Navigation' } })
    await active.trigger('click')
    expect(active.emitted('press')).toHaveLength(1)
  })
})
