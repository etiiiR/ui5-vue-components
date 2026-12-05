import type { Ui5CardInterface, Ui5CardRequestSettings, Ui5FetchOptions, Ui5Host } from './ui5IntegrationCard'

/** A cached response: enough to build a new `Response` each time. */
export interface Ui5CardFetchCacheEntry {
  status: number
  statusText: string
  headers: Array<[string, string]>
  body: string
  /** When the entry was last confirmed by the server (ms since epoch). */
  validatedAt: number
}

/** Where entries live: an in-memory Map by default; any store with the same three methods works. */
export interface Ui5CardFetchCacheStore {
  get: (key: string) => Ui5CardFetchCacheEntry | undefined
  set: (key: string, entry: Ui5CardFetchCacheEntry) => void
  delete: (key: string) => void
}

export interface Ui5CardFetchCacheOptions {
  /** The request that reaches the server; defaults to the global `fetch`. */
  fetch?: NonNullable<Ui5Host['fetch']>
  /** An entry younger than this (ms) is served without asking the server again. Default 0: always revalidate. */
  maxAge?: number
  store?: Ui5CardFetchCacheStore
}

type HostFetch = NonNullable<Ui5Host['fetch']>

/** Headers that identify the user's session, not the data: they do not make a different cache entry. */
const volatileHeaders = new Set(['x-csrf-token', 'authorization', 'cookie'])

function cacheKey(resource: string, options: Ui5FetchOptions) {
  const headers = Object.entries(options.headers ?? {})
    .filter(([name]) => !volatileHeaders.has(name.toLowerCase()))
    .map(([name, value]) => `${name.toLowerCase()}:${value}`)
    .sort()
  return `${resource}\n${headers.join('\n')}`
}

function toResponse(entry: Ui5CardFetchCacheEntry) {
  return new Response(entry.body, { status: entry.status, statusText: entry.statusText, headers: entry.headers })
}

async function toEntry(response: Response): Promise<Ui5CardFetchCacheEntry> {
  return {
    status: response.status,
    statusText: response.statusText,
    headers: [...response.headers.entries()],
    body: await response.text(),
    validatedAt: Date.now(),
  }
}

/**
 * A `Host#fetch` for Integration Cards that serves card data from a cache and revalidates it in the background
 * (stale-while-revalidate): a card opened again shows its last data at once instead of loading placeholders. When the
 * background request returns different data, the card is refreshed once with it.
 *
 * Only successful GET requests without a body are cached; everything else goes straight to the server. Use it for data
 * that may be shown briefly out of date. The cache is per host instance; pass a `store` to share or persist it.
 *
 * ```ts
 * const host: Ui5Host = { fetch: createUi5CardFetchCache() }
 * ```
 */
export function createUi5CardFetchCache(options: Ui5CardFetchCacheOptions = {}): HostFetch & { clear: () => void } {
  const entries = new Map<string, Ui5CardFetchCacheEntry>()
  const store: Ui5CardFetchCacheStore = options.store ?? {
    get: key => entries.get(key),
    set: (key, entry) => entries.set(key, entry),
    delete: key => entries.delete(key),
  }
  const network: HostFetch = options.fetch ?? ((resource, fetchOptions) => fetch(resource, fetchOptions as RequestInit))
  const maxAge = options.maxAge ?? 0
  const revalidating = new Map<string, Promise<void>>()
  /** Keys whose fresh data a card is about to read: that read must not start another revalidation. */
  const justUpdated = new Set<string>()

  function revalidate(key: string, resource: string, fetchOptions: Ui5FetchOptions, settings: Ui5CardRequestSettings, card: Ui5CardInterface) {
    if (revalidating.has(key))
      return
    // The card's own request may be aborted (the card moved on); the background request is independent of it.
    const { signal: _signal, ...independent } = fetchOptions
    const task = network(resource, independent, settings, card).then(async (response) => {
      if (!response.ok)
        return
      const next = await toEntry(response)
      const previous = store.get(key)
      store.set(key, next)
      if (previous && previous.body !== next.body) {
        justUpdated.add(key)
        card.refreshData()
      }
    }).catch(() => {}).finally(() => revalidating.delete(key))
    revalidating.set(key, task)
  }

  const cachedFetch: HostFetch = async (resource, fetchOptions, settings, card) => {
    const method = (fetchOptions.method ?? 'GET').toUpperCase()
    if (method !== 'GET' || fetchOptions.body !== undefined)
      return network(resource, fetchOptions, settings, card)
    const key = cacheKey(resource, fetchOptions)
    const entry = store.get(key)
    if (entry) {
      if (justUpdated.delete(key) || Date.now() - entry.validatedAt < maxAge)
        return toResponse(entry)
      revalidate(key, resource, fetchOptions, settings, card)
      return toResponse(entry)
    }
    const response = await network(resource, fetchOptions, settings, card)
    if (!response.ok)
      return response
    const next = await toEntry(response)
    store.set(key, next)
    return toResponse(next)
  }
  return Object.assign(cachedFetch, {
    /** Forget the cached responses of the default in-memory store (a custom `store` is cleared by its owner). */
    clear: () => {
      entries.clear()
      justUpdated.clear()
    },
  })
}
