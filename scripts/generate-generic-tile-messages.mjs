import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const bundles = process.env.UI5_BUNDLES || path.join(root, 'references/openui5/src/sap.m/src/sap/m')
const output = path.join(root, 'packages/ui5-vue/src/ui5GenericTileMessages.ts')
const keys = [
  'ACTION_TILE_SIZE',
  'GENERICTILE_ACTIONS_ARIA_TEXT',
  'GENERICTILE_BADGE_APP',
  'GENERICTILE_LINK_TILE_CONTENT_DESCRIPTION',
  'GENERIC_TILE_ACTION_FLAT_SIZE',
  'GENERIC_TILE_ACTION_FLAT_WIDE_SIZE',
  'GENERIC_TILE_ACTION_ROLE_DESCRIPTION',
  'GENERIC_TILE_ACTION_WIDE_SIZE',
  'GENERIC_TILE_LINK',
  'GENERIC_TILE_LINE_SIZE',
  'GENERIC_TILE_NAVIGATIONAL_FLAT_SIZE',
  'GENERIC_TILE_NAVIGATIONAL_FLAT_WIDE_SIZE',
  'GENERIC_TILE_NAVIGATIONAL_ROLE_DESCRIPTION',
  'GENERIC_TILE_NAVIGATIONAL_WIDE_SIZE',
  'INFOTILE_CANNOT_LOAD_TILE',
  'INFOTILE_LOADING',
  'GENERICTILE_MORE_ACTIONBUTTON_TEXT',
  'GENERICTILE_REMOVEBUTTON_TEXT',
  'SLIDETILE',
  'SLIDETILEPAUSE',
  'SLIDETILEPLAY',
  'SLIDETILERADIOBUTTON',
  'SLIDETILE_ACTIVATE',
  'SLIDETILE_INSTANCE_FOCUS_PAUSE',
  'SLIDETILE_INSTANCE_FOCUS_SCROLL',
  'SLIDETILE_MULTIPLE_CONTENT',
  'SLIDETILE_NEXT',
  'SLIDETILE_PREVIOUS',
  'SLIDETILE_SCROLL_BACK',
  'SLIDETILE_SCROLL_FORWARD',
  'SLIDETILE_TOGGLE_SLIDING',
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
  return Object.fromEntries(found)
}

function quote(value) {
  const singleQuote = String.fromCharCode(39)
  return `${singleQuote}${value.replaceAll('\\', '\\\\').replaceAll(singleQuote, `\\${singleQuote}`).replaceAll('\n', '\\n').replaceAll('\r', '\\r')}${singleQuote}`
}

const locales = { en: read('messagebundle.properties') }
for (const file of fs.readdirSync(bundles).filter(name => /^messagebundle_[\w-]+\.properties$/.test(name)).sort()) {
  const locale = file.slice('messagebundle_'.length, -'.properties'.length).toLowerCase()
  if (locale.split('_').length <= 2)
    locales[locale] = read(file)
}

const formattedLocales = Object.entries(locales).sort(([a], [b]) => a.localeCompare(b)).map(([locale, messages]) => {
  const entries = Object.entries(messages).sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => `    ${key}: ${quote(value)},`).join('\n')
  const localeKey = /^[a-z_$][\w$]*$/i.test(locale) ? locale : quote(locale)
  return `  ${localeKey}: {\n${entries}\n  },`
}).join('\n')
const type = keys.map(key => `'${key}'`).join(' | ')
const source = `/** Generated from pinned OpenUI5 1.153 sap.m message bundles. Run scripts/generate-generic-tile-messages.mjs to refresh. */
export type Ui5GenericTileMessageKey = ${type}

const messages: Record<string, Partial<Record<Ui5GenericTileMessageKey, string>>> = {
${formattedLocales}
}

export function getUi5GenericTileMessage(key: Ui5GenericTileMessageKey) {
  const language = (typeof document !== 'undefined' ? document.documentElement.lang : '')
    || (typeof navigator !== 'undefined' ? navigator.language : '')
  const normalized = language.trim().replaceAll('_', '-').toLowerCase()
  const candidates = [normalized.replaceAll('-', '_'), normalized.split('-')[0] || 'en', 'en']
  for (const candidate of candidates) {
    const message = messages[candidate]?.[key]
    if (message)
      return message
  }
  return messages.en?.[key] ?? key
}
`
fs.writeFileSync(output, source, 'utf8')
console.log(`Generated ${path.relative(root, output)} for ${Object.keys(locales).length} locales.`)
