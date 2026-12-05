import type { Ui5ModelBindingContext } from '@ui5-vue/core/ui5ModelContext'
import type { VNode } from 'vue'
import type { Ui5IllustrationEvent, Ui5IllustrationPublicApi } from '../../packages/ui5-vue/src/ui5Illustration'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick } from 'vue'
import { Ui5CustomData } from '../../packages/ui5-vue/src/ui5CustomData'
import Ui5Illustration from '../../packages/ui5-vue/src/Ui5Illustration.vue'
import { ui5IllustrationMetadata } from '../../packages/ui5-vue/src/ui5IllustrationMetadata'

describe('ui5 illustration', () => {
  afterEach(() => {
    document.getElementById('sap-ui-illustration-pool')?.remove()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('implements inherited Element dragDropConfig aggregation ownership and lifecycle', () => {
    function makeDragConfig(id: string) {
      let parent: unknown = null
      let aggregationName: string | undefined
      return {
        getId: () => id,
        getParent: () => parent,
        getParentAggregationName: () => aggregationName,
        setParent(value: unknown, name?: string) {
          parent = value
          aggregationName = name
          return this
        },
        destroy: vi.fn(),
      }
    }

    const wrapper = mount(Ui5Illustration)
    const api = wrapper.vm as unknown as Ui5IllustrationPublicApi
    const first = makeDragConfig('illustration-drag-config-first')
    const second = makeDragConfig('illustration-drag-config-second')

    expect(api.getDragDropConfig()).toEqual([])
    expect(api.addDragDropConfig(first).getId()).toBe(api.getId())
    api.insertDragDropConfig(second, 0)
    expect(api.getDragDropConfig()).toEqual([second, first])
    expect(api.indexOfDragDropConfig(first)).toBe(1)
    expect((first.getParent() as Ui5IllustrationPublicApi).getId()).toBe(api.getId())
    expect(first.getParentAggregationName()).toBe('dragDropConfig')
    expect(api.removeDragDropConfig(first)).toBe(first)
    expect(first.getParent()).toBeNull()
    expect(api.destroyDragDropConfig().getId()).toBe(api.getId())
    expect(second.destroy).toHaveBeenCalledOnce()
    expect(second.getParent()).toBeNull()
    expect(wrapper.emitted('update:dragDropConfig')).toEqual([[[first]], [[second, first]], [[second]], [[]]])
    wrapper.unmount()
  })

  it('supports inherited Control visibility and SAP hidden placeholder rendering', async () => {
    const wrapper = mount(Ui5Illustration, { props: { id: 'hidden-illustration', visible: false } })
    const api = wrapper.vm as unknown as Ui5IllustrationPublicApi

    expect(api.getVisible()).toBe(false)
    expect(api.getProperty('visible')).toBe(false)
    expect(api.toString()).toBe('Element sap.m.Illustration#hidden-illustration')
    expect(api.getDomRef()).toBeNull()
    expect(api.getFocusDomRef()).toBeNull()
    expect(api.getIdForLabel()).toBe('hidden-illustration')
    expect(wrapper.get('.sapUiHiddenPlaceholder').attributes('data-sap-ui')).toBe('sap-ui-invisible-hidden-illustration')
    expect(wrapper.find('.sapMIllustration').exists()).toBe(false)

    api.setVisible(true)
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()).toBe(wrapper.element)
    expect(api.getFocusDomRef()).toBe(wrapper.element)
    expect(api.isFocusable()).toBe(false)
    expect(wrapper.find('.sapMIllustration').exists()).toBe(true)
    expect(wrapper.emitted('update:visible')).toEqual([[true]])

    api.setProperty('visible', false)
    await wrapper.vm.$nextTick()
    expect(api.getVisible()).toBe(false)
    expect(wrapper.find('.sapMIllustration').exists()).toBe(false)
    expect(wrapper.emitted('update:visible')).toEqual([[true], [false]])
  })

  it('renders the SAP SVG-use structure and default accessibility contract', () => {
    const wrapper = mount(Ui5Illustration, { props: { id: 'illus', set: 'sapIllus', media: 'Spot', type: 'NoData' } })
    expect(wrapper.element.outerHTML).toContain('class="sapMIllustration"')
    expect(wrapper.attributes('role')).toBe('img')
    expect(wrapper.attributes('aria-label')).toBe('NoData')
    expect(wrapper.find('use').attributes()).toMatchObject({ href: '#sapIllus-Spot-NoData', width: '100%', height: '100%' })
  })

  it('applies imperative property setters immediately and suppresses unchanged updates', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('<svg viewBox="0 0 128 128"><path d="M0 0" /></svg>'))
    const wrapper = mount(Ui5Illustration, { props: { assetPath: '/assets/' } })
    const api = wrapper.vm as unknown as Ui5IllustrationPublicApi

    api.setSet('customSet').setMedia('customMedia').setType('customType').setDecorative(true)
    expect(api.getSet()).toBe('customSet')
    expect(api.getMedia()).toBe('customMedia')
    expect(api.getType()).toBe('customType')
    expect(api.getDecorative()).toBe(true)
    expect(api.getProperty('set')).toBe('customSet')
    expect(api.getProperty('media')).toBe('customMedia')
    expect(api.getProperty('type')).toBe('customType')
    expect(api.getProperty('decorative')).toBe(true)
    await flushPromises()
    expect(wrapper.attributes()).toMatchObject({ 'role': 'presentation', 'aria-hidden': 'true' })
    expect(wrapper.get('use').attributes('href')).toBe('#customSet-customMedia-customType')
    api.setSet('customSet').setMedia('customMedia').setType('customType').setDecorative(true).setVisible(true)
    expect(wrapper.emitted('update:set')).toEqual([['customSet']])
    expect(wrapper.emitted('update:media')).toEqual([['customMedia']])
    expect(wrapper.emitted('update:type')).toEqual([['customType']])
    expect(wrapper.emitted('update:decorative')).toEqual([[true]])
    expect(wrapper.emitted('update:visible')).toBeUndefined()
    wrapper.unmount()
  })

  it('matches ManagedObject property defaults, validation and unknown-property errors', () => {
    const wrapper = mount(Ui5Illustration, { props: { id: 'illustration-property-validation' } })
    const api = wrapper.vm as unknown as Ui5IllustrationPublicApi
    const unknownPropertyError = 'Property "missing" does not exist in Element sap.m.Illustration#illustration-property-validation'

    expect(api.getSet()).toBe('')
    expect(api.getMedia()).toBe('')
    expect(api.getType()).toBe('')
    expect(() => api.getProperty('missing' as never)).toThrow(unknownPropertyError)
    expect(() => api.setProperty('missing' as never, true)).toThrow(unknownPropertyError)
    expect(() => api.setDecorative('false' as never)).toThrow('"false" is of type string, expected boolean for property "decorative" of Element sap.m.Illustration#illustration-property-validation')
    expect(() => api.setProperty('visible', 'false' as never)).toThrow('"false" is of type string, expected boolean for property "visible" of Element sap.m.Illustration#illustration-property-validation')

    api.setDecorative(null as never).setSet(42 as never)
    expect(api.getDecorative()).toBe(false)
    expect(api.getSet()).toBe('42')
    wrapper.unmount()
  })

  it('supports inherited busy and blocked Control property APIs', () => {
    const wrapper = mount(Ui5Illustration, { props: { id: 'illustration-control-properties' } })
    const api = wrapper.vm as unknown as Ui5IllustrationPublicApi

    expect(api.getBlocked()).toBe(false)
    expect(api.getBusy()).toBe(false)
    expect(api.isBusy()).toBe(false)
    expect(api.getBusyIndicatorDelay()).toBe(1000)
    expect(api.getBusyIndicatorSize()).toBe('Medium')
    expect(api.getProperty('busy')).toBe(false)

    api.setBlocked(true).setBusy(true).setBusyIndicatorDelay(250).setBusyIndicatorSize('Small')
    expect(api.getBlocked()).toBe(true)
    expect(api.isBusy()).toBe(true)
    expect(api.getProperty('busyIndicatorDelay')).toBe(250)
    expect(api.getBusyIndicatorSize()).toBe('Small')
    expect(wrapper.emitted('update:blocked')).toEqual([[true]])
    expect(wrapper.emitted('update:busy')).toEqual([[true]])
    expect(wrapper.emitted('update:busyIndicatorDelay')).toEqual([[250]])
    expect(wrapper.emitted('update:busyIndicatorSize')).toEqual([['Small']])
    api.setProperty('busyIndicatorDelay', null)
    expect(api.getBusyIndicatorDelay()).toBe(1000)
    expect(() => api.setBusyIndicatorSize('Invalid' as never)).toThrow(/not a valid BusyIndicatorSize/)
    wrapper.unmount()
  })

  it('renders delayed busy and blocked layers with the inherited Control semantics', async () => {
    vi.useFakeTimers()
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('<svg viewBox="0 0 128 128"><path d="M0 0" /></svg>'))
    const wrapper = mount(Ui5Illustration, {
      props: { id: 'illustration-busy-state', set: 'sapIllus', media: 'Spot', type: 'NoData', assetPath: '/assets/', busy: true, busyIndicatorDelay: 100 },
    })
    const api = wrapper.vm as unknown as Ui5IllustrationPublicApi

    expect(wrapper.attributes('aria-busy')).toBeUndefined()
    expect(wrapper.find('foreignObject').exists()).toBe(false)
    await vi.advanceTimersByTimeAsync(99)
    expect(wrapper.find('foreignObject').exists()).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('aria-busy')).toBe('true')
    expect(wrapper.get('[role="progressbar"]').attributes('aria-valuetext')).toBe('Please wait')
    expect(api.getFocusDomRef()).toBe(wrapper.get('.sapUiLocalBusyIndicator').element)

    api.setBusy(false)
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('aria-busy')).toBeUndefined()
    api.setBlocked(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.sapUiBlockLayerOnly').attributes('tabindex')).toBe('0')
    expect(api.getFocusDomRef()).toBe(wrapper.get('.sapUiBlockLayer').element)
    wrapper.unmount()
    vi.useRealTimers()
  })

  it('loads, caches and registers official illustration SVG assets in the pool', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('<svg viewBox="0 0 128 128"><path d="M0 0" /></svg>'))
    const wrapper = mount(Ui5Illustration, { props: { set: 'sapIllus', media: 'Spot', type: 'NoData', assetPath: '/ui5/illustrations/' } })
    await flushPromises()
    expect(fetchMock).toHaveBeenCalledWith('/ui5/illustrations/sapIllus-Spot-NoData.svg')
    const loadedAsset = document.querySelector('#sap-ui-illustration-pool #sapIllus-Spot-NoData')
    expect(loadedAsset?.localName).toBe('svg')
    expect(loadedAsset?.namespaceURI).toBe('http://www.w3.org/2000/svg')
    expect(loadedAsset?.querySelector('path')?.namespaceURI).toBe('http://www.w3.org/2000/svg')
    expect(wrapper.find('use').attributes('href')).toBe('#sapIllus-Spot-NoData')
  })

  it('loads shared SVG patterns before registering a pattern-based illustration', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      if (String(input).endsWith('/sapIllus-Patterns.svg'))
        return new Response('<svg><defs><pattern id="sapIllus_PatternHighlight"><circle cx="1" cy="1" r="1" /></pattern></defs></svg>')
      return new Response('<svg viewBox="0 0 128 128"><path class="sapIllus_PatternHighlight" d="M0 0" /></svg>')
    })
    const wrapper = mount(Ui5Illustration, { props: { set: 'sapIllus', media: 'Scene', type: 'PatternAsset', assetPath: '/ui5/illustrations/' } })
    await flushPromises()

    const pool = document.getElementById('sap-ui-illustration-pool')!
    expect(fetchMock).toHaveBeenCalledWith('/ui5/illustrations/sapIllus-Scene-PatternAsset.svg')
    expect(fetchMock).toHaveBeenCalledWith('/ui5/illustrations/sapIllus-Patterns.svg')
    expect(pool.querySelector('#sapIllus_PatternHighlight')?.localName).toBe('pattern')
    expect(pool.querySelector('#sapIllus-Scene-PatternAsset')?.localName).toBe('svg')
    wrapper.unmount()
  })

  it('logs asset failures and leaves the renderer pointed at the requested symbol', async () => {
    const failure = new Error('missing illustration')
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockRejectedValue(failure)
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mount(Ui5Illustration, {
      props: { set: 'sapIllus', media: 'Spot', type: 'MissingAsset', assetPath: '/ui5/illustrations/' },
    })
    await flushPromises()

    expect(fetchMock).toHaveBeenCalledWith('/ui5/illustrations/sapIllus-Spot-MissingAsset.svg')
    expect(error).toHaveBeenCalledWith(failure)
    expect(wrapper.find('use').attributes('href')).toBe('#sapIllus-Spot-MissingAsset')
    expect(document.querySelector('#sap-ui-illustration-pool #sapIllus-Spot-MissingAsset')).toBeNull()
    wrapper.unmount()
  })

  it('rejects unsuccessful HTTP responses without registering an illustration symbol', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('Not found', { status: 404 }))
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(Ui5Illustration, {
      props: { set: 'sapIllus', media: 'Spot', type: 'HttpErrorAsset', assetPath: '/ui5/illustrations/' },
    })
    await flushPromises()

    expect(fetchMock).toHaveBeenCalledWith('/ui5/illustrations/sapIllus-Spot-HttpErrorAsset.svg')
    expect(warning).toHaveBeenCalledWith(expect.objectContaining({ message: 'Illustration asset sapIllus-Spot-HttpErrorAsset could not be loaded (404).' }))
    expect(wrapper.find('use').attributes('href')).toBe('#sapIllus-Spot-HttpErrorAsset')
    expect(document.querySelector('#sap-ui-illustration-pool #sapIllus-Spot-HttpErrorAsset')).toBeNull()
    wrapper.unmount()
  })

  it('rejects malformed SVG XML without registering an illustration symbol', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('<svg><path></svg>'))
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mount(Ui5Illustration, {
      props: { set: 'sapIllus', media: 'Spot', type: 'MalformedAsset', assetPath: '/ui5/illustrations/' },
    })
    await flushPromises()

    expect(fetchMock).toHaveBeenCalledWith('/ui5/illustrations/sapIllus-Spot-MalformedAsset.svg')
    expect(error).toHaveBeenCalledWith(expect.objectContaining({ message: 'Illustration asset sapIllus-Spot-MalformedAsset is not valid SVG.' }))
    expect(wrapper.find('use').attributes('href')).toBe('#sapIllus-Spot-MalformedAsset')
    expect(document.querySelector('#sap-ui-illustration-pool #sapIllus-Spot-MalformedAsset')).toBeNull()
    wrapper.unmount()
  })

  it('retries a failed asset request when another Illustration requests the same symbol', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockRejectedValueOnce(new Error('temporary asset failure'))
      .mockResolvedValueOnce(new Response('<svg viewBox="0 0 128 128"><path d="M0 0" /></svg>'))
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const first = mount(Ui5Illustration, {
      props: { set: 'sapIllus', media: 'Spot', type: 'RetryAsset', assetPath: '/ui5/illustrations/' },
    })
    await flushPromises()
    first.unmount()

    const second = mount(Ui5Illustration, {
      props: { set: 'sapIllus', media: 'Spot', type: 'RetryAsset', assetPath: '/ui5/illustrations/' },
    })
    await flushPromises()

    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(error).toHaveBeenCalledTimes(1)
    expect(document.querySelector('#sap-ui-illustration-pool #sapIllus-Spot-RetryAsset')?.localName).toBe('svg')
    second.unmount()
  })

  it('loads an identifier changed while hidden and ignores stale request completion', async () => {
    let resolveOld!: (response: Response) => void
    let resolveCurrent!: (response: Response) => void
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockImplementationOnce(() => new Promise(resolve => resolveOld = resolve))
      .mockImplementationOnce(() => new Promise(resolve => resolveCurrent = resolve))
    const wrapper = mount(Ui5Illustration, {
      props: { visible: false, set: 'sapIllus', media: 'Spot', type: 'AsyncOld', assetPath: '/ui5/illustrations/' },
    })
    const api = wrapper.vm as unknown as Ui5IllustrationPublicApi
    await flushPromises()
    expect(fetchMock).toHaveBeenCalledTimes(1)

    api.setType('AsyncCurrent')
    await flushPromises()
    expect(fetchMock).toHaveBeenCalledTimes(2)
    resolveCurrent(new Response('<svg viewBox="0 0 128 128"><path d="M1 1" /></svg>'))
    await flushPromises()
    resolveOld(new Response('<svg viewBox="0 0 128 128"><path d="M2 2" /></svg>'))
    await flushPromises()

    api.setVisible(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('use').attributes('href')).toBe('#sapIllus-Spot-AsyncCurrent')
    expect(document.querySelector('#sap-ui-illustration-pool #sapIllus-Spot-AsyncCurrent')).not.toBeNull()
    wrapper.unmount()
  })

  it.each(['SuccessBalloon', 'SuccessCheckMark'])('resolves the SAP IllustrationPool Dot substitution for %s', async (type) => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('<svg viewBox="0 0 128 128"><path d="M0 0" /></svg>'))
    const wrapper = mount(Ui5Illustration, { props: { set: 'sapIllus', media: 'Dot', type, assetPath: '/ui5/illustrations/' } })
    await flushPromises()

    expect(fetchMock).toHaveBeenCalledWith(`/ui5/illustrations/sapIllus-Spot-${type}.svg`)
    expect(wrapper.find('use').attributes('href')).toBe(`#sapIllus-Spot-${type}`)
    expect(document.querySelector(`#sap-ui-illustration-pool #sapIllus-Spot-${type}`)).not.toBeNull()
  })

  it('supports decorative mode and both ARIA associations', () => {
    const wrapper = mount(Ui5Illustration, { props: { decorative: true, ariaLabelledBy: ['label'], ariaDescribedBy: ['description'] } })
    expect(wrapper.attributes('role')).toBe('presentation')
    expect(wrapper.attributes('aria-hidden')).toBe('true')
    expect(wrapper.attributes('aria-labelledby')).toBe('label')
    expect(wrapper.attributes('aria-describedby')).toBe('description')
  })

  it('supports the inherited fieldHelpDisplay association', async () => {
    const wrapper = mount(Ui5Illustration, { props: { fieldHelpDisplay: 'initial-help' } })
    const api = wrapper.vm as unknown as Ui5IllustrationPublicApi
    const help = { getId: () => 'help-element' }

    expect(api.getFieldHelpDisplay()).toBe('initial-help')
    expect(api.setFieldHelpDisplay(help).getId()).toBe(api.getId())
    await wrapper.vm.$nextTick()
    expect(api.getFieldHelpDisplay()).toBe('help-element')
    expect(wrapper.emitted('update:fieldHelpDisplay')).toEqual([[help]])
    api.setFieldHelpDisplay('help-element')
    expect(wrapper.emitted('update:fieldHelpDisplay')).toHaveLength(1)
    await wrapper.setProps({ fieldHelpDisplay: 'controlled-help' })
    expect(api.getFieldHelpDisplay()).toBe('controlled-help')
    expect(() => api.setFieldHelpDisplay(1 as never)).toThrow('fieldHelpDisplay must be an element, ID, or null')
    wrapper.unmount()
  })

  it('applies managed properties, associations, aggregations and events from settings', () => {
    const wrapper = mount(Ui5Illustration, { props: { id: 'settings-illustration' } })
    const api = wrapper.vm as unknown as Ui5IllustrationPublicApi
    const parseError = vi.fn()
    const customData = new Ui5CustomData({ key: 'source', value: 'settings' })

    expect(api.applySettings({
      visible: false,
      set: 'sapIllus',
      media: 'Spot',
      type: 'NoData',
      decorative: true,
      fieldGroupIds: ['form'],
      fieldHelpDisplay: 'help-target',
      ariaLabelledBy: ['title-target'],
      customData: [customData],
      parseError,
    }).getId()).toBe('settings-illustration')
    expect(api.getVisible()).toBe(false)
    expect(api.getProperty('type')).toBe('NoData')
    expect(api.getFieldGroupIds()).toEqual(['form'])
    expect(api.getFieldHelpDisplay()).toBe('help-target')
    expect(api.getAriaLabelledBy()).toEqual(['title-target'])
    expect(api.getCustomData()).toEqual([customData])
    api.fireParseError({ message: 'parse failed' })
    expect(parseError).toHaveBeenCalledOnce()
    expect(() => api.applySettings({ unknownSetting: true })).toThrow('Unknown setting "unknownSetting"')
    expect(() => api.applySettings({ id: 'different-id' })).toThrow('id setting cannot be changed')
    wrapper.unmount()
  })

  it('clones Illustration properties and aggregated children into a Vue vnode', () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('<svg viewBox="0 0 128 128"><path d="M0 0" /></svg>'))
    const customData = new Ui5CustomData({ key: 'clone-source', value: 'kept' })
    const wrapper = mount(Ui5Illustration, {
      props: { id: 'clone-source', set: 'sapIllus', media: 'Spot', type: 'NoData', decorative: true, customData: [customData], assetPath: '/test-assets' },
    })
    const api = wrapper.vm as unknown as Ui5IllustrationPublicApi
    api.addStyleClass('clone-style')

    const clone = api.clone('copy') as VNode
    expect((clone.type as { __name?: string }).__name).toBe('Ui5Illustration')
    expect(clone.props).toMatchObject({ id: 'clone-source-copy', set: 'sapIllus', media: 'Spot', type: 'NoData', decorative: true })
    expect(clone.props?.class).toContain('clone-style')
    expect(clone.props?.customData).toHaveLength(1)
    expect(clone.props?.customData[0]).not.toBe(customData)
    expect((clone.props?.customData[0] as Ui5CustomData).getValue()).toBe('kept')
    expect(clone.props?.assetPath).toBe('/test-assets')
    const bareClone = api.clone('bare', [], { cloneChildren: false }) as VNode
    expect(bareClone.props?.customData).toEqual([])
    expect(bareClone.props?.id).toBe('clone-source-bare')
    const host = mount(defineComponent({ render: () => clone }))
    const cloneWrapper = host.findComponent(Ui5Illustration)
    const cloneApi = cloneWrapper.vm as unknown as Ui5IllustrationPublicApi
    expect(cloneApi.getId()).toBe('clone-source-copy')
    expect(cloneApi.getCustomData()[0]).not.toBe(customData)
    expect(cloneApi.getCustomData()[0]?.getParent()).toBe(cloneApi.getInterface())
    host.unmount()
    wrapper.unmount()
  })

  it('removes the first matching ARIA association and emits the updated association', () => {
    const wrapper = mount(Ui5Illustration, { props: { ariaLabelledBy: ['label', 'label', 'other'], ariaDescribedBy: ['description'] } })
    const api = wrapper.vm as unknown as Ui5IllustrationPublicApi

    expect(api.removeAriaLabelledBy('label')).toBe('label')
    expect(api.getAriaLabelledBy()).toEqual(['label', 'other'])
    expect(api.removeAriaLabelledBy('missing')).toBeNull()
    expect(api.removeAriaDescribedBy('description')).toBe('description')
    expect(api.getAriaDescribedBy()).toEqual([])
    expect(wrapper.emitted('update:ariaLabelledBy')).toEqual([[['label', 'other']]])
    expect(wrapper.emitted('update:ariaDescribedBy')).toEqual([[[]]])
  })

  it('exposes SAP property, association, class and metadata methods', async () => {
    const wrapper = mount(Ui5Illustration, { props: { id: 'api', set: 'sapIllus', media: 'Spot', type: 'NoData' } })
    const api = wrapper.vm as unknown as Ui5IllustrationPublicApi
    expect(api.getMetadata()).toBe(ui5IllustrationMetadata)
    expect(api.getSet()).toBe('sapIllus')
    api.addAriaLabelledBy('title')
    expect(api.getAriaLabelledBy()).toEqual(['title'])
    expect(api.removeAllAriaLabelledBy()).toEqual(['title'])
    expect(api.addStyleClass('custom-illustration').hasStyleClass('custom-illustration')).toBe(true)
    expect(api.getDomRef()).toBe(wrapper.element)
    expect(api.isA('sap.m.Illustration')).toBe(true)
  })

  it('implements every public API method declared by the inherited metadata', () => {
    const wrapper = mount(Ui5Illustration)
    const api = wrapper.vm as unknown as Ui5IllustrationPublicApi
    expect(ui5IllustrationMetadata.getAllPublicMethods().filter(name => typeof (api as unknown as Record<string, unknown>)[name] !== 'function')).toEqual([])
    wrapper.unmount()
  })

  it('binds Illustration properties to a model and writes two-way changes back', () => {
    const binding = {
      getValue: () => 'sapIllus',
      setValue: vi.fn(),
      attachChange: vi.fn(),
      detachChange: vi.fn(),
      destroy: vi.fn(),
    }
    const model = { bindProperty: vi.fn(() => binding) }
    const wrapper = mount(Ui5Illustration)
    const api = wrapper.vm as unknown as Ui5IllustrationPublicApi

    api.setModel(model as never).bindProperty('set', '/illustrationSet')
    expect(api.getSet()).toBe('sapIllus')
    expect(api.isBound('set')).toBe(true)
    expect(api.getBinding('set')).toBe(binding)
    expect(api.getBindingInfo('set')?.path).toBe('/illustrationSet')
    api.setSet('customSet')
    expect(binding.setValue).toHaveBeenCalledWith('customSet')
    api.unbindProperty('set')
    expect(api.isBound('set')).toBe(false)
    expect(api.getSet()).toBe('')
    expect(binding.destroy).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('binds customData aggregation items from list contexts and destroys them on unbind', () => {
    const context = { getPath: () => '/items/0', getObject: () => ({ key: 'bound', value: 'value' }) } satisfies Ui5ModelBindingContext
    const binding = {
      getLength: () => 1,
      getContexts: () => [context],
      attachChange: vi.fn(),
      detachChange: vi.fn(),
      destroy: vi.fn(),
    }
    const model = { bindList: vi.fn(() => binding) }
    const wrapper = mount(Ui5Illustration)
    const api = wrapper.vm as unknown as Ui5IllustrationPublicApi

    api.setModel(model as never).bindAggregation('customData', {
      path: '/items',
      factory: (_id, itemContext) => {
        const item = itemContext.getObject?.() as { key?: string, value?: string } | undefined
        return { key: item?.key, value: item?.value }
      },
    })
    const [item] = api.getCustomData()
    expect(item?.getKey()).toBe('bound')
    expect(item?.getValue()).toBe('value')
    expect(api.getBinding('customData')).toBe(binding)
    api.unbindAggregation('customData')
    expect(api.getCustomData()).toEqual([])
    expect(binding.destroy).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('places the mounted Illustration at a DOM target in UI5 positions', async () => {
    const wrapper = mount(Ui5Illustration, { attachTo: document.body })
    const api = wrapper.vm as unknown as Ui5IllustrationPublicApi
    const target = document.createElement('div')
    const first = document.createElement('span')
    const second = document.createElement('span')
    target.append(first, second)
    document.body.append(target)

    expect(api.placeAt(target, 'first').getId()).toBe(api.getId())
    await nextTick()
    expect(target.firstElementChild).toBe(wrapper.element)
    api.placeAt(target, 1)
    await nextTick()
    expect(target.children[1]).toBe(wrapper.element)
    api.placeAt(target, 'only')
    await nextTick()
    expect([...target.children]).toEqual([wrapper.element])
    wrapper.unmount()
    target.remove()
  })

  it('supports inherited model and binding-context APIs', () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('<svg viewBox="0 0 128 128"></svg>'))
    const wrapper = mount(Ui5Illustration)
    const api = wrapper.vm as unknown as Ui5IllustrationPublicApi
    const defaultModel = { value: 'default' }
    const namedModel = { value: 'named' }
    const context = { getPath: () => '/items/1' } satisfies Ui5ModelBindingContext
    const contextChanged = vi.fn()

    expect(api.hasModel()).toBe(false)
    expect(api.setModel(defaultModel).getId()).toBe(api.getId())
    api.setModel(namedModel, 'named')
    expect(api.getModel()).toBe(defaultModel)
    expect(api.getModel('named')).toBe(namedModel)
    expect(api.getOwnModels()).toEqual(new Map([['', defaultModel], ['named', namedModel]]))
    expect(api.hasModel('named')).toBe(true)

    api.attachModelContextChange(contextChanged)
    api.setModel(defaultModel)
    expect(contextChanged).not.toHaveBeenCalled()
    api.setModel({ value: 'replacement' })
    expect(contextChanged).toHaveBeenCalledTimes(1)

    expect(api.setBindingContext(context, 'named').getId()).toBe(api.getId())
    expect(api.getBindingContext('named')).toBe(context)
    expect(api.getBindingContextPath('named')).toBe('/items/1')
    api.setBindingContext(null)
    expect(api.getBindingContext()).toBeNull()
    expect(api.getBindingContextPath()).toBeUndefined()
    api.setBindingContext(undefined)
    expect(api.getBindingContext()).toBeUndefined()
    expect(contextChanged).toHaveBeenCalledTimes(4)
    api.detachModelContextChange(contextChanged)
    api.fireModelContextChange()
    expect(contextChanged).toHaveBeenCalledTimes(4)

    const fieldGroupIds = vi.fn((event: Ui5IllustrationEvent) => event.getParameter('fieldGroupIds'))
    api.attachValidateFieldGroup(fieldGroupIds)
    api.fireValidateFieldGroup(['address'])
    expect(fieldGroupIds).toHaveReturnedWith(['address'])
    wrapper.unmount()
  })

  it('supports inherited field-group property and event APIs', () => {
    const wrapper = mount(Ui5Illustration, { props: { fieldGroupIds: ['street', 'address'] } })
    const api = wrapper.vm as unknown as Ui5IllustrationPublicApi
    const validate = vi.fn((event: Ui5IllustrationEvent) => event.getParameter('fieldGroupIds'))

    expect(api.getFieldGroupIds()).toEqual(['street', 'address'])
    expect(api.getProperty('fieldGroupIds')).toEqual(['street', 'address'])
    expect(api.checkFieldGroupIds()).toBe(true)
    expect(api.checkFieldGroupIds('street,address')).toBe(true)
    expect(api.checkFieldGroupIds(['street', 'missing'])).toBe(false)
    expect(api.getControlsByFieldGroupId()).toEqual([])
    expect(api.getControlsByFieldGroup()).toEqual([])

    api.attachValidateFieldGroup(validate)
    expect(api.fireValidateFieldGroup(['address']).getId()).toBe(api.getId())
    expect(validate).toHaveReturnedWith(['address'])
    api.setFieldGroupIds(['city'])
    expect(api.getFieldGroupIds()).toEqual(['city'])
    expect(wrapper.emitted('update:fieldGroupIds')).toEqual([[['city']]])
    api.setProperty('fieldGroupIds', ['postal'])
    expect(api.getFieldGroupIds()).toEqual(['postal'])
    api.setProperty('fieldGroupIds', null as never)
    expect(api.getFieldGroupIds()).toEqual([])
    expect(() => api.setFieldGroupIds(['valid', 1] as never)).toThrow('expected string[] for property "fieldGroupIds"')
    wrapper.unmount()
  })

  it('binds and unbinds object contexts through inherited binding aliases', () => {
    const createdBindings: Array<{ destroy: ReturnType<typeof vi.fn>, getPath: () => string, getBoundContext: () => Ui5ModelBindingContext, attachChange: ReturnType<typeof vi.fn>, detachChange: ReturnType<typeof vi.fn> }> = []
    const model = {
      bindContext: (path: string) => {
        const context: Ui5ModelBindingContext = { getPath: () => path, getObject: () => ({ path }) }
        const binding = {
          getPath: () => path,
          getBoundContext: () => context,
          attachChange: vi.fn(),
          detachChange: vi.fn(),
          destroy: vi.fn(),
        }
        createdBindings.push(binding)
        return binding
      },
    }
    const wrapper = mount(Ui5Illustration)
    const api = wrapper.vm as unknown as Ui5IllustrationPublicApi
    const contextChanges = vi.fn()
    api.attachModelContextChange(contextChanges)

    expect(api.setModel(model).getId()).toBe(api.getId())
    api.bindObject('/catalog/item')
    expect(api.getBindingContextPath()).toBe('/catalog/item')
    expect(api.getBindingContext()?.getObject?.()).toEqual({ path: '/catalog/item' })
    expect(api.getObjectBinding()?.getPath?.()).toBe('/catalog/item')
    expect(api.bindContext('/catalog/alias').getId()).toBe(api.getId())
    expect(api.getObjectBinding()).toBe(api.getElementBinding())
    expect(createdBindings[0]?.destroy).toHaveBeenCalledOnce()
    api.unbindElement()
    expect(api.getBindingContext()).toBeUndefined()
    expect(createdBindings[1]?.destroy).toHaveBeenCalledOnce()
    expect(contextChanges).toHaveBeenCalled()
    wrapper.unmount()
  })

  it('queries nested control aggregations for matching field groups', () => {
    function makeControl(id: string, groups: string[], children: unknown[] = []) {
      const metadata = {
        getAllAggregations: () => ({ content: { name: 'content', type: 'sap.ui.core.Control', multiple: true } }),
      }
      return {
        getId: () => id,
        getDomRef: () => document.createElement('div'),
        getFieldGroupIds: () => [...groups],
        checkFieldGroupIds: (ids?: string | string[]) => {
          const expected = typeof ids === 'string' ? (ids ? ids.split(',') : []) : ids
          return Array.isArray(expected) ? expected.every(group => groups.includes(group)) : groups.length > 0
        },
        isA: (name: string) => name === 'sap.ui.core.Control',
        getMetadata: () => metadata,
        getAggregation: (name: string) => name === 'content' ? [...children] : null,
      }
    }
    const nestedMatch = makeControl('nested-match', ['address', 'required'])
    const nestedMiss = makeControl('nested-miss', ['address'])
    const nestedContainer = {
      getMetadata: () => ({ getAllAggregations: () => ({ content: {} }) }),
      getAggregation: (name: string) => name === 'content' ? [nestedMatch, nestedMiss] : null,
    }
    const direct = makeControl('direct', ['address'], [nestedContainer])
    const wrapper = mount(Ui5Illustration, { props: { dependents: [direct] } })
    const api = wrapper.vm as unknown as Ui5IllustrationPublicApi

    expect(api.getControlsByFieldGroupId('address,required').map(control => control.getId())).toEqual(['nested-match'])
    expect(api.getControlsByFieldGroup('address').map(control => control.getId())).toEqual(['direct', 'nested-match', 'nested-miss'])
    expect(api.findAggregatedObjects().map(value => (value as { getId?: () => string }).getId?.())).toEqual(['direct'])
    expect(api.findAggregatedObjects(true, value => value === nestedMiss)).toEqual([nestedMiss])
    expect(api.findElements(true).map(value => (value as { getId?: () => string }).getId?.())).toEqual(['direct', undefined, 'nested-match', 'nested-miss'])
    wrapper.unmount()
  })

  it('supports inherited event delegates for DOM and render lifecycle events', async () => {
    const wrapper = mount(Ui5Illustration)
    const api = wrapper.vm as unknown as Ui5IllustrationPublicApi
    const listener = { calls: [] as string[] }
    const browserHandler = function (this: unknown) {
      (this as typeof listener).calls.push('browser')
    }
    const delegate = {
      onclick(this: typeof listener) { this.calls.push('click') },
      onBeforeRendering(this: typeof listener) { this.calls.push('before') },
      onAfterRendering(this: typeof listener) { this.calls.push('after') },
    }

    expect(api.addEventDelegate(delegate, listener).getId()).toBe(api.getId())
    wrapper.element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    api.setDecorative(true)
    await wrapper.vm.$nextTick()
    expect(listener.calls).toEqual(['click', 'before', 'after'])
    expect(api.removeEventDelegate(delegate).getId()).toBe(api.getId())
    wrapper.element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(listener.calls).toEqual(['click', 'before', 'after'])
    api.attachBrowserEvent('click.illustration keydown.illustration', browserHandler, listener)
    wrapper.element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    wrapper.element.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true }))
    expect(listener.calls).toEqual(['click', 'before', 'after', 'browser', 'browser'])
    api.detachBrowserEvent('click.illustration keydown.illustration', browserHandler, listener)
    wrapper.element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(listener.calls).toHaveLength(5)
    expect(() => api.addEventDelegate(null as never)).toThrow('delegate must be an object')
    wrapper.unmount()
  })

  it('matches inherited tooltip aggregation and text helpers', async () => {
    const wrapper = mount(Ui5Illustration, { props: { tooltip: 'A tooltip' } })
    const api = wrapper.vm as unknown as Ui5IllustrationPublicApi
    const tooltipControl = { getText: () => 'Tooltip control', destroy: vi.fn() }

    expect(api.getTooltip()).toBe('A tooltip')
    expect(api.getTooltip_AsString()).toBe('A tooltip')
    expect(api.getTooltip_Text()).toBe('A tooltip')
    expect(wrapper.attributes('title')).toBe('A tooltip')

    api.setTooltip(tooltipControl)
    await wrapper.vm.$nextTick()
    expect(api.getTooltip()).toBe(tooltipControl)
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(api.getTooltip_Text()).toBe('Tooltip control')
    expect(wrapper.attributes('title')).toBe('Tooltip control')
    expect(wrapper.emitted('update:tooltip')).toEqual([[tooltipControl]])

    api.destroyTooltip()
    await wrapper.vm.$nextTick()
    expect(tooltipControl.destroy).toHaveBeenCalledOnce()
    expect(api.getTooltip()).toBeNull()
    expect(wrapper.attributes('title')).toBeUndefined()
    expect(wrapper.emitted('update:tooltip')).toEqual([[tooltipControl], [null]])
    wrapper.unmount()
  })

  it('implements inherited EventProvider registration, dispatch, and lifecycle APIs', () => {
    const wrapper = mount(Ui5Illustration, { props: { id: 'event-illustration' } })
    const api = wrapper.vm as unknown as Ui5IllustrationPublicApi
    const listener = { name: 'listener' }
    const handler = vi.fn(function (this: typeof listener, event: Ui5IllustrationEvent, data?: unknown) {
      expect(this).toBe(listener)
      expect(data).toBe('payload')
      event.preventDefault()
    })

    expect(api.getInterface().getId()).toBe(api.getId())
    expect(api.isDestroyed()).toBe(false)
    expect(api.getMetadata().getAllPublicMethods()).toContain('hasListeners')
    expect(api.hasListeners('custom')).toBe(false)
    api.attachEvent('custom', 'payload', handler, listener)
    expect(api.hasListeners('custom')).toBe(true)
    expect(api.fireEvent('custom', {}, true)).toBe(false)
    expect(handler).toHaveBeenCalledOnce()
    api.detachEvent('custom', handler, listener)
    expect(api.hasListeners('custom')).toBe(false)

    const once = vi.fn()
    api.attachEventOnce('once', once)
    api.fireEvent('once')
    api.fireEvent('once')
    expect(once).toHaveBeenCalledOnce()
    expect(api.hasListeners('once')).toBe(false)

    const sharedHandler = vi.fn()
    api.attachEvent('mixed', sharedHandler).attachEventOnce('mixed', sharedHandler)
    api.fireEvent('mixed')
    expect(api.hasListeners('mixed')).toBe(true)
    api.fireEvent('mixed')
    expect(sharedHandler).toHaveBeenCalledTimes(3)
    expect(api.hasListeners('mixed')).toBe(true)

    wrapper.unmount()
    expect(api.isDestroyed()).toBe(true)
    expect(api.hasListeners('mixed')).toBe(false)
  })

  it('matches inherited parent, property shorthand, text-selection and origin-info APIs', () => {
    const wrapper = mount(Ui5Illustration)
    const api = wrapper.vm as unknown as Ui5IllustrationPublicApi
    const originInfo = { source: 'i18n', locale: 'de' }
    const localizedType = Object.assign(Reflect.construct(String, ['NoData']) as object, { originInfo })

    expect(api.getParent()).toBeNull()
    expect(api.prop('type', 'Draft')?.getType()).toBe('Draft')
    expect(api.prop('type')).toBe('Draft')
    expect(api.prop('missing')).toBeUndefined()
    api.setType(localizedType as unknown as string)
    expect(api.getType()).toBe(localizedType)
    expect(api.getOriginInfo('type')).toBe(originInfo)
    expect(api.getOriginInfo('missing')).toBeNull()
    expect(api.getOriginInfo()).toBeNull()

    const selection = new Event('selectstart', { bubbles: true, cancelable: true })
    api.allowTextSelection(false)
    wrapper.element.dispatchEvent(selection)
    expect(selection.defaultPrevented).toBe(true)
    api.allowTextSelection(true)
    const allowedSelection = new Event('selectstart', { bubbles: true, cancelable: true })
    wrapper.element.dispatchEvent(allowedSelection)
    expect(allowedSelection.defaultPrevented).toBe(false)
    expect(() => api.allowTextSelection('false' as never)).toThrow('Control.allowTextSelection expects a boolean')
    wrapper.unmount()
  })

  it('implements the inherited CustomData aggregation and data() API', async () => {
    const initial = new Ui5CustomData({ id: 'initial-data', key: 'audit', value: 'first', writeToDom: true })
    const wrapper = mount(Ui5Illustration, { props: { customData: [initial] } })
    const api = wrapper.vm as unknown as Ui5IllustrationPublicApi

    expect(api.getCustomData()).toEqual([initial])
    expect(initial.getParent()).toBe(api.getInterface())
    expect(api.indexOfCustomData(initial)).toBe(0)
    expect(api.indexOfCustomData('initial-data')).toBe(0)
    expect(api.data('audit')).toBe('first')
    expect(api.data()).toEqual({ audit: 'first' })
    expect(wrapper.attributes('data-audit')).toBe('first')

    initial.setValue('updated')
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('data-audit')).toBe('updated')
    api.data({ region: 'west' }).data('enabled', 'yes', true)
    await wrapper.vm.$nextTick()
    expect(api.data()).toEqual({ audit: 'updated', region: 'west', enabled: 'yes' })
    expect(wrapper.attributes('data-enabled')).toBe('yes')

    const inserted = new Ui5CustomData({ id: 'inserted-data', key: 'priority', value: 1 })
    api.insertCustomData(inserted, 0)
    expect(api.getCustomData().map(item => item.getId())).toEqual(['inserted-data', 'initial-data', expect.any(String), expect.any(String)])
    expect(api.removeCustomData('initial-data')).toBe(initial)
    expect(initial.getParent()).toBeNull()
    expect(wrapper.emitted('update:customData')).toBeTruthy()
    api.destroyCustomData()
    expect(api.getCustomData()).toEqual([])
    expect(inserted.getParent()).toBeNull()

    const other = mount(Ui5Illustration)
    const otherApi = other.vm as unknown as Ui5IllustrationPublicApi
    const ownedData = new Ui5CustomData({ key: 'owned', value: 'one' })
    api.addCustomData(ownedData)
    expect(() => otherApi.addCustomData(ownedData)).toThrow(/already belongs to another parent/)
    expect(otherApi.getCustomData()).toEqual([])
    other.unmount()
    wrapper.unmount()
  })

  it('implements inherited LayoutData and dependents ownership and destruction', async () => {
    class ManagedChild {
      parent: unknown = null
      aggregation: string | undefined
      destroy = vi.fn(() => { this.parent = null })
      getParent() { return this.parent }
      getParentAggregationName() { return this.aggregation }
      setParent(parent: unknown, aggregation?: string) {
        this.parent = parent
        this.aggregation = aggregation
        return this
      }
    }
    const layout = new ManagedChild()
    const first = new ManagedChild()
    const wrapper = mount(Ui5Illustration, { props: { layoutData: layout, dependents: [first] } })
    const api = wrapper.vm as unknown as Ui5IllustrationPublicApi
    const second = new ManagedChild()
    const third = new ManagedChild()

    expect(api.getLayoutData()).toBe(layout)
    expect(layout.getParent()).toBe(api.getInterface())
    expect(layout.getParentAggregationName()).toBe('layoutData')
    expect(api.getDependents()).toEqual([first])
    expect(first.getParent()).toBe(api.getInterface())
    api.addDependent(second).insertDependent(third, 0)
    expect(api.getDependents()).toEqual([third, first, second])
    expect(api.indexOfDependent(first)).toBe(1)
    expect(api.removeDependent(first)).toBe(first)
    expect(first.getParent()).toBeNull()

    const replacementLayout = new ManagedChild()
    api.setLayoutData(replacementLayout)
    await wrapper.vm.$nextTick()
    expect(layout.getParent()).toBeNull()
    expect(replacementLayout.getParent()).toBe(api.getInterface())
    expect(wrapper.emitted('update:layoutData')).toEqual([[replacementLayout]])
    api.destroyLayoutData()
    api.destroyDependents()
    expect(replacementLayout.destroy).toHaveBeenCalledOnce()
    expect(third.destroy).toHaveBeenCalledOnce()
    expect(second.destroy).toHaveBeenCalledOnce()
    expect(api.getLayoutData()).toBeNull()
    expect(api.getDependents()).toEqual([])
    expect(wrapper.emitted('update:dependents')?.at(-1)).toEqual([[]])
    wrapper.unmount()
  })

  it('destroys Illustration once and removes its rendered control', async () => {
    const child = { destroy: vi.fn() }
    const wrapper = mount(Ui5Illustration, { props: { dependents: [child] } })
    const api = wrapper.vm as unknown as Ui5IllustrationPublicApi
    const root = api.getDomRef()

    expect(root).not.toBeNull()
    api.destroy()
    await wrapper.vm.$nextTick()
    expect(api.isDestroyed()).toBe(true)
    expect(api.getDomRef()).toBeNull()
    expect(child.destroy).toHaveBeenCalledOnce()
    api.destroy(true)
    expect(child.destroy).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('keeps the source property groups for Illustration metadata', () => {
    const properties = ui5IllustrationMetadata.getProperties()

    expect(properties.set?.group).toBeUndefined()
    expect(properties.media?.group).toBeUndefined()
    expect(properties.type?.group).toBeUndefined()
    expect(properties.decorative?.group).toBe('Appearance')
  })
})
