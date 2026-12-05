import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'

/** SAPUI5 1.153.0 sap.m SUGGESTIONSPOPOVER_CLOSE_BUTTON resource. */
const messages: Readonly<Record<string, string>> = {
  'ar': 'موافق',
  'bg': 'OK',
  'ca': 'OK',
  'cnr': 'OK',
  'cs': 'OK',
  'cy': 'Iawn',
  'da': 'OK',
  'de': 'OK',
  'el': 'ΟΚ',
  'en-gb': 'OK',
  'en-us-sappsd': '[[[ŎĶ∙∙]]]',
  'en-us-saprigi': '⁪⁪⁪‌‌​‍​‍‌‌‍‍‍​‍‍​‍‍​‍​​‌​‍​‍​‌​‍​‌‍‍​​​‍​‍​⁪OK⁪⁪',
  'en-us-saptrc': 'eqJTQJNVkq8ECQ7410rkYg_OK',
  'en': 'OK',
  'es-mx': 'OK',
  'es': 'OK',
  'et': 'OK',
  'fi': 'OK',
  'fr-ca': 'OK',
  'fr': 'OK',
  'hi': 'ठीक',
  'hr': 'OK',
  'hu': 'OK',
  'id': 'OKE',
  'it': 'OK',
  'iw': 'OK',
  'ja': 'OK',
  'kk': 'OK',
  'ko': '확인',
  'lt': 'Gerai',
  'lv': 'Labi',
  'mk': 'Во ред',
  'ms': 'OK',
  'nl': 'OK',
  'no': 'OK',
  'pl': 'OK',
  'pt-pt': 'OK',
  'pt': 'OK',
  'ro': 'OK',
  'ru': 'ОК',
  'sh': 'OK',
  'sk': 'OK',
  'sl': 'V redu',
  'sr': 'ОК',
  'sv': 'OK',
  'th': 'ตกลง',
  'tr': 'Tamam',
  'uk': 'OK',
  'vi': 'OK',
  'zh-cn': '确定',
  'zh-tw': '確定',
}

export function getUi5ComboBoxCloseButtonText(language?: string) {
  const locale = (language || useUi5LocaleLanguage().value || 'en').trim().replaceAll('_', '-').toLowerCase()
  const languageCode = locale.split('-')[0] || 'en'
  const languageAlias = languageCode === 'he' ? 'iw' : languageCode === 'nb' ? 'no' : languageCode === 'zh' ? 'zh-cn' : languageCode
  const candidates = [locale, languageAlias, 'en']
  for (const candidate of candidates) {
    const message = messages[candidate]
    if (message)
      return message
  }
  return 'OK'
}
