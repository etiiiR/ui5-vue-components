import { sapIconRegistry } from './ui5IconRegistry'
import { ui5IconTextMessages as translations } from './ui5IconTextMessages'

function resolveTranslations(locale: string) {
  const normalized = locale.trim().replaceAll('_', '-').toLowerCase()
  const exact = translations[normalized]
  if (exact)
    return exact
  const language = normalized.split('-')[0] || 'en'
  const alias = language === 'he' ? 'iw' : language === 'nb' ? 'no' : language
  if (alias === 'zh') {
    const region = normalized.split('-')[1]
    return translations[region === 'tw' || region === 'hk' || normalized.includes('-hant') ? 'zh-tw' : 'zh-cn']!
  }
  return translations[alias] ?? translations.en!
}

export interface Ui5IconPoolInfo {
  name: string
  text: string
}

/** Mirrors sap.ui.core.IconPool.getIconInfo for the built-in SAP-icons collection (name and translated text). */
export function getUi5IconInfo(src: string | null | undefined, locale = typeof navigator === 'undefined' ? 'en' : navigator.language || 'en'): Ui5IconPoolInfo | undefined {
  if (!src || !src.startsWith('sap-icon://'))
    return undefined
  const path = src.slice('sap-icon://'.length).split('/')
  if (path.length > 1)
    return undefined
  const name = path[0]!
  if (!name || !Object.hasOwn(sapIconRegistry, name))
    return undefined
  return { name, text: resolveTranslations(locale)[name] ?? translations.en![name] ?? '' }
}
