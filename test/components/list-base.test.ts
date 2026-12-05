import type { Component } from 'vue'
import type { Ui5ListPublicApi } from '../../packages/ui5-vue/src/ui5List'
import type { Ui5ListBaseEvent, Ui5ListBaseItem, Ui5ListBasePublicApi, Ui5ListItem } from '../../packages/ui5-vue/src/ui5ListBase'
import { JsonModel } from '@ui5-vue/core/models/jsonModel'
import { provideUi5Models } from '@ui5-vue/core/ui5ModelContext'
import { createODataV4Model } from '@ui5-vue/odata'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import Ui5ActionListItem from '../../packages/ui5-vue/src/Ui5ActionListItem.vue'
import Ui5ColumnListItem from '../../packages/ui5-vue/src/Ui5ColumnListItem.vue'
import { Ui5CustomData } from '../../packages/ui5-vue/src/ui5CustomData'
import Ui5CustomListItem from '../../packages/ui5-vue/src/Ui5CustomListItem.vue'
import Ui5DisplayListItem from '../../packages/ui5-vue/src/Ui5DisplayListItem.vue'
import Ui5GroupHeaderListItem from '../../packages/ui5-vue/src/Ui5GroupHeaderListItem.vue'
import Ui5InputListItem from '../../packages/ui5-vue/src/Ui5InputListItem.vue'
import Ui5List from '../../packages/ui5-vue/src/Ui5List.vue'
import Ui5ListBase from '../../packages/ui5-vue/src/Ui5ListBase.vue'
import { ui5ListBaseMetadata } from '../../packages/ui5-vue/src/ui5ListBaseMetadata'
import Ui5ListItemAction from '../../packages/ui5-vue/src/Ui5ListItemAction.vue'
import Ui5ObjectListItem from '../../packages/ui5-vue/src/Ui5ObjectListItem.vue'
import Ui5StandardListItem from '../../packages/ui5-vue/src/Ui5StandardListItem.vue'
import Ui5Title from '../../packages/ui5-vue/src/Ui5Title.vue'
import Ui5Toolbar from '../../packages/ui5-vue/src/Ui5Toolbar.vue'

/** The id of a data item or a control item returned by the ListBase API. */
function itemId(item: Ui5ListBaseItem | null | undefined) {
  return item ? 'getId' in item && typeof item.getId === 'function' ? item.getId() : (item as Ui5ListItem).id : undefined
}
/** A data item (getItems() of a data-driven list). */
function dataItem(item: Ui5ListBaseItem | null | undefined) {
  return item as Ui5ListItem | undefined
}

