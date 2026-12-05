import type { Ui5ActionListItemPublicApi } from '../../packages/ui5-vue/src/ui5ActionListItem'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import Ui5ActionListItem from '../../packages/ui5-vue/src/Ui5ActionListItem.vue'
import { ui5ActionListItemMetadata } from '../../packages/ui5-vue/src/ui5ActionListItemMetadata'

describe('sap.m.ActionListItem', () => {
  it('preserves the native null text default across the property and announcement APIs', () => {
    const wrapper = mount(Ui5ActionListItem)
    const api = wrapper.vm as unknown as Ui5ActionListItemPublicApi

    expect(api.getText()).toBe('')
    expect(api.getProperty('text')).toBe('')
    expect(api.getContentAnnouncement()).toBeNull()
    expect(api.getMetadata().getProperty('text')?.defaultValue).toBeNull()
  })

  it('renders an active actionable list item with centered text', () => {
    const wrapper = mount(Ui5ActionListItem, { props: { id: 'open-settings', text: 'Open settings' } })

    expect(wrapper.element.tagName).toBe('LI')
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMLIB', 'sapMLIBTypeActive', 'sapMLIBActionable', 'sapMLIBHoverable', 'sapMALI']))
    expect(wrapper.attributes()).toMatchObject({ role: 'listitem', tabindex: '-1' })
    expect(wrapper.get('.sapMLIBContent .sapMALIText').text()).toBe('Open settings')
  })

  it.each(['Enter', ' '])('fires press for the %s key without selecting the item', async (key) => {
    const wrapper = mount(Ui5ActionListItem, { props: { text: 'Run action', selected: true } })
    const api = wrapper.vm as unknown as Ui5ActionListItemPublicApi

    await wrapper.trigger('keydown', { key })
    expect(wrapper.emitted('press')).toHaveLength(1)
    expect(api.getSelected()).toBe(false)
    expect(api.getMode()).toBe('None')
    expect(api.isSelectable()).toBe(false)
    expect(api.getSelected()).toBe(false)
    api.setSelected(false)
    expect(wrapper.emitted('update:selected')).toBeUndefined()
  })

  it('fires press on click and exposes the text and metadata API', async () => {
    const wrapper = mount(Ui5ActionListItem, { props: { text: 'Open' } })
    const api = wrapper.vm as unknown as Ui5ActionListItemPublicApi

    await wrapper.trigger('click')
    expect(wrapper.emitted('press')).toHaveLength(1)
    expect(api.getMetadata()).toBe(ui5ActionListItemMetadata)
    expect(api.isA('sap.m.ListItemBase')).toBe(true)
    expect(api.getContentAnnouncement()).toBe('Open')
    expect(api.setText('Close').getText()).toBe('Close')
    expect(wrapper.emitted('update:text')).toEqual([['Close']])
  })

  it('renders the SAP navigation action and fires tap/press once from its button', async () => {
    const wrapper = mount(Ui5ActionListItem, { props: { id: 'action-navigation', text: 'Open destination', type: 'Navigation' } })

    expect(wrapper.get('#action-navigation-imgNav').classes()).toEqual(expect.arrayContaining(['sapMLIBImgNav', 'sapMLIBType']))
    await wrapper.get('#action-navigation-imgNav').trigger('click')

    expect(wrapper.emitted('tap')).toHaveLength(1)
    expect(wrapper.emitted('press')).toHaveLength(1)
  })

  it('fires the deprecated tap event before press for click, Enter, and Space', async () => {
    const wrapper = mount(Ui5ActionListItem, { props: { text: 'Run action' } })
    const api = wrapper.vm as unknown as Ui5ActionListItemPublicApi
    const sequence: string[] = []
    api.attachTap(() => sequence.push('tap'))
    api.attachPress(() => sequence.push('press'))

    await wrapper.trigger('click')
    expect(sequence).toEqual(['tap', 'press'])
    sequence.length = 0
    await wrapper.trigger('keydown', { key: 'Enter' })
    expect(sequence).toEqual(['tap', 'press'])
    sequence.length = 0
    await wrapper.trigger('keydown', { key: ' ' })
    expect(sequence).toEqual(['tap', 'press'])
    expect(wrapper.emitted('tap')).toHaveLength(3)
    expect(wrapper.emitted('press')).toHaveLength(3)
  })

  it('ignores clicks while invisible', async () => {
    const wrapper = mount(Ui5ActionListItem, { props: { visible: false, text: 'Open' } })
    const api = wrapper.vm as unknown as Ui5ActionListItemPublicApi
    await wrapper.vm.$nextTick()
    api.press()
    expect(wrapper.emitted('press')).toBeUndefined()
    expect(wrapper.find('.sapUiHiddenPlaceholder').exists()).toBe(true)
  })

  it('exposes the inherited fire and attach APIs', () => {
    const wrapper = mount(Ui5ActionListItem)
    const api = wrapper.vm as unknown as Ui5ActionListItemPublicApi
    let source: unknown
    const handler = (event: { getSource: () => unknown }) => source = event.getSource()

    expect(api.attachDetailPress(handler).fireDetailPress().getId()).toBe(api.getId())
    expect((source as { getId: () => string }).getId()).toBe(api.getId())
    expect(wrapper.emitted('detailPress')).toHaveLength(1)
  })

  it('exposes the inherited actions aggregation while standalone rendering stays with ListBase', () => {
    const wrapper = mount(Ui5ActionListItem, { slots: { actions: '<button type="button">More</button>' } })
    const api = wrapper.vm as unknown as Ui5ActionListItemPublicApi

    expect(wrapper.find('.sapMLIBActions').exists()).toBe(false)
    expect(api.getActions()).toHaveLength(1)
    expect(api.indexOfAction(api.getActions()[0]!)).toBe(0)
  })

  it('supports the inherited action aggregation mutation and cleanup lifecycle', async () => {
    const wrapper = mount(Ui5ActionListItem)
    const api = wrapper.vm as unknown as Ui5ActionListItemPublicApi
    const first = h('button', { key: 'first' }, 'First')
    const second = h('button', { key: 'second' }, 'Second')

    expect(api.addAction(first).getActions()).toEqual([first])
    expect(api.insertAction(second, 0).getActions()).toEqual([second, first])
    expect(api.indexOfAction(first)).toBe(1)
    expect(api.removeAction(first)).toBe(first)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMLIBActions').exists()).toBe(false)
    expect(api.removeAllActions()).toEqual([second])
    expect(api.destroyActions().getActions()).toEqual([])
    expect(wrapper.emitted('update:actions')).toEqual([[[first]], [[second, first]], [[second]], [[]], [[]]])
    wrapper.unmount()
  })

  it('preserves listener data and context for inherited tap and press events', () => {
    const wrapper = mount(Ui5ActionListItem, { props: { id: 'action-listener-context', text: 'Run' } })
    const api = wrapper.vm as unknown as Ui5ActionListItemPublicApi
    const context = { name: 'listener context' }
    const handler = function (this: typeof context, event: { getSource: () => { getId: () => string } }, data: unknown) {
      expect(this).toBe(context)
      expect(event.getSource().getId()).toBe('action-listener-context')
      expect(data).toBe('event data')
    }

    api.attachTap('event data', handler, context).attachPress('event data', handler, context).press()
    api.detachTap(handler, context).detachPress(handler, context).press()
    expect(wrapper.emitted('tap')).toHaveLength(2)
    expect(wrapper.emitted('press')).toHaveLength(2)
    wrapper.unmount()
  })

  it('supports inherited style-class methods and retains caller classes after hide/show', async () => {
    const wrapper = mount(Ui5ActionListItem, { props: { id: 'styled-action', text: 'Run', class: 'caller-class' } })
    const api = wrapper.vm as unknown as Ui5ActionListItemPublicApi

    expect(api.addStyleClass('custom-one custom-two').hasStyleClass('custom-one custom-two')).toBe(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('#styled-action').classes()).toEqual(expect.arrayContaining(['sapMALI', 'caller-class', 'custom-one', 'custom-two']))

    api.toggleStyleClass('custom-one custom-three')
    await wrapper.vm.$nextTick()
    expect(api.hasStyleClass('custom-one')).toBe(false)
    expect(api.hasStyleClass('custom-three')).toBe(true)

    api.removeStyleClass('custom-two')
    api.setVisible(false)
    await wrapper.vm.$nextTick()
    api.setVisible(true)
    await wrapper.vm.$nextTick()

    expect(wrapper.get('#styled-action').classes()).toEqual(expect.arrayContaining(['caller-class', 'custom-three']))
    expect(api.hasStyleClass('custom-three')).toBe(true)
  })

  it('declares inherited property update events for Vue bindings without runtime warnings', () => {
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(Ui5ActionListItem)
    const api = wrapper.vm as unknown as Ui5ActionListItemPublicApi

    api.setVisible(false)
      .setType('Navigation')
      .setUnread(true)
      .setSelected(true)
      .setCounter(3)
      .setHighlight('Warning')
      .setHighlightText('Needs attention')
      .setNavigated(true)

    expect(wrapper.emitted('update:visible')).toEqual([[false]])
    expect(wrapper.emitted('update:type')).toEqual([['Navigation']])
    expect(wrapper.emitted('update:unread')).toEqual([[true]])
    expect(wrapper.emitted('update:selected')).toBeUndefined()
    expect(wrapper.emitted('update:counter')).toEqual([[3]])
    expect(wrapper.emitted('update:highlight')).toEqual([['Warning']])
    expect(wrapper.emitted('update:highlightText')).toEqual([['Needs attention']])
    expect(wrapper.emitted('update:navigated')).toEqual([[true]])
    expect(warning).not.toHaveBeenCalled()

    warning.mockRestore()
    wrapper.unmount()
  })
})
