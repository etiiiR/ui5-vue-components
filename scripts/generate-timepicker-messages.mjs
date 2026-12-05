import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const bundles = process.env.UI5_BUNDLES || path.join(root, 'references/openui5/src/sap.m/src/sap/m')
const output = path.join(root, 'packages/ui5-vue/src/ui5TimePickerMessages.ts')
const keys = [
  'ACC_CTR_TYPE_TIMEINPUT',
  'ELEMENT_REQUIRED',
  'OPEN_PICKER_TEXT',
  'TIMEPICKER_CANCEL',
  'TIMEPICKER_DEFAULT_TITLE',
  'TIMEPICKER_LBL_AMPM',
  'TIMEPICKER_LBL_HOURS',
  'TIMEPICKER_LBL_MINUTES',
  'TIMEPICKER_LBL_SECONDS',
  'TIMEPICKER_SET',
  'TIMEPICKER_SCREENREADER_TAG',
  'TIMEPICKER_TOGGLE_INPUT_VIEW_DESC',
  'TIMEPICKER_TOGGLE_INPUT_VIEW_LABEL',
  'TIMEPICKER_TOGGLE_TO_CLOCK',
  'TIMEPICKER_TOGGLE_TO_KEYBOARD',
  'TIMEPICKER_TOOLTIP_NOW',
  'TIMEPICKER_TOOLTIP_UP',
  'TIMEPICKER_TOOLTIP_DOWN',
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
    if (!keys.includes(key))
      continue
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
const source = `/** Generated from pinned OpenUI5 1.153 sap.m message bundles. Run scripts/generate-timepicker-messages.mjs to refresh. */
export const ui5TimePickerMessageKeys = [
${formattedKeys}
] as const
export type Ui5TimePickerMessageKey = typeof ui5TimePickerMessageKeys[number]

export const ui5TimePickerMessages: Record<string, Partial<Record<Ui5TimePickerMessageKey, string>>> = {
${formattedLocales}
}

export function getUi5TimePickerMessage(locale: string | null | undefined, key: Ui5TimePickerMessageKey) {
  const normalized = (locale || 'en').replaceAll('-', '_').toLowerCase()
  const language = normalized.split('_')[0] || 'en'
  return ui5TimePickerMessages[normalized]?.[key] ?? ui5TimePickerMessages[language]?.[key] ?? ui5TimePickerMessages.en?.[key] ?? key
}
`
fs.writeFileSync(output, source, 'utf8')
console.log(`Generated ${path.relative(root, output)} from ${Object.keys(locales).length} pinned OpenUI5 locales.`)
