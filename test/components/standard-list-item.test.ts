import type { Ui5StandardListItemPublicApi } from '../../packages/ui5-vue/src/ui5StandardListItem'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import Ui5Avatar from '../../packages/ui5-vue/src/Ui5Avatar.vue'
import Ui5ListBase from '../../packages/ui5-vue/src/Ui5ListBase.vue'
import Ui5ListItemAction from '../../packages/ui5-vue/src/Ui5ListItemAction.vue'
import { ui5ListItemBaseMetadata } from '../../packages/ui5-vue/src/ui5ListItemBaseMetadata'
import Ui5StandardListItem from '../../packages/ui5-vue/src/Ui5StandardListItem.vue'
import { ui5StandardListItemMetadata } from '../../packages/ui5-vue/src/ui5StandardListItemMetadata'

describe('sap.m.StandardListItem', () => {
  it('renders the SAP list item title, description and list-item structure', () => {
    const wrapper = mount(Ui5StandardListItem, { props: { id: 'task', title: 'Tasks', description: 'Three open' } })

    expect(wrapper.element.tagName).toBe('LI')
    expect(wrapper.attributes()).toMatchObject({ id: 'task', role: 'listitem', tabindex: '-1' })
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMLIB', 'sapMSLI', 'sapMSLIWithDescription']))
    expect(wrapper.get('.sapMSLITitle').text()).toBe('Tasks')
    expect(wrapper.get('.sapMSLIDescription').text()).toBe('Three open')
  })

  it('renders SAP icon URI and stateful information through ObjectStatus', () => {
    const wrapper = mount(Ui5StandardListItem, { props: { title: 'Approvals', icon: 'sap-icon://task', info: 'Blocked', infoState: 'Error', infoIcon: 'sap-icon://error' } })

    expect(wrapper.get('.sapMSLIImgIcon').attributes('data-sap-ui-icon-content')).toBeDefined()
    expect(wrapper.classes()).not.toContain('sapMSLIThumbnail')
    expect(wrapper.get('.sapMObjStatus').classes()).toContain('sapMObjStatusError')
    expect(wrapper.get('.sapMObjStatusText').text()).toBe('Blocked')
  })

  it('uses the document UI5 language for expandable text and reacts to language changes', async () => {
    const previousLanguage = document.documentElement.lang
    document.documentElement.lang = 'en-US'
    const wrapper = mount(Ui5StandardListItem, {
      props: { title: 'A long title', wrapping: true, wrapCharLimit: 4 },
    })
    try {
      expect(wrapper.get('.sapMSLIExpandCollapse').text()).toBe('Show More')
      document.documentElement.lang = 'de-DE'
      await new Promise(resolve => setTimeout(resolve, 0))
      expect(wrapper.get('.sapMSLIExpandCollapse').text()).toBe('Mehr anzeigen')
    }
    finally {
      wrapper.unmount()
      document.documentElement.lang = previousLanguage
    }
  })

  it('implements the avatar aggregation and lets it replace the icon', async () => {
    const avatar = h(Ui5Avatar, { id: 'list-item-avatar', initials: 'AB', displaySize: 'XL' })
    const wrapper = mount(Ui5StandardListItem, { props: { id: 'avatar-row', icon: 'sap-icon://task', avatar } })
    const api = wrapper.vm as unknown as Ui5StandardListItemPublicApi

    expect(api.getAvatar()).toBe(avatar)
    expect(api.getAggregation('avatar')).toBe(avatar)
    expect(wrapper.find('.sapMSLIImgIcon').exists()).toBe(false)
    expect(wrapper.findComponent(Ui5Avatar).props('displaySize')).toBe('XS')
    expect(wrapper.findComponent(Ui5Avatar).classes()).toContain('sapMSLIAvatar')

    api.setIconInset(false)
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent(Ui5Avatar).props('displaySize')).toBe('S')
    expect(api.setAggregation('avatar', avatar).getId()).toBe(api.getId())
    expect(wrapper.emitted('update:avatar')).toBeUndefined()

    api.destroyAvatar()
    await wrapper.vm.$nextTick()
    expect(api.getAvatar()).toBeNull()
    expect(wrapper.find('.sapMSLIImgNoInsetIcon').exists()).toBe(true)
    expect(wrapper.emitted('update:avatar')).toEqual([[null]])
  })

  it('reflects inherited visibility and returns no selection in mode None only for nonselectable rows', async () => {
    const wrapper = mount(Ui5StandardListItem, { props: { selected: true } })
    const api = wrapper.vm as unknown as Ui5StandardListItemPublicApi

    expect(api.getMode()).toBe('')
    expect(api.isSelectable()).toBe(true)
    expect(api.getSelected()).toBe(true)
    expect(api.isGroupHeader()).toBe(false)
    api.setType('Navigation')
    expect(api.getEffectiveType()).toBe('Navigation')
    expect(api.hasActiveType()).toBe(true)
    api.setSelected(false).setVisible(false)
    await wrapper.vm.$nextTick()
    expect(api.getSelected()).toBe(false)
    expect(api.getDomRef()).toBeNull()
    expect(wrapper.find('.sapUiHiddenPlaceholder').exists()).toBe(true)
    expect(wrapper.emitted('update:selected')).toEqual([[false]])
    expect(wrapper.emitted('update:visible')).toEqual([[false]])
  })

  it('builds ListItemBase accessibility info from selected, highlight, counter, type and item content', () => {
    const wrapper = mount(Ui5StandardListItem, {
      props: { title: 'Orders', description: '3 open', selected: true, highlight: 'Warning', highlightText: 'Review required', counter: 2, type: 'Navigation' },
    })
    const api = wrapper.vm as unknown as Ui5StandardListItemPublicApi

    expect(api.getAccessibilityInfo()).toEqual({
      type: '',
      description: 'Selected . Review required . Counter 2 . Has Details . Orders . 3 open',
      focusable: true,
    })
  })

  it('localizes ListItemBase accessibility announcements using the document language', () => {
    const previousLanguage = document.documentElement.lang
    document.documentElement.lang = 'de-DE'
    try {
      const wrapper = mount(Ui5StandardListItem, {
        props: { title: 'Bestellungen', selected: true, highlight: 'Error', counter: 1, type: 'Active' },
      })
      const api = wrapper.vm as unknown as Ui5StandardListItemPublicApi

      expect(api.getAccessibilityInfo()).toEqual({
        type: '',
        description: 'Ausgewählt . Fehler . Zähler 1 . Ist aktiv . Bestellungen',
        focusable: true,
      })
    }
    finally {
      document.documentElement.lang = previousLanguage
    }
  })

  it('exposes metadata and fluent control properties without allowing negative wrapping limits', async () => {
    const wrapper = mount(Ui5StandardListItem)
    const api = wrapper.vm as unknown as Ui5StandardListItemPublicApi

    expect(api.getMetadata()).toBe(ui5StandardListItemMetadata)
    expect(api.isA(['sap.m.StandardListItem', 'sap.m.ListItemBase', 'sap.ui.core.Control'])).toBe(true)
    expect(ui5StandardListItemMetadata.getParent()).toBe(ui5ListItemBaseMetadata)
    expect(ui5ListItemBaseMetadata.getPublicMethods()).toContain('getAccessibilityInfo')
    expect(ui5ListItemBaseMetadata.getPublicMethods()).toContain('isIncludedIntoSelection')
    expect(ui5StandardListItemMetadata.getAllPublicMethods()).toContain('getAccessibilityInfo')
    expect(ui5StandardListItemMetadata.getAllPublicMethods()).toContain('isIncludedIntoSelection')
    expect(ui5StandardListItemMetadata.getAllPrivateAggregations()._infoStatus).toMatchObject({
      name: '_infoStatus',
      type: 'sap.m.ObjectStatus',
      visibility: 'hidden',
    })
    api.setTitle('Shipments').setDescription('Due today').setInfo('4').setInfoState('Success').setWrapping(true).setWrapCharLimit(80)
    await wrapper.vm.$nextTick()
    expect(api.getContentAnnouncement()).toBe('Shipments . Due today . 4 . Success')
    expect(api.getInfoState()).toBe('Success')
    expect(api.getWrapCharLimit()).toBe(80)
    api.setWrapCharLimit(-1)
    expect(api.getWrapCharLimit()).toBe(80)
  })

  it('emits press on activation and supports avatar and actions slots', async () => {
    const wrapper = mount(Ui5ListBase, {
      props: { itemActionCount: 1 },
      slots: { itemControls: () => h(Ui5StandardListItem, { id: 'slot-row', title: 'Tasks' }, {
        avatar: () => h('span', { class: 'my-avatar' }, 'AB'),
        actions: () => h(Ui5ListItemAction, { id: 'slot-action', text: 'More' }),
      }) },
    })

    await wrapper.get('#slot-row').trigger('click')
    expect(wrapper.findComponent(Ui5StandardListItem).emitted('press')).toHaveLength(1)
    expect(wrapper.get('.my-avatar').text()).toBe('AB')
    expect(wrapper.get('#slot-action-custom').attributes('aria-label')).toBe('More')
  })

  it('renders ListItemAction in the SAP actions aggregation container', () => {
    const wrapper = mount(Ui5ListBase, {
      props: { itemActionCount: 1 },
      slots: { itemControls: () => h(Ui5StandardListItem, { id: 'with-action', title: 'Documentation' }, {
        actions: () => h(Ui5ListItemAction, { id: 'open-docs', icon: 'sap-icon://action', text: 'Open documentation' }),
      }) },
    })

    expect(wrapper.get('#with-action-actions').classes()).toContain('sapMLIBActions')
    expect(wrapper.get('#open-docs-custom').classes()).toContain('sapMLIAction')
    expect(wrapper.get('#open-docs-custom').attributes('aria-label')).toBe('Open documentation')
  })

  it('renders the effective Navigation type provided by a ListItemAction', () => {
    const wrapper = mount(Ui5ListBase, {
      props: { itemActionCount: 1 },
      slots: { itemControls: () => h(Ui5StandardListItem, { id: 'navigation-item', title: 'Open project' }, {
        actions: () => h(Ui5ListItemAction, { type: 'Navigation' }),
      }) },
    })
    const item = wrapper.findComponent(Ui5StandardListItem)
    const api = item.vm as unknown as Ui5StandardListItemPublicApi

    expect(api.getEffectiveType()).toBe('Navigation')
    expect(item.classes()).toContain('sapMLIBTypeNavigation')
    expect(wrapper.find('.sapMLIBActions').exists()).toBe(true)
    expect(wrapper.find('.sapMLIAction').exists()).toBe(false)
  })

  it('renders the type affordance at itemActionCount zero only for Navigation rows', () => {
    const inactiveWrapper = mount(Ui5ListBase, {
      props: { itemActionCount: 0 },
      slots: { itemControls: () => h(Ui5StandardListItem, { id: 'zero-actions-inactive', title: 'Read only' }) },
    })
    expect(inactiveWrapper.find('.sapMLIBImgNav').exists()).toBe(false)
    inactiveWrapper.unmount()

    const navigationWrapper = mount(Ui5ListBase, {
      props: { itemActionCount: 0 },
      slots: { itemControls: () => h(Ui5StandardListItem, { id: 'zero-actions-navigation', title: 'Open', type: 'Navigation' }) },
    })
    expect(navigationWrapper.find('.sapMLIBImgNav').exists()).toBe(true)
    navigationWrapper.unmount()
  })

  it('renders the Navigation affordance and emits one press from its button', async () => {
    const wrapper = mount(Ui5StandardListItem, { props: { type: 'Navigation', title: 'Open project' } })

    expect(wrapper.get('.sapMLIBImgNav').attributes('aria-label')).toBe('Navigation')
    await wrapper.get('.sapMLIBImgNav').trigger('click')
    expect(wrapper.emitted('tap')).toHaveLength(1)
    expect(wrapper.emitted('press')).toHaveLength(1)
  })

  it('exposes slot actions through the inherited ListItemBase aggregation API', () => {
    const wrapper = mount(Ui5StandardListItem, {
      slots: { actions: () => h('button', { key: 'refresh' }, 'Refresh') },
    })
    const api = wrapper.vm as unknown as Ui5StandardListItemPublicApi
    const [action] = api.getActions()

    expect(action?.key).toBe('refresh')
    expect(api.indexOfAction(action!)).toBe(0)
    expect(api.indexOfAction(h('button', { key: 'other' }))).toBe(-1)
  })

  it('mutates and renders the inherited actions aggregation like the UI5 collection API', async () => {
    const wrapper = mount(Ui5ListBase, {
      props: { itemActionCount: 2 },
      slots: { itemControls: () => h(Ui5StandardListItem, { id: 'mutable-row' }, {
        actions: () => h(Ui5ListItemAction, { id: 'refresh', text: 'Refresh' }),
      }) },
    })
    const api = wrapper.findComponent(Ui5StandardListItem).vm as unknown as Ui5StandardListItemPublicApi
    const saveAction = h(Ui5ListItemAction, { id: 'save', text: 'Save' })
    const cancelAction = h(Ui5ListItemAction, { id: 'cancel', text: 'Cancel' })

    api.addAction(saveAction)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('#refresh-custom').exists()).toBe(true)
    expect(wrapper.find('#save-custom').exists()).toBe(true)

    api.insertAction(cancelAction, 1)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('#refresh-custom').exists()).toBe(true)
    expect(wrapper.find('#mutable-row-overflow').exists()).toBe(true)
    expect(wrapper.find('#cancel-custom').exists()).toBe(true)
    expect(wrapper.find('#cancel-custom').element.closest('[aria-hidden="true"]')).not.toBeNull()
    expect(api.indexOfAction(cancelAction)).toBe(1)
    expect(api.removeAction(1)).toBe(cancelAction)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('#refresh-custom').exists()).toBe(true)
    expect(wrapper.find('#save-custom').exists()).toBe(true)
    expect(api.removeAllActions().map(action => action.props?.id)).toEqual(['refresh', 'save'])
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMLIBActions').exists()).toBe(true)
    expect(wrapper.findAll('.sapMLIBActions > .sapMLIAction')).toHaveLength(0)

    api.addAction(cancelAction)
    expect(api.destroyActions().getId()).toBe(api.getId())
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMLIBActions').exists()).toBe(true)
    expect(wrapper.findAll('.sapMLIBActions > .sapMLIAction')).toHaveLength(0)
    expect(wrapper.findComponent(Ui5StandardListItem).emitted('update:actions')).toHaveLength(6)
  })

  it('exposes all inherited ListItemBase events with UI5 event objects', () => {
    const wrapper = mount(Ui5StandardListItem)
    const api = wrapper.vm as unknown as Ui5StandardListItemPublicApi
    const calls: Array<{ type: string, source: unknown, data: unknown }> = []
    const contexts: unknown[] = []
    const listener = { name: 'listener' }
    const handler = function (this: unknown, event: { type: string, getSource: () => unknown }, data?: unknown) {
      contexts.push(this)
      calls.push({ type: event.type, source: event.getSource(), data })
    }

    api.attachPress({ value: 1 }, handler, listener).firePress()
    api.attachDetailPress(handler).fireDetailPress()
    api.attachTap(handler).fireTap()
    api.attachDetailTap(handler).fireDetailTap()

    expect(calls.map(call => call.type)).toEqual(['press', 'detailPress', 'tap', 'detailTap'])
    expect(calls[0]).toMatchObject({ source: api, data: { value: 1 } })
    expect(contexts[0]).toBe(listener)
    expect((contexts[1] as Ui5StandardListItemPublicApi).getId()).toBe(api.getId())
    expect(wrapper.emitted('press')?.[0]?.[0]).toMatchObject({ type: 'press', target: api })
    expect(wrapper.emitted('detailPress')).toHaveLength(1)
    expect(wrapper.emitted('tap')).toHaveLength(1)
    expect(wrapper.emitted('detailTap')).toHaveLength(1)

    api.detachPress(handler, listener).firePress()
    expect(calls).toHaveLength(4)
    expect(wrapper.emitted('press')).toHaveLength(2)
  })

  it('collapses long wrapped text and toggles it by pointer and keyboard', async () => {
    const title = 'A title that is longer than its configured collapsed limit'
    const description = 'A description that is longer than its configured collapsed limit'
    const wrapper = mount(Ui5StandardListItem, {
      props: { id: 'expandable', title, description, info: 'Ready', wrapping: true, wrapCharLimit: 12 },
    })
    const api = wrapper.vm as unknown as Ui5StandardListItemPublicApi

    expect(wrapper.get('#expandable-titleText').text()).toBe(title.slice(0, 12))
    expect(wrapper.get('#expandable-descriptionText').text()).toBe(description.slice(0, 12))
    expect(wrapper.get('#expandable-titleButton').text()).toBe('Show More')
    expect(api.getContentAnnouncement()).toBe(`${title.slice(0, 12)} . Show More Button . ${description.slice(0, 12)} . Show More Button . Ready`)

    await wrapper.get('#expandable-titleButton').trigger('click')
    expect(wrapper.get('#expandable-titleText').text()).toBe(title)
    expect(wrapper.get('#expandable-titleButton').text()).toBe('Show Less')

    await wrapper.get('#expandable-descriptionButton').trigger('keydown', { key: ' ' })
    await wrapper.get('#expandable-descriptionButton').trigger('keyup', { key: ' ' })
    expect(wrapper.get('#expandable-descriptionText').text()).toBe(description)
    expect(wrapper.get('#expandable-descriptionButton').text()).toBe('Show Less')
    expect(api.getContentAnnouncement()).toBe(`${title} . Show Less Button . ${description} . Show Less Button . Ready`)
    expect(wrapper.emitted('press')).toBeUndefined()
  })

  it('supports inherited style-class methods and preserves classes across hide/show', async () => {
    const wrapper = mount(Ui5StandardListItem, { props: { id: 'styled-standard-item', title: 'Revenue', class: 'caller-class' } })
    const api = wrapper.vm as unknown as Ui5StandardListItemPublicApi

    expect(api.addStyleClass('custom-one custom-two').hasStyleClass('custom-one custom-two')).toBe(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('#styled-standard-item').classes()).toEqual(expect.arrayContaining(['sapMSLI', 'caller-class', 'custom-one', 'custom-two']))

    api.toggleStyleClass('custom-one custom-three')
    await wrapper.vm.$nextTick()
    expect(api.hasStyleClass('custom-one')).toBe(false)
    expect(api.hasStyleClass('custom-three')).toBe(true)

    api.removeStyleClass('custom-two')
    api.setVisible(false)
    await wrapper.vm.$nextTick()
    api.setVisible(true)
    await wrapper.vm.$nextTick()

    expect(wrapper.get('#styled-standard-item').classes()).toEqual(expect.arrayContaining(['caller-class', 'custom-three']))
    expect(api.hasStyleClass('custom-three')).toBe(true)
  })
})
