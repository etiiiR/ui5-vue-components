import type { VueWrapper } from '@vue/test-utils'
import type { VNode } from 'vue'
import type { Ui5OverflowToolbarPublicApi } from '../../packages/ui5-vue/src/ui5OverflowToolbar'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import Ui5Button from '../../packages/ui5-vue/src/Ui5Button.vue'
import Ui5GenericTag from '../../packages/ui5-vue/src/Ui5GenericTag.vue'
import Ui5ObjectNumber from '../../packages/ui5-vue/src/Ui5ObjectNumber.vue'
import Ui5OverflowToolbar from '../../packages/ui5-vue/src/Ui5OverflowToolbar.vue'
import { getUi5OverflowToolbarToggleButtonTooltip } from '../../packages/ui5-vue/src/ui5OverflowToolbarMessages'
import { ui5OverflowToolbarMetadata } from '../../packages/ui5-vue/src/ui5OverflowToolbarMetadata'
import Ui5Switch from '../../packages/ui5-vue/src/Ui5Switch.vue'
import Ui5ToolbarSeparator from '../../packages/ui5-vue/src/Ui5ToolbarSeparator.vue'
import Ui5ToolbarSpacer from '../../packages/ui5-vue/src/Ui5ToolbarSpacer.vue'

// Controls placed in the OverflowToolbarAssociativePopover (separators and Disappear controls are not shown there).
function overflowItems(wrapper: VueWrapper) {
  return wrapper.findAllComponents({ name: 'Ui5OverflowToolbarItem' }).filter(item => item.props('hidden')).map((item) => {
    const node = item.props('node') as VNode
    const name = (node.type as { name?: string, __name?: string }).name ?? (node.type as { __name?: string }).__name ?? ''
    const layoutData = node.props?.layoutData as { priority?: string, getPriority?: () => string } | undefined
    const disappear = (node.props?.overflowPriority ?? layoutData?.getPriority?.() ?? layoutData?.priority) === 'Disappear'
    return { text: String(node.props?.text ?? node.props?.title ?? node.props?.label ?? name), key: String(item.props('index')), name, disappear }
  }).filter(item => item.name !== 'Ui5ToolbarSeparator' && !item.disappear).map(({ text, key }) => ({ text, key }))
}

