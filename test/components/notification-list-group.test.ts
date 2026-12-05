import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import Ui5NotificationListGroup from '../../packages/ui5-vue/src/Ui5NotificationListGroup.vue'
import { ui5NotificationListGroupMetadata } from '../../packages/ui5-vue/src/ui5NotificationListGroupMetadata'

describe('sap.m.NotificationListGroup', () => {
  it('renders child items, count, inherited metadata and automatic highest priority', () => {
    const wrapper = mount(Ui5NotificationListGroup, { props: { title: 'Alerts', items: [{ title: 'Info', priority: 'Low' }, { title: 'Action required', priority: 'High', visible: false }] } })
    expect(ui5NotificationListGroupMetadata.isA('sap.m.NotificationListBase')).toBe(true)
    expect(ui5NotificationListGroupMetadata.getDefaultAggregationName()).toBe('items')
    expect(wrapper.find('.sapMNLGroupTitle').text()).toBe('Alerts (1)')
    expect(wrapper.find('.sapMNLIBPriorityHigh').exists()).toBe(true)
    expect(wrapper.findAll('.sapMNLI')).toHaveLength(2)
  })

  it('collapses item content and reports the direction', async () => {
    const wrapper = mount(Ui5NotificationListGroup, { props: { title: 'Alerts', items: [{ title: 'Alert' }] } })
    await wrapper.get('.sapMNLGroupCollapseButton .sapMBtn').trigger('click')
    expect(wrapper.classes()).toContain('sapMNLGroupCollapsed')
    expect(wrapper.emitted('update:collapsed')?.[0]).toEqual([true])
    expect(wrapper.emitted('onCollapse')?.[0]).toEqual([{ collapsed: true }])
  })

  it('hides an empty group unless showEmptyGroup is enabled', () => {
    const hidden = mount(Ui5NotificationListGroup, { props: { title: 'Empty', items: [] } })
    const shown = mount(Ui5NotificationListGroup, { props: { title: 'Empty', items: [], showEmptyGroup: true } })
    expect(hidden.element.style.display).toBe('none')
    expect(shown.element.style.display).toBe('')
  })

  it('renders the SAPUI5 1.153 NotificationListGroupRenderer markup', async () => {
    // Desktop width: NLIRangeSet M layout keeps the close button outside the overflow toolbar.
    const width = vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(722)
    const wrapper = mount(Ui5NotificationListGroup, { props: { id: 'g', title: 'Alerts', unread: true, items: [{ title: 'Info', priority: 'Medium' }] } })
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMLIBFocusable', 'sapMLIB', 'sapMNLIB', 'sapMNLGroup', 'sapMNLGroupUnread']))
    expect(wrapper.attributes('aria-labelledby')).toBe('g-groupTitle g-invisibleGroupTitleText')
    const collapse = wrapper.get('.sapMNLGroupHeader > .sapMNLIItem.sapMNLGroupCollapseButton > #g-collapseButton.sapMBtn')
    expect(collapse.attributes('title')).toBe('Collapse Group')
    expect(wrapper.get('.sapMNLIBPriorityMedium .sapUiIcon').attributes('data-sap-ui-icon-content')).toBeTruthy()
    expect(wrapper.get('.sapMNLIActions').classes()).toContain('sapMNLIActionsHidden')
    expect(wrapper.get('.sapMNLICloseBtn #g-closeButtonX').attributes('title')).toBe('Close All')
    expect(wrapper.get('#g-invisibleGroupTitleText').text()).toBe('Notification group unread. Medium Priority. Counter 1')
    expect(wrapper.find('#g-childrenList.sapMNLGroupChildren[role="list"]').exists()).toBe(true)
    await collapse.trigger('click')
    expect(wrapper.get('#g-collapseButton').attributes('title')).toBe('Expand Group')
    await wrapper.get('#g-closeButtonX').trigger('click')
    expect(wrapper.emitted('close')).toHaveLength(1)
    expect(wrapper.classes()).toContain('sapMNLIB-LayoutM')
    width.mockRestore()
  })

  it('moves Close All into the overflow toolbar in the small layout', async () => {
    const wrapper = mount(Ui5NotificationListGroup, { props: { id: 's', title: 'Alerts', items: [{ title: 'Info' }] } })
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).toContain('sapMNLIB-LayoutS')
    expect(wrapper.find('.sapMNLGroupHeader > .sapMNLICloseBtn').exists()).toBe(false)
    expect(wrapper.get('.sapMNLIActions').classes()).not.toContain('sapMNLIActionsHidden')
    expect(wrapper.get('#s-closeButtonOverflow').text()).toBe('Close All')
  })

  it('shows the collapse button for an empty group only with enableCollapseButtonWhenEmpty', () => {
    const plain = mount(Ui5NotificationListGroup, { props: { id: 'a', title: 'Empty', items: [], showEmptyGroup: true } })
    const enabled = mount(Ui5NotificationListGroup, { props: { id: 'b', title: 'Empty', items: [], showEmptyGroup: true, enableCollapseButtonWhenEmpty: true } })
    expect(plain.find('#a-collapseButton.sapMBtn').exists()).toBe(false)
    expect(enabled.find('#b-collapseButton.sapMBtn').exists()).toBe(true)
  })
})
