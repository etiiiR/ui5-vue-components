import type { ODataModel } from '@ui5-vue/odata/model'

type DataRow = Record<string, unknown>

/** Read an unbounded collection, following continuation links when required by the service. */
export async function readUi5DataTableCollection(model: ODataModel, path: string, signal: AbortSignal): Promise<DataRow[]> {
  const payload = await model.read<DataRow[] | {
    'value'?: DataRow[]
    'results'?: DataRow[]
    '@odata.nextLink'?: string
    '__next'?: string
  }>(path, undefined, { signal })
  const rows = Array.isArray(payload) ? payload : payload?.value ?? payload?.results
  if (!Array.isArray(rows))
    throw new TypeError('The OData response is not a collection.')
  let continuation = Array.isArray(payload) ? undefined : payload['@odata.nextLink'] ?? payload.__next
  const seen = new Set<string>()
  while (continuation) {
    signal.throwIfAborted()
    if (seen.has(continuation))
      throw new TypeError('The OData service returned a repeated continuation link.')
    seen.add(continuation)
    const page = await model.readList<DataRow>(path, 0, 0, {}, signal, continuation)
    for (const row of page.items)
      rows.push(row)
    continuation = page.nextLink
  }
  return rows
}
