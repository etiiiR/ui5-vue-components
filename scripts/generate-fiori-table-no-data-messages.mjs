import { writeFile } from 'node:fs/promises'
import { openUi5Bundle, openUi5MessageLocales, openUi5Version } from './openui5-message-bundles.mjs'

const mapping = {
  titleBeforeSearch: 'table.NO_DATA_WITH_FILTERBAR_TITLE',
  textBeforeSearch: 'table.NO_DATA_WITH_FILTERBAR_DESCRIPTION',
  titleNoSearchResults: 'table.NO_RESULTS_TITLE',
  textWithFilter: 'table.NO_RESULTS_DESCRIPTION',
  titleNoData: 'table.NO_DATA_TITLE',
  textNoFiltersNoData: 'table.NO_DATA_DESCRIPTION',
}
const locales = await Promise.all(openUi5MessageLocales.map(async (locale) => {
  const bundle = await openUi5Bundle('sap/ui/mdc', locale)
  return [locale.toLowerCase(), Object.fromEntries(Object.entries(mapping).flatMap(([key, source]) =>
    bundle[source] ? [[key, bundle[source]]] : [],
  ))]
}))
const messages = Object.fromEntries(locales.filter(([, bundle]) => Object.keys(bundle).length))
for (const key of Object.keys(mapping)) {
  if (!messages.en?.[key])
    throw new Error(`Missing English empty-state message: ${key}`)
}

const source = `// Modified from OpenUI5 ${openUi5Version} sap.ui.mdc message bundles (Apache-2.0).
// Run scripts/generate-fiori-table-no-data-messages.mjs to refresh.
export type Ui5FioriTableNoDataMessageKey = ${Object.keys(mapping).map(key => JSON.stringify(key)).join(' | ')}

const messages: Readonly<Record<string, Partial<Record<Ui5FioriTableNoDataMessageKey, string>>>> = ${JSON.stringify(messages, null, 2)}

const aliases: Readonly<Record<string, string>> = { he: 'iw', zh: 'zh_cn', nb: 'no' }

export function getUi5FioriTableNoDataMessage(key: Ui5FioriTableNoDataMessageKey, language: string): string {
  const normalized = language.trim().replaceAll('-', '_').toLowerCase()
  const base = normalized.split('_')[0] ?? ''
  for (const candidate of [normalized, base, aliases[base] ?? '', 'en']) {
    const message = candidate ? messages[candidate]?.[key] : undefined
    if (message)
      return message
  }
  return key
}
`
await writeFile(new URL('../packages/ui5-vue/src/ui5FioriTableNoDataMessages.ts', import.meta.url), source)