describe('sap.m.OverflowToolbar', () => {
  it('overflows SAP-supported content controls by their component identity', async () => {
    const supportedControls = ['Ui5Breadcrumbs', 'Ui5DateRangeSelection', 'Ui5DateTimePicker']
    const content = supportedControls.map((name, index) => h(defineComponent({
      name,
      setup: () => () => h('div', { id: `supported-overflow-${index}` }, name),
    }), { overflowPriority: 'Low' }))
    const wrapper = mount(Ui5OverflowToolbar, {
      attachTo: document.body,
      props: { id: 'supported-overflow-controls' },
      slots: { default: () => content },
    })
    const root = wrapper.get('.sapMTB').element as HTMLElement
    Object.defineProperty(root, 'clientWidth', { configurable: true, value: 120 })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const width = this.classList.contains('sapMOTBOverflowButton') ? 40 : this.hasAttribute('data-sapm-overflow-index') ? 60 : 0
      return { x: 0, y: 0, width, height: 40, top: 0, right: width, bottom: 40, left: 0, toJSON: () => ({}) } as DOMRect
    })
    window.dispatchEvent(new Event('resize'))
    await nextTick()
    await nextTick()

    expect(wrapper.find('.sapMOTBOverflowButton').exists()).toBe(true)
    expect(overflowItems(wrapper)).toMatchObject([
      { text: 'Ui5DateRangeSelection', key: '1' },
      { text: 'Ui5DateTimePicker', key: '2' },
    ])

    vi.restoreAllMocks()
    wrapper.unmount()
  })

  it('inherits Toolbar rendering and exposes the async mode API', async () => {
    const wrapper = mount(Ui5OverflowToolbar, { props: { id: 'overflow-actions', asyncMode: true }, slots: { default: '<button>Save</button>' } })
    const api = wrapper.vm as unknown as Ui5OverflowToolbarPublicApi

    expect(wrapper.get('.sapMTB').classes()).toEqual(expect.arrayContaining(['sapMTB', 'sapMOTB']))
    expect(wrapper.get('.sapMTB').text()).toContain('Save')
    expect(wrapper.get('.sapMTB').attributes('role')).toBeUndefined()
    expect(api.getMetadata()).toBe(ui5OverflowToolbarMetadata)
    expect(api.isA(['sap.m.OverflowToolbar', 'sap.m.Toolbar'])).toBe(true)
    expect(typeof api._moveControlInSuitableCollection).toBe('function')
    expect(typeof api._removeContentFromControlsCollections).toBe('function')
    expect(api.getAsyncMode()).toBe(true)
    expect(api.setAsyncMode(false).getProperty('asyncMode')).toBe(false)
    expect(wrapper.emitted('update:asyncMode')).toHaveLength(1)
    api.setAsyncMode(false)
    expect(wrapper.emitted('update:asyncMode')).toHaveLength(1)
    api.setWidth('320px')
    api.addContent(h(Ui5Button, { id: 'api-added-action', text: 'Publish', overflowPriority: 'Low' }))
    api.setBlocked(true)
    api.setBusy(true)
    api.setBusyIndicatorDelay(250)
    api.setBusyIndicatorSize('Small')
    api.setFieldGroupIds(['actions'])
    api.fireValidateFieldGroup({ fieldGroupIds: ['actions'] })
    await nextTick()
    await nextTick()
    expect(api.getWidth()).toBe('320px')
    expect(wrapper.get('#api-added-action').attributes('data-sapm-overflow-index')).toBe('1')
    api.setVisible(false)
    expect(wrapper.emitted('update:visible')).toHaveLength(1)
    expect(wrapper.emitted('update:blocked')).toHaveLength(1)
    expect(wrapper.emitted('update:busy')).toHaveLength(1)
    expect(wrapper.emitted('update:busyIndicatorDelay')).toHaveLength(1)
    expect(wrapper.emitted('update:busyIndicatorSize')).toHaveLength(1)
    expect(wrapper.emitted('update:fieldGroupIds')).toHaveLength(1)
    expect(wrapper.emitted('validateFieldGroup')).toHaveLength(1)
    expect(api.toString()).toBe('Control sap.m.OverflowToolbar#overflow-actions')
    wrapper.unmount()
  })

  it('moves low-priority actions into the menu first when width is constrained', async () => {
    const wrapper = mount(Ui5OverflowToolbar, {
      attachTo: document.body,
      props: { id: 'responsive-actions' },
      slots: { default: () => [
        h(Ui5Button, { id: 'low-action', text: 'Share', overflowPriority: 'Low', onPress: vi.fn() }),
        h(Ui5Button, { id: 'high-action', text: 'Delete', onPress: vi.fn() }),
      ] },
    })
    const root = wrapper.get('.sapMTB').element as HTMLElement
    Object.defineProperty(root, 'clientWidth', { configurable: true, value: 150 })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this === root)
        return { x: 0, y: 0, width: 150, height: 48, top: 0, right: 150, bottom: 48, left: 0, toJSON: () => ({}) } as DOMRect
      if (this.classList.contains('sapMOTBOverflowButton'))
        return { x: 0, y: 0, width: 40, height: 40, top: 0, right: 40, bottom: 40, left: 0, toJSON: () => ({}) } as DOMRect
      if (this.hasAttribute('data-sapm-overflow-index'))
        return { x: 0, y: 0, width: 80, height: 40, top: 0, right: 80, bottom: 40, left: 0, toJSON: () => ({}) } as DOMRect
      return { x: 0, y: 0, width: 0, height: 0, top: 0, right: 0, bottom: 0, left: 0, toJSON: () => ({}) } as DOMRect
    })
    window.dispatchEvent(new Event('resize'))
    await nextTick()
    await nextTick()

    expect(wrapper.get('#low-action').attributes('style')).toContain('position: absolute')
    expect(wrapper.get('#high-action').attributes('style')).toBeUndefined()
    expect(wrapper.find('.sapMOTBOverflowButton').exists()).toBe(true)
    expect(overflowItems(wrapper)).toMatchObject([{ text: 'Share', key: '0' }])

    Object.defineProperty(root, 'clientWidth', { configurable: true, value: 260 })
    window.dispatchEvent(new Event('resize'))
    await nextTick()
    await nextTick()
    expect(wrapper.get('#low-action').attributes('style') ?? '').not.toContain('position: absolute')
    expect(wrapper.find('.sapMOTBOverflowButton').exists()).toBe(false)

    vi.restoreAllMocks()
    wrapper.unmount()
  })

  it('includes horizontal control margins when measuring overflow width', async () => {
    const wrapper = mount(Ui5OverflowToolbar, {
      attachTo: document.body,
      props: { id: 'margin-aware-overflow' },
      slots: { default: () => [
        h(Ui5Button, { id: 'margin-aware-low', text: 'Share', overflowPriority: 'Low', style: { marginLeft: '20px' } }),
        h(Ui5Button, { id: 'margin-aware-high', text: 'Delete' }),
      ] },
    })
    const root = wrapper.get('.sapMTB').element as HTMLElement
    Object.defineProperty(root, 'clientWidth', { configurable: true, value: 110 })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const width = this.classList.contains('sapMOTBOverflowButton') ? 40 : this.hasAttribute('data-sapm-overflow-index') ? 50 : 0
      return { x: 0, y: 0, width, height: 40, top: 0, right: width, bottom: 40, left: 0, toJSON: () => ({}) } as DOMRect
    })
    window.dispatchEvent(new Event('resize'))
    await nextTick()
    await nextTick()

    expect(wrapper.get('#margin-aware-low').attributes('style')).toContain('position: absolute')
    expect(wrapper.get('#margin-aware-high').attributes('style') ?? '').not.toContain('position: absolute')
    expect(wrapper.find('.sapMOTBOverflowButton').exists()).toBe(true)

    vi.restoreAllMocks()
    wrapper.unmount()
  })

  it('exposes the pinned content collection methods and applies priority updates', async () => {
    const wrapper = mount(Ui5OverflowToolbar, {
      attachTo: document.body,
      props: { id: 'content-collection-api' },
      slots: { default: () => [h(Ui5Button, { id: 'collection-api-action', text: 'Save' })] },
    })
    const root = wrapper.get('.sapMTB').element as HTMLElement
    Object.defineProperty(root, 'clientWidth', { configurable: true, value: 180 })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const width = this.classList.contains('sapMOTBOverflowButton') ? 40 : this.hasAttribute('data-sapm-overflow-index') ? 80 : 0
      return { x: 0, y: 0, width, height: 40, top: 0, right: width, bottom: 40, left: 0, toJSON: () => ({}) } as DOMRect
    })
    await nextTick()
    const api = wrapper.vm as unknown as Ui5OverflowToolbarPublicApi
    const child = wrapper.findComponent(Ui5Button).vm
    expect(wrapper.find('.sapMOTBOverflowButton').exists()).toBe(false)

    api._moveControlInSuitableCollection(child, 'AlwaysOverflow')
    await nextTick()
    await nextTick()
    expect(wrapper.get('#collection-api-action').attributes('style')).toContain('position: absolute')
    expect(wrapper.find('.sapMOTBOverflowButton').exists()).toBe(true)

    api._removeContentFromControlsCollections(child)
    await nextTick()
    await nextTick()
    expect(wrapper.get('#collection-api-action').attributes('style') ?? '').not.toContain('position: absolute')
    expect(wrapper.find('.sapMOTBOverflowButton').exists()).toBe(false)

    vi.restoreAllMocks()
    wrapper.unmount()
  })

  it('applies GenericTag overflow styling through its UI5 toolbar contract', async () => {
    const wrapper = mount(Ui5OverflowToolbar, {
      attachTo: document.body,
      slots: { default: () => [h(Ui5GenericTag, { id: 'overflow-generic-tag', text: 'Revenue', overflowPriority: 'Low' } as never)] },
    })
    const root = wrapper.get('.sapMTB').element as HTMLElement
    Object.defineProperty(root, 'clientWidth', { configurable: true, value: 60 })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this === root)
        return { x: 0, y: 0, width: 60, height: 48, top: 0, right: 60, bottom: 48, left: 0, toJSON: () => ({}) } as DOMRect
      if (this.classList.contains('sapMOTBOverflowButton'))
        return { x: 0, y: 0, width: 40, height: 40, top: 0, right: 40, bottom: 40, left: 0, toJSON: () => ({}) } as DOMRect
      if (this.hasAttribute('data-sapm-overflow-index'))
        return { x: 0, y: 0, width: 80, height: 40, top: 0, right: 80, bottom: 40, left: 0, toJSON: () => ({}) } as DOMRect
      return { x: 0, y: 0, width: 0, height: 0, top: 0, right: 0, bottom: 0, left: 0, toJSON: () => ({}) } as DOMRect
    })
    window.dispatchEvent(new Event('resize'))
    await nextTick()
    await nextTick()

    expect(wrapper.get('#overflow-generic-tag').attributes('style')).toContain('position: absolute')
    expect(wrapper.get('#overflow-generic-tag').classes()).toContain('sapMGenericTagOverflowToolbar')

    Object.defineProperty(root, 'clientWidth', { configurable: true, value: 240 })
    window.dispatchEvent(new Event('resize'))
    await nextTick()
    await nextTick()
    expect(wrapper.get('#overflow-generic-tag').classes()).not.toContain('sapMGenericTagOverflowToolbar')

    vi.restoreAllMocks()
    wrapper.unmount()
  })

  it('recalculates GenericTag overflow when its inherited visibility changes', async () => {
    const wrapper = mount(Ui5OverflowToolbar, {
      attachTo: document.body,
      slots: { default: () => [h(Ui5GenericTag, { id: 'visibility-generic-tag', text: 'Revenue', overflowPriority: 'Low' } as never)] },
    })
    const root = wrapper.get('.sapMTB').element as HTMLElement
    Object.defineProperty(root, 'clientWidth', { configurable: true, value: 60 })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this === root)
        return { x: 0, y: 0, width: 60, height: 48, top: 0, right: 60, bottom: 48, left: 0, toJSON: () => ({}) } as DOMRect
      if (this.classList.contains('sapMOTBOverflowButton'))
        return { x: 0, y: 0, width: 40, height: 40, top: 0, right: 40, bottom: 40, left: 0, toJSON: () => ({}) } as DOMRect
      if (this.hasAttribute('data-sapm-overflow-index'))
        return { x: 0, y: 0, width: 80, height: 40, top: 0, right: 80, bottom: 40, left: 0, toJSON: () => ({}) } as DOMRect
      return { x: 0, y: 0, width: 0, height: 0, top: 0, right: 0, bottom: 0, left: 0, toJSON: () => ({}) } as DOMRect
    })
    window.dispatchEvent(new Event('resize'))
    await nextTick()
    await nextTick()
    expect(wrapper.get('#visibility-generic-tag').attributes('style')).toContain('position: absolute')

    const tag = wrapper.findComponent(Ui5GenericTag).vm as unknown as { setVisible: (visible: boolean) => unknown }
    tag.setVisible(false)
    await nextTick()
    await nextTick()
    expect(wrapper.find('.sapUiHiddenPlaceholder').exists()).toBe(true)
    expect(wrapper.find('#visibility-generic-tag').exists()).toBe(false)

    tag.setVisible(true)
    await nextTick()
    await nextTick()
    expect(wrapper.get('#visibility-generic-tag').attributes('style')).toContain('position: absolute')

    vi.restoreAllMocks()
    wrapper.unmount()
  })

  it('remeasures GenericTag when its ObjectNumber value changes', async () => {
    const value = mount(Ui5ObjectNumber, { props: { id: 'tag-value', number: '1', unit: 'USD' } })
    const wrapper = mount(Ui5OverflowToolbar, {
      attachTo: document.body,
      slots: { default: () => [h(Ui5GenericTag, { id: 'changing-tag', text: 'Revenue', overflowPriority: 'Low', value: value.vm } as never)] },
    })
    const root = wrapper.get('.sapMTB').element as HTMLElement
    Object.defineProperty(root, 'clientWidth', { configurable: true, value: 110 })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this === root)
        return { x: 0, y: 0, width: 110, height: 48, top: 0, right: 110, bottom: 48, left: 0, toJSON: () => ({}) } as DOMRect
      if (this.classList.contains('sapMOTBOverflowButton'))
        return { x: 0, y: 0, width: 40, height: 40, top: 0, right: 40, bottom: 40, left: 0, toJSON: () => ({}) } as DOMRect
      if (this.hasAttribute('data-sapm-overflow-index')) {
        const width = this.textContent?.includes('999999') ? 120 : 50
        return { x: 0, y: 0, width, height: 40, top: 0, right: width, bottom: 40, left: 0, toJSON: () => ({}) } as DOMRect
      }
      return { x: 0, y: 0, width: 0, height: 0, top: 0, right: 0, bottom: 0, left: 0, toJSON: () => ({}) } as DOMRect
    })
    await nextTick()
    await nextTick()
    expect(wrapper.get('#changing-tag').attributes('style') ?? '').not.toContain('position: absolute')

    value.vm.setNumber('999999')
    await nextTick()
    await nextTick()
    expect(wrapper.get('#changing-tag').attributes('style')).toContain('position: absolute')
    expect(wrapper.find('.sapMOTBOverflowButton').exists()).toBe(true)

    vi.restoreAllMocks()
    wrapper.unmount()
    value.unmount()
  })

  it('overflows grouped actions together using the group’s highest priority', async () => {
    const layoutData = (priority: string) => ({
      isA: (name: string) => name === 'sap.m.OverflowToolbarLayoutData',
      getGroup: () => 7,
      getPriority: () => priority,
    })
    const wrapper = mount(Ui5OverflowToolbar, {
      attachTo: document.body,
      props: { id: 'grouped-actions' },
      slots: { default: () => [
        h(Ui5Button, { id: 'ungrouped-low-action', text: 'Help', overflowPriority: 'Low' }),
        h(Ui5Button, { id: 'group-low-action', text: 'Share', layoutData: layoutData('Low') } as never),
        h(Ui5Button, { id: 'group-high-action', text: 'Delete', layoutData: layoutData('High') } as never),
        h(Ui5Switch, { id: 'group-fixed-switch' }),
      ] },
    })
    const root = wrapper.get('.sapMTB').element as HTMLElement
    Object.defineProperty(root, 'clientWidth', { configurable: true, value: 256 })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const width = this.classList.contains('sapMOTBOverflowButton') ? 40 : this.id === 'group-fixed-switch' ? 48 : this.hasAttribute('data-sapm-overflow-index') ? 80 : 0
      return { x: 0, y: 0, width, height: 40, top: 0, right: width, bottom: 40, left: 0, toJSON: () => ({}) } as DOMRect
    })
    window.dispatchEvent(new Event('resize'))
    await nextTick()
    await nextTick()

    expect(wrapper.get('#ungrouped-low-action').attributes('style')).toContain('position: absolute')
    expect(wrapper.get('#group-low-action').attributes('style') ?? '').not.toContain('position: absolute')
    expect(wrapper.get('#group-high-action').attributes('style') ?? '').not.toContain('position: absolute')

    Object.defineProperty(root, 'clientWidth', { configurable: true, value: 190 })
    window.dispatchEvent(new Event('resize'))
    await nextTick()
    await nextTick()

    expect(wrapper.get('#group-low-action').attributes('style')).toContain('position: absolute')
    expect(wrapper.get('#group-high-action').attributes('style')).toContain('position: absolute')
    expect(wrapper.get('#group-fixed-switch').attributes('style') ?? '').not.toContain('position: absolute')
    expect(overflowItems(wrapper)).toMatchObject([{ text: 'Help', key: '0' }, { text: 'Share', key: '1' }, { text: 'Delete', key: '2' }])

    vi.restoreAllMocks()
    wrapper.unmount()
  })

  it('keeps Switch visible and interactive while overflowing actions', async () => {
    const wrapper = mount(Ui5OverflowToolbar, {
      attachTo: document.body,
      props: { id: 'switch-overflow', visible: true, width: '100px' },
      slots: { default: () => [
        h(Ui5Button, { id: 'switch-overflow-save', text: 'Save', overflowPriority: 'Low' }),
        h(Ui5Switch, { id: 'switch-overflow-toggle' }),
        h(Ui5Button, { id: 'switch-overflow-share', text: 'Share', overflowPriority: 'Low' }),
      ] },
    })
    const root = wrapper.get('.sapMTB').element as HTMLElement
    Object.defineProperty(root, 'clientWidth', { configurable: true, value: 100 })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const width = this === root ? 100 : this.classList.contains('sapMOTBOverflowButton') ? 40 : this.id === 'switch-overflow-toggle' ? 48 : this.hasAttribute('data-sapm-overflow-index') ? 80 : 0
      return { x: 0, y: 0, width, height: 40, top: 0, right: width, bottom: 40, left: 0, toJSON: () => ({}) } as DOMRect
    })
    window.dispatchEvent(new Event('resize'))
    await nextTick()
    await nextTick()

    expect(wrapper.find('[role="toolbar"]').exists()).toBe(true)
    expect(wrapper.get('#switch-overflow-save').attributes('style') ?? '').toContain('position: absolute')
    expect(wrapper.get('#switch-overflow-toggle').attributes('style') ?? '').not.toContain('position: absolute')
    expect(wrapper.get('#switch-overflow-share').attributes('style') ?? '').toContain('position: absolute')
    expect(wrapper.find('.sapMOTBOverflowButton').exists()).toBe(true)
    expect(wrapper.get('#switch-overflow-toggle').attributes('role')).toBe('switch')
    expect(wrapper.get('#switch-overflow-toggle').attributes('aria-checked')).toBe('false')
    expect(wrapper.get('#switch-overflow-toggle').attributes('data-sapm-overflow-first-visible')).toBe('')
    await wrapper.get('#switch-overflow-toggle').trigger('click')
    await nextTick()
    expect(wrapper.get('#switch-overflow-toggle').attributes('aria-checked')).toBe('true')

    vi.restoreAllMocks()
    wrapper.unmount()
  })

  it('keeps controls in the toolbar when their interface config disallows overflow', async () => {
    const wrapper = mount(Ui5OverflowToolbar, {
      attachTo: document.body,
      props: { id: 'non-overflowable-control' },
      slots: { default: () => [h(Ui5Switch, { id: 'fixed-switch', overflowPriority: 'AlwaysOverflow' })] },
    })
    const root = wrapper.get('.sapMTB').element as HTMLElement
    Object.defineProperty(root, 'clientWidth', { configurable: true, value: 0 })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const width = this.id === 'fixed-switch' ? 48 : 0
      return { x: 0, y: 0, width, height: 40, top: 0, right: width, bottom: 40, left: 0, toJSON: () => ({}) } as DOMRect
    })
    window.dispatchEvent(new Event('resize'))
    await nextTick()
    await nextTick()

    expect(wrapper.get('#fixed-switch').attributes('style') ?? '').not.toContain('position: absolute')
    expect(wrapper.find('.sapMOTBOverflowButton').exists()).toBe(false)

    vi.restoreAllMocks()
    wrapper.unmount()
  })

  it('reports only visible non-overflow content and the overflow button to accessibility APIs', async () => {
    const wrapper = mount(Ui5OverflowToolbar, {
      attachTo: document.body,
      props: { id: 'accessible-overflow' },
      slots: { default: () => [
        h(Ui5Button, { id: 'accessible-overflowed', text: 'Move', overflowPriority: 'AlwaysOverflow' }),
        h(Ui5Button, { id: 'accessible-visible', text: 'Stay' }),
        h(Ui5Button, { id: 'accessible-hidden', text: 'Hidden', visible: false }),
      ] },
    })
    const root = wrapper.get('.sapMTB').element as HTMLElement
    Object.defineProperty(root, 'clientWidth', { configurable: true, value: 150 })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const width = this.classList.contains('sapMOTBOverflowButton') ? 40 : this.hasAttribute('data-sapm-overflow-index') ? 60 : 0
      return { x: 0, y: 0, width, height: 40, top: 0, right: width, bottom: 40, left: 0, toJSON: () => ({}) } as DOMRect
    })
    window.dispatchEvent(new Event('resize'))
    await nextTick()
    await nextTick()

    const children = (wrapper.vm as unknown as Ui5OverflowToolbarPublicApi).getAccessibilityInfo().children as Array<{ props?: { id?: string }, getPressed?: () => boolean }>
    expect(children).toHaveLength(2)
    expect(children[0]?.props?.id).toBe('accessible-visible')
    expect(children[1]?.getPressed?.()).toBe(false)

    vi.restoreAllMocks()
    wrapper.unmount()
  })

  it('does not move invisible controls into the More menu', async () => {
    const wrapper = mount(Ui5OverflowToolbar, {
      attachTo: document.body,
      props: { id: 'invisible-overflow-control' },
      slots: { default: () => [h(Ui5Button, { id: 'invisible-action', text: 'Hidden', visible: false, overflowPriority: 'AlwaysOverflow' })] },
    })
    const root = wrapper.get('.sapMTB').element as HTMLElement
    Object.defineProperty(root, 'clientWidth', { configurable: true, value: 0 })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ x: 0, y: 0, width: 80, height: 40, top: 0, right: 80, bottom: 40, left: 0, toJSON: () => ({}) } as DOMRect)
    window.dispatchEvent(new Event('resize'))
    await nextTick()
    await nextTick()

    expect(wrapper.find('.sapMOTBOverflowButton').exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'Ui5Popover' }).exists()).toBe(false)

    vi.restoreAllMocks()
    wrapper.unmount()
  })

  it('disappears Disappear-priority actions without creating an overflow menu', async () => {
    const wrapper = mount(Ui5OverflowToolbar, {
      attachTo: document.body,
      props: { id: 'disappear-priority' },
      slots: { default: () => [
        h(Ui5Button, { id: 'disappear-action', text: 'Optional', overflowPriority: 'Disappear' }),
        h(Ui5Button, { id: 'retained-action', text: 'Keep' }),
      ] },
    })
    const root = wrapper.get('.sapMTB').element as HTMLElement
    Object.defineProperty(root, 'clientWidth', { configurable: true, value: 90 })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const width = this.classList.contains('sapMOTBOverflowButton') ? 40 : this.hasAttribute('data-sapm-overflow-index') ? 80 : 0
      return { x: 0, y: 0, width, height: 40, top: 0, right: width, bottom: 40, left: 0, toJSON: () => ({}) } as DOMRect
    })
    window.dispatchEvent(new Event('resize'))
    await nextTick()
    await nextTick()

    expect(wrapper.get('#disappear-action').attributes('style')).toContain('visibility: hidden')
    expect(wrapper.get('#retained-action').attributes('style')).toBeUndefined()
    expect(wrapper.find('.sapMOTBOverflowButton').exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'Ui5Popover' }).exists()).toBe(false)

    vi.restoreAllMocks()
    wrapper.unmount()
  })

  it('maps deprecated layout data priorities and keeps the overflow label localized', async () => {
    const wrapper = mount(Ui5OverflowToolbar, {
      attachTo: document.body,
      props: { id: 'legacy-overflow-priority' },
      slots: { default: () => [
        h(Ui5Button, { id: 'legacy-never-overflow', text: 'Keep', layoutData: { moveToOverflow: false } } as never),
        h(Ui5Button, { id: 'legacy-always-overflow', text: 'Move', layoutData: { stayInOverflow: true } } as never),
      ] },
    })
    const root = wrapper.get('.sapMTB').element as HTMLElement
    Object.defineProperty(root, 'clientWidth', { configurable: true, value: 300 })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const width = this.classList.contains('sapMOTBOverflowButton') ? 40 : this.hasAttribute('data-sapm-overflow-index') ? 80 : 0
      return { x: 0, y: 0, width, height: 40, top: 0, right: width, bottom: 40, left: 0, toJSON: () => ({}) } as DOMRect
    })
    window.dispatchEvent(new Event('resize'))
    await nextTick()
    await nextTick()

    expect(wrapper.get('#legacy-never-overflow').attributes('style') ?? '').not.toContain('position: absolute')
    expect(wrapper.get('#legacy-always-overflow').attributes('style')).toContain('position: absolute')
    expect(overflowItems(wrapper)).toMatchObject([{ text: 'Move' }])
    expect(getUi5OverflowToolbarToggleButtonTooltip('de')).toBe('Zusätzliche Optionen')
    expect(getUi5OverflowToolbarToggleButtonTooltip('en')).toBe('Additional Options')

    vi.restoreAllMocks()
    wrapper.unmount()
  })

  it('respects closeOverflowOnInteraction for overflow menu selections', async () => {
    const wrapper = mount(Ui5OverflowToolbar, {
      attachTo: document.body,
      slots: { default: () => [
        h(Ui5Button, {
          id: 'persistent-overflow-action',
          text: 'Keep open',
          layoutData: { priority: 'AlwaysOverflow', closeOverflowOnInteraction: false },
        } as never),
        h(Ui5Button, {
          id: 'closing-overflow-action',
          text: 'Close after selection',
          layoutData: { priority: 'AlwaysOverflow' },
        } as never),
      ] },
    })
    const root = wrapper.get('.sapMTB').element as HTMLElement
    Object.defineProperty(root, 'clientWidth', { configurable: true, value: 80 })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const width = this.classList.contains('sapMOTBOverflowButton') ? 40 : this.hasAttribute('data-sapm-overflow-index') ? 80 : 0
      return { x: 0, y: 0, width, height: 40, top: 0, right: width, bottom: 40, left: 0, toJSON: () => ({}) } as DOMRect
    })
    window.dispatchEvent(new Event('resize'))
    await nextTick()
    await nextTick()

    const popoverApi = wrapper.getComponent({ name: 'Ui5Popover' }).vm as unknown as { isOpen: () => boolean }
    await wrapper.get('.sapMOTBOverflowButton').trigger('click')
    await flushPromises()

    // The real Button controls move into the popover scroll area (OverflowToolbarAssociativePopover).
    const scroll = document.querySelector<HTMLElement>('.sapMOTAPopover .sapMPopoverScroll')!
    expect(scroll.querySelector('#persistent-overflow-action')).not.toBeNull()
    expect(scroll.querySelector('#closing-overflow-action .sapMBtnTransparent')).not.toBeNull()
    scroll.querySelector<HTMLElement>('#persistent-overflow-action')!.click()
    await flushPromises()
    expect(popoverApi.isOpen()).toBe(true)
    scroll.querySelector<HTMLElement>('#closing-overflow-action')!.click()
    await flushPromises()
    expect(popoverApi.isOpen()).toBe(false)
    expect(document.querySelector('.sapMOTAPopover')).toBeNull()
    expect(wrapper.get('.sapMTB').find('#closing-overflow-action').exists()).toBe(true)

    vi.restoreAllMocks()
    wrapper.unmount()
  })

  it('toggles the overflow popup with pressed button state', async () => {
    const wrapper = mount(Ui5OverflowToolbar, {
      attachTo: document.body,
      props: { id: 'toggle-overflow-popup' },
      slots: { default: () => [h(Ui5Button, { text: 'Move', overflowPriority: 'AlwaysOverflow' })] },
    })
    const root = wrapper.get('.sapMTB').element as HTMLElement
    Object.defineProperty(root, 'clientWidth', { configurable: true, value: 80 })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const width = this.classList.contains('sapMOTBOverflowButton') ? 40 : this.hasAttribute('data-sapm-overflow-index') ? 60 : 0
      return { x: 0, y: 0, width, height: 40, top: 0, right: width, bottom: 40, left: 0, toJSON: () => ({}) } as DOMRect
    })
    window.dispatchEvent(new Event('resize'))
    await nextTick()
    await nextTick()

    const overflowButton = wrapper.get('.sapMOTBOverflowButton')
    await overflowButton.trigger('click')
    await flushPromises()
    expect(overflowButton.attributes('aria-pressed')).toBeUndefined()
    expect(overflowButton.attributes('aria-expanded')).toBe('true')
    const controlledMenuId = overflowButton.attributes('aria-controls')
    expect(controlledMenuId).toBeTruthy()
    expect(document.getElementById(controlledMenuId!)).not.toBeNull()
    expect(overflowButton.get('.sapMBtnInner').classes()).toContain('sapMToggleBtnPressed')
    await overflowButton.trigger('click')
    await flushPromises()
    expect(overflowButton.attributes('aria-pressed')).toBeUndefined()
    expect(overflowButton.attributes('aria-expanded')).toBe('false')
    expect(document.getElementById(controlledMenuId!)).toBeNull()
    await overflowButton.trigger('click')
    await flushPromises()
    expect((wrapper.vm as unknown as Ui5OverflowToolbarPublicApi).closeOverflow()).toBeUndefined()
    await flushPromises()
    expect(overflowButton.attributes('aria-expanded')).toBe('false')

    vi.restoreAllMocks()
    wrapper.unmount()
  })

  it('overflows a separator with its neighbors without adding it to the More menu', async () => {
    const wrapper = mount(Ui5OverflowToolbar, {
      attachTo: document.body,
      props: { id: 'separator-overflow' },
      slots: {
        default: () => [
          h(Ui5Button, { id: 'separator-before', text: 'Create', overflowPriority: 'Low' }),
          h(Ui5ToolbarSeparator, { id: 'overflowed-separator' }),
          h(Ui5ToolbarSpacer, { id: 'overflow-spacer' }),
          h(Ui5Button, { id: 'separator-after', text: 'Settings', overflowPriority: 'Low' }),
        ],
      },
    })
    const root = wrapper.get('.sapMTB').element as HTMLElement
    Object.defineProperty(root, 'clientWidth', { configurable: true, value: 40 })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const width = this.classList.contains('sapMOTBOverflowButton')
        ? 40
        : this.id === 'overflowed-separator'
          ? 8
          : this.id === 'overflow-spacer'
            ? 0
            : this.hasAttribute('data-sapm-overflow-index')
              ? 80
              : 0
      return { x: 0, y: 0, width, height: 40, top: 0, right: width, bottom: 40, left: 0, toJSON: () => ({}) } as DOMRect
    })
    window.dispatchEvent(new Event('resize'))
    await nextTick()
    await nextTick()

    expect(wrapper.get('#overflowed-separator').attributes('style')).toContain('visibility: hidden')
    expect(wrapper.get('#overflowed-separator').classes()).toContain('sapMTBSeparatorOverflowToolbar')
    expect(wrapper.find('.sapMOTBOverflowButton').exists()).toBe(true)
    expect(overflowItems(wrapper)).toEqual([
      expect.objectContaining({ text: 'Create' }),
      expect.objectContaining({ text: 'Settings' }),
    ])

    Object.defineProperty(root, 'clientWidth', { configurable: true, value: 400 })
    window.dispatchEvent(new Event('resize'))
    await nextTick()
    await nextTick()

    expect(wrapper.get('#overflowed-separator').attributes('style') ?? '').not.toContain('visibility: hidden')
    expect(wrapper.get('#overflowed-separator').classes()).not.toContain('sapMTBSeparatorOverflowToolbar')
    expect(wrapper.find('.sapMOTBOverflowButton').exists()).toBe(false)

    vi.restoreAllMocks()
    wrapper.unmount()
  })

  it('removes the popover shadow facing the toolbar on phones (OverflowToolbar#_shiftPopupShadow)', async () => {
    const userAgent = vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148')
    Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, get: () => 5 })
    const wrapper = mount(Ui5OverflowToolbar, {
      attachTo: document.body,
      props: { id: 'phone-otb' },
      slots: { default: () => [h(Ui5Button, { text: 'Move', overflowPriority: 'AlwaysOverflow' })] },
    })
    await flushPromises()
    await wrapper.get('.sapMOTBOverflowButton').trigger('click')
    await flushPromises()
    const popoverElement = document.getElementById('phone-otb-popover')!
    const side = [...popoverElement.classList].find(name => /^sapMPopover(?:Top|Bottom|Left|Right)$/.test(name))
    if (side === 'sapMPopoverBottom')
      expect(popoverElement.classList).toContain('sapMOTAPopoverNoShadowTop')
    else if (side === 'sapMPopoverTop')
      expect(popoverElement.classList).toContain('sapMOTAPopoverNoShadowBottom')
    else
      expect(popoverElement.classList).not.toContain('sapMOTAPopoverNoShadowTop')
    userAgent.mockRestore()
    Reflect.deleteProperty(navigator, 'maxTouchPoints')
    wrapper.unmount()
  })

  it('lists the overflowed controls in toolbar order, reversed for the Footer (Top) placement (OverflowToolbarAssociativePopover#_getAllContent)', async () => {
    for (const htmlTag of ['Div', 'Footer'] as const) {
      const wrapper = mount(Ui5OverflowToolbar, {
        attachTo: document.body,
        slots: { default: () => ['a', 'b', 'c'].map(key => h(Ui5Button, { id: `order-${key}`, text: key, layoutData: { priority: 'AlwaysOverflow' } } as never)) },
      })
      ;(wrapper.vm as unknown as Ui5OverflowToolbarPublicApi).setHTMLTag(htmlTag)
      const root = wrapper.get('.sapMTB').element as HTMLElement
      Object.defineProperty(root, 'clientWidth', { configurable: true, value: 80 })
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
        const width = this.classList.contains('sapMOTBOverflowButton') ? 40 : this.hasAttribute('data-sapm-overflow-index') ? 80 : 0
        return { x: 0, y: 0, width, height: 40, top: 0, right: width, bottom: 40, left: 0, toJSON: () => ({}) } as DOMRect
      })
      window.dispatchEvent(new Event('resize'))
      await nextTick()
      await nextTick()
      await wrapper.get('.sapMOTBOverflowButton').trigger('click')
      await flushPromises()
      const ids = [...document.querySelectorAll('.sapMOTAPopover .sapMPopoverScroll > [id^="order-"]')].map(element => element.id)
      expect(ids).toEqual(htmlTag === 'Footer' ? ['order-c', 'order-b', 'order-a'] : ['order-a', 'order-b', 'order-c'])
      vi.restoreAllMocks()
      wrapper.unmount()
    }
  })
})

describe('ui5OverflowToolbar fragment content', () => {
  it('treats the controls of a v-for, a template v-if and a forwarded slot as individual toolbar items', () => {
    const wrapper = mount({
      components: { Ui5OverflowToolbar, Ui5Button },
      data: () => ({ list: ['a', 'b'] }),
      template: '<Ui5OverflowToolbar><Ui5Button text="direct" /><template v-for="x in list" :key="x"><Ui5Button :text="x" /></template><template v-if="true"><Ui5Button text="conditional" /></template></Ui5OverflowToolbar>',
    })
    const buttons = wrapper.findAll('.sapMOTB > button.sapMBtn').filter(button => !button.classes().includes('sapMTBHiddenElement'))
    expect(buttons.map(button => button.text())).toEqual(['direct', 'a', 'b', 'conditional'])
    expect(buttons.every(button => button.classes().includes('sapMBarChild'))).toBe(true)
    expect(buttons.map(button => button.attributes('data-sapm-overflow-index'))).toEqual(['0', '1', '2', '3'])
  })
})
