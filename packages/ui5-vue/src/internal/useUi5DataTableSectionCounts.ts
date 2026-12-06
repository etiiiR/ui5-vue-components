import type { ODataModel } from '@ui5-vue/odata/model'
import { computed, ref, shallowRef, watch } from 'vue'

export function useUi5DataTableSectionCounts(
  model: () => ODataModel | undefined,
  paths: () => readonly string[],
  filter: () => string | undefined,
) {
  const emptyCounts: ReadonlyMap<string, number> = new Map()
  const result = shallowRef<{ model: ODataModel, paths: readonly string[], filter: string, counts: ReadonlyMap<string, number>, failed: boolean }>()
  const retryCount = ref(0)
  const current = computed(() => {
    const value = result.value
    return value && value.model === model() && value.paths === paths() && value.filter === filter() ? value : undefined
  })
  const counts = computed(() => model() ? current.value?.counts ?? emptyCounts : undefined)
  const failed = computed(() => current.value?.failed === true)

  watch([model, paths, filter, retryCount], async ([source, collections, expression], _, onCleanup) => {
    result.value = undefined
    if (!source || !collections.length || !expression)
      return
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    const counts = new Map<string, number>()
    let failed = false
    let next = 0
    async function requestCounts() {
      while (!controller.signal.aborted && next < collections.length) {
        const path = collections[next++]!
        try {
          counts.set(path, await source!.readListCount(path, { $filter: expression }, controller.signal))
        }
        catch {
          failed = true
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(6, collections.length) }, requestCounts))
    if (!controller.signal.aborted)
      result.value = { model: source, paths: collections, filter: expression, counts, failed }
  }, { immediate: true })

  return { counts, failed, retry: () => retryCount.value++ }
}
