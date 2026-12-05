import type { Ui5GenericTilePressEvent, Ui5GenericTilePublicApi } from '../../packages/ui5-vue/src/ui5GenericTile'
import type { Ui5NumericContentPublicApi } from '../../packages/ui5-vue/src/ui5NumericContent'
import type { Ui5TileContentPublicApi } from '../../packages/ui5-vue/src/ui5TileContent'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, isVNode, nextTick, reactive, ref } from 'vue'
import Ui5GenericTile from '../../packages/ui5-vue/src/Ui5GenericTile.vue'
import { ui5GenericTileMetadata } from '../../packages/ui5-vue/src/ui5GenericTileMetadata'
import { sapIconRegistry } from '../../packages/ui5-vue/src/ui5IconRegistry'
import Ui5ImageContent from '../../packages/ui5-vue/src/Ui5ImageContent.vue'
import Ui5LinkTileContent from '../../packages/ui5-vue/src/Ui5LinkTileContent.vue'
import Ui5NumericContent from '../../packages/ui5-vue/src/Ui5NumericContent.vue'
import Ui5Text from '../../packages/ui5-vue/src/Ui5Text.vue'
import Ui5TileContent from '../../packages/ui5-vue/src/Ui5TileContent.vue'

describe('sap.m.GenericTile', () => {
  it('exposes every pinned public and inherited method', () => {
    const wrapper = mount(Ui5GenericTile)
    const api = wrapper.vm as unknown as Record<string, unknown>
    const missing = ui5GenericTileMetadata.getAllPublicMethods().filter(name => typeof api[name] !== 'function')

    expect(missing).toEqual([])
    wrapper.unmount()
  })

  it('matches metadata defaults through every generated property getter and setter', () => {
    const wrapper = mount(Ui5GenericTile)
    const api = wrapper.vm as unknown as Record<string, (...args: unknown[]) => unknown>
    const metadata = (api.getMetadata as () => typeof ui5GenericTileMetadata)()
    const interfaceApi = api.getInterface('sap.m.GenericTile')
    const defaults = metadata.getPropertyDefaults()
    const renderedFrameTypeDefault = 'OneByOne'

    expect(metadata.getDefaultAggregationName()).toBe('tileContent')
    expect(metadata.getInterfaces()).toContain('sap.f.IGridContainerItem')
    expect(metadata.isInstanceOf('sap.f.IGridContainerItem')).toBe(true)
    expect(api.getTileContent()).toEqual([])

    for (const [name, defaultValue] of Object.entries(defaults)) {
      const suffix = `${name[0]!.toUpperCase()}${name.slice(1)}`
      const getter = api[`get${suffix}`]
      const setter = api[`set${suffix}`]

      expect(getter, `get${suffix}`).toBeTypeOf('function')
      expect(setter, `set${suffix}`).toBeTypeOf('function')
      const renderedDefault = name === 'frameType' ? renderedFrameTypeDefault : defaultValue
      expect(api.getProperty(name), `${name} default`).toEqual(renderedDefault)
      expect(setter(defaultValue), `set${suffix} chaining`).toBe(interfaceApi)
      expect(getter(), `${name} getter`).toEqual(defaultValue)
      expect(setter(null), `set${suffix} null reset chaining`).toBe(interfaceApi)
      expect(api.getProperty(name), `${name} null reset`).toEqual(defaultValue)
      expect(getter(), `${name} getter after null reset`).toEqual(defaultValue)
    }
    wrapper.unmount()
  })

  it('validates every enum property against the pinned UI5 values', () => {
    const accepted: Record<string, string[]> = {
      mode: ['ContentMode', 'HeaderMode', 'ActionMode', 'ArticleMode', 'LineMode', 'IconMode'],
      size: ['XS', 'S', 'M', 'L', 'Auto', 'Responsive'],
      frameType: ['OneByOne', 'TwoByOne', 'TwoThirds', 'Auto', 'TwoByHalf', 'OneByHalf', 'Stretch'],
      state: ['Loading', 'Loaded', 'Failed', 'Disabled'],
      scope: ['Display', 'Actions', 'ActionMore', 'ActionRemove'],
      sizeBehavior: ['Responsive', 'Small'],
      wrappingType: ['Normal', 'Hyphenated'],
      valueColor: ['Neutral', 'Good', 'Critical', 'Error', 'None'],
      busyIndicatorSize: ['Auto', 'Small', 'Medium', 'Large', 'Section'],
    }
    const wrapper = mount(Ui5GenericTile)
    const api = wrapper.vm as unknown as Record<string, (...args: unknown[]) => unknown>

    for (const [name, values] of Object.entries(accepted)) {
      const suffix = `${name[0]!.toUpperCase()}${name.slice(1)}`
      const setter = api[`set${suffix}`]!
      const getter = api[`get${suffix}`]!
      for (const value of values) {
        setter(value)
        expect(getter(), `${name} accepts ${value}`).toBe(value)
      }
      expect(() => setter('invalid-enum-value'), `${name} rejects unknown values`).toThrow(/expected sap\./)
      expect(getter(), `${name} retains its previous value`).toBe(values.at(-1))
    }
    wrapper.unmount()

    for (const [name] of Object.entries(accepted)) {
      expect(() => mount(Ui5GenericTile, { props: { [name]: 'invalid-enum-value' } as never }), `${name} validates initial props`).toThrow(/expected sap\./)
    }
  })

  it('normalizes Auto frame type after each render', async () => {
    const wrapper = mount(Ui5GenericTile, { props: { frameType: 'Auto' } })
    const api = wrapper.vm as unknown as Ui5GenericTilePublicApi

    expect(api.getFrameType()).toBe('OneByOne')
    api.setFrameType('Auto')
    await nextTick()
    expect(api.getFrameType()).toBe('OneByOne')

    wrapper.unmount()
  })

  it('tracks the SAP small-phone and small-stretch viewport classes', async () => {
    const originalMatchMedia = window.matchMedia
    const listeners = new Map<string, (event: MediaQueryListEvent) => void>()
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: (query: string) => ({
        matches: query === '(max-width: 374px)' || query === '(max-width: 600px)',
        media: query,
        onchange: null,
        addEventListener: (_type: string, listener: EventListener) => listeners.set(query, listener as (event: MediaQueryListEvent) => void),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      } as unknown as MediaQueryList),
    })
    const wrapper = mount(Ui5GenericTile, { props: { frameType: 'Stretch' } })
    const api = wrapper.vm as unknown as Ui5GenericTilePublicApi
    await nextTick()

    try {
      expect(wrapper.classes()).toContain('sapMTileSmallPhone')
      expect(api.getFrameType()).toBe('Stretch')
      expect(wrapper.classes()).toContain('sapMGTStretch')

      listeners.get('(max-width: 374px)')?.({ matches: false } as MediaQueryListEvent)
      await nextTick()
      expect(wrapper.classes()).not.toContain('sapMTileSmallPhone')
      expect(wrapper.classes()).toContain('sapMGTStretch')

      listeners.get('(max-width: 600px)')?.({ matches: false } as MediaQueryListEvent)
      await nextTick()
      expect(wrapper.classes()).not.toContain('sapMGTStretch')
    }
    finally {
      wrapper.unmount()
      Object.defineProperty(window, 'matchMedia', { configurable: true, value: originalMatchMedia })
    }
  })

  it('renders LineMode as the responsive inline renderer', async () => {
    const originalWidth = window.innerWidth
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 })
    const wrapper = mount(Ui5GenericTile, { props: { id: 'line-mode-tile', mode: 'LineMode', header: 'Quarterly results', subheader: 'Updated today', appShortcut: 'Finance', systemInfo: 'EU West' } })

    expect(wrapper.element.tagName).toBe('SPAN')
    expect(wrapper.classes()).toContain('sapMGTLineMode')
    expect(wrapper.classes()).toContain('sapMGTInfoRendered')
    expect(wrapper.find('#line-mode-tile-startMarker').exists()).toBe(true)
    expect(wrapper.find('#line-mode-tile-lineWrapper .sapMGTHeaderWrapper').text()).toBe('Quarterly resultsUpdated today')
    expect(wrapper.find('#line-mode-tile-appShortcut').text()).toBe('Finance')
    expect(wrapper.find('#line-mode-tile-systemInfoText').text()).toBe('EU West')
    expect(wrapper.find('.sapMGTContentWrapper').exists()).toBe(false)

    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 375 })
    window.dispatchEvent(new Event('resize'))
    await nextTick()
    expect(wrapper.classes()).toContain('sapMGTLineModeSmall')
    expect(wrapper.find('#line-mode-tile-touchArea').exists()).toBe(true)
    expect(wrapper.find('#line-mode-tile-startMarker').exists()).toBe(false)

    wrapper.unmount()
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth })
  })

  it('renders LineMode action scope, failed icon, and hides action-scope info', () => {
    const wrapper = mount(Ui5GenericTile, { props: { mode: 'LineMode', scope: 'ActionMore', state: 'Failed', appShortcut: 'Finance', systemInfo: 'EU West' } })

    expect(wrapper.classes()).toContain('sapMGTScopeSingleAction')
    expect(wrapper.classes()).toContain('sapMGTFailed')
    expect(wrapper.attributes('style')).toContain('padding-right: 3.3rem')
    expect(wrapper.find('.sapMGTLineModeFailedIcon').exists()).toBe(true)
    expect(wrapper.find('.sapMGTActionsContainer .sapMGTMoreIcon').exists()).toBe(true)
    expect(wrapper.find('.sapMGTTInfo').exists()).toBe(false)
    wrapper.unmount()
  })

  it('renders app info in the normal content footer area with SAP visual order', () => {
    const wrapper = mount(Ui5GenericTile, {
      props: { id: 'info-tile', systemInfo: 'EU West', appShortcut: 'Finance' },
      slots: { default: () => h(Ui5TileContent, { footer: 'Updated today' }) },
    })
    const info = wrapper.find('#info-tile-tInfo-content')

    expect(wrapper.classes()).toContain('tileWithAppInfo')
    expect(info.element.parentElement?.classList).toContain('sapMGTTInfoContainer')
    // GenericTileRenderer#_renderInfoContainer: the app shortcut is rendered before the system info (no reordering style).
    expect(info.element.getAttribute('style')).toBeNull()
    expect([...info.element.children].map(child => child.id)).toEqual(['info-tile-appShortcutWrapper', 'info-tile-sytemInfoWrapper'])
    expect(info.find('.sapMGTSystemInfoText').text()).toBe('EU West')
    expect(info.find('.sapMGTAppShortcutText').text()).toBe('Finance')
    wrapper.unmount()
  })

  it('renders the subheader of an IconMode TwoByHalf tile without content like GenericTileRenderer', () => {
    const wrapper = mount(Ui5GenericTile, {
      props: { id: 'icon-half-tile', mode: 'IconMode', frameType: 'TwoByHalf', header: 'Revenue', subheader: 'Quarterly overview', tileBadge: 'NEW' },
    })

    expect(wrapper.find('.sapMGTHdrContent.TwoByHalf .sapMGTSubHdrTxt').text()).toBe('Quarterly overview')
    wrapper.unmount()
  })

  it('attaches and detaches press listeners with SAP scope and listener context', async () => {
    const wrapper = mount(Ui5GenericTile, { props: { id: 'press-listener-tile', scope: 'Actions', header: 'Sales' } })
    const api = wrapper.vm as unknown as Ui5GenericTilePublicApi
    const listener = { calls: 0 }
    const handler = vi.fn(function (this: typeof listener, event: Ui5GenericTilePressEvent) {
      this.calls++
      expect(event.getSource()).toBe(api.getInterface('sap.m.GenericTile'))
      expect(event.getParameter('scope')).toBe('Actions')
      expect(event.getParameter('action')).toBe('Press')
      expect(event.getParameter('domRef')).toBe(wrapper.element)
    })

    expect(wrapper.attributes('role')).toBe('presentation')
    api.attachPress(handler, listener)
    await nextTick()
    expect(wrapper.attributes('role')).toBe('button')
    expect(wrapper.attributes('aria-label')).toContain('Sales')
    await wrapper.trigger('click')
    expect(listener.calls).toBe(1)
    api.detachPress(handler, listener)
    await nextTick()
    expect(wrapper.attributes('role')).toBe('presentation')
    await wrapper.trigger('click')
    expect(listener.calls).toBe(1)
    wrapper.unmount()
  })

  it('supports inherited managed properties, aggregations, events, and style classes', async () => {
    const wrapper = mount(Ui5GenericTile)
    const api = wrapper.vm as unknown as Record<string, (...args: unknown[]) => unknown>
    const dependent = { id: 'dependent' }
    const eventHandler = vi.fn()

    api.setBlocked(true)
    expect(api.getBlocked()).toBe(true)
    await nextTick()
    expect(wrapper.find('.sapUiBlockLayerOnly').exists()).toBe(true)
    api.setBusyIndicatorDelay(0)
    api.setBusy(true)
    expect(api.getBusy()).toBe(true)

    api.addDependent(dependent)
    expect(api.getDependents()).toEqual([dependent])
    expect(api.removeDependent(dependent)).toBe(dependent)

    api.addStyleClass('custom-tile-class')
    await nextTick()
    expect(wrapper.get('.sapMGT').classes()).toContain('custom-tile-class')

    api.attachEvent('validationError', eventHandler)
    api.fireEvent('validationError', { message: 'invalid' })
    expect(eventHandler.mock.calls[0]?.[0]).toMatchObject({ type: 'validationError' })
    expect((eventHandler.mock.calls[0]?.[0] as { getParameter: (name: string) => unknown }).getParameter('message')).toBe('invalid')

    const delegate = { onAfterRendering: vi.fn(), onfocusin: vi.fn() }
    api.addEventDelegate(delegate)
    api.setHeader('Delegate test')
    await nextTick()
    expect(delegate.onAfterRendering).toHaveBeenCalled()
    wrapper.get('.sapMGT').element.dispatchEvent(new FocusEvent('focusin'))
    expect(delegate.onfocusin).toHaveBeenCalledOnce()
    api.removeEventDelegate(delegate)

    const model = reactive({ header: 'Bound title' })
    api.setModel(model)
    api.bindProperty('header', '/header')
    expect(api.getHeader()).toBe('Bound title')
    model.header = 'Updated from model'
    await nextTick()
    expect(api.getHeader()).toBe('Updated from model')
    api.setHeader('Updated from tile')
    expect(model.header).toBe('Updated from tile')
    api.unbindProperty('header')

    const objectContext = { getPath: () => '/details' }
    const objectBinding = { getBoundContext: () => objectContext, attachChange: vi.fn(), detachChange: vi.fn(), destroy: vi.fn() }
    const objectModel = { bindContext: vi.fn(() => objectBinding) }
    api.setModel(objectModel, 'details')
    api.bindObject('/details', 'details')
    expect(api.getBindingContext('details')).toBe(objectContext)
    expect(api.getObjectBinding('details')).toBe(objectBinding)
    api.unbindObject('details')
    expect(objectBinding.destroy).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('binds tileContent list aggregations to model contexts', async () => {
    let onChange: (() => void) | undefined
    const context = { getPath: () => '/items/0' }
    const listBinding = {
      getLength: () => 1,
      getContexts: () => [context],
      attachChange: (handler: () => void) => { onChange = handler },
      detachChange: vi.fn(),
      destroy: vi.fn(),
    }
    const model = { bindList: vi.fn(() => listBinding) }
    const wrapper = mount(Ui5GenericTile)
    const api = wrapper.vm as unknown as Record<string, (...args: unknown[]) => unknown>
    api.setModel(model)
    api.bindAggregation('tileContent', { path: '/items', template: h('span', null, 'row') })

    await nextTick()
    expect(model.bindList).toHaveBeenCalledWith('/items', undefined, undefined, undefined, undefined)
    expect((api.getTileContent() as unknown[])).toHaveLength(1)
    expect(wrapper.text()).toContain('row')
    expect(onChange).toBeTypeOf('function')
    api.unbindAggregation('tileContent')
    expect(listBinding.destroy).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('integrates NumericContent through TileContent and includes its accessible text', async () => {
    const genericTileApi = ref<Ui5GenericTilePublicApi>()
    const numericApi = ref<Ui5NumericContentPublicApi>()
    const tileContentApi = ref<Ui5TileContentPublicApi>()
    const wrapper = mount(defineComponent({
      setup: () => () => h(Ui5GenericTile, {
        id: 'numeric-generic-tile',
        header: 'Key figures',
        mode: 'ContentMode',
        pressEnabled: true,
        ref: genericTileApi,
        tileContent: [h(Ui5TileContent, { id: 'numeric-tile-content', footer: 'Revenue', ref: tileContentApi }, {
          default: () => h(Ui5NumericContent, { id: 'tile-numeric-content', value: '42', scale: 'K', valueColor: 'Good', ref: numericApi }),
        })],
      }),
    }))

    expect(wrapper.find('#tile-numeric-content-value-inner').text()).toBe('42')
    expect(wrapper.find('#tile-numeric-content-scale').text()).toBe('K')
    expect(genericTileApi.value?.getAriaText()).toContain('42K')
    expect(numericApi.value).toBeDefined()
    expect(tileContentApi.value).toBeDefined()
    expect((numericApi.value?.getParent() as { getId?: () => string } | null)?.getId?.()).toBe(tileContentApi.value?.getId())
    expect(wrapper.find('#numeric-generic-tile').attributes('tabindex')).toBe('0')
    wrapper.unmount()
  })

  it('validates width as sap.ui.core.CSSSize for initial, managed, and controlled updates', async () => {
    expect(() => mount(Ui5GenericTile, {
      props: { id: 'invalid-generic-tile-width', width: 'wide' },
    })).toThrow('"wide" is of type string, expected sap.ui.core.CSSSize for property "width" of Element sap.m.GenericTile#invalid-generic-tile-width')

    let reportedError: unknown
    const wrapper = mount(Ui5GenericTile, {
      props: { id: 'generic-tile-width', width: '20rem' },
      global: { config: { errorHandler: error => reportedError = error } },
    })
    const api = wrapper.vm as unknown as Ui5GenericTilePublicApi
    expect(() => api.setWidth('wide')).toThrow(/expected sap\.ui\.core\.CSSSize for property "width"/)
    expect(api.getWidth()).toBe('20rem')

    await wrapper.setProps({ width: 'wide' })
    expect(reportedError).toEqual(new Error('"wide" is of type string, expected sap.ui.core.CSSSize for property "width" of Element sap.m.GenericTile#generic-tile-width'))
    expect(api.getWidth()).toBe('20rem')
    wrapper.unmount()
  })

  it('suppresses duplicate property update events like ManagedObject.setProperty', () => {
    const wrapper = mount(Ui5GenericTile, { props: { header: 'Revenue', width: '20rem' } })
    const api = wrapper.vm as unknown as Ui5GenericTilePublicApi

    expect(api.setHeader('Revenue').getHeader()).toBe('Revenue')
    expect(api.setWidth('20rem').getWidth()).toBe('20rem')
    expect(wrapper.emitted('update:header')).toBeUndefined()
    expect(wrapper.emitted('update:width')).toBeUndefined()

    api.setHeader('Costs')
    expect(wrapper.emitted('update:header')).toEqual([['Costs']])
  })

  it('exposes and renders the localized OpenUI5 accessibility label', async () => {
    const wrapper = mount(Ui5GenericTile, {
      props: {
        ariaLabel: 'Summary',
        header: 'Revenue',
        subheader: 'Q4',
        imageDescription: 'Company mark',
        systemInfo: 'S/4',
        appShortcut: 'Finance',
        additionalTooltip: 'More details',
        url: '/revenue',
        tileContent: [
          h(Ui5TileContent, { tooltip: 'Sales by region' }),
          h(Ui5TileContent, { tooltip: 'Hidden content', visible: false }),
        ],
      },
    })
    const api = wrapper.vm as unknown as Ui5GenericTilePublicApi
    const expected = 'Summary Revenue\nQ4\nCompany mark\nSales by region\nMore details\nS/4\nFinance\nNavigation Tile'

    expect(api.getAriaText()).toBe(expected)
    expect(api.getAriaText(true)).toBe('Summary Revenue\nQ4\nCompany mark\nSales by region\nMore details\nS/4\nFinance')
    expect(wrapper.attributes('aria-label')).toBe(expected)
    expect(wrapper.attributes('title')).toBeUndefined()

    await wrapper.setProps({ state: 'Loading' })
    expect(api.getAriaText(true)).toContain('Loading')
    expect(wrapper.attributes('aria-label')).toBeUndefined()
    wrapper.unmount()
  })

  it('renders the Failed state with OpenUI5 error overlay and footer text', () => {
    const wrapper = mount(Ui5GenericTile, { props: { state: 'Failed', failedText: 'Could not load revenue' } })

    expect(wrapper.get('.sapMGTOverlay').element).toBeTruthy()
    expect(wrapper.get('.sapMGTFtrFldIcnMrk').attributes('data-sap-ui-icon-content')).toBe(sapIconRegistry.error?.content)
    expect(wrapper.get('.sapMGenericTileFtrFldTxt .sapMGTFailed').text()).toBe('Could not load revenue')
    wrapper.unmount()
  })

  it('applies the parent Disabled state to TileContent without hiding its content', () => {
    const wrapper = mount(Ui5GenericTile, {
      props: {
        state: 'Disabled',
        tileContent: [h(Ui5TileContent, { footer: 'Updated today' }, { default: () => h(Ui5Text, { text: '$4.2M' }) })],
      },
    })

    expect(wrapper.find('.sapMGTOverlay').exists()).toBe(true)
    expect(wrapper.get('.sapMTileCnt').classes()).not.toContain('sapMTileCntDisabled')
    expect(wrapper.get('.sapMTileCntContent').text()).toBe('$4.2M')
    wrapper.unmount()
  })

  it('supports inherited Control visibility and SAP hidden placeholder rendering', async () => {
    const wrapper = mount(Ui5GenericTile, { props: { id: 'hidden-generic-tile', visible: false, header: 'Revenue' } })
    const api = wrapper.vm as unknown as Ui5GenericTilePublicApi

    expect(api.getVisible()).toBe(false)
    expect(api.getProperty('visible')).toBe(false)
    expect(api.getDomRef()).toBeNull()
    expect(wrapper.get('.sapUiHiddenPlaceholder').attributes('data-sap-ui')).toBe('sap-ui-invisible-hidden-generic-tile')
    expect(wrapper.find('.sapMGT').exists()).toBe(false)

    api.setVisible(true)
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()).toBe(wrapper.element)
    expect(wrapper.get('.sapMGTHdrTxt').text()).toBe('Revenue')
    expect(wrapper.emitted('update:visible')).toEqual([[true]])

    api.setProperty('visible', false)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMGT').exists()).toBe(false)
    expect(wrapper.emitted('update:visible')).toEqual([[true], [false]])
  })

  it('renders UI5 Text controls and decorative overlays with frame-specific title lines', async () => {
    const wrapper = mount(Ui5GenericTile, { props: { id: 'text-tile', header: 'Revenue', subheader: 'Quarterly overview' } })

    expect(wrapper.get('#text-tile-title').classes()).toContain('sapMTextMaxLineWrapper')
    expect(wrapper.get('#text-tile-title-inner').text()).toBe('Revenue')
    expect(wrapper.get('#text-tile-subTitle').text()).toBe('Quarterly overview')
    expect(wrapper.classes()).toContain('sapMPointer')
    expect(wrapper.find('.sapMGTWithoutImageHoverOverlay').exists()).toBe(true)
    expect(wrapper.find('.sapMGTFocusDiv').exists()).toBe(true)

    await wrapper.setProps({ frameType: 'TwoByHalf' })
    expect(wrapper.get('#text-tile-title').classes()).toContain('sapMTextNoWrap')
    await wrapper.setProps({ state: 'Disabled' })
    expect(wrapper.classes()).not.toContain('sapMPointer')
    expect(wrapper.find('.sapMGTWithoutImageHoverOverlay').exists()).toBe(false)
    expect(wrapper.find('.sapMGTFocusDiv').exists()).toBe(false)
  })

  it('matches OneByHalf subheader and TileContent footer rules', () => {
    const wrapper = mount(Ui5GenericTile, {
      props: {
        frameType: 'OneByHalf',
        header: 'Revenue',
        subheader: 'Quarterly overview',
        tileContent: [h(Ui5TileContent, { footer: 'Updated today' }, { default: () => h(Ui5Text, { text: '$4.2M' }) })],
      },
    })

    expect(wrapper.find('.sapMGTSubHdrTxt').exists()).toBe(false)
    expect(wrapper.find('.sapMTileCntFtrTxt').exists()).toBe(false)
    wrapper.unmount()

    const emptyTile = mount(Ui5GenericTile, { props: { frameType: 'OneByHalf', header: 'Revenue', subheader: 'Quarterly overview' } })
    expect(emptyTile.get('.sapMGTSubHdrTxt').text()).toBe('Quarterly overview')
    emptyTile.unmount()

    const imageTile = mount(Ui5GenericTile, {
      props: {
        frameType: 'OneByHalf',
        header: 'Revenue',
        subheader: 'Quarterly overview',
        tileContent: [h(Ui5TileContent, {}, { default: () => h(Ui5ImageContent, { src: '/revenue.png', alt: 'Revenue' }) })],
      },
    })
    expect(imageTile.get('.sapMGTSubHdrTxt').text()).toBe('Quarterly overview')
    imageTile.unmount()
  })

  it('hides the subheader in TwoByHalf only when TileContent has content', () => {
    const contentTile = mount(Ui5GenericTile, {
      props: {
        frameType: 'TwoByHalf',
        header: 'Revenue',
        subheader: 'Quarterly overview',
        tileContent: [h(Ui5TileContent, { footer: 'Updated today' }, { default: () => h(Ui5Text, { text: '$4.2M' }) })],
      },
    })
    expect(contentTile.find('.sapMGTSubHdrTxt').exists()).toBe(false)
    contentTile.unmount()

    const emptyTile = mount(Ui5GenericTile, { props: { frameType: 'TwoByHalf', header: 'Revenue', subheader: 'Quarterly overview' } })
    expect(emptyTile.get('.sapMGTSubHdrTxt').text()).toBe('Quarterly overview')
    emptyTile.unmount()
  })

  it('supports the public Stretch frame type without a fixed-size announcement', () => {
    const wrapper = mount(Ui5GenericTile, { props: { id: 'stretch-tile', frameType: 'Stretch', header: 'Responsive', mode: 'ArticleMode' } })
    const api = wrapper.vm as unknown as Ui5GenericTilePublicApi

    expect(api.getFrameType()).toBe('Stretch')
    expect(wrapper.classes()).toContain('Stretch')
    expect(api.getAriaText()).not.toContain('Stretch')
    wrapper.unmount()
  })

  it('hides TileContent aggregation content in HeaderMode', () => {
    const wrapper = mount(Ui5GenericTile, {
      props: {
        mode: 'HeaderMode',
        tileContent: [h(Ui5TileContent, { footer: 'Updated today' }, { default: () => h(Ui5Text, { text: '$4.2M' }) })],
      },
    })

    expect(wrapper.find('.sapMTileCntContent').exists()).toBe(false)
    expect(wrapper.find('.sapMTileCntFtrTxt').text()).toBe('Updated today')
    wrapper.unmount()
  })

  it('keeps TileContent footer visible in ActionMode when scope is Display', () => {
    const wrapper = mount(Ui5GenericTile, {
      props: {
        mode: 'ActionMode',
        frameType: 'TwoByOne',
        tileContent: [h(Ui5TileContent, { footer: 'Updated today' }, { default: () => h(Ui5Text, { text: '$4.2M' }) })],
      },
    })

    expect(wrapper.find('.sapMTileCntFtrTxt').text()).toBe('Updated today')
    wrapper.unmount()
  })

  it('activates press by keyboard key release and guards repeated or unmatched keys', async () => {
    const wrapper = mount(Ui5GenericTile, { props: { id: 'keyboard-tile', scope: 'Actions', onPress: () => {} } })
    const keydown = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    wrapper.element.dispatchEvent(keydown)
    await wrapper.vm.$nextTick()

    expect(keydown.defaultPrevented).toBe(true)
    expect(wrapper.emitted('press')).toBeUndefined()
    expect(wrapper.classes()).toContain('sapMGTPressActive')

    const repeat = new KeyboardEvent('keydown', { key: 'Enter', repeat: true, bubbles: true, cancelable: true })
    wrapper.element.dispatchEvent(repeat)
    wrapper.element.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true, cancelable: true }))
    wrapper.element.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true, cancelable: true }))
    wrapper.element.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }))
    wrapper.element.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true }))
    await wrapper.vm.$nextTick()

    const presses = wrapper.emitted('press')
    expect(presses).toHaveLength(2)
    const pressEvent = presses![0]![0] as Ui5GenericTilePressEvent
    expect(pressEvent.getParameter('scope')).toBe('Actions')
    expect(pressEvent.getParameter('action')).toBe('Press')
    expect(pressEvent.getParameter('domRef')).toBe(wrapper.element)
    expect(pressEvent.parameters).toEqual({ scope: 'Actions', action: 'Press', domRef: wrapper.element })
    expect((wrapper.vm as unknown as Ui5GenericTilePublicApi).getMetadata().getEvent('press')?.parameters).toMatchObject({
      scope: { type: 'sap.m.GenericTileScope', since: '1.46.0' },
      action: { type: 'string', since: '1.46.0' },
      domRef: { type: 'any', since: '1.46.0' },
    })
    expect(wrapper.classes()).not.toContain('sapMGTPressActive')
  })

  it('shows and clears the active state during pointer press', async () => {
    const wrapper = mount(Ui5GenericTile, { props: { onPress: () => {} } })
    await wrapper.trigger('pointerdown', { pointerId: 1 })
    expect(wrapper.classes()).toContain('sapMGTPressActive')
    expect(wrapper.find('.sapMGTWithoutImageHoverOverlay').classes()).not.toContain('sapMGTPressActive')
    await wrapper.trigger('pointerup', { pointerId: 1 })
    expect(wrapper.classes()).not.toContain('sapMGTPressActive')
    expect(wrapper.find('.sapMGTWithoutImageHoverOverlay').classes()).not.toContain('sapMGTPressActive')
    wrapper.unmount()
  })

  it('leaves native URL keyboard activation to the anchor', () => {
    const wrapper = mount(Ui5GenericTile, { props: { url: '/details', onPress: () => {} } })
    const keydown = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    wrapper.element.dispatchEvent(keydown)

    expect(keydown.defaultPrevented).toBe(false)
    expect(wrapper.emitted('press')).toBeUndefined()
    expect(wrapper.get('a').attributes('href')).toBe('/details')
  })

  it('leaves root URL clicks to native navigation and blocks nested interactive navigation', () => {
    const wrapper = mount(Ui5GenericTile, {
      props: {
        url: '/details',
        onPress: () => {},
        tileContent: [h('a', { href: '/nested', id: 'nested-link' }, 'Nested link')],
      },
    })
    const rootClick = new MouseEvent('click', { bubbles: true, cancelable: true })
    let componentPreventedRootNavigation: boolean | undefined
    wrapper.element.addEventListener('click', (event: MouseEvent) => {
      componentPreventedRootNavigation = event.defaultPrevented
      event.preventDefault()
    }, { once: true })
    wrapper.element.dispatchEvent(rootClick)

    expect(componentPreventedRootNavigation).toBe(false)
    expect(wrapper.emitted('press')).toBeUndefined()

    const nestedClick = new MouseEvent('click', { bubbles: true, cancelable: true })
    wrapper.get('#nested-link').element.dispatchEvent(nestedClick)
    expect(nestedClick.defaultPrevented).toBe(true)
    expect(wrapper.emitted('press')).toBeUndefined()
    wrapper.unmount()
  })

  it('keeps nested buttons independent from GenericTile pointer and keyboard activation', () => {
    const buttonPress = vi.fn()
    const wrapper = mount(Ui5GenericTile, {
      props: {
        onPress: () => {},
        tileContent: [h('button', { id: 'nested-action', onClick: buttonPress }, 'Open details')],
      },
    })
    const nestedButton = wrapper.get('#nested-action')
    const click = new MouseEvent('click', { bubbles: true, cancelable: true })
    nestedButton.element.dispatchEvent(click)
    nestedButton.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    nestedButton.element.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true, cancelable: true }))

    expect(buttonPress).toHaveBeenCalledOnce()
    expect(click.defaultPrevented).toBe(false)
    expect(wrapper.emitted('press')).toBeUndefined()
    expect(wrapper.classes()).not.toContain('sapMGTPressActive')
    wrapper.unmount()
  })

  it('does not fire presses while disabled or when pressEnabled is false', async () => {
    const wrapper = mount(Ui5GenericTile, { props: { onPress: () => {} } })
    const api = wrapper.vm as unknown as Ui5GenericTilePublicApi

    await wrapper.setProps({ state: 'Disabled' })
    await wrapper.trigger('click')
    expect(wrapper.attributes('tabindex')).toBeUndefined()
    expect(wrapper.emitted('press')).toBeUndefined()

    api.setState('Loaded').setPressEnabled(false)
    await wrapper.vm.$nextTick()
    await wrapper.trigger('click')
    expect(wrapper.emitted('press')).toBeUndefined()

    api.setPressEnabled(true)
    await wrapper.vm.$nextTick()
    await wrapper.trigger('click')
    expect(wrapper.emitted('press')).toHaveLength(1)
    wrapper.unmount()
  })

  it('matches pinned root-link rules for action scopes and ArticleMode navigation', async () => {
    const wrapper = mount(Ui5GenericTile, { props: { url: '/details', scope: 'Actions' } })
    expect(wrapper.element.tagName).toBe('DIV')
    expect(wrapper.classes()).toContain('sapMGTScopeActions')

    await wrapper.setProps({ mode: 'IconMode' })
    expect(wrapper.element.tagName).toBe('A')
    await wrapper.setProps({ mode: 'ContentMode', scope: 'ActionMore' })
    expect(wrapper.element.tagName).toBe('DIV')

    await wrapper.setProps({ scope: 'Display', mode: 'ArticleMode', enableNavigationButton: true })
    expect(wrapper.element.tagName).toBe('DIV')
    await wrapper.setProps({ enableNavigationButton: false })
    expect(wrapper.element.tagName).toBe('A')
    await wrapper.setProps({ state: 'Disabled' })
    expect(wrapper.element.tagName).toBe('DIV')
  })

  it('matches ActionRemove pointer and root-press behavior', async () => {
    const wrapper = mount(Ui5GenericTile, { props: { scope: 'ActionRemove', onPress: () => {} } })
    const api = wrapper.vm as unknown as Ui5GenericTilePublicApi

    expect(api.isInActionRemoveScope()).toBe(true)
    expect(wrapper.classes()).not.toContain('sapMPointer')
    await wrapper.trigger('click')
    expect(wrapper.emitted('press')).toBeUndefined()

    await wrapper.setProps({ scope: 'Actions' })
    expect(api.isInActionRemoveScope()).toBe(false)
    expect(wrapper.classes()).toContain('sapMPointer')
    await wrapper.trigger('click')
    expect(wrapper.emitted('press')).toHaveLength(1)
  })

  it('exposes GridContainer role and gives it precedence over ariaRole', async () => {
    const wrapper = mount(Ui5GenericTile, { props: { ariaRole: 'group' } })
    const api = wrapper.vm as unknown as Ui5GenericTilePublicApi

    expect(api.getGridItemRole()).toBeUndefined()
    expect(wrapper.attributes('role')).toBe('group')
    api.setGridItemRole('listitem')
    await wrapper.vm.$nextTick()
    expect(api.getGridItemRole()).toBe('listitem')
    expect(wrapper.attributes('role')).toBe('listitem')
  })

  it('implements default tileContent aggregation insertion, removal, and destruction', () => {
    const wrapper = mount(Ui5GenericTile, { props: { tileContent: ['first', 'third'] } })
    const api = wrapper.vm as unknown as Ui5GenericTilePublicApi

    api.insertTileContent('second', 1)
    expect(api.getTileContent()).toEqual(['first', 'second', 'third'])
    expect(api.indexOfTileContent('third')).toBe(2)
    expect(api.removeTileContent(1)).toBe('second')
    expect(api.removeTileContent('missing')).toBeNull()
    expect(api.removeAllTileContent()).toEqual(['first', 'third'])
    expect(api.getTileContent()).toEqual([])
    api.addTileContent('last')
    expect(api.destroyTileContent().getId()).toBe(api.getId())
    expect(api.getTileContent()).toEqual([])
  })

  it('implements actionButtons aggregation APIs and renders them only in ActionMode', async () => {
    const first = h('button', { id: 'action-first' }, 'Confirm')
    const third = h('button', { id: 'action-third' }, 'Cancel')
    const wrapper = mount(Ui5GenericTile, { props: { id: 'action-tile', actionButtons: [first, third] } })
    const api = wrapper.vm as unknown as Ui5GenericTilePublicApi

    expect(api.getActionButtons()).toEqual([first, third])
    expect(wrapper.find('#action-tile-actionButtons').exists()).toBe(false)
    api.setMode('ActionMode')
    await wrapper.vm.$nextTick()
    expect(wrapper.find('#action-tile-actionButtons').exists()).toBe(true)
    expect(wrapper.findAll('#action-tile-actionButtons button').map(button => button.text())).toEqual(['Confirm', 'Cancel'])

    const second = h('button', { id: 'action-second' }, 'Details')
    api.insertActionButton(second, 1)
    expect(api.getActionButtons()).toEqual([first, second, third])
    expect(api.indexOfActionButton(third)).toBe(2)
    expect(api.removeActionButton(second)).toBe(second)
    expect(api.removeActionButton('missing')).toBeNull()
    expect(api.removeAllActionButtons()).toEqual([first, third])
    expect(api.addActionButton(second).getActionButtons()).toEqual([second])
    expect(api.destroyActionButtons().getActionButtons()).toEqual([])
    expect(wrapper.emitted('update:actionButtons')).toHaveLength(5)
    wrapper.unmount()
  })

  it('implements linkTileContents aggregation APIs and renders the SAP wrapper', () => {
    const first = h(Ui5LinkTileContent, { id: 'link-first', linkText: 'Explore', linkHref: '/explore' })
    const third = h(Ui5LinkTileContent, { id: 'link-third', linkText: 'Learn', linkHref: '/learn' })
    const wrapper = mount(Ui5GenericTile, { props: { id: 'links-tile', linkTileContents: [first, third] } })
    const api = wrapper.vm as unknown as Ui5GenericTilePublicApi

    expect(api.getLinkTileContents()).toEqual([first, third])
    expect(wrapper.classes()).toContain('sapMGTLinkTileContent')
    expect(wrapper.get('#links-tile-linkTileContent').classes()).toContain('saMGTLinkSubheaderNotPresent')
    expect(wrapper.findAll('.sapMGTLinkTileContentWrapper .sapMLnk').map(link => link.text())).toEqual(['Explore', 'Learn'])
    expect(api.getAriaText()).toContain('Press tab to navigate to the links present inside the wide tile')
    expect(api.getAriaText(true)).not.toContain('Press tab')

    const second = h(Ui5LinkTileContent, { id: 'link-second', linkText: 'About', linkHref: '/about' })
    api.insertLinkTileContent(second, 1)
    expect(api.getLinkTileContents()).toEqual([first, second, third])
    expect(api.indexOfLinkTileContent(third)).toBe(2)
    expect(api.removeLinkTileContent(second)).toBe(second)
    expect(api.removeLinkTileContent('missing')).toBeNull()
    expect(api.removeAllLinkTileContents()).toEqual([first, third])
    expect(api.getLinkTileContents()).toEqual([])
    expect(wrapper.emitted('update:linkTileContents')).toHaveLength(3)
    wrapper.unmount()
  })

  it('adjusts the drop area rectangle on the requested axis', () => {
    const wrapper = mount(Ui5GenericTile, { props: { dropAreaOffset: 6 } })
    const api = wrapper.vm as unknown as Ui5GenericTilePublicApi
    const original = { x: 10, y: 20, top: 20, left: 10, right: 110, bottom: 70, width: 100, height: 50 }
    Object.defineProperty(wrapper.element, 'getBoundingClientRect', { value: () => ({ toJSON: () => ({ ...original }) }) })

    expect(api.getDropAreaRect('Horizontal')).toEqual({ ...original, left: 4, right: 116 })
    expect(api.getDropAreaRect('Vertical')).toEqual({ ...original, top: 14, bottom: 76 })
  })

  it('renders the trimmed three-character folder badge only for IconMode TwoByHalf', async () => {
    const wrapper = mount(Ui5GenericTile, {
      props: { id: 'badge-tile', mode: 'IconMode', frameType: 'TwoByHalf', tileBadge: '  ABCD  ', backgroundColor: '#123456' },
    })

    expect(wrapper.get('.sapMGTTwoByHalfIcon').classes()).toContain('sapMGTIconBadge')
    expect(wrapper.get('.sapMGTTileIcon').attributes('data-sap-ui-icon-content')).toBe(sapIconRegistry['folder-full']?.content)
    expect(wrapper.get('.sapMGTileBadge').text()).toBe('ABC')
    expect(wrapper.get('.sapMGTileBadge').attributes('id')).toBe('badge-tile-tileBadge')
    expect(wrapper.get('.sapMGTTileIcon').attributes('style')).toContain('color: rgb(18, 52, 86)')

    await wrapper.setProps({ mode: 'ContentMode' })
    expect(wrapper.find('.sapMGTileBadge').exists()).toBe(false)
    await wrapper.setProps({ mode: 'IconMode', frameType: 'OneByOne' })
    expect(wrapper.find('.sapMGTileBadge').exists()).toBe(false)
  })

  it('implements the TileInfo badge aggregation and renders badge semantics', async () => {
    const initialBadge = { text: 'New', src: 'sap-icon://world' as const }
    const wrapper = mount(Ui5GenericTile, { props: { id: 'tile-info-badge', header: 'Revenue', badge: initialBadge } })
    const api = wrapper.vm as unknown as Ui5GenericTilePublicApi

    expect(api.getBadge()).toEqual(initialBadge)
    expect(wrapper.get('.sapMGTBadge').classes()).toContain('sapMGTBadgeTextPresent')
    expect(wrapper.get('#tile-info-badge-badgeIcon').attributes('data-sap-ui-icon-content')).toBe(sapIconRegistry.world?.content)
    expect(wrapper.get('.sapMGTBadgeText').text()).toBe('New')
    expect(api.getAriaText(true)).toContain('New App\nRevenue')

    const nextBadge = { text: 'Updated', textColor: 'BrandColor' as const, backgroundColor: 'InformationBackgroundColor' as const }
    expect(api.setBadge(nextBadge).getBadge()).toEqual(nextBadge)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.sapMGTBadge').classes()).toContain('sapMGTBadgeColorBrandColor')
    expect(wrapper.emitted('update:badge')?.[0]).toEqual([nextBadge])
    expect(api.destroyBadge().getBadge()).toBeNull()
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMGTBadge').exists()).toBe(false)
    wrapper.unmount()
  })

  it('preserves the deprecated single icon aggregation API', () => {
    const icon = h(Ui5Text, { text: 'Legacy icon' })
    const wrapper = mount(Ui5GenericTile, { props: { icon } })
    const api = wrapper.vm as unknown as Ui5GenericTilePublicApi

    expect(api.getIcon()).toEqual(icon)
    expect(api.getMetadata().getAggregation('icon')?.deprecatedSince).toBe('1.36.0')
    expect(api.setIcon(h(Ui5Text, { text: 'Updated' })).getIcon()).toBeDefined()
    expect(wrapper.emitted('update:icon')).toHaveLength(1)
    expect(api.destroyIcon().getIcon()).toBeNull()
    wrapper.unmount()
  })

  it('uses the pinned Horizon default tile color for IconMode', () => {
    const wrapper = mount(Ui5GenericTile)
    const api = wrapper.vm as unknown as Ui5GenericTilePublicApi

    expect(api.getBackgroundColor()).toBe('#5b738b')
    expect(api.getProperty('backgroundColor')).toBe('#5b738b')
    expect(api.getMetadata().getProperty('backgroundColor')?.defaultValue).toBe('#5b738b')
    wrapper.unmount()
  })

  it('supports the inherited ManagedObject parent API', () => {
    const wrapper = mount(Ui5GenericTile)
    const api = wrapper.vm as unknown as Ui5GenericTilePublicApi
    const parent = { id: 'tile-parent' }

    expect(api.getParent()).toBeNull()
    expect(api.setParent(parent, 'tileContent')).toBeDefined()
    expect(api.getParent()).toBe(parent)
    expect(api.setParent(null)).toBeDefined()
    expect(api.getParent()).toBeNull()
    wrapper.unmount()
  })

  it('supports inherited tooltip APIs and matches tooltip suppression rules', async () => {
    const wrapper = mount(Ui5GenericTile, { props: { header: 'Revenue' } })
    const api = wrapper.vm as unknown as Ui5GenericTilePublicApi

    expect(api.getTooltip()).toBeNull()
    expect(api.getTooltip_Text()).toBeNull()
    expect(api.getTooltip_AsString()).toBe('')
    expect(wrapper.attributes('title')).toBeUndefined()

    await wrapper.trigger('mouseenter')
    expect(wrapper.attributes('title')).toBe('Revenue')

    api.setTooltip('Custom tooltip')
    await wrapper.vm.$nextTick()
    expect(api.getTooltip()).toBe('Custom tooltip')
    expect(wrapper.attributes('title')).toBe('Custom tooltip')

    await wrapper.setProps({ state: 'Loading' })
    expect(wrapper.attributes('title')).toBeUndefined()
    await wrapper.setProps({ state: 'Loaded' })
    expect(wrapper.attributes('title')).toBe('Custom tooltip')

    api.setTooltip('   ')
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('title')).toBeUndefined()

    api.setTooltip(null)
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('title')).toBe('Revenue')
    expect(wrapper.emitted('update:tooltip')).toHaveLength(3)
    wrapper.unmount()
  })

  it('shows TileInfo badges in action scope only for IconMode TwoByHalf', async () => {
    const wrapper = mount(Ui5GenericTile, {
      props: { scope: 'Actions', badge: { text: 'Urgent' } },
    })
    expect(wrapper.find('.sapMGTBadge').exists()).toBe(false)

    await wrapper.setProps({ mode: 'IconMode', frameType: 'TwoByHalf' })
    expect(wrapper.get('.sapMGTBadgeText').text()).toBe('Urgent')
    wrapper.unmount()
  })

  it('renders the SAP IconMode OneByOne icon, header and subheader structure', () => {
    const wrapper = mount(Ui5GenericTile, {
      props: { mode: 'IconMode', frameType: 'OneByOne', header: 'Revenue', subheader: 'Quarterly overview', tileIcon: 'sap-icon://world' },
    })

    expect(wrapper.classes()).toContain('sapMGTOneByOne')
    expect(wrapper.classes()).not.toContain('OneByOne')
    expect(wrapper.get('.sapMGTIconWrapper .sapMGTOneByOneIcon .sapMGTTileIcon').attributes('data-sap-ui-icon-content')).toBe(sapIconRegistry.world?.content)
    expect(wrapper.get('.sapMGTHdrContent.sapMGTOneByOne .sapMGTTitle').text()).toBe('Revenue')
    expect(wrapper.get('.sapMGTHideOverflow > .sapMGTSubHdrTxt').text()).toBe('Quarterly overview')
  })

  it('clones managed event and press listeners with their original data and context', () => {
    const wrapper = mount(Ui5GenericTile, { props: { id: 'clone-source', header: 'Revenue' } })
    const api = wrapper.vm as unknown as Ui5GenericTilePublicApi
    const listener = { name: 'listener' }
    const data = { clone: true }
    const managedHandler = vi.fn()
    const onceHandler = vi.fn()
    const pressHandler = vi.fn()
    api.attachEvent('parseError', data, managedHandler, listener)
      .attachEventOnce('validationError', onceHandler)
      .attachPress(pressHandler)

    const vnode = api.clone('copy', undefined, { cloneChildren: false, cloneBindings: true })
    expect(isVNode(vnode)).toBe(true)
    if (!isVNode(vnode))
      throw new Error('GenericTile clone did not return a VNode')
    const cloned = mount(vnode.type as typeof Ui5GenericTile, { props: vnode.props as Record<string, unknown> })
    const cloneApi = cloned.vm as unknown as Ui5GenericTilePublicApi

    cloneApi.fireEvent('parseError', { message: 'copied' })
    expect(managedHandler).toHaveBeenCalledWith(expect.objectContaining({ type: 'parseError' }), data)
    expect(managedHandler.mock.contexts[0]).toBe(listener)
    cloneApi.fireEvent('validationError')
    cloneApi.fireEvent('validationError')
    expect(onceHandler).toHaveBeenCalledOnce()
    cloneApi.firePress()
    expect(pressHandler).toHaveBeenCalledOnce()
    cloned.unmount()
    wrapper.unmount()
  })

  it('renders the GenericTileRenderer ids and wraps TwoByHalf header/content before the info container', () => {
    const plain = mount(Ui5GenericTile, { props: { id: 'ids-tile', header: 'Header', state: 'Disabled' } })
    expect(plain.get('#ids-tile-hdrContent').classes()).toContain('sapMGTHdrContent')
    expect(plain.get('#ids-tile-content').classes()).toContain('sapMGTContent')
    expect(plain.get('#ids-tile-overlay').classes()).toContain('sapMGTOverlay')
    expect(plain.find('#ids-tile-wrapper').exists()).toBe(false)
    plain.unmount()

    const wrapped = mount(Ui5GenericTile, { props: { id: 'wrap-tile', header: 'Header', frameType: 'TwoByHalf', systemInfo: 'System', appShortcut: 'Shortcut' } })
    expect(wrapped.find('#wrap-tile-wrapper > #wrap-tile-wrapper-content > #wrap-tile-hdrContent').exists()).toBe(true)
    expect(wrapped.find('#wrap-tile-wrapper > #wrap-tile-wrapper-content > #wrap-tile-content').exists()).toBe(true)
    expect(wrapped.find('#wrap-tile-wrapper > #wrap-tile-tInfo').exists()).toBe(true)
    expect(wrapped.find('#wrap-tile-content #wrap-tile-tInfo').exists()).toBe(false)
  })
})
