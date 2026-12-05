import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5NotificationList from '../../packages/ui5-vue/src/Ui5NotificationList.vue'
import { ui5NotificationListMetadata } from '../../packages/ui5-vue/src/ui5NotificationListMetadata'

describe('sap.m.NotificationList', () => {
  it('renders item and group controls in a list and inherits ListBase metadata', () => {
    const wrapper = mount(Ui5NotificationList, { props: { headerText: 'Inbox', items: [{ title: 'New message' }, { title: 'Updates', items: [{ title: 'Build complete' }], showItemsCounter: true }] } })
    expect(ui5NotificationListMetadata.isA('sap.m.ListBase')).toBe(true)
    expect(ui5NotificationListMetadata.getDefaultAggregationName()).toBe('items')
    expect(wrapper.find('[role="list"]').exists()).toBe(true)
    expect(wrapper.findAll('.sapMNLI')).toHaveLength(2)
    expect(wrapper.find('.sapMNLGroupTitle').text()).toContain('Updates')
  })

  it('supports the default empty state and imperative item aggregation', async () => {
    const wrapper = mount(Ui5NotificationList, { props: { items: [] } })
    expect(wrapper.find('.sapMListNoData').text()).toBe('No notifications')
    const api = wrapper.vm as unknown as { addItem: (item: { title: string }) => unknown, getItems: () => { title: string }[] }
    api.addItem({ title: 'Created' })
    await wrapper.vm.$nextTick()
    expect(api.getItems()).toEqual([{ title: 'Created' }])
    expect(wrapper.find('.sapMNLITitleText').text()).toBe('Created')
  })

  it('omits the wrapper while invisible', () => {
    const wrapper = mount(Ui5NotificationList, { props: { visible: false, items: [{ title: 'Hidden' }] } })
    expect(wrapper.find('.sapMList').exists()).toBe(false)
    expect(wrapper.find('.sapMNLI').exists()).toBe(false)
  })

  it('renders the sap.m.ListBase markup like SAPUI5 1.153', () => {
    const wrapper = mount(Ui5NotificationList, { props: { id: 'nl', headerText: 'Notifications', items: [{ title: 'New message' }] } })
    expect(wrapper.classes()).toContain('sapMList')
    expect(wrapper.get('#nl-header.sapMListHdr.sapMListHdrText[role="heading"]').text()).toBe('Notifications')
    const ul = wrapper.get('#nl-listUl.sapMListItems.sapMListUl.sapMListShowSeparatorsAll.sapMListModeNone')
    expect(ul.attributes()).toMatchObject({ 'role': 'list', 'tabindex': '0', 'aria-labelledby': 'nl-header' })
    expect(ul.find(':scope > li.sapMNLI').exists()).toBe(true)
    expect(wrapper.find('#nl-before[role="none"]').exists()).toBe(true)
    const empty = mount(Ui5NotificationList, { props: { id: 'e', items: [], noDataText: 'No notifications' } })
    expect(empty.get('#e-nodata.sapMLIB.sapMListNoData.sapMLIBTypeInactive > #e-nodata-text.sapMListNoDataText').text()).toBe('No notifications')
  })
})
