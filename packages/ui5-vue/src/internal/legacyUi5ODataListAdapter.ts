export interface LegacyListBinding {
  getContexts?: (start?: number, length?: number, threshold?: number) => unknown[]
  initialize?: () => unknown
  isLengthFinal?: () => boolean
}

export function createLegacyUi5ODataListAdapter(v4: boolean, minor: number, sizeLimit: number) {
  return {
    v4,
    wrap<T extends LegacyListBinding>(binding: T): T {
      const read = binding.getContexts
      if (!read)
        return binding
      const getContexts = (start?: number, length?: number, threshold?: number) => {
        if (length === 0 && binding.isLengthFinal?.())
          return []
        const pageSize = length === Infinity || (length === 0 && !binding.isLengthFinal?.())
          ? sizeLimit
          : length
        // V4 releases before 1.39 throw when passed a prefetch size.
        const prefetch = threshold === Infinity ? sizeLimit : threshold
        return v4 && minor < 39
          ? read.call(binding, start, pageSize)
          : read.call(binding, start, pageSize, prefetch)
      }
      return new Proxy(binding, {
        get(target, key) {
          if (key === 'getContexts')
            return getContexts
          const value = Reflect.get(target, key, target)
          return typeof value === 'function' ? value.bind(target) : value
        },
      })
    },
    initialize(binding: LegacyListBinding) {
      binding.initialize?.()
    },
  }
}
