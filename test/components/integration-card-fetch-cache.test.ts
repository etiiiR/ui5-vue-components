import type { Ui5CardInterface, Ui5CardManifest } from '../../packages/ui5-vue/src/ui5IntegrationCard'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import Ui5IntegrationCard from '../../packages/ui5-vue/src/Ui5IntegrationCard.vue'
import { createUi5CardFetchCache } from '../../packages/ui5-vue/src/ui5IntegrationCardFetchCache'

const card = (): Ui5CardInterface => ({ getParameters: () => ({}), getManifest: () => null, refreshData: vi.fn() })
const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } })

describe('createUi5CardFetchCache', () => {
  it('serves cached data at once, revalidates in the background and refreshes the card once when it changed', async () => {
    let version = 1
    const network = vi.fn(async () => json({ version }))
    const cachedFetch = createUi5CardFetchCache({ fetch: network })
    const target = card()
    const get = async () => (await (await cachedFetch('https://cards.example/data', { headers: { 'x-csrf-token': String(Math.random()) } }, {}, target)).json()) as { version: number }

    expect(await get()).toEqual({ version: 1 })
    expect(network).toHaveBeenCalledTimes(1)

    version = 2
    expect(await get()).toEqual({ version: 1 })
    await flushPromises()
    expect(network).toHaveBeenCalledTimes(2)
    expect(target.refreshData).toHaveBeenCalledTimes(1)

    // The refresh reads the new data without starting another background request.
    expect(await get()).toEqual({ version: 2 })
    await flushPromises()
    expect(network).toHaveBeenCalledTimes(2)

    // Unchanged data: no refresh.
    expect(await get()).toEqual({ version: 2 })
    await flushPromises()
    expect(network).toHaveBeenCalledTimes(3)
    expect(target.refreshData).toHaveBeenCalledTimes(1)
  })

  it('passes writes and failed responses through without caching', async () => {
    const network = vi.fn(async (_resource: string, options: { method?: string }) => options.method === 'POST' ? json({ saved: true }) : new Response('down', { status: 503 }))
    const cachedFetch = createUi5CardFetchCache({ fetch: network, maxAge: 60_000 })
    await cachedFetch('https://cards.example/save', { method: 'POST', body: '{}' }, {}, card())
    await cachedFetch('https://cards.example/save', { method: 'POST', body: '{}' }, {}, card())
    expect(network).toHaveBeenCalledTimes(2)
    expect((await cachedFetch('https://cards.example/data', {}, {}, card())).status).toBe(503)
    expect((await cachedFetch('https://cards.example/data', {}, {}, card())).status).toBe(503)
    expect(network).toHaveBeenCalledTimes(4)
  })

  it('lets a card opened again render its content without the loading placeholder', async () => {
    let resolveNetwork: ((response: Response) => void) | undefined
    const network = vi.fn(() => new Promise<Response>((resolve) => {
      resolveNetwork = resolve
    }))
    const host = { fetch: createUi5CardFetchCache({ fetch: network }) }
    const manifest: Ui5CardManifest = {
      'sap.app': { id: 'test.cached-data' },
      'sap.card': { type: 'List', content: { data: { request: { url: 'https://cards.example/items' } }, item: { title: '{name}' } } },
    }
    const first = mount(Ui5IntegrationCard, { props: { manifest, host } })
    await flushPromises()
    expect(first.find('.sapFCardContentPlaceholder').exists()).toBe(true)
    resolveNetwork!(json([{ name: 'Cached row' }]))
    await flushPromises()
    first.unmount()

    const second = mount(Ui5IntegrationCard, { props: { manifest, host } })
    await flushPromises()
    expect(second.find('.sapFCardContentPlaceholder').exists()).toBe(false)
    expect(second.text()).toContain('Cached row')
    second.unmount()
  })
})
