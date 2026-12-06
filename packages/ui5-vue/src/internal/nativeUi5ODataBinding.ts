interface NativeUi5Metadata {
  getName: () => string
  getParent?: () => NativeUi5Metadata | null | undefined
}

export interface NativeUi5ODataModel {
  getMetadata?: () => NativeUi5Metadata | undefined
  getSizeLimit?: () => number
}

export function getNativeUi5ODataVersion(model: NativeUi5ODataModel): 2 | 4 | undefined {
  if (typeof model.getMetadata !== 'function')
    return undefined

  for (let metadata = model.getMetadata(); typeof metadata?.getName === 'function'; metadata = metadata.getParent?.() ?? undefined) {
    const name = metadata.getName()
    if (name === 'sap.ui.model.odata.v4.ODataModel')
      return 4
    if (name === 'sap.ui.model.odata.v2.ODataModel' || name === 'sap.ui.model.odata.ODataModel')
      return 2
  }
  return undefined
}

interface NativeUi5V2ListBinding {
  attachRefresh?: (handler: () => void) => unknown
  detachRefresh?: (handler: () => void) => unknown
  getContexts?: (start: number, length: number) => unknown[]
  initialize?: () => unknown
}

export function initializeNativeUi5V2ListBinding(binding: NativeUi5V2ListBinding, getPageSize: () => number): () => void {
  // UI5 fires refresh when metadata is ready and the binding needs its first read.
  const requestFirstPage = () => {
    binding.getContexts?.(0, Math.max(1, getPageSize()))
  }
  binding.attachRefresh?.(requestFirstPage)
  binding.initialize?.()
  return () => binding.detachRefresh?.(requestFirstPage)
}
