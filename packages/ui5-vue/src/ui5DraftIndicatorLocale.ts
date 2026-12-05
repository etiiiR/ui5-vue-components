import { ui5DraftIndicatorMessages } from './ui5DraftIndicatorLocaleData'

const additionalMessages: Record<string, { saving: string, saved: string }> = {
  ka: { saving: 'მონახაზი ახლდება…', saved: 'მონახაზი განახლდა' },
  uz: { saving: 'Qoralama yangilanmoqda…', saved: 'Qoralama yangilandi' },
}

export function getUi5DraftIndicatorText(language: string, state: 'Saving' | 'Saved' | 'Clear'): string {
  if (state === 'Clear')
    return ''

  const normalized = language.replace(/-/g, '_').toLowerCase()
  const languageCode = normalized.split('_')[0] ?? 'en'
  const alias = languageCode === 'he' ? 'iw' : languageCode === 'nb' ? 'no' : languageCode === 'zh' ? 'zh_cn' : languageCode
  const key = state === 'Saving' ? 'saving' : 'saved'
  const bundle = ui5DraftIndicatorMessages as Record<string, Partial<Record<typeof key, string>>>
  return bundle[normalized]?.[key] ?? bundle[alias]?.[key] ?? additionalMessages[alias]?.[key] ?? bundle.en?.[key] ?? ''
}
