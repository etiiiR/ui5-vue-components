import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const bundles = path.join(root, 'references/openui5/src/sap.ui.unified/src/sap/ui/unified')
const output = path.join(root, 'packages/ui5-vue/src/ui5CalendarAccessibilityMessages.ts')
const keys = [
  'CALENDAR_START_DATE',
  'CALENDAR_END_DATE',
  'CALENDAR_MONTH_PICKER_OPEN_HINT',
  'CALENDAR_YEAR_PICKER_OPEN_HINT',
  'CALENDAR_YEAR_RANGE_PICKER_OPEN_HINT',
  'MONTH_PICKER',
  'YEAR_PICKER',
  'YEAR_RANGE_PICKER',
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
  return `'${value.replaceAll('\\', '\\\\').replaceAll('\'', '\\\'').replaceAll('\n', '\\n').replaceAll('\r', '\\r')}'`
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

const source = `/** Generated from pinned OpenUI5 1.153 sap.ui.unified message bundles. Run scripts/generate-calendar-accessibility-messages.mjs to refresh. */
export const ui5CalendarAccessibilityMessageKeys = [
${formattedKeys}
] as const
export type Ui5CalendarAccessibilityMessageKey = typeof ui5CalendarAccessibilityMessageKeys[number]

export const ui5CalendarAccessibilityMessages: Record<string, Partial<Record<Ui5CalendarAccessibilityMessageKey, string>>> = {
${formattedLocales}
}

export function getUi5CalendarAccessibilityMessage(locale: string | null | undefined, key: Ui5CalendarAccessibilityMessageKey) {
  const normalized = (locale || 'en').replaceAll('-', '_').toLowerCase()
  const language = normalized.split('_')[0] || 'en'
  return ui5CalendarAccessibilityMessages[normalized]?.[key] ?? ui5CalendarAccessibilityMessages[language]?.[key] ?? ui5CalendarAccessibilityMessages.en?.[key] ?? key
}
`

fs.writeFileSync(output, source, 'utf8')
console.log(`Generated ${path.relative(root, output)} from ${Object.keys(locales).length} pinned OpenUI5 locales.`)
