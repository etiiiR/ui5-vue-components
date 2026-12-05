import { writeFile } from 'node:fs/promises'
import { openUi5Bundle, openUi5MessageLocales, openUi5Version } from './openui5-message-bundles.mjs'

const entries = await Promise.all(openUi5MessageLocales.map(async (locale) => {
  const bundle = await openUi5Bundle('sap/m', locale)
  const all = bundle.FACETFILTER_CHECKBOX_ALL
  const yes = bundle.MSGBOX_YES
  const no = bundle.MSGBOX_NO
  return all && yes && no ? [locale.toLowerCase().replaceAll('_', '-'), { all, yes, no }] : undefined
}))
const messages = Object.fromEntries(entries.filter(Boolean))
for (const locale of ['en', 'de', 'fr', 'it']) {
  if (!messages[locale])
    throw new Error(`Missing OpenUI5 filter options for ${locale}`)
}

const quote = value => `'${JSON.stringify(value).slice(1, -1).replaceAll('\\"', '"').replaceAll('\'', '\\\'')}'`
const locales = Object.entries(messages).map(([locale, { all, yes, no }]) =>
  `  ${quote(locale)}: { all: ${quote(all)}, yes: ${quote(yes)}, no: ${quote(no)} },`,
)
const source = `// Modified from OpenUI5 ${openUi5Version} sap.m message bundles (Apache-2.0).
// Run scripts/generate-macro-filter-option-messages.mjs to refresh.
export const ui5MacroFilterOptionMessages = {\n${locales.join('\n')}\n} as const\n`
await writeFile(new URL('../packages/ui5-vue/src/ui5MacroFilterOptionMessages.ts', import.meta.url), source)
