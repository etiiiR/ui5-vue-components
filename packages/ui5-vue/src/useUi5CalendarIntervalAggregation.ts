import { shallowRef, watch } from 'vue'

export function useUi5CalendarIntervalAggregation<T>(getInitial: () => readonly T[], updated?: (items: T[]) => void) {
  const items = shallowRef<T[]>([...getInitial()])
  watch(getInitial, (value) => {
    items.value = [...value]
  }, { deep: true })

  function set(values: T[]) {
    items.value = values
    updated?.([...values])
  }
  function add(item: T) {
    set([...items.value, item])
  }
  function insert(item: T, index: number) {
    const next = [...items.value]
    next.splice(Math.max(0, index), 0, item)
    set(next)
  }
  function remove(itemOrIndex: T | number) {
    const index = typeof itemOrIndex === 'number' ? itemOrIndex : items.value.indexOf(itemOrIndex)
    if (index < 0 || index >= items.value.length)
      return null
    const next = [...items.value]
    const [item] = next.splice(index, 1)
    set(next)
    return item ?? null
  }
  function clear() {
    const previous = items.value
    set([])
    return previous
  }
  return { items, add, insert, remove, clear, set, indexOf: (item: T) => items.value.indexOf(item) }
}
