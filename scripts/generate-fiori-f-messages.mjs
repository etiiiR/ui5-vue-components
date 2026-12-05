import { writeFile } from 'node:fs/promises'
import { openUi5Bundle, openUi5MessageLocales } from './openui5-message-bundles.mjs'

const keys = ['AVATAR_TOOLTIP', 'AVATARGROUP_POPUP', 'AVATARGROUP_NUMBER_OF_AVATARS', 'PRODUCTSWITCH_CONTAINER_LABEL', 'CALENDAR_NAVIGATION', 'CALENDAR_TODAY', 'CALENDAR_NAVIGATE_TO_TODAY', 'CALENDAR_SELECT_RANGE', 'CALENDAR_CANCEL', 'CALENDAR_BTN_PREV', 'CALENDAR_BTN_NEXT', 'CALENDAR_LEGEND_MORE', 'GRIDCONTAINER_ROLEDESCRIPTION', 'SEMANTIC_PAGE_ROLE_DESCRIPTION', 'SEMANTIC_CONTROL_EDIT', 'SEMANTIC_CONTROL_ADD', 'SEMANTIC_CONTROL_DELETE', 'SEMANTIC_CONTROL_SAVE', 'SEMANTIC_CONTROL_COPY', 'SEMANTIC_CONTROL_CANCEL', 'SEMANTIC_CONTROL_ACCEPT', 'SEMANTIC_CONTROL_REJECT', 'SEMANTIC_CONTROL_FLAG', 'SEMANTIC_CONTROL_FAVORITE', 'SEMANTIC_CONTROL_SEND_EMAIL', 'SEMANTIC_CONTROL_DISCUSS_IN_WORK_ZONE', 'SEMANTIC_CONTROL_SHARE_ON_WORK_ZONE', 'SEMANTIC_CONTROL_SEND_MESSAGE', 'SEMANTIC_CONTROL_PRINT', 'SEMANTIC_CONTROL_MESSAGES_INDICATOR', 'SEMANTIC_CONTROL_ACTION_SHARE', 'SEMANTIC_CONTROL_FULL_SCREEN', 'SEMANTIC_CONTROL_EXIT_FULL_SCREEN', 'SEMANTIC_CONTROL_CLOSE']
const locales = await Promise.all(openUi5MessageLocales.map(async (locale) => {
  const upstream = await openUi5Bundle('sap/f', locale)
  return [locale.toLowerCase(), Object.fromEntries(keys.flatMap(key =>
    upstream[key] ? [[key, upstream[key]]] : [],
  ))]
}))
const messages = Object.fromEntries(locales.filter(([, bundle]) => Object.keys(bundle).length))
await writeFile(new URL('../packages/ui5-vue/src/ui5FioriFMessages.ts', import.meta.url), `// Modified from OpenUI5 1.153.0 sap.f (Apache-2.0). Refresh with scripts/generate-fiori-f-messages.mjs.
export type Ui5FioriFMessageKey = 'AVATAR_TOOLTIP' | 'AVATARGROUP_POPUP' | 'AVATARGROUP_NUMBER_OF_AVATARS' | 'PRODUCTSWITCH_CONTAINER_LABEL' | 'CALENDAR_NAVIGATION' | 'CALENDAR_TODAY' | 'CALENDAR_NAVIGATE_TO_TODAY' | 'CALENDAR_SELECT_RANGE' | 'CALENDAR_CANCEL' | 'CALENDAR_BTN_PREV' | 'CALENDAR_BTN_NEXT' | 'CALENDAR_LEGEND_MORE' | 'GRIDCONTAINER_ROLEDESCRIPTION' | 'SEMANTIC_PAGE_ROLE_DESCRIPTION' | 'SEMANTIC_CONTROL_EDIT' | 'SEMANTIC_CONTROL_ADD' | 'SEMANTIC_CONTROL_DELETE' | 'SEMANTIC_CONTROL_SAVE' | 'SEMANTIC_CONTROL_COPY' | 'SEMANTIC_CONTROL_CANCEL' | 'SEMANTIC_CONTROL_ACCEPT' | 'SEMANTIC_CONTROL_REJECT' | 'SEMANTIC_CONTROL_FLAG' | 'SEMANTIC_CONTROL_FAVORITE' | 'SEMANTIC_CONTROL_SEND_EMAIL' | 'SEMANTIC_CONTROL_DISCUSS_IN_WORK_ZONE' | 'SEMANTIC_CONTROL_SHARE_ON_WORK_ZONE' | 'SEMANTIC_CONTROL_SEND_MESSAGE' | 'SEMANTIC_CONTROL_PRINT' | 'SEMANTIC_CONTROL_MESSAGES_INDICATOR' | 'SEMANTIC_CONTROL_ACTION_SHARE' | 'SEMANTIC_CONTROL_FULL_SCREEN' | 'SEMANTIC_CONTROL_EXIT_FULL_SCREEN' | 'SEMANTIC_CONTROL_CLOSE'

const messages: Record<string, Partial<Record<Ui5FioriFMessageKey, string>>> = ${JSON.stringify(messages, null, 2)}

export function getUi5FioriFMessage(key: Ui5FioriFMessageKey, args: readonly (string | number)[] = [], languageOverride?: string) {
  const language = languageOverride || (typeof document !== 'undefined' ? document.documentElement.lang : '')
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
