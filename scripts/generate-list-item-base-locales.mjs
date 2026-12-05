import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const bundleDirectory = process.env.UI5_BUNDLES || path.join(repositoryRoot, 'references/openui5/src/sap.m/src/sap/m')
const outputFile = path.join(repositoryRoot, 'packages/ui5-vue/src/ui5ListItemBaseLocaleData.ts')
const messageKeys = [
  'ACC_CTR_TYPE_LISTITEM',
  'LIST_ITEM_SELECTED',
  'LIST_ITEM_SELECTION',
  'LIST_ITEM_NOT_SELECTED',
  'LIST_ITEM_UNREAD',
  'LIST_ITEM_NAVIGATION',
  'LIST_ITEM_ACTIVE',
  'LIST_ITEM_COUNTER',
  'LIST_ITEM_STATE_INFORMATION',
  'LIST_ITEM_STATE_ERROR',
  'LIST_ITEM_STATE_WARNING',
  'LIST_ITEM_STATE_SUCCESS',
  'LIST_ITEM_EDIT',
  'LIST_ITEM_DELETE',
  'LIST_ITEM_ACTION_MORE',
  'LIST_ITEM_NAVIGATION_ICON',
  'TABLE_GROUP_ROW',
  'LIST_ITEM_GROUP_HEADER',
  'TREE_ITEM_EXPAND_NODE',
  'TREE_ITEM_COLLAPSE_NODE',
  'ACC_CTR_TYPE_TREEITEM',
]

function decodePropertiesValue(value) {
  return value
    .replace(/\\u([\dA-Fa-f]{4})/g, (_, hex) => String.fromCharCode(Number.parseInt(hex, 16)))
    .replace(/\\t/g, '\t')
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\f/g, '\f')
    .replace(/\\([\\:=#! ])/g, '$1')
}

function readBundle(fileName) {
  const messages = new Map()
  for (const line of fs.readFileSync(path.join(bundleDirectory, fileName), 'utf8').split(/\r?\n/)) {
    if (!line || /^[\s#!]/.test(line))
      continue
    const separator = line.search(/(?<!\\)[=:\s]/)
    if (separator < 0)
      continue
    const key = line.slice(0, separator).trim()
    if (!messageKeys.includes(key))
      continue
    const value = line.slice(separator + 1).replace(/^\s*/, '')
    messages.set(key, decodePropertiesValue(value))
  }
  return messages
}

function quoteString(value) {
  return `'${value.replaceAll('\\', '\\\\').replaceAll(String.fromCharCode(39), `\\${String.fromCharCode(39)}`).replaceAll('\n', '\\n').replaceAll('\r', '\\r')}'`
}

const locales = { en: Object.fromEntries(readBundle('messagebundle.properties')) }
for (const fileName of fs.readdirSync(bundleDirectory).filter(name => /^messagebundle_[\w-]+\.properties$/.test(name)).sort()) {
  const locale = fileName.slice('messagebundle_'.length, -'.properties'.length).toLowerCase()
  if (locale.split('_').length > 2)
    continue
  locales[locale] = Object.fromEntries(readBundle(fileName))
}

const formattedLocales = Object.entries(locales).sort(([left], [right]) => left.localeCompare(right)).map(([locale, messages]) => {
  const entries = Object.entries(messages).sort(([left], [right]) => left.localeCompare(right)).map(([key, value]) => `    ${key}: ${quoteString(value)},`).join('\n')
  return `  ${locale}: {\n${entries}\n  },`
}).join('\n')
const formattedKeys = [...messageKeys].sort().map(key => `  '${key}',`).join('\n')
const source = `/** Generated from the pinned OpenUI5 sap.m message bundles. Run scripts/generate-list-item-base-locales.mjs to refresh. */
export const ui5ListItemBaseMessageKeys = [
${formattedKeys}
] as const
export type Ui5ListItemBaseMessageKey = typeof ui5ListItemBaseMessageKeys[number]

export const ui5ListItemBaseMessages: Record<string, Partial<Record<Ui5ListItemBaseMessageKey, string>>> = {
${formattedLocales}
}
`
fs.writeFileSync(outputFile, source, 'utf8')
console.log(`Generated ${path.relative(repositoryRoot, outputFile)} for ${Object.keys(locales).length} locales.`)
