import type { ODataTableVariantCollection } from './ui5ODataTableVariants'

/**
 * Where a table keeps its saved views (column visibility, order and widths, sort, filter conditions, page size):
 * one variant collection per persistency key, like the sap.ui.comp SmartVariantManagement personalization. `load` and
 * `save` may be asynchronous, so a backend or a launchpad personalization service can stand in for the browser storage.
 */
export interface Ui5TableVariantStore {
  load: (key: string) => ODataTableVariantCollection | undefined | Promise<ODataTableVariantCollection | undefined>
  save: (key: string, collection: ODataTableVariantCollection) => void | Promise<void>
}

function isCollection(value: unknown): value is ODataTableVariantCollection {
  return !!value && typeof value === 'object' && Array.isArray((value as ODataTableVariantCollection).items)
}

/** Keeps the views in memory (tests, previews, server-rendered pages). */
export function createUi5MemoryTableVariantStore(): Ui5TableVariantStore {
  const collections = new Map<string, ODataTableVariantCollection>()
  return {
    load: key => collections.get(key),
    save: (key, collection) => {
      collections.set(key, structuredClone(collection))
    },
  }
}

/**
 * Keeps the views in the browser storage under `<prefix>.<key>`. Unreadable or blocked storage (private windows,
 * cleared site data) behaves like an empty store instead of failing the table.
 */
export function createUi5LocalStorageTableVariantStore(
  storage?: Pick<Storage, 'getItem' | 'setItem'>,
  prefix = 'ui5.table.variants',
): Ui5TableVariantStore {
  // The browser storage is looked up on first use, so creating the store reads nothing on servers or in tests.
  const target = () => storage ?? (typeof window === 'undefined' ? undefined : window.localStorage)
  return {
    load(key) {
      try {
        const value: unknown = JSON.parse(target()?.getItem(`${prefix}.${key}`) ?? 'null')
        return isCollection(value) ? value : undefined
      }
      catch {
        return undefined
      }
    },
    save(key, collection) {
      try {
        target()?.setItem(`${prefix}.${key}`, JSON.stringify(collection))
      }
      catch {
        // Storage full or blocked: the views stay for this page only.
      }
    },
  }
}
