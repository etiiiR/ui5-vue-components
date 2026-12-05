import { writeFile } from 'node:fs/promises'
import { openUi5Bundle, openUi5MessageLocales } from './openui5-message-bundles.mjs'

const keys = [
  'FILEUPLOADER_BUTTON_TEXT',
  'FILEUPLOADER_ACC_TEXT',
  'FILEUPLOADER_ROLE_DESCRIPTION',
  'FILEUPLOADER_DEFAULT_PLACEHOLDER',
  'FILEUPLOADER_DEFAULT_MULTIPLE_PLACEHOLDER',
  'FILEUPLOADER_VALUE_HELP_TOOLTIP',
  'FILEUPLOADER_CLEAR_ICON_TOOLTIP',
  'FILEUPLOADER_VALUE_STATE_ERROR',
  'FILEUPLOADER_VALUE_STATE_WARNING',
  'FILEUPLOADER_VALUE_STATE_SUCCESS',
  'FILEUPLOADER_VALUE_STATE_INFORMATION',
]
const locales = await Promise.all(openUi5MessageLocales.map(async (locale) => {
  const upstream = await openUi5Bundle('sap/ui/unified', locale)
  return [locale.toLowerCase(), Object.fromEntries(keys.flatMap(key =>
    upstream[key] ? [[key, upstream[key]]] : [],
  ))]
}))
const messages = Object.fromEntries(locales.filter(([, bundle]) => Object.keys(bundle).length))
await writeFile(new URL('../packages/ui5-vue/src/ui5FileUploaderMessages.ts', import.meta.url), `// Modified from OpenUI5 1.153.0 sap.ui.unified (Apache-2.0). Refresh with scripts/generate-file-uploader-messages.mjs.
export const ui5FileUploaderMessageKeys = [
  'FILEUPLOADER_BUTTON_TEXT',
  'FILEUPLOADER_ACC_TEXT',
  'FILEUPLOADER_ROLE_DESCRIPTION',
  'FILEUPLOADER_DEFAULT_PLACEHOLDER',
  'FILEUPLOADER_DEFAULT_MULTIPLE_PLACEHOLDER',
  'FILEUPLOADER_VALUE_HELP_TOOLTIP',
  'FILEUPLOADER_CLEAR_ICON_TOOLTIP',
  'FILEUPLOADER_VALUE_STATE_ERROR',
  'FILEUPLOADER_VALUE_STATE_WARNING',
  'FILEUPLOADER_VALUE_STATE_SUCCESS',
  'FILEUPLOADER_VALUE_STATE_INFORMATION',
] as const
export type Ui5FileUploaderMessageKey = typeof ui5FileUploaderMessageKeys[number]

export const ui5FileUploaderMessages: Record<string, Partial<Record<Ui5FileUploaderMessageKey, string>>> = ${JSON.stringify(messages, null, 2)}

export function getUi5FileUploaderMessage(key: Ui5FileUploaderMessageKey, locale?: string | null) {
  const language_ = locale ?? ((typeof document !== 'undefined' ? document.documentElement.lang : '') || (typeof navigator !== 'undefined' ? navigator.language : ''))
  const normalized = (language_ || 'en').replaceAll('-', '_').toLowerCase()
  const language = normalized.split('_')[0] || 'en'
  return ui5FileUploaderMessages[normalized]?.[key] ?? ui5FileUploaderMessages[language]?.[key] ?? ui5FileUploaderMessages.en?.[key] ?? key
}
`)
