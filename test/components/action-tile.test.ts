import type { Ui5ActionTilePublicApi } from '../../packages/ui5-vue/src/ui5ActionTile'
import { createJsonModel } from '@ui5-vue/core/models/jsonModel'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import Ui5ActionTile from '../../packages/ui5-vue/src/Ui5ActionTile.vue'
import { ui5ActionTileMetadata } from '../../packages/ui5-vue/src/ui5ActionTileMetadata'
import Ui5TileContent from '../../packages/ui5-vue/src/Ui5TileContent.vue'
import nativeContract from '../fixtures/ui5-1.153-action-tile-api.json'

const apiOf = (wrapper: ReturnType<typeof mount>) => wrapper.vm as unknown as Ui5ActionTilePublicApi

describe('sap.m.ActionTile', () => {
  it('matches every native public metadata field and exposes all 197 SAP methods', () => {
    const wrapper = mount(Ui5ActionTile)
    const api = apiOf(wrapper)
    expect(nativeContract.version).toBe('1.153.0')
    for (const [name, expected] of Object.entries(nativeContract.properties)) {
      const property = ui5ActionTileMetadata.getAllProperties()[name]!
      expect(property.type, name).toBe(expected.type)
      if ('defaultValue' in expected)
        expect(property.defaultValue, name).toEqual(expected.defaultValue)
    }
    for (const [name, expected] of Object.entries(nativeContract.aggregations)) {
      const aggregation = ui5ActionTileMetadata.getAllAggregations()[name]!
      expect({ type: aggregation.type, multiple: aggregation.multiple }, name).toEqual(expected)
    }
    for (const [name, expected] of Object.entries(nativeContract.associations)) {
      const association = ui5ActionTileMetadata.getAllAssociations()[name]!
      expect({ type: association.type, multiple: association.multiple }, name).toEqual(expected)
    }
    expect(Object.keys(ui5ActionTileMetadata.getAllEvents()).sort()).toEqual(nativeContract.events)
    for (const method of nativeContract.methods)
      expect(typeof (api as unknown as Record<string, unknown>)[method], method).toBe('function')
    wrapper.unmount()
  })

  it('inherits the complete GenericTile API and uses the ActionTile defaults and metadata', () => {
    const wrapper = mount(Ui5ActionTile)
    const api = apiOf(wrapper)
    expect(api.getMetadata()).toBe(ui5ActionTileMetadata)
    expect(api.isA(['sap.m.ActionTile', 'sap.m.GenericTile', 'sap.ui.core.Control'])).toBe(true)
    expect(api.getMode()).toBe('ActionMode')
    expect(api.getFrameType()).toBe('TwoByOne')
    for (const [name, value] of Object.entries({ enableDynamicHeight: false, enableIconFrame: false, priority: 'None', priorityText: '', badgeIcon: '', badgeValueState: 'None' })) {
      const suffix = name[0]!.toUpperCase() + name.slice(1)
      expect((api as unknown as Record<string, () => unknown>)[`get${suffix}`]!()).toBe(value)
    }
    for (const method of ui5ActionTileMetadata.getAllPublicMethods())
      expect(typeof (api as unknown as Record<string, unknown>)[method], method).toBe('function')
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMAT', 'sapMATHideActionButton']))
    expect(wrapper.classes()).not.toContain('sapMGT')
    expect(wrapper.classes()).not.toContain('TwoByOne')
    expect(wrapper.classes()).not.toContain('sapMGTActionMode')
    expect(wrapper.attributes('role')).toBe('presentation')
    wrapper.unmount()
  })

  it('renders priority beside the header, replacing the subheader even for priority None', async () => {
    const wrapper = mount(Ui5ActionTile, { props: { header: 'Review', subheader: 'Due today', priorityText: 'Urgent', priority: 'High' } })
    const api = apiOf(wrapper)
    expect(wrapper.get('.sapMATHeaderContainer .sapMGTHdrTxt').text()).toBe('Review')
    expect(wrapper.get('.sapMATHeaderContainer .sapMTilePriorityValue.High').text()).toBe('Urgent')
    expect(wrapper.find('.sapMGTSubHdrTxt').exists()).toBe(false)
    api.setPriority('None')
    await flushPromises()
    expect(wrapper.get('.sapMTilePriorityValue.None').text()).toBe('Urgent')
    api.setPriorityText(null)
    await flushPromises()
    expect(wrapper.find('.sapMATHeaderContainer').exists()).toBe(false)
    expect(wrapper.get('.sapMGTSubHdrTxt').text()).toBe('Due today')
    wrapper.unmount()
  })

  it('keeps inherited and subclass setters reactive and validates enums', async () => {
    const onDynamicHeight = vi.fn()
    const wrapper = mount(Ui5ActionTile, { props: { 'header': 'Original', 'onUpdate:enableDynamicHeight': onDynamicHeight } })
    const api = apiOf(wrapper)
    api.setHeader('Updated')
    api.setEnableDynamicHeight(true)
    api.setEnableNavigationButton(true)
    await flushPromises()
    expect(wrapper.get('.sapMGTTitle').text()).toBe('Updated')
    expect(wrapper.classes()).toContain('sapMATDynamicHeight')
    expect(onDynamicHeight).toHaveBeenCalledExactlyOnceWith(true)
    expect(wrapper.classes()).not.toContain('sapMATHideActionButton')
    expect(() => api.setPriority('Invalid' as never)).toThrow('sap.m.Priority')
    expect(() => api.setEnableDynamicHeight('true' as never)).toThrow('boolean')
    api.setFieldGroupIds('form' as never)
    expect(api.getFieldGroupIds()).toEqual(['form'])
    expect(() => api.setBadgeValueState('Invalid' as never)).toThrow('sap.ui.core.ValueState')
    wrapper.unmount()
  })

  it('renders the native icon frame in the header with badge state and size', async () => {
    const wrapper = mount(Ui5ActionTile, { props: { id: 'action', headerImage: 'sap-icon://task', enableIconFrame: true } })
    const api = apiOf(wrapper)
    expect(wrapper.get('.sapMGTHdrContent > .sapMATIconFrame').attributes('id')).toBe('action-icon-frame')
    expect(wrapper.find('.sapMGTHdrIconImage').exists()).toBe(false)
    expect(api._getIconFrame()).not.toBeNull()
    api.setBadgeIcon('sap-icon://accept')
    api.setBadgeValueState('Success')
    await flushPromises()
    expect(wrapper.get('.sapMATIconFrame').classes()).toContain('sapMGTIconFrameBadge')
    expect(wrapper.get('.sapMATIconFrame').attributes('style')).toContain('3rem')
    api.setBadgeIcon('')
    await flushPromises()
    expect(wrapper.get('.sapMATIconFrame').attributes('style')).toContain('3rem')
    api.setHeaderImage('')
    await flushPromises()
    expect(wrapper.classes()).toContain('sapMATHeaderImage')
    wrapper.unmount()
  })

  it('creates one icon-frame dependent before an image exists and retains it when disabled', async () => {
    const wrapper = mount(Ui5ActionTile, { props: { enableIconFrame: true } })
    const api = apiOf(wrapper)
    const dependents = api.getDependents()
    expect(dependents).toHaveLength(1)
    expect(api._getIconFrame()).not.toBeNull()
    api.setEnableIconFrame(false)
    await flushPromises()
    expect(api.getDependents()).toEqual(dependents)
    api.setEnableIconFrame(true)
    await flushPromises()
    expect(api.getDependents()).toEqual(dependents)
    const cloned = mount(api.clone('frame-copy') as never)
    expect(apiOf(cloned).getDependents()).toHaveLength(1)
    cloned.unmount()
    wrapper.unmount()
  })

  it('renders initial busy and blocked layers in both loaded and loading states', async () => {
    for (const state of ['Loaded', 'Loading'] as const) {
      const opener = document.createElement('button')
      document.body.append(opener)
      opener.focus()
      const wrapper = mount(Ui5ActionTile, { attachTo: document.body, props: { id: `busy-${state}`, state, busy: true, busyIndicatorDelay: 0 } })
      await flushPromises()
      const layer = wrapper.get('[role="progressbar"]')
      expect(layer.attributes('aria-valuetext')).toBe('Busy')
      expect(layer.attributes('title')).toBe('Please wait')
      expect(wrapper.attributes('inert')).toBeUndefined()
      expect(document.activeElement).toBe(layer.element)
      const api = apiOf(wrapper)
      api.setBusy(false)
      await flushPromises()
      expect(document.activeElement).toBe(opener)
      api.setBlocked(true)
      await flushPromises()
      expect(wrapper.find('.sapUiBlockLayerOnly').exists()).toBe(true)
      expect(wrapper.find('[role="progressbar"]').exists()).toBe(false)
      wrapper.unmount()
      opener.remove()
    }
  })

  it('renders the dedicated five-row loading layout and returns to the content', async () => {
    const wrapper = mount(Ui5ActionTile, { props: { header: 'Loaded', state: 'Loading' } })
    expect(wrapper.classes()).toContain('sapMATStateLoading')
    expect(wrapper.findAll('.sapMGTContentShimmerPlaceholderRows')).toHaveLength(5)
    expect(wrapper.find('.sapMATFocusDiv').exists()).toBe(true)
    expect(wrapper.find('.sapMGTContent').exists()).toBe(false)
    apiOf(wrapper).setState('Loaded')
    await flushPromises()
    expect(wrapper.get('.sapMGTTitle').text()).toBe('Loaded')
    wrapper.unmount()
  })

  it('preserves press callbacks, native keyboard activation, visibility and style classes', async () => {
    const onPress = vi.fn()
    const wrapper = mount(Ui5ActionTile, { props: { id: 'action-press', onPress } })
    const api = apiOf(wrapper)
    await wrapper.trigger('keydown', { key: 'Enter' })
    await wrapper.trigger('keyup', { key: 'Enter' })
    expect(onPress).toHaveBeenCalledOnce()
    expect(onPress.mock.calls[0]![0].getSource().getId()).toBe('action-press')
    api.addStyleClass('custom-action')
    await flushPromises()
    expect(wrapper.classes()).toContain('custom-action')
    api.setVisible(false)
    await flushPromises()
    expect(wrapper.find('.sapMAT').exists()).toBe(false)
    wrapper.unmount()
  })

  it('prevents URL navigation while firing the native ActionTile press event', async () => {
    const onPress = vi.fn()
    const wrapper = mount(Ui5ActionTile, { props: { url: '/details', header: 'Review', priorityText: 'Urgent', onPress } })
    await new Promise(resolve => setTimeout(resolve, 0))
    const click = new MouseEvent('click', { bubbles: true, cancelable: true })
    wrapper.element.dispatchEvent(click)
    expect(click.defaultPrevented).toBe(true)
    expect(onPress).toHaveBeenCalledOnce()
    expect(wrapper.attributes('aria-label')).toContain('Urgent')
    expect(wrapper.attributes('aria-label')).toContain('Action Tile')
    const api = apiOf(wrapper)
    expect(api.setPriority('Low')).toBe(api.getInterface())
    wrapper.unmount()
  })

  it('binds inherited properties and tileContent and clones subclass values', async () => {
    const onPress = vi.fn()
    const wrapper = mount(Ui5ActionTile, { props: { id: 'bound-action', priority: 'Low', priorityText: 'Later', onPress } })
    const api = apiOf(wrapper)
    const model = createJsonModel({ title: 'Bound', items: [{ label: 'First' }] })
    api.setModel(model)
    api.bindProperty('header', '/title')
    api.bindAggregation('tileContent', { path: '/items', factory: () => h(Ui5TileContent, { footer: 'Content' }) })
    await flushPromises()
    expect(wrapper.get('.sapMGTTitle').text()).toBe('Bound')
    expect(api.getTileContent()).toHaveLength(1)
    const cloned = mount(api.clone('copy') as never)
    expect(apiOf(cloned).getMetadata()).toBe(ui5ActionTileMetadata)
    expect(apiOf(cloned).getPriority()).toBe('Low')
    expect(apiOf(cloned).getPriorityText()).toBe('Later')
    wrapper.unmount()
    await cloned.trigger('click')
    expect(onPress).toHaveBeenCalledOnce()
    expect(onPress.mock.calls[0]![0].getSource().getId()).toBe('bound-action-copy')
    cloned.unmount()
  })
})
