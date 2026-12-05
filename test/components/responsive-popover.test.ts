import type { Ui5ResponsivePopoverPublicApi } from '../../packages/ui5-vue/src/ui5ResponsivePopover'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import Ui5Bar from '../../packages/ui5-vue/src/Ui5Bar.vue'
import Ui5Button from '../../packages/ui5-vue/src/Ui5Button.vue'
import Ui5NavContainer from '../../packages/ui5-vue/src/Ui5NavContainer.vue'
import Ui5Page from '../../packages/ui5-vue/src/Ui5Page.vue'
import Ui5Popover from '../../packages/ui5-vue/src/Ui5Popover.vue'
import Ui5ResponsivePopover from '../../packages/ui5-vue/src/Ui5ResponsivePopover.vue'

describe('responsive popover', () => {
  let restoreMatchMedia: (() => void) | undefined

  afterEach(() => {
    vi.restoreAllMocks()
    restoreMatchMedia?.()
    restoreMatchMedia = undefined
    document.body.querySelectorAll('.sapMPopover.sapMPopup-CTX, .sapMDialog, .sapMDialogBlockLayer').forEach(element => element.remove())
  })

  function setPhoneMode(initial: boolean) {
    let matches = initial
    const listeners = new Set<(event: MediaQueryListEvent) => void>()
    const matchMedia = (query: string) => ({
      media: query,
      get matches() { return matches },
      addEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => listeners.add(listener),
      removeEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => listeners.delete(listener),
    }) as unknown as MediaQueryList
    const descriptor = Object.getOwnPropertyDescriptor(window, 'matchMedia')
    Object.defineProperty(window, 'matchMedia', { configurable: true, value: matchMedia })
    restoreMatchMedia = () => descriptor
      ? Object.defineProperty(window, 'matchMedia', descriptor)
      : Reflect.deleteProperty(window, 'matchMedia')
    return (value: boolean) => {
      matches = value
      for (const listener of listeners)
        listener({ matches, media: '(max-width: 599px)' } as MediaQueryListEvent)
    }
  }

  it('keeps the desktop popover mounted when the viewport becomes narrow', async () => {
    const setPhone = setPhoneMode(false)
    const wrapper = mount(Ui5ResponsivePopover, { attachTo: document.body, props: { open: true, title: 'Details' } })
    await wrapper.vm.$nextTick()
    expect(document.body.querySelector('.sapMPopover.sapMPopup-CTX')).not.toBeNull()
    expect((wrapper.vm as unknown as { isPhone: () => boolean }).isPhone()).toBe(false)

    setPhone(true)
    await wrapper.vm.$nextTick()
    expect(document.body.querySelector('.sapMPopover.sapMPopup-CTX')).not.toBeNull()
    expect(document.body.querySelector('.sapMDialogStretched')).toBeNull()
    expect((wrapper.vm as unknown as { isPhone: () => boolean }).isPhone()).toBe(false)
    wrapper.unmount()
  })

  it('supports openBy and closes from its phone header button', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (Linux; Android 15; Pixel 9) Mobile')
    setPhoneMode(false)
    const trigger = document.createElement('button')
    document.body.append(trigger)
    const wrapper = mount(Ui5ResponsivePopover, { attachTo: document.body, props: { title: 'Quick action', showCloseButton: true } })

    ;(wrapper.vm as unknown as { openBy: (target: HTMLElement) => void }).openBy(trigger)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:open')?.[0]).toEqual([true])
    expect(document.body.querySelector('.sapMDialogStretched')).not.toBeNull()
    document.body.querySelector<HTMLElement>('[aria-label="Close"]')!.click()
    await nextTick()
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false])
    wrapper.unmount()
    trigger.remove()
  })
  it('applies the footer IBar context and sapMTBNoBorders to the footer toolbar like PopoverRenderer', async () => {
    setPhoneMode(false)
    const wrapper = mount(Ui5ResponsivePopover, { attachTo: document.body, props: { open: true, title: 'Details' }, slots: { endButton: '<button type="button">Open</button>' } })
    await wrapper.vm.$nextTick()
    const toolbar = document.body.querySelector('.sapMPopover .sapMPopoverFooter .sapMIBar')!
    expect([...toolbar.classList]).toEqual(expect.arrayContaining(['sapMIBar-CTX', 'sapMFooter-CTX', 'sapContrast', 'sapContrastPlus', 'sapMTBNoBorders']))
    wrapper.unmount()
  })

  it('keeps declared properties, imperative setters and the desktop popup synchronized', async () => {
    const wrapper = mount(Ui5ResponsivePopover, { attachTo: document.body, props: { id: 'adapter', open: true, placement: 'Bottom', title: 'Initial', contentWidth: '18rem' } })
    const api = wrapper.vm as unknown as Ui5ResponsivePopoverPublicApi
    try {
      await flushPromises()
      expect(api.getPlacement()).toBe('Bottom')
      expect(api.getTitle()).toBe('Initial')
      expect(api.getContentWidth()).toBe('18rem')
      expect(api.setTitle('Changed').setPlacement('Top').setContentWidth('24rem').getId()).toBe('adapter')
      await flushPromises()
      const inner = wrapper.getComponent(Ui5Popover)
      expect(inner.props('title')).toBe('Changed')
      expect(inner.props('placement')).toBe('Top')
      expect(inner.props('contentWidth')).toBe('24rem')
      expect(api.getDomRef()?.id).toBe('adapter-popover')
      expect(api.getDomRef()?.classList.contains('sapMResponsivePopover')).toBe(true)
      expect(wrapper.emitted('update:title')).toEqual([['Changed']])
      await wrapper.setProps({ title: 'From parent', placement: 'Left' })
      expect(api.getTitle()).toBe('From parent')
      expect(api.getPlacement()).toBe('Left')
      api.addStyleClass('consumer-class')
      api.setBusyIndicatorDelay(0).setBusy(true)
      await flushPromises()
      expect(api.getDomRef()?.classList.contains('consumer-class')).toBe(true)
      expect(inner.props('busy')).toBe(true)
      api.removeStyleClass('consumer-class')
      await flushPromises()
      expect(api.hasStyleClass('consumer-class')).toBe(false)
    }
    finally { wrapper.unmount() }
  })

  it('dispatches wrapper lifecycle events to attached listeners and Vue with the original opener', async () => {
    const wrapper = mount(Ui5ResponsivePopover, { attachTo: document.body })
    const api = wrapper.vm as unknown as Ui5ResponsivePopoverPublicApi
    const anchor = document.createElement('button')
    document.body.append(anchor)
    const opener = { getDomRef: () => anchor }
    const before = vi.fn()
    const afterClose = vi.fn()
    try {
      api.attachBeforeOpen(before).attachAfterClose(afterClose)
      api.openBy(opener)
      await flushPromises()
      expect(before).toHaveBeenCalledOnce()
      const event = before.mock.calls[0]![0]
      expect(event.getSource().getId()).toBe(api.getId())
      expect(event.getParameter('openBy')).toBe(opener)
      expect(wrapper.emitted('beforeOpen')?.[0]?.[0]).toBe(event)
      api.close()
      await flushPromises()
      expect(afterClose).toHaveBeenCalledOnce()
      expect(afterClose.mock.calls[0]![0].getSource().getId()).toBe(api.getId())
      api.detachBeforeOpen(before)
      api.openBy(anchor)
      await flushPromises()
      expect(before).toHaveBeenCalledOnce()
    }
    finally {
      wrapper.unmount()
      anchor.remove()
    }
  })

  it('renders content and footer/header aggregations changed through the public API', async () => {
    const wrapper = mount(Ui5ResponsivePopover, { attachTo: document.body, props: { id: 'aggregations', open: true }, slots: { default: () => h('p', 'Original') } })
    const api = wrapper.vm as unknown as Ui5ResponsivePopoverPublicApi
    try {
      const content = h('p', { id: 'added-content' }, 'Added')
      api.addContent(content).setCustomHeader(h(Ui5Bar, {}, { middle: () => 'Custom header' })).setBeginButton(h(Ui5Button, { text: 'Confirm' }))
      api.setInitialFocus('added-content')
      await flushPromises()
      expect(api.getContent()).toHaveLength(2)
      expect(api.getInitialFocus()).toBe('added-content')
      expect(api.getDomRef()?.textContent).toContain('Custom header')
      expect(api.getDomRef()?.textContent).toContain('Added')
      expect(api.getDomRef()?.querySelector('#aggregations-footer')?.textContent).toContain('Confirm')
      expect(api.removeContent('added-content')).toBe(content)
      api.destroyCustomHeader().destroyBeginButton()
      await flushPromises()
      expect(api.getDomRef()?.querySelector('#added-content')).toBeNull()
      expect(api.removeAllContent()).toHaveLength(1)
      await flushPromises()
      expect(api.getDomRef()?.textContent).not.toContain('Original')
    }
    finally { wrapper.unmount() }
  })

  it('provides the phone close button with an empty title and re-sources its close origin', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (Linux; Android 15; Pixel 9) Mobile')
    const wrapper = mount(Ui5ResponsivePopover, { attachTo: document.body, props: { id: 'untitled-phone', open: true } })
    const api = wrapper.vm as unknown as Ui5ResponsivePopoverPublicApi
    const afterClose = vi.fn()
    try {
      api.attachAfterClose(afterClose)
      await flushPromises()
      expect(api.getDomRef()?.id).toBe('untitled-phone-dialog')
      document.getElementById('untitled-phone-closeButton')!.click()
      await flushPromises()
      expect(api.isOpen()).toBe(false)
      expect(afterClose.mock.calls[0]![0].getParameter('origin').getId()).toBe('untitled-phone-closeButton')
    }
    finally { wrapper.unmount() }
  })

  it('adds phone close to a custom Bar without discarding its existing actions or footer', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (Linux; Android 15; Pixel 9) Mobile')
    const wrapper = mount(Ui5ResponsivePopover, {
      attachTo: document.body,
      props: { id: 'custom-phone', open: true },
      slots: {
        customHeader: () => h(Ui5Bar, {}, { middle: () => 'Custom title', right: () => h(Ui5Button, { text: 'Existing' }) }),
        footer: () => h('div', { id: 'phone-footer' }, 'Footer'),
      },
    })
    try {
      await flushPromises()
      const root = (wrapper.vm as unknown as Ui5ResponsivePopoverPublicApi).getDomRef()!
      expect(root.textContent).toContain('Custom title')
      expect(root.textContent).toContain('Existing')
      expect(root.querySelectorAll('#custom-phone-closeButton')).toHaveLength(1)
      expect(root.querySelector('#phone-footer')?.textContent).toBe('Footer')
    }
    finally { wrapper.unmount() }
  })

  it('moves phone close to the active Page header inside a sole NavContainer', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (Linux; Android 15; Pixel 9) Mobile')
    const wrapper = mount(Ui5ResponsivePopover, {
      attachTo: document.body,
      props: { id: 'nav-phone', open: true, showHeader: false },
      slots: { default: () => h(Ui5NavContainer, { id: 'inner-navigation', pages: [{ id: 'first' }, { id: 'second' }] }, {
        page: ({ page }: { page: { id: string } }) => h(Ui5Page, { id: page.id, title: page.id }),
      }) },
    })
    try {
      await flushPromises()
      expect(document.querySelectorAll('#nav-phone-closeButton')).toHaveLength(1)
      expect(document.querySelector('#first .sapMPageHeader #nav-phone-closeButton')).not.toBeNull()
      wrapper.getComponent(Ui5NavContainer).vm.to('second')
      await flushPromises()
      expect(document.querySelectorAll('#nav-phone-closeButton')).toHaveLength(1)
      expect(document.querySelector('#second .sapMPageHeader #nav-phone-closeButton')).not.toBeNull()
      document.getElementById('nav-phone-closeButton')!.click()
      await flushPromises()
      expect((wrapper.vm as unknown as Ui5ResponsivePopoverPublicApi).isOpen()).toBe(false)
    }
    finally { wrapper.unmount() }
  })
})
