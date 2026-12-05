import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import Ui5ActionTileContent from '../../packages/ui5-vue/src/Ui5ActionTileContent.vue'
import Ui5Link from '../../packages/ui5-vue/src/Ui5Link.vue'
import Ui5TileAttribute from '../../packages/ui5-vue/src/Ui5TileAttribute.vue'

describe('sap.m.ActionTileContent', () => {
  it('renders the OpenUI5 root, content aggregation and inherited priority', () => {
    const wrapper = mount(Ui5ActionTileContent, { props: { id: 'action-content', priority: 'High', priorityText: 'Urgent' }, slots: { default: () => h(Ui5TileAttribute, { label: 'State', contentConfig: { type: 'Text', text: 'Open' } }) } })
    expect(wrapper.classes()).toContain('sapMATC')
    expect(wrapper.get('#action-content-priority-value').text()).toBe('Urgent')
    expect(wrapper.get('#action-content-contentContainer .sapMATCLabel').text()).toBe('State')
    expect(wrapper.vm.getMetadata().getName()).toBe('sap.m.ActionTileContent')
    expect(wrapper.vm.getMetadata().getDefaultAggregationName()).toBe('attributes')
    expect(wrapper.vm.isA('sap.m.TileContent')).toBe(true)
  })

  it('renders header link instead of inherited priority and derives alt text from content', () => {
    const wrapper = mount(Ui5ActionTileContent, { props: { priority: 'High', priorityText: 'Urgent' }, slots: { headerLink: () => h(Ui5Link, { text: 'Open details', href: '#details' }), default: () => h(Ui5TileAttribute, { label: 'Owner', contentConfig: { type: 'Text', text: 'Alex' } }) } })
    expect(wrapper.find('.sapMATCHeaderLink .sapMLnkText').text()).toBe('Open details')
    expect(wrapper.find('.sapMTilePriorityValue.High').exists()).toBe(false)
    expect(wrapper.vm.getAltText()).toBe('Open details\nOwner\nAlex')
  })

  it('separates priority, attribute labels, and values in the accessible alt text', () => {
    const wrapper = mount(Ui5ActionTileContent, {
      props: { priority: 'High', priorityText: 'Urgent' },
      slots: { default: () => h(Ui5TileAttribute, { label: 'State', contentConfig: { type: 'Text', text: 'Open' } }) },
    })

    expect(wrapper.vm.getAltText()).toBe('Urgent\nState\nOpen')
  })

  it('emits linkPress for a linked attribute and allows native navigation by default', async () => {
    const wrapper = mount(Ui5ActionTileContent, { slots: { default: () => h(Ui5TileAttribute, { id: 'linked-attribute', label: 'Owner', contentConfig: { type: 'Link', text: 'Open', href: '#owner' } }) } })
    const click = new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true })
    wrapper.get('a').element.dispatchEvent(click)
    const event = wrapper.emitted('linkPress')?.[0]?.[0] as { parameters: { ctrlKey: boolean, attribute: { getId: () => string } }, defaultPrevented: boolean }
    expect(click.defaultPrevented).toBe(false)
    expect(event.parameters.ctrlKey).toBe(true)
    expect(event.parameters.attribute.getId()).toBe('linked-attribute')
    expect(event.defaultPrevented).toBe(false)
  })

  it('cancels Link navigation when a linkPress listener calls preventDefault', async () => {
    const wrapper = mount(Ui5ActionTileContent, { slots: { default: () => h(Ui5TileAttribute, { label: 'Owner', contentConfig: { type: 'Link', text: 'Open', href: '#owner' } }) } })
    wrapper.vm.attachLinkPress(event => event.preventDefault())
    await new Promise(resolve => setTimeout(resolve, 0))
    const click = new MouseEvent('click', { bubbles: true, cancelable: true })

    wrapper.get('a').element.dispatchEvent(click)

    expect(click.defaultPrevented).toBe(true)
    expect((wrapper.emitted('linkPress')?.[0]?.[0] as { defaultPrevented: boolean }).defaultPrevented).toBe(true)
  })

  it('forwards SAP Link keyboard activation from tile attributes', async () => {
    // Vue drops a DOM event stamped no later than the moment its listener was attached (runtime-dom
    // createInvoker), so the keys are pressed once the clock has moved past mounting.
    const afterAttach = () => new Promise(resolve => setTimeout(resolve, 2))
    const spaceWrapper = mount(Ui5ActionTileContent, { slots: { default: () => h(Ui5TileAttribute, { label: 'Owner', contentConfig: { type: 'Link', text: 'Open', href: '#owner' } }) } })
    await afterAttach()
    const spaceLink = spaceWrapper.get('a').element
    spaceLink.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }))
    spaceLink.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true }))
    expect(spaceWrapper.emitted('linkPress')).toHaveLength(1)

    const enterWrapper = mount(Ui5ActionTileContent, { slots: { default: () => h(Ui5TileAttribute, { label: 'Run', contentConfig: { type: 'Link', text: 'Run', accessibleRole: 'Button' } }) } })
    await afterAttach()
    enterWrapper.get('a').element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    expect(enterWrapper.emitted('linkPress')).toHaveLength(1)
  })

  it('supports SAP-style event registration and aggregation mutation', async () => {
    const wrapper = mount(Ui5ActionTileContent)
    const api = wrapper.vm
    const attribute = h(Ui5TileAttribute, { id: 'api-attribute', label: 'Amount', contentConfig: { type: 'Text', text: '42' } })
    const received: Array<{ event: unknown, data?: unknown }> = []
    const handler = (event: unknown, data?: unknown) => received.push({ event, data })

    api.attachLinkPress({ source: 'api' }, handler)
    api.setAggregation('attributes', [attribute])
    await wrapper.vm.$nextTick()
    expect(wrapper.get('#api-attribute-label').text()).toBe('Amount')
    expect(api.getAggregation('attributes')).toHaveLength(1)
    expect(api.fireLinkPress({ metaKey: true })).toBe(true)
    expect(received).toHaveLength(1)
    expect(received[0]?.data).toEqual({ source: 'api' })

    api.detachLinkPress(handler)
    expect(api.fireLinkPress()).toBe(true)
    expect(received).toHaveLength(1)
    expect(api.removeAttribute(0)?.key).toBe(attribute.key)
    expect(api.getAttributes()).toHaveLength(0)
  })

  it('uses the control as the handler context when no listener is supplied', () => {
    const wrapper = mount(Ui5ActionTileContent, { props: { id: 'handler-context' } })
    let handlerId: string | undefined
    wrapper.vm.attachLinkPress(function (this: { getId: () => string }) {
      handlerId = this.getId()
    })

    wrapper.vm.fireLinkPress()

    expect(handlerId).toBe('handler-context')
  })

  it('supports inherited visibility through the Vue prop and ManagedObject property API', async () => {
    const wrapper = mount(Ui5ActionTileContent, { props: { id: 'hidden-action-content', visible: false } })
    const api = wrapper.vm

    expect(api.getVisible()).toBe(false)
    expect(api.getProperty('visible')).toBe(false)
    expect(wrapper.find('#sap-ui-invisible-hidden-action-content').classes()).toContain('sapUiHiddenPlaceholder')
    await wrapper.setProps({ visible: true })
    expect(wrapper.get('#hidden-action-content').classes()).toContain('sapMATC')
    expect(api.getVisible()).toBe(true)

    api.setProperty('visible', false)
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()).toBeNull()
    expect(api.getProperty('visible')).toBe(false)
    expect(wrapper.emitted('update:visible')).toEqual([[false]])
  })

  it('supports inherited layoutData lifecycle and style classes', () => {
    const destroyed: string[] = []
    const layoutData = { destroy: () => destroyed.push('layoutData') }
    const wrapper = mount(Ui5ActionTileContent, { props: { layoutData } })
    const api = wrapper.vm

    expect(api.getLayoutData()).toBe(layoutData)
    expect(api.getAggregation('layoutData')).toBe(layoutData)
    api.addStyleClass('custom one')
    expect(api.hasStyleClass('custom one')).toBe(true)
    expect(wrapper.classes()).toContain('custom')
    expect(wrapper.classes()).toContain('one')
    api.removeStyleClass('custom')
    expect(api.hasStyleClass('custom')).toBe(false)
    api.destroyLayoutData()
    expect(api.getLayoutData()).toBeNull()
    expect(destroyed).toEqual(['layoutData'])
    expect(wrapper.emitted('update:layoutData')).toEqual([[null]])
  })
})
