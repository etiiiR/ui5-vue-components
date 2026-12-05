import type { Ui5DisplayListItemPublicApi } from '../../packages/ui5-vue/src/ui5DisplayListItem'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import Ui5DisplayListItem from '../../packages/ui5-vue/src/Ui5DisplayListItem.vue'
import { ui5DisplayListItemMetadata } from '../../packages/ui5-vue/src/ui5DisplayListItemMetadata'
import { ui5ListItemBaseMetadata } from '../../packages/ui5-vue/src/ui5ListItemBaseMetadata'

describe('sap.m.DisplayListItem', () => {
  it('preserves native null defaults and announcement coercion for label and value', () => {
    const api = mount(Ui5DisplayListItem).vm

    expect(api.getLabel()).toBe('')
    expect(api.getValue()).toBe('')
    expect(api.getProperty('label')).toBe('')
    expect(api.getProperty('value')).toBe('')
    expect(api.getMetadata().getProperty('label')?.defaultValue).toBeNull()
    expect(api.getMetadata().getProperty('value')?.defaultValue).toBeNull()
    expect(api.getContentAnnouncement()).toBe('null null')
  })

  it('renders the SAP list item and label/value structure', () => {
    const wrapper = mount(Ui5DisplayListItem, { props: { id: 'customer', label: 'Customer', value: 'Northwind Traders' } })

    expect(wrapper.element.tagName).toBe('LI')
    expect(wrapper.attributes()).toMatchObject({ id: 'customer', role: 'listitem', tabindex: '-1' })
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMLIB', 'sapMDLI', 'sapMLIBTypeInactive']))
    expect(wrapper.get('.sapMLIBContent .sapMDLILabel').attributes('for')).toBe('customer-value')
    expect(wrapper.get('#customer-value').text()).toBe('Northwind Traders')
  })

  it('supports value text direction and preserves all ListItemBase states', () => {
    const wrapper = mount(Ui5DisplayListItem, {
      props: { label: 'Status', value: 'Verspätet', valueTextDirection: 'RTL', selected: true, unread: true, navigated: true, highlight: 'Warning', highlightText: 'Delayed' },
    })

    expect(wrapper.get('.sapMDLIValue').attributes('dir')).toBe('rtl')
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMLIBSelected', 'sapMLIBUnread']))
    expect(wrapper.attributes('aria-current')).toBe('true')
    expect(wrapper.find('.sapMLIBNavigated').exists()).toBe(true)
    expect(wrapper.get('.sapMLIBHighlight').classes()).toContain('sapMLIBHighlightWarning')
    expect(wrapper.attributes('title')).toBeUndefined()
  })

  it('exposes and updates the valueTextDirection property through the SAP API', async () => {
    const wrapper = mount(Ui5DisplayListItem, { props: { id: 'direction-api', label: 'Customer', value: 'Northwind' } })
    const api = wrapper.vm as unknown as Ui5DisplayListItemPublicApi

    expect(api.getValueTextDirection()).toBe('Inherit')
    expect(api.getMetadata().getProperty('valueTextDirection')).toMatchObject({ type: 'sap.ui.core.TextDirection', defaultValue: 'Inherit' })
    api.setValueTextDirection('RTL')
    await wrapper.vm.$nextTick()

    expect(api.getValueTextDirection()).toBe('RTL')
    expect(wrapper.get('.sapMDLIValue').attributes('dir')).toBe('rtl')
    expect(wrapper.emitted('update:valueTextDirection')).toEqual([['RTL']])
  })

  it('syncs controlled props without emitting user updates', async () => {
    const wrapper = mount(Ui5DisplayListItem, { props: { label: 'Supplier', value: 'Cedar', valueTextDirection: 'Inherit' } })
    const api = wrapper.vm as unknown as Ui5DisplayListItemPublicApi

    await wrapper.setProps({ label: 'Customer', value: 'Northwind', valueTextDirection: 'RTL' })

    expect(api.getLabel()).toBe('Customer')
    expect(api.getValue()).toBe('Northwind')
    expect(api.getValueTextDirection()).toBe('RTL')
    expect(wrapper.get('.sapMDLILabel').text()).toBe('Customer')
    expect(wrapper.get('.sapMDLIValue').text()).toBe('Northwind')
    expect(wrapper.get('.sapMDLIValue').attributes('dir')).toBe('rtl')
    expect(wrapper.emitted('update:label')).toBeUndefined()
    expect(wrapper.emitted('update:value')).toBeUndefined()
    expect(wrapper.emitted('update:valueTextDirection')).toBeUndefined()
  })

  it('renders an invisible placeholder and updates visibility through the API', async () => {
    const wrapper = mount(Ui5DisplayListItem, { props: { id: 'hidden-customer', visible: false, label: 'Customer', value: 'Northwind' } })
    const api = wrapper.vm as unknown as Ui5DisplayListItemPublicApi

    expect(wrapper.get('.sapUiHiddenPlaceholder').attributes('id')).toBe('sap-ui-invisible-hidden-customer')
    expect(api.getDomRef()).toBeNull()
    api.setVisible(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.element.tagName).toBe('LI')
    expect(wrapper.emitted('update:visible')).toEqual([[true]])
  })

  it('exposes ListItemBase metadata and fluent DisplayListItem properties', async () => {
    const wrapper = mount(Ui5DisplayListItem, { props: { label: 'Customer', value: 'Northwind' } })
    const api = wrapper.vm as unknown as Ui5DisplayListItemPublicApi

    expect(api.getMetadata()).toBe(ui5DisplayListItemMetadata)
    expect(api.isA(['sap.m.DisplayListItem', 'sap.m.ListItemBase', 'sap.ui.core.Control'])).toBe(true)
    expect(ui5DisplayListItemMetadata.getParent()).toBe(ui5ListItemBaseMetadata)
    expect(api.getMode()).toBe('')
    expect(api.isSelectable()).toBe(true)
    expect(api.getEffectiveType()).toBe('Inactive')
    expect(api.hasActiveType()).toBe(false)
    expect(api.isGroupHeader()).toBe(false)
    expect(api.getSelected()).toBe(false)
    api.setSelected(true)
    expect(api.isSelected()).toBe(true)
    expect(wrapper.emitted('update:selected')).toEqual([[true]])
    const chain = api.setLabel('Supplier').setValue('Best Screens')
    await wrapper.vm.$nextTick()
    expect(chain.getContentAnnouncement()).toBe('Supplier Best Screens')
    expect(wrapper.emitted('update:label')).toEqual([['Supplier']])
    expect(wrapper.emitted('update:value')).toEqual([['Best Screens']])
  })

  it('exposes the inherited ListItemBase property getters and fluent setters', async () => {
    const wrapper = mount(Ui5DisplayListItem)
    const api = wrapper.vm as unknown as Ui5DisplayListItemPublicApi

    expect(api.getType()).toBe('Inactive')
    expect(api.getVisible()).toBe(true)
    expect(api.getUnread()).toBe(false)
    expect(api.getCounter()).toBe(0)
    expect(api.getHighlight()).toBe('None')
    expect(api.getHighlightText()).toBe('')
    expect(api.getNavigated()).toBe(false)

    api.setType('Active').setUnread(true).setCounter(3).setHighlight('Success').setHighlightText('Ready').setNavigated(true)
    expect(api.getEffectiveType()).toBe('Active')
    expect(api.hasActiveType()).toBe(true)
    await wrapper.vm.$nextTick()

    expect(api.getType()).toBe('Active')
    expect(api.getUnread()).toBe(true)
    expect(api.getCounter()).toBe(3)
    expect(api.getHighlight()).toBe('Success')
    expect(api.getHighlightText()).toBe('Ready')
    expect(api.getNavigated()).toBe(true)
    expect(wrapper.emitted('update:type')).toEqual([['Active']])
    expect(wrapper.emitted('update:unread')).toEqual([[true]])
    expect(wrapper.emitted('update:counter')).toEqual([[3]])
    expect(wrapper.emitted('update:highlight')).toEqual([['Success']])
    expect(wrapper.emitted('update:highlightText')).toEqual([['Ready']])
    expect(wrapper.emitted('update:navigated')).toEqual([[true]])
  })

  it('validates highlight values and resets null to None like OpenUI5', () => {
    const wrapper = mount(Ui5DisplayListItem, { props: { id: 'highlight-state' } })
    const api = wrapper.vm as unknown as Ui5DisplayListItemPublicApi

    api.setHighlight('Indication10')
    expect(api.getHighlight()).toBe('Indication10')
    expect(() => api.setHighlight('Indication11' as never)).toThrow('"Indication11" is not a value of the enums sap/ui/core/message/MessageType or sap.ui.core.IndicationColor for property "highlight" of Element sap.m.DisplayListItem#highlight-state')
    api.setHighlight(null)
    expect(api.getHighlight()).toBe('None')
  })

  it('supports the ListItemBase ariaLabelledBy association and action slot', async () => {
    const wrapper = mount(Ui5DisplayListItem, {
      props: { label: 'Customer', value: 'Northwind' },
    })
    const api = wrapper.vm as unknown as Ui5DisplayListItemPublicApi

    api.addAriaLabelledBy('customer-heading')
    await wrapper.vm.$nextTick()
    // DisplayListItem supplies its own content announcement, so UI5 does not
    // apply ListItemBase's ariaLabelledBy association to the rendered root.
    expect(wrapper.attributes('aria-labelledby')).toBeUndefined()
    expect(api.getAriaLabelledBy()).toEqual(['customer-heading'])
    expect(api.removeAriaLabelledBy('customer-heading')).toBe('customer-heading')
    expect(api.removeAllAriaLabelledBy()).toEqual([])
    expect(wrapper.emitted('update:ariaLabelledBy')).toEqual([[['customer-heading']], [[]], [[]]])
  })

  it('exposes slot actions through the inherited ListItemBase aggregation API', () => {
    const wrapper = mount(Ui5DisplayListItem, {
      slots: { actions: () => h('button', { key: 'open' }, 'Open') },
    })
    const api = wrapper.vm as unknown as Ui5DisplayListItemPublicApi
    const [action] = api.getActions()

    expect(action?.key).toBe('open')
    expect(api.indexOfAction(action!)).toBe(0)
    expect(api.indexOfAction(h('button', { key: 'other' }))).toBe(-1)
  })

  it('supports the inherited actions aggregation lifecycle', () => {
    const wrapper = mount(Ui5DisplayListItem)
    const api = wrapper.vm as unknown as Ui5DisplayListItemPublicApi
    const first = h('button', { key: 'first' }, 'First')
    const second = h('button', { key: 'second' }, 'Second')
    const third = h('button', { key: 'third' }, 'Third')

    api.addAction(first)
    api.insertAction(third, 1)
    api.insertAction(second, 1)
    expect(api.getActions()).toEqual([first, second, third])
    expect(api.indexOfAction(second)).toBe(1)

    expect(api.removeAction(second)).toBe(second)
    expect(api.getActions()).toEqual([first, third])
    expect(api.removeAction(8)).toBeNull()
    expect(api.removeAllActions()).toEqual([first, third])
    expect(api.getActions()).toEqual([])
    api.addAction(first).destroyActions()
    expect(api.getActions()).toEqual([])
    expect(wrapper.emitted('update:actions')).toEqual([[[first]], [[first, third]], [[first, second, third]], [[first, third]], [[]], [[first]], [[]]])
  })

  it('exposes the inherited fire and attach APIs', () => {
    const wrapper = mount(Ui5DisplayListItem)
    const api = wrapper.vm as unknown as Ui5DisplayListItemPublicApi
    let source: unknown
    const handler = (event: { getSource: () => unknown }) => source = event.getSource()

    expect(api.attachDetailPress(handler).fireDetailPress().getId()).toBe(api.getId())
    expect((source as { getId: () => string }).getId()).toBe(api.getId())
    expect(wrapper.emitted('detailPress')).toHaveLength(1)
  })

  it('preserves listener data and context in inherited event APIs', () => {
    const wrapper = mount(Ui5DisplayListItem, { props: { id: 'listener-context' } })
    const api = wrapper.vm as unknown as Ui5DisplayListItemPublicApi
    const context = { label: 'listener' }
    const handler = vi.fn(function (this: typeof context, event: { getSource: () => { getId: () => string } }, data: unknown) {
      expect(this).toBe(context)
      expect(event.getSource().getId()).toBe('listener-context')
      expect(data).toBe('event-data')
    })

    api.attachDetailPress('event-data', handler, context).fireDetailPress()
    expect(handler).toHaveBeenCalledOnce()
    api.detachDetailPress(handler, context).fireDetailPress()
    expect(handler).toHaveBeenCalledOnce()
  })

  it('supports inherited style-class methods and preserves classes across hide/show', async () => {
    const wrapper = mount(Ui5DisplayListItem, { props: { id: 'styled-display-item', label: 'Owner', value: 'Cedar', class: 'caller-class' } })
    const api = wrapper.vm as unknown as Ui5DisplayListItemPublicApi

    expect(api.addStyleClass('custom-one custom-two').hasStyleClass('custom-one custom-two')).toBe(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('#styled-display-item').classes()).toEqual(expect.arrayContaining(['sapMDLI', 'caller-class', 'custom-one', 'custom-two']))

    api.toggleStyleClass('custom-one custom-three')
    await wrapper.vm.$nextTick()
    expect(api.hasStyleClass('custom-one')).toBe(false)
    expect(api.hasStyleClass('custom-three')).toBe(true)

    api.removeStyleClass('custom-two')
    api.setVisible(false)
    await wrapper.vm.$nextTick()
    api.setVisible(true)
    await wrapper.vm.$nextTick()

    expect(wrapper.get('#styled-display-item').classes()).toEqual(expect.arrayContaining(['caller-class', 'custom-three']))
    expect(api.hasStyleClass('custom-three')).toBe(true)
  })
})
