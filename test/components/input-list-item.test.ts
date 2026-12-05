import type { Ui5InputListItemPublicApi } from '../../packages/ui5-vue/src/ui5InputListItem'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import Ui5Input from '../../packages/ui5-vue/src/Ui5Input.vue'
import Ui5InputListItem from '../../packages/ui5-vue/src/Ui5InputListItem.vue'
import { ui5InputListItemMetadata } from '../../packages/ui5-vue/src/ui5InputListItemMetadata'
import Ui5Switch from '../../packages/ui5-vue/src/Ui5Switch.vue'

describe('sap.m.InputListItem', () => {
  it('renders the SAP list item structure and associates its label with slotted controls', () => {
    const wrapper = mount(Ui5InputListItem, {
      props: { id: 'product-item', label: 'Product Name' },
      slots: { default: () => h(Ui5Input, { id: 'product-input', value: 'Notebook' }) },
    })

    expect(wrapper.element.tagName).toBe('LI')
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMLIB', 'sapMILI', 'sapMLIBShowSeparator']))
    expect(wrapper.get('#product-item-contentWrapper').classes()).toContain('sapMILIContentWrapperL')
    expect(wrapper.get('#product-item-label').text()).toBe('Product Name')
    expect(wrapper.get('#product-item-label').attributes('dir')).toBeUndefined()
    expect(wrapper.get('#product-item-contentWrapper').find('[aria-labelledby]').attributes('aria-labelledby')).toContain('product-item-label')
  })

  it('renders small content horizontally and supports label text direction', () => {
    const wrapper = mount(Ui5InputListItem, {
      props: { label: 'Active', labelTextDirection: 'RTL', contentSize: 'S' },
      slots: { default: () => h('input', { 'aria-label': 'Active' }) },
    })

    expect(wrapper.get('.sapMILIContentWrapper').classes()).toContain('sapMILIContentWrapperS')
    expect(wrapper.get('.sapMILILabel').attributes('dir')).toBe('rtl')
    // Native elements have no ariaLabelledBy association to extend.
    expect(wrapper.get('input').attributes('aria-labelledby')).toBeUndefined()
  })

  it('adds the label to the ariaLabelledBy association of its content controls', () => {
    const wrapper = mount(Ui5InputListItem, {
      props: { id: 'ili', label: 'Product' },
      slots: { default: () => h(Ui5Input, { id: 'ili-input', value: 'Notebook' }) },
    })

    expect(wrapper.get('#ili-input-inner').attributes('aria-labelledby')).toContain('ili-label')
    expect(wrapper.get('#ili-input').attributes('style')).toContain('width: 100%')
    expect(wrapper.get('#ili-input').classes()).not.toContain('sapMInputBaseNoWidth')
  })

  it('keeps content slot access and announcement available through the control API', () => {
    const wrapper = mount(Ui5InputListItem, {
      props: { label: 'Enabled' },
      slots: { default: () => h('button', { type: 'button' }, 'On') },
    })
    const api = wrapper.vm as unknown as Ui5InputListItemPublicApi

    expect(api.getMetadata()).toBe(ui5InputListItemMetadata)
    expect(api.getLabel()).toBe('Enabled')
    expect(api.getContent()).toHaveLength(1)
    expect(api.getContentAnnouncement()).toContain('Enabled')
    expect(api.getContentAnnouncement()).toContain('On')
  })

  it('updates SAP properties reactively and supports S-size controls', async () => {
    const wrapper = mount(Ui5InputListItem, {
      props: { label: 'Enabled', contentSize: 'S' },
      slots: { default: () => h(Ui5Switch, { state: true }) },
    })
    const api = wrapper.vm as unknown as Ui5InputListItemPublicApi

    api.setLabel('Active')
    api.setContentSize('L')
    await wrapper.vm.$nextTick()

    expect(api.getLabel()).toBe('Active')
    expect(wrapper.get('.sapMILILabel').text()).toBe('Active')
    expect(wrapper.get('.sapMILIContentWrapper').classes()).toContain('sapMILIContentWrapperL')
    expect(wrapper.emitted('update:label')).toEqual([['Active']])
    expect(wrapper.emitted('update:contentSize')).toEqual([['L']])
  })

  it('exposes the inherited fire and attach APIs', () => {
    const wrapper = mount(Ui5InputListItem)
    const api = wrapper.vm as unknown as Ui5InputListItemPublicApi
    let source: unknown
    const handler = (event: { getSource: () => unknown }) => source = event.getSource()

    expect(api.attachDetailPress(handler).fireDetailPress().getId()).toBe(api.getId())
    expect((source as { getId: () => string }).getId()).toBe(api.getId())
    expect(wrapper.emitted('detailPress')).toHaveLength(1)
  })

  it('exposes the inherited actions aggregation while standalone rendering stays with ListBase', () => {
    const wrapper = mount(Ui5InputListItem, { slots: { actions: '<button type="button">More</button>' } })
    const api = wrapper.vm as unknown as Ui5InputListItemPublicApi

    expect(wrapper.find('.sapMLIBActions').exists()).toBe(false)
    expect(api.getActions()).toHaveLength(1)
    expect(api.indexOfAction(api.getActions()[0]!)).toBe(0)
  })
})
