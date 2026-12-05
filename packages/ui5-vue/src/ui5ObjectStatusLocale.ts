import type { Ui5ObjectStatusState } from './ui5ObjectStatus'
import type { Ui5ObjectStatusMessageKey } from './ui5ObjectStatusLocaleData'
import { ui5ObjectStatusMessages } from './ui5ObjectStatusLocaleData'

export function getUi5SapMMessage(language: string, key: Ui5ObjectStatusMessageKey) {
  const normalized = language.replace(/-/g, '_').toLowerCase()
  const languageCode = normalized.split('_')[0] ?? 'en'
  const alias = languageCode === 'he' ? 'iw' : languageCode === 'nb' ? 'no' : languageCode === 'zh' ? 'zh_cn' : languageCode
  return ui5ObjectStatusMessages[normalized]?.[key]
    ?? ui5ObjectStatusMessages[alias]?.[key]
    ?? ui5ObjectStatusMessages.en?.[key]
    ?? key
}

export const getUi5ObjectStatusMessage = getUi5SapMMessage

export function getUi5ObjectStatusStateText(language: string, state: Ui5ObjectStatusState, customText: string | null) {
  if (customText !== null)
    return customText
  if (state === 'None')
    return ''
  if (state.startsWith('Indication'))
    return getUi5ObjectStatusMessage(language, `INDICATION_STATE_${state.toUpperCase()}` as Ui5ObjectStatusMessageKey)
  const keyByState = {
    Success: 'VALUE_STATE_SUCCESS',
    Warning: 'VALUE_STATE_WARNING',
    Error: 'VALUE_STATE_ERROR',
    Information: 'VALUE_STATE_INFORMATION',
  } as const
  return getUi5ObjectStatusMessage(language, keyByState[state as keyof typeof keyByState])
}
