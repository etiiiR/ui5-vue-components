import type { Ui5ImageContentPublicApi } from '../../packages/ui5-vue/src/ui5ImageContent'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import Ui5ImageContent from '../../packages/ui5-vue/src/Ui5ImageContent.vue'

describe('sap.m.ImageContent', () => {
  it('renders a SAP icon using the ImageContent dimensions and description', () => {
    const wrapper = mount(Ui5ImageContent, { props: { id: 'world', src: 'sap-icon://world', description: 'World map' } })
    expect(wrapper.classes()).toContain('sapMImageContent')
    expect(wrapper.element.tagName).toBe('DIV')
    expect(wrapper.attributes('title')).toBe('World map')
    expect(wrapper.get('.sapUiIcon').attributes('data-sap-ui-icon-content')).toBeTruthy()
    expect(wrapper.get('.sapUiIcon').attributes('aria-label')).toBe('World map')
    expect(wrapper.attributes('tabindex')).toBeUndefined()
  })

  it('makes the icon decorative and exposes keyboard interaction when press is handled', async () => {
    const wrapper = mount(Ui5ImageContent, { props: { src: 'sap-icon://world', description: 'Open details' }, attrs: { onPress: () => undefined } })
    expect(wrapper.attributes('role')).toBe('button')
    expect(wrapper.attributes('aria-label')).toBe('Open details')
    expect(wrapper.attributes('tabindex')).toBe('0')
    expect(wrapper.get('.sapUiIcon').attributes('aria-hidden')).toBe('true')
    await wrapper.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('press')).toHaveLength(1)
  })

  it('preserves the nullable OpenUI5 defaults for src and description', () => {
    const wrapper = mount(Ui5ImageContent)

    expect(wrapper.vm.getSrc()).toBe('')
    expect(wrapper.vm.getDescription()).toBe('')
    expect(wrapper.vm.getProperty('src')).toBe('')
    expect(wrapper.vm.getProperty('description')).toBe('')
  })

  it('exposes TooltipBase string conversion while description supplies the SAP tooltip', async () => {
    const wrapper = mount(Ui5ImageContent, { props: { description: '  City map  ' } })

    expect(wrapper.vm.getTooltip_AsString()).toBe('City map')
    wrapper.vm.setDescription(null)
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.getTooltip_AsString()).toBe('')

    wrapper.vm.setTooltip('Explicit tooltip')
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.getTooltip()).toBeNull()
    expect(wrapper.vm.getTooltip_AsString()).toBe('')
  })

  it('uses description instead of an explicit TooltipBase value before rendering', async () => {
    const tooltipBase = { getText: () => 'Image actions' }
    const wrapper = mount(Ui5ImageContent, { props: { description: '  City map  ', tooltip: tooltipBase } })
    const api = wrapper.vm as unknown as Ui5ImageContentPublicApi

    expect(api.getTooltip()).toBe('City map')
    expect(api.getTooltip_AsString()).toBe('City map')
    expect(api.getTooltip_Text()).toBe('City map')
    expect(api.getAggregation('tooltip')).toBe('City map')
    expect(wrapper.attributes('title')).toBe('City map')

    api.setAggregation('tooltip', tooltipBase)
    await wrapper.vm.$nextTick()
    expect(api.getTooltip()).toBe('City map')
    expect(api.getAggregation('tooltip')).toBe('City map')
    expect(wrapper.attributes('title')).toBe('City map')
    expect(wrapper.emitted('update:tooltip')).toEqual([[tooltipBase]])
    api.destroyAggregation('tooltip')
    await wrapper.vm.$nextTick()
    expect(api.getTooltip()).toBe('City map')
    expect(api.destroyTooltip().getId()).toBe(api.getId())
  })

  it('supports inherited Control visibility, property access, and the SAP hidden placeholder', async () => {
    const wrapper = mount(Ui5ImageContent, { props: { id: 'visibility-image-content', src: 'sap-icon://world' } })
    const api = wrapper.vm
    const visibleDomRef = wrapper.element

    expect(api.getVisible()).toBe(true)
    expect(api.getProperty('visible')).toBe(true)
    expect(api.getDomRef()).toBe(visibleDomRef)

    api.setProperty('visible', false)
    await wrapper.vm.$nextTick()

    expect(api.getVisible()).toBe(false)
    expect(api.getDomRef()).toBeNull()
    expect(wrapper.find('#visibility-image-content').exists()).toBe(false)
    expect(wrapper.get('#sap-ui-invisible-visibility-image-content').attributes('aria-hidden')).toBe('true')
    expect(wrapper.emitted('update:visible')).toEqual([[false]])

    api.setVisible(true)
    await wrapper.vm.$nextTick()

    expect(wrapper.find('#sap-ui-invisible-visibility-image-content').exists()).toBe(false)
    expect(api.getDomRef()?.id).toBe('visibility-image-content')

    await wrapper.setProps({ visible: false })
    expect(api.getVisible()).toBe(false)
    expect(wrapper.find('#sap-ui-invisible-visibility-image-content').exists()).toBe(true)
  })

  it('updates focus and image accessibility when a Vue press listener changes', async () => {
    const attached = ref(false)
    const onPress = () => undefined
    const parent = mount(defineComponent({
      setup: () => () => h(Ui5ImageContent, {
        src: 'sap-icon://world',
        description: 'World map',
        ...(attached.value ? { onPress } : {}),
      }),
    }))
    const wrapper = () => parent.getComponent(Ui5ImageContent)

    expect(wrapper().attributes('tabindex')).toBeUndefined()
    expect(wrapper().get('.sapUiIcon').attributes('aria-label')).toBe('World map')

    attached.value = true
    await nextTick()
    expect(wrapper().attributes('tabindex')).toBe('0')
    expect(wrapper().attributes('role')).toBe('button')
    expect(wrapper().attributes('aria-label')).toBe('World map')
    expect(wrapper().get('.sapUiIcon').attributes('aria-hidden')).toBe('true')

    attached.value = false
    await nextTick()
    expect(wrapper().attributes('tabindex')).toBeUndefined()
    expect(wrapper().attributes('role')).toBeUndefined()
    expect(wrapper().get('.sapUiIcon').attributes('aria-label')).toBe('World map')
    expect(wrapper().get('.sapUiIcon').attributes('aria-hidden')).toBeUndefined()
  })

  it('emits a UI5 press event on click and responds to v-model style updates', async () => {
    const wrapper = mount(Ui5ImageContent, { props: { src: '/tile.png', description: 'City' } })
    await wrapper.trigger('click')
    const event = wrapper.emitted('press')?.[0]?.[0] as { getParameter: (name: string) => undefined }
    expect(event.getParameter('unused')).toBeUndefined()
    const api = wrapper.vm as unknown as { setSrc: (value: string) => unknown, getSrc: () => string }
    api.setSrc('/updated.png')
    expect(api.getSrc()).toBe('/updated.png')
    expect(wrapper.emitted('update:src')).toEqual([['/updated.png']])
  })

  it('matches the hidden default aggregation and UI5 event listener context', async () => {
    const wrapper = mount(Ui5ImageContent, { props: { src: '/tile.png', description: 'City' } })
    const metadata = wrapper.vm.getMetadata()
    expect(metadata.getDefaultAggregationName()).toBe('_content')
    expect(metadata.getAllPrivateAggregations()._content).toMatchObject({ type: 'sap.ui.core.Control', multiple: false, visibility: 'hidden' })

    const listener = { calls: [] as unknown[] }
    const handler = function (this: typeof listener, event: unknown, data?: unknown) {
      this.calls.push({ event, data })
    }
    wrapper.vm.attachPress('tile-data', handler, listener)
    await wrapper.trigger('click')
    expect(listener.calls).toHaveLength(1)
    expect(listener.calls[0]).toMatchObject({ data: 'tile-data', event: { type: 'press' } })

    wrapper.vm.setDescription('Updated city')
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('aria-label')).toBe('Updated city')
    wrapper.vm.detachPress(handler, listener)
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('tabindex')).toBeUndefined()
    wrapper.unmount()
  })

  it('uses the ImageContent control as handler context when no listener is supplied', () => {
    const wrapper = mount(Ui5ImageContent, { props: { id: 'press-context', src: 'sap-icon://world' } })
    const api = wrapper.vm as unknown as Ui5ImageContentPublicApi
    let handlerContextId: string | undefined

    api.attachPress(function (this: Ui5ImageContentPublicApi) {
      handlerContextId = this.getId()
    })
    api.firePress()

    expect(handlerContextId).toBe(api.getId())
  })

  it('renders plain image sources with alternative text when not interactive', () => {
    const wrapper = mount(Ui5ImageContent, { props: { src: '/tile.png', description: 'City' } })
    expect(wrapper.get('img').attributes('src')).toBe('/tile.png')
    expect(wrapper.get('img').classes()).toEqual(expect.arrayContaining(['sapMImg', 'sapMImageContentImageIcon']))
    expect(wrapper.get('img').attributes('alt')).toBe('City')
  })

  it('renders the inner image as decorative when the outer control is interactive', () => {
    const wrapper = mount(Ui5ImageContent, { props: { src: '/tile.png', description: 'Open city' }, attrs: { onPress: () => undefined } })

    expect(wrapper.get('img').attributes()).toMatchObject({ 'alt': '', 'role': 'presentation', 'aria-hidden': 'true' })
    expect(wrapper.get('img').classes()).toContain('sapMPointer')
  })

  it('keeps the SAP inner Image in the DOM for an empty source and hides failed decorative images', async () => {
    const wrapper = mount(Ui5ImageContent)
    const image = wrapper.get('img')

    expect(image.attributes('src')).toBeUndefined()
    expect(image.attributes('alt')).toBe('')
    expect(image.classes()).toContain('sapMImg')

    await image.trigger('error')
    expect(image.classes()).toContain('sapMNoImg')

    await wrapper.setProps({ src: '/tile.png' })
    expect(image.classes()).not.toContain('sapMNoImg')
  })

  it('supports inherited ARIA associations and layoutData aggregation lifecycle', async () => {
    const destroyed: string[] = []
    const wrapper = mount(Ui5ImageContent, { props: { ariaLabelledBy: ['label-one'], ariaDescribedBy: ['help-one'] } })
    const api = wrapper.vm as unknown as Ui5ImageContentPublicApi
    const layoutData = { width: '25%', destroy: () => destroyed.push('layoutData') }

    api.addAriaLabelledBy({ getId: () => 'label-two' })
    api.addAriaDescribedBy('help-two')
    await nextTick()
    expect(api.getAriaLabelledBy()).toEqual(['label-one', 'label-two'])
    expect(api.getAriaDescribedBy()).toEqual(['help-one', 'help-two'])
    expect(wrapper.attributes('aria-labelledby')).toBe('label-one label-two')
    expect(wrapper.attributes('aria-describedby')).toBe('help-one help-two')
    expect(api.removeAriaLabelledBy('label-one')).toBe('label-one')
    expect(api.removeAllAriaDescribedBy()).toEqual(['help-one', 'help-two'])

    api.setAggregation('layoutData', layoutData)
    expect(api.getLayoutData()).toBe(layoutData)
    expect(api.getAggregation('layoutData')).toBe(layoutData)
    expect(wrapper.emitted('update:layoutData')).toEqual([[layoutData]])
    expect(api.removeAggregation('layoutData')).toBe(layoutData)
    api.setLayoutData(layoutData)
    expect(api.destroyLayoutData().getId()).toBe(api.getId())
    expect(api.getLayoutData()).toBeNull()
    expect(destroyed).toEqual(['layoutData'])
  })
})
