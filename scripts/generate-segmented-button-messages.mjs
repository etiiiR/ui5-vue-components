import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const bundles = path.join(root, 'references/openui5/src/sap.m/src/sap/m')
const output = path.join(root, 'packages/ui5-vue/src/ui5SegmentedButtonMessages.ts')
const key = 'SEGMENTEDBUTTON_SELECTION'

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
    if (separator < 0 || line.slice(0, separator).trim() !== key)
      continue
    return decode(line.slice(separator + 1).replace(/^\s*/, ''))
  }
  return undefined
}

function quote(value) {
  return `'${value.replaceAll('\\', '\\\\').replaceAll('\'', '\\\'').replaceAll('\n', '\\n').replaceAll('\r', '\\r')}'`
}

const locales = { en: read('messagebundle.properties') }
for (const file of fs.readdirSync(bundles).filter(name => /^messagebundle_[\w-]+\.properties$/.test(name)).sort()) {
  const locale = file.slice('messagebundle_'.length, -'.properties'.length).toLowerCase()
  const message = read(file)
  if (message && locale.split('_').length <= 2)
    locales[locale] = message
}

const entries = Object.entries(locales).sort(([left], [right]) => left.localeCompare(right)).map(([locale, message]) => `  ${locale}: ${quote(message)},`).join('\n')

const source = `/** Generated from pinned OpenUI5 1.153 sap.m message bundles. Run scripts/generate-segmented-button-messages.mjs to refresh. */
const messages: Readonly<Record<string, string>> = {
${entries}
}

export function getUi5SegmentedButtonSelectionMessage(locale: string): string {
  const normalized = locale.trim().replaceAll('_', '-').toLowerCase()
  const language = normalized.split('-')[0] || 'en'
  const alias = language === 'he' ? 'iw' : language === 'nb' ? 'no' : language
  const localeFallback = language === 'zh' ? (normalized.includes('hant') || /-(?:tw|hk|mo)$/.test(normalized) ? 'zh_tw' : 'zh_cn') : undefined
  return messages[normalized.replaceAll('-', '_')] ?? messages[localeFallback ?? alias] ?? messages.en!
}
`

fs.writeFileSync(output, source, 'utf8')
console.log(`Generated ${path.relative(root, output)} from ${entries ? Object.keys(locales).length : 0} pinned OpenUI5 locales.`)
