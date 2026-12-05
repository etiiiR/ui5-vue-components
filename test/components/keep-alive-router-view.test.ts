import type { Ui5CardManifest } from '../../packages/ui5-vue/src/ui5IntegrationCard'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, KeepAlive, ref } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import Ui5IntegrationCard from '../../packages/ui5-vue/src/Ui5IntegrationCard.vue'
import Ui5KeepAliveRouterView from '../../packages/ui5-vue/src/Ui5KeepAliveRouterView.vue'
import { useUi5ViewActivation } from '../../packages/ui5-vue/src/useUi5ViewActivation'

function counterPage(name: string, onReactivated?: (inactiveMs: number) => void) {
  return defineComponent({
    name,
    setup() {
      const count = ref(0)
      const { active } = useUi5ViewActivation({ onReactivated })
      return () => h('button', { class: name, onClick: () => count.value++ }, `${name} ${count.value} ${active.value}`)
    },
  })
}

describe('ui5KeepAliveRouterView', () => {
  it('keeps the views of keepAlive routes, rebuilds the others and reports reactivation', async () => {
    const reactivated = vi.fn()
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/list', component: counterPage('list', reactivated), meta: { keepAlive: true } },
        { path: '/detail', component: counterPage('detail') },
      ],
    })
    await router.push('/list')
    const wrapper = mount(Ui5KeepAliveRouterView, { global: { plugins: [router] } })
    await flushPromises()
    await wrapper.get('.list').trigger('click')
    await wrapper.get('.list').trigger('click')
    expect(wrapper.text()).toBe('list 2 true')

    await router.push('/detail')
    await flushPromises()
    await wrapper.get('.detail').trigger('click')
    expect(wrapper.text()).toBe('detail 1 true')

    await router.push('/list')
    await flushPromises()
    expect(wrapper.text()).toBe('list 2 true')
    expect(reactivated).toHaveBeenCalledTimes(1)

    await router.push('/detail')
    await flushPromises()
    // Not kept alive: a fresh view.
    expect(wrapper.text()).toBe('detail 0 true')
    wrapper.unmount()
  })
})

describe('ui5KeepAliveRouterView with several cached routes', () => {
  it('keeps each cached view separately and reuses one view for different params of a route', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/a', name: 'a', component: counterPage('a'), meta: { keepAlive: true } },
        { path: '/b/:id', name: 'b', component: counterPage('b'), meta: { keepAlive: true } },
      ],
    })
    await router.push('/a')
    const wrapper = mount(Ui5KeepAliveRouterView, { global: { plugins: [router] } })
    await flushPromises()
    await wrapper.get('.a').trigger('click')
    await router.push('/b/1')
    await flushPromises()
    await wrapper.get('.b').trigger('click')
    await wrapper.get('.b').trigger('click')
    await router.push('/a')
    await flushPromises()
    expect(wrapper.text()).toBe('a 1 true')
    await router.push('/b/2')
    await flushPromises()
    expect(wrapper.text()).toBe('b 2 true')
    wrapper.unmount()
  })
})

describe('integration Card in a kept-alive view', () => {
  it('pauses its update interval while hidden and refreshes on return once the interval has passed', async () => {
    vi.useFakeTimers()
    try {
      const fetch = vi.fn(async () => new Response(JSON.stringify([{ name: 'A' }]), { status: 200 }))
      const host = { fetch }
      const manifest: Ui5CardManifest = {
        'sap.app': { id: 'test.cached-card' },
        'sap.card': { type: 'List', data: { request: { url: 'https://cards.example/items' }, updateInterval: 60 }, content: { item: { title: '{name}' } } },
      }
      const shown = ref(true)
      const wrapper = mount(defineComponent({
        setup: () => () => h(KeepAlive, null, [shown.value ? h(Ui5IntegrationCard, { manifest, host }) : h('p', 'other')]),
      }))
      await vi.advanceTimersByTimeAsync(0)
      expect(fetch).toHaveBeenCalledTimes(1)

      shown.value = false
      await vi.advanceTimersByTimeAsync(180_000)
      expect(fetch).toHaveBeenCalledTimes(1)

      shown.value = true
      await vi.advanceTimersByTimeAsync(0)
      expect(fetch).toHaveBeenCalledTimes(2)
      expect(wrapper.text()).toContain('A')
      await vi.advanceTimersByTimeAsync(60_000)
      expect(fetch).toHaveBeenCalledTimes(3)
      wrapper.unmount()
    }
    finally {
      vi.useRealTimers()
    }
  })
})
