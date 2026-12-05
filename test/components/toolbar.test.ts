import type { VNode } from 'vue'
import type { Ui5ToolbarPublicApi } from '../../packages/ui5-vue/src/ui5Toolbar'
import type { Ui5ToolbarSeparatorPublicApi } from '../../packages/ui5-vue/src/ui5ToolbarSeparator'
import type { Ui5ToolbarSpacerPublicApi } from '../../packages/ui5-vue/src/ui5ToolbarSpacer'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import Ui5Button from '../../packages/ui5-vue/src/Ui5Button.vue'
import { Ui5CustomData } from '../../packages/ui5-vue/src/ui5CustomData'
import Ui5Switch from '../../packages/ui5-vue/src/Ui5Switch.vue'
import Ui5Title from '../../packages/ui5-vue/src/Ui5Title.vue'
import Ui5Toolbar from '../../packages/ui5-vue/src/Ui5Toolbar.vue'
import Ui5ToolbarSeparator from '../../packages/ui5-vue/src/Ui5ToolbarSeparator.vue'
import Ui5ToolbarSpacer from '../../packages/ui5-vue/src/Ui5ToolbarSpacer.vue'

describe('sap.m.Toolbar', () => {
  it('implements inherited CustomData aggregation and data APIs', async () => {
    const wrapper = mount(Ui5Toolbar)
    const api = wrapper.vm
    const entry = new Ui5CustomData({ key: 'tracking-id', value: 'initial', writeToDom: true })

    expect(api.addCustomData(entry)).toBe(api.getInterface())
    expect(api.getCustomData()).toEqual([entry])
    expect(api.getAggregation('customData')).toEqual([entry])
    expect(entry.getParent()).toBe(api.getInterface())
    expect(api.data('tracking-id')).toBe('initial')
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()?.getAttribute('data-tracking-id')).toBe('initial')

    entry.setValue('updated')
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()?.getAttribute('data-tracking-id')).toBe('updated')
    expect(api.data()).toEqual({ 'tracking-id': 'updated' })
    expect(api.data('other', 'value', true)).toBe(api.getInterface())
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()?.getAttribute('data-other')).toBe('value')
    expect(api.removeCustomData(entry)).toBe(entry)
    expect(entry.getParent()).toBeNull()
    expect(api.data('tracking-id')).toBeNull()
    wrapper.unmount()
  })

  it('accepts customData settings and destroys entries through data(null)', () => {
    const wrapper = mount(Ui5Toolbar, { props: { customData: [{ key: 'from-prop', value: 42 }] } })
    const api = wrapper.vm
    const [entry] = api.getCustomData()

    expect(api.data('from-prop')).toBe(42)
    expect(api.data({ added: 'yes' })).toBe(api.getInterface())
    expect(api.data('added')).toBe('yes')
    expect(api.data(null)).toBe(api.getInterface())
    expect(api.getCustomData()).toEqual([])
    expect(entry.getParent()).toBeNull()

    api.addAggregation('customData', { key: 'generic', value: 'entry' })
    const [genericEntry] = api.getCustomData()
    expect(api.removeAggregation('customData', genericEntry)).toBe(genericEntry)
    api.addAggregation('customData', { key: 'destroyed', value: 'entry' })
    const [destroyedEntry] = api.getCustomData()
    expect(api.destroyAggregation('customData')).toBe(api.getInterface())
    expect(api.getCustomData()).toEqual([])
    expect(destroyedEntry.getParent()).toBeNull()
    wrapper.unmount()
  })

  it('manages inherited dependent ownership, ordering, and destruction', () => {
    const wrapper = mount(Ui5Toolbar)
    const api = wrapper.vm
    const createDependent = () => {
      let parent: unknown = null
      let aggregationName: string | undefined
      let destroyed = false
      return {
        getParent: () => parent,
        setParent: (value: unknown, name?: string) => {
          parent = value
          aggregationName = name
        },
        destroy: () => destroyed = true,
        state: () => ({ parent, aggregationName, destroyed }),
      }
    }
    const first = createDependent()
    const second = createDependent()

    expect(api.addDependent(first)).toBe(api.getInterface())
    expect(first.state()).toEqual({ parent: api.getInterface(), aggregationName: 'dependents', destroyed: false })
    api.insertDependent(second, 0)
    expect(api.getDependents()).toEqual([second, first])
    expect(api.indexOfDependent(first)).toBe(1)
    expect(api.removeDependent(second)).toBe(second)
    expect(second.state().parent).toBeNull()
    expect(api.destroyAggregation('dependents')).toBe(api.getInterface())
    expect(api.getDependents()).toEqual([])
    expect(first.state().destroyed).toBe(true)
    wrapper.unmount()
  })

  it('manages inherited single layoutData ownership and destruction', () => {
    const wrapper = mount(Ui5Toolbar)
    const api = wrapper.vm
    let parent: unknown = null
    let aggregationName: string | undefined
    let destroyed = false
    const layoutData = {
      getParent: () => parent,
      setParent: (value: unknown, name?: string) => {
        parent = value
        aggregationName = name
      },
      destroy: () => destroyed = true,
    }

    expect(api.setLayoutData(layoutData)).toBe(api.getInterface())
    expect(api.getAggregation('layoutData')).toBe(layoutData)
    expect(parent).toBe(api.getInterface())
    expect(aggregationName).toBe('layoutData')
    expect(api.destroyAggregation('layoutData')).toBe(api.getInterface())
    expect(api.getLayoutData()).toBeNull()
    expect(parent).toBeNull()
    expect(destroyed).toBe(true)
    wrapper.unmount()
  })

  it('manages inherited dragDropConfig ownership and generic aggregation calls', () => {
    const wrapper = mount(Ui5Toolbar)
    const api = wrapper.vm
    const createConfig = () => {
      let parent: unknown = null
      let aggregationName: string | undefined
      let destroyed = false
      return {
        getParent: () => parent,
        setParent: (value: unknown, name?: string) => {
          parent = value
          aggregationName = name
        },
        destroy: () => destroyed = true,
        state: () => ({ parent, aggregationName, destroyed }),
      }
    }
    const first = createConfig()
    const second = createConfig()

    expect(api.addAggregation('dragDropConfig', first)).toBe(api.getInterface())
    expect(first.state()).toEqual({ parent: api.getInterface(), aggregationName: 'dragDropConfig', destroyed: false })
    api.insertDragDropConfig(second, 0)
    expect(api.getAggregation('dragDropConfig')).toEqual([second, first])
    expect(api.indexOfDragDropConfig(first)).toBe(1)
    expect(api.removeAllAggregation('dragDropConfig')).toEqual([second, first])
    expect(first.state().parent).toBeNull()
    api.setAggregation('dragDropConfig', [first])
    expect(api.destroyAggregation('dragDropConfig')).toBe(api.getInterface())
    expect(first.state().destroyed).toBe(true)
    wrapper.unmount()
  })

  it('resolves inherited fieldHelpDisplay association IDs', () => {
    const wrapper = mount(Ui5Toolbar)
    const api = wrapper.vm
    const fieldHelp = { getId: () => 'field-help-element' }

    expect(api.getFieldHelpDisplay()).toBeNull()
    expect(api.setFieldHelpDisplay(fieldHelp)).toBe(api.getInterface())
    expect(api.getFieldHelpDisplay()).toBe('field-help-element')
    expect(api.setFieldHelpDisplay('external-field-help')).toBe(api.getInterface())
    expect(api.getFieldHelpDisplay()).toBe('external-field-help')
    expect(api.setFieldHelpDisplay(null)).toBe(api.getInterface())
    expect(api.getFieldHelpDisplay()).toBeNull()
    expect(() => api.setFieldHelpDisplay(42 as never)).toThrow(TypeError)
    wrapper.unmount()
  })

  it('binds browser events and event delegates to the current root', async () => {
    const wrapper = mount(Ui5Toolbar)
    const api = wrapper.vm
    const listener = { browserThis: null as unknown, delegatedThis: null as unknown, browserEvents: 0, delegatedEvents: 0, afterRendering: 0 }
    const browserHandler = function (this: unknown) {
      listener.browserThis = this
      listener.browserEvents++
    }
    const delegate = {
      onfocusin(this: unknown) {
        listener.delegatedThis = this
        listener.delegatedEvents++
      },
      onAfterRendering() {
        listener.afterRendering++
      },
    }

    api.attachBrowserEvent('click.toolbar', browserHandler, listener)
    api.addEventDelegate(delegate, listener)
    api.getDomRef()?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    api.getDomRef()?.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
    expect(listener.browserThis).toBe(listener)
    expect(listener.delegatedThis).toBe(listener)
    expect(listener.browserEvents).toBe(1)
    expect(listener.delegatedEvents).toBe(1)
    api.setVisible(false)
    await wrapper.vm.$nextTick()
    expect(listener.afterRendering).toBeGreaterThan(0)
    api.setVisible(true)
    await wrapper.vm.$nextTick()
    api.getDomRef()?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(listener.browserEvents).toBe(2)

    api.detachBrowserEvent('click.toolbar', browserHandler, listener)
    api.removeEventDelegate(delegate)
    api.getDomRef()?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    api.getDomRef()?.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
    expect(listener.browserEvents).toBe(2)
    expect(listener.delegatedEvents).toBe(1)
    wrapper.unmount()
  })

  it('destroys the public control idempotently and releases managed children', async () => {
    const wrapper = mount(Ui5Toolbar)
    const api = wrapper.vm
    const customData = new Ui5CustomData({ key: 'dispose', value: true })
    let dependentDestroyed = false
    let lifecycleDuringDependentDestroy: [boolean, boolean] | undefined
    const dependent = { destroy: () => {
      dependentDestroyed = true
      lifecycleDuringDependentDestroy = [api.isDestroyStarted(), api.isDestroyed()]
    } }
    api.addCustomData(customData).addDependent(dependent)

    expect(api.isDestroyStarted()).toBe(false)
    expect(api.isDestroyed()).toBe(false)
    expect(api.getMetadata().getAllPublicMethods()).toContain('isDestroyStarted')
    expect(api.destroy()).toBe(api.getInterface())
    expect(lifecycleDuringDependentDestroy).toEqual([true, false])
    await wrapper.vm.$nextTick()
    expect(api.isDestroyStarted()).toBe(true)
    expect(api.isDestroyed()).toBe(true)
    expect(api.getDomRef()).toBeNull()
    expect(api.getParent()).toBeNull()
    expect(wrapper.find('.sapMIBar').exists()).toBe(false)
    expect(customData.getParent()).toBeNull()
    expect(dependentDestroyed).toBe(true)
    expect(api.destroy()).toBe(api.getInterface())
    wrapper.unmount()
  })

  it('binds and unbinds object, context, and element bindings', () => {
    const wrapper = mount(Ui5Toolbar)
    const api = wrapper.vm
    const context = { getPath: () => '/Orders/42', getObject: () => ({ id: 42 }) }
    let changeHandler: (() => void) | undefined
    let destroyed = false
    const binding = {
      getBoundContext: () => context,
      getPath: () => '/Orders/42',
      attachChange: (handler: () => void) => changeHandler = handler,
      detachChange: () => changeHandler = undefined,
      destroy: () => destroyed = true,
    }
    const model = { bindContext: vi.fn(() => binding) }

    api.setModel(model, 'sales')
    expect(api.bindContext({ path: 'sales>/Orders/42', parameters: { expand: 'customer' } })).toBe(api.getInterface())
    expect(model.bindContext).toHaveBeenCalledWith('/Orders/42', undefined, { expand: 'customer' })
    expect(api.getObjectBinding('sales')).toBe(binding)
    expect(api.getElementBinding('sales')).toBe(binding)
    expect(api.getBindingContextPath('sales')).toBe('/Orders/42')
    expect(api.getBindingContext('sales')?.getObject?.()).toEqual({ id: 42 })
    changeHandler?.()
    expect(api.unbindElement('sales')).toBe(api.getInterface())
    expect(api.getObjectBinding('sales')).toBeUndefined()
    expect(api.getBindingContext('sales')).toBeUndefined()
    expect(destroyed).toBe(true)
    wrapper.unmount()
  })

  it('binds toolbar properties to model values and supports two-way updates', () => {
    const wrapper = mount(Ui5Toolbar)
    const api = wrapper.vm
    let value = '24rem'
    let changeHandler: (() => void) | undefined
    const binding = {
      getExternalValue: () => value,
      getBindingMode: () => 'TwoWay' as const,
      setValue: vi.fn((next: unknown) => value = String(next)),
      attachChange: (handler: () => void) => changeHandler = handler,
      detachChange: () => changeHandler = undefined,
      destroy: vi.fn(),
    }
    const model = { bindProperty: vi.fn(() => binding) }

    api.setModel(model, 'layout')
    expect(api.bindProperty('width', 'layout>width')).toBe(api.getInterface())
    expect(model.bindProperty).toHaveBeenCalledWith('width', undefined, undefined)
    expect(api.getWidth()).toBe('24rem')
    expect(api.isBound('width')).toBe(true)
    expect(api.getBinding('width')).toBe(binding)

    value = '30rem'
    changeHandler?.()
    expect(api.getWidth()).toBe('30rem')
    api.setWidth('36rem')
    expect(binding.setValue).toHaveBeenCalledWith('36rem')
    expect(api.unbindProperty('width')).toBe(api.getInterface())
    expect(api.getWidth()).toBe('')
    expect(api.isBound()).toBe(false)
    expect(binding.destroy).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('binds multiple aggregations to model list contexts and resets them on unbind', async () => {
    const wrapper = mount(Ui5Toolbar)
    const api = wrapper.vm
    let contexts = [{ getObject: () => ({ text: 'First' }) }, { getObject: () => ({ text: 'Second' }) }]
    let changeHandler: (() => void) | undefined
    const binding = {
      getLength: () => contexts.length,
      getContexts: () => contexts,
      attachChange: (handler: () => void) => changeHandler = handler,
      detachChange: () => changeHandler = undefined,
      destroy: vi.fn(),
    }
    const model = { bindList: vi.fn(() => binding) }
    const factory = vi.fn((id: string, context: { getObject: () => { text: string } }) => h(Ui5Button, { id, text: context.getObject().text }))

    expect(api.bindAggregation('content', 'items', factory)).toBe(api.getInterface())
    api.setModel(model)
    await nextTick()
    expect(model.bindList).toHaveBeenCalledWith('items', undefined, undefined, undefined, undefined)
    expect(factory).toHaveBeenCalledTimes(2)
    expect(wrapper.findAllComponents(Ui5Button).map(button => button.props('text'))).toEqual(['First', 'Second'])
    expect(api.getBinding('content')).toBe(binding)
    expect(api.getBindingInfo('content')?.factory).toBe(factory)
    expect(api.getBindingInfo('content')?.binding).toBe(binding)
    expect(api.isBound('content')).toBe(true)

    contexts = [{ getObject: () => ({ text: 'Updated' }) }]
    changeHandler?.()
    await nextTick()
    expect(wrapper.findAllComponents(Ui5Button).map(button => button.props('text'))).toEqual(['Updated'])
    expect(api.unbindAggregation('content')).toBe(api.getInterface())
    await nextTick()
    expect(wrapper.findAllComponents(Ui5Button)).toHaveLength(0)
    expect(api.isBound('content')).toBe(false)
    expect(binding.destroy).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('finds aggregated managed objects with UI5 recursion and filtering semantics', () => {
    const wrapper = mount(Ui5Toolbar, { slots: { default: () => h(Ui5Button, { id: 'button-child' }) } })
    const api = wrapper.vm
    const leaf = { getId: () => 'leaf', getMetadata: () => ({ getAllAggregations: () => ({}) }) }
    const nested = {
      getId: () => 'nested',
      getMetadata: () => ({ getAllAggregations: () => ({ items: { multiple: true } }) }),
      getAggregation: () => [leaf],
    }
    const sibling = { getId: () => 'sibling' }
    api.addDependent(nested)
    api.addDependent(sibling)

    const shallowIds = api.findAggregatedObjects().map(value => (value as { getId: () => string }).getId())
    const recursiveIds = api.findAggregatedObjects(true).map(value => (value as { getId: () => string }).getId())
    const filteredIds = api.findElements(true, value => (value as { getId: () => string }).getId() !== 'nested').map(value => (value as { getId: () => string }).getId())
    expect(shallowIds).toContain('sibling')
    expect(shallowIds).toContain('button-child')
    expect(recursiveIds).toEqual(expect.arrayContaining(['sibling', 'nested', 'leaf', 'button-child']))
    expect(filteredIds).toContain('leaf')
    expect(filteredIds).not.toContain('nested')
    wrapper.unmount()
  })

  it('applies ManagedObject settings across properties, aggregations, associations and events', () => {
    const wrapper = mount(Ui5Toolbar, { props: { id: 'settings-toolbar' } })
    const api = wrapper.vm
    const onPress = vi.fn()

    expect(api.applySettings({
      id: 'settings-toolbar',
      width: '28rem',
      ariaLabelledBy: ['title', 'description'],
      customData: [{ key: 'source', value: 'settings' }],
      press: onPress,
    })).toBe(api.getInterface())
    expect(api.getWidth()).toBe('28rem')
    expect(api.getAriaLabelledBy()).toEqual(['title', 'description'])
    expect(api.data('source')).toBe('settings')
    api.firePress()
    expect(onPress).toHaveBeenCalledOnce()
    expect(() => api.applySettings({ unknownSetting: true })).toThrow('Unknown setting "unknownSetting"')
    expect(() => api.applySettings({ id: 'different-id' })).toThrow('id setting cannot be changed')
    wrapper.unmount()
  })

  it('places the mounted toolbar at a DOM target with Control positioning semantics', async () => {
    const host = document.createElement('div')
    host.id = 'toolbar-place-target'
    document.body.appendChild(host)
    const wrapper = mount(Ui5Toolbar, { attachTo: host })
    const api = wrapper.vm
    const root = api.getDomRef()
    const first = document.createElement('span')
    const last = document.createElement('span')
    host.append(first, last)

    expect(api.placeAt('toolbar-place-target', 'first')).toBe(api.getInterface())
    await nextTick()
    expect(host.firstElementChild).toBe(root)
    api.placeAt(host, 1)
    await nextTick()
    expect(host.children[1]).toBe(root)
    api.placeAt(host, 'only')
    await nextTick()
    expect([...host.children]).toEqual([root])
    expect(() => api.placeAt('missing-toolbar-place-target')).toThrow('existing DOM target')
    wrapper.unmount()
    host.remove()
  })

  it('clones Toolbar properties and children using ManagedObject clone options', () => {
    const wrapper = mount(Ui5Toolbar, {
      props: { id: 'toolbar-source', width: '32rem', ariaLabelledBy: ['toolbar-source-label'] },
      slots: { default: () => h(Ui5Button, { id: 'toolbar-source-button' }) },
    })
    const api = wrapper.vm
    const cloned = api.clone('copy')
    const clonedContent = (cloned.children as { default: () => VNode[] }).default()

    expect(cloned.props?.id).toBe('toolbar-source-copy')
    expect(cloned.props?.width).toBe('32rem')
    expect(cloned.props?.ariaLabelledBy).toEqual(['toolbar-source-label'])
    expect(clonedContent[0]?.props?.id).toBe('toolbar-source-button-copy')

    const childless = api.clone('empty', undefined, {})
    expect((childless.children as { default?: () => VNode[] } | null)?.default).toBeUndefined()
    expect(childless.props?.customData).toEqual([])
    expect(childless.props?.ariaLabelledBy).toEqual([])
    const context = { getPath: () => '/source' }
    api.setBindingContext(context, 'named')
    const contextClone = mount(api.clone('context-copy'))
    expect((contextClone.vm as unknown as Ui5ToolbarPublicApi).getBindingContext('named')).toBe(context)
    contextClone.unmount()

    let boundWidth = '40rem'
    const boundProperty = { getExternalValue: () => boundWidth }
    const model = { bindProperty: vi.fn(() => boundProperty) }
    api.setModel(model)
    api.bindProperty('width', 'width')
    const boundClone = mount(api.clone('bound-copy'))
    expect(model.bindProperty).toHaveBeenCalledTimes(2)
    expect((boundClone.vm as unknown as Ui5ToolbarPublicApi).getWidth()).toBe(boundWidth)
    boundWidth = '44rem'
    api.unbindProperty('width')
    boundClone.unmount()
    wrapper.unmount()
  })

  it('reports focusability from its active focus target and blocked state', async () => {
    const wrapper = mount(Ui5Toolbar, { attachTo: document.body, props: { active: true } })
    const api = wrapper.vm
    const focusTarget = api.getFocusDomRef()!
    vi.spyOn(focusTarget, 'getBoundingClientRect').mockReturnValue({ x: 1, y: 1, left: 1, top: 1, right: 21, bottom: 21, width: 20, height: 20, toJSON: () => ({}) })

    expect(api.isFocusable()).toBe(true)
    api.setBlocked(true)
    expect(api.isFocusable()).toBe(false)
    api.setBlocked(false).setEnabled(false)
    await wrapper.vm.$nextTick()
    expect(api.isFocusable()).toBe(false)
    wrapper.unmount()
  })

  it('implements inherited Control busy APIs with delayed indicator and block layers', async () => {
    const wrapper = mount(Ui5Toolbar, { props: { id: 'busy-toolbar', busyIndicatorDelay: 0 } })
    const api = wrapper.vm
    expect(api.getBlocked()).toBe(false)
    expect(api.getBusy()).toBe(false)
    expect(api.isBusy()).toBe(false)
    expect(api.getBusyIndicatorDelay()).toBe(0)
    expect(api.getBusyIndicatorSize()).toBe('Medium')
    expect(api.getProperty('blocked')).toBe(false)
    expect(api.getProperty('busy')).toBe(false)

    api.setBusyIndicatorSize('Small').setBusy(true).setBusy(true)
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()?.classList.contains('sapUiLocalBusy')).toBe(true)
    expect(api.getDomRef()?.getAttribute('aria-busy')).toBe('true')
    expect(wrapper.get('.sapUiBlockLayer').attributes('id')).toBe('busy-toolbar-busyIndicator')
    expect(wrapper.get('.sapUiBlockLayer').classes()).toContain('sapUiLocalBusyIndicator')
    expect(wrapper.findAll('.sapUiBlockLayer')).toHaveLength(1)
    expect(wrapper.get('.sapUiBlockLayer').attributes('role')).toBe('progressbar')
    expect(wrapper.get('.sapUiBlockLayer').attributes('aria-label')).toBe('Busy')
    expect(wrapper.get('.sapUiBlockLayer').attributes('aria-valuetext')).toBe('Please wait')
    expect(wrapper.get('.sapUiLocalBusyIndicatorAnimation').classes()).toContain('sapUiLocalBusyIndicatorAnimSmall')
    expect(wrapper.emitted('update:busy')).toEqual([[true]])
    expect(wrapper.emitted('update:busyIndicatorSize')).toEqual([['Small']])

    api.setProperty('busy', false).setBlocked(true)
    await wrapper.vm.$nextTick()
    expect(api.isBusy()).toBe(false)
    expect(api.getDomRef()?.hasAttribute('aria-busy')).toBe(false)
    expect(wrapper.get('#busy-toolbar-blockedLayer').classes()).toContain('sapUiBlockLayerOnly')
    expect(wrapper.emitted('update:blocked')).toEqual([[true]])
    expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(false)
    api.setBusyIndicatorDelay(-1)
    expect(api.getBusyIndicatorDelay()).toBe(-1)
    wrapper.unmount()
  })

  it('renders content, SAP defaults, design/style classes and control metadata', () => {
    const wrapper = mount(Ui5Toolbar, { slots: { default: '<button class="toolbar-action">Create</button>' } })
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMIBar', 'sapMTB', 'sapMTBNewFlex', 'sapMTBStandard', 'sapMTB-Auto-CTX', 'sapMTBInactive']))
    expect(wrapper.get('.toolbar-action').classes()).toEqual(expect.arrayContaining(['sapMBarChild', 'sapMBarChildFirstChild']))
    expect(wrapper.get('.toolbar-action').text()).toBe('Create')
    expect(wrapper.attributes('role')).toBeUndefined()
    expect(wrapper.vm.getMetadata().getName()).toBe('sap.m.Toolbar')
    expect(wrapper.vm.getIdForLabel()).toBe(wrapper.vm.getId())
    expect(wrapper.vm.getOriginInfo('active')).toBeNull()
  })

  it('applies the Toolbar accessibility role only when two interactive children are present', async () => {
    const single = mount(Ui5Toolbar, { slots: { default: () => h(Ui5Switch) } })
    await single.vm.$nextTick()
    expect(single.attributes('role')).toBeUndefined()

    const multiple = mount(Ui5Toolbar, {
      slots: { default: () => [h(Ui5Switch), h(Ui5Button, { text: 'Create' })] },
    })
    await multiple.vm.$nextTick()
    expect(multiple.attributes('role')).toBe('toolbar')

    const hidden = mount(Ui5Toolbar, {
      slots: { default: () => [h(Ui5Switch, { visible: false }), h(Ui5Button, { text: 'Create' })] },
    })
    await hidden.vm.$nextTick()
    expect(hidden.attributes('role')).toBeUndefined()
  })

  it('requires the IToolbarInteractiveControl method before counting a child', async () => {
    const IncompleteInterface = defineComponent({
      setup(_, { expose }) {
        expose({ isA: (name: string) => name === 'sap.m.IToolbarInteractiveControl', getVisible: () => true })
        return () => h('button', 'Incomplete')
      },
    })
    const wrapper = mount(Ui5Toolbar, {
      slots: { default: () => [h(IncompleteInterface), h(Ui5Button, { text: 'Create' })] },
    })

    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('role')).toBeUndefined()
  })

  it('finds the first visible content control implementing the ITitle interface', () => {
    const CustomTitle = Object.assign(defineComponent({
      name: 'CustomToolbarTitle',
      props: { id: { type: String, required: true }, visible: { type: Boolean, default: true } },
      setup: () => () => h('h2'),
    }), {
      getMetadata: () => ({ isInstanceOf: (name: string) => name === 'sap.ui.core.ITitle' }),
    })
    const wrapper = mount(Ui5Toolbar, {
      slots: {
        default: () => [
          h(CustomTitle, { id: 'hidden-title', visible: false }),
          h(Ui5Button, { id: 'action', text: 'Create' }),
          h(CustomTitle, { id: 'toolbar-title' }),
          h(Ui5Title, { id: 'later-title', text: 'Later title' }),
        ],
      },
    })

    expect((wrapper.vm.getTitleControl() as { props?: { id?: string } } | null | undefined)?.props?.id).toBe('toolbar-title')
    expect(wrapper.vm.getTitleId()).toBe('toolbar-title')
  })

  it('uses ToolbarSpacer to separate toolbar actions and switches to a fixed width', async () => {
    const wrapper = mount(Ui5Toolbar, {
      slots: {
        default: () => [
          h('button', { class: 'first-action' }, 'Create'),
          h(Ui5ToolbarSpacer, { id: 'action-spacer' }),
          h('button', { class: 'last-action' }, 'Settings'),
        ],
      },
    })
    const spacer = wrapper.get('#action-spacer')

    expect(spacer.classes()).toEqual(expect.arrayContaining(['sapMTBSpacer', 'sapMTBSpacerFlex']))
    expect(wrapper.element.children[0]).toBe(wrapper.get('.first-action').element)
    expect(wrapper.element.children[2]).toBe(wrapper.get('.last-action').element)

    const spacerApi = wrapper.getComponent(Ui5ToolbarSpacer).vm as unknown as Ui5ToolbarSpacerPublicApi
    spacerApi.setWidth('4rem')
    await wrapper.vm.$nextTick()

    expect(spacer.classes()).toContain('sapMTBSpacer')
    expect(spacer.classes()).not.toContain('sapMTBSpacerFlex')
    expect((spacer.element as HTMLElement).style.width).toBe('4rem')
  })

  it('keeps ToolbarSeparator between neighboring actions and preserves the slot when hidden', async () => {
    const wrapper = mount(Ui5Toolbar, {
      slots: {
        default: () => [
          h('button', { class: 'before-separator' }, 'Create'),
          h(Ui5ToolbarSeparator, { id: 'toolbar-section-separator' }),
          h('button', { class: 'after-separator' }, 'Settings'),
        ],
      },
    })
    const separator = wrapper.getComponent(Ui5ToolbarSeparator)
    const separatorElement = wrapper.get('#toolbar-section-separator')

    expect(separatorElement.attributes('role')).toBe('separator')
    expect(separatorElement.classes()).toContain('sapMTBSeparator')
    expect([...wrapper.element.children]).toEqual([
      wrapper.get('.before-separator').element,
      separatorElement.element,
      wrapper.get('.after-separator').element,
    ])

    ;(separator.vm as unknown as Ui5ToolbarSeparatorPublicApi).setVisible(false)
    await wrapper.vm.$nextTick()

    expect(wrapper.find('#toolbar-section-separator').exists()).toBe(false)
    expect(wrapper.find('#sap-ui-invisible-toolbar-section-separator').classes()).toContain('sapUiHiddenPlaceholder')
    expect(wrapper.find('.before-separator').exists()).toBe(true)
    expect(wrapper.find('.after-separator').exists()).toBe(true)
  })

  it('maps width, height, active design, style and labelled-by to SAP classes and ARIA', async () => {
    const wrapper = mount(Ui5Toolbar, {
      props: { width: '40rem', height: '3rem', active: true, design: 'Solid', style: 'Clear', ariaHasPopup: 'dialog', ariaLabelledBy: ['toolbar-label'] },
    })
    expect(wrapper.attributes('style')).toContain('width: 40rem')
    expect(wrapper.attributes('style')).toContain('height: 3rem')
    expect(wrapper.classes()).toContain('sapMTB-Solid-CTX')
    expect(wrapper.classes()).toContain('sapMTBClear')
    expect(wrapper.attributes('role')).toBeUndefined()
    expect(wrapper.get('.sapMTBActiveButton').attributes('aria-haspopup')).toBe('dialog')
    expect(wrapper.get('.sapMTBActiveButton').attributes('aria-labelledby')).toBe('toolbar-label')
    wrapper.vm.setDesign('Info')
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:design')).toEqual([['Info']])
    expect(wrapper.classes()).toContain('sapMTB-Info-CTX')
  })

  it('implements the inherited IBar context and HTML tag methods', async () => {
    const wrapper = mount(Ui5Toolbar)

    expect(wrapper.vm.isContextSensitive()).toBe(true)
    expect(wrapper.vm.getHTMLTag()).toBe('Div')
    expect(wrapper.element.tagName).toBe('DIV')
    wrapper.vm.setHTMLTag('section')
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.getHTMLTag()).toBe('section')
    expect(wrapper.element.tagName).toBe('SECTION')

    wrapper.vm.setDesign('Solid')
    expect(wrapper.vm.isContextSensitive()).toBe(false)
    wrapper.vm.setDesign('Info', true).setDesign('Solid').setDesign('Auto')
    expect(wrapper.vm.getActiveDesign()).toBe('Info')
  })

  it('applies the inherited IBar page context tag and classes', async () => {
    const wrapper = mount(Ui5Toolbar)
    const api = wrapper.vm

    expect(api._getContextOptions('header')).toEqual({
      contextClass: 'sapMHeader-CTX',
      internalAriaLabel: 'BAR_ARIA_DESCRIPTION_HEADER',
      tag: 'Header',
    })
    expect(api._getContextOptions('unknown')).toBeNull()
    expect(api.applyTagAndContextClassFor('header').getHTMLTag()).toBe('Header')
    await wrapper.vm.$nextTick()
    expect(wrapper.element.tagName).toBe('HEADER')
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMIBar-CTX', 'sapMHeader-CTX']))

    api.setDesign('Solid')
    api.applyTagAndContextClassFor('footer')
    await wrapper.vm.$nextTick()
    expect(wrapper.element.tagName).toBe('FOOTER')
    expect(wrapper.classes()).toContain('sapMIBar-CTX')
    expect(wrapper.classes()).not.toContain('sapMFooter-CTX')
    // @ts-expect-error an unknown context falls back to the default tag
    expect(api._applyTag('unknown').getHTMLTag()).toBe('Footer')
    expect(api.getHTMLTag()).toBe('Footer')
  })

  it('shares validateFieldGroup registrations with EventProvider and reports listeners', () => {
    const wrapper = mount(Ui5Toolbar, { props: { onValidateFieldGroup: vi.fn() } })
    const api = wrapper.vm
    const handler = vi.fn()

    expect(api.getMetadata().getAllPublicMethods()).toContain('hasListeners')
    expect(api.hasListeners('')).toBe(false)
    expect(api.hasListeners('custom')).toBe(false)
    expect(api.hasListeners('validateFieldGroup')).toBe(true)

    api.attachEvent('validateFieldGroup', handler)
    api.fireEvent('validateFieldGroup', { fieldGroupIds: ['toolbar'] })
    expect(handler).toHaveBeenCalledOnce()
    expect(wrapper.emitted('validateFieldGroup')).toHaveLength(1)
    api.detachValidateFieldGroup(handler)
    expect(api.hasListeners('validateFieldGroup')).toBe(true)
    api.fireValidateFieldGroup({ fieldGroupIds: [] })
    expect(handler).toHaveBeenCalledOnce()

    wrapper.unmount()
    expect(api.hasListeners('validateFieldGroup')).toBe(false)
  })

  it('resolves its managed parent and inherited label and tooltip APIs', () => {
    const parent = mount(Ui5Toolbar)
    const parentApi = parent.vm.getInterface()
    const wrapper = mount(Ui5Toolbar, { props: { managedParent: parentApi } })
    expect(wrapper.vm.getParent()).toBe(parentApi)
    expect(wrapper.vm.getIdForLabel()).toBe(wrapper.vm.getId())
    wrapper.vm.setTooltip('Toolbar help')
    expect(wrapper.vm.getTooltip_AsString()).toBe('Toolbar help')
    expect(wrapper.vm.getTooltip_Text()).toBe('Toolbar help')
    expect(wrapper.vm.destroyTooltip().getTooltip()).toBeNull()
    wrapper.unmount()
    parent.unmount()
  })

  it('manages TooltipBase objects as an inherited aggregation', () => {
    let parent: unknown = null
    let parentAggregation: string | undefined
    const destroy = vi.fn()
    const tooltip = {
      getText: () => 'Help text',
      getParent: () => parent,
      setParent: (value: unknown, aggregationName?: string) => {
        parent = value
        parentAggregation = aggregationName
      },
      destroy,
    }
    const wrapper = mount(Ui5Toolbar)
    const api = wrapper.vm
    api.setTooltip(tooltip)

    expect(api.getTooltip()).toBe(tooltip)
    expect(api.getAggregation('tooltip')).toBe(tooltip)
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(api.getTooltip_Text()).toBe('Help text')
    expect(wrapper.attributes('title')).toBeUndefined()
    expect((parent as { getId: () => string }).getId()).toBe(api.getId())
    expect(parentAggregation).toBe('tooltip')

    api.destroyAggregation('tooltip')
    expect(destroy).toHaveBeenCalledOnce()
    expect(parent).toBeNull()
    expect(api.getTooltip()).toBeNull()
    expect(wrapper.emitted('update:tooltip')).toEqual([[tooltip], [null]])
    wrapper.unmount()

    let initialParent: unknown = null
    const initialTooltip = {
      getText: () => 'Initial help',
      getParent: () => initialParent,
      setParent: (value: unknown) => initialParent = value,
      destroy: vi.fn(),
    }
    const initialWrapper = mount(Ui5Toolbar, { props: { tooltip: initialTooltip } })
    const initialApi = initialWrapper.vm
    expect((initialParent as { getId: () => string }).getId()).toBe(initialApi.getId())
    initialWrapper.unmount()
    expect(initialParent).toBeNull()
    expect(initialTooltip.destroy).toHaveBeenCalledOnce()
  })

  it('fires press only for an active enabled toolbar through pointer or keyboard', async () => {
    const wrapper = mount(Ui5Toolbar, { props: { active: true, onPress: () => undefined } })
    await wrapper.trigger('click')
    await wrapper.trigger('keydown', { key: 'Enter' })
    await wrapper.trigger('keydown', { key: ' ' })
    expect(wrapper.emitted('press')).toHaveLength(3)

    const disabled = mount(Ui5Toolbar, { props: { active: true, enabled: false, onPress: () => undefined } })
    await disabled.trigger('click')
    expect(disabled.emitted('press')).toBeUndefined()
    expect(disabled.get('.sapMTBActiveButton').attributes('disabled')).toBeDefined()
  })

  it('supports managed event listeners and association APIs', () => {
    const wrapper = mount(Ui5Toolbar, { props: { active: true } })
    const handler = () => undefined
    wrapper.vm.attachPress(handler)
    let eventSource: unknown
    wrapper.vm.attachEvent('press', (event) => {
      eventSource = event.getParameter('srcControl')
    })
    wrapper.vm.firePress()
    expect(wrapper.emitted('press')).toHaveLength(1)
    expect(eventSource).toBe(wrapper.vm.getInterface())
    expect(wrapper.vm.addAriaLabelledBy('heading').getAriaLabelledBy()).toEqual(['heading'])
    expect(wrapper.vm.removeAriaLabelledBy('heading')).toBe('heading')
    wrapper.vm.addAriaLabelledBy('heading')
    expect(wrapper.vm.removeAllAriaLabelledBy()).toEqual(['heading'])
    wrapper.vm.detachPress(handler)
    expect(wrapper.vm.getActiveDesign()).toBe('Auto')
  })

  it('matches EventProvider once, listener context, data, and preventDefault behavior', () => {
    const wrapper = mount(Ui5Toolbar)
    const api = wrapper.vm
    const listener = { calls: 0 }
    let receivedData: unknown
    const handler = function (this: typeof listener, event: { getId: () => string, getParameter: (name: string) => unknown, preventDefault: () => void }, data?: unknown) {
      this.calls++
      receivedData = data
      expect(event.getId()).toBe('custom')
      expect(event.getParameter('value')).toBe(42)
      event.preventDefault()
    }
    api.attachEvent('custom', { token: true }, handler, listener)
    expect(api.fireEvent('custom', { value: 42 }, true)).toBe(false)
    expect(listener.calls).toBe(1)
    expect(receivedData).toEqual({ token: true })
    api.detachEvent('custom', handler, listener)
    expect(api.fireEvent('custom')).toHaveProperty('getId')

    let onceCalls = 0
    api.attachEventOnce('once', () => onceCalls++)
    api.fireEvent('once')
    api.fireEvent('once')
    expect(onceCalls).toBe(1)
    let validationEvent: unknown
    api.attachValidationError((event) => {
      validationEvent = event
    })
    api.fireValidationError({ property: 'active' })
    expect((validationEvent as { getParameter: (name: string) => unknown }).getParameter('property')).toBe('active')
    expect(wrapper.emitted('validationError')).toHaveLength(1)
    wrapper.unmount()
  })

  it('uses SAP active-toolbar focus semantics and exposes focus/accessibility APIs', () => {
    const wrapper = mount(Ui5Toolbar, {
      attachTo: document.body,
      props: { id: 'active-toolbar', active: true, ariaLabelledBy: ['page-title'], ariaHasPopup: 'dialog' },
      slots: { default: '<span>Page actions</span>' },
    })
    const focusButton = wrapper.get('.sapMTBActiveButton')
    expect(focusButton.attributes('id')).toBe('sapMTBActiveButtonactive-toolbar')
    expect(focusButton.attributes('aria-haspopup')).toBe('dialog')
    expect(wrapper.vm.getFocusDomRef()).toBe(focusButton.element)
    expect(wrapper.vm.getFocusInfo()).toEqual({ id: 'sapMTBActiveButtonactive-toolbar' })
    expect(wrapper.vm.getAccessibilityInfo().children).toHaveLength(1)
    wrapper.vm.applyFocusInfo()
    expect(document.activeElement).toBe(focusButton.element)
    wrapper.unmount()
  })

  it('exposes managed content aggregation and generic property APIs', async () => {
    const wrapper = mount(Ui5Toolbar)
    const content = h('button', 'Action')
    wrapper.vm.addContent(content)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('button').text()).toBe('Action')
    expect(wrapper.vm.getAggregation('content')).toHaveLength(1)
    expect(wrapper.vm.indexOfContent(content)).toBe(0)
    wrapper.vm.setProperty('width', '32rem').setProperty('width', '32rem')
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.getProperty('width')).toBe('32rem')
    expect(wrapper.emitted('update:width')).toEqual([['32rem']])
    expect(() => wrapper.vm.getProperty('tooltip' as never)).toThrow(/Property "tooltip" does not exist in Control sap\.m\.Toolbar#/)
    expect(() => wrapper.vm.setProperty('tooltip' as never, 'Help')).toThrow(/Property "tooltip" does not exist in Control sap\.m\.Toolbar#/)
    expect(wrapper.vm.removeContent(0)).toBe(content)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('button').exists()).toBe(false)
    wrapper.vm.destroyContent()
    wrapper.unmount()
  })

  it('validates width and height as sap.ui.core.CSSSize and resets null height to its default', () => {
    const wrapper = mount(Ui5Toolbar, { props: { id: 'toolbar-size-validation', width: '32rem', height: '12rem' } })
    const api = wrapper.vm

    expect(() => api.setWidth('widest' as never)).toThrow(/expected sap\.ui\.core\.CSSSize for property "width" of sap\.m\.Toolbar#toolbar-size-validation/)
    expect(() => api.setHeight('tallest' as never)).toThrow(/expected sap\.ui\.core\.CSSSize for property "height" of sap\.m\.Toolbar#toolbar-size-validation/)
    expect(api.getWidth()).toBe('32rem')
    expect(api.getHeight()).toBe('12rem')
    expect(wrapper.emitted('update:width')).toBeUndefined()
    expect(wrapper.emitted('update:height')).toBeUndefined()

    api.setWidth(undefined as never)
    expect(api.getWidth()).toBe('')
    expect(wrapper.emitted('update:width')).toEqual([[null]])
    api.setHeight(null)
    expect(api.getHeight()).toBe('')
    expect(wrapper.emitted('update:height')).toEqual([['']])
    wrapper.unmount()
  })

  it('adds and removes a ToolbarSeparator through the managed content aggregation', async () => {
    const wrapper = mount(Ui5Toolbar, {
      slots: { default: () => [h('button', { class: 'managed-before' }, 'Create'), h('button', { class: 'managed-after' }, 'Settings')] },
    })
    const separator = h(Ui5ToolbarSeparator, { id: 'managed-separator' })

    wrapper.vm.addContent(separator)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('#managed-separator').attributes('role')).toBe('separator')
    expect(wrapper.get('#managed-separator').element.previousElementSibling).toBe(wrapper.get('.managed-after').element)

    expect(wrapper.vm.removeContent(separator)).toBe(separator)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('#managed-separator').exists()).toBe(false)
    expect(wrapper.find('.managed-before').exists()).toBe(true)
    expect(wrapper.find('.managed-after').exists()).toBe(true)
    wrapper.unmount()
  })

  it('keeps focus info on the internal button id and focuses the inactive root', () => {
    const wrapper = mount(Ui5Toolbar, { props: { id: 'inactive-toolbar' } })
    expect(wrapper.vm.getFocusInfo()).toEqual({ id: 'sapMTBActiveButtoninactive-toolbar' })
    expect(wrapper.vm.getFocusDomRef()).toBe(wrapper.element)
    wrapper.unmount()
  })

  it('propagates disabled state into direct child controls and supports toolbar arrow navigation', async () => {
    const disabled = mount(Ui5Toolbar, {
      props: { enabled: false },
      slots: { default: () => h(Ui5Button, { text: 'Create', enabled: true }) },
    })
    expect(disabled.get('button').attributes('disabled')).toBeDefined()

    const wrapper = mount(Ui5Toolbar, {
      attachTo: document.body,
      slots: { default: '<button>First</button><button>Second</button><button>Third</button>' },
    })
    const buttons = wrapper.findAll('button')
    ;(buttons[0].element as HTMLButtonElement).focus()
    await buttons[0].trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement).toBe(buttons[1].element)
    await buttons[1].trigger('keydown', { key: 'End' })
    expect(document.activeElement).toBe(buttons[1].element)
  })

  it('preserves input caret keys and matches Toolbar arrow navigation boundaries', async () => {
    const wrapper = mount(Ui5Toolbar, {
      attachTo: document.body,
      slots: { default: '<input id="toolbar-input" value="text"><button id="toolbar-next">Next</button>' },
    })
    const input = wrapper.get('#toolbar-input').element as HTMLInputElement
    const button = wrapper.get('#toolbar-next').element as HTMLButtonElement

    input.focus()
    input.setSelectionRange(1, 1)
    const caretEvent = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })
    input.dispatchEvent(caretEvent)
    expect(caretEvent.defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(input)

    const verticalCaretEvent = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })
    input.dispatchEvent(verticalCaretEvent)
    expect(verticalCaretEvent.defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(input)

    const homeEvent = new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true })
    input.dispatchEvent(homeEvent)
    expect(homeEvent.defaultPrevented).toBe(false)

    input.setSelectionRange(input.value.length, input.value.length)
    const boundaryEvent = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })
    input.dispatchEvent(boundaryEvent)
    expect(boundaryEvent.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(button)

    const upEvent = new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true })
    button.dispatchEvent(upEvent)
    expect(upEvent.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(input)

    button.focus()
    const endEvent = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })
    button.dispatchEvent(endEvent)
    expect(endEvent.defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(button)
    wrapper.unmount()
  })

  it('navigates only toolbar-interactive component controls', async () => {
    const CustomButton = defineComponent({
      setup: () => () => h('button', { class: 'custom-non-toolbar-button' }, 'Custom'),
    })
    const wrapper = mount(Ui5Toolbar, {
      attachTo: document.body,
      slots: { default: () => [h(CustomButton), h(Ui5Button, { text: 'First' }), h(Ui5Button, { text: 'Second' })] },
    })
    const customButton = wrapper.get('.custom-non-toolbar-button').element as HTMLButtonElement
    customButton.focus()
    const customEvent = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })
    customButton.dispatchEvent(customEvent)
    expect(customEvent.defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(customButton)

    const ui5Buttons = wrapper.findAll('button.sapMBtn')
    const ui5Button = ui5Buttons[0]!.element as HTMLButtonElement
    ui5Button.focus()
    const ui5Event = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })
    ui5Button.dispatchEvent(ui5Event)
    expect(ui5Event.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(ui5Buttons[1]!.element)
    wrapper.unmount()
  })

  it('implements inherited Control visibility, style classes, models and field groups', async () => {
    const wrapper = mount(Ui5Toolbar, {
      attachTo: document.body,
      props: { id: 'inherited-control-toolbar', fieldGroupIds: ['general', 'address'] },
      slots: { default: '<button id="inherited-toolbar-child" data-ui5-field-group-ids="general,address">Save</button>' },
    })
    const api = wrapper.vm
    const model = { name: 'toolbar-model' }
    const context = { getPath: () => '/Orders/42' }
    const validated: string[][] = []

    expect(api.getVisible()).toBe(true)
    expect(api.getDomRef()).toBe(wrapper.element)
    expect(api.getInterface().getId()).toBe('inherited-control-toolbar')
    expect(api.isDestroyed()).toBe(false)
    api.allowTextSelection(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).toContain('sapUiSelectable')
    api.allowTextSelection(false)
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).not.toContain('sapUiSelectable')
    expect(api.getFieldGroupIds()).toEqual(['general', 'address'])
    expect(api.checkFieldGroupIds('general,address')).toBe(true)
    expect(api.getMetadata().getAllPublicMethods()).toContain('getControlsByFieldGroupId')
    expect(api.getControlsByFieldGroup(['general']).map(control => control.getId())).toEqual(['inherited-toolbar-child'])
    const fieldGroupControls = api.getControlsByFieldGroupId(['general'])
    expect(fieldGroupControls.map(control => control.getId())).toEqual(['inherited-toolbar-child'])
    expect(fieldGroupControls[0]?.getFieldGroupIds()).toEqual(['general', 'address'])
    expect(api.prop('width')).toBeNull()
    expect(api.prop('width', '32rem')).toBe(api.getInterface())
    expect(api.getWidth()).toBe('32rem')
    expect(api.prop('notAProperty')).toBeUndefined()
    expect(api.setModel(model).getModel()).toBe(model)
    expect(api.setBindingContext(context).getBindingContextPath()).toBe('/Orders/42')
    expect(api.getOwnModels().get('')).toBe(model)
    expect(api.addStyleClass('custom-toolbar compact-toolbar').hasStyleClass('custom-toolbar compact-toolbar')).toBe(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).toContain('custom-toolbar')

    api.attachValidateFieldGroup((event) => {
      validated.push([...event.getParameter('fieldGroupIds')])
    })
    api.setFieldGroupIds(['profile']).triggerValidateFieldGroup(['profile'])
    expect(validated).toEqual([['profile']])
    expect(wrapper.emitted('update:fieldGroupIds')).toEqual([[['profile']]])

    api.setVisible(false)
    await wrapper.vm.$nextTick()
    expect(api.getVisible()).toBe(false)
    expect(api.getDomRef()).toBeNull()
    expect(wrapper.find('.sapUiHiddenPlaceholder').exists()).toBe(true)
    api.setVisible(true)
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()).toBe(wrapper.element)
    expect(wrapper.classes()).toContain('custom-toolbar')
    wrapper.unmount()
    expect(api.isDestroyed()).toBe(true)
  })
})

