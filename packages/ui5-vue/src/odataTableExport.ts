import type { ODataControlDescriptor } from '@ui5-vue/odata/controlMetadata'
import type { ODataEntity, ODataListBinding, ODataModel } from '@ui5-vue/odata/model'
import { formatODataControlText } from '@ui5-vue/odata/controlMetadata'
import { ODataContext } from '@ui5-vue/odata/model'

const pageSize = 200
const numericType = /^Edm\.(?:Byte|SByte|Int16|Int32|Int64|Decimal|Single|Double)$/
const numericLiteral = /^-?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i

/**
 * The separator a spreadsheet expects: Excel splits CSV on the list separator of the locale, which is `;` wherever the
 * decimal separator is a comma (German, French, Italian...). With `,` such a file opens as a single column.
 */
export function csvDelimiter(locale: string | undefined = globalThis.navigator?.language): string {
  return (1.1).toLocaleString(locale).includes(',') ? ';' : ','
}

function csvCell(text: string, numeric = false) {
  const literal = !numeric && /^\s*[=+\-@]|^[\t\r\n]/.test(text) ? `'${text}` : text
  return `"${literal.replaceAll('"', '""')}"`
}

export async function exportODataTableCsv(
  model: ODataModel,
  binding: ODataListBinding,
  columns: readonly ODataControlDescriptor[],
  signal: AbortSignal,
  delimiter = csvDelimiter(),
): Promise<string> {
  const path = binding.path
  const parameters = { ...binding.parameters }
  const lines = [columns.map(field => csvCell(field.label)).join(delimiter)]
  const continuationUrls = new Set<string>()
  const collectionUrl = new URL(path.replace(/^\/+/, ''), model.serviceUrl)
  let continuation: string | undefined
  let start = 0
  let windowRows = 0
  let total: number | undefined
  do {
    signal.throwIfAborted()
    const page = await model.readList<ODataEntity>(path, start, pageSize, parameters, signal, continuation, '$direct')
    signal.throwIfAborted()
    total = page.count ?? total
    for (const row of page.items) {
      const context = new ODataContext(path, row)
      lines.push(columns.map((field) => {
        const value = context.getProperty(field.path)
        const text = formatODataControlText(field, value, context)
        const numeric = numericType.test(field.edmType ?? '') && numericLiteral.test(text)
        return csvCell(text, numeric)
      }).join(delimiter))
    }
    start += page.items.length
    windowRows += page.items.length
    continuation = page.nextLink?.startsWith('?') ? new URL(page.nextLink, collectionUrl).href : page.nextLink
    if (continuation) {
      if (continuationUrls.has(continuation))
        throw new Error('The OData service repeated an export page link.')
      continuationUrls.add(continuation)
    }
    else {
      if (!page.items.length || (total === undefined ? windowRows < pageSize : start >= total))
        break
      windowRows = 0
    }
  } while (true)
  return `${lines.join('\r\n')}\r\n`
}
