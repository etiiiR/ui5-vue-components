import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const bundles = path.join(root, 'references/openui5/src/sap.m/src/sap/m')
const output = path.join(root, 'packages/ui5-vue/src/ui5IllustratedMessageMessages.ts')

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
  const messages = new Map()
  for (const line of fs.readFileSync(path.join(bundles, file), 'utf8').split(/\r?\n/)) {
    if (!line || /^[\s#!]/.test(line))
      continue
    const separator = line.search(/(?<!\\)[=:\s]/)
    if (separator < 0)
      continue
    const key = line.slice(0, separator).trim()
    if (/^IllustratedMessage_(?:TITLE|DESCRIPTION)_/.test(key) || key === 'ACC_CTR_ILLUSTRATED_MESSAGE')
      messages.set(key, decode(line.slice(separator + 1).replace(/^\s*/, '')))
  }
  return messages
}

function quote(value) {
  const singleQuote = String.fromCharCode(39)
  return `${singleQuote}${value.replaceAll('\\', '\\\\').replaceAll(singleQuote, `\\${singleQuote}`).replaceAll('\n', '\\n').replaceAll('\r', '\\r')}${singleQuote}`
}

const locales = { en: Object.fromEntries(read('messagebundle_en.properties')) }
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
const source = `/** Generated from pinned OpenUI5 1.153 sap.m message bundles. Run scripts/generate-illustrated-message-messages.mjs to refresh. */
export const ui5IllustratedMessageMessages: Record<string, Record<string, string>> = {
${formattedLocales}
}

export function getUi5IllustratedMessageMessage(locale: string | null | undefined, key: string) {
  const normalized = (locale || 'en').replaceAll('-', '_').toLowerCase()
  const language = normalized.split('_')[0] || 'en'
  return ui5IllustratedMessageMessages[normalized]?.[key] ?? ui5IllustratedMessageMessages[language]?.[key] ?? ui5IllustratedMessageMessages.en?.[key] ?? ''
}
`
fs.writeFileSync(output, source, 'utf8')
console.log(`Generated ${path.relative(root, output)} from ${Object.keys(locales).length} pinned OpenUI5 locales.`)
