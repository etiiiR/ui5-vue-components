/**
 * sap.ui.comp.historyvalues: the recently used values of a field (HistoryValuesProvider), shown as the "Recently Used"
 * group of the value list suggestions. SAPUI5 keeps them in the Fiori launchpad personalization (sap.ushell
 * Container), so a standalone application has no history; set a store with setUi5HistoryValuesStore (for example the
 * localStorage one of createUi5LocalStorageHistoryStore) to enable it.
 */
export interface Ui5HistoryValue {
  key: string
  text: string
}

export interface Ui5HistoryValuesStore {
  /** The recently used values of a field, the most recent first. */
  getFieldData: (fieldKey: string) => readonly Ui5HistoryValue[]
  /** Records used values (HistoryValuesProvider#setFieldData). */
  setFieldData: (fieldKey: string, values: readonly Ui5HistoryValue[]) => void
}

/** historyvalues Constants: MAX_HISTORY_ITEMS. */
export const UI5_MAX_HISTORY_ITEMS = 5

let historyStore: Ui5HistoryValuesStore | null = null

export function setUi5HistoryValuesStore(store: Ui5HistoryValuesStore | null) {
  historyStore = store
}

export function getUi5HistoryValuesStore(): Ui5HistoryValuesStore | null {
  return historyStore
}

/**
 * A history store in a Web Storage (default localStorage): per field the last UI5_MAX_HISTORY_ITEMS distinct values,
 * the newest first (HistoryValuesProvider#setFieldData).
 */
export function createUi5LocalStorageHistoryStore(storage: Pick<Storage, 'getItem' | 'setItem'> | undefined = typeof localStorage === 'undefined' ? undefined : localStorage, prefix = 'sap.ui.comp.historyvalues'): Ui5HistoryValuesStore {
  const read = (fieldKey: string): Ui5HistoryValue[] => {
    try {
      const parsed = JSON.parse(storage?.getItem(`${prefix}.${fieldKey}`) ?? '[]') as unknown
      return Array.isArray(parsed) ? parsed.filter((entry): entry is Ui5HistoryValue => Boolean(entry) && typeof entry === 'object' && typeof (entry as Ui5HistoryValue).key === 'string') : []
    }
    catch {
      return []
    }
  }
  return {
    getFieldData: read,
    setFieldData(fieldKey, values) {
      const keys = new Set(values.map(value => value.key))
      const next = [...values, ...read(fieldKey).filter(value => !keys.has(value.key))].slice(0, UI5_MAX_HISTORY_ITEMS)
      try {
        storage?.setItem(`${prefix}.${fieldKey}`, JSON.stringify(next))
      }
      catch {
        // A full or blocked storage keeps no history.
      }
    },
  }
}
