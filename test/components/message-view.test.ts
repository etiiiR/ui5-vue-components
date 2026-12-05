import type { Ui5MessageViewEvent, Ui5MessageViewItem, Ui5MessageViewPublicApi } from '../../packages/ui5-vue/src/ui5MessageView'
import { createJsonModel } from '@ui5-vue/core/models/jsonModel'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import Ui5Button from '../../packages/ui5-vue/src/Ui5Button.vue'
import Ui5Link from '../../packages/ui5-vue/src/Ui5Link.vue'
import Ui5MessageView from '../../packages/ui5-vue/src/Ui5MessageView.vue'

describe('sap.m.MessageView', () => {
  afterEach(() => vi.useRealTimers())
  it('exposes the MessageView API contract and mutable aggregation properties', async () => {
    const wrapper = mount(Ui5MessageView, { props: { items: [{ id: 'first', title: 'First' }] } })
    const api = wrapper.vm as unknown as Ui5MessageViewPublicApi
    const second = { id: 'second', title: 'Second' }

    expect(api.getMetadata().getName()).toBe('sap.m.MessageView')
    expect(api.getMetadata().isA('sap.ui.core.Control')).toBe(true)
    expect(api.getMetadata().getAllPublicMethods().filter(method => typeof (api as unknown as Record<string, unknown>)[method] !== 'function')).toEqual([])
    expect(api.getMetadata().getProperty('visible')).toMatchObject({ type: 'boolean', defaultValue: true })
    expect(api.getMetadata().getAggregation('items')).toMatchObject({ type: 'sap.m.MessageItem', multiple: true })
    expect(api.getMetadata().getEvent('afterOpen')).toMatchObject({ deprecated: true })
    expect(api.isPropertyInitial('groupItems')).toBe(true)
    api.setGroupItems(false)
    expect(api.isPropertyInitial('groupItems')).toBe(false)
    api.resetProperty('groupItems')
    expect(api.isPropertyInitial('groupItems')).toBe(true)
    expect(api.getItems()).toHaveLength(1)
    expect(api.indexOfItem(api.getItems()[0]!)).toBe(0)
    const cloned = api.clone('-copy')
    expect(cloned.type).toMatchObject({ __name: 'Ui5MessageView' })
    expect(cloned.props).toMatchObject({ id: `${api.getId()}-copy`, items: [{ id: 'first-copy', title: 'First' }] })
    api.insertItem(second, 0)
    expect(api.getItems().map(item => item.id)).toEqual(['second', 'first'])
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('.sapMMsgViewItem')).toHaveLength(2)
    expect(api.removeItem(0)).toEqual(second)
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('.sapMMsgViewItem')).toHaveLength(1)
    api.setGroupItems(true).setShowDetailsPageHeader(false)
    expect(api.getGroupItems()).toBe(true)
    expect(api.getShowDetailsPageHeader()).toBe(false)
    api.setItems([second])
    expect(api.getItems()).toEqual([second])
    expect(wrapper.emitted('update:items')?.at(-1)).toEqual([[second]])
    expect(api.destroyItems().getItems()).toEqual([])
    wrapper.unmount()
  })

  it('fires MessageView events through its exposed API', () => {
    const item: Ui5MessageViewItem = { id: 'event', title: 'Event item' }
    const wrapper = mount(Ui5MessageView)
    const api = wrapper.vm as unknown as Ui5MessageViewPublicApi
    const once = vi.fn()
    const validationError = vi.fn()
    const modelContextChange = vi.fn()
    api.attachEventOnce('itemSelect', once)
    api.attachValidationError(validationError)
    api.attachModelContextChange(modelContextChange)

    api.fireItemSelect({ item, messageTypeFilter: 'error' })
    api.fireListSelect({ messageTypeFilter: 'warning' })
    api.fireActiveTitlePress({ item })
    api.fireLongtextLoaded().fireUrlValidated().fireOnClose()
    api.fireValidationError({ property: 'groupItems' })
    api.setModel({})

    expect((wrapper.emitted('itemSelect')?.[0]?.[0] as unknown as Ui5MessageViewEvent | undefined)?.parameters).toEqual({ item, messageTypeFilter: 'error' })
    expect((wrapper.emitted('listSelect')?.[0]?.[0] as unknown as Ui5MessageViewEvent | undefined)?.parameters).toEqual({ messageTypeFilter: 'warning' })
    expect((wrapper.emitted('activeTitlePress')?.[0]?.[0] as unknown as Ui5MessageViewEvent | undefined)?.parameters).toEqual({ item })
    expect(wrapper.emitted('longtextLoaded')).toHaveLength(1)
    expect(wrapper.emitted('urlValidated')).toHaveLength(1)
    expect(wrapper.emitted('onClose')).toHaveLength(1)
    expect(once).toHaveBeenCalledOnce()
    expect(validationError).toHaveBeenCalledOnce()
    expect(modelContextChange).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('exposes inherited Control and Element APIs on the MessageView ref', async () => {
    const wrapper = mount(Ui5MessageView)
    const api = wrapper.vm as unknown as Ui5MessageViewPublicApi
    const listener = vi.fn()
    const browserListener = vi.fn()
    const layoutData = { marker: 'layout' }
    const dependent = { destroy: vi.fn() }

    expect(api.getVisible()).toBe(true)
    api.addStyleClass('custom-view').setBusy(true).setFieldGroupIds(['form'])
    api.attachBrowserEvent('customping', browserListener)
    wrapper.get('.sapMMsgView').element.dispatchEvent(new Event('customping'))
    expect(browserListener).toHaveBeenCalledOnce()
    expect(api.hasStyleClass('custom-view')).toBe(true)
    expect(api.isBusy()).toBe(true)
    expect(api.checkFieldGroupIds('form')).toBe(true)
    api.setLayoutData(layoutData).addDependent(dependent)
    expect(api.getAggregation('layoutData')).toBe(layoutData)
    expect(api.getDependents()).toEqual([dependent])
    api.data('custom:key', { retained: true }, true)
    api.data('domFlag', 'ready', true)
    api.data('notString', 1, true)
    await wrapper.vm.$nextTick()
    expect(api.data('custom:key')).toEqual({ retained: true })
    expect(wrapper.get('.sapMMsgView').attributes('data-domflag')).toBe('ready')
    expect(wrapper.get('.sapMMsgView').attributes('data-notString')).toBeUndefined()
    api.data('domFlag', null)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.sapMMsgView').attributes('data-domflag')).toBeUndefined()
    api.attachValidateFieldGroup(listener)
    api.triggerValidateFieldGroup(['form'])
    expect(listener).toHaveBeenCalledOnce()
    expect((wrapper.emitted('validateFieldGroup')?.[0]?.[0] as unknown as Ui5MessageViewEvent | undefined)?.parameters).toEqual({ fieldGroupIds: ['form'] })
    api.setVisible(false)
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()).toBeNull()
    api.setVisible(true)
    await wrapper.vm.$nextTick()
    wrapper.get('.sapMMsgView').element.dispatchEvent(new Event('customping'))
    expect(browserListener).toHaveBeenCalledTimes(2)
    api.detachBrowserEvent('customping', browserListener)
    wrapper.unmount()
    expect(dependent.destroy).toHaveBeenCalledOnce()
  })

  it('opens the details page for a single item with details', () => {
    const item: Ui5MessageViewItem = { id: 'single', title: 'One issue', description: 'Details are available.' }
    const wrapper = mount(Ui5MessageView, { props: { items: [item] } })
    const api = wrapper.vm as unknown as Ui5MessageViewPublicApi

    expect(api.getSelectedItem()).toMatchObject(item)
    expect(wrapper.get('.sapMMsgViewDetails').text()).toContain('Details are available.')
    expect(wrapper.find('.sapMMsgViewFilter').exists()).toBe(false)
  })

  it('maps MessageItem type None to information in filters and display', async () => {
    const wrapper = mount(Ui5MessageView, { props: { items: [{ id: 'none', type: 'None', title: 'No explicit type' }] } })
    const api = wrapper.vm as unknown as Ui5MessageViewPublicApi

    expect(wrapper.get('.sapMMsgViewItem').classes()).toContain('sapMMsgViewItemInformation')
    api.setMessageTypeFilter('information')
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.sapMMsgViewItem').text()).toContain('No explicit type')
    expect(wrapper.find('.sapMMsgViewFilter').exists()).toBe(false)
    wrapper.unmount()
  })

  it('keeps managed MessageItem instances in the aggregation and synchronizes their properties', async () => {
    const wrapper = mount(Ui5MessageView)
    const api = wrapper.vm as unknown as Ui5MessageViewPublicApi
    let parent: unknown = null
    let updateProperties: (() => void) | undefined
    let title = 'Managed item'
    const destroy = vi.fn()
    const item = {
      getId: () => 'managed-item',
      getMetadata: () => ({ getName: () => 'sap.m.MessageItem' }),
      getParent: () => parent,
      setParent: (value: unknown) => { parent = value },
      getType: () => 'Information',
      getTitle: () => title,
      getSubtitle: () => null,
      getDescription: () => '',
      getMarkupDescription: () => false,
      getLongtextUrl: () => null,
      getCounter: () => null,
      getGroupName: () => '',
      getActiveTitle: () => false,
      getLink: () => null,
      _updateProperties: (callback: () => void) => { updateProperties = callback },
      setProperty: (_name: string, value: string) => {
        updateProperties?.()
        title = value
      },
      destroy,
    } as unknown as Ui5MessageViewItem

    api.addItem(item)
    await wrapper.vm.$nextTick()
    expect(api.getItems()[0]).toBe(item)
    expect(api.getAggregation('items')).toEqual([item])
    expect((parent as Ui5MessageViewPublicApi).getId()).toBe(api.getId())
    expect(wrapper.get('.sapMSLITitle, .sapMSLITitleOnly').text()).toBe('Managed item')

    item.setProperty?.('title', 'Updated title')
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(api.getItems()[0]).toBe(item)
    expect(wrapper.get('.sapMSLITitle, .sapMSLITitleOnly').text()).toBe('Updated title')

    expect(api.removeItem(item)).toBe(item)
    expect(parent).toBeNull()
    api.addItem(item)
    api.destroyItems()
    expect(destroy).toHaveBeenCalledOnce()
    expect(parent).toBeNull()
    wrapper.unmount()
  })

  it('opens initial details for a managed MessageItem instance', async () => {
    let parent: unknown = null
    const item = {
      getId: () => 'initial-managed-item',
      getMetadata: () => ({ getName: () => 'sap.m.MessageItem' }),
      getParent: () => parent,
      setParent: (value: unknown) => { parent = value },
      getType: () => 'Error',
      getTitle: () => 'Managed details',
      getDescription: () => 'Initial details body',
      getMarkupDescription: () => false,
      getLongtextUrl: () => null,
      _updateProperties: () => undefined,
    } as unknown as Ui5MessageViewItem
    const wrapper = mount(Ui5MessageView, { props: { items: [item] } })
    const api = wrapper.vm as unknown as Ui5MessageViewPublicApi
    await wrapper.vm.$nextTick()

    expect(api.getItems()[0]).toBe(item)
    expect(api.getSelectedItem()).toBe(item)
    expect(wrapper.get('.sapMMsgViewDetails').text()).toContain('Initial details body')
    wrapper.unmount()
  })

  it('reactively binds MessageView properties and items to a JSON model', async () => {
    const model = createJsonModel({
      Settings: { grouped: true },
      Messages: [{ title: 'First bound message', type: 'Error' }],
    })
    const wrapper = mount(Ui5MessageView)
    const api = wrapper.vm as unknown as Ui5MessageViewPublicApi
    api.setModel(model)
    api.bindObject('/Settings')
    api.bindProperty('groupItems', 'grouped')
    expect(api.getBinding('groupItems')).toBeDefined()
    expect(api.getGroupItems()).toBe(true)

    model.setProperty('/Settings/grouped', false)
    await wrapper.vm.$nextTick()
    expect(api.getGroupItems()).toBe(false)

    api.bindItems({
      path: '/Messages',
      factory: (id: string, context: unknown) => ({
        id,
        ...(context as { getObject: () => Record<string, unknown> }).getObject(),
      }),
    })
    expect(api.getItems().map(item => item.title)).toEqual(['First bound message'])
    model.setProperty('/Messages/0/title', 'Updated bound message')
    await wrapper.vm.$nextTick()
    expect(api.getItems().map(item => item.title)).toEqual(['Updated bound message'])
    expect(wrapper.get('.sapMSLITitle, .sapMSLITitleOnly').text()).toBe('Updated bound message')

    api.unbindItems()
    expect(api.getItems()).toEqual([])
    api.unbindProperty('groupItems')
    expect(api.getGroupItems()).toBe(false)
    wrapper.unmount()
  })

  it('loads a single message long text before removing its busy state', async () => {
    const item: Ui5MessageViewItem = { id: 'remote', title: 'Remote issue', longtextUrl: '/message/remote' }
    let resolveDescription!: () => void
    const wrapper = mount(Ui5MessageView, {
      props: {
        items: [item],
        asyncDescriptionHandler: ({ item: message, promise }) => {
          resolveDescription = () => {
            message.description = 'Loaded long text'
            promise.resolve()
          }
        },
      },
    })

    await wrapper.vm.$nextTick()
    expect(wrapper.get('.sapMMsgViewDescriptionBusy').attributes('role')).toBe('status')
    resolveDescription()
    await flushPromises()

    expect(wrapper.get('.sapMMsgViewDescriptionText').text()).toBe('Loaded long text')
    expect(wrapper.find('.sapMMsgViewDescriptionBusy').exists()).toBe(false)
    expect(wrapper.emitted('longtextLoaded')).toHaveLength(1)
  })

  it('keeps markup links disabled until the async URL handler allows them', async () => {
    let resolveValidation!: (result: { allowed: boolean, id: string | number }) => void
    const wrapper = mount(Ui5MessageView, {
      props: {
        items: [{ id: 'link', title: 'Link', description: '<a href="https://example.test/path">Open source</a>', markupDescription: true }],
        asyncURLHandler: ({ url, id, promise }) => {
          expect(url).toBe('https://example.test/path')
          expect(typeof id).toBe('number')
          resolveValidation = promise.resolve
        },
      },
    })

    await new Promise(resolve => setTimeout(resolve, 0))
    const link = wrapper.get('.sapMMsgViewMarkupDescription a')
    expect(link.classes()).toEqual(expect.arrayContaining(['sapMMsgViewItemDisabledLink', 'sapMMsgViewItemPendingLink', 'sapMLnk']))
    const click = new MouseEvent('click', { bubbles: true, cancelable: true })
    link.element.dispatchEvent(click)
    expect(click.defaultPrevented).toBe(true)

    resolveValidation({ allowed: true, id: 1 })
    await flushPromises()
    expect(link.classes()).not.toContain('sapMMsgViewItemPendingLink')
    expect(link.classes()).not.toContain('sapMMsgViewItemDisabledLink')
    expect(wrapper.emitted('urlValidated')).toHaveLength(1)
  })

  it('keeps URLs denied by the handler disabled', async () => {
    const wrapper = mount(Ui5MessageView, {
      props: {
        items: [{ id: 'link', title: 'Link', description: '<a href="https://example.test">Open source</a>', markupDescription: true }],
        asyncURLHandler: ({ promise }) => promise.resolve({ allowed: false, id: 1 }),
      },
    })

    await new Promise(resolve => setTimeout(resolve, 0))
    await flushPromises()
    const link = wrapper.get('.sapMMsgViewMarkupDescription a')
    expect(link.classes()).toContain('sapMMsgViewItemDisabledLink')
    expect(link.classes()).not.toContain('sapMMsgViewItemPendingLink')
    const click = new MouseEvent('click', { bubbles: true, cancelable: true })
    link.element.dispatchEvent(click)
    expect(click.defaultPrevented).toBe(true)
  })
  it('preserves classes and styles and keeps the localized region label on both pages', async () => {
    const previous = document.documentElement.lang
    document.documentElement.lang = 'de'
    const wrapper = mount(Ui5MessageView, { props: { items: [{ id: 'a', title: 'An issue', description: 'Details' }] }, attrs: { class: 'custom-message-view !p-8', style: { height: '360px' } } })
    const api = wrapper.vm as unknown as Ui5MessageViewPublicApi
    await flushPromises()
    expect(wrapper.get('.sapMMsgView').attributes('aria-label')).toBe('Nachrichten')
    expect(wrapper.get('.sapMMsgView').classes()).toContain('custom-message-view')
    expect(wrapper.get('.sapMMsgView').attributes('style')).toContain('height: 360px')
    expect(wrapper.get('.sapMMsgViewBackBtn').attributes('aria-labelledby')).toBe(`${api.getId()}-BackBtnDetDescr`)
    api.navigateBack()
    await flushPromises()
    expect(wrapper.get('.sapMMsgView').attributes('aria-label')).toBe('Nachrichten')
    wrapper.unmount()
    document.documentElement.lang = previous
  })
  it('auto-navigates only when the message count changes to one', async () => {
    const first = { id: 'one', type: 'Error' as const, title: 'First', description: 'First details' }
    const second = { id: 'two', type: 'Warning' as const, title: 'Second', description: 'Second details' }
    const wrapper = mount(Ui5MessageView, { props: { items: [first, second] } })
    const api = wrapper.vm as unknown as Ui5MessageViewPublicApi
    await wrapper.setProps({ items: [first] })
    expect(wrapper.find('.sapMMsgViewDetails').exists()).toBe(true)
    expect((wrapper.emitted('itemSelect')?.at(-1)?.[0] as Ui5MessageViewEvent).getParameters()).toMatchObject({ item: first, messageTypeFilter: '' })
    api.navigateBack()
    await wrapper.setProps({ items: [{ ...first, title: 'Updated' }] })
    expect(wrapper.find('.sapMMsgViewDetails').exists()).toBe(false)
    await wrapper.setProps({ items: [] })
    expect(wrapper.find('.sapMMsgViewDetails').exists()).toBe(false)
    wrapper.unmount()
  })
  it('restores row focus after navigating back and uses native filter event values', async () => {
    const wrapper = mount(Ui5MessageView, { attachTo: document.body, props: { items: [
      { id: 'e', type: 'Error', title: 'Error', description: 'Details' },
      { id: 'w', type: 'Warning', title: 'Warning', description: 'Details' },
    ] } })
    const api = wrapper.vm as unknown as Ui5MessageViewPublicApi
    await flushPromises()
    expect(document.activeElement?.id).toBe(`${api.getId()}-all`)
    await wrapper.get('.sapMMsgViewBtnWarning').trigger('click')
    await wrapper.get('.sapMMsgViewItem .sapMLIBImgNav').trigger('click')
    await flushPromises()
    await vi.waitFor(() => expect(document.activeElement?.classList.contains('sapMMsgViewBackBtn')).toBe(true))
    expect(wrapper.get('[aria-live="assertive"]').text()).toContain('Warning Warning Additional information')
    await wrapper.get('.sapMMsgViewBackBtn').trigger('click')
    await flushPromises()
    await vi.waitFor(() => expect(document.activeElement?.id).toBe(`${api.getId()}-w-row`))
    await wrapper.get('.sapMMsgViewBtnAll').trigger('click')
    expect((wrapper.emitted('listSelect')?.at(-1)?.[0] as Ui5MessageViewEvent).getParameter('messageTypeFilter')).toBe('')
    wrapper.unmount()
  })
  it('keeps active-title activation separate from details navigation', async () => {
    const first = { id: 'active', title: 'Open product', activeTitle: true, description: 'Product details' }
    const wrapper = mount(Ui5MessageView, { props: { items: [first, { id: 'other', title: 'Other' }] } })
    await wrapper.get('.sapMMsgViewItemTitle').trigger('click')
    expect((wrapper.emitted('activeTitlePress')?.[0]?.[0] as Ui5MessageViewEvent).getParameter('item')).toBe(first)
    expect(wrapper.find('.sapMMsgViewDetails').exists()).toBe(false)
    await wrapper.get('.sapMMsgViewItem .sapMLIBImgNav').trigger('click')
    await vi.waitFor(() => expect(wrapper.find('.sapMMsgViewDetails').exists()).toBe(true))
    wrapper.unmount()
  })

  it('shows the delayed busy overlay and renders async long text as sanitized markup', async () => {
    vi.useFakeTimers()
    let complete!: () => void
    const wrapper = mount(Ui5MessageView, { attachTo: document.body, props: {
      items: [{ id: 'remote-html', title: 'Remote', longtextUrl: '/remote' }],
      asyncDescriptionHandler: ({ item, promise }) => {
        complete = () => {
          item.description = '<p>Loaded <strong>details</strong></p><script>bad()</script>'
          promise.resolve()
        }
      },
    } })
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMMsgViewTitleText').exists()).toBe(false)
    expect(wrapper.find('.sapMMsgViewDescriptionBusyIndicator').exists()).toBe(false)
    await vi.advanceTimersByTimeAsync(1000)
    expect(wrapper.get('.sapMMsgViewDescriptionBusyIndicator').attributes('role')).toBe('progressbar')
    expect(document.activeElement?.classList.contains('sapMMsgViewDescriptionBusyIndicator')).toBe(true)
    complete()
    await vi.runAllTimersAsync()
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.sapMMsgViewMarkupDescription strong').text()).toBe('details')
    expect(wrapper.find('.sapMMsgViewMarkupDescription script').exists()).toBe(false)
    expect(wrapper.find('.sapMMsgViewDescriptionBusyIndicator').exists()).toBe(false)
    wrapper.unmount()
  })
  it('resets a hidden severity filter when refreshed messages have only one type', async () => {
    const wrapper = mount(Ui5MessageView, { props: { items: [{ id: 'e', type: 'Error', title: 'Error' }, { id: 'w', type: 'Warning', title: 'Warning' }] } })
    const api = wrapper.vm as unknown as Ui5MessageViewPublicApi
    api.setMessageTypeFilter('error')
    await wrapper.setProps({ items: [{ id: 'w1', type: 'Warning', title: 'Warning 1' }, { id: 'w2', type: 'Warning', title: 'Warning 2' }] })
    expect(api.getMessageTypeFilter()).toBe('all')
    expect(wrapper.findAll('.sapMMsgViewItem')).toHaveLength(2)
    wrapper.unmount()
  })
  it('renders Vue header-button and description-link aggregations with their own press events', async () => {
    const headerPress = vi.fn()
    const linkPress = vi.fn()
    const item = { id: 'link', title: 'Issue', description: 'Details', link: h(Ui5Link, { text: 'Documentation', href: '#docs', onPress: linkPress }) }
    const wrapper = mount(Ui5MessageView, { props: { items: [item] } })
    const api = wrapper.vm as unknown as Ui5MessageViewPublicApi
    await wrapper.get('.sapMMsgViewDescriptionLink').trigger('click')
    expect(linkPress).toHaveBeenCalledOnce()
    expect(wrapper.emitted('activeTitlePress')).toBeUndefined()
    api.navigateBack()
    api.setHeaderButton(h(Ui5Button, { text: 'Clear messages', onPress: headerPress }))
    await flushPromises()
    await wrapper.get('.sapMMsgViewFilter button').trigger('click')
    expect(headerPress).toHaveBeenCalledOnce()
    expect(wrapper.get('.sapMMsgViewFilter').text()).toContain('Clear messages')
    api.destroyHeaderButton()
    await flushPromises()
    expect(wrapper.find('.sapMMsgViewFilter').exists()).toBe(false)
    wrapper.unmount()
  })
  it('uses the default native long-text callback and allows explicitly disabling it', async () => {
    const fetcher = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('<p>Default description</p>'))
    const wrapper = mount(Ui5MessageView, { props: { items: [{ id: 'default-remote', title: 'Remote', longtextUrl: '/longtext' }] } })
    await flushPromises()
    expect(fetcher).toHaveBeenCalledWith('/longtext')
    expect(wrapper.get('.sapMMsgViewMarkupDescription').text()).toBe('Default description')
    wrapper.unmount()
    fetcher.mockClear()
    const disabled = mount(Ui5MessageView, { props: { asyncDescriptionHandler: null, items: [{ id: 'disabled-remote', title: 'Remote', longtextUrl: '/disabled', description: 'Existing description' }] } })
    await flushPromises()
    expect(fetcher).not.toHaveBeenCalled()
    expect(disabled.get('.sapMMsgViewDescription').text()).toBe('Existing description')
    disabled.unmount()
    fetcher.mockRestore()
  })
  it('blocks interactions without displaying a busy spinner', async () => {
    const wrapper = mount(Ui5MessageView, { props: { blocked: true, items: [{ id: 'blocked', title: 'Blocked' }] } })
    expect(wrapper.find('.sapUiBlockLayerOnly').exists()).toBe(true)
    expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(false)
    await wrapper.get('.sapMMsgViewItem').trigger('click')
    expect(wrapper.emitted('itemSelect')).toBeUndefined()
    const api = wrapper.vm as unknown as Ui5MessageViewPublicApi
    api.setBlocked(false)
    await flushPromises()
    expect(wrapper.find('.sapUiBlockLayerOnly').exists()).toBe(false)
    wrapper.unmount()
  })
  it('preserves a pending native busy delay and does not steal focus after leaving the busy section', async () => {
    vi.useFakeTimers()
    const outside = document.createElement('button')
    document.body.append(outside)
    const wrapper = mount(Ui5MessageView, { attachTo: document.body })
    const api = wrapper.vm as unknown as Ui5MessageViewPublicApi
    api.setBusy(false).setBlocked(false)
    expect(api.isPropertyInitial('busy')).toBe(true)
    expect(api.isPropertyInitial('blocked')).toBe(true)
    api.setBusy(true).setBusyIndicatorDelay(0)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(false)
    await vi.advanceTimersByTimeAsync(1000)
    expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(true)
    outside.focus()
    api.setBusy(false)
    await wrapper.vm.$nextTick()
    expect(document.activeElement).toBe(outside)
    wrapper.unmount()
    outside.remove()
  })
})