describe('sap.m.Toolbar accessibility state', () => {
  it('writes role and aria-labelledby only with two interactive controls or a custom root role, falling back to the title id', async () => {
    const single = mount(Ui5Toolbar, { props: { ariaLabelledBy: ['ext-label'] }, slots: { default: () => [h(Ui5Button, { text: 'Only' })] } })
    await nextTick()
    expect(single.attributes('role')).toBeUndefined()
    expect(single.attributes('aria-labelledby')).toBeUndefined()
    const api = single.vm as unknown as Ui5ToolbarPublicApi
    expect(api._getAccessibilityRole()).toBe('')
    api._setRootAccessibilityRole('heading')
    await nextTick()
    expect(api._getRootAccessibilityRole()).toBe('heading')
    expect(single.attributes('role')).toBe('heading')
    expect(single.attributes('aria-labelledby')).toBe('ext-label')

    const titled = mount(Ui5Toolbar, { slots: { default: () => [h(Ui5Title, { id: 'tb-title', text: 'Products' }), h(Ui5Button, { text: 'A' }), h(Ui5Button, { text: 'B' })] } })
    await nextTick()
    expect(titled.attributes('role')).toBe('toolbar')
    expect(titled.attributes('aria-labelledby')).toBe('tb-title')
  })
})
