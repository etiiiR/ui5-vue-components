import { writeFile } from 'node:fs/promises'
import { openUi5Bundle, openUi5MessageLocales, openUi5Version } from './openui5-message-bundles.mjs'

const quote = value => `'${JSON.stringify(value).slice(1, -1).replaceAll('\\"', '"').replaceAll('\'', '\\\'')}'`
const locales = openUi5MessageLocales.filter(locale => !locale.includes('_') || locale.startsWith('zh_'))
const entries = await Promise.all(locales.map(async (locale) => {
  const bundle = await openUi5Bundle('sap/ui/core', locale)
  const translations = Object.entries(bundle).filter(([key]) => key.startsWith('Icon.'))
  const body = translations.map(([key, value]) => `${quote(key.slice(5))}: ${quote(value.trimEnd())}`).join(', ')
  return body ? `  ${quote(locale.toLowerCase().replaceAll('_', '-'))}: { ${body} },` : ''
}))
if (!entries.some(entry => entry.startsWith('  \'en\':')))
  throw new Error('Missing English OpenUI5 icon texts')

const source = `// Modified from OpenUI5 ${openUi5Version} sap.ui.core message bundles (Apache-2.0).
// Run scripts/generate-icon-text-messages.mjs to refresh.
export const ui5IconTextMessages: Readonly<Record<string, Readonly<Record<string, string>>>> = {\n${entries.filter(Boolean).join('\n')}\n}\n`
await writeFile(new URL('../packages/ui5-vue/src/ui5IconTextMessages.ts', import.meta.url), source)