describe('sap.m.ListBase keyboard and focus behavior', () => {
  it('suppresses repeated property updates like ManagedObject.setProperty', () => {
    const wrapper = mount(Ui5ListBase)
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    api.setShowUnread(true).setShowUnread(true)
    api.setShowNoData(false).setShowNoData(false)
    api.setShowSeparators('Inner').setShowSeparators('Inner')
    api.setInset(true).setInset(true)
    api.setHeaderText('Tasks').setHeaderText('Tasks')
    api.setKeyboardMode('Edit').setKeyboardMode('Edit')
    api.setGrowingThreshold(8).setGrowingThreshold(8)
    api.setGrowingDirection('Upwards').setGrowingDirection('Upwards')
    api.setSticky(['HeaderToolbar']).setSticky(['HeaderToolbar'])
    api.setBusyIndicatorDelay(250).setBusyIndicatorDelay(250)
    api.setEnableBusyIndicator(false).setEnableBusyIndicator(false)
    api.setItemActionCount(2).setItemActionCount(2)

    for (const property of ['showUnread', 'showNoData', 'showSeparators', 'inset', 'headerText', 'keyboardMode', 'growingThreshold', 'growingDirection', 'sticky', 'busyIndicatorDelay', 'enableBusyIndicator', 'itemActionCount'])
      expect(wrapper.emitted(`update:${property}`)).toHaveLength(1)
    wrapper.unmount()
  })

  it('forwards inherited ListBase props through the sap.m.List wrapper at runtime', () => {
    const items = [{ id: 'wrapper-item-1', title: 'First item' }, { id: 'wrapper-item-2', title: 'Second item' }]
    const wrapper = mount(Ui5List, { props: { headerText: 'Wrapper list', items, mode: 'MultiSelect' } })
    const api = wrapper.vm as unknown as Ui5ListPublicApi

    expect(api.getMode()).toBe('MultiSelect')
    expect(api.getItems()).toHaveLength(2)
    expect(wrapper.find('.sapMListHdr').text()).toBe('Wrapper list')
    expect(wrapper.findAll('.sapMSLITitleOnly').map(node => node.text())).toEqual(['First item', 'Second item'])
    wrapper.unmount()
  })

  it('forwards ListBase property, association, and aggregation updates through sap.m.List', () => {
    const wrapper = mount(Ui5List)
    const api = wrapper.vm as unknown as Ui5ListPublicApi

    api.setRememberSelections(false).setSticky(['HeaderToolbar', 'InfoToolbar'])
    api.setFieldHelpDisplay('field-help')
    const dragDropConfig = { id: 'list-dnd-config' }
    api.addDragDropConfig(dragDropConfig)

    expect(wrapper.emitted('update:rememberSelections')).toEqual([[false]])
    expect(wrapper.emitted('update:sticky')).toEqual([[['HeaderToolbar', 'InfoToolbar']]])
    expect(wrapper.emitted('update:fieldHelpDisplay')).toEqual([['field-help']])
    expect(wrapper.emitted('update:dragDropConfig')).toEqual([[[dragDropConfig]]])
    wrapper.unmount()
  })

  it('applies inherited ManagedObject settings by metadata kind', () => {
    const wrapper = mount(Ui5ListBase, { props: { id: 'apply-settings-list', items: [{ id: 'existing' }] } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    const listener = { calls: 0 }
    const handler = function (this: typeof listener) {
      this.calls++
    }

    expect(api.applySettings({
      mode: 'MultiSelect',
      headerText: 'Applied header',
      items: [[{ id: 'first' }, [{ id: 'second' }]]],
      ariaLabelledBy: ['settings-label'],
      select: [listener, handler, listener],
    }).getId()).toBe(api.getId())
    expect(api.getMode()).toBe('MultiSelect')
    expect(api.getHeaderText()).toBe('Applied header')
    expect(api.getItems().map(itemId)).toEqual(['existing', 'first', 'second'])
    expect(api.getAriaLabelledBy()).toEqual(['settings-label'])
    api.fireSelect({})
    expect(listener.calls).toBe(1)
    expect(() => api.applySettings({ unknownSetting: true })).toThrow(/unknown setting 'unknownSetting'/)
    wrapper.unmount()
  })

  it('registers ListBase public methods in metadata for API discovery', () => {
    expect(ui5ListBaseMetadata.getPublicMethods()).toEqual(expect.arrayContaining([
      'setSelectedContextPaths',
      'getRememberSelections',
      'setRememberSelections',
      'getAccessibilityStates',
      'allowTextSelection',
      'getMode',
      'setMode',
      'getGrowing',
      'setGrowing',
      'getNoData',
      'setNoData',
      'destroyNoData',
      'getHeaderToolbar',
      'setHeaderToolbar',
      'getInfoToolbar',
      'setInfoToolbar',
      'getItemActionCount',
      'setItemActionCount',
      'getSticky',
      'setSticky',
      'destroySwipeContent',
    ]))
  })

  it('exposes every method in the ListBase metadata inventory', () => {
    const wrapper = mount(Ui5ListBase)
    const api = wrapper.vm as unknown as Record<string, unknown>
    const missingMethods = ui5ListBaseMetadata.getAllPublicMethods().filter(name => typeof api[name] !== 'function')

    expect(missingMethods).toEqual([])
    wrapper.unmount()
  })

  it('places a mounted list in a DOM target using Control placement positions', async () => {
    const target = document.createElement('div')
    const first = document.createElement('span')
    const last = document.createElement('span')
    target.append(first, last)
    document.body.appendChild(target)
    const wrapper = mount(Ui5ListBase, { props: { items: [{ id: 'placed-item' }] } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    const root = api.getDomRef()

    expect(api.placeAt(target, 'first').getId()).toBe(api.getId())
    await nextTick()
    expect(target.children[0]).toBe(root)
    api.placeAt({ getDomRef: () => target }, 1)
    await nextTick()
    expect([...target.children]).toEqual([first, root, last])
    api.placeAt(target, 'only')
    await nextTick()
    expect([...target.children]).toEqual([root])
    expect(() => api.placeAt('missing-list-target')).toThrow(/existing DOM target/)
    expect(() => api.placeAt(root!)).toThrow(/must not be the list or its descendant/)

    wrapper.unmount()
    expect(target.children).toHaveLength(0)
    target.remove()
  })

  it('focuses the items container and reports its focusability', () => {
    const wrapper = mount(Ui5ListBase, { attachTo: document.body, props: { items: [{ id: 'focusable-item' }] } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    const focusTarget = api.getFocusDomRef()!
    vi.spyOn(focusTarget, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 120, 40))

    expect(api.isFocusable()).toBe(true)
    api.focus({ preventScroll: true })
    expect(focusTarget.contains(document.activeElement)).toBe(true)

    wrapper.unmount()
  })

  it('returns the managed Vue parent from getParent', () => {
    const parentApi = { getMetadata: () => ({ getName: () => 'sap.m.List' }) }
    const Parent = defineComponent({
      setup(_, { expose }) {
        expose(parentApi)
        return () => h(Ui5ListBase)
      },
    })
    const wrapper = mount(Parent)
    const list = wrapper.getComponent(Ui5ListBase).vm as unknown as Ui5ListBasePublicApi

    expect(list.getParent()).toBe(parentApi)
    wrapper.unmount()
  })

  it('clones ListBase settings and aggregations with a new ID', () => {
    const wrapper = mount(Ui5ListBase, { props: { id: 'clone-list', headerText: 'Clone heading', items: [{ id: 'clone-item', title: 'Item' }] } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    const cloned = api.clone('copy') as { props: Record<string, unknown> }
    const bare = api.clone('bare', undefined, { cloneChildren: false, cloneBindings: false }) as { props: Record<string, unknown> }

    expect(cloned.props).toMatchObject({ id: 'clone-list-copy', headerText: 'Clone heading', items: [{ id: 'clone-item', title: 'Item' }] })
    expect(cloned.props.items).not.toBe(api.getAggregation('items'))
    expect(bare.props.id).toBe('clone-list-bare')
    expect(bare.props.items).toEqual([])
    wrapper.unmount()
  })

  it('destroys the mounted list and clears its managed aggregations', async () => {
    const wrapper = mount(Ui5ListBase, { attachTo: document.body, props: { items: [{ id: 'destroy-item' }] } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    const root = api.getDomRef()

    expect(api.isDestroyed()).toBe(false)
    api.destroy()
    await nextTick()
    expect(api.isDestroyed()).toBe(true)
    expect(root?.isConnected).toBe(false)
    expect(api.getDomRef()).toBeNull()
    expect(api.getAggregation('items')).toEqual([])
    api.destroy()
    wrapper.unmount()
  })

  it('supports inherited Element identity, origin, and prop APIs', () => {
    const wrapper = mount(Ui5ListBase, { props: { id: 'element-identity-list', headerText: 'Initial heading' } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    expect(api.isDestroyed()).toBe(false)
    expect(api.getInterface().getId()).toBe(api.getId())
    expect(api.toString()).toBe('Element sap.m.ListBase#element-identity-list')
    expect(api.getOriginInfo('headerText')).toBeNull()
    expect(api.prop('headerText')).toBe('Initial heading')
    expect(api.prop('headerText', 'Updated heading')?.getId()).toBe(api.getId())
    expect(api.getHeaderText()).toBe('Updated heading')
    expect(api.prop('items')).toEqual([])
    expect(api.prop('notASetting')).toBeUndefined()
    wrapper.unmount()
    expect(api.isDestroyed()).toBe(true)
  })

  it('supports inherited text selection and label ID APIs', () => {
    const wrapper = mount(Ui5ListBase, { props: { id: 'control-api-list' }, attachTo: document.body })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    const bubbled = vi.fn()
    document.body.addEventListener('selectstart', bubbled)

    expect(api.getIdForLabel()).toBe('control-api-list')
    expect(api.allowTextSelection(false).getId()).toBe(api.getId())
    const prevented = new Event('selectstart', { bubbles: true, cancelable: true })
    wrapper.element.dispatchEvent(prevented)
    expect(prevented.defaultPrevented).toBe(true)
    expect(bubbled).not.toHaveBeenCalled()

    api.allowTextSelection(true)
    const allowed = new Event('selectstart', { bubbles: true, cancelable: true })
    wrapper.element.dispatchEvent(allowed)
    expect(allowed.defaultPrevented).toBe(false)
    expect(bubbled).toHaveBeenCalledOnce()

    document.body.removeEventListener('selectstart', bubbled)
    wrapper.unmount()
  })

  it('supports inherited browser event handlers across root replacement', async () => {
    const wrapper = mount(Ui5ListBase)
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    const listener = { name: 'browser-event-listener' }
    const handler = vi.fn()

    expect(api.attachBrowserEvent('click keyup', handler, listener).getId()).toBe(api.getId())
    api.attachBrowserEvent('click keyup', handler, listener)
    wrapper.element.dispatchEvent(new Event('click'))
    wrapper.element.dispatchEvent(new Event('keyup'))
    expect(handler).toHaveBeenCalledTimes(4)
    expect(handler.mock.instances[0]).toBe(listener)

    await wrapper.setProps({ visible: false })
    const invisiblePlaceholder = wrapper.element
    invisiblePlaceholder.dispatchEvent(new Event('click'))
    expect(handler).toHaveBeenCalledTimes(4)

    await wrapper.setProps({ visible: true })
    wrapper.element.dispatchEvent(new Event('click'))
    expect(handler).toHaveBeenCalledTimes(6)

    expect(api.detachBrowserEvent('click keyup', handler, listener).getId()).toBe(api.getId())
    wrapper.element.dispatchEvent(new Event('click'))
    wrapper.element.dispatchEvent(new Event('keyup'))
    expect(handler).toHaveBeenCalledTimes(6)

    expect(ui5ListBaseMetadata.getAllPublicMethods()).toEqual(expect.arrayContaining(['attachBrowserEvent', 'detachBrowserEvent']))
    wrapper.unmount()
  })

  it('supports inherited event delegates, render lifecycle callbacks and listener context', async () => {
    const wrapper = mount(Ui5ListBase)
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    const listener = { name: 'delegate-listener' }
    const onKeydown = vi.fn()
    const onBeforeRendering = vi.fn()
    const onAfterRendering = vi.fn()
    const delegate = { onkeydown: onKeydown, onBeforeRendering, onAfterRendering }

    api.addEventDelegate(delegate, listener)
    wrapper.element.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true }))
    expect(onKeydown).toHaveBeenCalledOnce()
    expect(onKeydown.mock.instances[0]).toBe(listener)

    await wrapper.setProps({ headerText: 'Updated list' })
    expect(onBeforeRendering).toHaveBeenCalledOnce()
    expect(onAfterRendering).toHaveBeenCalledOnce()

    api.addEventDelegate(delegate, listener)
    wrapper.element.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true }))
    expect(onKeydown).toHaveBeenCalledTimes(3)
    api.removeEventDelegate(delegate)
    wrapper.element.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true }))
    expect(onKeydown).toHaveBeenCalledTimes(3)
    wrapper.unmount()
  })

  it('supports inherited EventProvider registration, one-shot handlers, and duplicate listeners', () => {
    const wrapper = mount(Ui5ListBase)
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    const handler = vi.fn()
    const data = { source: 'test' }
    const listener = { name: 'listener' }

    api.attachEvent('selectionChange', data, handler, listener)
    api.attachEvent('selectionChange', data, handler, listener)
    api.fireSelectionChange({ selected: true })
    expect(handler).toHaveBeenCalledTimes(2)
    expect(handler.mock.calls[0]?.[1]).toBe(data)
    expect(handler.mock.instances[0]).toBe(listener)

    api.detachEvent('selectionChange', handler, listener)
    api.fireSelectionChange({ selected: false })
    expect(handler).toHaveBeenCalledTimes(3)

    const once = vi.fn()
    api.attachEventOnce('selectionChange', data, once, listener)
    api.fireSelectionChange({ selected: true })
    api.fireSelectionChange({ selected: false })
    expect(once).toHaveBeenCalledOnce()
    expect(once.mock.calls[0]?.[1]).toBe(data)
    expect(once.mock.instances[0]).toBe(listener)

    const validationError = vi.fn()
    const validationParameters = { element: api, property: 'mode', newValue: 'Invalid', oldValue: 'None', message: 'Invalid mode' }
    api.attachValidationError(validationError)
    api.fireValidationError(validationParameters)
    expect(validationError.mock.calls[0]?.[0]?.getParameters()).toEqual(validationParameters)
    expect(wrapper.emitted('validationError')?.[0]?.[0]).toMatchObject({ type: 'validationError', parameters: validationParameters })
    wrapper.unmount()
  })

  it('opens its IContextMenu for the item unless beforeOpenContextMenu is cancelled', () => {
    const item = { id: 'context-row', title: 'Context row' }
    const menu = {
      openAsContextMenu: vi.fn(),
      parent: null as unknown,
      aggregation: undefined as string | undefined,
      getParent() { return this.parent },
      setParent(parent: unknown, aggregation?: string) {
        this.parent = parent
        this.aggregation = aggregation
        return this
      },
      destroy: vi.fn(function (this: { parent: unknown }) { this.parent = null }),
    }
    const wrapper = mount(Ui5ListBase, { props: { id: 'context-list', items: [item], contextMenu: menu } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    const row = wrapper.get('[data-list-index="0"]')
    const beforeOpen = vi.fn()
    api.attachBeforeOpenContextMenu(beforeOpen)

    const openEvent = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
    row.element.dispatchEvent(openEvent)
    expect(openEvent.defaultPrevented).toBe(true)
    expect(beforeOpen).toHaveBeenCalledOnce()
    expect(beforeOpen.mock.calls[0]?.[0]?.getParameter('listItem')).toMatchObject(item)
    expect(menu.openAsContextMenu).toHaveBeenCalledWith(openEvent, item)
    expect(api.getContextMenu()).toMatchObject(menu)
    expect((menu.getParent() as Ui5ListBasePublicApi).getId()).toBe(api.getId())
    expect(menu.aggregation).toBe('contextMenu')
    api.setContextMenu(menu)
    expect(wrapper.emitted('update:contextMenu')).toBeUndefined()

    const cancel = vi.fn((event: Ui5ListBaseEvent) => event.preventDefault())
    api.detachBeforeOpenContextMenu(beforeOpen)
    api.attachBeforeOpenContextMenu(cancel)
    const cancelledEvent = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
    row.element.dispatchEvent(cancelledEvent)
    expect(cancelledEvent.defaultPrevented).toBe(false)
    expect(menu.openAsContextMenu).toHaveBeenCalledOnce()

    expect(api.setContextMenu(null).getContextMenu()).toBeNull()
    expect(menu.destroy).not.toHaveBeenCalled()
    api.setContextMenu(menu)
    expect(wrapper.emitted('update:contextMenu')).toHaveLength(2)
    expect((menu.getParent() as Ui5ListBasePublicApi).getId()).toBe(api.getId())
    expect(api.destroyContextMenu().getContextMenu()).toBeNull()
    expect(menu.destroy).toHaveBeenCalledOnce()
    expect(menu.getParent()).toBeNull()
    wrapper.unmount()
  })

  it('reparents an IContextMenu from and to a managed owner', () => {
    const previousParent = { getId: () => 'previous-menu-owner' }
    const menu = {
      openAsContextMenu: vi.fn(),
      parent: previousParent as unknown,
      aggregation: 'oldMenu' as string | undefined,
      getParent() { return this.parent },
      setParent(parent: unknown, aggregation?: string) {
        const oldParent = this.parent as { _removeChild?: (child: unknown, aggregationName: string) => void } | null
        if (parent && oldParent && oldParent !== parent)
          oldParent._removeChild?.(this, this.aggregation ?? '')
        this.parent = parent
        this.aggregation = aggregation
        return this
      },
    }
    const wrapper = mount(Ui5ListBase, { props: { id: 'reparent-context-list', contextMenu: menu } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    expect((menu.getParent() as Ui5ListBasePublicApi).getId()).toBe(api.getId())
    expect(menu.aggregation).toBe('contextMenu')
    const nextParent = { getId: () => 'next-menu-owner' }
    menu.setParent(nextParent, 'contextMenu')
    expect(api.getContextMenu()).toBeNull()
    expect(menu.getParent()).toBe(nextParent)
    wrapper.unmount()
  })

  it('binds object contexts by model and cleans the inherited context binding', () => {
    const context = {
      getPath: () => '/Products(1)',
      getObject: (path?: string) => path ? ({ name: 'Notebook' } as Record<string, unknown>)[path] : { name: 'Notebook' },
    }
    const model = { getContext: vi.fn(() => context) }
    const wrapper = mount(Ui5ListBase)
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    const changed = vi.fn()
    api.setModel(model, 'catalog').attachModelContextChange(changed)

    api.bindObject({ model: 'catalog', path: '/Products(1)' })
    expect(model.getContext).toHaveBeenCalledWith('/Products(1)')
    expect(api.getBindingContext('catalog')).toBe(context)
    expect(api.getBindingContextPath('catalog')).toBe('/Products(1)')
    expect(api.getObjectBinding('catalog')?.getBoundContext?.()).toBe(context)
    expect(api.getObjectBinding('catalog')?.getObject?.()).toEqual({ name: 'Notebook' })
    expect(api.isBound()).toBe(false)
    expect(changed).toHaveBeenCalledOnce()

    api.unbindObject('catalog')
    expect(api.getObjectBinding('catalog')).toBeUndefined()
    expect(api.getBindingContext('catalog')).toBeUndefined()
    expect(changed).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })

  it('supports inherited ManagedObject property binding with two-way updates and reset semantics', async () => {
    let mode = 'SingleSelect'
    const model = {
      getProperty: vi.fn(() => mode),
      setProperty: vi.fn((_path: string, value: string) => { mode = value }),
    }
    const wrapper = mount(Ui5ListBase)
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    api.setModel(model, 'catalog')

    expect(api.isBound('mode')).toBe(false)
    api.bindProperty('mode', { model: 'catalog', path: '/mode' })
    expect(api.getMode()).toBe('SingleSelect')
    expect(api.getBindingPath('mode')).toBe('/mode')
    expect(api.getBindingInfo('mode')).toMatchObject({ model: 'catalog', path: '/mode' })
    expect(api.getBinding('mode')?.getValue?.()).toBe('SingleSelect')
    expect(api.isBound('mode')).toBe(true)
    expect(api.isBound('mode')).toBe(true)

    api.setMode('MultiSelect')
    expect(model.setProperty).toHaveBeenCalledWith('/mode', 'MultiSelect')
    expect(mode).toBe('MultiSelect')
    expect(wrapper.emitted('update:mode')).toEqual([['SingleSelect'], ['MultiSelect']])

    api.unbindProperty('mode')
    expect(api.getMode()).toBe('None')
    expect(api.getBinding('mode')).toBeUndefined()
    expect(api.isBound('mode')).toBe(false)
    await nextTick()
    wrapper.unmount()
  })

  it('binds the items aggregation to reactive model contexts and exposes binding APIs', async () => {
    const model = new JsonModel({
      tasks: [
        { id: 'task-1', title: 'Draft release notes', description: 'First task' },
        { id: 'task-2', title: 'Review deployment', unread: true },
      ],
    })
    const wrapper = mount(Ui5ListBase, { props: { id: 'bound-list-items', mode: 'MultiSelect' } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    api.setModel(model, 'work')
    api.bindItems({ model: 'work', path: '/tasks', template: {} })
    await nextTick()

    expect(api.getItems()).toMatchObject([
      { id: 'task-1', title: 'Draft release notes', description: 'First task', contextPath: '/tasks/0' },
      { id: 'task-2', title: 'Review deployment', unread: true, contextPath: '/tasks/1' },
    ])
    expect(api.getBindingPath('items')).toBe('/tasks')
    expect(api.getBindingInfo('items')).toMatchObject({ model: 'work', path: '/tasks', template: {} })
    expect(api.getBinding('items')?.getPath?.()).toBe('/tasks')
    expect(api.isBound('items')).toBe(true)
    expect(api.isBound()).toBe(false)
    expect(wrapper.text()).toContain('Draft release notes')
    api.setSelectedItem(api.getItems()[0]!)
    expect(api.getSelectedContexts().map(context => context.getPath())).toEqual(['/tasks/0'])
    expect(api.getSelectedContexts(true).map(context => context.getPath())).toEqual(['/tasks/0'])

    model.setProperty('/tasks/0/title', 'Publish release notes')
    await nextTick()
    await nextTick()
    expect(dataItem(api.getItems()[0])?.title).toBe('Publish release notes')
    expect(wrapper.text()).toContain('Publish release notes')

    api.unbindItems(true)
    expect(api.isBound('items')).toBe(false)
    expect(dataItem(api.getItems()[0])?.title).toBe('Publish release notes')
    api.bindItems({ model: 'work', path: '/tasks', template: {} })
    await nextTick()
    api.unbindAggregation('items')
    expect(api.getItems()).toEqual([])
    wrapper.unmount()
  })

  it('brackets every bound item refresh with updateStarted and updateFinished, including same-count changes', async () => {
    const model = new JsonModel({ tasks: [{ id: 'task-1', title: 'Before' }] })
    const wrapper = mount(Ui5ListBase)
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    api.setModel(model).bindItems({ path: '/tasks', template: {} })
    await nextTick()

    expect(wrapper.emitted('updateStarted')).toHaveLength(1)
    expect(wrapper.emitted('updateFinished')).toHaveLength(1)
    expect(wrapper.emitted('updateStarted')?.[0]?.[0]).toMatchObject({ parameters: { reason: 'Change', actual: 0, total: 1 } })
    expect(wrapper.emitted('updateFinished')?.[0]?.[0]).toMatchObject({ parameters: { reason: 'Change', actual: 1, total: 1 } })

    model.setProperty('/tasks/0/title', 'After')
    await nextTick()
    await nextTick()

    expect(api.getItems()).toMatchObject([{ id: 'task-1', title: 'After' }])
    expect(wrapper.emitted('updateStarted')).toHaveLength(2)
    expect(wrapper.emitted('updateFinished')).toHaveLength(2)
    wrapper.unmount()
  })

  it('resolves relative OData items paths and awaits requested contexts', async () => {
    const parent = { getPath: () => '/Customers(3)' }
    const orderContext = {
      getPath: () => '/Customers(3)/Orders(0)',
      getObject: () => ({ id: 'order-1', title: 'First order' }),
    }
    const binding = {
      getLength: () => 0,
      requestContexts: vi.fn(async (start: number, length: number) => {
        expect(start).toBe(0)
        expect(length).toBe(5)
        return [orderContext]
      }),
      applyQuery: vi.fn(async () => []),
      destroy: vi.fn(),
    }
    const model = { version: '4.0', bindList: vi.fn(() => binding) }
    const wrapper = mount(Ui5ListBase)
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    api.setModel(model, 'sales').setBindingContext(parent, 'sales')

    const filters = [{ path: 'Status', operator: 'EQ', value1: 'Open' }]
    api.bindItems({
      model: 'sales',
      path: 'Orders',
      parameters: { pageSize: 5 },
      sorter: { sPath: 'CreatedAt', bDescending: true },
      filters,
      factory: id => ({ id }),
    })
    await vi.waitFor(() => expect(api.getItems()).toHaveLength(1))

    expect(model.bindList).toHaveBeenCalledWith('/Customers(3)/Orders', { pageSize: 5 })
    expect(binding.applyQuery).toHaveBeenCalledWith([{ path: 'CreatedAt', descending: true }], filters)
    expect(api.getItems()).toMatchObject([{ id: 'order-1', title: 'First order', contextPath: '/Customers(3)/Orders(0)' }])
    expect(api.getSelectedContexts()).toEqual([])
    expect(wrapper.emitted('updateStarted')).toHaveLength(1)
    expect(wrapper.emitted('updateFinished')).toHaveLength(1)
    expect(wrapper.emitted('updateStarted')?.[0]?.[0]).toMatchObject({ parameters: { reason: 'Refresh', actual: 0, total: 0 } })
    expect(wrapper.emitted('updateFinished')?.[0]?.[0]).toMatchObject({ parameters: { reason: 'Refresh', actual: 1, total: 0 } })
    wrapper.unmount()
    expect(binding.destroy).toHaveBeenCalledOnce()
  })

  it('resets selection and growing state when the items model binding context changes', async () => {
    const parent1 = { getPath: () => '/Customers(1)' }
    const parent2 = { getPath: () => '/Customers(2)' }
    const paths: string[] = []
    const rowsByParent: Record<string, Array<{ getPath: () => string, getObject: () => { id: string, title: string } }>> = {
      '/Customers(1)': [0, 1, 2].map(index => ({ getPath: () => `/Customers(1)/Orders(${index})`, getObject: () => ({ id: `order-${index + 1}`, title: `First customer order ${index + 1}` }) })),
      '/Customers(2)': [0, 1, 2].map(index => ({ getPath: () => `/Customers(2)/Orders(${index})`, getObject: () => ({ id: `other-order-${index + 1}`, title: `Second customer order ${index + 1}` }) })),
    }
    const model = {
      bindList: vi.fn((path: string, context: { getPath: () => string }) => {
        paths.push(`${context.getPath()}/${path}`)
        const contexts = rowsByParent[context.getPath()] ?? []
        return { getLength: () => contexts.length, getContexts: (_start = 0, length = contexts.length) => contexts.slice(0, length) }
      }),
    }
    const wrapper = mount(Ui5ListBase, { props: { mode: 'MultiSelect', growing: true, growingThreshold: 1 } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    api.setModel(model, 'work').setBindingContext(parent1, 'work')
    api.bindItems({ model: 'work', path: 'Orders', factory: id => ({ id }) })
    await nextTick()
    expect(api.getItems()[0]).toMatchObject({ id: 'order-1', contextPath: '/Customers(1)/Orders(0)' })
    api.setSelectedItem(api.getItems()[0]!)
    api.requestItems(1)
    expect(api.getSelectedContextPaths()).toEqual(['/Customers(1)/Orders(0)'])
    expect(api.getGrowingInfo()).toMatchObject({ actual: 2, total: 3 })

    api.setBindingContext(parent2, 'work')
    await nextTick()

    expect(paths).toEqual(['/Customers(1)/Orders', '/Customers(2)/Orders'])
    expect(api.getItems()[0]).toMatchObject({ id: 'other-order-1', contextPath: '/Customers(2)/Orders(0)' })
    expect(wrapper.emitted('update:selectedKeys')?.at(-1)).toEqual([[]])
    expect(api.getSelectedContextPaths()).toEqual([])
    expect(api.getGrowingInfo()).toMatchObject({ actual: 1, total: 3 })
    wrapper.unmount()
  })

  it('returns only currently loaded selected contexts for OData V4 with getSelectedContexts(true)', async () => {
    const context = {
      getPath: () => '/Tasks(1)',
      getObject: () => ({ id: 'task-1', title: 'First task' }),
    }
    const binding = {
      getLength: () => 1,
      getAllCurrentContexts: () => [context],
      requestContexts: async () => [context],
      destroy: vi.fn(),
    }
    const model = {
      isA: (name: string) => name === 'sap.ui.model.odata.v4.ODataModel',
      bindList: vi.fn(() => binding),
      getContext: vi.fn((path: string) => ({ getPath: () => path })),
    }
    const wrapper = mount(Ui5ListBase, { props: { mode: 'MultiSelect' } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    api.setModel(model, 'tasks')
    api.bindItems({ model: 'tasks', path: '/tasks', template: {} })
    await vi.waitFor(() => expect(api.getItems()).toHaveLength(1))
    api.setSelectedContextPaths(['/Tasks(1)', '/Tasks(filtered-out)'])

    expect(api.getSelectedContexts(true)).toEqual([context])
    expect(model.getContext).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('mirrors OData V4 binding selection changes to loaded list items', async () => {
    let selectionChangedHandler: ((event: { getParameter: (name: string) => unknown }) => void) | undefined
    const context = {
      selected: false,
      getPath: () => '/Tasks(1)',
      getObject: () => ({ id: 'task-1', title: 'First task' }),
      isSelected() { return this.selected },
      setSelected(value: boolean) {
        if (this.selected === value)
          return
        this.selected = value
        selectionChangedHandler?.({ getParameter: name => name === 'context' ? this : undefined })
      },
    }
    const binding = {
      getLength: () => 1,
      getAllCurrentContexts: () => [context],
      requestContexts: async () => [context],
      attachEvent: vi.fn((name: string, handler: typeof selectionChangedHandler) => {
        if (name === 'selectionChanged')
          selectionChangedHandler = handler
      }),
      detachEvent: vi.fn((name: string, handler: typeof selectionChangedHandler) => {
        if (name === 'selectionChanged' && selectionChangedHandler === handler)
          selectionChangedHandler = undefined
      }),
      destroy: vi.fn(),
    }
    const model = {
      isA: (name: string) => name === 'sap.ui.model.odata.v4.ODataModel',
      bindList: vi.fn(() => binding),
    }
    const wrapper = mount(Ui5ListBase, { props: { mode: 'MultiSelect' } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    const selectionChange = vi.fn()
    api.attachSelectionChange(selectionChange)
    api.setModel(model, 'tasks').bindItems({ model: 'tasks', path: '/Tasks', template: {} })
    await vi.waitFor(() => expect(api.getItems()).toHaveLength(1))

    context.setSelected(true)
    await vi.waitFor(() => expect(api.getSelectedItems()).toHaveLength(1))
    expect(itemId(api.getSelectedItems()[0])).toBe('task-1')
    expect(selectionChange).toHaveBeenCalledOnce()

    context.setSelected(false)
    await vi.waitFor(() => expect(api.getSelectedItems()).toEqual([]))
    expect(selectionChange).toHaveBeenCalledTimes(2)

    wrapper.unmount()
    expect(binding.detachEvent.mock.calls[0]).toEqual(binding.attachEvent.mock.calls[0])
  })

  it('reads all current OData V4 selection contexts from the real binding', async () => {
    const model = createODataV4Model({ serviceUrl: 'https://example.test/odata' })
    vi.spyOn(model, 'readList').mockResolvedValue({ items: [{ ID: 1, title: 'First task' }, { ID: 2, title: 'Second task' }] })
    const wrapper = mount(Ui5ListBase, { props: { mode: 'MultiSelect' } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    api.setModel(model).bindItems({ path: '/Tasks', template: {} })
    await vi.waitFor(() => expect(api.getItems()).toHaveLength(2))

    const binding = api.getBinding('items') as { getAllCurrentContexts: () => Array<{ getPath: () => string }> }
    const currentContexts = binding.getAllCurrentContexts()
    const visiblePath = currentContexts[0]!.getPath()
    api.setSelectedContextPaths([visiblePath, '/Tasks/filtered-out'])

    expect(model.isA('sap.ui.model.odata.v4.ODataModel')).toBe(true)
    expect(api.getSelectedContextPaths()).toContain(visiblePath)
    expect(api.getSelectedContexts(true)).toHaveLength(1)
    expect(api.getSelectedContexts(true)[0]).toBe(currentContexts[0])
    expect(api.getSelectedContexts(true)[0]?.getPath()).toBe(visiblePath)
    wrapper.unmount()
  })

  it('returns selected contexts from an OData V2 binding without model.getContext', async () => {
    const context = {
      getPath: () => '/Tasks(1)',
      getObject: () => ({ id: 'task-1', title: 'First task' }),
    }
    const binding = {
      getLength: () => 1,
      getAllCurrentContexts: () => [context],
      requestContexts: async () => [context],
      destroy: vi.fn(),
    }
    const model = {
      isA: (name: string) => name === 'sap.ui.model.odata.v2.ODataModel',
      version: '2.0',
      bindList: vi.fn(() => binding),
    }
    const wrapper = mount(Ui5ListBase, { props: { mode: 'MultiSelect' } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    api.setModel(model).bindItems({ path: '/Tasks', template: {} })
    await vi.waitFor(() => expect(api.getItems()).toHaveLength(1))
    api.setSelectedItem(api.getItems()[0]!)

    expect(api.getSelectedContexts()).toEqual([context])
    expect(api.getSelectedContexts(true)).toEqual([context])
    wrapper.unmount()
  })

  it('returns selected item contexts from an OData V2 binding without getAllCurrentContexts', async () => {
    const context = {
      getPath: () => '/Tasks(1)',
      getObject: () => ({ id: 'task-1', title: 'First task' }),
    }
    const binding = {
      getLength: () => 1,
      getContexts: () => [context],
      destroy: vi.fn(),
    }
    const model = {
      isA: (name: string) => name === 'sap.ui.model.odata.v2.ODataModel',
      bindList: vi.fn(() => binding),
      getContext: vi.fn((path: string) => ({ getPath: () => path })),
    }
    const wrapper = mount(Ui5ListBase, { props: { mode: 'MultiSelect' } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    api.setModel(model).bindItems({ path: '/Tasks', template: {} })
    await vi.waitFor(() => expect(api.getItems()).toHaveLength(1))
    api.setSelectedItem(api.getItems()[0]!)
    const contextCallsBeforeRead = model.getContext.mock.calls.length

    expect(api.getSelectedContexts()).toEqual([context])
    expect(api.getSelectedContexts()[0]).toBe(context)
    expect(model.getContext).toHaveBeenCalledTimes(contextCallsBeforeRead)
    wrapper.unmount()
  })

  it('resolves remembered OData V2 selection paths outside the current binding', async () => {
    const context = {
      getPath: () => '/Tasks(1)',
      getObject: () => ({ id: 'task-1', title: 'First task' }),
    }
    const binding = {
      getLength: () => 1,
      getAllCurrentContexts: () => [context],
      requestContexts: async () => [context],
      destroy: vi.fn(),
    }
    const model = {
      isA: (name: string) => name === 'sap.ui.model.odata.v2.ODataModel',
      bindList: vi.fn(() => binding),
      getContext: vi.fn((path: string) => ({ getPath: () => path })),
    }
    const wrapper = mount(Ui5ListBase, { props: { mode: 'MultiSelect' } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    api.setModel(model).bindItems({ path: '/Tasks', template: {} })
    await vi.waitFor(() => expect(api.getItems()).toHaveLength(1))
    api.setSelectedContextPaths(['/Tasks(1)', '/Tasks(filtered-out)'])

    expect(api.getSelectedContexts(true).map(context => context.getPath())).toEqual(['/Tasks(1)', '/Tasks(filtered-out)'])
    expect(model.getContext.mock.calls).toEqual([['/Tasks(1)'], ['/Tasks(filtered-out)']])
    wrapper.unmount()
  })

  it('synchronizes OData V4 context selection when ListBase selection changes', async () => {
    const context = {
      getPath: () => '/Tasks(1)',
      getObject: () => ({ id: 'task-1', title: 'First task' }),
      setSelected: vi.fn(),
    }
    const binding = {
      getLength: () => 1,
      getAllCurrentContexts: () => [context],
      requestContexts: async () => [context],
      destroy: vi.fn(),
    }
    const model = {
      isA: (name: string) => name === 'sap.ui.model.odata.v4.ODataModel',
      bindList: vi.fn(() => binding),
      getContext: vi.fn(() => context),
    }
    const wrapper = mount(Ui5ListBase, { props: { mode: 'MultiSelect' } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    api.setModel(model, 'tasks').bindItems({ model: 'tasks', path: '/tasks', template: {} })
    await vi.waitFor(() => expect(api.getItems()).toHaveLength(1))
    const item = api.getItems()[0]!

    api.setSelectedItem(item)
    expect(context.setSelected).toHaveBeenLastCalledWith(true)
    api.setSelectedItem(item, false)
    expect(context.setSelected).toHaveBeenLastCalledWith(false)
    api.setSelectedItem(item)
    api.removeSelections(true)
    expect(context.setSelected).toHaveBeenLastCalledWith(false)
    wrapper.unmount()
  })

  it('implements generic ManagedObject property access and metadata resets', async () => {
    const wrapper = mount(Ui5ListBase, { props: { id: 'generic-property-list' } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    expect(api.getProperty('inset')).toBe(false)
    expect(api.setProperty('inset', true).getProperty('inset')).toBe(true)
    expect(wrapper.emitted('update:inset')).toEqual([[true]])
    expect(api.resetProperty('inset').getProperty('inset')).toBe(false)
    expect(wrapper.emitted('update:inset')).toEqual([[true], [false]])
    expect(() => api.getProperty('missingProperty')).toThrow('Property "missingProperty" does not exist in sap.m.ListBase.')
    wrapper.unmount()
  })

  it('resolves and rebinds relative object paths against the original parent context', () => {
    const parent = { getPath: () => '/Products' }
    const item1 = { getPath: () => '/Products/Item(1)' }
    const item2 = { getPath: () => '/Products/Item(2)' }
    const model = { getContext: vi.fn((path: string) => path.endsWith('Item(1)') ? item1 : item2) }
    const wrapper = mount(Ui5ListBase)
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    api.setModel(model, 'catalog').setBindingContext(parent, 'catalog')

    api.bindObject({ model: 'catalog', path: 'Item(1)' })
    expect(model.getContext).toHaveBeenLastCalledWith('/Products/Item(1)')
    expect(api.getBindingContext('catalog')).toBe(item1)

    api.bindObject({ model: 'catalog', path: 'Item(2)' })
    expect(model.getContext).toHaveBeenLastCalledWith('/Products/Item(2)')
    expect(api.getBindingContext('catalog')).toBe(item2)

    api.unbindObject('catalog')
    expect(api.getBindingContext('catalog')).toBe(parent)
    wrapper.unmount()
  })

  it('sets the bound row context on IContextMenu before opening it', async () => {
    const model = new JsonModel({ Tasks: [{ id: 'task-7', title: 'Task 7' }] })
    const menu = { setBindingContext: vi.fn(), openAsContextMenu: vi.fn() }
    const wrapper = mount(Ui5ListBase, { props: { id: 'context-bound-list', contextMenu: menu } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    api.setModel(model).bindItems({ path: '/Tasks', template: {} })
    await vi.waitFor(() => expect(api.getItems()).toHaveLength(1))
    const context = model.getContext('/Tasks/0')
    const openEvent = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })

    wrapper.get('[data-list-index="0"]').element.dispatchEvent(openEvent)

    expect(menu.setBindingContext).toHaveBeenCalledWith(context, undefined)
    expect(menu.setBindingContext.mock.invocationCallOrder[0]).toBeLessThan(menu.openAsContextMenu.mock.invocationCallOrder[0]!)
    wrapper.unmount()
  })

  it('fires itemActionPress with the action and its containing ListItemBase', async () => {
    const wrapper = mount(Ui5ListBase, {
      props: { itemActionCount: 1 },
      slots: {
        itemControls: () => h(Ui5StandardListItem, { id: 'action-row', title: 'Task' }, {
          actions: () => h(Ui5ListItemAction, { id: 'archive-action', icon: 'sap-icon://archive', text: 'Archive' }),
        }),
      },
    })
    const listApi = wrapper.vm as unknown as Ui5ListBasePublicApi
    const itemApi = (wrapper.findComponent(Ui5StandardListItem).vm as unknown as { $: { exposed: unknown } }).$.exposed
    const actionApi = (wrapper.findComponent(Ui5ListItemAction).vm as unknown as { $: { exposed: unknown } }).$.exposed

    await wrapper.get('#archive-action-custom').trigger('click')

    expect(wrapper.findComponent(Ui5ListItemAction).emitted('actionPress')).toHaveLength(1)
    expect(wrapper.findComponent(Ui5StandardListItem).emitted('press')).toBeUndefined()
    expect(wrapper.emitted('itemPress')).toBeUndefined()
    const event = wrapper.emitted('itemActionPress')?.[0]?.[0] as Ui5ListBaseEvent
    expect(event.getParameter('action')).toBe(actionApi)
    expect(event.getParameter('listItem')).toBe(itemApi)
    expect(event.target.getId()).toBe(listApi.getId())
    wrapper.unmount()
  })

  it('renders DisplayListItem actions and routes action presses through ListBase', async () => {
    const wrapper = mount(Ui5ListBase, {
      props: { itemActionCount: 1 },
      slots: {
        itemControls: () => h(Ui5DisplayListItem, { id: 'display-action-row', label: 'Task', value: 'Archive me' }, {
          actions: () => h(Ui5ListItemAction, { id: 'display-archive-action', icon: 'sap-icon://archive', text: 'Archive' }),
        }),
      },
    })
    const listItemApi = (wrapper.findComponent(Ui5DisplayListItem).vm as unknown as { $: { exposed: unknown } }).$.exposed
    const actionApi = (wrapper.findComponent(Ui5ListItemAction).vm as unknown as { $: { exposed: unknown } }).$.exposed

    expect(wrapper.find('#display-action-row-actions').exists()).toBe(true)
    await wrapper.get('#display-archive-action-custom').trigger('click')

    const event = wrapper.emitted('itemActionPress')?.[0]?.[0] as Ui5ListBaseEvent
    expect(event.getParameter('action')).toBe(actionApi)
    expect(event.getParameter('listItem')).toBe(listItemApi)
    wrapper.unmount()
  })

  it('applies the ListBase action limit and overflow menu to DisplayListItem', async () => {
    const wrapper = mount(Ui5ListBase, {
      attachTo: document.body,
      props: { id: 'display-overflow-list', itemActionCount: 2 },
      slots: {
        itemControls: () => h(Ui5DisplayListItem, { id: 'display-overflow-row', label: 'Task', value: 'Share me' }, {
          actions: () => [
            h(Ui5ListItemAction, { id: 'display-edit-action', type: 'Edit' }),
            h(Ui5ListItemAction, { id: 'display-archive-action', icon: 'sap-icon://archive', text: 'Archive' }),
            h(Ui5ListItemAction, { id: 'display-share-action', icon: 'sap-icon://share', text: 'Share' }),
          ],
        }),
      },
    })
    const listItemApi = (wrapper.findComponent(Ui5DisplayListItem).vm as unknown as { $: { exposed: unknown } }).$.exposed
    const archiveActionApi = (wrapper.findAllComponents(Ui5ListItemAction)[1]!.vm as unknown as { $: { exposed: unknown } }).$.exposed

    expect(wrapper.find('#display-edit-action-edit').exists()).toBe(true)
    expect(wrapper.find('#display-overflow-row-overflow').exists()).toBe(true)
    await wrapper.get('#display-overflow-row-overflow').trigger('click')
    await nextTick()
    await nextTick()
    expect(document.body.querySelectorAll('#display-overflow-row-overflow-menu-rp .sapMMenuItem')).toHaveLength(2)
    document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))

    const event = wrapper.emitted('itemActionPress')?.[0]?.[0] as Ui5ListBaseEvent
    expect(event.getParameter('action')).toBe(archiveActionApi)
    expect(event.getParameter('listItem')).toBe(listItemApi)
    wrapper.unmount()
  })

  it('renders ObjectListItem actions and routes their presses through ListBase', async () => {
    const wrapper = mount(Ui5ListBase, {
      props: { itemActionCount: 2 },
      slots: {
        itemControls: () => h(Ui5ObjectListItem, { id: 'object-action-row', title: 'Laptop', number: '42' }, {
          actions: () => h(Ui5ListItemAction, { id: 'object-archive-action', icon: 'sap-icon://archive', text: 'Archive' }),
        }),
      },
    })
    const listItemApi = (wrapper.findComponent(Ui5ObjectListItem).vm as unknown as { $: { exposed: unknown } }).$.exposed
    const actionApi = (wrapper.findComponent(Ui5ListItemAction).vm as unknown as { $: { exposed: unknown } }).$.exposed

    await wrapper.get('#object-archive-action-custom').trigger('click')

    const event = wrapper.emitted('itemActionPress')?.[0]?.[0] as Ui5ListBaseEvent
    expect(event.getParameter('action')).toBe(actionApi)
    expect(event.getParameter('listItem')).toBe(listItemApi)
    wrapper.unmount()
  })

  it('routes ListItemAction presses from the remaining ListItemBase item types through ListBase', async () => {
    const itemTypes: Array<{ component: Component, id: string, props: Record<string, unknown> }> = [
      { component: Ui5ActionListItem, id: 'action-list-item', props: { text: 'Action' } },
      { component: Ui5CustomListItem, id: 'custom-list-item', props: {} },
      { component: Ui5InputListItem, id: 'input-list-item', props: { label: 'Value' } },
      { component: Ui5ColumnListItem, id: 'column-list-item', props: {} },
    ]

    for (const { component, id, props } of itemTypes) {
      const wrapper = mount(Ui5ListBase, {
        props: { itemActionCount: 1 },
        slots: {
          itemControls: () => h(component, { id, ...props }, {
            actions: () => h(Ui5ListItemAction, { id: `${id}-archive-action`, icon: 'sap-icon://archive', text: 'Archive' }),
          }),
        },
      })
      const listItemApi = (wrapper.findComponent(component).vm as unknown as { $: { exposed: unknown } }).$.exposed
      const actionApi = (wrapper.findComponent(Ui5ListItemAction).vm as unknown as { $: { exposed: unknown } }).$.exposed

      expect(wrapper.find(`#${id}-actions`).exists()).toBe(true)
      await wrapper.get(`#${id}-archive-action-custom`).trigger('click')
      const event = wrapper.emitted('itemActionPress')?.[0]?.[0] as Ui5ListBaseEvent
      expect(event.getParameter('action')).toBe(actionApi)
      expect(event.getParameter('listItem')).toBe(listItemApi)
      wrapper.unmount()
    }
  })

  it('renders Navigation action type classes and indicators across ListItemBase variants', () => {
    const itemTypes: Array<{ component: Component, id: string, props: Record<string, unknown> }> = [
      { component: Ui5ActionListItem, id: 'navigation-action-list-item', props: { text: 'Action' } },
      { component: Ui5CustomListItem, id: 'navigation-custom-list-item', props: {} },
      { component: Ui5DisplayListItem, id: 'navigation-display-list-item', props: { label: 'Task', value: 'Open' } },
      { component: Ui5InputListItem, id: 'navigation-input-list-item', props: { label: 'Task' } },
      { component: Ui5GroupHeaderListItem, id: 'navigation-group-header-list-item', props: { title: 'Group' } },
      { component: Ui5ColumnListItem, id: 'navigation-column-list-item', props: {} },
    ]

    for (const { component, id, props } of itemTypes) {
      const wrapper = mount(Ui5ListBase, {
        props: { itemActionCount: 0 },
        slots: {
          itemControls: () => h(component, { id, ...props }, {
            actions: () => h(Ui5ListItemAction, { id: `${id}-navigate-action`, type: 'Navigation' }),
          }),
        },
      })

      expect(wrapper.get(`#${id}`).classes()).toContain('sapMLIBTypeNavigation')
      expect(wrapper.find(`#${id}-imgNav`).exists()).toBe(true)
      expect(wrapper.find(`#${id}-navigate-action-custom`).exists()).toBe(false)
      wrapper.unmount()
    }
  })

  it('renders overflow actions in the ListItemAction menu and fires itemActionPress on selection', async () => {
    const wrapper = mount(Ui5ListBase, {
      attachTo: document.body,
      props: { id: 'overflow-list', itemActionCount: 2 },
      slots: {
        itemControls: () => h(Ui5StandardListItem, { id: 'overflow-row', title: 'Task' }, {
          actions: () => [
            h(Ui5ListItemAction, { id: 'edit-action', type: 'Edit' }),
            h(Ui5ListItemAction, { id: 'archive-action', icon: 'sap-icon://archive', text: 'Archive' }),
            h(Ui5ListItemAction, { id: 'share-action', icon: 'sap-icon://share', text: 'Share' }),
            h(Ui5ListItemAction, { id: 'delete-action', type: 'Delete' }),
          ],
        }),
      },
    })
    const listApi = wrapper.vm as unknown as Ui5ListBasePublicApi
    const itemApi = (wrapper.findComponent(Ui5StandardListItem).vm as unknown as { $: { exposed: unknown } }).$.exposed
    const actionApi = (wrapper.findAllComponents(Ui5ListItemAction)[1]!.vm as unknown as { $: { exposed: { getId: () => string } } }).$.exposed

    expect(wrapper.find('#edit-action-edit').exists()).toBe(true)
    await wrapper.get('#overflow-row-overflow').trigger('click')
    await nextTick()
    await nextTick()
    expect(document.body.querySelectorAll('#overflow-row-overflow-menu-rp .sapMMenuItem')).toHaveLength(3)
    expect(document.body.querySelector('#overflow-row-overflow-menu-rp')?.textContent).toContain('Archive')
    document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))

    const event = wrapper.emitted('itemActionPress')?.[0]?.[0] as Ui5ListBaseEvent
    expect(event.getParameter('action')).toBe(actionApi)
    expect((event.getParameter('action') as { getId: () => string }).getId()).toBe('archive-action')
    expect(event.getParameter('listItem')).toBe(itemApi)
    expect(event.target.getId()).toBe(listApi.getId())
    wrapper.unmount()
  })

  it('does not render item actions when itemActionCount uses the SAP default', async () => {
    const wrapper = mount(Ui5ListBase, {
      attachTo: document.body,
      props: { id: 'default-action-count-list' },
      slots: {
        itemControls: () => h(Ui5StandardListItem, { id: 'default-action-count-row', title: 'Task' }, {
          actions: () => [
            h(Ui5ListItemAction, { id: 'default-edit-action', type: 'Edit' }),
            h(Ui5ListItemAction, { id: 'default-archive-action', icon: 'sap-icon://archive', text: 'Archive' }),
          ],
        }),
      },
    })
    expect(wrapper.find('#default-action-count-row-actions').exists()).toBe(false)
    expect(wrapper.find('#default-action-count-row-overflow').exists()).toBe(false)
    expect(wrapper.find('#default-edit-action-edit').exists()).toBe(false)
    wrapper.unmount()
  })

  it('omits Delete mode styling when the item-action layout replaces delete controls', () => {
    const wrapper = mount(Ui5ListBase, { props: { mode: 'Delete', itemActionCount: 1 } })

    expect(wrapper.get('.sapMListUl').classes()).not.toContain('sapMListModeDelete')
    wrapper.unmount()
  })

  it('clamps itemActionCount above two to the SAP action layout', () => {
    const wrapper = mount(Ui5ListBase, {
      props: { id: 'unsupported-action-count-list', itemActionCount: 3 },
      slots: {
        itemControls: () => h(Ui5StandardListItem, { id: 'unsupported-action-count-row', title: 'Task', type: 'Detail' }, {
          actions: () => h(Ui5ListItemAction, { id: 'unsupported-edit-action', type: 'Edit' }),
        }),
      },
    })

    expect(wrapper.find('#unsupported-action-count-row-actions').exists()).toBe(true)
    expect(wrapper.find('#unsupported-edit-action-edit').exists()).toBe(true)
    expect(wrapper.find('#unsupported-action-count-row-imgDet').exists()).toBe(false)
    wrapper.unmount()
  })

  it('renders and fires the detail type control only when the SAP renderer permits it', async () => {
    const defaultCount = mount(Ui5ListBase, {
      props: { id: 'detail-default-count-list' },
      slots: { itemControls: () => h(Ui5StandardListItem, { id: 'detail-default-count-row', title: 'Task', type: 'Detail' }) },
    })
    const defaultItem = defaultCount.findComponent(Ui5StandardListItem)
    expect(defaultCount.get('#detail-default-count-row-imgDet').classes()).toContain('sapMLIBIconDet')
    await defaultCount.get('#detail-default-count-row-imgDet').trigger('click')
    expect(defaultItem.emitted('detailTap')).toHaveLength(1)
    expect(defaultItem.emitted('detailPress')).toHaveLength(1)
    defaultCount.unmount()

    const columnDefaultCount = mount(Ui5ListBase, {
      props: { id: 'column-detail-default-count-list' },
      slots: { itemControls: () => h(Ui5ColumnListItem, { id: 'column-detail-default-count-row', type: 'Detail' }, { default: () => h('span', 'Task') }) },
    })
    expect(columnDefaultCount.get('#column-detail-default-count-row-imgDet').classes()).toContain('sapMLIBIconDet')
    expect(columnDefaultCount.get('#column-detail-default-count-row-TypeCell').classes()).toContain('sapMListTblNavCol')
    columnDefaultCount.unmount()

    const selectableColumn = mount(Ui5ListBase, {
      props: { id: 'column-selected-cell-list', mode: 'MultiSelect', itemActionCount: 0 },
      slots: { itemControls: () => h(Ui5ColumnListItem, { id: 'column-selected-cell-row', selected: true, type: 'Navigation' }, { default: () => h('span', 'Selected task') }) },
    })
    expect(selectableColumn.get('#column-selected-cell-row-TypeCell').attributes('aria-selected')).toBe('true')
    expect(selectableColumn.get('#column-selected-cell-row-TypeCell').attributes('aria-colindex')).toBe('2')
    selectableColumn.unmount()

    const zeroCount = mount(Ui5ListBase, {
      props: { id: 'detail-zero-count-list', itemActionCount: 0 },
      slots: { itemControls: () => h(Ui5StandardListItem, { id: 'detail-zero-count-row', title: 'Task', type: 'Detail' }) },
    })
    expect(zeroCount.find('#detail-zero-count-row-imgDet').exists()).toBe(false)
    zeroCount.unmount()
  })

  it('localizes overflow and built-in action labels from the active SAP message bundle', async () => {
    const originalLanguage = navigator.language
    Object.defineProperty(navigator, 'language', { configurable: true, value: 'de-DE' })
    try {
      const wrapper = mount(Ui5ListBase, {
        attachTo: document.body,
        props: { id: 'localized-actions-list', itemActionCount: 1 },
        slots: {
          itemControls: () => h(Ui5StandardListItem, { id: 'localized-actions-row', title: 'Aufgabe' }, {
            actions: () => [
              h(Ui5ListItemAction, { id: 'localized-edit-action', type: 'Edit' }),
              h(Ui5ListItemAction, { id: 'localized-delete-action', type: 'Delete' }),
            ],
          }),
        },
      })

      const overflowButton = wrapper.get('#localized-actions-row-overflow')
      expect(overflowButton.attributes('title')).toBe('Weitere Aktionen')
      expect(overflowButton.attributes('aria-label')).toBe('Weitere Aktionen')
      await overflowButton.trigger('click')
      await nextTick()
      await nextTick()
      expect(document.body.querySelector('#localized-actions-row-overflow-menu-rp')?.textContent).toContain('Bearbeiten')
      expect(document.body.querySelector('#localized-actions-row-overflow-menu-rp')?.textContent).toContain('Löschen')
      wrapper.unmount()
    }
    finally {
      Object.defineProperty(navigator, 'language', { configurable: true, value: originalLanguage })
    }
  })

  it('exposes the itemActionCount property getter/setter through sap.m.List', () => {
    const wrapper = mount(Ui5List, { props: { itemActionCount: 1 } })
    const api = wrapper.vm as unknown as Ui5ListPublicApi

    expect(api.getItemActionCount()).toBe(1)
    expect(api.setItemActionCount(3).getItemActionCount()).toBe(3)
    expect(wrapper.emitted('update:itemActionCount')?.at(-1)).toEqual([3])
    expect(() => api.setItemActionCount(1.5)).toThrow('itemActionCount must be an integer.')
    expect(api.getItemActionCount()).toBe(3)
    expect(Number.isNaN(api.setItemActionCount(Number.NaN).getItemActionCount())).toBe(true)
    expect(api.setItemActionCount(null as unknown as number).getItemActionCount()).toBe(-1)
    expect(wrapper.emitted('update:itemActionCount')?.at(-1)).toEqual([-1])
    wrapper.unmount()
  })

  it('reserves an action slot for Navigation actions in MDC action mode', async () => {
    const wrapper = mount(Ui5ListBase, {
      props: { id: 'navigation-action-count-list', itemActionCount: 2 },
      slots: {
        itemControls: () => h(Ui5StandardListItem, { id: 'navigation-action-count-row', title: 'Task' }, {
          actions: () => [
            h(Ui5ListItemAction, { id: 'navigation-action-count-nav', type: 'Navigation' }),
            h(Ui5ListItemAction, { id: 'navigation-action-count-edit', text: 'Edit' }),
            h(Ui5ListItemAction, { id: 'navigation-action-count-archive', text: 'Archive' }),
          ],
        }),
      },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    await nextTick()
    expect(wrapper.find('#navigation-action-count-row-overflow').exists()).toBe(false)
    api.bUseActionsForNavigation = true
    await nextTick()
    expect(api.getItemActionCount()).toBe(2)
    expect(wrapper.find('#navigation-action-count-row-overflow').exists()).toBe(true)
    wrapper.unmount()
  })

  it('exposes noDataText getter/setter and busy-aware lookup through sap.m.List', async () => {
    const wrapper = mount(Ui5List, { props: { id: 'no-data-list' } })
    const api = wrapper.vm as unknown as Ui5ListPublicApi

    expect(api.getNoDataText()).toBe('No data')
    expect(api.setNoDataText('Nothing to show').getNoDataText()).toBe('Nothing to show')
    expect(wrapper.emitted('update:noDataText')).toEqual([['Nothing to show']])
    await nextTick()
    expect(wrapper.get('#no-data-list-nodata .sapMListNoDataText').text()).toBe('Nothing to show')
    expect(api.setNoDataText(null).getNoDataText()).toBe('No data')
    await nextTick()
    expect(wrapper.get('#no-data-list-nodata .sapMListNoDataText').text()).toBe('No data')
    expect(api.setNoDataText(42 as never).getNoDataText()).toBe('42')
    expect(wrapper.emitted('update:noDataText')?.at(-1)).toEqual(['42'])
    expect(api.setProperty('noDataText', false).getNoDataText()).toBe('false')
    expect(wrapper.emitted('update:noDataText')?.at(-1)).toEqual(['false'])
    wrapper.unmount()

    const busyWrapper = mount(Ui5List, { props: { id: 'busy-no-data-list', busy: true } })
    const busyApi = busyWrapper.vm as unknown as Ui5ListPublicApi
    expect(busyApi.getNoDataText(true)).toBe('')
    busyWrapper.unmount()

    const previousLanguage = document.documentElement.lang
    document.documentElement.lang = 'ca'
    const localizedWrapper = mount(Ui5List, { props: { id: 'localized-no-data-list' } })
    expect((localizedWrapper.vm as unknown as Ui5ListPublicApi).getNoDataText()).toBe('No hi ha dades')
    localizedWrapper.unmount()
    document.documentElement.lang = previousLanguage
  })

  it('exposes the noData aggregation as text or a Vue control through sap.m.List', async () => {
    const wrapper = mount(Ui5List, { props: { id: 'no-data-aggregation-list' } })
    const api = wrapper.vm as unknown as Ui5ListPublicApi
    const control = h('strong', { class: 'test-no-data-control' }, 'No matching rows')

    expect(api.getNoData()).toBeNull()
    expect(api.setNoData(control).getNoData()).toBe(control)
    api.setNoData(control)
    expect(wrapper.emitted('update:noData')).toEqual([[control]])
    await nextTick()
    expect(wrapper.get('#no-data-aggregation-list-nodata .test-no-data-control').text()).toBe('No matching rows')

    expect(api.setNoData('Nothing matched').getNoData()).toBe('Nothing matched')
    api.setNoData('Nothing matched')
    expect(wrapper.emitted('update:noData')).toEqual([[control], ['Nothing matched']])
    await nextTick()
    expect(wrapper.get('#no-data-aggregation-list-nodata .sapMListNoDataText').text()).toBe('Nothing matched')

    expect(api.destroyNoData().getNoData()).toBeNull()
    await nextTick()
    expect(wrapper.get('#no-data-aggregation-list-nodata .sapMListNoDataText').text()).toBe('No data')
    wrapper.unmount()

    const propControl = h('em', { class: 'test-no-data-prop' }, 'Provided empty state')
    const propHost = defineComponent({
      props: ['noData'],
      setup(props) {
        return () => h(Ui5List, { id: 'no-data-prop-list', noData: props.noData })
      },
    })
    const propWrapper = mount(propHost, { props: { noData: propControl } })
    const propApi = propWrapper.findComponent(Ui5List).vm as unknown as Ui5ListPublicApi
    expect(propApi.getNoData()).toBe(propControl)
    expect(propWrapper.get('#no-data-prop-list-nodata .test-no-data-prop').text()).toBe('Provided empty state')
    await propWrapper.setProps({ noData: 'Updated from Vue' })
    expect(propApi.getNoData()).toBe('Updated from Vue')
    expect(propWrapper.get('#no-data-prop-list-nodata .sapMListNoDataText').text()).toBe('Updated from Vue')
    propWrapper.unmount()
  })

  it('exposes headerToolbar and infoToolbar aggregations and updates sticky rendering', async () => {
    const wrapper = mount(Ui5List, {
      props: { id: 'toolbar-aggregations-list', headerText: 'Fallback heading', sticky: ['HeaderToolbar', 'InfoToolbar'] },
    })
    const api = wrapper.vm as unknown as Ui5ListPublicApi
    const headerToolbar = h(Ui5Toolbar, { class: 'test-header-toolbar' }, { default: () => 'Header actions' })
    const infoToolbar = h('div', { class: 'test-info-toolbar' }, 'Information')

    expect(api.getHeaderToolbar()).toBeNull()
    expect(api.getInfoToolbar()).toBeNull()
    expect(wrapper.get('#toolbar-aggregations-list-header').text()).toBe('Fallback heading')
    expect(wrapper.find('.sapMListInfoTBarContainer').exists()).toBe(false)
    expect(wrapper.get('#toolbar-aggregations-list').classes()).toContain('sapMSticky1')

    expect(api.setHeaderToolbar(headerToolbar).getHeaderToolbar()).toBe(headerToolbar)
    expect(api.setInfoToolbar(infoToolbar).getInfoToolbar()).toBe(infoToolbar)
    expect(wrapper.emitted('update:headerToolbar')).toEqual([[headerToolbar]])
    expect(wrapper.emitted('update:infoToolbar')).toEqual([[infoToolbar]])
    await nextTick()
    // ListBaseRenderer: the toolbar itself gets the Transparent design and the list header classes.
    const renderedHeaderToolbar = wrapper.get('#toolbar-aggregations-list > .test-header-toolbar')
    expect(renderedHeaderToolbar.text()).toBe('Header actions')
    expect(renderedHeaderToolbar.classes()).toEqual(expect.arrayContaining(['sapMListHdr', 'sapMListHdrTBar', 'sapMTBHeader-CTX', 'sapMTB-Transparent-CTX']))
    expect(wrapper.get('#toolbar-aggregations-list .sapMListInfoTBarContainer .test-info-toolbar').text()).toBe('Information')
    expect(wrapper.get('#toolbar-aggregations-list').classes()).toContain('sapMSticky3')
    expect(wrapper.find('#toolbar-aggregations-list-header').exists()).toBe(false)

    expect(api.destroyHeaderToolbar().getHeaderToolbar()).toBeNull()
    await nextTick()
    expect(wrapper.get('#toolbar-aggregations-list-header').text()).toBe('Fallback heading')
    expect(wrapper.get('#toolbar-aggregations-list').classes()).toContain('sapMSticky3')
    expect(api.destroyInfoToolbar().getInfoToolbar()).toBeNull()
    await nextTick()
    expect(wrapper.find('.sapMListInfoTBarContainer').exists()).toBe(false)
    expect(wrapper.get('#toolbar-aggregations-list').classes()).toContain('sapMSticky1')
    wrapper.unmount()
  })

  it('uses a header toolbar title as the ListBase accessible name', async () => {
    const toolbar = h(Ui5Toolbar, { id: 'accessible-toolbar' }, {
      default: () => [h(Ui5Title, { id: 'accessible-toolbar-title', text: 'Task list' })],
    })
    const wrapper = mount(Ui5ListBase, {
      props: { id: 'accessible-toolbar-list', headerToolbar: toolbar },
    })
    await nextTick()

    expect((wrapper.getComponent(Ui5Toolbar).vm as unknown as { getTitleId: () => string }).getTitleId()).toBe('accessible-toolbar-title')
    expect(wrapper.get('#accessible-toolbar-list-listUl').attributes('aria-labelledby')).toBe('accessible-toolbar-title')
    wrapper.unmount()
  })

  it('uses the changed growing threshold for the next requested page', async () => {
    const model = new JsonModel({ items: [{ id: 'one' }, { id: 'two' }, { id: 'three' }] })
    const createdControls: Array<{ id: string }> = []
    const wrapper = mount(Ui5List, {
      props: {
        id: 'growing-api-list',
        growing: true,
        growingThreshold: 1,
      },
    })
    const api = wrapper.vm as unknown as Ui5ListPublicApi
    api.setModel(model).bindItems({
      path: '/items',
      factory: (id) => {
        const control = { id }
        createdControls.push(control)
        return control
      },
    })
    await vi.waitFor(() => expect(api.getItems()).toHaveLength(1))
    const firstControl = dataItem(api.getItems()[0])?.control

    expect(api.getGrowing()).toBe(true)
    expect(api.getGrowingThreshold()).toBe(1)
    expect(wrapper.findAll('[data-list-index]')).toHaveLength(1)
    expect(api.setGrowingThreshold(2).getGrowingThreshold()).toBe(2)
    await nextTick()
    expect(wrapper.findAll('[data-list-index]')).toHaveLength(1)
    expect(wrapper.emitted('update:growingThreshold')).toEqual([[2]])
    api.requestItems()
    await nextTick()
    expect(wrapper.findAll('[data-list-index]')).toHaveLength(3)
    expect(createdControls).toHaveLength(3)
    expect(dataItem(api.getItems()[0])?.control).toBe(firstControl)
    expect(api.setGrowing(false).getGrowing()).toBe(false)
    await nextTick()
    expect(wrapper.findAll('[data-list-index]')).toHaveLength(3)
    expect(wrapper.emitted('update:growing')).toEqual([[false]])
    expect(() => api.setGrowingThreshold(1.5)).toThrow('growingThreshold must be an integer.')
    expect(Number.isNaN(api.setGrowingThreshold(Number.NaN).getGrowingThreshold())).toBe(true)
    expect(api.setGrowingThreshold(null).getGrowingThreshold()).toBe(20)
    expect(wrapper.emitted('update:growingThreshold')?.at(-1)).toEqual([20])
    wrapper.unmount()
  })

  it('does not paginate manually supplied rows when growing is enabled', () => {
    const wrapper = mount(Ui5List, {
      props: { growing: true, growingThreshold: 1, items: [{ id: 'first' }, { id: 'second' }] },
    })
    const api = wrapper.vm as unknown as Ui5ListPublicApi

    expect(wrapper.findAll('[data-list-index]')).toHaveLength(2)
    expect(api.getGrowingInfo()).toEqual({ actual: 2, total: 2 })
    expect(wrapper.find('.sapMGrowingList').exists()).toBe(false)
    api.requestItems()
    expect(wrapper.findAll('[data-list-index]')).toHaveLength(2)
    wrapper.unmount()
  })

  it('exposes growing scroll and direction APIs and renders the trigger at the configured end', async () => {
    const model = new JsonModel({ items: [{ id: 'one' }, { id: 'two' }] })
    const wrapper = mount(Ui5List, {
      props: {
        id: 'growing-direction-api',
        growing: true,
        growingThreshold: 1,
      },
    })
    const api = wrapper.vm as unknown as Ui5ListPublicApi
    api.setModel(model).bindItems({ path: '/items', template: {} })
    await vi.waitFor(() => expect(api.getItems()).toHaveLength(1))

    expect(api.getGrowingScrollToLoad()).toBe(false)
    expect(api.getGrowingDirection()).toBe('Downwards')
    expect(api.setGrowingScrollToLoad(true).getGrowingScrollToLoad()).toBe(true)
    expect(api.setGrowingDirection('Upwards').getGrowingDirection()).toBe('Upwards')
    await nextTick()

    const trigger = wrapper.get('.sapMGrowingList').element
    const list = wrapper.get('#growing-direction-api-listUl').element
    expect(Array.from(trigger.parentElement!.children).indexOf(trigger)).toBeLessThan(Array.from(trigger.parentElement!.children).indexOf(list))
    expect(wrapper.emitted('update:growingScrollToLoad')).toEqual([[true]])
    expect(wrapper.emitted('update:growingDirection')).toEqual([['Upwards']])
    expect(() => api.setGrowingScrollToLoad('true' as never)).toThrow('growingScrollToLoad must be a boolean.')
    expect(() => api.setGrowingDirection('Sideways' as never)).toThrow('Invalid sap.m.ListGrowingDirection: Sideways')
    wrapper.unmount()
  })

  it('exposes inset and width property APIs through sap.m.List', async () => {
    const wrapper = mount(Ui5List, { props: { id: 'list-dimension-api' } })
    const api = wrapper.vm as unknown as Ui5ListPublicApi

    expect(api.getInset()).toBe(false)
    expect(api.getWidth()).toBe('100%')
    expect(api.setInset(true).setWidth('32rem').getWidth()).toBe('32rem')
    await nextTick()
    expect(wrapper.get('#list-dimension-api').classes()).toContain('sapMListInsetBG')
    expect((wrapper.get('#list-dimension-api').element as HTMLElement).style.width).toBe('32rem')
    expect(wrapper.emitted('update:inset')).toEqual([[true]])
    expect(wrapper.emitted('update:width')).toEqual([['32rem']])
    expect(() => api.setInset('true' as never)).toThrow('inset must be a boolean.')
    expect(api.setWidth(null as never).getWidth()).toBe('100%')
    expect(wrapper.emitted('update:width')).toEqual([['32rem'], ['100%']])

    wrapper.unmount()

    const propHost = defineComponent({
      props: ['inset', 'width'],
      setup(props) {
        return () => h(Ui5List, { id: 'list-dimension-props', inset: props.inset as boolean, width: props.width as string })
      },
    })
    const propWrapper = mount(propHost, { props: { inset: true, width: '32rem' } })
    const propApi = propWrapper.findComponent(Ui5List).vm as unknown as Ui5ListPublicApi
    await propWrapper.setProps({ inset: false, width: '40rem' })
    expect(propApi.getInset()).toBe(false)
    expect(propApi.getWidth()).toBe('40rem')
    expect(propWrapper.get('#list-dimension-props').classes()).not.toContain('sapMListInsetBG')
    expect((propWrapper.get('#list-dimension-props').element as HTMLElement).style.width).toBe('40rem')
    propWrapper.unmount()
  })

  it('exposes headerText and footerText property APIs through sap.m.List', async () => {
    const wrapper = mount(Ui5List, { props: { id: 'list-header-footer-api', headerText: 'Orders', headerLevel: 'H4', footerText: 'End of list' } })
    const api = wrapper.vm as unknown as Ui5ListPublicApi

    expect(api.getHeaderText()).toBe('Orders')
    expect(api.getHeaderLevel()).toBe('H4')
    expect(api.getHeaderDesign()).toBe('Standard')
    expect(api.getFooterText()).toBe('End of list')
    expect(wrapper.get('#list-header-footer-api-header').attributes('role')).toBe('heading')
    expect(wrapper.get('#list-header-footer-api-header').attributes('aria-level')).toBe('4')
    expect(wrapper.get('#list-header-footer-api-listUl').attributes('aria-describedby')).toBe('list-header-footer-api-footer ui5-list-role-description')
    expect(api.setHeaderText('Open orders').setHeaderLevel('H2').setHeaderDesign('Plain').setFooterText('Summary').getHeaderText()).toBe('Open orders')
    await nextTick()
    expect(wrapper.get('#list-header-footer-api-header').text()).toBe('Open orders')
    expect(wrapper.get('#list-header-footer-api-header').attributes('aria-level')).toBe('2')
    expect(wrapper.get('#list-header-footer-api-header').classes()).toContain('sapMListHdrText')
    expect(wrapper.get('#list-header-footer-api .sapMListFtr').text()).toBe('Summary')
    expect(wrapper.emitted('update:headerText')).toEqual([['Open orders']])
    expect(wrapper.emitted('update:headerLevel')).toEqual([['H2']])
    expect(wrapper.emitted('update:headerDesign')).toEqual([['Plain']])
    expect(wrapper.emitted('update:footerText')).toEqual([['Summary']])

    api.setHeaderText(null).setHeaderLevel(null as never).setFooterText(null)
    await nextTick()
    expect(api.getHeaderText()).toBe('')
    expect(api.getHeaderLevel()).toBe('Auto')
    expect(api.getFooterText()).toBe('')
    expect(wrapper.find('#list-header-footer-api-header').exists()).toBe(false)
    expect(wrapper.find('#list-header-footer-api .sapMListFtr').exists()).toBe(false)
    expect(wrapper.get('#list-header-footer-api-listUl').attributes('aria-describedby')).toBe('ui5-list-role-description')
    expect(api.setHeaderText(5 as never).getHeaderText()).toBe('5')
    expect(wrapper.emitted('update:headerText')?.at(-1)).toEqual(['5'])
    expect(() => api.setHeaderLevel('H7' as never)).toThrow('Invalid sap.ui.core.TitleLevel: H7')
    expect(() => api.setHeaderDesign('Fancy' as never)).toThrow('Invalid sap.m.ListHeaderDesign: Fancy')
    expect(api.setFooterText(false as never).getFooterText()).toBe('false')
    expect(wrapper.emitted('update:footerText')?.at(-1)).toEqual(['false'])
    wrapper.unmount()
  })

  it('exposes growing trigger text, unread, no-data and separator property APIs', async () => {
    const model = new JsonModel({ items: [{ id: 'one', title: 'One', unread: true }, { id: 'two', title: 'Two' }] })
    const wrapper = mount(Ui5List, {
      props: {
        id: 'list-property-apis',
        growing: true,
        growingThreshold: 1,
      },
    })
    const api = wrapper.vm as unknown as Ui5ListPublicApi
    api.setModel(model).bindItems({ path: '/items', template: {} })
    await vi.waitFor(() => expect(api.getItems()).toHaveLength(1))

    expect(api.getGrowingTriggerText()).toBe('')
    expect(api.setGrowingTriggerText('Load remaining').getGrowingTriggerText()).toBe('Load remaining')
    await nextTick()
    expect(wrapper.get('.sapMGrowingListTriggerText').text()).toBe('Load remaining')
    expect(api.setGrowingTriggerText('').getGrowingTriggerText()).toBe('')
    await nextTick()
    // GrowingEnablement#_getTrigger falls back to LOAD_MORE_DATA for an empty text
    expect(wrapper.get('.sapMGrowingListTriggerText').text()).toBe('More')
    expect(wrapper.emitted('update:growingTriggerText')).toEqual([['Load remaining'], ['']])
    expect(api.setGrowingTriggerText(12 as never).getGrowingTriggerText()).toBe('12')
    expect(wrapper.emitted('update:growingTriggerText')?.at(-1)).toEqual(['12'])
    expect(api.getShowUnread()).toBe(false)
    expect(api.setShowUnread(true).getShowUnread()).toBe(true)
    await nextTick()
    expect(wrapper.get('[data-list-index="0"]').classes()).toContain('sapMLIBUnread')
    expect(wrapper.find('[data-list-index="0"] .sapMLIBUnreadIndicator').exists()).toBe(true)
    expect(wrapper.emitted('update:showUnread')).toEqual([[true]])
    expect(api.getShowSeparators()).toBe('All')
    expect(api.setShowSeparators('None').getShowSeparators()).toBe('None')
    await nextTick()
    expect(wrapper.get('#list-property-apis-listUl').classes()).toContain('sapMListShowSeparatorsNone')
    expect(wrapper.emitted('update:showSeparators')).toEqual([['None']])
    expect(() => api.setShowSeparators('Invalid' as never)).toThrow('Invalid sap.m.ListSeparators: Invalid')
    expect(api.setShowSeparators(null as never).getShowSeparators()).toBe('All')
    wrapper.unmount()

    const emptyWrapper = mount(Ui5List, { props: { id: 'list-no-data-property' } })
    const emptyApi = emptyWrapper.vm as unknown as Ui5ListPublicApi
    expect(emptyApi.getShowNoData()).toBe(true)
    expect(emptyApi.setShowNoData(false).getShowNoData()).toBe(false)
    await nextTick()
    expect(emptyWrapper.find('#list-no-data-property-nodata').exists()).toBe(false)
    expect(emptyApi.setShowNoData(true).getShowNoData()).toBe(true)
    await nextTick()
    expect(emptyWrapper.find('#list-no-data-property-nodata').exists()).toBe(true)
    expect(emptyWrapper.emitted('update:showNoData')).toEqual([[false], [true]])
    emptyWrapper.unmount()
  })

  it('exposes enableBusyIndicator and hides the indicator without clearing busy state', async () => {
    vi.useFakeTimers()
    const wrapper = mount(Ui5List, { props: { id: 'list-busy-indicator-api', busy: true } })
    const api = wrapper.vm as unknown as Ui5ListPublicApi

    try {
      expect(api.getEnableBusyIndicator()).toBe(true)
      expect(api.getBusyIndicatorDelay()).toBe(1000)
      expect(api.getBusy()).toBe(true)
      expect(api.isBusy()).toBe(true)
      expect(wrapper.find('.sapUiBlockLayer').exists()).toBe(false)
      await vi.advanceTimersByTimeAsync(999)
      expect(wrapper.find('.sapUiBlockLayer').exists()).toBe(false)
      await vi.advanceTimersByTimeAsync(1)
      expect(wrapper.find('.sapUiBlockLayer').exists()).toBe(true)

      expect(() => api.setBusy('true' as never)).not.toThrow()
      expect(api.getBusy()).toBe(true)
      expect(api.setEnableBusyIndicator(false).getEnableBusyIndicator()).toBe(false)
      await nextTick()
      expect(wrapper.find('.sapUiBlockLayer').exists()).toBe(false)
      expect(wrapper.get('#list-busy-indicator-api').attributes('aria-busy')).toBe('true')
      expect(wrapper.emitted('update:enableBusyIndicator')).toEqual([[false]])
      expect(() => api.setEnableBusyIndicator('false' as never)).toThrow('enableBusyIndicator must be a boolean.')
      api.setEnableBusyIndicator(null as never)
      expect(api.getEnableBusyIndicator()).toBe(true)
      expect(wrapper.emitted('update:enableBusyIndicator')).toEqual([[false], [true]])

      api.setBusy(false)
      await nextTick()
      expect(api.getBusy()).toBe(false)
      expect(() => api.setBusy('true' as never)).toThrow('busy must be a boolean.')
      expect(api.getBusy()).toBe(false)
      expect(wrapper.get('#list-busy-indicator-api').attributes('aria-busy')).toBe('false')
      expect(wrapper.emitted('update:busy')).toEqual([[false]])
      api.setEnableBusyIndicator(true).setBusyIndicatorDelay(0).setBusy(true)
      await nextTick()
      expect(api.getBusyIndicatorDelay()).toBe(0)
      expect(wrapper.find('.sapUiBlockLayer').exists()).toBe(true)
      expect(wrapper.emitted('update:busyIndicatorDelay')).toEqual([[0]])
      expect(() => api.setBusyIndicatorDelay(1.5)).toThrow('busyIndicatorDelay must be an integer.')
      expect(api.getBusyIndicatorDelay()).toBe(0)
      expect(Number.isNaN(api.setBusyIndicatorDelay(Number.NaN).getBusyIndicatorDelay())).toBe(true)
      api.setBusyIndicatorDelay(null as unknown as number)
      expect(api.getBusyIndicatorDelay()).toBe(1000)
      expect(wrapper.emitted('update:busyIndicatorDelay')?.at(-1)).toEqual([1000])
      expect(api.getBusyIndicatorSize()).toBe('Medium')
      api.setBusyIndicatorSize('Small')
      await nextTick()
      expect(wrapper.find('.sapUiLocalBusyIndicatorAnimSmall').exists()).toBe(true)
      expect(wrapper.emitted('update:busyIndicatorSize')).toEqual([['Small']])
      expect(() => api.setBusyIndicatorSize('Invalid' as never)).toThrow('Invalid sap.ui.core.BusyIndicatorSize: Invalid')
      expect(api.setBusy(null as never).getBusy()).toBe(false)
    }
    finally {
      wrapper.unmount()
      vi.useRealTimers()
    }
  })

  it('positions the delayed busy indicator against its scrollable busy section', async () => {
    vi.useFakeTimers()
    let callback: IntersectionObserverCallback | undefined
    let options: IntersectionObserverInit | undefined
    let observed: Element | undefined
    class MockIntersectionObserver {
      constructor(nextCallback: IntersectionObserverCallback, nextOptions?: IntersectionObserverInit) {
        callback = nextCallback
        options = nextOptions
      }

      observe(target: Element) { observed = target }
      disconnect() {}
      unobserve() {}
      takeRecords() { return [] }
    }
    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver)
    const scrollContainer = document.createElement('div')
    scrollContainer.style.overflowY = 'auto'
    scrollContainer.style.height = '100px'
    document.body.append(scrollContainer)
    const wrapper = mount(Ui5List, {
      attachTo: scrollContainer,
      props: { id: 'list-busy-section-scroll', busyIndicatorDelay: 0 },
    })
    const api = wrapper.vm as unknown as Ui5ListPublicApi
    const busySection = document.createElement('div')
    busySection.id = 'list-busy-section-scroll-items'
    wrapper.element.append(busySection)

    try {
      api.setBusy(true, 'items')
      await nextTick()
      await nextTick()
      expect(options?.root).toBe(scrollContainer)
      expect(observed).toBe(busySection)

      callback?.([{
        intersectionRatio: 0.5,
        intersectionRect: { height: 50 },
        rootBounds: { height: 100 },
        boundingClientRect: { top: -10 },
      } as IntersectionObserverEntry], {} as IntersectionObserver)
      const animation = wrapper.get('.sapUiLocalBusyIndicatorAnimation').element as HTMLElement
      expect(animation.style.top).toBe('75%')

      api.setBusy(false)
      expect(animation.style.top).toBe('')
    }
    finally {
      wrapper.unmount()
      scrollContainer.remove()
      vi.unstubAllGlobals()
      vi.useRealTimers()
    }
  })

  it('exposes includeItemInSelection behavior and the modeAnimationOn property API', async () => {
    const wrapper = mount(Ui5List, {
      props: { id: 'list-selection-property-api', mode: 'SingleSelectLeft', items: [{ id: 'selectable', title: 'Selectable' }] },
    })
    const api = wrapper.vm as unknown as Ui5ListPublicApi
    const row = wrapper.get('[data-list-index="0"]')

    expect(api.getIncludeItemInSelection()).toBe(false)
    await row.trigger('click')
    expect(api.getSelectedItems()).toHaveLength(0)
    api.setIncludeItemInSelection(true)
    await row.trigger('click')
    expect(api.getSelectedItems().map(itemId)).toEqual(['selectable'])
    expect(wrapper.emitted('update:includeItemInSelection')).toEqual([[true]])
    api.setIncludeItemInSelection(true)
    expect(wrapper.emitted('update:includeItemInSelection')).toHaveLength(1)
    expect(() => api.setIncludeItemInSelection(1 as never)).toThrow('includeItemInSelection must be a boolean.')

    expect(api.getModeAnimationOn()).toBe(true)
    expect(api.setModeAnimationOn(false).getModeAnimationOn()).toBe(false)
    expect(wrapper.emitted('update:modeAnimationOn')).toEqual([[false]])
    api.setModeAnimationOn(false)
    expect(wrapper.emitted('update:modeAnimationOn')).toHaveLength(1)
    expect(() => api.setModeAnimationOn(0 as never)).toThrow('modeAnimationOn must be a boolean.')
    wrapper.unmount()
  })

  it('exposes inherited visible APIs and switches between the list and invisible placeholder', async () => {
    const wrapper = mount(Ui5List, { props: { id: 'list-visible-api' } })
    const api = wrapper.vm as unknown as Ui5ListPublicApi

    expect(api.getVisible()).toBe(true)
    expect(wrapper.find('#list-visible-api').exists()).toBe(true)
    expect(api.setVisible(false).getVisible()).toBe(false)
    await nextTick()
    expect(wrapper.find('#list-visible-api').exists()).toBe(false)
    expect(wrapper.find('#sap-ui-invisible-list-visible-api').classes()).toContain('sapUiHiddenPlaceholder')
    expect(wrapper.emitted('update:visible')).toEqual([[false]])
    expect(() => api.setVisible(1 as never)).toThrow('visible must be a boolean.')

    api.setVisible(true)
    await nextTick()
    expect(wrapper.find('#list-visible-api').exists()).toBe(true)
    expect(wrapper.emitted('update:visible')).toEqual([[false], [true]])
    wrapper.unmount()
  })

  it('matches the deprecated Control blocked property without announcing unsupported accessibility state', async () => {
    const wrapper = mount(Ui5List, { props: { id: 'list-blocked-api' } })
    const api = wrapper.vm as unknown as Ui5ListPublicApi

    expect(api.getBlocked()).toBe(false)
    expect(api.setBlocked(true).getBlocked()).toBe(true)
    await nextTick()
    expect(wrapper.find('.sapUiBlockLayer').exists()).toBe(true)
    expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(false)
    expect(wrapper.get('#list-blocked-api').attributes('aria-disabled')).toBe('false')
    expect(wrapper.emitted('update:blocked')).toEqual([[true]])
    expect(() => api.setBlocked('true' as never)).toThrow('blocked must be a boolean.')

    api.setBlocked(false)
    await nextTick()
    expect(wrapper.find('.sapUiBlockLayer').exists()).toBe(false)
    expect(wrapper.emitted('update:blocked')).toEqual([[true], [false]])
    wrapper.unmount()
  })

  it('exposes the inherited tooltip aggregation and string/text accessors', async () => {
    const wrapper = mount(Ui5List, { props: { id: 'list-tooltip-api' } })
    const api = wrapper.vm as unknown as Ui5ListPublicApi
    const tooltipControl = { getText: () => 'Control tooltip' }

    expect(api.getTooltip()).toBeNull()
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(api.getTooltip_Text()).toBeNull()
    api.setTooltip('List tooltip')
    api.setTooltip('List tooltip')
    await nextTick()
    expect(api.getTooltip_AsString()).toBe('List tooltip')
    expect(api.getTooltip_Text()).toBe('List tooltip')
    expect(wrapper.get('#list-tooltip-api').attributes('title')).toBe('List tooltip')
    api.setTooltip(tooltipControl)
    api.setTooltip(tooltipControl)
    await nextTick()
    expect(api.getTooltip()).toBe(tooltipControl)
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(api.getTooltip_Text()).toBe('Control tooltip')
    expect(wrapper.get('#list-tooltip-api').attributes('title')).toBeUndefined()
    expect(api.destroyTooltip().getTooltip()).toBeNull()
    api.setTooltip(null)
    expect(wrapper.emitted('update:tooltip')).toEqual([['List tooltip'], [tooltipControl], [null]])
    wrapper.unmount()
  })

  it('supports inherited style-class mutation without removing SAP renderer classes', async () => {
    const wrapper = mount(Ui5List, { props: { id: 'list-style-class-api' } })
    const api = wrapper.vm as unknown as Ui5ListPublicApi

    api.addStyleClass('custom-list custom-density')
    expect(api.hasStyleClass('custom-list')).toBe(true)
    expect(api.hasStyleClass('custom-list custom-density')).toBe(true)
    await nextTick()
    expect(wrapper.get('#list-style-class-api').classes()).toContain('sapMList')
    expect(wrapper.get('#list-style-class-api').classes()).toContain('custom-list')

    api.toggleStyleClass('custom-density', false).toggleStyleClass('custom-active')
    await nextTick()
    expect(api.hasStyleClass('custom-density')).toBe(false)
    expect(api.hasStyleClass('custom-active')).toBe(true)
    api.removeStyleClass('custom-list custom-active')
    await nextTick()
    expect(api.hasStyleClass('custom-list')).toBe(false)
    expect(wrapper.get('#list-style-class-api').classes()).toContain('sapMList')
    wrapper.unmount()
  })

  it('forwards inherited model and binding context APIs through sap.m.List', () => {
    const model = { kind: 'JSON model' }
    const context = { getPath: () => '/WorkItems' }
    const wrapper = mount(defineComponent({
      setup() {
        provideUi5Models({ work: model }).setBindingContext(context, 'work')
        return () => h(Ui5List, { id: 'list-inherited-model-api' })
      },
    }))
    const api = wrapper.findComponent(Ui5List).vm as unknown as Ui5ListPublicApi

    expect(api.getModel('work')).toBe(model)
    expect(api.hasModel('work')).toBe(true)
    expect(api.getBindingContextPath('work')).toBe('/WorkItems')
    wrapper.unmount()
  })

  it('uses the first tabbable item control when keyboardMode is Edit', () => {
    const wrapper = mount(Ui5ListBase, {
      attachTo: document.body,
      props: { id: 'edit-keyboard-list', items: [{ id: 'first' }, { id: 'second' }] },
      slots: {
        item: ({ item }: { item: { id: string } }) => h('button', { class: `control-${item.id}` }, item.id),
      },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    const list = wrapper.get('#edit-keyboard-list-listUl').element as HTMLElement

    expect(api.getKeyboardMode()).toBe('Navigation')
    expect(api.setKeyboardMode('Edit').getKeyboardMode()).toBe('Edit')
    list.focus()

    expect(document.activeElement).toBe(wrapper.get('.control-first').element)
    expect(wrapper.emitted('update:keyboardMode')).toEqual([['Edit']])
    expect(() => api.setKeyboardMode('Advanced' as never)).toThrow('Invalid sap.m.ListKeyboardMode: Advanced')
    wrapper.unmount()
  })

  it('uses the last tabbable item control for reverse entry in formsMode', () => {
    const host = document.createElement('div')
    const before = document.createElement('button')
    const after = document.createElement('button')
    document.body.append(host)
    host.append(before)
    const wrapper = mount(Ui5ListBase, {
      attachTo: host,
      props: { id: 'forms-keyboard-list', items: [{ id: 'first' }, { id: 'last' }] },
      slots: {
        item: ({ item }: { item: { id: string } }) => h('button', { class: `control-${item.id}` }, item.id),
      },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    expect(api.setKeyboardMode('Edit').setFormsMode(true).getFormsMode()).toBe(true)
    host.append(after)
    const list = wrapper.get('#forms-keyboard-list-listUl').element as HTMLElement

    before.focus()
    list.focus()
    expect(document.activeElement).toBe(wrapper.get('.control-first').element)
    after.focus()
    list.focus()
    expect(document.activeElement).toBe(wrapper.get('.control-last').element)
    expect(wrapper.emitted('update:formsMode')).toEqual([[true]])
    expect(() => api.setFormsMode('yes' as never)).toThrow('formsMode must be a boolean.')

    wrapper.unmount()
    host.remove()
  })

  it('moves between tabbable controls in Edit mode using OpenUI5 row and textarea behavior', () => {
    const wrapper = mount(Ui5ListBase, {
      attachTo: document.body,
      props: {
        id: 'edit-keyboard-navigation-list',
        keyboardMode: 'Edit',
        items: [{ id: 'first' }, { id: 'second' }, { id: 'short' }, { id: 'empty' }, { id: 'textarea' }],
      },
      slots: {
        item: ({ item }: { item: { id: string } }) => item.id === 'empty'
          ? h('span', 'No tabbable controls')
          : item.id === 'textarea'
            ? h('textarea', { class: 'control-textarea' })
            : h('div', [
                h('input', { class: `control-${item.id}-first` }),
                ...(item.id === 'short' ? [] : [h('input', { class: `control-${item.id}-second` })]),
              ]),
      },
    })
    const firstRowSecondControl = wrapper.get('.control-first-second').element as HTMLInputElement
    const secondRowSecondControl = wrapper.get('.control-second-second').element as HTMLInputElement
    const shortRowControl = wrapper.get('.control-short-first').element as HTMLInputElement
    const textarea = wrapper.get('.control-textarea').element as HTMLTextAreaElement
    const emptyRow = wrapper.get('[data-list-index="3"]').element as HTMLElement
    const lastRow = wrapper.get('[data-list-index="4"]').element as HTMLElement
    const groupHeader = document.createElement('li')
    groupHeader.className = 'sapMLIB sapMLIBFocusable sapMGHLI'
    wrapper.get('[data-list-index="0"]').element.after(groupHeader)

    firstRowSecondControl.value = 'select on focus'
    firstRowSecondControl.focus()
    const moveToMatchingControl = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })
    firstRowSecondControl.dispatchEvent(moveToMatchingControl)
    expect(document.activeElement).toBe(secondRowSecondControl)
    expect(moveToMatchingControl.defaultPrevented).toBe(true)
    expect(secondRowSecondControl.selectionStart).toBe(0)
    expect(secondRowSecondControl.selectionEnd).toBe(secondRowSecondControl.value.length)

    firstRowSecondControl.focus()
    const keepHandledArrowInChild = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })
    keepHandledArrowInChild.preventDefault()
    firstRowSecondControl.dispatchEvent(keepHandledArrowInChild)
    expect(document.activeElement).toBe(firstRowSecondControl)

    const moveToLastAvailableControl = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })
    secondRowSecondControl.dispatchEvent(moveToLastAvailableControl)
    expect(document.activeElement).toBe(shortRowControl)
    expect(moveToLastAvailableControl.defaultPrevented).toBe(true)

    textarea.focus()
    const keepTextareaArrowNative = new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true })
    textarea.dispatchEvent(keepTextareaArrowNative)
    expect(document.activeElement).toBe(textarea)
    expect(keepTextareaArrowNative.defaultPrevented).toBe(false)

    shortRowControl.focus()
    const focusRowWithoutControls = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })
    shortRowControl.dispatchEvent(focusRowWithoutControls)
    expect(document.activeElement).toBe(emptyRow)
    expect(focusRowWithoutControls.defaultPrevented).toBe(true)

    lastRow.focus()
    const preserveBoundaryDefault = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })
    lastRow.dispatchEvent(preserveBoundaryDefault)
    expect(document.activeElement).toBe(lastRow)
    expect(preserveBoundaryDefault.defaultPrevented).toBe(false)
    wrapper.unmount()
  })

  it('inherits named models and binding contexts for list data consumers', () => {
    const model = { kind: 'OData V4' }
    const context = { getPath: () => '/Tasks' }
    const wrapper = mount(defineComponent({
      setup() {
        provideUi5Models({ task: model }).setBindingContext(context, 'task')
        return () => h(Ui5ListBase, { id: 'listbase-model-api' })
      },
    }))
    const api = wrapper.findComponent(Ui5ListBase).vm as unknown as Ui5ListBasePublicApi

    expect(api.getModel('task')).toBe(model)
    expect(api.hasModel('task')).toBe(true)
    expect(api.getOwnModels().has('task')).toBe(false)
    expect(api.getBindingContextPath('task')).toBe('/Tasks')
    api.setBindingContext(null, 'task')
    expect(api.getBindingContext('task')).toBeNull()
    api.setBindingContext(undefined, 'task')
    expect(api.getBindingContext('task')).toBe(context)
    wrapper.unmount()
  })

  it('applies SAP sticky header and info-toolbar combinations and validates Sticky enum values', async () => {
    const wrapper = mount(Ui5ListBase, {
      props: { id: 'sticky-listbase', headerText: 'Products', sticky: ['HeaderToolbar', 'InfoToolbar'] },
      slots: {
        headerToolbar: () => h(Ui5Toolbar, null, { default: () => 'Header tools' }),
        infoToolbar: () => h(Ui5Toolbar, null, { default: () => 'Filter status' }),
      },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    const root = wrapper.get('#sticky-listbase')

    expect(api.getSticky()).toEqual(['HeaderToolbar', 'InfoToolbar'])
    expect(root.classes()).toContain('sapMSticky')
    expect(root.classes()).toContain('sapMSticky3')
    expect(root.get('.sapMListHdrTBar').element.parentElement).toBe(root.element)
    expect(root.get('.sapMListInfoTBarContainer > .sapMListInfoTBar').classes()).toContain('sapMTB-Info-CTX')

    api.setSticky(['InfoToolbar'])
    await nextTick()
    expect(api.getSticky()).toEqual(['InfoToolbar'])
    expect(root.classes()).toContain('sapMSticky2')
    expect(wrapper.emitted('update:sticky')?.at(-1)).toEqual([['InfoToolbar']])
    expect(() => api.setSticky(['UnknownSticky' as never])).toThrow('Invalid sap.m.Sticky value.')

    const input = ['InfoToolbar', 'InfoToolbar'] as const
    api.setSticky([...input])
    expect(api.getSticky()).toEqual(input)
    api.getSticky().pop()
    expect(api.getSticky()).toEqual(input)
    api.setSticky(null)
    expect(api.getSticky()).toEqual([])
    expect(wrapper.emitted('update:sticky')?.at(-1)).toEqual([[]])
    wrapper.unmount()
  })

  it('remembers selected binding paths across list data updates and exposes aggregation helpers', async () => {
    const model = new JsonModel({ Tasks: [{ id: 'task-1', title: 'Task 1' }, { id: 'task-2', title: 'Task 2' }] })
    const wrapper = mount(Ui5ListBase, { props: { id: 'listbase-selected-paths', mode: 'MultiSelect' } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    api.setModel(model).bindItems({ path: '/Tasks', template: {} })
    await vi.waitFor(() => expect(api.getItems()).toHaveLength(2))
    const [first, second] = api.getItems()

    expect(api.indexOfItem(first!)).toBe(0)
    expect(api.getSelectedContextPaths()).toEqual([])
    api.setSelectedItem(first!)
    expect(api.getSelectedContextPaths()).toEqual(['/Tasks/0'])
    expect(api.getSelectedContexts().map(context => context.getPath())).toEqual(['/Tasks/0'])

    api.setRememberSelections(false)
    expect(api.getSelectedContextPaths()).toEqual([])
    expect(api.getSelectedContextPaths(true)).toEqual(['/Tasks/0'])
    api.setSelectedItem(second!)
    expect(api.getSelectedContextPaths()).toEqual([])
    expect(api.getSelectedContextPaths(true)).toEqual(['/Tasks/0', '/Tasks/1'])
    api.setRememberSelections(true)
    expect(api.getSelectedContextPaths()).toEqual([])
    expect(api.getSelectedContextPaths(true)).toEqual([])
    expect(wrapper.emitted('update:rememberSelections')?.at(-1)).toEqual([true])
    expect(() => api.setRememberSelections('false' as never)).toThrow('rememberSelections must be a boolean.')
    expect(api.getRememberSelections()).toBe(true)
    expect(api.setRememberSelections(null as never).getRememberSelections()).toBe(true)

    api.setRememberSelections(false)
    api.setSelectedContextPaths(['/stale-selection'])
    const rememberUpdates = wrapper.emitted('update:rememberSelections')?.length ?? 0
    api.setRememberSelections(false)
    expect(api.getSelectedContextPaths()).toEqual([])
    expect(wrapper.emitted('update:rememberSelections')).toHaveLength(rememberUpdates)

    api.removeSelections(true)
    expect(api.getSelectedContextPaths(true)).toEqual([])

    api.destroyItems()
    expect(api.getItems()).toEqual([])
    wrapper.unmount()
  })

  it('preserves protected selected context path array and getter copy semantics', () => {
    const wrapper = mount(Ui5ListBase)
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    const paths = ['/Tasks/0', '/Tasks/0']

    api.setSelectedContextPaths(paths)
    expect(api.getSelectedContextPaths()).toEqual(['/Tasks/0', '/Tasks/0'])
    paths.push('/Tasks/1')
    expect(api.getSelectedContextPaths()).toEqual(['/Tasks/0', '/Tasks/0', '/Tasks/1'])

    const returnedPaths = api.getSelectedContextPaths()
    returnedPaths.push('/Tasks/2')
    expect(api.getSelectedContextPaths()).toEqual(['/Tasks/0', '/Tasks/0', '/Tasks/1'])
    api.setSelectedContextPaths(null as never)
    expect(api.getSelectedContextPaths()).toEqual([])
    wrapper.unmount()
  })

  it('removes only the first duplicate selected context path when an item is deselected', async () => {
    const model = new JsonModel({ Tasks: [{ id: 'task-1' }] })
    const wrapper = mount(Ui5ListBase, { props: { mode: 'MultiSelect' } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    api.setModel(model).bindItems({ path: '/Tasks', template: {} })
    await vi.waitFor(() => expect(api.getItems()).toHaveLength(1))
    const [item] = api.getItems()
    const paths = ['/Tasks/0', '/Tasks/0']

    api.setSelectedContextPaths(paths)
    api.setSelectedItem(item!)
    expect(api.getSelectedContextPaths()).toEqual(['/Tasks/0', '/Tasks/0'])
    api.setSelectedItem(item!, false)
    expect(api.getSelectedContextPaths()).toEqual(['/Tasks/0'])
    expect(paths).toEqual(['/Tasks/0'])
    wrapper.unmount()
  })

  it('does not treat manually supplied row paths as item binding contexts', () => {
    const wrapper = mount(Ui5ListBase, {
      props: { mode: 'MultiSelect', items: [{ id: 'manual', title: 'Manual row', contextPath: '/Tasks(1)' }] },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    api.setSelectedItem(api.getItems()[0]!)
    expect(api.getSelectedContextPaths()).toEqual([])
    expect(api.getSelectedContextPaths(true)).toEqual([])
    wrapper.unmount()
  })

  it('exposes the remaining SAP events, deprecations and EventProvider methods', () => {
    expect(ui5ListBaseMetadata.getEvent('swipe')?.parameters).toMatchObject({
      listItem: { type: 'sap.m.ListItemBase' },
      swipeContent: { type: 'sap.ui.core.Control' },
      srcControl: { type: 'sap.ui.core.Control' },
      swipeDirection: { type: 'sap.m.SwipeDirection' },
    })
    expect(ui5ListBaseMetadata.getEvent('growingStarted')?.deprecatedSince).toBe('1.16.3')
    expect(ui5ListBaseMetadata.getEvent('growingFinished')?.deprecatedSince).toBe('1.16.3')
    expect(ui5ListBaseMetadata.getEvent('beforeOpenContextMenu')?.parameters).toMatchObject({ listItem: { type: 'sap.m.ListItemBase' } })
    expect(ui5ListBaseMetadata.getEvent('itemActionPress')?.parameters).toMatchObject({ action: { type: 'sap.m.ListItemAction' }, listItem: { type: 'sap.m.ListItemBase' } })

    const wrapper = mount(Ui5List)
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    const handler = vi.fn()
    const listener = { id: 'listener' }
    api.attachSwipe('payload', handler, listener)
    api.fireSwipe({ swipeDirection: 'BeginToEnd' })
    expect(handler.mock.calls[0]?.[0]).toMatchObject({ type: 'swipe', parameters: { swipeDirection: 'BeginToEnd' } })
    expect(handler.mock.calls[0]?.[1]).toBe('payload')
    expect(handler.mock.contexts[0]).toBe(listener)
    api.detachSwipe(handler, listener)
    api.fireSwipe({})
    expect(handler).toHaveBeenCalledOnce()

    const actionHandler = vi.fn()
    api.attachItemActionPress(actionHandler).fireItemActionPress({ action: 'archive', listItem: 'row' })
    expect(actionHandler.mock.calls[0]?.[0]).toMatchObject({ type: 'itemActionPress', parameters: { action: 'archive', listItem: 'row' } })
    expect(wrapper.emitted('itemActionPress')).toHaveLength(1)
    expect(wrapper.emitted('itemActionPress')?.[0]?.[0]).toMatchObject({ type: 'itemActionPress', target: api })
    wrapper.unmount()
  })

  it('supports SAP swipe direction, content and swipe lifecycle APIs', async () => {
    const swipeContent = { id: 'swipe-actions' }
    const wrapper = mount(Ui5ListBase, {
      props: { id: 'swipe-list', items: [{ id: 'row-1', title: 'Row 1' }], swipeContent },
      slots: { swipeContent: '<button class="swipe-action">Action</button>' },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    const item = api.getItems()[0]!

    expect(api.getSwipeDirection()).toBe('Both')
    expect(api.getSwipeContent()).toEqual(swipeContent)
    expect(api.getSwipedItem()).toBeNull()
    expect(api.setSwipeDirection('EndToBegin').getSwipeDirection()).toBe('EndToBegin')
    expect(wrapper.emitted('update:swipeDirection')?.at(-1)).toEqual(['EndToBegin'])
    api.setSwipeDirection('EndToBegin')
    expect(wrapper.emitted('update:swipeDirection')).toHaveLength(1)
    expect(api.setSwipeContent(null).getSwipeContent()).toBeNull()
    expect(wrapper.emitted('update:swipeContent')?.at(-1)).toEqual([null])
    api.setSwipeContent(null)
    expect(wrapper.emitted('update:swipeContent')).toHaveLength(1)
    // @ts-expect-error an invalid direction must throw
    expect(() => api.setSwipeDirection('Diagonal')).toThrow('Invalid sap.m.SwipeDirection: Diagonal')

    api.setSwipeContent(swipeContent)
    api.attachSwipe((event) => {
      expect(event.getParameter('listItem')).toBe(item)
      expect(event.getParameter('swipeDirection')).toBe('EndToBegin')
      expect(event.isDefaultPrevented()).toBe(false)
    })
    const row = wrapper.get('[data-list-index="0"]')
    const pointer = (type: string, x: number, y: number) => {
      const event = new Event(type, { bubbles: true })
      Object.defineProperties(event, { pointerType: { value: 'touch' }, pointerId: { value: 4 }, clientX: { value: x }, clientY: { value: y } })
      row.element.dispatchEvent(event)
    }
    pointer('pointerdown', 160, 20)
    pointer('pointerup', 90, 22)
    expect(api.getSwipedItem()).toBe(item)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('#swipe-list-swp .swipe-action').text()).toBe('Action')
    const callback = vi.fn()
    expect(api.swipeOut(callback).getSwipedItem()).toBe(item)
    await nextTick()
    expect(wrapper.get('#swipe-list-swp').classes()).toContain('sapMListSwpOutAnim')
    expect(callback).not.toHaveBeenCalled()
    await wrapper.get('#swipe-list-swp').trigger('animationend')
    expect(api.getSwipedItem()).toBeNull()
    expect(callback).toHaveBeenCalledWith(item, swipeContent)
    wrapper.unmount()
  })

  it('maps legacy swipe directions to logical directions in RTL', () => {
    const originalDirection = document.documentElement.dir
    document.documentElement.dir = 'rtl'
    const swipe = (row: Element, pointerId: number, startX: number, endX: number) => {
      const dispatch = (type: string, x: number) => {
        const event = new Event(type, { bubbles: true })
        Object.defineProperties(event, { pointerType: { value: 'touch' }, pointerId: { value: pointerId }, clientX: { value: x }, clientY: { value: 20 } })
        row.dispatchEvent(event)
      }
      dispatch('pointerdown', startX)
      dispatch('pointerup', endX)
    }

    try {
      const leftToRight = mount(Ui5ListBase, {
        props: { items: [{ id: 'ltr-row', title: 'LTR' }], swipeDirection: 'LeftToRight', swipeContent: { id: 'ltr-actions' } },
      })
      const ltrApi = leftToRight.vm as unknown as Ui5ListBasePublicApi
      const ltrRow = leftToRight.get('[data-list-index="0"]').element
      swipe(ltrRow, 71, 100, 170)
      expect(ltrApi.getSwipedItem()).toBeNull()
      swipe(ltrRow, 72, 170, 100)
      expect(ltrApi.getSwipedItem()).toBe(ltrApi.getItems()[0])
      expect(leftToRight.emitted('swipe')?.[0]?.[0]).toMatchObject({ parameters: { swipeDirection: 'BeginToEnd' } })
      leftToRight.unmount()

      const rightToLeft = mount(Ui5ListBase, {
        props: { items: [{ id: 'rtl-row', title: 'RTL' }], swipeDirection: 'RightToLeft', swipeContent: { id: 'rtl-actions' } },
      })
      const rtlApi = rightToLeft.vm as unknown as Ui5ListBasePublicApi
      const rtlRow = rightToLeft.get('[data-list-index="0"]').element
      swipe(rtlRow, 73, 170, 100)
      expect(rtlApi.getSwipedItem()).toBeNull()
      swipe(rtlRow, 74, 100, 170)
      expect(rtlApi.getSwipedItem()).toBe(rtlApi.getItems()[0])
      expect(rightToLeft.emitted('swipe')?.[0]?.[0]).toMatchObject({ parameters: { swipeDirection: 'EndToBegin' } })
      rightToLeft.unmount()
    }
    finally {
      document.documentElement.dir = originalDirection
    }
  })

  it('renders the swipeContent aggregation VNode when the row is swiped', async () => {
    const swipeContent = h('button', { class: 'aggregation-swipe-action', type: 'button' }, 'Archive')
    const wrapper = mount(Ui5ListBase, {
      props: { id: 'aggregation-swipe-list', items: [{ id: 'row-1', title: 'Row 1' }], swipeContent },
    })
    const row = wrapper.get('[data-list-index="0"]')
    const pointer = (type: string, x: number, y: number) => {
      const event = new Event(type, { bubbles: true })
      Object.defineProperties(event, { pointerType: { value: 'touch' }, pointerId: { value: 14 }, clientX: { value: x }, clientY: { value: y } })
      row.element.dispatchEvent(event)
    }

    pointer('pointerdown', 160, 20)
    pointer('pointerup', 90, 22)
    await nextTick()

    expect(wrapper.get('#aggregation-swipe-list-swp .aggregation-swipe-action').text()).toBe('Archive')
    wrapper.unmount()
  })

  it('swipes slotted ListItemBase controls through ListBase', async () => {
    const swipeContent = { id: 'slotted-swipe-actions' }
    const wrapper = mount(Ui5ListBase, {
      props: { id: 'slotted-swipe-list', swipeContent },
      slots: {
        itemControls: () => h(Ui5StandardListItem, { id: 'slotted-swipe-row', title: 'Swipe row' }),
        swipeContent: '<button class="slotted-swipe-action">Action</button>',
      },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    await vi.waitFor(() => expect(api.getItems()).toHaveLength(1))
    const row = wrapper.get('#slotted-swipe-row')
    const pointer = (type: string, x: number, y: number) => {
      const event = new Event(type, { bubbles: true })
      Object.defineProperties(event, { pointerType: { value: 'touch' }, pointerId: { value: 31 }, clientX: { value: x }, clientY: { value: y } })
      row.element.dispatchEvent(event)
    }

    pointer('pointerdown', 160, 20)
    pointer('pointerup', 90, 22)
    await nextTick()
    expect(api.getSwipedItem()).toBe(api.getItems()[0])
    expect(wrapper.get('#slotted-swipe-list-swp .slotted-swipe-action').text()).toBe('Action')
    expect(wrapper.emitted('swipe')?.[0]?.[0]).toMatchObject({ parameters: { listItem: api.getItems()[0] } })
    wrapper.unmount()
  })

  it('closes swipe content after interacting outside its action area', async () => {
    const wrapper = mount(Ui5ListBase, {
      props: { id: 'outside-swipe-list', items: [{ id: 'row-1', title: 'One' }, { id: 'row-2', title: 'Two' }], swipeContent: { id: 'actions' } },
      slots: { swipeContent: '<button class="swipe-action">Action</button>' },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    const firstRow = wrapper.get('[data-list-index="0"]')
    const pointer = (target: Element, type: string, pointerId: number, x: number, y: number) => {
      const event = new Event(type, { bubbles: true })
      Object.defineProperties(event, { pointerType: { value: 'touch' }, pointerId: { value: pointerId }, clientX: { value: x }, clientY: { value: y } })
      target.dispatchEvent(event)
    }

    pointer(firstRow.element, 'pointerdown', 20, 160, 20)
    pointer(firstRow.element, 'pointerup', 20, 90, 22)
    await nextTick()
    const swipeLayer = wrapper.get('#outside-swipe-list-swp')
    await swipeLayer.trigger('animationend')
    pointer(wrapper.get('.swipe-action').element, 'pointerup', 21, 90, 22)
    expect(itemId(api.getSwipedItem())).toBe('row-1')

    const secondRow = wrapper.get('[data-list-index="1"]')
    pointer(secondRow.element, 'pointerdown', 22, 90, 22)
    expect(itemId(api.getSwipedItem())).toBe('row-1')
    pointer(secondRow.element, 'pointerup', 22, 90, 22)
    await nextTick()
    expect(swipeLayer.classes()).toContain('sapMListSwpOutAnim')
    await swipeLayer.trigger('animationend')
    expect(api.getSwipedItem()).toBeNull()
    wrapper.unmount()
  })

  it('allows swipe handlers to cancel the swipe before activating it', async () => {
    const wrapper = mount(Ui5ListBase, {
      props: { items: [{ id: 'row-1', title: 'Row 1' }], swipeContent: { id: 'actions' } },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    api.attachSwipe(event => event.preventDefault())
    const row = wrapper.get('[data-list-index="0"]')
    const pointer = (type: string, x: number, y: number) => {
      const event = new Event(type, { bubbles: true })
      Object.defineProperties(event, { pointerType: { value: 'touch' }, pointerId: { value: 7 }, clientX: { value: x }, clientY: { value: y } })
      row.element.dispatchEvent(event)
    }
    pointer('pointerdown', 160, 20)
    pointer('pointerup', 90, 20)
    expect(api.getSwipedItem()).toBeNull()
    expect(wrapper.emitted('swipe')?.[0]?.[0]).toMatchObject({ parameters: { swipeDirection: 'EndToBegin' } })
    expect((wrapper.emitted('swipe')?.[0]?.[0] as Ui5ListBaseEvent).isDefaultPrevented()).toBe(true)
    wrapper.unmount()
  })

  it('forwards swipe cancellation and swipe content through sap.m.List', async () => {
    const wrapper = mount(Ui5List, {
      props: { items: [{ id: 'row-1', title: 'Row 1' }], swipeContent: { id: 'actions' } },
      slots: { swipeContent: '<button class="swipe-action">Action</button>' },
    })
    const api = wrapper.vm as unknown as Ui5ListPublicApi
    api.setSwipeDirection('EndToBegin')
    const handler = vi.fn(event => event.preventDefault())
    api.attachSwipe(handler)
    const row = wrapper.get('[data-list-index="0"]')
    const pointer = (type: string, x: number) => {
      const event = new Event(type, { bubbles: true })
      Object.defineProperties(event, { pointerType: { value: 'touch' }, pointerId: { value: 9 }, clientX: { value: x }, clientY: { value: 20 } })
      row.element.dispatchEvent(event)
    }
    pointer('pointerdown', 160)
    pointer('pointerup', 90)
    expect(handler).toHaveBeenCalledOnce()
    expect((wrapper.emitted('swipe')?.[0]?.[0] as Ui5ListBaseEvent).isDefaultPrevented()).toBe(true)
    expect(api.getSwipedItem()).toBeNull()
    wrapper.unmount()
  })

  it('exposes SAP EventProvider APIs for selectionChange and validation events', async () => {
    const wrapper = mount(Ui5List, { props: { id: 'event-api-list', mode: 'MultiSelect', items: [{ id: 'row', title: 'Row' }] } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    const handler = vi.fn()
    const listener = { name: 'list-listener' }
    api.attachSelectionChange('event-data', handler, listener)

    await wrapper.get('.sapMCbBg').trigger('click')
    const event = handler.mock.calls[0]?.[0] as Ui5ListBaseEvent
    expect(handler).toHaveBeenCalledOnce()
    expect(handler.mock.calls[0]?.[1]).toBe('event-data')
    expect(handler.mock.contexts[0]).toBe(listener)
    expect(event.getParameter('selected')).toBe(true)
    expect(event.getParameter('listItems')).toEqual([{ id: 'row', title: 'Row' }])
    expect(event.getSource().getId()).toBe(api.getId())

    api.detachSelectionChange(handler, listener).fireSelectionChange({ selected: false })
    expect(handler).toHaveBeenCalledOnce()
    expect(wrapper.emitted('selectionChange')).toHaveLength(2)

    const fieldGroupHandler = vi.fn()
    api.attachValidateFieldGroup(fieldGroupHandler)
    api.triggerValidateFieldGroup(['profile'])
    expect(fieldGroupHandler).toHaveBeenCalledOnce()
    expect((fieldGroupHandler.mock.calls[0]?.[0] as Ui5ListBaseEvent).getParameter('fieldGroupIds')).toEqual(['profile'])
    wrapper.unmount()
  })

  it('destroys swipeContent and closes an active swipe through sap.m.List', async () => {
    const wrapper = mount(Ui5List, {
      props: { id: 'destroy-swipe-content-list', items: [{ id: 'row-1', title: 'Row 1' }], swipeContent: { id: 'actions' } },
      slots: { swipeContent: '<button class="swipe-action">Action</button>' },
    })
    const api = wrapper.vm as unknown as Ui5ListPublicApi
    const row = wrapper.get('[data-list-index="0"]')
    const pointer = (type: string, x: number) => {
      const event = new Event(type, { bubbles: true })
      Object.defineProperties(event, { pointerType: { value: 'touch' }, pointerId: { value: 4 }, clientX: { value: x }, clientY: { value: 20 } })
      row.element.dispatchEvent(event)
    }
    pointer('pointerdown', 160)
    pointer('pointerup', 90)
    await nextTick()

    expect(itemId(api.getSwipedItem())).toBe('row-1')
    expect(wrapper.find('.sapMListSwp').exists()).toBe(true)
    expect(api.destroySwipeContent().getSwipeContent()).toBeNull()
    expect(api.getSwipeContent()).toBeNull()
    expect(api.getSwipedItem()).toBeNull()
    expect(wrapper.emitted('update:swipeContent')).toEqual([[null]])
    await nextTick()
    expect(wrapper.find('.sapMListSwp').exists()).toBe(false)
    wrapper.unmount()
  })

  it('implements the ariaLabelledBy association mutators through sap.m.List', async () => {
    const wrapper = mount(Ui5List, { props: { id: 'list-label-association', ariaLabelledBy: ['external-label'] } })
    const api = wrapper.vm as unknown as Ui5ListPublicApi

    expect(api.getAriaLabelledBy()).toEqual(['external-label'])
    expect(api.addAriaLabelledBy('secondary-label').getId()).toBe(api.getId())
    await nextTick()
    expect(wrapper.get('#list-label-association-listUl').attributes('aria-labelledby')).toBe('external-label secondary-label')
    expect(api.removeAriaLabelledBy('external-label')).toBe('external-label')
    await nextTick()
    expect(api.getAriaLabelledBy()).toEqual(['secondary-label'])
    expect(wrapper.get('#list-label-association-listUl').attributes('aria-labelledby')).toBe('secondary-label')
    expect(api.removeAriaLabelledBy(0)).toBe('secondary-label')
    expect(api.removeAriaLabelledBy('missing-label')).toBeNull()
    api.addAriaLabelledBy({ getId: () => 'control-label' })
    await nextTick()
    expect(api.removeAllAriaLabelledBy()).toEqual(['control-label'])
    await nextTick()
    expect(wrapper.get('#list-label-association-listUl').attributes('aria-labelledby')).toBeUndefined()
    expect(wrapper.emitted('update:ariaLabelledBy')).toEqual([[['external-label', 'secondary-label']], [['secondary-label']], [[]], [['control-label']], [[]]])
    wrapper.unmount()
  })

  it('does not add an accessible name when the SAP ListBase has no label source', () => {
    const wrapper = mount(Ui5ListBase, { props: { id: 'unlabelled-list', items: [{ id: 'unlabelled-row' }] } })
    const list = wrapper.get('#unlabelled-list-listUl')

    expect(list.attributes('aria-label')).toBeUndefined()
    expect(list.attributes('aria-labelledby')).toBeUndefined()
    wrapper.unmount()
  })

  it('implements inherited customData, layoutData and dependents aggregations', async () => {
    const customData = new Ui5CustomData({ id: 'list-custom-data', key: 'area', value: 'sales', writeToDom: true })
    const makeChild = () => ({
      parent: null as unknown,
      aggregation: undefined as string | undefined,
      getParent() { return this.parent },
      setParent(parent: unknown, aggregation?: string) {
        this.parent = parent
        this.aggregation = aggregation
        return this
      },
      destroy: vi.fn(),
    })
    const firstLayout = makeChild()
    const secondLayout = makeChild()
    const firstDependent = makeChild()
    const secondDependent = makeChild()
    const wrapper = mount(Ui5List, {
      props: { id: 'list-managed-children', customData: [customData], layoutData: firstLayout, dependents: [firstDependent] },
    })
    const api = wrapper.vm as unknown as Ui5ListPublicApi
    const root = wrapper.get('#list-managed-children')

    expect(root.attributes('data-area')).toBe('sales')
    expect(api.data()).toEqual({ area: 'sales' })
    expect(api.data('area')).toBe('sales')
    api.data('region', 'north', true)
    await nextTick()
    expect(root.attributes('data-region')).toBe('north')
    expect((customData.getParent() as Ui5ListPublicApi | null)?.getId()).toBe(api.getId())
    expect(api.getLayoutData()).toBe(firstLayout)
    expect(firstLayout.aggregation).toBe('layoutData')
    expect(api.getDependents()).toEqual([firstDependent])
    expect(firstDependent.aggregation).toBe('dependents')

    api.setLayoutData(secondLayout)
    expect(firstLayout.getParent()).toBeNull()
    expect(secondLayout.getParent()).toBeDefined()
    expect(api.addDependent(secondDependent).getId()).toBe(api.getId())
    expect(api.indexOfDependent(secondDependent)).toBe(1)
    expect(api.removeDependent(firstDependent)).toBe(firstDependent)
    expect(api.removeAllDependents()).toEqual([secondDependent])
    expect(api.removeCustomData('list-custom-data')).toBe(customData)
    await nextTick()
    expect(root.attributes('data-area')).toBeUndefined()
    expect(wrapper.emitted('update:layoutData')).toEqual([[secondLayout]])
    expect(wrapper.emitted('update:dependents')).toEqual([[[firstDependent, secondDependent]], [[secondDependent]], [[]]])
    expect(api.getCustomData().map(item => item.getKey())).toEqual(['region'])
    expect(api.removeAllCustomData().map(item => item.getKey())).toEqual(['region'])
    await nextTick()
    expect(wrapper.emitted('update:customData')?.at(-1)).toEqual([[]])
    api.destroyLayoutData()
    expect(secondLayout.destroy).toHaveBeenCalledOnce()
    api.destroyDependents()
    wrapper.unmount()
  })

  it('implements the inherited generic ManagedObject aggregation API', async () => {
    const first = { id: 'first', title: 'First' }
    const second = { id: 'second', title: 'Second' }
    const third = { id: 'third', title: 'Third' }
    const wrapper = mount(Ui5ListBase, { props: { id: 'generic-aggregation-list', items: [first, second] } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    expect(api.getAggregation('items')).toEqual([first, second])
    expect(api.indexOfAggregation('items', second)).toBe(1)
    expect(api.addAggregation('items', first).getItems()).toEqual([second, first])
    expect(api.insertAggregation('items', third, -1).getItems()).toEqual([third, second, first])
    expect(api.removeAggregation('items', 'second')).toEqual(second)
    expect(api.removeAllAggregation('items')).toEqual([third, first])
    expect(api.getItems()).toEqual([])

    const noData = h('strong', { class: 'generic-no-data' }, 'No matching records')
    expect(api.setAggregation('noData', noData).getAggregation('noData')).toBe(noData)
    expect(api.removeAggregation('noData', noData)).toBeNull()
    expect(api.getAggregation('noData')).toBe(noData)
    api.setAggregation('noData', null)
    expect(api.getAggregation('noData')).toBeNull()
    expect(api.indexOfAggregation('noData', noData)).toBe(-1)
    const swipeContent = { destroy: vi.fn() }
    api.setAggregation('swipeContent', swipeContent)
    expect(api.indexOfAggregation('swipeContent', {})).toBe(-2)
    api.destroyAggregation('swipeContent')
    expect(swipeContent.destroy).toHaveBeenCalledOnce()
    expect(api.getSwipeContent()).toBeNull()
    const dragDropConfig = { id: 'drop-config' }
    api.addAggregation('dragDropConfig', dragDropConfig)
    expect(api.getAggregation('dragDropConfig')).toEqual([dragDropConfig])
    expect(api.removeAggregation('dragDropConfig', 'drop-config')).toBe(dragDropConfig)
    expect(api.removeAllAggregation('dragDropConfig')).toEqual([])
    api.addDragDropConfig(dragDropConfig)
    expect(api.getDragDropConfig()).toEqual([dragDropConfig])
    expect(api.indexOfDragDropConfig(dragDropConfig)).toBe(0)
    api.insertDragDropConfig({ id: 'second-drop-config' }, 0)
    expect(api.removeDragDropConfig(0)).toEqual({ id: 'second-drop-config' })
    expect(api.removeAllDragDropConfig()).toEqual([dragDropConfig])
    api.addDragDropConfig(dragDropConfig)
    api.destroyDragDropConfig()
    expect(api.getDragDropConfig()).toEqual([])
    expect(() => api.setAggregation('items', [])).toThrow(/wrong cardinality/)
    expect(() => api.addAggregation('noData', noData)).toThrow(/cardinality 0\.\.1/)
    expect(() => api.getAggregation('unknown')).toThrow(/Unknown aggregation/)
    expect(wrapper.emitted('update:items')).toEqual([
      [[second, first]],
      [[third, second, first]],
      [[third, first]],
      [[]],
    ])
    await nextTick()
    wrapper.unmount()
  })

  it('renders and manages the hidden message strip aggregation like ListBaseRenderer', async () => {
    const messageStrip = h('div', { class: 'sapMMsgStrip' }, 'Binding messages')
    const wrapper = mount(Ui5ListBase, { props: { id: 'message-strip-list', headerText: 'Items' } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    expect(ui5ListBaseMetadata.getAggregation('_messageStrip')).toBeUndefined()
    expect(ui5ListBaseMetadata.getAllPrivateAggregations()._messageStrip).toMatchObject({
      name: '_messageStrip',
      type: 'sap.m.MessageStrip',
      multiple: false,
      visibility: 'hidden',
    })
    expect(ui5ListBaseMetadata.getAllSettings()).not.toHaveProperty('_messageStrip')

    api.setAggregation('_messageStrip', messageStrip)
    await nextTick()
    const renderedStrip = wrapper.get('.sapMMsgStrip').element
    expect(renderedStrip.textContent).toBe('Binding messages')
    expect(renderedStrip.parentElement?.firstElementChild).toBe(renderedStrip)

    const clonedNode = api.clone('copy')
    const cloneWrapper = mount(defineComponent({ setup: () => () => clonedNode }))
    await nextTick()
    expect(cloneWrapper.find('.sapMMsgStrip').text()).toBe('Binding messages')
    cloneWrapper.unmount()

    api.destroyAggregation('_messageStrip')
    await nextTick()
    expect(api.getAggregation('_messageStrip')).toBeNull()
    expect(wrapper.find('.sapMMsgStrip').exists()).toBe(false)
    wrapper.unmount()

    const listWrapper = mount(Ui5List)
    const listApi = listWrapper.vm as unknown as Ui5ListPublicApi
    listApi.setAggregation('_messageStrip', h('div', { class: 'sapMMsgStrip' }, 'List binding messages'))
    await nextTick()
    expect(listWrapper.get('.sapMMsgStrip').text()).toBe('List binding messages')
    listWrapper.unmount()
  })

  it('finds aggregated elements recursively and filters controls by field group', () => {
    const nested = {
      getId: () => 'nested-control',
      getMetadata: () => ({ getAllAggregations: () => ({}) }),
      checkFieldGroupIds: (ids?: string | string[]) => ids === 'address' || (Array.isArray(ids) && ids.includes('address')),
    }
    const child = {
      getId: () => 'dependent-control',
      getMetadata: () => ({ getAllAggregations: () => ({ dependents: { multiple: true } }) }),
      getAggregation: (name: string) => name === 'dependents' ? [nested] : null,
      checkFieldGroupIds: (ids?: string | string[]) => ids === 'general' || (Array.isArray(ids) && ids.includes('general')),
    }
    const template = { getId: () => 'item-template' }
    const wrapper = mount(Ui5ListBase, { props: { dependents: [child] } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    expect(api.findAggregatedObjects()).toEqual([child])
    expect(api.findAggregatedObjects(true)).toEqual([child, nested])
    expect(api.findAggregatedObjects(true, value => value === nested)).toEqual([nested])
    expect(api.findElements(true)).toEqual([child, nested])
    expect(api.getControlsByFieldGroupId('general')).toEqual([child])
    expect(api.getControlsByFieldGroup(['address'])).toEqual([nested])
    api.bindItems({ path: '/items', template })
    expect(api.findAggregatedObjects(false, undefined, true)).toContain(template)
    wrapper.unmount()
  })

  it('implements the inherited generic ManagedObject association API', () => {
    const wrapper = mount(Ui5ListBase, { props: { id: 'generic-association-list', ariaLabelledBy: ['initial-label'] } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    expect(api.getAssociation('ariaLabelledBy')).toEqual(['initial-label'])
    expect(api.getAssociation('ariaLabelledBy', ['fallback-label'])).toEqual(['initial-label'])
    expect(api.setAssociation('ariaLabelledBy', ['first-label', 'second-label']).getAriaLabelledBy()).toEqual(['first-label', 'second-label'])
    api.addAssociation('ariaLabelledBy', { getId: () => 'second-label' })
    expect(api.getAssociation('ariaLabelledBy')).toEqual(['first-label', 'second-label', 'second-label'])
    expect(api.removeAssociation('ariaLabelledBy', { getId: () => 'second-label' })).toBe('second-label')
    expect(api.removeAllAssociation('ariaLabelledBy')).toEqual(['first-label', 'second-label'])
    expect(api.getAssociation('ariaLabelledBy')).toEqual([])
    expect(wrapper.emitted('update:ariaLabelledBy')).toEqual([
      [['first-label', 'second-label']],
      [['first-label', 'second-label', 'second-label']],
      [['first-label', 'second-label']],
      [[]],
    ])
    expect(() => api.getAssociation('unknown')).toThrow(/Unknown association/)
    wrapper.unmount()
  })

  it('implements the inherited single fieldHelpDisplay association', async () => {
    const wrapper = mount(Ui5ListBase, { props: { fieldHelpDisplay: 'initial-help' } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    const helpElement = { getId: () => 'element-help' }

    expect(api.getFieldHelpDisplay()).toBe('initial-help')
    expect(api.getAssociation('fieldHelpDisplay')).toBe('initial-help')
    expect(api.setFieldHelpDisplay(helpElement).getFieldHelpDisplay()).toBe('element-help')
    expect(wrapper.emitted('update:fieldHelpDisplay')).toEqual([[helpElement]])
    expect(api.setAssociation('fieldHelpDisplay', 'generic-help').getFieldHelpDisplay()).toBe('generic-help')
    expect(api.getAssociation('fieldHelpDisplay')).toBe('generic-help')
    expect(api.removeAssociation('fieldHelpDisplay', 'generic-help')).toBe('generic-help')
    expect(api.getFieldHelpDisplay()).toBeNull()
    expect(() => api.setAssociation('fieldHelpDisplay', ['invalid'])).toThrow(/does not accept an array/)

    await wrapper.setProps({ fieldHelpDisplay: 'controlled-help' })
    expect(api.getFieldHelpDisplay()).toBe('controlled-help')
    wrapper.unmount()
  })

  it('implements inherited Control field groups and validation events', () => {
    const wrapper = mount(Ui5List, { props: { id: 'field-group-list', items: [{ id: 'first', title: 'First' }], fieldGroupIds: ['general', 'address'] } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    const root = wrapper.get('#field-group-list').element as HTMLElement

    expect(api.getFieldGroupIds()).toEqual(['general', 'address'])
    expect(api.checkFieldGroupIds('general,address')).toBe(true)
    expect(root.dataset.ui5FieldGroupIds).toBe('general,address')
    api.setFieldGroupIds(['profile'])
    expect(api.getFieldGroupIds()).toEqual(['profile'])
    expect(wrapper.emitted('update:fieldGroupIds')).toEqual([[['profile']]])

    api.fireValidateFieldGroup({ fieldGroupIds: ['profile'] })
    expect(wrapper.emitted('validateFieldGroup')?.[0]?.[0]).toMatchObject({ type: 'validateFieldGroup', parameters: { fieldGroupIds: ['profile'] } })
    wrapper.get('[data-list-index="0"]').element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    expect(wrapper.emitted('validateFieldGroup')?.[1]?.[0]).toMatchObject({ parameters: { fieldGroupIds: ['profile'] } })

    const outsideGroup = document.createElement('button')
    outsideGroup.dataset.ui5FieldGroupIds = 'other'
    document.body.append(outsideGroup)
    root.dispatchEvent(new FocusEvent('focusout', { relatedTarget: outsideGroup, bubbles: true }))
    expect(wrapper.emitted('validateFieldGroup')?.[2]?.[0]).toMatchObject({ parameters: { fieldGroupIds: ['profile'] } })
    expect(api.setFieldGroupIds('archive' as never).getFieldGroupIds()).toEqual(['archive'])
    expect(api.setFieldGroupIds(['team', 7] as never).getFieldGroupIds()).toEqual(['team', '7'])
    expect(wrapper.emitted('update:fieldGroupIds')?.slice(-2)).toEqual([[['archive']], [['team', '7']]])
    expect(() => api.setFieldGroupIds(7 as never)).toThrow('fieldGroupIds must be a string array.')
    outsideGroup.remove()
    wrapper.unmount()
  })

  it('does not create blank header and footer rows when optional slots are absent', () => {
    const wrapper = mount(Ui5List, { attachTo: document.body, props: { id: 'plain-list', items: [{ id: 'item', title: 'Item' }] } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    expect(wrapper.get('#plain-list').element.tagName).toBe('DIV')
    expect(api.getId('listUl')).toBe('plain-list-listUl')
    expect(api.getDomRef('listUl')).toBe(wrapper.get('#plain-list-listUl').element)
    expect(wrapper.get('#plain-list-listUl').classes()).toContain('sapMListUl')
    expect(wrapper.get('#plain-list-listUl').classes()).toContain('sapMListItems')
    expect(wrapper.find('.sapMListHdr').exists()).toBe(false)
    expect(wrapper.find('.sapMListFtr').exists()).toBe(false)
    expect(wrapper.get('.sapMListItems').element.getBoundingClientRect().top).toBe(wrapper.get('#plain-list').element.getBoundingClientRect().top)
    wrapper.unmount()
  })

  it('lets headerToolbar replace headerText like sap.m.ListBase', () => {
    const wrapper = mount(Ui5List, {
      props: { id: 'toolbar-list', headerText: 'Ignored title', items: [{ id: 'item', title: 'Item' }] },
      slots: { headerToolbar: '<div class="sapMListHdrTBar">Toolbar title</div>' },
    })

    expect(wrapper.find('.sapMListHdrTBar').text()).toBe('Toolbar title')
    expect(wrapper.find('.sapMListHdr').exists()).toBe(false)
    expect(wrapper.get('#toolbar-list-listUl').attributes('aria-labelledby')).toBeUndefined()
    expect(wrapper.text()).not.toContain('Ignored title')
    wrapper.unmount()
  })

  it('uses the list container as the tab stop and roves focus through rows with arrow keys', () => {
    const wrapper = mount(Ui5List, {
      attachTo: document.body,
      props: {
        id: 'task-list',
        mode: 'MultiSelect',
        items: [{ id: 'first', title: 'First' }, { id: 'second', title: 'Second' }],
        ariaLabelledBy: ['task-list-label'],
      },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    const list = wrapper.get('#task-list-listUl')
    const firstRow = wrapper.get('[data-list-index="0"]')
    const secondRow = wrapper.get('[data-list-index="1"]')

    expect(api.getDomRef()).toBe(wrapper.get('#task-list').element)
    expect(api.getFocusDomRef()).toBe(list.element)
    expect(list.attributes()).toMatchObject({ 'role': 'list', 'tabindex': '0', 'aria-labelledby': 'task-list-label' })
    expect(wrapper.get('#task-list').attributes('role')).toBeUndefined()
    expect(firstRow.attributes('tabindex')).toBe('-1')
    // CheckBoxRenderer: the native input has no tabindex (the row and the CheckBox own the focus handling).
    expect(firstRow.get('input').attributes('tabindex')).toBeUndefined()

    const listElement = list.element as HTMLElement
    listElement.focus()
    expect(document.activeElement).toBe(firstRow.element)
    firstRow.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(secondRow.element)

    const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
    secondRow.element.dispatchEvent(tab)
    expect(tab.defaultPrevented).toBe(false)
    wrapper.unmount()
  })

  it('renders ListBase tab-navigation sentinels and returns focus from the trailing sentinel', async () => {
    const wrapper = mount(Ui5ListBase, {
      attachTo: document.body,
      props: { id: 'sentinel-list', items: [{ id: 'sentinel-row', title: 'Task' }] },
    })
    const before = wrapper.get('#sentinel-list-before')
    const after = wrapper.get<HTMLElement>('#sentinel-list-after')
    const row = wrapper.get('[data-list-index="0"]')
    const outside = document.createElement('button')
    document.body.appendChild(outside)

    expect(before.attributes()).toMatchObject({ role: 'none', tabindex: '-1' })
    expect(after.attributes()).toMatchObject({ role: 'none', tabindex: '0' })
    after.element.focus()
    expect(document.activeElement).toBe(row.element)
    expect(after.attributes('tabindex')).toBe('-1')
    outside.focus()
    await nextTick()
    expect(after.attributes('tabindex')).toBe('0')

    wrapper.unmount()
    outside.remove()
  })

  it('composes SAP list-item controls directly in the list and roves focus across them', () => {
    const wrapper = mount(Ui5List, {
      attachTo: document.body,
      props: { id: 'control-list', width: '24rem' },
      slots: {
        itemControls: () => [
          h(Ui5DisplayListItem, { id: 'control-first', label: 'Customer', value: 'Northwind' }),
          h(Ui5DisplayListItem, { id: 'control-second', label: 'Supplier', value: 'Cedar' }),
        ],
      },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    const list = wrapper.get('#control-list-listUl')
    const first = wrapper.get('#control-first')
    const second = wrapper.get('#control-second')

    expect(api.getFocusDomRef()).toBe(list.element)
    expect(list.element.children).toHaveLength(2)
    expect(first.classes()).toContain('sapMDLI')
    expect(second.classes()).toContain('sapMDLI')
    expect(first.attributes('data-list-index')).toBeUndefined()
    expect(wrapper.find('.sapMListNoData').exists()).toBe(false)

    ;(list.element as HTMLElement).focus()
    expect(document.activeElement).toBe(first.element)
    first.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(second.element)

    wrapper.unmount()
  })

  it('renders record-backed items alongside slotted ListItemBase controls', async () => {
    const wrapper = mount(Ui5ListBase, {
      props: { id: 'mixed-item-list', items: [{ id: 'mixed-record', title: 'Record row' }], mode: 'MultiSelect' },
      slots: { itemControls: () => h(Ui5StandardListItem, { id: 'mixed-control', title: 'Control row' }) },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    await vi.waitFor(() => expect(api.getItems()).toHaveLength(2))
    const rows = wrapper.get('#mixed-item-list-listUl').element.children
    expect(rows).toHaveLength(2)
    expect(rows[0]?.id).toBe('mixed-control')
    expect(rows[1]?.textContent).toContain('Record row')
    const recordRow = rows[1] as HTMLElement
    const space = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })
    recordRow.dispatchEvent(space)
    expect(space.defaultPrevented).toBe(true)
    expect(api.getSelectedItems().map(itemId)).toEqual(['mixed-record'])
    wrapper.unmount()
  })

  it('keeps item aggregation order aligned with reordered slot controls', async () => {
    const order = ref(['ordered-first', 'ordered-second'])
    const wrapper = mount(defineComponent({
      setup: () => () => h(Ui5ListBase, { id: 'ordered-slotted-list' }, {
        itemControls: () => order.value.map(id => h(Ui5StandardListItem, { id, key: id, title: id })),
      }),
    }))
    const api = wrapper.findComponent(Ui5ListBase).vm as unknown as Ui5ListBasePublicApi

    await vi.waitFor(() => expect(api.getItems().map(itemId)).toEqual(['ordered-first', 'ordered-second']))
    order.value.reverse()
    await nextTick()
    expect(wrapper.get('#ordered-slotted-list-listUl').element.children[0]?.id).toBe('ordered-second')
    expect(api.getItems().map(itemId)).toEqual(['ordered-second', 'ordered-first'])
    wrapper.unmount()
  })

  it('coordinates slotted ListItemBase selection and press events with the parent ListBase', async () => {
    const wrapper = mount(Ui5List, {
      attachTo: document.body,
      props: { id: 'slotted-selection-list', mode: 'SingleSelectMaster' },
      slots: {
        itemControls: () => [
          h(Ui5StandardListItem, { id: 'slotted-first', title: 'First', type: 'Active' }),
          h(Ui5StandardListItem, { id: 'slotted-second', title: 'Second', type: 'Active' }),
        ],
      },
    })
    const list = wrapper.vm as unknown as Ui5ListBasePublicApi
    const first = wrapper.getComponent(Ui5StandardListItem)
    const firstApi = (first.vm as any).$.exposed as { getId: () => string, isSelected: () => boolean }
    const second = wrapper.findAllComponents(Ui5StandardListItem)[1]!
    const secondApi = (second.vm as any).$.exposed as { getId: () => string, isSelected: () => boolean }

    expect(firstApi.isSelected()).toBe(false)
    await first.trigger('click')
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(firstApi.isSelected()).toBe(true)
    expect(list.getSelectedItem()).toBe(firstApi)
    expect(wrapper.emitted('selectionChange')).toHaveLength(1)
    expect(wrapper.emitted('itemPress')).toHaveLength(1)
    expect((wrapper.emitted('itemPress')![0]![0] as { parameters: Record<string, unknown> }).parameters.srcControl).toBe(firstApi)

    await second.trigger('click')
    expect(firstApi.isSelected()).toBe(false)
    expect(secondApi.isSelected()).toBe(true)
    expect(list.getSelectedItem()).toBe(secondApi)
    wrapper.unmount()
  })

  it('skips group headers in listbox focus navigation when requested', async () => {
    const wrapper = mount(Ui5List, {
      attachTo: document.body,
      props: { id: 'group-focus-list' },
      slots: {
        itemControls: () => [
          h(Ui5GroupHeaderListItem, { id: 'group-focus-header', title: 'Group' }),
          h(Ui5DisplayListItem, { id: 'group-focus-first', label: 'First', value: '1' }),
          h(Ui5DisplayListItem, { id: 'group-focus-second', label: 'Second', value: '2' }),
        ],
      },
    })
    const api = wrapper.vm as unknown as Ui5ListPublicApi
    const list = wrapper.get('#group-focus-list-listUl')
    const groupHeader = wrapper.get('#group-focus-header')
    const first = wrapper.get('#group-focus-first')
    const second = wrapper.get('#group-focus-second')

    api.applyAriaRole('listbox')
    await nextTick()
    ;(list.element as HTMLElement).focus()
    expect(document.activeElement).toBe(groupHeader.element)

    expect(api.setSkipGroupHeaderFocus(true).getSkipGroupHeaderFocus()).toBe(true)
    await nextTick()
    ;(list.element as HTMLElement).focus()
    expect(document.activeElement).toBe(first.element)
    first.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(second.element)
    wrapper.unmount()
  })

  it('defers pointer and Enter itemPress like OpenUI5 while Space selects', async () => {
    const wrapper = mount(Ui5List, {
      props: { mode: 'MultiSelect', items: [{ id: 'open', title: 'Open', type: 'Active' }] },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    const row = wrapper.get('[data-list-index="0"]')

    row.element.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }))
    expect(api.getSelectedItems().map(itemId)).toEqual(['open'])
    expect(wrapper.emitted('selectionChange')).toHaveLength(1)

    row.element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    expect(wrapper.emitted('itemPress')).toBeUndefined()
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(wrapper.emitted('itemPress')).toHaveLength(1)

    row.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    expect(wrapper.emitted('itemPress')).toHaveLength(1)
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(wrapper.emitted('itemPress')).toHaveLength(2)
  })

  it('selects list items by ID without firing selection events unless requested', () => {
    const wrapper = mount(Ui5List, {
      props: { mode: 'MultiSelect', items: [{ id: 'first', title: 'First' }, { id: 'second', title: 'Second' }] },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    api.setSelectedItemById('second')
    expect(api.getSelectedItems().map(itemId)).toEqual(['second'])
    expect(wrapper.emitted('selectionChange')).toBeUndefined()

    api.setSelectedItem(api.getItems()[0]!, true, true)
    expect(api.getSelectedItems().map(itemId)).toEqual(['first', 'second'])
    expect(wrapper.emitted('selectionChange')).toHaveLength(1)
    expect(wrapper.emitted('selectionChange')?.[0]?.[0]).toMatchObject({
      parameters: { listItem: api.getItems()[0], listItems: [api.getItems()[0]], selected: true, selectAll: false },
    })

    api.setSelectedItem(api.getItems()[0]!, true, true)
    expect(wrapper.emitted('selectionChange')).toHaveLength(2)
    expect(wrapper.emitted('selectionChange')?.[1]?.[0]).toMatchObject({
      parameters: { listItem: api.getItems()[0], listItems: [api.getItems()[0]], selected: true, selectAll: false },
    })
    expect(wrapper.emitted('select')).toHaveLength(2)

    api.setSelectedItemById('second', false)
    api.setSelectedItemById('missing')
    expect(api.getSelectedItems().map(itemId)).toEqual(['first'])
    expect(wrapper.emitted('selectionChange')).toHaveLength(2)
    wrapper.unmount()
  })

  it('reports only the newly selected item when a single selection changes', async () => {
    const wrapper = mount(Ui5List, {
      props: {
        mode: 'SingleSelect',
        includeItemInSelection: true,
        selectedKeys: ['first'],
        items: [{ id: 'first', title: 'First' }, { id: 'second', title: 'Second' }],
      },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    await wrapper.get('[data-list-index="1"]').trigger('click')

    const event = wrapper.emitted('selectionChange')?.[0]?.[0] as Ui5ListBaseEvent
    expect(event.getParameter('listItem')).toBe(api.getItems()[1])
    expect(event.getParameter('listItems')).toEqual([api.getItems()[1]])
    expect(event.getParameter('selected')).toBe(true)
    wrapper.unmount()
  })

  it('shows SAP active feedback briefly after activating an active data row', async () => {
    vi.useFakeTimers()
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true })))
    const wrapper = mount(Ui5List, { props: { items: [{ id: 'active-row', title: 'Active', type: 'Active' }] } })

    try {
      const row = wrapper.get('[data-list-index="0"]')
      expect(row.classes()).toContain('sapMLIBHoverable')
      await row.trigger('click')
      expect(row.classes()).toContain('sapMLIBActive')
      expect(row.classes()).not.toContain('sapMLIBHoverable')
      await vi.advanceTimersByTimeAsync(180)
      expect(row.classes()).not.toContain('sapMLIBActive')
      expect(row.classes()).toContain('sapMLIBHoverable')
    }
    finally {
      wrapper.unmount()
      vi.unstubAllGlobals()
      vi.useRealTimers()
    }
  })

  it('does not fire selection events when selected items are removed', () => {
    const wrapper = mount(Ui5List, {
      props: { mode: 'MultiSelect', selectedKeys: ['first'], items: [{ id: 'first', title: 'First' }, { id: 'second', title: 'Second' }] },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    api.removeItem(api.getItems()[0]!)
    expect(api.getSelectedItems()).toEqual([])
    expect(wrapper.emitted('selectionChange')).toBeUndefined()
    api.destroyItems()
    expect(wrapper.emitted('selectionChange')).toBeUndefined()
    wrapper.unmount()
  })

  it('allows programmatic selection of disabled rows while blocking user selection', async () => {
    const wrapper = mount(Ui5List, {
      props: { mode: 'MultiSelect', multiSelectMode: 'SelectAll', includeItemInSelection: true, items: [{ id: 'disabled-row', title: 'Disabled', enabled: false }] },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    const row = wrapper.get('[data-list-index="0"]')

    api.setSelectedItemById('disabled-row')
    await nextTick()
    expect(api.getSelectedItems().map(itemId)).toEqual(['disabled-row'])
    expect(row.classes()).toContain('sapMLIBSelected')

    await row.trigger('click')
    expect(api.getSelectedItems().map(itemId)).toEqual(['disabled-row'])

    api.removeSelections().selectAll()
    await nextTick()
    expect(api.getSelectedItems().map(itemId)).toEqual(['disabled-row'])
    expect(wrapper.find('.sapMListSelectAll').exists()).toBe(false)
    wrapper.unmount()
  })

  it('selects slotted ListItemBase children by ID through the ListBase API', async () => {
    const wrapper = mount(Ui5List, {
      props: { mode: 'SingleSelectMaster' },
      slots: {
        itemControls: () => [
          h(Ui5StandardListItem, { id: 'slotted-first', title: 'First', type: 'Active' }),
          h(Ui5StandardListItem, { id: 'slotted-second', title: 'Second', type: 'Active' }),
        ],
      },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    const [first, second] = wrapper.findAllComponents(Ui5StandardListItem)

    expect(api.getItems().map(itemId)).toEqual(['slotted-first', 'slotted-second'])
    expect(api.getAggregation('items')).toEqual(api.getItems())
    expect(api.findAggregatedObjects().map((item: any) => item.getId?.())).toEqual(['slotted-first', 'slotted-second'])
    api.setSelectedItemById('slotted-second')
    await nextTick()

    expect(api.getSelectedItems().map(itemId)).toEqual(['slotted-second'])
    expect((first!.vm as any).getSelected()).toBe(false)
    expect((second!.vm as any).getSelected()).toBe(true)
    expect(wrapper.emitted('selectionChange')).toBeUndefined()

    api.setSelectedItemById('slotted-second', false)
    await nextTick()
    expect(api.getSelectedItems()).toEqual([])
    expect((second!.vm as any).getSelected()).toBe(false)
    wrapper.unmount()
  })

  it('returns mixed selected rows in ListBase aggregation order', () => {
    const wrapper = mount(Ui5ListBase, {
      props: { mode: 'MultiSelect', items: [{ id: 'data-row', title: 'Data row' }] },
      slots: { itemControls: () => h(Ui5StandardListItem, { id: 'slotted-row', title: 'Slotted row' }) },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    const [slotted, data] = api.getItems()
    api.setSelectedItem(slotted!)
    api.setSelectedItem(data!)

    expect(api.getSelectedItems()).toEqual([slotted, data])
    expect(api.getSelectedItem()).toBe(slotted)
    wrapper.unmount()
  })

  it('returns binding contexts and remembers paths for selected slotted ListItemBase controls', async () => {
    const model = new JsonModel({ tasks: [{ id: 'task-7' }] })
    Object.assign(model, { isA: (name: string) => name === 'sap.ui.model.odata.v4.ODataModel' })
    const wrapper = mount(Ui5List, {
      props: { mode: 'MultiSelect' },
      slots: {
        itemControls: () => h(Ui5StandardListItem, { id: 'bound-slotted-task', title: 'Task 7' }),
      },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    api.setModel(model, 'work').bindItems({ model: 'work', path: '/tasks', template: {} })
    await vi.waitFor(() => expect(api.getBindingInfo('items')?.model).toBe('work'))
    const item = wrapper.findComponent(Ui5StandardListItem).vm as unknown as {
      getBindingContext: (modelName?: string) => unknown
      getBindingContextPath: (modelName?: string) => string | undefined
      setBindingContext: (context: unknown, modelName?: string) => unknown
    }
    const context = model.getContext('/tasks/0')
    item.setBindingContext(context, 'work')

    expect(item.getBindingContext('work')).toBe(context)
    expect(item.getBindingContextPath('work')).toBe('/tasks/0')
    expect(item.getBindingContextPath()).toBe('/tasks/0')
    api.setSelectedItem(api.getItems()[0]!)
    expect(api.getSelectedContexts()).toEqual([context])
    expect(api.getSelectedContexts(true).map(selectedContext => selectedContext.getPath())).toContain('/tasks/0')
    expect(api.getSelectedContextPaths()).toContain('/tasks/0')

    item.setBindingContext(model.getContext('/tasks/1'), 'work')
    expect((api.getItems()[0] as any).getSelected()).toBe(false)
    expect(api.getSelectedItems()).toEqual([])
    expect(api.getSelectedContextPaths()).toContain('/tasks/0')

    item.setBindingContext(context, 'work')
    expect((api.getItems()[0] as any).getSelected()).toBe(true)
    expect(api.getSelectedItems().map(itemId)).toEqual(['bound-slotted-task'])
    wrapper.unmount()
  })

  it('inherits models and binding contexts from ListBase into slotted ListItemBase controls', async () => {
    const model = new JsonModel({ tasks: [{ title: 'Task from ListBase model' }] })
    const context = model.getContext('/tasks/0')
    const wrapper = mount(Ui5List, {
      slots: {
        itemControls: () => h(Ui5StandardListItem, { id: 'inherited-model-task' }),
      },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    api.setModel(model, 'work').setBindingContext(context, 'work')
    const item = wrapper.findComponent(Ui5StandardListItem).vm as unknown as {
      getBindingContext: (modelName?: string) => unknown
      getBindingContextPath: (modelName?: string) => string | undefined
    }
    await nextTick()

    expect(item.getBindingContext('work')).toBe(context)
    expect(item.getBindingContextPath('work')).toBe('/tasks/0')
    wrapper.unmount()
  })

  it('removes slotted ListItemBase controls by reference and keeps item aggregation state in sync', async () => {
    const wrapper = mount(Ui5List, {
      props: { mode: 'MultiSelect' },
      slots: {
        itemControls: () => [
          h(Ui5StandardListItem, { id: 'remove-slotted-first', title: 'First' }),
          h(Ui5StandardListItem, { id: 'remove-slotted-second', title: 'Second' }),
          h(Ui5StandardListItem, { id: 'remove-slotted-third', title: 'Third' }),
        ],
      },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    const [first, second, third] = api.getItems()

    expect(api.indexOfItem(second!)).toBe(1)
    api.setSelectedItem(second!, true)
    expect(api.getSelectedItems()).toEqual([second])

    expect(api.removeAggregation('items', second)).toBe(second)
    await nextTick()
    expect(api.getItems()).toEqual([first, third])
    expect(api.getAggregation('items')).toEqual([first, third])
    expect(api.getSelectedItems()).toEqual([])
    expect(wrapper.findAllComponents(Ui5StandardListItem)).toHaveLength(2)

    expect(api.removeItem(1)).toBe(third)
    await nextTick()
    expect(api.removeAllItems()).toEqual([first])
    await nextTick()
    expect(api.getItems()).toEqual([])
    expect(wrapper.findAllComponents(Ui5StandardListItem)).toHaveLength(0)
    wrapper.unmount()
  })

  it('removes ListBase items by their ID string', () => {
    const second = { id: 'remove-by-id-second', title: 'Second' }
    const wrapper = mount(Ui5ListBase, { props: { items: [{ id: 'remove-by-id-first', title: 'First' }, second] } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    expect(api.removeItem('remove-by-id-second')).toMatchObject({ id: second.id, title: second.title })
    expect(api.getItems().map(itemId)).toEqual(['remove-by-id-first'])
    expect(api.removeItem('missing-item')).toBeNull()
    wrapper.unmount()
  })

  it('moves an existing item to the end when added again', () => {
    const first = { id: 'readd-first', title: 'First' }
    const second = { id: 'readd-second', title: 'Second' }
    const wrapper = mount(Ui5ListBase, { props: { items: [first, second] } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    expect(api.addItem(first).getId()).toBe(api.getId())
    expect(api.getItems().map(itemId)).toEqual(['readd-second', 'readd-first'])
    wrapper.unmount()
  })

  it('selects and removes hidden item selections by SAP semantics', () => {
    const wrapper = mount(Ui5List, {
      props: { mode: 'MultiSelect', items: [{ id: 'first', title: 'First' }, { id: 'second', title: 'Second' }, { id: 'hidden', title: 'Hidden', visible: false }] },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    api.selectAll()
    expect(api.getSelectedItems().map(itemId)).toEqual(['first', 'second', 'hidden'])
    expect(wrapper.emitted('selectionChange')).toBeUndefined()

    api.removeSelections()
    expect(api.getSelectedItems()).toEqual([])
    expect(wrapper.emitted('selectionChange')).toBeUndefined()

    api.setSelectedItem(api.getItems()[0]!)
    api.setSelectedItem(api.getItems()[2]!)
    api.removeSelections()
    expect(api.getSelectedItems()).toEqual([])
    api.setSelectedItem(api.getItems()[2]!)
    api.removeSelections(true, true)
    expect(api.getSelectedItems()).toEqual([])
    expect(wrapper.emitted('selectionChange')).toHaveLength(1)
    expect(wrapper.emitted('selectionChange')?.[0]?.[0]).toMatchObject({
      parameters: { listItem: api.getItems()[2], listItems: [api.getItems()[2]], selected: false },
    })
    wrapper.unmount()
  })

  it('does not select a foreign item with the same id', () => {
    const wrapper = mount(Ui5List, {
      props: { mode: 'MultiSelect', items: [{ id: 'first', title: 'First' }] },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    const item = api.getItems()[0]!

    api.setSelectedItem({ ...item })
    expect(api.getSelectedItems()).toEqual([])

    api.setSelectedItem(item)
    expect(api.getSelectedItems()).toEqual([item])
    wrapper.unmount()
  })

  it('extends and reverses MultiSelect ranges with Shift and arrow keys', async () => {
    const wrapper = mount(Ui5ListBase, {
      props: {
        mode: 'MultiSelect',
        items: [
          { id: 'first', title: 'First' },
          { id: 'second', title: 'Second' },
          { id: 'third', title: 'Third' },
          { id: 'fourth', title: 'Fourth' },
        ],
      },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    api.setSelectedItem(api.getItems()[0]!)

    wrapper.get('[data-list-index="0"]').element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', shiftKey: true, bubbles: true, cancelable: true }))
    expect(api.getSelectedItems().map(itemId)).toEqual(['first', 'second'])
    wrapper.get('[data-list-index="1"]').element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', shiftKey: true, bubbles: true, cancelable: true }))
    expect(api.getSelectedItems().map(itemId)).toEqual(['first', 'second', 'third'])
    wrapper.get('[data-list-index="2"]').element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', shiftKey: true, bubbles: true, cancelable: true }))
    expect(api.getSelectedItems().map(itemId)).toEqual(['first', 'second'])
    expect(wrapper.emitted('selectionChange')).toHaveLength(3)
    wrapper.get('[data-list-index="1"]').element.dispatchEvent(new KeyboardEvent('keyup', { key: 'Shift', bubbles: true }))
    wrapper.unmount()
  })

  it('clears the active Shift range when opening a row context menu', () => {
    const menu = { openAsContextMenu: vi.fn() }
    const wrapper = mount(Ui5ListBase, {
      props: {
        mode: 'MultiSelect',
        contextMenu: menu,
        items: [
          { id: 'range-first', title: 'First' },
          { id: 'range-second', title: 'Second' },
          { id: 'range-third', title: 'Third' },
        ],
      },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    api.setSelectedItem(api.getItems()[0]!)

    wrapper.get('[data-list-index="0"]').element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', shiftKey: true, bubbles: true, cancelable: true }))
    expect(api.getSelectedItems().map(itemId)).toEqual(['range-first', 'range-second'])

    wrapper.get('[data-list-index="2"]').element.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }))
    expect(menu.openAsContextMenu).toHaveBeenCalledOnce()

    wrapper.get('[data-list-index="2"]').element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', shiftKey: true, bubbles: true, cancelable: true }))
    expect(api.getSelectedItems().map(itemId)).toEqual(['range-first'])
    wrapper.unmount()
  })

  it('extends a MultiSelect range from Shift to checkbox click and prevents text selection', async () => {
    const wrapper = mount(Ui5ListBase, {
      props: {
        id: 'shift-click-list',
        mode: 'MultiSelect',
        items: [
          { id: 'first', title: 'First' },
          { id: 'second', title: 'Second' },
          { id: 'third', title: 'Third' },
        ],
      },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    api.setSelectedItem(api.getItems()[0]!)
    wrapper.get('[data-list-index="0"]').element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift', shiftKey: true, bubbles: true, cancelable: true }))

    const checkbox = wrapper.get('#shift-click-list-second-selectMulti')
    const mouseDown = new MouseEvent('mousedown', { shiftKey: true, bubbles: true, cancelable: true })
    checkbox.element.dispatchEvent(mouseDown)
    expect(mouseDown.defaultPrevented).toBe(true)
    await checkbox.trigger('click')

    expect(api.getSelectedItems().map(itemId)).toEqual(['first', 'second'])
    expect(wrapper.emitted('selectionChange')).toHaveLength(1)
    expect(wrapper.emitted('selectionChange')?.[0]?.[0]).toMatchObject({
      parameters: { listItem: api.getItems()[1], listItems: [api.getItems()[1]], selected: true },
    })
    wrapper.unmount()
  })

  it('clears selections when switching out of a selection mode or narrowing multiple selections', () => {
    const wrapper = mount(Ui5List, {
      props: {
        mode: 'MultiSelect',
        items: [
          { id: 'first', title: 'First', contextPath: '/Items(1)' },
          { id: 'second', title: 'Second', contextPath: '/Items(2)' },
        ],
      },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    api.setSelectedItem(api.getItems()[0]!)
    api.setSelectedItem(api.getItems()[1]!)
    expect(api.getSelectedItems().map(itemId)).toEqual(['first', 'second'])

    api.setMode('SingleSelect')
    expect(api.getSelectedItems()).toEqual([])
    expect(api.getSelectedContextPaths(true)).toEqual([])

    api.setSelectedItem(api.getItems()[0]!)
    api.setMode('Delete')
    expect(api.getSelectedItems()).toEqual([])
    expect(api.getSelectedContextPaths(true)).toEqual([])

    api.setMode('MultiSelect')
    api.setSelectedItem(api.getItems()[0]!)
    api.setMode('SingleSelect')
    expect(api.getSelectedItems().map(itemId)).toEqual(['first'])
    wrapper.unmount()
  })

  it('selects only currently loaded rows with selectAll when growing is enabled', async () => {
    const model = new JsonModel({ items: [{ id: 'first' }, { id: 'second', visible: false }, { id: 'not-loaded-yet' }] })
    const wrapper = mount(Ui5List, {
      props: {
        mode: 'MultiSelect',
        growing: true,
        growingThreshold: 2,
      },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    api.setModel(model).bindItems({ path: '/items', template: {} })
    await vi.waitFor(() => expect(api.getItems()).toHaveLength(2))

    api.selectAll()
    expect(api.getSelectedItems().map(itemId)).toEqual(['first', 'second'])
    wrapper.unmount()
  })

  it('selects every loaded aggregation item even when growing renders only a threshold', async () => {
    const model = new JsonModel({ items: [{ id: 'first' }] })
    const wrapper = mount(Ui5List, {
      props: {
        mode: 'MultiSelect',
        growing: true,
        growingThreshold: 1,
      },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    api.setModel(model).bindItems({ path: '/items', template: {} })
    await vi.waitFor(() => expect(api.getItems()).toHaveLength(1))

    api.addItem({ id: 'also-loaded' })
    api.selectAll()

    expect(api.getSelectedItems().map(itemId)).toEqual(['first', 'also-loaded'])
    wrapper.unmount()
  })

  it('returns visible slotted ListItemBase controls from getVisibleItems', async () => {
    const wrapper = mount(Ui5List, {
      props: { mode: 'None' },
      slots: {
        itemControls: () => [
          h(Ui5StandardListItem, { id: 'visible-slotted', title: 'Visible' }),
          h(Ui5StandardListItem, { id: 'hidden-slotted', title: 'Hidden', visible: false }),
        ],
      },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    await vi.waitFor(() => expect(wrapper.findAllComponents(Ui5StandardListItem)).toHaveLength(2))

    expect(api.getVisibleItems().map(itemId)).toEqual(['visible-slotted'])
    wrapper.unmount()
  })

  it('renders no-data content when every slotted ListItemBase is invisible', async () => {
    const wrapper = mount(Ui5List, {
      props: { id: 'hidden-slotted-empty-list', noDataText: 'Nothing visible' },
      slots: {
        itemControls: () => [h(Ui5StandardListItem, { id: 'hidden-only-row', title: 'Hidden', visible: false })],
      },
    })
    const api = wrapper.vm as unknown as Ui5ListPublicApi
    await vi.waitFor(() => expect(api.getItems()).toHaveLength(1))

    expect(api.getVisibleItems()).toEqual([])
    expect(wrapper.get('#hidden-slotted-empty-list-nodata .sapMListNoDataText').text()).toBe('Nothing visible')
    wrapper.unmount()
  })

  it('marks the no-data row focusable on desktop like ListItemBaseRenderer', () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true })))
    const wrapper = mount(Ui5ListBase)

    expect(wrapper.get('.sapMListNoData').classes()).toContain('sapMLIBFocusable')
    wrapper.unmount()
    vi.unstubAllGlobals()
  })

  it('reports the SAP ListBase item size including group and lazy-growing counts', async () => {
    const groupedHeader = () => h(Ui5GroupHeaderListItem, { id: 'size-group', title: 'Group' })
    const visibleRows = () => [
      groupedHeader(),
      h(Ui5StandardListItem, { id: 'size-visible', title: 'Visible' }),
      h(Ui5StandardListItem, { id: 'size-hidden', title: 'Hidden', visible: false }),
    ]
    const wrapper = mount(Ui5ListBase, { slots: { itemControls: visibleRows } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    await vi.waitFor(() => expect(api.getItems()).toHaveLength(3))

    expect(api.getSize()).toBe(2)
    await wrapper.setProps({ skipGroupHeaderFocus: true })
    expect(api.getSize()).toBe(1)
    wrapper.unmount()

    const binding = {
      isGrouped: () => true,
      getLength: () => 8,
      requestContexts: async () => [{ getObject: () => ({ id: 'bound-size-row' }), getPath: () => '/items/0' }],
    }
    const growingWrapper = mount(Ui5ListBase, {
      props: { growing: true, growingScrollToLoad: true },
      slots: { itemControls: () => [groupedHeader()] },
    })
    const growingApi = growingWrapper.vm as unknown as Ui5ListBasePublicApi
    growingApi.setModel({ version: 'v4', bindList: () => binding }).bindItems({ path: '/items', template: {} })
    await vi.waitFor(() => expect(growingApi.getItems()).toHaveLength(2))
    expect(growingApi.getSize()).toBe(9)
    await growingWrapper.setProps({ skipGroupHeaderFocus: true })
    expect(growingApi.getSize()).toBe(8)
    growingWrapper.unmount()
  })

  it('excludes group headers from the size when the List uses its nested list role', async () => {
    const wrapper = mount(Ui5List, {
      slots: {
        itemControls: () => [
          h(Ui5GroupHeaderListItem, { id: 'nested-size-group', title: 'Group' }),
          h(Ui5StandardListItem, { id: 'nested-size-row', title: 'Row' }),
        ],
      },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    await vi.waitFor(() => expect(api.getItems()).toHaveLength(2))

    expect(api.getSize()).toBe(1)
    wrapper.unmount()
  })

  it('does not select all when multiSelectMode is ClearAll and includes SAP event data when requested', async () => {
    const wrapper = mount(Ui5List, {
      props: { mode: 'MultiSelect', multiSelectMode: 'ClearAll', items: [{ id: 'first', title: 'First' }] },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    api.selectAll(true)
    expect(api.getSelectedItems()).toEqual([])
    expect(wrapper.emitted('selectionChange')).toBeUndefined()
    wrapper.unmount()

    const selectAllWrapper = mount(Ui5List, {
      props: { mode: 'MultiSelect', items: [{ id: 'first', title: 'First' }, { id: 'second', title: 'Second' }] },
    })
    const selectAllApi = selectAllWrapper.vm as unknown as Ui5ListBasePublicApi
    selectAllApi.selectAll(true)
    expect(selectAllWrapper.emitted('selectionChange')?.[0]?.[0]).toMatchObject({
      parameters: { listItem: selectAllApi.getItems()[0], listItems: selectAllApi.getItems(), selected: true, selectAll: true },
    })
    selectAllWrapper.unmount()

    const modeWrapper = mount(Ui5List, {
      props: { mode: 'MultiSelect', items: [{ id: 'first', title: 'First' }] },
    })
    const modeApi = modeWrapper.vm as unknown as Ui5ListPublicApi
    expect(modeApi.getMultiSelectMode()).toBe('Default')
    expect(() => modeApi.setMode('Unknown' as never)).toThrow('Invalid sap.m.ListMode: Unknown')
    expect(modeApi.getMode()).toBe('MultiSelect')
    expect(modeWrapper.emitted('update:mode')).toBeUndefined()
    expect(modeApi.setMultiSelectMode('ClearAll').getMultiSelectMode()).toBe('ClearAll')
    modeApi.selectAll()
    expect(modeApi.getSelectedItems()).toEqual([])
    expect(modeWrapper.find('.sapMListSelectAll').exists()).toBe(false)
    expect(modeApi.setMultiSelectMode('SelectAll').getMultiSelectMode()).toBe('SelectAll')
    await nextTick()
    expect(modeWrapper.find('.sapMListSelectAll').exists()).toBe(false)
    expect(modeWrapper.emitted('update:multiSelectMode')).toEqual([['ClearAll'], ['SelectAll']])
    expect(() => modeApi.setMultiSelectMode('Unknown' as never)).toThrow('Invalid sap.m.MultiSelectMode: Unknown')
    modeApi.selectAll()
    expect(modeApi.getSelectedItems()).toHaveLength(1)
    expect(modeApi.setMode(null).getMode()).toBe('None')
    expect(modeApi.getSelectedItems()).toEqual([])
    expect(modeWrapper.emitted('update:mode')?.at(-1)).toEqual(['None'])
    modeWrapper.unmount()
  })

  it('exposes SAP growing information and requests the requested number of bound items', async () => {
    const model = new JsonModel({
      items: [
        { id: 'first', title: 'First' },
        { id: 'second', title: 'Second' },
        { id: 'third', title: 'Third' },
        { id: 'fourth', title: 'Fourth' },
        { id: 'fifth', title: 'Fifth' },
      ],
    })
    const wrapper = mount(Ui5List, {
      props: {
        growing: true,
        growingThreshold: 2,
      },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    api.setModel(model).bindItems({ path: '/items', template: {} })
    await vi.waitFor(() => expect(api.getItems()).toHaveLength(2))

    expect(api.getGrowingInfo()).toEqual({ actual: 2, total: 5 })
    api.requestItems(1)
    expect(api.getGrowingInfo()).toEqual({ actual: 3, total: 5 })
    expect(wrapper.emitted('updateStarted')?.find(([event]) => (event as Ui5ListBaseEvent).parameters.reason === 'Growing')?.[0]).toMatchObject({ parameters: { reason: 'Growing', actual: 2, total: 5 } })
    expect(wrapper.emitted('updateFinished')?.find(([event]) => (event as Ui5ListBaseEvent).parameters.reason === 'Growing')?.[0]).toMatchObject({ parameters: { reason: 'Growing', actual: 3, total: 5 } })
    expect(wrapper.emitted('growingStarted')?.[0]?.[0]).toMatchObject({ parameters: { actual: 2, total: 5 } })
    expect(wrapper.emitted('growingFinished')?.[0]?.[0]).toMatchObject({ parameters: { actual: 3, total: 5 } })
    expect(wrapper.emitted('updateStarted')?.[0]?.[0]).toMatchObject({ type: 'updateStarted' })
    expect(wrapper.emitted('growingStarted')?.[0]?.[0]).toMatchObject({ type: 'growingStarted' })
    expect(Object.keys(wrapper.emitted())).toEqual(expect.arrayContaining(['updateStarted', 'update:items', 'updateFinished', 'growingStarted', 'growingFinished']))

    api.requestItems()
    expect(api.getGrowingInfo()).toEqual({ actual: 5, total: 5 })
    expect(wrapper.emitted('updateStarted')?.filter(([event]) => (event as Ui5ListBaseEvent).parameters.reason === 'Growing')).toHaveLength(2)
    wrapper.unmount()
  })

  it('requests another growing page when the scroll trigger enters the viewport', async () => {
    let intersect: ((entries: Array<{ target: Element, isIntersecting: boolean }>) => void) | undefined
    class MockIntersectionObserver {
      static latest: MockIntersectionObserver | undefined
      constructor(callback: (entries: Array<{ target: Element, isIntersecting: boolean }>) => void) {
        intersect = callback
        MockIntersectionObserver.latest = this
      }

      observe = vi.fn()
      disconnect = vi.fn()
    }
    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver)
    // the page scroll container has scrollbars, so the GrowingEnablement trigger is hidden and scrolling loads
    const scroller = document.body.appendChild(document.createElement('div'))
    scroller.style.overflowY = 'auto'
    Object.defineProperty(scroller, 'scrollHeight', { configurable: true, value: 2000 })
    Object.defineProperty(scroller, 'clientHeight', { configurable: true, value: 500 })
    const model = new JsonModel({ items: [{ id: 'first' }, { id: 'second' }, { id: 'third' }, { id: 'fourth' }] })
    const wrapper = mount(Ui5List, {
      props: {
        growing: true,
        growingScrollToLoad: true,
        growingThreshold: 2,
      },
      attachTo: scroller,
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    api.setModel(model).bindItems({ path: '/items', template: {} })
    await vi.waitFor(() => expect(api.getItems()).toHaveLength(2))
    await nextTick()
    await nextTick()
    await nextTick()
    const trigger = wrapper.get('.sapMListGrowingEnd').element
    expect(wrapper.get('.sapMGrowingList').attributes('style')).toContain('display: none')

    expect(MockIntersectionObserver.latest?.observe).toHaveBeenCalledWith(trigger)
    intersect?.([{ target: trigger, isIntersecting: true }])
    await nextTick()
    await nextTick()

    expect(api.getGrowingInfo()).toEqual({ actual: 4, total: 4 })
    expect(wrapper.emitted('growingStarted')).toHaveLength(1)
    expect(wrapper.emitted('growingFinished')?.[0]?.[0]).toMatchObject({ parameters: { actual: 4, total: 4 } })
    expect(wrapper.find('.sapMGrowingList').exists()).toBe(false)
    wrapper.unmount()
    vi.unstubAllGlobals()
    scroller.remove()
  })

  it('requests only the visible growing range from asynchronous model bindings', async () => {
    const contexts = Array.from({ length: 4 }, (_, index) => ({
      getPath: () => `/items/${index}`,
      getObject: () => ({ id: `item-${index + 1}`, title: `Item ${index + 1}` }),
    }))
    const createdControls: Array<{ id: string }> = []
    const binding = {
      getLength: () => contexts.length,
      requestContexts: vi.fn(async (_start: number, length: number) => contexts.slice(0, length)),
      destroy: vi.fn(),
    }
    const model = { bindList: vi.fn(() => binding) }
    const wrapper = mount(Ui5ListBase, { props: { growing: true, growingThreshold: 2 } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    api.setModel(model).bindItems({
      path: '/items',
      factory: (id) => {
        const control = { id }
        createdControls.push(control)
        return control
      },
    })
    await vi.waitFor(() => expect(api.getItems()).toHaveLength(2))
    const firstControl = dataItem(api.getItems()[0])?.control
    expect(binding.requestContexts).toHaveBeenNthCalledWith(1, 0, 2)
    expect(api.getGrowingInfo()).toEqual({ actual: 2, total: 4 })

    api.requestItems(1)
    await vi.waitFor(() => expect(api.getItems()).toHaveLength(3))
    expect(binding.requestContexts).toHaveBeenNthCalledWith(2, 0, 3)
    expect(api.getGrowingInfo()).toEqual({ actual: 3, total: 4 })
    expect(createdControls).toHaveLength(3)
    expect(dataItem(api.getItems()[0])?.control).toBe(firstControl)
    expect(wrapper.emitted('growingStarted')?.[0]?.[0]).toMatchObject({ parameters: { actual: 2, total: 4 } })
    expect(wrapper.emitted('growingFinished')?.[0]?.[0]).toMatchObject({ parameters: { actual: 3, total: 4 } })
    wrapper.unmount()
  })

  it('loads upwards at the top and preserves the visible scroll position as items are added', async () => {
    let intersect: ((entries: Array<{ target: Element, isIntersecting: boolean }>) => void) | undefined
    class MockIntersectionObserver {
      static latest: MockIntersectionObserver | undefined
      constructor(callback: (entries: Array<{ target: Element, isIntersecting: boolean }>) => void) {
        intersect = callback
        MockIntersectionObserver.latest = this
      }

      observe = vi.fn()
      disconnect = vi.fn()
    }
    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver)
    const model = new JsonModel({ items: [{ id: 'first' }, { id: 'second' }, { id: 'third' }, { id: 'fourth' }] })
    const scrollContainer = document.createElement('div')
    scrollContainer.style.overflowY = 'auto'
    Object.defineProperty(scrollContainer, 'clientHeight', { configurable: true, value: 100 })
    Object.defineProperty(scrollContainer, 'scrollHeight', {
      configurable: true,
      get: () => 400 + scrollContainer.querySelectorAll('[data-list-index]').length * 50,
    })
    Object.defineProperty(scrollContainer, 'scrollTop', { configurable: true, writable: true, value: 0 })
    document.body.append(scrollContainer)
    const wrapper = mount(Ui5List, {
      attachTo: scrollContainer,
      props: {
        growing: true,
        growingScrollToLoad: true,
        growingDirection: 'Upwards',
        growingThreshold: 2,
      },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    api.setModel(model).bindItems({ path: '/items', template: {} })
    await vi.waitFor(() => expect(api.getItems()).toHaveLength(2))
    await nextTick()
    await nextTick()
    const topSentinel = wrapper.get('.sapMListGrowingStart').element

    expect(scrollContainer.scrollTop).toBe(400)
    expect(MockIntersectionObserver.latest?.observe).toHaveBeenCalledWith(topSentinel)
    scrollContainer.scrollTop = 0
    intersect?.([{ target: topSentinel, isIntersecting: true }])
    await nextTick()
    await nextTick()

    expect(api.getGrowingInfo()).toEqual({ actual: 4, total: 4 })
    expect(scrollContainer.scrollTop).toBe(100)
    expect(wrapper.emitted('growingStarted')).toHaveLength(1)
    wrapper.unmount()
    scrollContainer.remove()
    vi.unstubAllGlobals()
  })

  it('returns null for disabled growing info and rejects invalid item requests', () => {
    const wrapper = mount(Ui5List, { props: { items: [{ id: 'first', title: 'First' }] } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    expect(api.getGrowingInfo()).toBeNull()
    expect(() => api.requestItems()).toThrow('The prerequisites to use \'requestItems\' are not met.')
    wrapper.unmount()

    const growingWrapper = mount(Ui5List, { props: { growing: true, items: [{ id: 'first', title: 'First' }] } })
    const growingApi = growingWrapper.vm as unknown as Ui5ListBasePublicApi
    expect(growingApi.getGrowingInfo()).toEqual({ actual: 1, total: 1 })
    growingApi.requestItems()
    expect(growingApi.getGrowingInfo()).toEqual({ actual: 1, total: 1 })
    expect(() => growingApi.requestItems(0)).toThrow('The prerequisites to use \'requestItems\' are not met.')
    expect(() => growingApi.requestItems(1.5)).toThrow('growingThreshold must be an integer.')
    expect(() => growingApi.requestItems('2' as never)).toThrow('growingThreshold must be an integer.')
    expect(growingApi.getGrowingInfo()).toEqual({ actual: 1, total: 1 })
    growingWrapper.unmount()
  })

  it('scrolls to visible items and clamps SAP index values without requesting more rows', async () => {
    const model = new JsonModel({
      items: [
        { id: 'first', title: 'First' },
        { id: 'second', title: 'Second' },
        { id: 'third', title: 'Third' },
        { id: 'fourth', title: 'Fourth' },
      ],
    })
    const scrollContainer = document.createElement('div')
    scrollContainer.style.overflowY = 'auto'
    document.body.append(scrollContainer)
    const wrapper = mount(Ui5List, {
      attachTo: scrollContainer,
      props: {
        growing: true,
        growingThreshold: 2,
      },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi
    api.setModel(model).bindItems({ path: '/items', template: {} })
    await vi.waitFor(() => expect(api.getItems()).toHaveLength(2))
    const firstRow = wrapper.get('[data-list-index="0"]').element as HTMLElement
    const secondRow = wrapper.get('[data-list-index="1"]').element as HTMLElement
    const firstScrollIntoView = vi.fn()
    const secondScrollIntoView = vi.fn()
    firstRow.scrollIntoView = firstScrollIntoView
    secondRow.scrollIntoView = secondScrollIntoView

    try {
      await api.scrollToIndex(3)
      await api.scrollToIndex(-1)
      await api.scrollToIndex(100)
      expect(firstScrollIntoView).not.toHaveBeenCalled()
      expect(secondScrollIntoView).toHaveBeenCalledTimes(3)
      expect(secondScrollIntoView).toHaveBeenCalledWith({ block: 'nearest' })
      expect(api.getGrowingInfo()).toEqual({ actual: 2, total: 4 })
    }
    finally {
      wrapper.unmount()
      scrollContainer.remove()
    }
  })

  it('rejects scrollToIndex when the list has no scrollable ancestor', async () => {
    const wrapper = mount(Ui5List, { props: { items: [{ id: 'first', title: 'First' }] } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    await expect(api.scrollToIndex(0)).rejects.toThrow()
    wrapper.unmount()
  })

  it('reports the SAP accessibility description for selectable and deletable lists', () => {
    const wrapper = mount(Ui5List, { props: { mode: 'MultiSelect', items: [{ id: 'first', title: 'First' }] } })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    expect(api.getAccessibilityInfo()).toEqual({ description: 'Contains Multi-Selectable Items .', focusable: true })
    api.setMode('SingleSelect')
    expect(api.getAccessibilityInfo().description).toBe('Contains Selectable Items .')
    api.setMode('Delete')
    expect(api.getAccessibilityInfo().description).toBe('Contains Deletable Items .')
    wrapper.unmount()

    const emptyWrapper = mount(Ui5List, { props: { mode: 'Delete', items: [] } })
    expect((emptyWrapper.vm as unknown as Ui5ListBasePublicApi).getAccessibilityInfo()).toEqual({ description: '', focusable: true })
    emptyWrapper.unmount()
  })

  it('includes required state but does not announce static group headers as binding grouping', () => {
    const requiredLabel = document.createElement('label')
    requiredLabel.htmlFor = 'a11y-required-list'
    requiredLabel.classList.add('sapMLabelRequired')
    document.body.append(requiredLabel)
    const wrapper = mount(Ui5ListBase, {
      attachTo: document.body,
      props: { id: 'a11y-required-list', mode: 'MultiSelect', ariaRole: 'list' },
      slots: {
        itemControls: () => [
          h(Ui5GroupHeaderListItem, { id: 'a11y-group-header', title: 'Group' }),
          h(Ui5DisplayListItem, { id: 'a11y-group-item', label: 'Item', value: 'Value' }),
        ],
      },
    })
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    expect(api.getAccessibilityStates()).toBe('Required Contains Multi-Selectable Items . ')
    expect(api.getAccessibilityType()).toBe('List Box')
    expect(api.getAccessibilityInfo()).toEqual({ description: 'Required Contains Multi-Selectable Items .', focusable: true })
    wrapper.unmount()
    requiredLabel.remove()
  })

  it('announces grouping only when the bound items binding reports it', async () => {
    const context = { getObject: () => ({ id: 'grouped-item', title: 'Grouped item' }), getPath: () => '/items/0' }
    const binding = {
      isGrouped: () => true,
      getLength: () => 1,
      requestContexts: async () => [context],
    }
    const model = { version: 'v4', bindList: () => binding }
    const wrapper = mount(Ui5ListBase)
    const api = wrapper.vm as unknown as Ui5ListBasePublicApi

    api.setModel(model).bindItems({ path: '/items', template: {} })
    await vi.waitFor(() => expect(api.getItems()).toHaveLength(1))
    expect(api.getAccessibilityStates()).toBe('Grouped . ')
    wrapper.unmount()
  })
})
