import { writeFile } from 'node:fs/promises'
import { openUi5Bundle, openUi5MessageLocales } from './openui5-message-bundles.mjs'

const keys = ['MESSAGE_PAGE_ROLE_DESCRIPTION', 'MESSAGE_PAGE_TEXT', 'MESSAGE_PAGE_DESCRIPTION', 'PAGE_NAVBUTTON_TEXT', 'PLANNING_CALENDAR_LEGEND_ITEMS_HEADER', 'PLANNING_CALENDAR_LEGEND_APPOINTMENT_ITEMS_HEADER', 'TABLETITLE_SELECTED_ROW_COUNT_EXT', 'TABLETITLE_SELECTED_ROW_COUNT_COMP', 'TABLETITLE_SELECTED_COUNT_ONLY', 'SEMANTIC_CONTROL_EDIT', 'SEMANTIC_CONTROL_SAVE', 'SEMANTIC_CONTROL_DELETE', 'SEMANTIC_CONTROL_CANCEL', 'SEMANTIC_CONTROL_FORWARD', 'SEMANTIC_CONTROL_OPEN_IN', 'SEMANTIC_CONTROL_SORT', 'SEMANTIC_CONTROL_FILTER', 'SEMANTIC_CONTROL_GROUP', 'SEMANTIC_CONTROL_FLAG', 'SEMANTIC_CONTROL_FAVORITE', 'SEMANTIC_CONTROL_ADD', 'SEMANTIC_CONTROL_SEND_EMAIL', 'SEMANTIC_CONTROL_DISCUSS_IN_WORK_ZONE', 'SEMANTIC_CONTROL_SHARE_ON_WORK_ZONE', 'SEMANTIC_CONTROL_SEND_MESSAGE', 'SEMANTIC_CONTROL_SAVE_AS_TILE', 'SEMANTIC_CONTROL_PRINT', 'SEMANTIC_CONTROL_MULTI_SELECT', 'SEMANTIC_CONTROL_MULTI_SELECT_CANCEL', 'SEMANTIC_CONTROL_MESSAGES_INDICATOR', 'SEMANTIC_CONTROL_ACTION_SHARE', 'SEMANTIC_DETAIL_PAGE_TITLE', 'SEMANTIC_MASTER_PAGE_TITLE', 'FACETFILTER_SEARCH']
const locales = await Promise.all(openUi5MessageLocales.map(async (locale) => {
  const upstream = await openUi5Bundle('sap/m', locale)
  return [locale.toLowerCase(), Object.fromEntries(keys.flatMap(key =>
    upstream[key] ? [[key, upstream[key]]] : [],
  ))]
}))
const messages = Object.fromEntries(locales.filter(([, bundle]) => Object.keys(bundle).length))
await writeFile(new URL('../packages/ui5-vue/src/ui5MessagePageMessages.ts', import.meta.url), `// Modified from OpenUI5 1.153.0 sap.m (Apache-2.0). Refresh with scripts/generate-message-page-messages.mjs.
export type Ui5MessagePageMessageKey = 'MESSAGE_PAGE_ROLE_DESCRIPTION' | 'MESSAGE_PAGE_TEXT' | 'MESSAGE_PAGE_DESCRIPTION' | 'PAGE_NAVBUTTON_TEXT' | 'PLANNING_CALENDAR_LEGEND_ITEMS_HEADER' | 'PLANNING_CALENDAR_LEGEND_APPOINTMENT_ITEMS_HEADER' | 'TABLETITLE_SELECTED_ROW_COUNT_EXT' | 'TABLETITLE_SELECTED_ROW_COUNT_COMP' | 'TABLETITLE_SELECTED_COUNT_ONLY' | 'SEMANTIC_CONTROL_EDIT' | 'SEMANTIC_CONTROL_SAVE' | 'SEMANTIC_CONTROL_DELETE' | 'SEMANTIC_CONTROL_CANCEL' | 'SEMANTIC_CONTROL_FORWARD' | 'SEMANTIC_CONTROL_OPEN_IN' | 'SEMANTIC_CONTROL_SORT' | 'SEMANTIC_CONTROL_FILTER' | 'SEMANTIC_CONTROL_GROUP' | 'SEMANTIC_CONTROL_FLAG' | 'SEMANTIC_CONTROL_FAVORITE' | 'SEMANTIC_CONTROL_ADD' | 'SEMANTIC_CONTROL_SEND_EMAIL' | 'SEMANTIC_CONTROL_DISCUSS_IN_WORK_ZONE' | 'SEMANTIC_CONTROL_SHARE_ON_WORK_ZONE' | 'SEMANTIC_CONTROL_SEND_MESSAGE' | 'SEMANTIC_CONTROL_SAVE_AS_TILE' | 'SEMANTIC_CONTROL_PRINT' | 'SEMANTIC_CONTROL_MULTI_SELECT' | 'SEMANTIC_CONTROL_MULTI_SELECT_CANCEL' | 'SEMANTIC_CONTROL_MESSAGES_INDICATOR' | 'SEMANTIC_CONTROL_ACTION_SHARE' | 'SEMANTIC_DETAIL_PAGE_TITLE' | 'SEMANTIC_MASTER_PAGE_TITLE' | 'FACETFILTER_SEARCH'

const messages: Record<string, Partial<Record<Ui5MessagePageMessageKey, string>>> = ${JSON.stringify(messages, null, 2)}

export function getUi5MessagePageMessage(key: Ui5MessagePageMessageKey, args: readonly (string | number)[] = []) {
  const language = (typeof document !== 'undefined' ? document.documentElement.lang : '')
    || (typeof navigator !== 'undefined' ? navigator.language : '')
  const normalized = language.trim().replaceAll('_', '-').toLowerCase()
  const candidates = [normalized.replaceAll('-', '_'), normalized.split('-')[0] || 'en', 'en']
  for (const candidate of candidates) {
    const message = messages[candidate]?.[key]
    if (message)
      return message.replace(/\\{(\\d+)\\}/g, (_m, i) => String(args[Number(i)] ?? ''))
  }
  return (messages.en?.[key] ?? key).replace(/\\{(\\d+)\\}/g, (_m, i) => String(args[Number(i)] ?? ''))
}
`)
