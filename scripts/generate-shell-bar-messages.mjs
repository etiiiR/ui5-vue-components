import { writeFile } from 'node:fs/promises'
import { openUi5Bundle, openUi5MessageLocales } from './openui5-message-bundles.mjs'

const keys = [
  'SHELLBAR_CONTAINER_LABEL',
  'SHELLBAR_LOGO_TOOLTIP',
  'SHELLBAR_COPILOT_TOOLTIP',
  'SHELLBAR_SEARCH_TOOLTIP',
  'SHELLBAR_NOTIFICATIONS_TOOLTIP',
  'SHELLBAR_PROFILE_TOOLTIP',
  'SHELLBAR_PRODUCTS_TOOLTIP',
  'SHELLBAR_BACK_TOOLTIP',
  'SHELLBAR_MENU_TOOLTIP',
]
const locales = await Promise.all(openUi5MessageLocales.map(async (locale) => {
  const upstream = await openUi5Bundle('sap/f', locale)
  return [locale.toLowerCase(), Object.fromEntries(keys.flatMap(key =>
    upstream[key] ? [[key, upstream[key]]] : [],
  ))]
}))
const messages = Object.fromEntries(locales.filter(([, bundle]) => Object.keys(bundle).length))
await writeFile(new URL('../packages/ui5-vue/src/ui5ShellBarMessages.ts', import.meta.url), `// Modified from OpenUI5 1.153.0 sap.f (Apache-2.0). Refresh with scripts/generate-shell-bar-messages.mjs.
export const ui5ShellBarMessageKeys = [
  'SHELLBAR_CONTAINER_LABEL',
  'SHELLBAR_LOGO_TOOLTIP',
  'SHELLBAR_COPILOT_TOOLTIP',
  'SHELLBAR_SEARCH_TOOLTIP',
  'SHELLBAR_NOTIFICATIONS_TOOLTIP',
  'SHELLBAR_PROFILE_TOOLTIP',
  'SHELLBAR_PRODUCTS_TOOLTIP',
  'SHELLBAR_BACK_TOOLTIP',
  'SHELLBAR_MENU_TOOLTIP',
] as const
export type Ui5ShellBarMessageKey = typeof ui5ShellBarMessageKeys[number]

export const ui5ShellBarMessages: Record<string, Partial<Record<Ui5ShellBarMessageKey, string>>> = ${JSON.stringify(messages, null, 2)}

export function getUi5ShellBarMessage(key: Ui5ShellBarMessageKey, locale?: string | null) {
  const language_ = locale ?? ((typeof document !== 'undefined' ? document.documentElement.lang : '') || (typeof navigator !== 'undefined' ? navigator.language : ''))
  const normalized = (language_ || 'en').replaceAll('-', '_').toLowerCase()
  const language = normalized.split('_')[0] || 'en'
  return ui5ShellBarMessages[normalized]?.[key] ?? ui5ShellBarMessages[language]?.[key] ?? ui5ShellBarMessages.en?.[key] ?? key
}
`)
