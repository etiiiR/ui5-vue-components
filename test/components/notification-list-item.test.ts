import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import Ui5NotificationListItem from '../../packages/ui5-vue/src/Ui5NotificationListItem.vue'
import { ui5NotificationListItemMetadata } from '../../packages/ui5-vue/src/ui5NotificationListItemMetadata'

describe('sap.m.NotificationListItem', () => {
  it('renders a notification with inherited metadata, author and priority', () => {
    const wrapper = mount(Ui5NotificationListItem, { props: { title: 'Update', description: 'Details', authorName: 'Team', priority: 'High', unread: true } })
    expect(ui5NotificationListItemMetadata.isA('sap.m.NotificationListBase')).toBe(true)
    expect(wrapper.classes()).toContain('sapMNLI')
    expect(wrapper.classes()).toContain('sapMNLIUnread')
    expect(wrapper.find('.sapMNLITitleText').text()).toBe('Update')
    expect(wrapper.find('.sapMNLIDescription').text()).toBe('Details')
    expect(wrapper.find('.sapMNLIBPriorityHigh').exists()).toBe(true)
    // SAPUI5 1.153 markup: priority icon is always message-error, close is a transparent decline Button, invisible footer text labels the item.
    expect(wrapper.get('.sapMNLIBPriorityHigh .sapUiIcon').attributes('data-sap-ui-icon-content')).toBeTruthy()
    expect(wrapper.get('.sapMNLIItemAC > .sapMNLIItem.sapMNLICloseBtn > .sapMBtn').attributes('title')).toBe('Close')
    expect(wrapper.find('.sapMNLIActions').exists()).toBe(false)
    const id = wrapper.attributes('id')
    expect(wrapper.attributes('aria-labelledby')).toBe(` ${id}-title ${id}-descr ${id}-invisibleFooterText`)
    expect(wrapper.get(`#${id}-invisibleFooterText`).text()).toBe('Notification unread. Created By Team High Priority.')
    expect(wrapper.findAll('.sapMNLIFooter > .sapMNLIFooterItem').map(item => item.text())).toEqual(['Team', ''])
  })

  it('fires close without removing the notification', async () => {
    const wrapper = mount(Ui5NotificationListItem, { props: { title: 'Close me' } })
    await wrapper.get('.sapMNLICloseBtn .sapMBtn').trigger('click')
    expect(wrapper.emitted('close')).toHaveLength(1)
    expect(wrapper.find('.sapMNLI').exists()).toBe(true)
  })

  it('supports the show more toggle and imperative property updates', async () => {
    // _updateShowMoreButtonVisibility: the link renders only when the description is taller than 44px.
    const scrollHeight = vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('sapMNLIDescription') ? 60 : 20
    })
    const wrapper = mount(Ui5NotificationListItem, { props: { description: 'A'.repeat(140) } })
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.sapMNLIShowMore .sapMLnk').text()).toBe('Show More')
    expect(wrapper.get('.sapMNLIDescription').classes()).toContain('sapMNLIItemTextLineClamp')
    await wrapper.get('.sapMNLIShowMore .sapMLnk').trigger('click')
    expect(wrapper.emitted('update:truncate')?.[0]).toEqual([false])
    expect(wrapper.get('.sapMNLIShowMore .sapMLnk').text()).toBe('Show Less')
    expect(wrapper.get('.sapMNLIDescription').classes()).not.toContain('sapMNLIItemTextLineClamp')
    scrollHeight.mockRestore()
    const short = mount(Ui5NotificationListItem, { props: { description: 'Short' } })
    expect(short.find('.sapMNLIShowMore .sapMLnk').exists()).toBe(false)
    expect(short.find('.sapMNLIShowMore .sapUiHiddenPlaceholder').exists()).toBe(true)
  })
})
