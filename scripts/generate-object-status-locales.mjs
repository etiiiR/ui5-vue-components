import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const bundleDirectories = [
  path.join(repositoryRoot, 'references/openui5/src/sap.m/src/sap/m'),
  path.join(repositoryRoot, 'references/openui5/src/sap.ui.core/src/sap/ui/core'),
]
const outputFile = path.join(repositoryRoot, 'packages/ui5-vue/src/ui5ObjectStatusLocaleData.ts')
const messageKeys = [
  'ACC_CTR_TYPE_LIST',
  'ACC_CTR_TYPE_TREE',
  'ACC_CTR_TYPE_STEPINPUT',
  'ACC_CTR_TYPE_SWITCH',
  'ACC_CTR_TYPE_RATING',
  'BUSY_TEXT',
  'EMPTY_INDICATOR_TEXT',
  'INPUT_AVALIABLE_VALUES',
  'INPUT_SUGGESTIONS_SHOW_ALL',
  'INPUT_VALUEHELP_BUTTON',
  'SWITCH_OFF',
  'SWITCH_ON',
  'SWITCH_ARIA_ACCEPT',
  'SWITCH_ARIA_REJECT',
  'CONTROL_READONLY',
  'CONTROL_DISABLED',
  'CONTROL_IN_COLUMN_REQUIRED',
  'DATEPICKER_HZ_DAY_LABEL',
  'DATEPICKER_HZ_DAY_OUT_OF_RANGE',
  'DATEPICKER_HZ_MONTH_LABEL',
  'DATEPICKER_HZ_MONTH_OUT_OF_RANGE',
  'DATEPICKER_HZ_YEAR_LABEL',
  'DATEPICKER_HZ_YEAR_OUT_OF_RANGE',
  'GENERICTAG_ARIA_VALUE_STATE_ERROR',
  'GENERICTAG_ARIA_VALUE_STATE_INFORMATION',
  'GENERICTAG_ARIA_VALUE_STATE_SUCCESS',
  'GENERICTAG_ARIA_VALUE_STATE_WARNING',
  'GENERICTAG_ROLEDESCRIPTION',
  'NUMERICCONTENT_DEVIATION_DOWN',
  'NUMERICCONTENT_DEVIATION_UP',
  'NUMERIC_CONTENT_ROLE_DESCRIPTION',
  'SEMANTIC_COLOR_CRITICAL',
  'SEMANTIC_COLOR_ERROR',
  'SEMANTIC_COLOR_GOOD',
  'SEMANTIC_COLOR_NEUTRAL',
  'INDICATION_STATE_INDICATION01',
  'INDICATION_STATE_INDICATION02',
  'INDICATION_STATE_INDICATION03',
  'INDICATION_STATE_INDICATION04',
  'INDICATION_STATE_INDICATION05',
  'INDICATION_STATE_INDICATION06',
  'INDICATION_STATE_INDICATION07',
  'INDICATION_STATE_INDICATION08',
  'INDICATION_STATE_INDICATION09',
  'INDICATION_STATE_INDICATION10',
  'INDICATION_STATE_INDICATION11',
  'INDICATION_STATE_INDICATION12',
  'INDICATION_STATE_INDICATION13',
  'INDICATION_STATE_INDICATION14',
  'INDICATION_STATE_INDICATION15',
  'INDICATION_STATE_INDICATION16',
  'INDICATION_STATE_INDICATION17',
  'INDICATION_STATE_INDICATION18',
  'INDICATION_STATE_INDICATION19',
  'INDICATION_STATE_INDICATION20',
  'OBJECT_STATUS',
  'OBJECT_STATUS_ACTIVE',
  'OBJECT_STATUS_ICON',
  'PULL2REFRESH_LOADING',
  'PULL2REFRESH_LOADING_LONG',
  'PULL2REFRESH_PULLDOWN',
  'PULL2REFRESH_REFRESH',
  'PULL2REFRESH_RELEASE',
  'LIST_DELETABLE',
  'LIST_GROUPED',
  'LIST_MULTISELECTABLE',
  'LIST_NO_DATA',
  'LOAD_MORE_DATA',
  'LOAD_MORE_DATA_ACC',
  'LOAD_MORE_DATA_ACC_WITH_COUNT',
  'LOAD_MORE_ROWS_ACC_WITH_COUNT',
  'LIST_REQUIRED',
  'LIST_SELECTABLE',
  'LIGHTBOX_ARIA_ENLARGED',
  'LIGHTBOX_CLOSE_BUTTON',
  'LIGHTBOX_IMAGE_ERROR',
  'LIGHTBOX_IMAGE_ERROR_DETAILS',
  'LIGHTBOX_IMAGE_TIMED_OUT',
  'LIGHTBOX_IMAGE_TIMED_OUT_DETAILS',
  'VALUE_STATE_ERROR',
  'VALUE_STATE_INFORMATION',
  'VALUE_STATE_SUCCESS',
  'VALUE_STATE_WARNING',
  'ACC_CTR_STATE_RATING',
  'RATING_INDICATOR_ARIA_ROLEDESCRIPTION',
  'RATING_VALUEARIATEXT',
  'WIZARD_STEP',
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

function readBundle(directory, fileName) {
  const messages = new Map()
  const bundlePath = path.join(directory, fileName)
  if (!fs.existsSync(bundlePath))
    return messages
  for (const line of fs.readFileSync(bundlePath, 'utf8').split(/\r?\n/)) {
    if (!line || /^[\s#!]/.test(line))
      continue
    const separator = line.search(/(?<!\\)[=:\s]/)
    if (separator < 0)
      continue
    const key = line.slice(0, separator).trim()
    if (!messageKeys.includes(key))
      continue
    messages.set(key, decodePropertiesValue(line.slice(separator + 1).replace(/^\s*/, '')))
  }
  return messages
}

function quoteString(value) {
  return `'${value.replaceAll('\\', '\\\\').replaceAll(String.fromCharCode(39), `\\${String.fromCharCode(39)}`).replaceAll('\n', '\\n').replaceAll('\r', '\\r')}'`
}

const locales = new Map([['en', new Map()]])
for (const directory of bundleDirectories) {
  for (const fileName of fs.readdirSync(directory).filter(name => /^messagebundle_[\w-]+\.properties$/.test(name)).sort()) {
    const locale = fileName.slice('messagebundle_'.length, -'.properties'.length).toLowerCase()
    if (locale.split('_').length > 2)
      continue
    if (!locales.has(locale))
      locales.set(locale, new Map())
    const messages = locales.get(locale)
    for (const [key, value] of readBundle(directory, fileName))
      messages.set(key, value)
  }
  for (const [key, value] of readBundle(directory, 'messagebundle.properties'))
    locales.get('en').set(key, value)
}

const formattedLocales = [...locales.entries()].sort(([left], [right]) => left.localeCompare(right)).map(([locale, messages]) => {
  const entries = [...messages.entries()].sort(([left], [right]) => left.localeCompare(right)).map(([key, value]) => `    ${key}: ${quoteString(value)},`).join('\n')
  return `  ${locale}: {\n${entries}\n  },`
}).join('\n')
const formattedKeys = [...messageKeys].sort().map(key => `  '${key}',`).join('\n')
const source = `/** Generated from the pinned OpenUI5 sap.m and sap.ui.core message bundles. Run scripts/generate-object-status-locales.mjs to refresh. */
export const ui5ObjectStatusMessageKeys = [
${formattedKeys}
] as const
export type Ui5ObjectStatusMessageKey = typeof ui5ObjectStatusMessageKeys[number]

export const ui5ObjectStatusMessages: Record<string, Partial<Record<Ui5ObjectStatusMessageKey, string>>> = {
${formattedLocales}
}
`

fs.writeFileSync(outputFile, source)
process.stdout.write(`Generated src\\components\\ui5ObjectStatusLocaleData.ts for ${locales.size} locales.\n`)
