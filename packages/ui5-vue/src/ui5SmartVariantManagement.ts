import type { Ui5FilterBarVariant } from './ui5FilterBar'

/**
 * sap.ui.comp.smartvariants.SmartVariantManagement persistence: SAPUI5 keeps the variants of a persistencyKey in the
 * layered repository (sap.ui.fl, a connector to an ABAP / BTP backend). The variants here go through a pluggable store
 * (setUi5SmartVariantStore): by default one in memory for the page (like the fl SessionStorageConnector without a
 * backend), or a Web Storage one (createUi5LocalStorageVariantStore, like the fl LocalStorageConnector); an application
 * with an LRep backend sets a store that calls its connector.
 */

/** SmartVariantManagement STANDARDVARIANTKEY */
export const UI5_SMART_VARIANT_STANDARD_KEY = '*standard*'

/** The content of a filter bar variant (FilterBar#fetchVariant: the filter visibility and the filter data). */
export interface Ui5SmartVariantContent {
  version?: string
  filterbar?: Ui5FilterBarVariant['filterbar']
  /** The SmartFilterBar filter data (getFilterDataAsString). */
  filterBarVariant: string
  basicSearch?: string
}

export interface Ui5SmartVariant {
  key: string
  name: string
  content: Ui5SmartVariantContent
  favorite?: boolean
  /** Apply Automatically */
  executeOnSelect?: boolean
  author?: string
}

export interface Ui5SmartVariantCollection {
  variants: Ui5SmartVariant[]
  /** The user's default variant (the standard variant without one). */
  defaultKey?: string
  /** Apply Automatically of the standard variant. */
  standardExecuteOnSelect?: boolean
  /** The favorite flags of the not changeable variants (standard, selection variants). */
  favorites?: Record<string, boolean>
}

export interface Ui5SmartVariantStore {
  load: (persistencyKey: string) => Ui5SmartVariantCollection | null | Promise<Ui5SmartVariantCollection | null>
  save: (persistencyKey: string, collection: Ui5SmartVariantCollection) => void | Promise<void>
}

function copyCollection(collection: Ui5SmartVariantCollection): Ui5SmartVariantCollection {
  return JSON.parse(JSON.stringify(collection)) as Ui5SmartVariantCollection
}

/** A store for the page (the variants are gone on reload). */
export function createUi5MemoryVariantStore(): Ui5SmartVariantStore {
  const entries = new Map<string, Ui5SmartVariantCollection>()
  return {
    load: key => entries.has(key) ? copyCollection(entries.get(key)!) : null,
    save: (key, collection) => {
      entries.set(key, copyCollection(collection))
    },
  }
}

function isCollection(value: unknown): value is Ui5SmartVariantCollection {
  return Boolean(value) && typeof value === 'object' && Array.isArray((value as Ui5SmartVariantCollection).variants)
}

/** A store in a Web Storage (default localStorage), one entry per persistencyKey. */
export function createUi5LocalStorageVariantStore(storage: Pick<Storage, 'getItem' | 'setItem'> | undefined = typeof localStorage === 'undefined' ? undefined : localStorage, prefix = 'sap.ui.comp.smartvariants'): Ui5SmartVariantStore {
  return {
    load(key) {
      try {
        const parsed = JSON.parse(storage?.getItem(`${prefix}.${key}`) ?? 'null') as unknown
        return isCollection(parsed) ? parsed : null
      }
      catch {
        return null
      }
    },
    save(key, collection) {
      try {
        storage?.setItem(`${prefix}.${key}`, JSON.stringify(collection))
      }
      catch {
        // A full or blocked storage keeps the variants of the page only.
      }
    },
  }
}

let variantStore: Ui5SmartVariantStore = createUi5MemoryVariantStore()

export function setUi5SmartVariantStore(store: Ui5SmartVariantStore | null) {
  variantStore = store ?? createUi5MemoryVariantStore()
}

export function getUi5SmartVariantStore(): Ui5SmartVariantStore {
  return variantStore
}
