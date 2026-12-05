import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed } from 'vue'
import { getUi5MessageViewMessage } from './ui5MessageViewMessages'

/** Texts of the local busy indicator overlay (SAP `BUSY_VALUE_TEXT` "Busy" and `BUSY_TEXT` "Please wait"), following `<html lang>`. */
export function useUi5LocalBusyIndicatorTexts() {
  const language = useUi5LocaleLanguage()
  return {
    label: computed(() => getUi5MessageViewMessage(language.value, 'BUSY_VALUE_TEXT')),
    valueText: computed(() => getUi5MessageViewMessage(language.value, 'BUSY_TEXT')),
  }
}
