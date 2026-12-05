import { writeFile } from 'node:fs/promises'
import { openUi5Bundle, openUi5MessageLocales } from './openui5-message-bundles.mjs'

const keys = [
  'SIDEPANEL_CLOSE_BUTTON_TEXT',
  'SIDEPANEL_EXPAND_BUTTON_TEXT',
  'SIDEPANEL_COLLAPSE_BUTTON_TEXT',
  'SIDEPANEL_MORE_ACTIONS_TEXT',
  'SIDEPANEL_SHOW_LESS_TEXT',
  'SIDEPANEL_CONTENT_ARIA_LABEL',
  'SIDEPANEL_NAV_ITEM_SELECTED',
  'SIDEPANEL_DEFAULT_ARIA_LABEL',
  'SIDEPANEL_CONTEXTMENU_MINIMUM_WIDTH',
  'SIDEPANEL_CONTEXTMENU_DEFAULT_WIDTH',
  'SIDEPANEL_CONTEXTMENU_MAXIMUM_WIDTH',
  'SIDEPANEL_RESIZE_SPLITTER_TITLE',
]
const locales = await Promise.all(openUi5MessageLocales.map(async (locale) => {
  const upstream = await openUi5Bundle('sap/f', locale)
  return [locale.toLowerCase(), Object.fromEntries(keys.flatMap(key =>
    upstream[key] ? [[key, upstream[key]]] : [],
  ))]
}))
const messages = Object.fromEntries(locales.filter(([, bundle]) => Object.keys(bundle).length))
await writeFile(new URL('../packages/ui5-vue/src/ui5SidePanelMessages.ts', import.meta.url), `// Modified from OpenUI5 1.153.0 sap.f (Apache-2.0). Refresh with scripts/generate-side-panel-messages.mjs.
export const ui5SidePanelMessageKeys = [
  'SIDEPANEL_CLOSE_BUTTON_TEXT',
  'SIDEPANEL_EXPAND_BUTTON_TEXT',
  'SIDEPANEL_COLLAPSE_BUTTON_TEXT',
  'SIDEPANEL_MORE_ACTIONS_TEXT',
  'SIDEPANEL_SHOW_LESS_TEXT',
  'SIDEPANEL_CONTENT_ARIA_LABEL',
  'SIDEPANEL_NAV_ITEM_SELECTED',
  'SIDEPANEL_DEFAULT_ARIA_LABEL',
  'SIDEPANEL_CONTEXTMENU_MINIMUM_WIDTH',
  'SIDEPANEL_CONTEXTMENU_DEFAULT_WIDTH',
  'SIDEPANEL_CONTEXTMENU_MAXIMUM_WIDTH',
  'SIDEPANEL_RESIZE_SPLITTER_TITLE',
] as const
export type Ui5SidePanelMessageKey = typeof ui5SidePanelMessageKeys[number]

export const ui5SidePanelMessages: Record<string, Partial<Record<Ui5SidePanelMessageKey, string>>> = ${JSON.stringify(messages, null, 2)}

export function getUi5SidePanelMessage(key: Ui5SidePanelMessageKey, locale?: string | null) {
  const language_ = locale ?? ((typeof document !== 'undefined' ? document.documentElement.lang : '') || (typeof navigator !== 'undefined' ? navigator.language : ''))
  const normalized = (language_ || 'en').replaceAll('-', '_').toLowerCase()
  const language = normalized.split('_')[0] || 'en'
  return ui5SidePanelMessages[normalized]?.[key] ?? ui5SidePanelMessages[language]?.[key] ?? ui5SidePanelMessages.en?.[key] ?? key
}
`)
