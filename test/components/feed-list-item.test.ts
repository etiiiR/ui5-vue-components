import type { Ui5FeedListItemPublicApi } from '../../packages/ui5-vue/src/ui5FeedListItem'
import type { Ui5FeedListItemActionPublicApi } from '../../packages/ui5-vue/src/ui5FeedListItemAction'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import Ui5FeedListItem from '../../packages/ui5-vue/src/Ui5FeedListItem.vue'
import Ui5FeedListItemAction from '../../packages/ui5-vue/src/Ui5FeedListItemAction.vue'
import { ui5FeedListItemActionMetadata } from '../../packages/ui5-vue/src/ui5FeedListItemActionMetadata'
import { ui5FeedListItemMetadata } from '../../packages/ui5-vue/src/ui5FeedListItemMetadata'

describe('sap.m.FeedListItem', () => {
  it('exposes the FeedListItemAction properties and press event with its item parameter', () => {
    const wrapper = mount(Ui5FeedListItemAction, { props: { id: 'feed-action', itemKey: 'approve', icon: 'sap-icon://accept', text: 'Approve' } })
    const api = wrapper.vm as unknown as Ui5FeedListItemActionPublicApi
    const item = { getId: () => 'feed-row' } as Ui5FeedListItemPublicApi

    expect(api.getMetadata()).toBe(ui5FeedListItemActionMetadata)
    expect(api.isA(['sap.m.FeedListItemAction', 'sap.m.ListItemActionBase', 'sap.ui.core.Element'])).toBe(true)
    expect(api.getKey()).toBe('approve')
    api.firePress({ item })
    expect(wrapper.emitted('press')?.[0]?.[0]).toMatchObject({ type: 'press', target: api, parameters: { item } })
    expect((wrapper.emitted('press')?.[0]?.[0] as { getParameter: (name: 'item') => unknown }).getParameter('item')).toBe(item)
  })

  it('renders a menu for FeedListItemAction items and fires press with the owning item', async () => {
    const pressed = vi.fn()
    const wrapper = mount(Ui5FeedListItem, {
      props: { id: 'feed-action-row' },
      slots: {
        actions: () => h(Ui5FeedListItemAction, { id: 'feed-approve-action', itemKey: 'approve', icon: 'sap-icon://accept', text: 'Approve', onPress: pressed }),
      },
    })
    const itemApi = (wrapper.vm as unknown as { $: { exposed: Ui5FeedListItemPublicApi } }).$.exposed

    expect(wrapper.find('#feed-action-row-action-button').exists()).toBe(true)
    await wrapper.get('#feed-action-row-actionButton').trigger('click')
    await nextTick()
    const menuItem = document.body.querySelector<HTMLElement>('#feed-action-row-actionMenu-0')
    expect(menuItem).not.toBeNull()
    menuItem!.click()
    await nextTick()

    expect(pressed).toHaveBeenCalledOnce()
    expect(pressed.mock.calls[0]?.[0].getParameter('item')).toBe(itemApi)
    wrapper.unmount()
  })

  it('renders SAP list-item structure and exposes inherited metadata', () => {
    const wrapper = mount(Ui5FeedListItem, { props: { id: 'feed-1', sender: 'Sam', text: 'Update', info: 'Build', timestamp: 'Now' } })
    const api = wrapper.vm as unknown as Ui5FeedListItemPublicApi
    expect(wrapper.element.tagName).toBe('LI')
    expect(wrapper.classes()).toContain('sapMFeedListItemTitleDiv')
    // FeedListItem#_getLinkSender(true): the sender Link shows the name followed by the COLON text.
    expect(wrapper.find('.sapMFeedListItemTextName .sapMLnk').text()).toBe('Sam:')
    expect(wrapper.find('.sapMFeedListItemTextText').text()).toContain('Update')
    expect(api.getMetadata()).toBe(ui5FeedListItemMetadata)
    expect(api.isA(['sap.m.FeedListItem', 'sap.m.ListItemBase', 'sap.ui.core.Control'])).toBe(true)
  })

  it('sanitizes formatted HTML and converts configured URLs', () => {
    const wrapper = mount(Ui5FeedListItem, { props: { text: '<strong>Safe</strong><script>bad()</script> https://example.com', convertLinksToAnchorTags: 'ProtocolOnly' } })
    expect(wrapper.find('.sapMFeedListItemTextText').html()).toContain('<strong')
    expect(wrapper.find('.sapMFeedListItemTextText').html()).not.toContain('<script')
    expect(wrapper.find('.sapMFeedListItemTextText a').attributes('href')).toBe('https://example.com')
  })

  it('fires sender and icon events without activating the row twice', async () => {
    const senderPress = vi.fn()
    const attachedSenderPress = vi.fn()
    const iconPress = vi.fn()
    const press = vi.fn()
    const wrapper = mount(Ui5FeedListItem, { props: { sender: 'Sam', text: 'Update', type: 'Active', onSenderPress: senderPress, onIconPress: iconPress, onPress: press } })
    const api = wrapper.vm as unknown as Ui5FeedListItemPublicApi
    api.attachSenderPress(attachedSenderPress)
    await wrapper.find('.sapMFeedListItemTextName .sapMLnk').trigger('click')
    await wrapper.find('.sapMFeedListItemFigure .sapFAvatar').trigger('click')
    expect(senderPress).toHaveBeenCalledOnce()
    expect(attachedSenderPress).toHaveBeenCalledOnce()
    expect(iconPress).toHaveBeenCalledOnce()
    expect(press).not.toHaveBeenCalled()
    api.detachSenderPress(attachedSenderPress)
    await wrapper.find('.sapMFeedListItemTextName').trigger('click')
    expect(attachedSenderPress).toHaveBeenCalledOnce()
  })

  it('expands and collapses long text with the localized-label overrides', async () => {
    const wrapper = mount(Ui5FeedListItem, { props: { maxCharacters: 12, moreLabel: 'Show all', lessLabel: 'Show less', text: 'This is a longer feed item text.' } })
    expect(wrapper.text()).toContain('Show all')
    await wrapper.find('.sapMFeedListItemLinkExpandCollapse').trigger('click')
    expect(wrapper.text()).toContain('This is a longer feed item text.')
    expect(wrapper.text()).toContain('Show less')
    await wrapper.find('.sapMFeedListItemLinkExpandCollapse').trigger('click')
    expect(wrapper.text()).toContain('Show all')
  })

  it('supports OpenUI5-style fluent property setters', () => {
    const wrapper = mount(Ui5FeedListItem)
    const api = wrapper.vm as unknown as Ui5FeedListItemPublicApi
    api.setSender('Kai').setInfo('Ops')
    expect(api.getSender()).toBe('Kai')
    expect(api.getInfo()).toBe('Ops')
  })
})
