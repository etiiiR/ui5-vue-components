import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const bundles = path.join(root, 'references/openui5/src/sap.m/src/sap/m')
const output = path.join(root, 'packages/ui5-vue/src/ui5DatePickerPopoverMessages.ts')
const keys = [
  'DATEPICKER_DEFAULT_TITLE',
  'DATEPICKER_MONTH_POPOVER_ACCESSIBLE_NAME',
  'DATEPICKER_POPOVER_ACCESSIBLE_NAME',
  'DATEPICKER_YEAR_POPOVER_ACCESSIBLE_NAME',
  'DIALOG_REGION_FOOTER',
  'OPEN_PICKER_TEXT',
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
  return `'${value.replaceAll('\\', '\\\\').replaceAll(String.fromCharCode(39), String.fromCharCode(92, 39)).replaceAll('\n', '\\n').replaceAll('\r', '\\r').replaceAll('\t', '\\t')}'`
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
const source = `/** Generated from pinned OpenUI5 1.153 sap.m message bundles. Run scripts/generate-datepicker-popover-messages.mjs to refresh. */
export const ui5DatePickerPopoverMessageKeys = [
${formattedKeys}
] as const
export type Ui5DatePickerPopoverMessageKey = typeof ui5DatePickerPopoverMessageKeys[number]

export const ui5DatePickerPopoverMessages: Record<string, Partial<Record<Ui5DatePickerPopoverMessageKey, string>>> = {
${formattedLocales}
}

export function getUi5DatePickerPopoverMessage(locale: string | null | undefined, key: Ui5DatePickerPopoverMessageKey, ...arguments_: string[]) {
  const normalized = (locale || 'en').replaceAll('-', '_').toLowerCase()
  const language = normalized.split('_')[0] || 'en'
  const message = ui5DatePickerPopoverMessages[normalized]?.[key] ?? ui5DatePickerPopoverMessages[language]?.[key] ?? ui5DatePickerPopoverMessages.en?.[key] ?? key
  return arguments_.reduce((value, argument, index) => value.replaceAll(\`{\${index}}\`, argument), message)
}
`
fs.writeFileSync(output, source, 'utf8')
console.log(`Generated ${path.relative(root, output)} from ${Object.keys(locales).length} pinned OpenUI5 locales.`)
