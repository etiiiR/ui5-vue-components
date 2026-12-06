import type { createLegacyUi5ODataListAdapter } from './legacyUi5ODataListAdapter'
import type { NativeUi5ODataModel } from './nativeUi5ODataBinding'
import { getNativeUi5ODataVersion } from './nativeUi5ODataBinding'

export function loadLegacyUi5ODataListAdapter(model: NativeUi5ODataModel): Promise<ReturnType<typeof createLegacyUi5ODataListAdapter>> | undefined {
  const version = (globalThis as { sap?: { ui?: { version?: string } } }).sap?.ui?.version
  const match = /^1\.(\d+)(?:\.\d+)?(?:[-+][\w.-]+)?$/.exec(version ?? '')
  if (!match || Number(match[1]) >= 53)
    return undefined

  const odataVersion = getNativeUi5ODataVersion(model)
  if (odataVersion === undefined)
    return undefined
  return import('./legacyUi5ODataListAdapter').then(({ createLegacyUi5ODataListAdapter }) =>
    createLegacyUi5ODataListAdapter(odataVersion === 4, Number(match[1]), model.getSizeLimit?.() ?? 100),
  )
}
