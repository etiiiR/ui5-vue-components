import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const bundles = path.join(root, 'references/openui5/src/sap.m/src/sap/m')
const output = path.join(root, 'packages/ui5-vue/src/ui5OverflowToolbarMessages.ts')
const key = 'OVERFLOW_TOOLBAR_TOGGLE_BUTTON_TOOLTIP'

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
  for (const line of fs.readFileSync(path.join(bundles, file), 'utf8').split(/\r?\n/)) {
    if (!line || /^[\s#!]/.test(line))
      continue
    const separator = line.search(/(?<!\\)[=:\s]/)
    if (separator >= 0 && line.slice(0, separator).trim() === key)
      return decode(line.slice(separator + 1).replace(/^\s*/, ''))
  }
}

function quote(value) {
  const singleQuote = String.fromCharCode(39)
  return `${singleQuote}${value.replaceAll('\\', '\\\\').replaceAll(singleQuote, `\\${singleQuote}`).replaceAll('\n', '\\n').replaceAll('\r', '\\r')}${singleQuote}`
}

const locales = { en: read('messagebundle.properties') }
for (const file of fs.readdirSync(bundles).filter(name => /^messagebundle_[\w-]+\.properties$/.test(name)).sort()) {
  const locale = file.slice('messagebundle_'.length, -'.properties'.length).toLowerCase()
  if (locale.split('_').length <= 2) {
    const value = read(file)
    if (value)
      locales[locale] = value
  }
}

const entries = Object.entries(locales).sort(([a], [b]) => a.localeCompare(b)).map(([locale, value]) => {
  const localeKey = /^[a-z_$][\w$]*$/i.test(locale) ? locale : quote(locale)
  return `  ${localeKey}: ${quote(value)},`
}).join('\n')
const source = `/** Generated from pinned OpenUI5 1.153 sap.m message bundles. Run scripts/generate-overflow-toolbar-messages.mjs to refresh. */
const messages: Record<string, string> = {
${entries}
}

export function getUi5OverflowToolbarToggleButtonTooltip(language?: string) {
  const resolvedLanguage = language || (typeof document !== 'undefined' ? document.documentElement.lang : '')
    || (typeof navigator !== 'undefined' ? navigator.language : '')
  const normalized = resolvedLanguage.trim().replaceAll('_', '-').toLowerCase()
  const candidates = [normalized.replaceAll('-', '_'), normalized.split('-')[0] || 'en', 'en']
  for (const candidate of candidates) {
    const message = messages[candidate]
    if (message)
      return message
  }
  return messages.en ?? 'Additional options'
}
`
fs.writeFileSync(output, source, 'utf8')
console.log(`Generated ${path.relative(root, output)} for ${Object.keys(locales).length} locales.`)
