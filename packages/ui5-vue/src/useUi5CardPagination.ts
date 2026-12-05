import type { Ui5CardExtension, Ui5CardModels } from './ui5IntegrationCard'
import { computed, shallowRef, watch } from 'vue'
import { resolveUi5CardBinding } from './ui5IntegrationCard'

interface Ui5CardPaginationOptions {
  definition: () => Record<string, unknown>
  data: () => unknown
  models: () => Ui5CardModels
  formatters: () => Ui5CardExtension['formatters']
  remoteEnabled: () => boolean
}

function nonNegativeInteger(value: unknown): number | undefined {
  if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim()))
    return undefined
  const number = Number(value)
  return Number.isSafeInteger(number) && number >= 0 ? number : undefined
}

export function useUi5CardPagination(options: Ui5CardPaginationOptions) {
  const serverTotal = shallowRef<number>()
  const pageIndex = shallowRef(0)
  const pageSize = computed(() => nonNegativeInteger(resolveUi5CardBinding(options.definition().pageSize, options.models(), options.formatters())) ?? 0)
  const server = computed(() => pageSize.value > 0 && options.definition().totalCount != null && options.remoteEnabled())
  const requestedSize = computed(() => server.value ? pageSize.value : 0)
  const requestedIndex = computed(() => server.value ? pageIndex.value : 0)
  const model = computed(() => ({
    skip: pageIndex.value * pageSize.value,
    size: pageSize.value,
    pageIndex: pageIndex.value,
  }))
  const pageCount = computed(() => {
    if (!pageSize.value)
      return 1
    const data = options.data()
    const count = server.value ? serverTotal.value ?? 0 : Array.isArray(data) ? data.length : 0
    return Math.max(1, Math.ceil(count / pageSize.value))
  })
  const displayData = computed(() => {
    const data = options.data()
    if (server.value || !pageSize.value || !Array.isArray(data))
      return data
    const start = Math.min(pageIndex.value, pageCount.value - 1) * pageSize.value
    return data.slice(start, start + pageSize.value)
  })

  function goTo(index: number) {
    pageIndex.value = Math.max(0, Math.min(pageCount.value - 1, index))
  }
  function reset() {
    pageIndex.value = 0
    serverTotal.value = undefined
  }

  watch([pageSize, server], reset, { flush: 'sync' })
  watch(pageCount, () => goTo(pageIndex.value))

  function acceptResponse(contexts: readonly unknown[], index: number) {
    if (!server.value)
      return true
    for (const data of contexts) {
      const value = resolveUi5CardBinding(options.definition().totalCount, { ...options.models(), paginator: model.value, data }, options.formatters())
      const count = nonNegativeInteger(value)
      if (count === undefined)
        continue
      serverTotal.value = count
      break
    }
    if (index >= pageCount.value) {
      goTo(pageCount.value - 1)
      return false
    }
    return true
  }

  return { model, pageSize, requestedIndex, requestedSize, pageIndex, pageCount, displayData, goTo, reset, acceptResponse }
}
