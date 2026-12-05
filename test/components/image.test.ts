import type { Ui5ModelBindingContext } from '@ui5-vue/core/ui5ModelContext'
import type { Ui5ImagePublicApi } from '../../packages/ui5-vue/src/ui5Image'
import type { Ui5LightBoxPublicApi } from '../../packages/ui5-vue/src/ui5LightBox'
import { provideUi5Models } from '@ui5-vue/core/ui5ModelContext'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import { Ui5CustomData } from '../../packages/ui5-vue/src/ui5CustomData'
import Ui5Image from '../../packages/ui5-vue/src/Ui5Image.vue'
import Ui5LightBox from '../../packages/ui5-vue/src/Ui5LightBox.vue'
import Ui5Toolbar from '../../packages/ui5-vue/src/Ui5Toolbar.vue'

function stubLightBoxImage(fail = false) {
  class FakeImage {
    onload: (() => void) | null = null
    onerror: (() => void) | null = null
    naturalWidth = 100
    naturalHeight = 100
    get src() {
      return ''
    }

    set src(_value: string) {
      queueMicrotask(() => fail ? this.onerror?.() : this.onload?.())
    }
  }
  vi.stubGlobal('Image', FakeImage)
}

describe('sap.m.Image', () => {
  it('implements every inherited public API method declared by SAP metadata', () => {
    const wrapper = mount(Ui5Image)
    const api = wrapper.vm as unknown as Ui5ImagePublicApi
    const missing = api.getMetadata().getAllPublicMethods().filter(name => typeof (api as unknown as Record<string, unknown>)[name] !== 'function')

    expect(missing).toEqual([])
    wrapper.unmount()
  })

  it('exposes every public method in the SAP metadata inventory', () => {
    const wrapper = mount(Ui5Image)
    const api = wrapper.vm as unknown as Ui5ImagePublicApi
    const missing = api.getMetadata().getAllPublicMethods().filter(name => typeof (api as unknown as Record<string, unknown>)[name] !== 'function')

    expect(missing).toEqual([])
    wrapper.unmount()
  })

  it('preserves Control style classes, browser events, and text-selection behavior when cloning', async () => {
    const wrapper = mount(Ui5Image, { attachTo: document.body, props: { id: 'image-clone' } })
    const api = wrapper.vm as unknown as Ui5ImagePublicApi
    const browserHandler = vi.fn()
    api.addStyleClass('custom-image emphasized')
      .allowTextSelection(false)
      .attachBrowserEvent('customcloneevent', browserHandler)

    const clone = api.clone('copy') as { props: Record<string, unknown> }
    expect(clone.props.id).toBe('image-clone-copy')
    expect(clone.props.class).toBe('custom-image emphasized')

    const CloneHost = defineComponent({ render: () => clone as never })
    const cloneWrapper = mount(CloneHost, { attachTo: document.body })
    await nextTick()
    const cloneElement = cloneWrapper.element as HTMLElement
    expect(cloneElement.classList.contains('custom-image')).toBe(true)
    expect(cloneElement.classList.contains('emphasized')).toBe(true)
    const selectEvent = new Event('selectstart', { cancelable: true })
    cloneElement.dispatchEvent(selectEvent)
    expect(selectEvent.defaultPrevented).toBe(true)
    cloneElement.dispatchEvent(new Event('customcloneevent'))
    expect(browserHandler).toHaveBeenCalledOnce()

    cloneWrapper.unmount()
    wrapper.unmount()
  })

  it('follows ManagedObject cloneChildren defaults when clone options are supplied', () => {
    const detailBox = { open: vi.fn() }
    const wrapper = mount(Ui5Image, { props: { id: 'image-clone-options', detailBox } })
    const api = wrapper.vm as unknown as Ui5ImagePublicApi
    const defaultClone = api.clone('default') as { props: Record<string, unknown> }
    const optionsClone = api.clone('options', undefined, {}) as { props: Record<string, unknown> }
    const childrenClone = api.clone('children', undefined, { cloneChildren: true, cloneBindings: false }) as { props: Record<string, unknown> }
    const bareClone = api.clone('bare', undefined, { cloneChildren: false }) as { props: Record<string, unknown> }

    expect(defaultClone.props.detailBox).toMatchObject({ open: detailBox.open })
    expect(optionsClone.props.detailBox).toBeNull()
    expect(optionsClone.props).not.toHaveProperty('cloneChildren')
    expect(childrenClone.props.detailBox).toMatchObject({ open: detailBox.open })
    expect(bareClone.props.detailBox).toBeNull()
    expect(bareClone.props).not.toHaveProperty('cloneChildren')
    wrapper.unmount()
  })

  it('manages inherited layout, dependent, drag-drop and field-help APIs', async () => {
    const wrapper = mount(Ui5Image, { attachTo: document.body })
    const api = wrapper.vm as unknown as Ui5ImagePublicApi
    const makeChild = (id: string) => {
      let parent: unknown = null
      let destroyed = 0
      return {
        getId: () => id,
        getParent: () => parent,
        setParent: (value: unknown) => { parent = value },
        destroy: () => { destroyed++ },
        getDestroyed: () => destroyed,
      }
    }
    const layout = makeChild('image-layout')
    const first = makeChild('image-dependent-first')
    const second = makeChild('image-dependent-second')
    const dragConfig = makeChild('image-drag-config')

    expect(api.setLayoutData(layout).getLayoutData()).toBe(layout)
    expect((layout.getParent() as { getId?: () => string }).getId?.()).toBe(api.getId())
    api.addDependent(first).insertDependent(second, 0)
    expect(api.getDependents()).toEqual([second, first])
    expect(api.indexOfDependent(first)).toBe(1)
    expect(api.removeDependent(first)).toBe(first)
    expect(first.getParent()).toBeNull()
    api.addDragDropConfig(dragConfig)
    expect(api.getDragDropConfig()).toEqual([dragConfig])
    expect(api.indexOfDragDropConfig(dragConfig)).toBe(0)
    expect(api.findAggregatedObjects().map(child => (child as { getId: () => string }).getId())).toEqual([
      'image-layout',
      'image-dependent-second',
      'image-drag-config',
    ])
    expect(api.setFieldHelpDisplay(first).getFieldHelpDisplay()).toBe('image-dependent-first')
    expect(wrapper.emitted('update:fieldHelpDisplay')?.at(-1)).toEqual(['image-dependent-first'])

    api.destroy()
    expect(api.getDomRef()).toBeNull()
    expect(layout.getDestroyed()).toBe(1)
    expect(second.getDestroyed()).toBe(1)
    expect(dragConfig.getDestroyed()).toBe(1)
    wrapper.unmount()
  })

  it('implements inherited Control busy APIs and respects the native img limitation', async () => {
    const wrapper = mount(Ui5Image)
    const api = wrapper.vm
    expect(api.getBusy()).toBe(false)
    expect(api.isBusy()).toBe(false)
    expect(api.getBlocked()).toBe(false)
    expect(api.getBusyIndicatorDelay()).toBe(1000)
    expect(api.getBusyIndicatorSize()).toBe('Medium')

    api.setBusy(true)
    await nextTick()
    expect(api.isBusy()).toBe(true)
    expect(api.getDomRef()?.tagName).toBe('IMG')
    expect(api.getDomRef()?.hasAttribute('aria-busy')).toBe(false)
    api.setBusy(false)
    await nextTick()

    api.setMode('Background')
    await nextTick()
    api.setBusyIndicatorDelay(0).setBusyIndicatorSize('Small').setBusy(true)
    await nextTick()
    const root = api.getDomRef()!
    expect(root.classList.contains('sapUiLocalBusy')).toBe(true)
    expect(root.getAttribute('aria-busy')).toBe('true')
    expect(root.querySelector('.sapUiLocalBusyIndicatorAnimation')?.classList.contains('sapUiLocalBusyIndicatorAnimSmall')).toBe(true)
    expect(wrapper.emitted('update:busy')).toEqual([[true], [false], [true]])
    expect(wrapper.emitted('update:busyIndicatorDelay')).toEqual([[0]])
    expect(wrapper.emitted('update:busyIndicatorSize')).toEqual([['Small']])

    api.setBlocked(true)
    await nextTick()
    expect(root.querySelector('.sapUiBlockLayer.sapUiBlockLayerOnly')).not.toBeNull()
    api.setProperty('busy', false)
    await nextTick()
    expect(api.getBusy()).toBe(false)
    expect(root.hasAttribute('aria-busy')).toBe(false)
    expect(root.querySelector('.sapUiLocalBusyIndicator')).toBeNull()
    expect(root.querySelector('.sapUiBlockLayer')).not.toBeNull()
    api.setBlocked(false)
    await nextTick()
    expect(root.querySelector('.sapUiBlockLayer')).toBeNull()
    wrapper.unmount()
  })

  it('supports inherited event delegates for DOM and render lifecycle events', async () => {
    const wrapper = mount(Ui5Image)
    const api = wrapper.vm
    const listener = { name: 'delegate listener' }
    const focusin = vi.fn(function (this: unknown) {
      expect(this).toBe(listener)
    })
    const beforeRendering = vi.fn(function (this: unknown) {
      expect(this).toBe(listener)
    })
    const afterRendering = vi.fn(function (this: unknown) {
      expect(this).toBe(listener)
    })
    const delegate = { onfocusin: focusin, onBeforeRendering: beforeRendering, onAfterRendering: afterRendering }

    expect(api.addEventDelegate(delegate, listener).getId()).toBe(api.getId())
    api.getDomRef()!.dispatchEvent(new FocusEvent('focusin'))
    expect(focusin).toHaveBeenCalledOnce()
    api.addEventDelegate(delegate, listener)
    api.getDomRef()!.dispatchEvent(new FocusEvent('focusin'))
    expect(focusin).toHaveBeenCalledTimes(2)
    api.setMode('Background')
    await nextTick()
    const replacementRoot = api.getDomRef()!
    expect(beforeRendering).toHaveBeenCalledOnce()
    expect(afterRendering).toHaveBeenCalledOnce()
    replacementRoot.dispatchEvent(new FocusEvent('focusin'))
    expect(focusin).toHaveBeenCalledTimes(3)

    api.removeEventDelegate(delegate)
    replacementRoot.dispatchEvent(new FocusEvent('focusin'))
    expect(focusin).toHaveBeenCalledTimes(3)
    wrapper.unmount()
  })

  it('rebinds inherited browser events when its root element changes', async () => {
    const wrapper = mount(Ui5Image)
    const api = wrapper.vm
    const originalRoot = api.getDomRef()!
    const listener = { name: 'browser event listener' }
    const handler = vi.fn(function (this: unknown) {
      expect(this).toBe(listener)
    })
    await nextTick()
    api.attachBrowserEvent('custom-image-event secondary-image-event', handler, listener)
    originalRoot.dispatchEvent(new Event('custom-image-event'))
    originalRoot.dispatchEvent(new Event('secondary-image-event'))
    expect(handler).toHaveBeenCalledTimes(2)

    api.setMode('Background')
    await nextTick()
    const replacementRoot = api.getDomRef()!
    expect(replacementRoot).not.toBe(originalRoot)
    originalRoot.dispatchEvent(new Event('custom-image-event'))
    replacementRoot.dispatchEvent(new Event('custom-image-event'))
    expect(handler).toHaveBeenCalledTimes(3)

    api.detachBrowserEvent('custom-image-event secondary-image-event', handler, listener)
    replacementRoot.dispatchEvent(new Event('custom-image-event'))
    expect(handler).toHaveBeenCalledTimes(3)
    wrapper.unmount()
  })

  it('implements inherited field group membership and validation events', () => {
    const wrapper = mount(Ui5Image, { props: { mode: 'Background', fieldGroupIds: ['address', 'contact'] } })
    const api = wrapper.vm as unknown as Ui5ImagePublicApi
    const root = api.getDomRef()!
    const sibling = document.createElement('button')
    sibling.dataset.ui5FieldGroupIds = 'address'
    document.body.append(sibling)
    const validate = vi.fn((event: { getParameter: (name: string) => unknown }) => {
      expect(event.getParameter('fieldGroupIds')).toEqual(['contact'])
    })
    api.attachValidateFieldGroup(validate)

    try {
      expect(api.getFieldGroupIds()).toEqual(['address', 'contact'])
      expect(api.checkFieldGroupIds()).toBe(true)
      expect(api.checkFieldGroupIds('address,contact')).toBe(true)
      expect(api.checkFieldGroupIds(['address', 'missing'])).toBe(false)
      expect(root.dataset.ui5FieldGroupIds).toBe('address,contact')
      expect((api as unknown as { getIdForLabel: () => string }).getIdForLabel()).toBe(api.getId())
      expect(api.getMetadata().getAllPublicMethods()).toContain('triggerValidateFieldGroup')
      api.addStyleClass('custom-image emphasized').addStyleClass('custom-image')
      expect(api.hasStyleClass('custom-image emphasized')).toBe(true)
      expect(root.classList.contains('custom-image')).toBe(true)
      api.toggleStyleClass('emphasized', false).removeStyleClass('custom-image')
      expect(api.hasStyleClass('custom-image emphasized')).toBe(false)

      api.setFieldGroupIds(['account', 'contact'])
      expect(api.getProperty('fieldGroupIds')).toEqual(['account', 'contact'])
      expect(wrapper.emitted('update:fieldGroupIds')).toEqual([[['account', 'contact']]])
      api.setFieldGroupIds(['address', 'contact'])
      root.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: sibling }))
      expect(validate).toHaveBeenCalledOnce()
      api.detachValidateFieldGroup(validate)

      const manualValidation = vi.fn()
      api.attachValidateFieldGroup(manualValidation)
      expect(api.triggerValidateFieldGroup(['address']).getId()).toBe(api.getId())
      expect(manualValidation).toHaveBeenCalledOnce()
      api.detachValidateFieldGroup(manualValidation)
      api.detachValidateFieldGroup(validate)
    }
    finally {
      sibling.remove()
      wrapper.unmount()
    }
  })

  it('queries descendant controls by all requested field group IDs', () => {
    const wrapper = mount(Ui5Image, { props: { mode: 'Background' } })
    const api = wrapper.vm
    const matching = document.createElement('span')
    matching.id = 'matching-image-child'
    matching.dataset.ui5FieldGroupIds = 'address,contact'
    const partial = document.createElement('span')
    partial.id = 'partial-image-child'
    partial.dataset.ui5FieldGroupIds = 'address'
    const outside = document.createElement('span')
    outside.id = 'outside-image-control'
    outside.dataset.ui5FieldGroupIds = 'address'
    api.getDomRef()!.append(matching, partial)
    document.body.append(outside)

    try {
      const [child] = api.getControlsByFieldGroupId('address,contact')
      expect(child?.getId()).toBe('matching-image-child')
      expect(child?.getDomRef()).toBe(matching)
      expect(child?.getFieldGroupIds()).toEqual(['address', 'contact'])
      expect(api.getControlsByFieldGroupId(['missing'])).toEqual([])
      expect(api.getControlsByFieldGroupId()).toHaveLength(2)
      expect(api.getControlsByFieldGroup('address,contact').map(control => control.getId())).toEqual(['matching-image-child'])
      expect(api.getMetadata().getAllPublicMethods()).toContain('getControlsByFieldGroup')
    }
    finally {
      outside.remove()
      wrapper.unmount()
    }
  })

  it('resolves its nearest exposed UI5 control parent through Vue wrappers', () => {
    const wrapper = mount(Ui5Toolbar, {
      slots: { default: () => h(Ui5Image) },
    })
    const image = wrapper.findComponent(Ui5Image).vm
    const parent = image.getParent() as { getMetadata: () => { getName: () => string }, getId: () => string }

    expect(parent.getMetadata().getName()).toBe('sap.m.Toolbar')
    expect(parent.getId()).toBe(wrapper.vm.getId())
    wrapper.unmount()

    const standalone = mount(Ui5Image)
    expect(standalone.vm.getParent()).toBeNull()
    standalone.unmount()
  })

  it('applies ManagedObject settings through property, aggregation, association, and event APIs', () => {
    const wrapper = mount(Ui5Image, { props: { id: 'settings-image' } })
    const api = wrapper.vm
    const press = vi.fn()
    const pressData = { action: 'open' }
    const pressListener = {}
    const pressWithData = vi.fn()
    const validationError = vi.fn()
    const detailBox = { open: vi.fn() }
    const model = {}
    const context = { getPath: () => '/Images/1' }

    const result = api.applySettings({
      id: 'settings-image',
      src: '/settings.png',
      alt: 'Settings illustration',
      tooltip: { value: 'Settings tooltip' },
      ariaLabelledBy: ['settings-heading'],
      customData: [{ key: 'category', value: 'settings' }],
      detailBox,
      press,
      validationError,
      models: { media: model },
      bindingContexts: { media: context },
    })
    api.applySettings({ press: [pressData, pressWithData, pressListener] })

    expect(result.getId()).toBe('settings-image')
    expect(api.getSrc()).toBe('/settings.png')
    expect(api.getAlt()).toBe('Settings illustration')
    expect(api.getTooltip()).toBe('Settings tooltip')
    expect(api.getAriaLabelledBy()).toEqual(['settings-heading'])
    expect(api.getCustomData()[0]?.getValue()).toBe('settings')
    expect(api.getModel('media')).toBe(model)
    expect(api.getBindingContext('media')).toBe(context)
    api.firePress()
    expect(press).toHaveBeenCalledOnce()
    expect(pressWithData.mock.contexts[0]).toBe(pressListener)
    expect(pressWithData.mock.calls[0]?.[1]).toBe(pressData)
    expect((api.fireEvent('validationError', { message: 'invalid source' }) as Ui5ImagePublicApi).getId()).toBe('settings-image')
    expect(validationError.mock.calls[0]?.[0].getParameter('message')).toBe('invalid source')
    const preventDefault = vi.fn((event: { preventDefault: () => void }) => event.preventDefault())
    api.attachEventOnce('customAction', preventDefault)
    expect(api.fireEvent('customAction', true)).toBe(false)
    expect(api.fireEvent('customAction', true)).toBe(true)
    expect(preventDefault).toHaveBeenCalledOnce()
    expect(detailBox.open).toHaveBeenCalledOnce()
    expect(() => api.applySettings({ id: 'different-id' })).toThrow('id setting cannot be changed')
    expect(() => api.applySettings({ unknownImageSetting: true })).toThrow('Unknown setting')
    wrapper.unmount()
  })

  it('exposes inherited ManagedObject events and reports actual model context changes', () => {
    const wrapper = mount(Ui5Image)
    const api = wrapper.vm
    const validationListener = { name: 'validation listener' }
    const validationData = { origin: 'binding' }
    const validationHandler = vi.fn(function (this: unknown, event: { getParameter: (name: string) => unknown }, data?: unknown) {
      expect(this).toBe(validationListener)
      expect(event.getParameter('property')).toBe('src')
      expect(data).toBe(validationData)
    })

    api.attachValidationError(validationData, validationHandler, validationListener)
    api.fireValidationError({ property: 'src' })
    expect(validationHandler).toHaveBeenCalledOnce()
    expect(wrapper.emitted('validationError')).toHaveLength(1)
    api.detachValidationError(validationHandler, validationListener)
    api.fireValidationError({ property: 'alt' })
    expect(validationHandler).toHaveBeenCalledOnce()

    const inheritedEventHandler = vi.fn()
    api.attachFormatError(inheritedEventHandler).attachParseError(inheritedEventHandler).attachValidationSuccess(inheritedEventHandler)
    api.fireFormatError({ message: 'format' }).fireParseError({ text: 'parse' }).fireValidationSuccess({ value: 'valid' })
    expect(inheritedEventHandler).toHaveBeenCalledTimes(3)
    expect(wrapper.emitted('formatError')).toHaveLength(1)
    expect(wrapper.emitted('parseError')).toHaveLength(1)
    expect(wrapper.emitted('validationSuccess')).toHaveLength(1)

    const modelContextChange = vi.fn()
    api.attachModelContextChange(modelContextChange)
    const model = { name: 'media model' }
    api.setModel(model, 'media').setModel(model, 'media')
    expect(modelContextChange).toHaveBeenCalledOnce()
    expect(wrapper.emitted('modelContextChange')).toHaveLength(1)
    api.setModel(null, 'media').setModel(null, 'media')
    expect(modelContextChange).toHaveBeenCalledTimes(2)

    const context = { getPath: () => '/Images/7' }
    api.setBindingContext(context, 'media').setBindingContext(context, 'media')
    expect(modelContextChange).toHaveBeenCalledTimes(3)
    api.setBindingContext(null, 'media')
    expect(modelContextChange).toHaveBeenCalledTimes(4)
    wrapper.unmount()
  })

  it('returns origin metadata only for string-object property values', () => {
    const wrapper = mount(Ui5Image)
    const api = wrapper.vm
    const source = Object.assign(Object.create(String.prototype), {
      originInfo: { source: 'translation', locale: 'de' },
    })

    api.setAlt(source as unknown as string)
    expect(api.getOriginInfo('alt')).toEqual({ source: 'translation', locale: 'de' })
    expect(api.getOriginInfo('src')).toBeNull()
    wrapper.unmount()
  })

  it('reports inherited focusability for visible interactive images that are not covered', async () => {
    const wrapper = mount(Ui5Image, { attachTo: document.body, props: { src: '/image.png', onPress: vi.fn() } })
    const api = wrapper.vm
    const target = api.getFocusDomRef()!
    const originalElementsFromPoint = Object.getOwnPropertyDescriptor(document, 'elementsFromPoint')
    const blockLayer = document.createElement('div')
    blockLayer.className = 'sapUiBlockLayer'
    document.body.append(blockLayer)
    try {
      Object.defineProperty(target, 'getBoundingClientRect', { configurable: true, value: () => ({ left: 10, right: 50, top: 10, bottom: 50 }) })
      Object.defineProperty(document, 'elementsFromPoint', { configurable: true, value: vi.fn(() => [target]) })

      expect(api.isFocusable()).toBe(true)
      expect(api.getMetadata().getAllPublicMethods()).toContain('isFocusable')

      Object.defineProperty(document, 'elementsFromPoint', { configurable: true, value: vi.fn(() => [blockLayer, target]) })
      expect(api.isFocusable()).toBe(false)

      Object.defineProperty(target, 'getBoundingClientRect', { configurable: true, value: () => ({ left: -100, right: -50, top: 10, bottom: 50 }) })
      Object.defineProperty(document, 'elementsFromPoint', { configurable: true, value: vi.fn(() => [target]) })
      expect(api.isFocusable()).toBe(false)

      api.setVisible(false)
      await wrapper.vm.$nextTick()
      expect(api.isFocusable()).toBe(false)
    }
    finally {
      if (originalElementsFromPoint)
        Object.defineProperty(document, 'elementsFromPoint', originalElementsFromPoint)
      else
        Reflect.deleteProperty(document, 'elementsFromPoint')
      blockLayer.remove()
      wrapper.unmount()
    }
  })

  it('implements inherited customData aggregation and Element.data semantics', async () => {
    const wrapper = mount(Ui5Image)
    const api = wrapper.vm

    expect(api.getCustomData()).toEqual([])
    expect(api.data()).toEqual({})
    expect(api.data('missing')).toBeNull()

    api.data('analytics-id', 'image-7', true)
    await wrapper.vm.$nextTick()
    expect(api.data('analytics-id')).toBe('image-7')
    expect(api.getDomRef()?.getAttribute('data-analytics-id')).toBe('image-7')
    expect(api.getMetadata().getAllPublicMethods()).toEqual(expect.arrayContaining(['data', 'getCustomData', 'addCustomData', 'insertCustomData', 'removeCustomData', 'removeAllCustomData', 'destroyCustomData']))

    api.setMode('Background')
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()?.getAttribute('data-analytics-id')).toBe('image-7')
    api.setMode('InlineSvg')
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()?.getAttribute('data-analytics-id')).toBe('image-7')
    api.setDetailBox({})
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()?.getAttribute('data-analytics-id')).toBe('image-7')

    api.data('analytics-id', { nested: true })
    await wrapper.vm.$nextTick()
    expect(api.data('analytics-id')).toEqual({ nested: true })
    expect(api.getDomRef()?.hasAttribute('data-analytics-id')).toBe(false)
    api.data({ title: 'hero', removable: 'yes' })
    expect(api.data()).toEqual({ 'analytics-id': { nested: true }, 'title': 'hero', 'removable': 'yes' })
    api.data('removable', null)
    expect(api.data('removable')).toBeNull()

    const customData = new Ui5CustomData({ id: 'image-custom-data', key: 'custom', value: 'value' })
    api.addCustomData(customData)
    expect(api.indexOfCustomData('image-custom-data')).toBe(2)
    expect((customData.getParent() as { getId: () => string }).getId()).toBe(api.getId())
    expect(api.getAggregation('customData')).toContain(customData)
    expect(api.removeCustomData('image-custom-data')).toBe(customData)
    expect(customData.getParent()).toBeNull()

    api.data(null)
    expect(api.getCustomData()).toEqual([])
    expect(api.data()).toEqual({})
    expect(wrapper.emitted('update:customData')?.length).toBeGreaterThan(0)
    wrapper.unmount()
  })

  it('inherits named model and binding-context APIs', () => {
    const model = { kind: 'OData V4 model' }
    const context = { getPath: () => '/Images/7' }
    const wrapper = mount(defineComponent({
      setup() {
        provideUi5Models({ media: model }).setBindingContext(context, 'media')
        return () => h(Ui5Image, { id: 'image-model-api' })
      },
    }))
    const api = wrapper.findComponent(Ui5Image).vm

    expect(api.getModel('media')).toBe(model)
    expect(api.hasModel('media')).toBe(true)
    expect(api.getOwnModels().has('media')).toBe(false)
    expect(api.getBindingContext('media')).toBe(context)
    expect(api.getBindingContextPath('media')).toBe('/Images/7')
    api.setModel({ local: true }, 'media')
    expect(api.getOwnModels().get('media')).toEqual({ local: true })
    expect(api.setBindingContext(null, 'media').getBindingContext('media')).toBeNull()
    expect(api.setBindingContext(undefined, 'media').getBindingContext('media')).toBe(context)
    wrapper.unmount()
  })

  it('binds inherited properties to named models and detaches on unbind', async () => {
    let value = '/initial.png'
    let changeHandler: (() => void) | undefined
    let destroyed = false
    const binding = {
      getValue: () => value,
      getPath: () => '/image/source',
      attachChange: (handler: () => void) => { changeHandler = handler },
      detachChange: (handler: () => void) => {
        if (changeHandler === handler)
          changeHandler = undefined
      },
      destroy: () => { destroyed = true },
    }
    const model = { bindProperty: vi.fn(() => binding) }
    const host = mount(defineComponent({
      setup() {
        provideUi5Models({ media: model })
        return () => h(Ui5Image)
      },
    }))
    const wrapper = host.findComponent(Ui5Image)
    const api = wrapper.vm

    api.bindProperty('src', 'media>/image/source')
    await wrapper.vm.$nextTick()
    expect(api.getSrc()).toBe('/initial.png')
    expect(api.getBinding('src')?.getPath?.()).toBe('/image/source')
    expect(api.getBindingInfo('src')).toMatchObject({ path: '/image/source', model: 'media' })
    expect(api.isBound('src')).toBe(true)

    value = '/updated.png'
    changeHandler?.()
    await wrapper.vm.$nextTick()
    expect(api.getSrc()).toBe('/updated.png')

    api.unbindProperty('src', true)
    expect(changeHandler).toBeUndefined()
    expect(destroyed).toBe(true)
    expect(api.getBinding('src')).toBeUndefined()
    expect(api.isBound()).toBe(false)
    host.unmount()
  })

  it('binds inherited customData aggregations through model contexts and resets on unbind', async () => {
    let changeHandler: (() => void) | undefined
    const contexts = [
      { getPath: () => '/Tags/0', getProperty: (path: string) => path === 'label' ? 'first' : undefined },
      { getPath: () => '/Tags/1', getProperty: (path: string) => path === 'label' ? 'second' : undefined },
    ]
    const binding = {
      getLength: () => contexts.length,
      getContexts: vi.fn(() => contexts),
      attachChange: (handler: () => void) => { changeHandler = handler },
      detachChange: (handler: () => void) => {
        if (changeHandler === handler)
          changeHandler = undefined
      },
      destroy: vi.fn(),
    }
    const model = { bindList: vi.fn(() => binding) }
    const host = mount(defineComponent({
      setup() {
        provideUi5Models({ media: model })
        return () => h(Ui5Image)
      },
    }))
    const api = host.findComponent(Ui5Image).vm

    expect(() => api.bindAggregation('customData', 'media>/Tags')).toThrow(/Missing template or factory/)
    api.bindAggregation('customData', 'media>/Tags', (id: string, context: Ui5ModelBindingContext) => ({ id, key: 'tag', value: context.getProperty?.('label'), writeToDom: true }))
    await host.findComponent(Ui5Image).vm.$nextTick()
    expect(model.bindList).toHaveBeenCalledWith('/Tags', undefined, undefined, undefined, undefined)
    expect(api.isBound('customData')).toBe(true)
    expect(api.getBindingInfo('customData')).toMatchObject({ path: '/Tags', model: 'media', binding })
    expect(api.getCustomData().map(item => item.getValue())).toEqual(['first', 'second'])
    expect(api.getDomRef()?.getAttribute('data-tag')).toBe('second')

    changeHandler?.()
    expect(binding.getContexts).toHaveBeenCalledTimes(2)
    api.unbindAggregation('customData')
    expect(binding.destroy).toHaveBeenCalledOnce()
    expect(api.isBound('customData')).toBe(false)
    expect(api.getCustomData()).toEqual([])

    api.bindAggregation('customData', { path: 'media>/Tags', template: { key: { path: 'label' }, value: { path: 'label' }, writeToDom: true } })
    await host.findComponent(Ui5Image).vm.$nextTick()
    expect(api.getCustomData().map(item => item.getKey())).toEqual(['first', 'second'])
    expect(api.getDomRef()?.getAttribute('data-first')).toBe('first')
    api.unbindAggregation('customData', true)
    expect(api.getCustomData().map(item => item.getValue())).toEqual(['first', 'second'])
    expect(api.isBound()).toBe(false)
    api.destroyCustomData()
    host.unmount()
  })

  it('binds and unbinds named object contexts through the inherited aliases', () => {
    let currentContext: Ui5ModelBindingContext = {
      getPath: () => '/Images/7',
      getObject: () => ({ src: '/seven.png' }),
      getProperty: path => path === 'src' ? '/seven.png' : undefined,
    }
    const parentContext: Ui5ModelBindingContext = { getPath: () => '/Images' }
    const binding = {
      getPath: () => currentContext.getPath(),
      getBoundContext: () => currentContext,
      attachChange: vi.fn(),
      detachChange: vi.fn(),
      destroy: vi.fn(),
    }
    const model = { bindContext: vi.fn(() => binding) }
    const host = mount(defineComponent({
      setup() {
        provideUi5Models({ media: model }).setBindingContext(parentContext, 'media')
        return () => h(Ui5Image)
      },
    }))
    const api = host.findComponent(Ui5Image).vm

    api.bindElement('media>Selected')
    expect(model.bindContext).toHaveBeenCalledWith('Selected', parentContext, undefined)
    expect(api.getObjectBinding('media')).toBe(binding)
    expect(api.getElementBinding('media')).toBe(binding)
    expect(api.getBindingContextPath('media')).toBe('/Images/7')
    expect(api.getBindingContext('media')?.getProperty?.('src')).toBe('/seven.png')
    expect(api.isBound()).toBe(false)

    currentContext = { ...currentContext, getPath: () => '/Images/8' }
    const changeHandler = binding.attachChange.mock.calls[0]?.[0] as (() => void) | undefined
    changeHandler?.()
    expect(api.getBindingContextPath('media')).toBe('/Images/8')
    api.unbindContext('media')
    expect(binding.detachChange).toHaveBeenCalledOnce()
    expect(binding.destroy).toHaveBeenCalledOnce()
    expect(api.getObjectBinding('media')).toBeUndefined()
    expect(api.getBindingContext('media')).toBe(parentContext)
    expect(api.isBound()).toBe(false)
    host.unmount()
  })

  it('waits for a named model before resolving an object binding', () => {
    const wrapper = mount(Ui5Image)
    const api = wrapper.vm
    const context: Ui5ModelBindingContext = { getPath: () => '/Images/9' }
    const binding = { getBoundContext: () => context, destroy: vi.fn() }
    const model = { bindContext: vi.fn(() => binding) }

    api.bindObject('media>/Images/9')
    expect(api.isBound()).toBe(false)
    expect(api.getObjectBinding('media')).toBeUndefined()
    expect(api.getBindingContext('media')).toBeUndefined()
    api.setModel(model, 'media')
    expect(api.getObjectBinding('media')).toBe(binding)
    expect(api.getBindingContextPath('media')).toBe('/Images/9')
    api.unbindObject('media')
    expect(binding.destroy).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('binds static values and resets to the SAP default when unbound', async () => {
    const wrapper = mount(Ui5Image)
    const api = wrapper.vm

    api.bindProperty('mode', { value: 'Background' })
    await flushPromises()
    expect(api.getMode()).toBe('Background')
    expect(api.getBindingInfo('mode')?.value).toBe('Background')
    api.unbindProperty('mode')
    await flushPromises()
    expect(api.getMode()).toBe('Image')
    expect(api.isBound('mode')).toBe(false)
    api.bindProperty('tooltip', { value: 'Image description' })
    expect(api.getTooltip()).toBe('Image description')
    api.unbindProperty('tooltip')
    expect(api.getTooltip()).toBeNull()
    expect(api.getMetadata().getPublicMethods()).toContain('bindDetailBox')
    expect(api.getMetadata().getPublicMethods()).toContain('unbindDetailBox')
    expect(() => api.bindDetailBox('/LightBoxes')).toThrow(/single aggregation "detailBox".*not supported/)
    expect(api.unbindDetailBox().getDetailBox()).toBeNull()
    expect(() => api.bindProperty('detailBox', { value: null })).toThrow(/cannot be bound/)
    wrapper.unmount()
  })

  it('keeps OneTime property bindings at their initial value', async () => {
    let value = '/initial.png'
    const binding = {
      getValue: () => value,
      getPath: () => '/image/source',
      getBindingMode: () => 'OneTime' as const,
      attachChange: vi.fn(),
      detachChange: vi.fn(),
      destroy: vi.fn(),
    }
    const model = { bindProperty: vi.fn(() => binding) }
    const host = mount(defineComponent({
      setup() {
        provideUi5Models({ media: model })
        return () => h(Ui5Image)
      },
    }))
    const api = host.findComponent(Ui5Image).vm

    api.bindProperty('src', { path: '/image/source', model: 'media' })
    expect(api.getSrc()).toBe('/initial.png')
    expect(binding.attachChange).not.toHaveBeenCalled()
    value = '/updated.png'
    expect(api.getSrc()).toBe('/initial.png')
    host.unmount()
    expect(binding.destroy).toHaveBeenCalledOnce()
  })

  it('waits for a bound model instead of clearing the current property', () => {
    const wrapper = mount(Ui5Image, { props: { src: '/fallback.png' } })
    const api = wrapper.vm
    const binding = { getValue: () => '/model.png', attachChange: vi.fn(), destroy: vi.fn() }
    const model = { bindProperty: vi.fn(() => binding) }

    api.bindProperty('src', 'media>/source')
    expect(api.getSrc()).toBe('/fallback.png')
    api.setModel(model, 'media')
    expect(api.getSrc()).toBe('/model.png')
    wrapper.unmount()
    expect(binding.destroy).toHaveBeenCalledOnce()
  })

  it('renders the SAP img contract with decorative semantics and dimensions', () => {
    const wrapper = mount(Ui5Image, { props: { id: 'logo', src: '/logo.svg', width: '4rem', height: '2rem' } })
    const image = wrapper.get('img')
    expect(image.classes()).toContain('sapMImg')
    expect(image.attributes()).toMatchObject({ 'id': 'logo', 'src': '/logo.svg', 'alt': '', 'role': 'presentation', 'aria-hidden': 'true' })
    expect(image.attributes('style')).toContain('width: 4rem')
    expect(image.attributes('style')).toContain('height: 2rem')
    expect(wrapper.vm.getMetadata().getName()).toBe('sap.m.Image')
  })

  it('fires load once when a cached image is already complete at mount', async () => {
    const complete = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'complete')
    const naturalWidth = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'naturalWidth')
    Object.defineProperty(HTMLImageElement.prototype, 'complete', { configurable: true, get: () => true })
    Object.defineProperty(HTMLImageElement.prototype, 'naturalWidth', { configurable: true, get: () => 64 })
    try {
      const wrapper = mount(Ui5Image, { props: { src: '/cached.png' } })
      expect((wrapper.get('img').element as HTMLImageElement).complete).toBe(true)
      expect((wrapper.get('img').element as HTMLImageElement).naturalWidth).toBe(64)
      expect(wrapper.emitted('load')).toHaveLength(1)

      await wrapper.get('img').trigger('load')
      expect(wrapper.emitted('load')).toHaveLength(1)
      wrapper.unmount()
    }
    finally {
      if (complete)
        Object.defineProperty(HTMLImageElement.prototype, 'complete', complete)
      else
        Reflect.deleteProperty(HTMLImageElement.prototype, 'complete')
      if (naturalWidth)
        Object.defineProperty(HTMLImageElement.prototype, 'naturalWidth', naturalWidth)
      else
        Reflect.deleteProperty(HTMLImageElement.prototype, 'naturalWidth')
    }
  })

  it('resolves null string defaults through their OpenUI5 data types', () => {
    const api = mount(Ui5Image).vm

    expect(api.getSrc()).toBe('')
    expect(api.getProperty('src')).toBe('')
    expect(api.getWidth()).toBe('')
    expect(api.getProperty('width')).toBe('')
    expect(api.getHeight()).toBe('')
    expect(api.getProperty('height')).toBe('')
    expect(api.getAlt()).toBe('')
    expect(api.getProperty('alt')).toBe('')
    expect(api.getTooltip()).toBeNull()
    expect(api.getProperty('tooltip')).toBeNull()
    expect(api.getUseMap()).toBe('')
    expect(api.getProperty('useMap')).toBe('')
  })

  it('exposes the inherited tooltip text helpers and destroy method', () => {
    const wrapper = mount(Ui5Image, { props: { tooltip: 'Map description' } })
    const api = wrapper.vm

    expect(api.getTooltip_AsString()).toBe('Map description')
    expect(api.getTooltip_Text()).toBe('Map description')
    expect(api.destroyTooltip().getTooltip()).toBeNull()
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(api.getTooltip_Text()).toBeNull()
    wrapper.unmount()
  })

  it('does not emit property updates when a managed value is unchanged', () => {
    const wrapper = mount(Ui5Image, { props: { src: '/logo.png', visible: true, width: '4rem' } })
    const api = wrapper.vm

    api.setSrc('/logo.png').setVisible(true).setWidth('4rem')
    expect(wrapper.emitted('update:src')).toBeUndefined()
    expect(wrapper.emitted('update:visible')).toBeUndefined()
    expect(wrapper.emitted('update:width')).toBeUndefined()

    api.setSrc('/next.png').setSrc('/next.png')
    api.setVisible(false).setVisible(false)
    api.setWidth('5rem').setWidth('5rem')
    expect(wrapper.emitted('update:src')).toEqual([['/next.png']])
    expect(wrapper.emitted('update:visible')).toEqual([[false]])
    expect(wrapper.emitted('update:width')).toEqual([['5rem']])
    wrapper.unmount()
  })

  it('casts managed string properties on initialization, controlled updates, setters, and resets', async () => {
    const wrapper = mount(Ui5Image, {
      props: {
        src: 42 as never,
        alt: true as never,
        activeSrc: 7 as never,
        useMap: 3 as never,
        backgroundSize: 5 as never,
      },
    })
    const api = wrapper.vm as unknown as Ui5ImagePublicApi

    expect(api.getSrc()).toBe('42')
    expect(api.getAlt()).toBe('true')
    expect(api.getActiveSrc()).toBe('7')
    expect(api.getUseMap()).toBe('3')
    expect(api.getBackgroundSize()).toBe('5')

    api.setSrc(false as never).setAlt(12 as never)
    api.setProperty('activeSrc', 9)
    api.setProperty('useMap', 10)
    api.setProperty('backgroundPosition', 11)
    expect(api.getSrc()).toBe('false')
    expect(api.getAlt()).toBe('12')
    expect(api.getActiveSrc()).toBe('9')
    expect(api.getUseMap()).toBe('10')
    expect(api.getBackgroundPosition()).toBe('11')

    api.bindProperty('alt', { value: 16 })
    expect(api.getAlt()).toBe('16')
    api.unbindProperty('alt')
    expect(api.getAlt()).toBe('')

    await wrapper.setProps({ src: 13 as never, alt: 14 as never, backgroundSize: 15 as never })
    expect(api.getSrc()).toBe('13')
    expect(api.getAlt()).toBe('14')
    expect(api.getBackgroundSize()).toBe('15')

    api.setProperty('activeSrc', null)
    api.setProperty('backgroundSize', null)
    expect(api.getActiveSrc()).toBe('')
    expect(api.getBackgroundSize()).toBe('cover')
    await wrapper.setProps({ src: null as never, alt: null as never, backgroundSize: null as never })
    expect(api.getSrc()).toBe('')
    expect(api.getAlt()).toBe('')
    expect(api.getBackgroundSize()).toBe('cover')
    wrapper.unmount()
  })

  it('validates width and height as sap.ui.core.CSSSize before updating state', () => {
    const wrapper = mount(Ui5Image, { props: { id: 'image-size-validation', width: '4rem', height: '2rem' } })
    const api = wrapper.vm

    expect(() => api.setWidth('widest' as never)).toThrow(/expected sap\.ui\.core\.CSSSize for property "width" of Element sap\.m\.Image#image-size-validation/)
    expect(() => api.setHeight('tallest' as never)).toThrow(/expected sap\.ui\.core\.CSSSize for property "height" of Element sap\.m\.Image#image-size-validation/)
    expect(api.getWidth()).toBe('4rem')
    expect(api.getHeight()).toBe('2rem')
    expect(wrapper.emitted('update:width')).toBeUndefined()
    expect(wrapper.emitted('update:height')).toBeUndefined()
    wrapper.unmount()
  })

  it('validates densityAware through initialization, controlled props, and managed setters', async () => {
    expect(() => mount(Ui5Image, {
      props: { id: 'invalid-density-aware', densityAware: 'true' as never },
    })).toThrow('"true" is of type string, expected boolean for property "densityAware" of Element sap.m.Image#invalid-density-aware')

    let reportedError: unknown
    const wrapper = mount(Ui5Image, {
      props: { id: 'density-aware-validation' },
      global: { config: { errorHandler: (error) => { reportedError = error } } },
    })
    const api = wrapper.vm
    try {
      expect(api.getDensityAware()).toBe(false)
      expect(() => api.setDensityAware('true' as never)).toThrow('"true" is of type string, expected boolean for property "densityAware" of Element sap.m.Image#density-aware-validation')
      expect(() => api.setProperty('densityAware', 'true')).toThrow('"true" is of type string, expected boolean for property "densityAware" of Element sap.m.Image#density-aware-validation')
      expect(api.getDensityAware()).toBe(false)

      await wrapper.setProps({ densityAware: true })
      expect(api.getDensityAware()).toBe(true)
      await wrapper.setProps({ densityAware: 'invalid' as never })
      expect(reportedError).toEqual(new Error('"invalid" is of type string, expected boolean for property "densityAware" of Element sap.m.Image#density-aware-validation'))
      expect(api.getDensityAware()).toBe(true)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('validates ImageMode through initialization, controlled props, and managed setters', async () => {
    const expectedError = '"Invalid" is of type string, expected sap.m.ImageMode for property "mode" of Element sap.m.Image#image-mode-validation'
    expect(() => mount(Ui5Image, {
      props: { id: 'image-mode-validation', mode: 'Invalid' as never },
    })).toThrow(expectedError)

    let reportedError: unknown
    const wrapper = mount(Ui5Image, {
      props: { id: 'image-mode-validation' },
      global: { config: { errorHandler: (error) => { reportedError = error } } },
    })
    const api = wrapper.vm
    try {
      expect(api.getMode()).toBe('Image')
      expect(() => api.setMode('Invalid' as never)).toThrow(expectedError)
      expect(() => api.setProperty('mode', 'Invalid')).toThrow(expectedError)
      expect(api.getMode()).toBe('Image')

      api.setMode('Background')
      expect(api.getMode()).toBe('Background')
      expect(api.setMode(null as never).getMode()).toBe('Image')

      await wrapper.setProps({ mode: 'InlineSvg' })
      expect(api.getMode()).toBe('InlineSvg')
      await wrapper.setProps({ mode: 'Invalid' as never })
      expect(reportedError).toEqual(new Error(expectedError))
      expect(api.getMode()).toBe('InlineSvg')
    }
    finally {
      wrapper.unmount()
    }
  })

  it('validates ariaHasPopup through initialization, controlled props, and managed setters', async () => {
    const expectedError = '"False" is of type string, expected sap.ui.core.aria.HasPopup for property "ariaHasPopup" of Element sap.m.Image#image-popup-validation'
    expect(() => mount(Ui5Image, {
      props: { id: 'image-popup-validation', ariaHasPopup: 'False' as never },
    })).toThrow(expectedError)

    let reportedError: unknown
    const wrapper = mount(Ui5Image, {
      props: { id: 'image-popup-validation' },
      global: { config: { errorHandler: (error) => { reportedError = error } } },
    })
    const api = wrapper.vm
    try {
      expect(api.getAriaHasPopup()).toBe('None')
      expect(() => api.setAriaHasPopup('False' as never)).toThrow(expectedError)
      expect(() => api.setProperty('ariaHasPopup', 'False')).toThrow(expectedError)
      expect(() => api.bindProperty('ariaHasPopup', { value: 'False' })).toThrow(expectedError)
      expect(api.getAriaHasPopup()).toBe('None')

      api.setAriaHasPopup('Dialog')
      expect(api.getAriaHasPopup()).toBe('Dialog')
      expect(api.setAriaHasPopup(null as never).getAriaHasPopup()).toBe('None')

      await wrapper.setProps({ ariaHasPopup: 'Menu' })
      expect(api.getAriaHasPopup()).toBe('Menu')
      await wrapper.setProps({ ariaHasPopup: 'False' as never })
      expect(reportedError).toEqual(new Error(expectedError))
      expect(api.getAriaHasPopup()).toBe('Menu')
    }
    finally {
      wrapper.unmount()
    }
  })

  it('validates decorative and lazyLoading as managed boolean properties', async () => {
    const decorativeError = '"false" is of type string, expected boolean for property "decorative" of Element sap.m.Image#image-boolean-validation'
    const lazyLoadingError = '"true" is of type string, expected boolean for property "lazyLoading" of Element sap.m.Image#image-boolean-validation'
    expect(() => mount(Ui5Image, {
      props: { id: 'image-boolean-validation', decorative: 'false' as never },
    })).toThrow(decorativeError)
    expect(() => mount(Ui5Image, {
      props: { id: 'image-boolean-validation', lazyLoading: 'true' as never },
    })).toThrow(lazyLoadingError)

    let reportedError: unknown
    const wrapper = mount(Ui5Image, {
      props: { id: 'image-boolean-validation' },
      global: { config: { errorHandler: (error) => { reportedError = error } } },
    })
    const api = wrapper.vm
    try {
      expect(api.getDecorative()).toBe(true)
      expect(api.getLazyLoading()).toBe(false)
      expect(() => api.setDecorative('false' as never)).toThrow(decorativeError)
      expect(() => api.setLazyLoading('true' as never)).toThrow(lazyLoadingError)
      expect(() => api.setProperty('decorative', 'false')).toThrow(decorativeError)
      expect(() => api.setProperty('lazyLoading', 'true')).toThrow(lazyLoadingError)
      expect(api.setDecorative(false).setLazyLoading(true).getDecorative()).toBe(false)
      expect(api.getLazyLoading()).toBe(true)
      expect(api.setDecorative(null as never).setLazyLoading(null as never).getDecorative()).toBe(true)
      expect(api.getLazyLoading()).toBe(false)

      await wrapper.setProps({ decorative: false })
      await wrapper.setProps({ decorative: 'invalid' as never })
      expect(reportedError).toEqual(new Error('"invalid" is of type string, expected boolean for property "decorative" of Element sap.m.Image#image-boolean-validation'))
      expect(api.getDecorative()).toBe(false)
      await wrapper.setProps({ lazyLoading: true })
      await wrapper.setProps({ lazyLoading: 'invalid' as never })
      expect(reportedError).toEqual(new Error('"invalid" is of type string, expected boolean for property "lazyLoading" of Element sap.m.Image#image-boolean-validation'))
      expect(api.getLazyLoading()).toBe(true)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('supports inherited Control visibility and placeholder rendering', async () => {
    const wrapper = mount(Ui5Image, { props: { id: 'visibility-image', src: '/logo.png' } })
    const api = wrapper.vm

    expect(api.getVisible()).toBe(true)
    expect(api.getDomRef()).toBe(wrapper.element)
    api.setProperty('visible', false)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('#visibility-image').exists()).toBe(false)
    expect(wrapper.find('#sap-ui-invisible-visibility-image').classes()).toContain('sapUiHiddenPlaceholder')
    expect(api.getVisible()).toBe(false)
    expect(api.getDomRef()).toBeNull()
    expect(wrapper.emitted('update:visible')).toEqual([[false]])

    api.setVisible(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('#visibility-image').exists()).toBe(true)
    expect(api.getDomRef()).toBe(wrapper.element)
  })

  it('applies alternative text, image map, lazy loading, and ARIA associations', () => {
    const wrapper = mount(Ui5Image, {
      props: { src: '/map.png', alt: 'Store map', decorative: false, useMap: 'stores', lazyLoading: true, ariaLabelledBy: ['map-heading'], ariaDescribedBy: ['map-help'], ariaDetails: ['map-details'], ariaHasPopup: 'Dialog' },
    })
    const image = wrapper.get('img')
    expect(image.attributes()).toMatchObject({ 'alt': 'Store map', 'usemap': '#stores', 'loading': 'lazy', 'aria-labelledby': 'map-heading', 'aria-describedby': 'map-help', 'aria-details': 'map-details', 'aria-haspopup': 'dialog' })
    expect(image.classes()).toContain('sapMImgFocusable')
    expect(wrapper.vm.getAccessibilityInfo()).toMatchObject({ role: 'img', focusable: false, description: 'Store map' })
  })

  it('omits ARIA references for decorative images even when press or image-map behavior makes them focusable', () => {
    for (const mode of ['Image', 'Background', 'InlineSvg'] as const) {
      for (const interaction of [{ onPress: vi.fn() }, { useMap: 'regions' }]) {
        const wrapper = mount(Ui5Image, {
          props: {
            mode,
            ...interaction,
            ariaLabelledBy: ['image-label'],
            ariaDescribedBy: ['image-help'],
            ariaDetails: ['image-details'],
          },
        })

        expect(wrapper.attributes('aria-labelledby')).toBeUndefined()
        expect(wrapper.attributes('aria-describedby')).toBeUndefined()
        expect(wrapper.attributes('aria-details')).toBeUndefined()
        wrapper.unmount()
      }
    }
  })

  it('localizes accessibility type from the pinned sap.m bundle', () => {
    const previousLanguage = document.documentElement.lang
    document.documentElement.lang = 'de'
    try {
      const image = mount(Ui5Image, { props: { src: '/map.png', alt: 'Karte', decorative: false } })
      expect(image.vm.getAccessibilityInfo()).toMatchObject({ type: 'Bild', description: 'Karte' })
      const button = mount(Ui5Image, { props: { src: '/map.png', onPress: vi.fn() } })
      expect(button.vm.getAccessibilityInfo()).toMatchObject({ role: 'button', type: 'Button', focusable: true })
      image.unmount()
      button.unmount()
    }
    finally {
      document.documentElement.lang = previousLanguage
    }
  })

  it('renders background mode sizing and position', () => {
    const wrapper = mount(Ui5Image, { props: { src: '/cover.jpg', mode: 'Background', width: '12rem', height: '8rem', backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' } })
    const image = wrapper.get('span')
    expect(image.classes()).toContain('sapMImg')
    expect(image.attributes('style')).not.toContain('background-image')
    expect(image.attributes('style')).toContain('background-position: center')
    expect(image.attributes('style')).toContain('width: 12rem')
    expect(wrapper.find('img').exists()).toBe(false)
  })

  it('preloads background images before applying them and reports load/error', async () => {
    interface Preloader { src: string, onload: (() => void) | null, onerror: (() => void) | null }
    const original = Object.getOwnPropertyDescriptor(window, 'Image')
    const preloaders: Preloader[] = []
    class FakeImage {
      src = ''
      onload: (() => void) | null = null
      onerror: (() => void) | null = null

      constructor() {
        preloaders.push(this)
      }
    }
    Object.defineProperty(window, 'Image', { configurable: true, value: FakeImage })
    try {
      const wrapper = mount(Ui5Image, { props: { src: '/cover.jpg', mode: 'Background', width: '12rem', height: '8rem' } })
      expect(preloaders).toHaveLength(1)
      expect(preloaders[0]?.src).toBe('/cover.jpg')
      expect(wrapper.attributes('style')).not.toContain('background-image')

      preloaders[0]?.onload?.()
      await wrapper.vm.$nextTick()
      expect(wrapper.attributes('style')).toContain('background-image: url("/cover.jpg")')
      expect(wrapper.emitted('load')).toHaveLength(1)

      await wrapper.setProps({ src: '/missing.jpg' })
      await wrapper.vm.$nextTick()
      expect(wrapper.attributes('style')).not.toContain('background-image')
      preloaders[1]?.onerror?.()
      await wrapper.vm.$nextTick()
      expect(wrapper.classes()).toContain('sapMNoImg')
      expect(wrapper.emitted('error')).toHaveLength(1)
      wrapper.unmount()
    }
    finally {
      if (original)
        Object.defineProperty(window, 'Image', original)
      else
        Reflect.deleteProperty(window, 'Image')
    }
  })

  it('waits for visibility before preloading a background image', async () => {
    interface Preloader { src: string, onload: (() => void) | null, onerror: (() => void) | null }
    const original = Object.getOwnPropertyDescriptor(window, 'Image')
    const preloaders: Preloader[] = []
    class FakeImage {
      src = ''
      onload: (() => void) | null = null
      onerror: (() => void) | null = null

      constructor() {
        preloaders.push(this)
      }
    }
    Object.defineProperty(window, 'Image', { configurable: true, value: FakeImage })
    try {
      const wrapper = mount(Ui5Image, { props: { visible: false, src: '/hidden-cover.jpg', mode: 'Background', width: '12rem', height: '8rem' } })
      expect(wrapper.find('.sapUiHiddenPlaceholder').exists()).toBe(true)
      expect(preloaders).toHaveLength(0)

      await wrapper.setProps({ src: '/visible-cover.jpg' })
      expect(preloaders).toHaveLength(0)
      await wrapper.setProps({ visible: true })
      await wrapper.vm.$nextTick()
      expect(preloaders).toHaveLength(1)
      expect(preloaders[0]?.src).toBe('/visible-cover.jpg')
      preloaders[0]?.onload?.()
      await wrapper.vm.$nextTick()
      expect(wrapper.attributes('style')).toContain('background-image: url("/visible-cover.jpg")')
      wrapper.unmount()
    }
    finally {
      if (original)
        Object.defineProperty(window, 'Image', original)
      else
        Reflect.deleteProperty(window, 'Image')
    }
  })

  it('uses density fallbacks for background images before firing error', async () => {
    interface Preloader { src: string, onload: (() => void) | null, onerror: (() => void) | null }
    const originalImage = Object.getOwnPropertyDescriptor(window, 'Image')
    const originalDensity = Object.getOwnPropertyDescriptor(window, 'devicePixelRatio')
    const preloaders: Preloader[] = []
    class FakeImage {
      src = ''
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      constructor() { preloaders.push(this) }
    }
    Object.defineProperty(window, 'Image', { configurable: true, value: FakeImage })
    Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: 1.5 })
    try {
      const wrapper = mount(Ui5Image, {
        props: { src: '/images/background.png', mode: 'Background', densityAware: true, width: '12rem', height: '8rem' },
      })
      expect(preloaders.map(preloader => preloader.src)).toEqual(['/images/background@1.5.png'])

      preloaders[0]?.onerror?.()
      await nextTick()
      expect(preloaders.map(preloader => preloader.src)).toEqual(['/images/background@1.5.png', '/images/background@2.png'])
      expect(wrapper.emitted('error')).toBeUndefined()

      preloaders[1]?.onerror?.()
      await nextTick()
      expect(preloaders.map(preloader => preloader.src)).toEqual([
        '/images/background@1.5.png',
        '/images/background@2.png',
        '/images/background.png',
      ])
      expect(wrapper.emitted('error')).toBeUndefined()

      preloaders[2]?.onerror?.()
      expect(wrapper.emitted('error')).toHaveLength(1)
      wrapper.unmount()
    }
    finally {
      if (originalImage)
        Object.defineProperty(window, 'Image', originalImage)
      else
        Reflect.deleteProperty(window, 'Image')
      if (originalDensity)
        Object.defineProperty(window, 'devicePixelRatio', originalDensity)
      else
        Reflect.deleteProperty(window, 'devicePixelRatio')
    }
  })

  it('sanitizes inline SVG and scopes fragment IDs', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      text: async () => '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><script>alert(1)</script><defs><linearGradient id="paint"><stop offset="0" /></linearGradient></defs><rect id="shape" width="10" height="10" fill="url(#paint)" aria-labelledby="shape" /></svg>',
    }))
    const wrapper = mount(Ui5Image, { props: { id: 'inline-logo', src: '/logo.svg', mode: 'InlineSvg' } })
    await flushPromises()
    const svg = wrapper.get('svg')
    expect(svg.attributes('onload')).toBeUndefined()
    expect(wrapper.find('script').exists()).toBe(false)
    expect(wrapper.find('#inline-logo--paint').exists()).toBe(true)
    expect(wrapper.get('#inline-logo--shape').attributes('fill')).toBe('url(#inline-logo--paint)')
    expect(wrapper.emitted('load')).toHaveLength(1)
    wrapper.unmount()
    vi.unstubAllGlobals()
  })

  it('uses the 1.5x density source before 2x and 1x fallbacks', async () => {
    const original = Object.getOwnPropertyDescriptor(window, 'devicePixelRatio')
    Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: 1.5 })
    try {
      const wrapper = mount(Ui5Image, { props: { src: '/images/logo.png', densityAware: true } })
      expect(wrapper.attributes('src')).toBe('/images/logo@1.5.png')
      await wrapper.get('img').trigger('error')
      expect(wrapper.attributes('src')).toBe('/images/logo@2.png')
      await wrapper.get('img').trigger('error')
      expect(wrapper.attributes('src')).toBe('/images/logo.png')
      await wrapper.get('img').trigger('error')
      expect(wrapper.emitted('error')).toHaveLength(1)
      wrapper.unmount()
    }
    finally {
      if (original)
        Object.defineProperty(window, 'devicePixelRatio', original)
      else
        Reflect.deleteProperty(window, 'devicePixelRatio')
    }
  })

  it('scales intrinsic density-aware images to their logical size like SAPUI5', async () => {
    const original = Object.getOwnPropertyDescriptor(window, 'devicePixelRatio')
    Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: 2 })
    try {
      const wrapper = mount(Ui5Image, { props: { src: '/images/intrinsic.png', densityAware: true } })
      const image = wrapper.get('img').element as HTMLImageElement
      Object.defineProperties(image, {
        naturalWidth: { configurable: true, value: 200 },
        naturalHeight: { configurable: true, value: 100 },
      })
      vi.spyOn(image, 'getBoundingClientRect').mockReturnValue({ width: 200, height: 100 } as DOMRect)

      await wrapper.get('img').trigger('load')

      expect(wrapper.attributes('style')).toContain('width: 100px')
      expect(wrapper.attributes('style')).not.toContain('height:')
      wrapper.unmount()
    }
    finally {
      if (original)
        Object.defineProperty(window, 'devicePixelRatio', original)
      else
        Reflect.deleteProperty(window, 'devicePixelRatio')
    }
  })

  it('uses the 1.5x source and 1.5x logical dimensions at device density 1.5', async () => {
    const original = Object.getOwnPropertyDescriptor(window, 'devicePixelRatio')
    Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: 1.5 })
    try {
      const wrapper = mount(Ui5Image, { props: { src: '/images/intrinsic.png', densityAware: true } })
      const image = wrapper.get('img').element as HTMLImageElement
      Object.defineProperties(image, {
        naturalWidth: { configurable: true, value: 200 },
        naturalHeight: { configurable: true, value: 100 },
      })
      vi.spyOn(image, 'getBoundingClientRect').mockReturnValue({ width: 200, height: 100 } as DOMRect)

      expect(image.src).toContain('/images/intrinsic@1.5.png')
      await wrapper.get('img').trigger('load')

      expect(wrapper.attributes('style')).toContain('width: 133.33333333333334px')
      wrapper.unmount()
    }
    finally {
      if (original)
        Object.defineProperty(window, 'devicePixelRatio', original)
      else
        Reflect.deleteProperty(window, 'devicePixelRatio')
    }
  })

  it('does not scale data URI images when density awareness is enabled', async () => {
    const original = Object.getOwnPropertyDescriptor(window, 'devicePixelRatio')
    Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: 2 })
    try {
      const wrapper = mount(Ui5Image, { props: { src: 'data:image/png;base64,AA==', densityAware: true } })
      const image = wrapper.get('img').element as HTMLImageElement
      Object.defineProperties(image, {
        naturalWidth: { configurable: true, value: 200 },
        naturalHeight: { configurable: true, value: 100 },
      })
      vi.spyOn(image, 'getBoundingClientRect').mockReturnValue({ width: 200, height: 100 } as DOMRect)

      await wrapper.get('img').trigger('load')

      expect(wrapper.get('img').attributes('src')).toBe('data:image/png;base64,AA==')
      expect(wrapper.get('img').attributes('style')).toBeUndefined()
      wrapper.unmount()
    }
    finally {
      if (original)
        Object.defineProperty(window, 'devicePixelRatio', original)
      else
        Reflect.deleteProperty(window, 'devicePixelRatio')
    }
  })

  it('exposes property methods and fires pointer and keyboard events', async () => {
    const wrapper = mount(Ui5Image, { props: { src: '/map.png', decorative: false, alt: 'Map', onPress: () => undefined } })
    expect(wrapper.attributes('tabindex')).toBe('0')
    expect(wrapper.attributes('role')).toBe('button')
    await wrapper.trigger('click')
    const enterDown = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    const enterUp = new KeyboardEvent('keyup', { key: 'Enter', bubbles: true, cancelable: true })
    const spaceDown = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })
    const spaceUp = new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true })
    wrapper.element.dispatchEvent(enterDown)
    wrapper.element.dispatchEvent(enterUp)
    wrapper.element.dispatchEvent(spaceDown)
    wrapper.element.dispatchEvent(spaceUp)
    expect(enterDown.defaultPrevented).toBe(false)
    expect(enterUp.defaultPrevented).toBe(false)
    expect(spaceDown.defaultPrevented).toBe(true)
    expect(spaceUp.defaultPrevented).toBe(false)
    expect(wrapper.emitted('press')).toHaveLength(3)
    expect(wrapper.emitted('tap')).toHaveLength(1)
    wrapper.vm.setWidth('10rem')
    expect(wrapper.vm.getWidth()).toBe('10rem')
    expect(wrapper.vm.getProperty('src')).toBe('/map.png')
    expect(wrapper.vm.getFocusDomRef()).toBe(wrapper.element)
  })

  it('keeps deprecated tap listeners from adding press-only button semantics', async () => {
    const wrapper = mount(Ui5Image, { props: { src: '/legacy.png', onTap: () => undefined } })

    expect(wrapper.attributes('role')).toBe('presentation')
    expect(wrapper.attributes('aria-hidden')).toBe('true')
    expect(wrapper.attributes('tabindex')).toBeUndefined()
    expect(wrapper.classes()).toContain('sapMPointer')
    expect(wrapper.vm.getAccessibilityInfo()).toBeNull()

    await wrapper.trigger('click')
    expect(wrapper.emitted('tap')).toHaveLength(1)
    expect(wrapper.emitted('press')).toHaveLength(1)
    wrapper.unmount()
  })

  it('uses activeSrc only while a touch pointer is active', async () => {
    const wrapper = mount(Ui5Image, { props: { src: '/normal.png', activeSrc: '/active.png', onPress: vi.fn() } })
    const image = wrapper.get('img')

    await image.trigger('pointerdown', { pointerType: 'mouse', pointerId: 1 })
    expect(image.attributes('src')).toBe('/normal.png')
    await image.trigger('keydown', { key: ' ' })
    expect(image.attributes('src')).toBe('/normal.png')
    await image.trigger('keyup', { key: ' ' })
    expect(image.attributes('src')).toBe('/normal.png')

    await image.trigger('pointerdown', { pointerType: 'touch', pointerId: 2 })
    expect(image.attributes('src')).toBe('/active.png')
    await image.trigger('pointerdown', { pointerType: 'touch', pointerId: 3 })
    await image.trigger('pointerup', { pointerType: 'touch', pointerId: 2 })
    expect(image.attributes('src')).toBe('/active.png')
    await image.trigger('pointercancel', { pointerType: 'touch', pointerId: 3 })
    expect(image.attributes('src')).toBe('/normal.png')
    wrapper.unmount()
  })

  it('supports SAP association and additional image property APIs', () => {
    const wrapper = mount(Ui5Image)
    wrapper.vm.addAriaLabelledBy('image-title')
    wrapper.vm.addAriaLabelledBy('image-title-second')
    wrapper.vm.addAriaDescribedBy({ getId: () => 'image-description' })
    wrapper.vm.addAriaDescribedBy('image-description-second')
    wrapper.vm.addAriaDetails('image-details')
    wrapper.vm.addAriaDetails('image-details-second')
    expect(wrapper.vm.getAriaLabelledBy()).toEqual(['image-title', 'image-title-second'])
    expect(wrapper.vm.getAriaDescribedBy()).toEqual(['image-description', 'image-description-second'])
    expect(wrapper.vm.getAriaDetails()).toEqual(['image-details', 'image-details-second'])
    expect(wrapper.vm.removeAriaLabelledBy({ getId: () => 'image-title' })).toBe('image-title')
    expect(wrapper.vm.removeAriaDescribedBy({ getId: () => 'image-description' })).toBe('image-description')
    expect(wrapper.vm.removeAriaDetails({ getId: () => 'image-details' })).toBe('image-details')
    expect(wrapper.vm.removeAllAriaLabelledBy()).toEqual(['image-title-second'])
    expect(wrapper.vm.removeAllAriaDescribedBy()).toEqual(['image-description-second'])
    expect(wrapper.vm.removeAllAriaDetails()).toEqual(['image-details-second'])
    wrapper.vm.setProperty('backgroundSize', 'contain')
    wrapper.vm.setProperty('ariaHasPopup', 'Dialog')
    wrapper.vm.setProperty('useMap', 'regions')
    expect(wrapper.vm.getBackgroundSize()).toBe('contain')
    expect(wrapper.vm.getAriaHasPopup()).toBe('Dialog')
    expect(wrapper.vm.getUseMap()).toBe('regions')
    expect(wrapper.vm.getAccessibilityInfo()).toMatchObject({ role: 'img', focusable: false })
    wrapper.unmount()
  })

  it('returns its root DOM element as the focus DOM ref even when it is not keyboard focusable', () => {
    const wrapper = mount(Ui5Image, { props: { src: '/logo.png' } })

    expect(wrapper.vm.getFocusDomRef()).toBe(wrapper.element)
    expect(wrapper.attributes('tabindex')).toBeUndefined()
    expect(wrapper.attributes('role')).toBe('presentation')
  })

  it('forwards inherited focus options to its focus DOM ref', () => {
    const wrapper = mount(Ui5Image, { props: { src: '/map.png', onPress: () => undefined } })
    const focusDomRef = wrapper.vm.getFocusDomRef()!
    const focus = vi.spyOn(focusDomRef, 'focus')
    const focusInfo = { preventScroll: true, targetInfo: { section: 'image' } }

    wrapper.vm.focus(focusInfo)

    expect(focus).toHaveBeenCalledWith(focusInfo)
    wrapper.unmount()
  })

  it('supports event data/listener context and the detailBox aggregation', () => {
    const wrapper = mount(Ui5Image)
    const calls: unknown[] = []
    const lightbox = {
      open(this: unknown) {
        calls.push(this)
      },
    }
    const context = { marker: 'listener' }
    wrapper.vm.setAggregation('detailBox', lightbox)
    expect(wrapper.vm.getAggregation('detailBox')).toBe(lightbox)
    wrapper.vm.firePress()
    expect(calls).toEqual([lightbox])
    const dataHandler = (event: unknown, data?: unknown) => calls.push([event, data])
    wrapper.vm.attachPress('event-data', dataHandler, context)
    wrapper.vm.firePress()
    expect(calls.at(-1)).toEqual([expect.objectContaining({ type: 'press' }), 'event-data'])
    expect(wrapper.vm.destroyAggregation('detailBox').getDetailBox()).toBeNull()
    wrapper.unmount()
  })

  it('defaults event listener context to Image and detaches only that context', () => {
    const wrapper = mount(Ui5Image)
    const api = wrapper.vm as unknown as Ui5ImagePublicApi
    const context = { marker: 'explicit-listener' }
    const calls: unknown[] = []
    function handler(this: unknown) {
      calls.push(this)
    }

    api.attachPress(handler, context).attachPress(handler)
    api.detachPress(handler)
    api.firePress()
    expect(calls).toEqual([context])

    api.detachPress(handler, context)
    api.firePress()
    expect(calls).toEqual([context])

    api.attachPress(handler)
    api.firePress()
    expect(calls[1]).toBe(api.getInterface())
    wrapper.unmount()
  })

  it('reports registered UI5 and Vue event listeners', () => {
    const vueHandler = vi.fn()
    const wrapper = mount(Ui5Image, { props: { onPress: vueHandler } })
    const api = wrapper.vm as unknown as Ui5ImagePublicApi
    const handler = vi.fn()

    expect(api.hasListeners('press')).toBe(true)
    expect(api.hasListeners('load')).toBe(false)
    expect(api.hasListeners('')).toBe(false)

    api.attachLoad(handler)
    expect(api.hasListeners('load')).toBe(true)
    api.detachLoad(handler)
    expect(api.hasListeners('load')).toBe(false)

    api.attachEventOnce('customEvent', handler)
    expect(api.hasListeners('customEvent')).toBe(true)
    api.fireEvent('customEvent')
    expect(api.hasListeners('customEvent')).toBe(false)
    api.destroy()
    expect(api.hasListeners('press')).toBe(false)
    wrapper.unmount()
  })

  it('renders the SAP LightBox image wrapper and focuses its inner surface', async () => {
    const open = vi.fn()
    const wrapper = mount(Ui5Image, { props: { id: 'lightbox-image', src: '/detail.png', detailBox: { open } } })
    const root = wrapper.get('#lightbox-image')
    const image = wrapper.get('#lightbox-image-inner')

    expect(root.classes()).toContain('sapMLightBoxImage')
    expect(root.find('.sapMLightBoxMagnifyingGlass').exists()).toBe(true)
    expect(image.element.tagName).toBe('IMG')
    expect(image.classes()).toContain('sapMImg')
    expect(wrapper.vm.getDomRef()).toBe(root.element)
    expect(wrapper.vm.getFocusDomRef()).toBe(image.element)

    await image.trigger('click')
    expect(open).toHaveBeenCalledOnce()
    expect(wrapper.emitted('press')).toHaveLength(1)
    wrapper.unmount()
  })

  it('sizes the LightBox viewport layer and updates after resizing', async () => {
    const widthDescriptor = Object.getOwnPropertyDescriptor(window, 'innerWidth')
    const heightDescriptor = Object.getOwnPropertyDescriptor(window, 'innerHeight')
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 756 })
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 488 })
    const wrapper = mount(Ui5LightBox, {
      attachTo: document.body,
      props: { open: true, imageContent: [{ imageSrc: '/detail.png', title: 'Details' }] },
    })

    try {
      await nextTick()
      // LightBox#_onResize centers the popup in the viewport; the Popup block layer covers it.
      const lightBox = document.body.querySelector<HTMLElement>('.sapMLightBox')
      expect(document.getElementById('sap-ui-blocklayer-popup')?.classList.contains('sapUiBLy')).toBe(true)
      expect(lightBox?.style.left).toBe('378px')
      expect(lightBox?.style.top).toBe('244px')

      Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1000 })
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: 700 })
      window.dispatchEvent(new Event('resize'))
      await nextTick()
      expect(lightBox?.style.left).toBe('500px')
      expect(lightBox?.style.top).toBe('350px')
    }
    finally {
      wrapper.unmount()
      if (widthDescriptor)
        Object.defineProperty(window, 'innerWidth', widthDescriptor)
      if (heightDescriptor)
        Object.defineProperty(window, 'innerHeight', heightDescriptor)
    }
  })

  it('opens the LightBox when the required image source is present without a title', async () => {
    stubLightBoxImage()
    const wrapper = mount(Ui5LightBox, {
      attachTo: document.body,
      props: { imageContent: [{ imageSrc: '/detail.png', title: 'Details', alt: 'Detail image' }] },
    })
    const api = wrapper.vm as unknown as { open: () => unknown, isOpen: () => boolean }

    const returned = api.open() as typeof api

    expect(returned.isOpen()).toBe(true)
    expect(api.isOpen()).toBe(true)
    expect(wrapper.emitted('update:open')).toEqual([[true]])
    await nextTick()
    expect(document.body.querySelector('.sapMLightBox')).not.toBeNull()
    await flushPromises()
    const lightBoxImage = document.body.querySelector<HTMLImageElement>('.sapMLightBox .sapMImg')
    expect(lightBoxImage?.getAttribute('alt')).toBe('Detail image')
    wrapper.unmount()
    vi.unstubAllGlobals()
  })

  it('matches Popup open/close and ManagedObject visible no-op behavior', () => {
    const wrapper = mount(Ui5LightBox, {
      attachTo: document.body,
      props: { imageContent: [{ imageSrc: '/detail.png', title: 'Details' }] },
    })
    const api = wrapper.vm as unknown as Ui5LightBoxPublicApi

    expect(api.close().getId()).toBe(api.getId())
    expect(wrapper.emitted('update:open')).toBeUndefined()
    expect(api.open().open().getId()).toBe(api.getId())
    expect(wrapper.emitted('update:open')).toEqual([[true]])
    expect(api.close().close().getId()).toBe(api.getId())
    expect(wrapper.emitted('update:open')).toEqual([[true], [false]])

    expect(api.setVisible(true).getVisible()).toBe(true)
    expect(wrapper.emitted('update:visible')).toBeUndefined()
    api.setVisible(false).setVisible(false)
    expect(wrapper.emitted('update:visible')).toEqual([[false]])
    wrapper.unmount()
  })

  it('localizes LightBox dialog, close, and image-error text from pinned sap.m messages', async () => {
    const previousLanguage = document.documentElement.lang
    document.documentElement.lang = 'de'
    stubLightBoxImage(true)
    const wrapper = mount(Ui5LightBox, {
      attachTo: document.body,
      props: { open: true, imageContent: [{ imageSrc: '/missing-detail.png', title: 'Details', subtitle: 'Sommer' }] },
    })

    try {
      await nextTick()
      const labelId = document.querySelector('.sapMLightBox')?.getAttribute('aria-labelledby') ?? ''
      expect(document.getElementById(labelId)?.textContent).toBe('Vergrößertes Bild von Details Sommer')
      expect(document.querySelector('.sapMLightBox [id$="-closeButton"]')?.textContent?.trim()).toBe('Schließen')
      await flushPromises()
      const error = (document.querySelector('.sapMLightBoxErrorContainerTwoLines')?.textContent ?? '').replaceAll('\u00A0', ' ')
      expect(error).toContain('Ein Fehler ist aufgetreten.')
      expect(error).toContain('Das Bild wurde am angegebenen Speicherort nicht gefunden oder der Server ist nicht aktiv.')
    }
    finally {
      wrapper.unmount()
      document.documentElement.lang = previousLanguage
      vi.unstubAllGlobals()
    }
  })

  it('shows the pinned localized timeout state after ten seconds and cancels it on load', async () => {
    vi.useFakeTimers()
    const timeoutWrapper = mount(Ui5LightBox, {
      attachTo: document.body,
      props: { open: true, imageContent: [{ imageSrc: '/slow-detail.png', title: 'Details' }] },
    })

    try {
      await nextTick()
      await vi.advanceTimersByTimeAsync(9_999)
      expect(document.querySelector('.sapMLightBox .sapMBusyIndicator')).not.toBeNull()
      await vi.advanceTimersByTimeAsync(1)
      await nextTick()
      const timeoutMessage = (document.querySelector('.sapMLightBoxErrorContainer')?.textContent ?? '').replaceAll('\u00A0', ' ')
      expect(timeoutMessage).toContain('Image could not be loaded')
      expect(timeoutMessage).toContain('This image is too big to load right now. Please try again later.')
    }
    finally {
      timeoutWrapper.unmount()
      vi.useRealTimers()
    }

    vi.useFakeTimers()
    stubLightBoxImage()
    const loadedWrapper = mount(Ui5LightBox, {
      attachTo: document.body,
      props: { open: true, imageContent: [{ imageSrc: '/fast-detail.png', title: 'Details' }] },
    })

    try {
      await flushPromises()
      await vi.advanceTimersByTimeAsync(10_000)
      expect(document.querySelector('.sapMLightBoxImageContainer')).not.toBeNull()
      expect(document.querySelector('.sapMLightBoxErrorContainer')).toBeNull()
    }
    finally {
      loadedWrapper.unmount()
      vi.useRealTimers()
      vi.unstubAllGlobals()
    }
  })

  it('matches inherited LightBox interface identity, string form, and destroyed lifecycle', () => {
    const wrapper = mount(Ui5LightBox, { props: { id: 'lightbox-lifecycle' } })
    const api = wrapper.vm as unknown as Ui5LightBoxPublicApi

    expect(api.getInterface().getInterface()).toBe(api.getInterface())
    expect(api.toString()).toBe('Element sap.m.LightBox#lightbox-lifecycle')
    expect(api.isDestroyed()).toBe(false)
    wrapper.unmount()
    expect(api.isDestroyed()).toBe(true)
  })

  it('supports LightBox invalidation while open and closes when its image source is cleared', async () => {
    const wrapper = mount(Ui5LightBox, {
      attachTo: document.body,
      props: { id: 'lightbox-invalidate', open: true, imageContent: [{ imageSrc: '/detail.png', title: 'Details' }] },
    })
    const api = wrapper.vm as unknown as Ui5LightBoxPublicApi
    const initialRoot = document.querySelector('#lightbox-invalidate')

    expect(api.invalidate().getId()).toBe(api.getId())
    expect(api.isOpen()).toBe(true)
    await nextTick()
    expect(document.querySelector('#lightbox-invalidate')).not.toBe(initialRoot)
    const afterInvalidateRoot = document.querySelector('#lightbox-invalidate')
    expect(api.forceInvalidate().isOpen()).toBe(true)
    await nextTick()
    expect(document.querySelector('#lightbox-invalidate')).not.toBe(afterInvalidateRoot)

    await wrapper.setProps({ imageContent: [{ imageSrc: '', title: 'No image' }] })
    expect(api.invalidate().isOpen()).toBe(false)
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false])
    wrapper.unmount()
  })

  it('exposes and synchronizes the inherited visible property', async () => {
    const wrapper = mount(Ui5LightBox, {
      attachTo: document.body,
      props: { id: 'lightbox-visible', open: true, imageContent: [{ imageSrc: '/detail.png', title: '' }] },
    })
    const api = wrapper.vm as unknown as Ui5LightBoxPublicApi

    expect(api.getVisible()).toBe(true)
    expect(api.setVisible(false).getVisible()).toBe(false)
    expect(wrapper.emitted('update:visible')).toEqual([[false]])
    await nextTick()
    expect(document.querySelector('#lightbox-visible')).toBeNull()

    await wrapper.setProps({ visible: false })
    await wrapper.setProps({ visible: true })
    expect(api.getVisible()).toBe(true)
    await nextTick()
    expect(document.querySelector('#lightbox-visible')).not.toBeNull()
    wrapper.unmount()
  })

  it('keeps keyboard focus inside the LightBox at both focus sentinels', async () => {
    const wrapper = mount(Ui5LightBox, {
      attachTo: document.body,
      props: { id: 'focus-trap-lightbox', open: true, imageContent: [{ imageSrc: '/detail.png', title: 'Details' }] },
    })
    await nextTick()
    const firstSentinel = document.querySelector<HTMLElement>('#focus-trap-lightbox .sapMLightBoxFirstFE')!
    const lastSentinel = document.querySelector<HTMLElement>('#focus-trap-lightbox .sapMLightBoxLastFE')!
    const closeButton = document.querySelector<HTMLElement>('#focus-trap-lightbox-closeButton')!

    firstSentinel.focus()
    expect(document.activeElement).toBe(closeButton)
    // While loading, the first focusable element is the (tabbable) local busy indicator, as in UI5.
    lastSentinel.focus()
    expect(document.activeElement?.classList.contains('sapUiLocalBusyIndicator')).toBe(true)
    wrapper.unmount()
  })

  it('fires load and error events from the underlying image', async () => {
    const wrapper = mount(Ui5Image, { props: { src: '/missing.png' } })
    await wrapper.get('img').trigger('load')
    await wrapper.get('img').trigger('error')
    expect(wrapper.emitted('load')).toHaveLength(1)
    expect(wrapper.emitted('error')).toHaveLength(1)
    const loadEvent = wrapper.emitted('load')?.[0]?.[0] as { getParameter: (name: string) => undefined, getParameters: () => Record<string, never> }
    expect(loadEvent.getParameter('unused')).toBeUndefined()
    expect(loadEvent.getParameters()).toEqual({})
  })

  it('matches Control text-selection cancellation and fluent API behavior', () => {
    const wrapper = mount(Ui5Image, { attachTo: document.body })
    const api = wrapper.vm
    const parentListener = vi.fn()
    document.body.addEventListener('selectstart', parentListener)

    try {
      const allowed = new Event('selectstart', { bubbles: true, cancelable: true })
      wrapper.element.dispatchEvent(allowed)
      expect(allowed.defaultPrevented).toBe(false)
      expect(parentListener).toHaveBeenCalledOnce()

      parentListener.mockClear()
      expect(api.allowTextSelection(false).getId()).toBe(api.getId())
      const blocked = new Event('selectstart', { bubbles: true, cancelable: true })
      wrapper.element.dispatchEvent(blocked)
      expect(blocked.defaultPrevented).toBe(true)
      expect(parentListener).not.toHaveBeenCalled()

      api.allowTextSelection(true)
      const reenabled = new Event('selectstart', { bubbles: true, cancelable: true })
      wrapper.element.dispatchEvent(reenabled)
      expect(reenabled.defaultPrevented).toBe(false)
      expect(parentListener).toHaveBeenCalledOnce()
    }
    finally {
      document.body.removeEventListener('selectstart', parentListener)
      wrapper.unmount()
    }
  })

  it('exposes the inherited interface and Vue destruction state', () => {
    const wrapper = mount(Ui5Image, { props: { id: 'image-element-api', src: '/logo.png', alt: 'Logo' } })
    const api = wrapper.vm as unknown as { getInterface: () => { getId: () => string }, isDestroyed: () => boolean }

    expect(api.getInterface().getId()).toBe('image-element-api')
    expect(api.isDestroyed()).toBe(false)
    wrapper.unmount()
    expect(api.isDestroyed()).toBe(true)
  })
})
