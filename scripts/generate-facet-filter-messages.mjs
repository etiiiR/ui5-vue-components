import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const bundles = process.env.UI5_BUNDLES || path.join(root, 'references/openui5/src/sap.m/src/sap/m')
const output = path.join(root, 'packages/ui5-vue/src/ui5FacetFilterMessages.ts')
const keys = ['FACETFILTER_TITLE', 'FACETFILTER_PREVIOUS', 'FACETFILTER_NEXT', 'FACETFILTER_RESET', 'FACETFILTER_ITEM_SELECTION', 'FACETFILTER_ALL_SELECTED', 'FACETFILTER_SEARCH', 'FACETFILTER_CHECKBOX_ALL', 'FACETFILTER_ACCEPT', 'FACETFILTER_INFOBAR_FILTERED_BY', 'FACETFILTER_INFOBAR_NO_FILTERS', 'FACETFILTER_INFOBAR_AND', 'FACETFILTER_INFOBAR_AFTER_AND', 'FACETFILTER_ARIA_FACET_FILTER', 'FACETFILTERLIST_ARIA_POSITION', 'FACETFILTER_AVAILABLE_FILTER_NAMES', 'FACETFILTER_REMOVE', 'FACETFILTER_ADDFACET', 'FACETFILTER_ARIA_REMOVE']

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
  const singleQuote = String.fromCharCode(39)
  return `${singleQuote}${value.replaceAll('\\', '\\\\').replaceAll(singleQuote, `\\${singleQuote}`).replaceAll('\n', '\\n').replaceAll('\r', '\\r')}${singleQuote}`
}

const locales = { en: Object.fromEntries(read('messagebundle.properties')) }
for (const file of fs.readdirSync(bundles).filter(name => /^messagebundle_[\w-]+\.properties$/.test(name)).sort()) {
  const locale = file.slice('messagebundle_'.length, -'.properties'.length).toLowerCase()
  if (locale.split('_').length <= 2)
    locales[locale] = Object.fromEntries(read(file))
}

const formattedLocales = Object.entries(locales).sort(([a], [b]) => a.localeCompare(b)).map(([locale, messages]) => {
  const entries = Object.entries(messages).sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => `    ${key}: ${quote(value)},`).join('\n')
  const localeKey = /^[a-z_$][\w$]*$/i.test(locale) ? locale : quote(locale)
  return `  ${localeKey}: {\n${entries}\n  },`
}).join('\n')
const source = `/** Generated from pinned OpenUI5 1.153 sap.m message bundles. Run scripts/generate-facet-filter-messages.mjs to refresh. */
export type Ui5FacetFilterMessageKey = 'FACETFILTER_TITLE' | 'FACETFILTER_PREVIOUS' | 'FACETFILTER_NEXT' | 'FACETFILTER_RESET' | 'FACETFILTER_ITEM_SELECTION' | 'FACETFILTER_ALL_SELECTED' | 'FACETFILTER_SEARCH' | 'FACETFILTER_CHECKBOX_ALL' | 'FACETFILTER_ACCEPT' | 'FACETFILTER_INFOBAR_FILTERED_BY' | 'FACETFILTER_INFOBAR_NO_FILTERS' | 'FACETFILTER_INFOBAR_AND' | 'FACETFILTER_INFOBAR_AFTER_AND' | 'FACETFILTER_ARIA_FACET_FILTER' | 'FACETFILTERLIST_ARIA_POSITION' | 'FACETFILTER_AVAILABLE_FILTER_NAMES' | 'FACETFILTER_REMOVE' | 'FACETFILTER_ADDFACET' | 'FACETFILTER_ARIA_REMOVE'

const messages: Record<string, Partial<Record<Ui5FacetFilterMessageKey, string>>> = {
${formattedLocales}
}

function formatMessage(message: string, args: Array<string | number>) {
  return message.replace(/\\{(\\d+)\\}/g, (match, index: string) => args[Number(index)] === undefined ? match : String(args[Number(index)]))
}

export function getUi5FacetFilterMessage(key: Ui5FacetFilterMessageKey, ...args: Array<string | number>) {
  const language = (typeof document !== 'undefined' ? document.documentElement.lang : '')
    || (typeof navigator !== 'undefined' ? navigator.language : '')
  const normalized = language.trim().replaceAll('_', '-').toLowerCase()
  const candidates = [normalized.replaceAll('-', '_'), normalized.split('-')[0] || 'en', 'en']
  for (const candidate of candidates) {
    const message = messages[candidate]?.[key]
    if (message)
      return formatMessage(message, args)
  }
  return formatMessage(messages.en?.[key] ?? key, args)
}
`
fs.writeFileSync(output, source, 'utf8')
console.log(`Generated ${path.relative(root, output)} for ${Object.keys(locales).length} locales.`)
