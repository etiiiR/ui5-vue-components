import type { Ui5ComboBoxItem } from './ui5ComboBoxBase'
import { computed, shallowRef, toRaw } from 'vue'

export function readMultiComboBoxItem(item: Ui5ComboBoxItem, property: 'id' | 'key' | 'text' | 'additionalText' | 'enabled' | 'visible') {
  const getter = item[`get${property[0]!.toUpperCase()}${property.slice(1)}` as keyof Ui5ComboBoxItem] as (() => unknown) | undefined
  return typeof getter === 'function' ? getter.call(item) : item[property]
}

const keyOf = (item: Ui5ComboBoxItem) => String(readMultiComboBoxItem(item, 'key') ?? '')

/** Owns the selectedItems association and selectedKeys property as distinct UI5 contracts. */
export function useUi5MultiComboBoxSelection(initialItems: Ui5ComboBoxItem[], initialKeys: string[], controlId: () => string) {
  const items = shallowRef(initialItems.map(toRaw))
  const selectedItems = shallowRef<Ui5ComboBoxItem[]>([])
  const selectedKeys = shallowRef<string[]>([])
  const generatedIds = new WeakMap<Ui5ComboBoxItem, string>()
  let nextId = 0

  function itemId(item: Ui5ComboBoxItem) {
    const explicit = readMultiComboBoxItem(item, 'id')
    if (explicit != null && explicit !== '')
      return String(explicit)
    const raw = toRaw(item)
    if (!generatedIds.has(raw))
      generatedIds.set(raw, `${controlId()}-item-${nextId++}`)
    return generatedIds.get(raw)!
  }
  function getItemByKey(key: string) {
    return items.value.find(item => keyOf(item) === key) ?? null
  }
  function resolveItem(item: Ui5ComboBoxItem | string | null | undefined) {
    return typeof item === 'string' ? [...items.value, ...selectedItems.value].find(entry => itemId(entry) === item) ?? null : item ? toRaw(item) : null
  }
  function isItemSelected(item: Ui5ComboBoxItem | null | undefined) {
    return Boolean(item && selectedItems.value.includes(toRaw(item)))
  }
  function addSelectedItem(value: Ui5ComboBoxItem | string | null | undefined) {
    const item = resolveItem(value)
    if (!item || isItemSelected(item))
      return false
    selectedItems.value = [...selectedItems.value, item]
    const key = keyOf(item)
    if (key === '' || !selectedKeys.value.includes(key))
      selectedKeys.value = [...selectedKeys.value, key]
    return true
  }
  function removeSelectedItem(value: Ui5ComboBoxItem | string | null | undefined) {
    const item = resolveItem(value)
    if (!item || !isItemSelected(item))
      return null
    selectedItems.value = selectedItems.value.filter(entry => entry !== item)
    const keys = [...selectedKeys.value]
    const index = keys.indexOf(keyOf(item))
    if (index >= 0)
      keys.splice(index, 1)
    selectedKeys.value = keys
    return item
  }
  function removeAllSelectedItems() {
    const removed = selectedItems.value.map(itemId)
    for (const item of [...selectedItems.value])
      removeSelectedItem(item)
    return removed
  }
  function setSelectedItems(values: Array<Ui5ComboBoxItem | string> | null | undefined) {
    removeAllSelectedItems()
    for (const item of values ?? [])
      addSelectedItem(item)
  }
  function addSelectedKeys(values: string[] | null | undefined) {
    if (values != null && (!Array.isArray(values) || values.some(key => typeof key !== 'string')))
      throw new TypeError('selectedKeys must be an array of strings')
    const pending: string[] = []
    for (const key of values ?? []) {
      const item = getItemByKey(key)
      if (item)
        addSelectedItem(item)
      else
        pending.push(key)
    }
    if (pending.length)
      selectedKeys.value = [...selectedKeys.value.filter(key => !pending.includes(key)), ...pending]
  }
  function setSelectedKeys(values: string[] | null | undefined) {
    // Validate before changing the current association.
    if (values != null && (!Array.isArray(values) || values.some(key => typeof key !== 'string')))
      throw new TypeError('selectedKeys must be an array of strings')
    selectedItems.value = []
    selectedKeys.value = []
    addSelectedKeys(values)
  }
  function removeSelectedKeys(values: string[] | null | undefined) {
    const removed: Ui5ComboBoxItem[] = []
    for (const key of values ?? []) {
      const item = getItemByKey(key)
      if (item) {
        removeSelectedItem(item)
        removed.push(item)
      }
    }
    return removed
  }
  function synchronizeKeys() {
    const selected = new Set(selectedItems.value.map(keyOf))
    for (const key of selectedKeys.value) {
      const item = getItemByKey(key)
      if (item && !selected.has(key)) {
        addSelectedItem(item)
        selected.add(key)
      }
    }
  }
  function replaceItems(values: Ui5ComboBoxItem[]) {
    const keys = [...selectedKeys.value]
    items.value = values.map(toRaw)
    setSelectedKeys(keys)
  }
  function insertItem(item: Ui5ComboBoxItem | null | undefined, index: number) {
    if (!item)
      return
    const raw = toRaw(item)
    const next = items.value.filter(entry => entry !== raw)
    next.splice(Math.max(0, Math.min(index, next.length)), 0, raw)
    items.value = next
    synchronizeKeys()
  }
  function removeItem(value: Ui5ComboBoxItem | string | number) {
    const index = typeof value === 'number' ? value : items.value.indexOf(resolveItem(value)!)
    const item = items.value[index]
    if (!item)
      return null
    removeSelectedItem(item)
    items.value = items.value.filter((_entry, position) => position !== index)
    return item
  }
  function removeAllItems() {
    const removed = [...items.value]
    for (const item of removed)
      removeSelectedItem(item)
    items.value = []
    return removed
  }

  setSelectedKeys(initialKeys)
  return {
    items: computed(() => items.value),
    selectedItems: computed(() => selectedItems.value),
    selectedKeys: computed(() => selectedKeys.value),
    itemId,
    getItemByKey,
    isItemSelected,
    addSelectedItem,
    removeSelectedItem,
    removeAllSelectedItems,
    setSelectedItems,
    addSelectedKeys,
    setSelectedKeys,
    removeSelectedKeys,
    replaceItems,
    insertItem,
    removeItem,
    removeAllItems,
  }
}
