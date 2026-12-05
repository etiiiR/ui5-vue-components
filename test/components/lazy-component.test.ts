import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref, watch } from 'vue'
import { useUi5LazyComponent } from '../../packages/ui5-vue/src/useUi5LazyComponent'

/** A popup that, like the SAP dialogs, prepares its content when `open` changes from false to true. */
const Popup = defineComponent({
  props: { open: { type: Boolean, default: false } },
  emits: ['update:open'],
  setup(props, { emit, expose }) {
    const prepared = ref(0)
    watch(() => props.open, (value) => {
      if (value)
        prepared.value++
    })
    expose({ close: () => emit('update:open', false) })
    return () => h('div', { 'class': 'popup', 'data-open': String(props.open), 'data-prepared': String(prepared.value) })
  },
})

function host(loader: () => Promise<{ default: typeof Popup }>) {
  return defineComponent({
    setup(_, { expose }) {
      const open = ref(false)
      const lazy = useUi5LazyComponent(loader, () => open.value)
      expose({ open, lazy })
      return () => lazy.component.value
        ? h(lazy.component.value, { 'open': lazy.ready.value && open.value, 'onUpdate:open': (value: boolean) => open.value = value, 'onVnodeMounted': lazy.mounted })
        : h('span', 'not loaded')
    },
  })
}

describe('useUi5LazyComponent', () => {
  it('loads on the first open, mounts closed and then opens, like an always mounted popup', async () => {
    const loader = vi.fn(async () => ({ default: Popup }))
    const wrapper = mount(host(loader))
    await flushPromises()
    expect(loader).not.toHaveBeenCalled()
    expect(wrapper.find('.popup').exists()).toBe(false)

    ;(wrapper.vm as unknown as { open: boolean }).open = true
    await flushPromises()
    await nextTick()
    expect(loader).toHaveBeenCalledTimes(1)
    const popup = wrapper.find('.popup')
    expect(popup.attributes('data-open')).toBe('true')
    // The open watcher ran: the popup saw closed → open.
    expect(popup.attributes('data-prepared')).toBe('1')
  })

  it('stays mounted after closing and does not load again', async () => {
    const loader = vi.fn(async () => ({ default: Popup }))
    const wrapper = mount(host(loader))
    const vm = wrapper.vm as unknown as { open: boolean }
    vm.open = true
    await flushPromises()
    vm.open = false
    await nextTick()
    expect(wrapper.find('.popup').attributes('data-open')).toBe('false')
    vm.open = true
    await flushPromises()
    expect(loader).toHaveBeenCalledTimes(1)
    expect(wrapper.find('.popup').attributes('data-prepared')).toBe('2')
  })

  it('request() resolves once the component has mounted', async () => {
    let lazy: ReturnType<typeof useUi5LazyComponent<typeof Popup>> | undefined
    const Host = defineComponent({
      setup() {
        lazy = useUi5LazyComponent(async () => ({ default: Popup }))
        return () => lazy!.component.value ? h(lazy!.component.value, { onVnodeMounted: lazy!.mounted }) : null
      },
    })
    const wrapper = mount(Host)
    await lazy!.request()
    expect(lazy!.ready.value).toBe(true)
    expect(wrapper.find('.popup').exists()).toBe(true)
  })

  it('tries again after a failed load', async () => {
    const loader = vi.fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue({ default: Popup })
    let lazy: ReturnType<typeof useUi5LazyComponent<typeof Popup>> | undefined
    mount(defineComponent({
      setup() {
        lazy = useUi5LazyComponent(loader)
        return () => lazy!.component.value ? h(lazy!.component.value, { onVnodeMounted: lazy!.mounted }) : null
      },
    }))
    await expect(lazy!.request()).rejects.toThrow('offline')
    await lazy!.request()
    expect(loader).toHaveBeenCalledTimes(2)
    expect(lazy!.ready.value).toBe(true)
  })

  it('mounts an eager component right away (unit tests of the pages)', () => {
    let lazy: ReturnType<typeof useUi5LazyComponent<typeof Popup>> | undefined
    mount(defineComponent({
      setup() {
        lazy = useUi5LazyComponent({ eager: Popup }, () => false)
        return () => null
      },
    }))
    expect(lazy!.component.value).toBe(Popup)
    expect(lazy!.ready.value).toBe(true)
  })
})
