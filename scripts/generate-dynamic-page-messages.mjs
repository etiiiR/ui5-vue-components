import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const bundles = process.env.UI5_F_BUNDLES_DIR ?? path.join(root, 'references/openui5/src/sap.f/src/sap/f')
const output = path.join(root, 'packages/ui5-vue/src/ui5DynamicPageMessages.ts')
const keys = [
  'DYNAMIC_PAGE_ROLE_DESCRIPTION',
  'EXPAND_HEADER_BUTTON_TOOLTIP',
  'COLLAPSE_HEADER_BUTTON_TOOLTIP',
  'PIN_HEADER',
  'UNPIN_HEADER',
  'EXPANDED_HEADER',
  'SNAPPED_HEADER',
  'TOGGLE_HEADER',
]

function decode(value) {
  return value
    .replace(/\\u([\da-f]{4})/gi, (_match, hex) => String.fromCharCode(Number.parseInt(hex, 16)))
    .replace(/\\t/g, '\t')
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\f/g, '\f')
    .replace(/\\([\\:=#! ])/g, '$1')
}

function read(file) {
  const found = new Map()
  for (const line of fs.readFileSync(path.join(bundles, file), 'utf8').split(/\r?\n/)) {
    if (!line || /^[\s#!]/.test(line))
      continue
    const separator = line.search(/(?<!\\)[=:\s]/)
    if (separator < 0)
      continue
    const key = line.slice(0, separator).trim()
    if (keys.includes(key))
      found.set(key, decode(line.slice(separator + 1).replace(/^\s*/, '')))
  }
  return found
}

function quote(value) {
  const quoteCharacter = String.fromCharCode(39)
  const slash = String.fromCharCode(92)
  return `${quoteCharacter}${value.replaceAll(slash, slash + slash).replaceAll(quoteCharacter, slash + quoteCharacter).replaceAll('\n', `${slash}n`).replaceAll('\r', `${slash}r`)}${quoteCharacter}`
}

const locales = { en: Object.fromEntries(read('messagebundle.properties')) }
for (const file of fs.readdirSync(bundles).filter(name => /^messagebundle_[\w-]+\.properties$/.test(name)).sort()) {
  const locale = file.slice('messagebundle_'.length, -'.properties'.length).toLowerCase()
  if (locale.split('_').length <= 2)
    locales[locale] = Object.fromEntries(read(file))
}

const formattedKeys = keys.map(key => `  '${key}',`).join('\n')
const formattedLocales = Object.entries(locales).sort(([a], [b]) => a.localeCompare(b)).map(([locale, messages]) => {
  const entries = Object.entries(messages).sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => `    ${key}: ${quote(value)},`).join('\n')
  return `  ${locale}: {\n${entries}\n  },`
}).join('\n')
const source = `/** Generated from pinned OpenUI5 1.153 sap.f message bundles. Run scripts/generate-dynamic-page-messages.mjs to refresh. */
export const ui5DynamicPageMessageKeys = [
${formattedKeys}
] as const
export type Ui5DynamicPageMessageKey = typeof ui5DynamicPageMessageKeys[number]

export const ui5DynamicPageMessages: Record<string, Partial<Record<Ui5DynamicPageMessageKey, string>>> = {
${formattedLocales}
}

export function getUi5DynamicPageMessage(locale: string | null | undefined, key: Ui5DynamicPageMessageKey) {
  const normalized = (locale || 'en').replaceAll('-', '_').toLowerCase()
  const language = normalized.split('_')[0] || 'en'
  return ui5DynamicPageMessages[normalized]?.[key] ?? ui5DynamicPageMessages[language]?.[key] ?? ui5DynamicPageMessages.en?.[key] ?? key
}
`
fs.writeFileSync(output, source, 'utf8')
console.log(`Generated ${path.relative(root, output)} from ${Object.keys(locales).length} pinned OpenUI5 locales.`)
