import { writeFile } from 'node:fs/promises'
import { openUi5Bundle, openUi5MessageLocales } from './openui5-message-bundles.mjs'

const keys = ['COLORPICKER_RED', 'COLORPICKER_GREEN', 'COLORPICKER_BLUE', 'COLORPICKER_HUE', 'COLORPICKER_SAT', 'COLORPICKER_VALUE', 'COLORPICKER_HEX', 'COLORPICKER_ALPHA', 'COLORPICKER_LIGHTNESS', 'COLORPICKER_ALPHA_SLIDER', 'COLORPICKER_HUE_SLIDER', 'COLORPICKER_SLIDERS_GROUP_LABEL', 'COLORPICKER_TOGGLE_BTN_TOOLTIP', 'COLORPICKER_SELECT_RGB_TOOLTIP', 'COLORPICKER_SELECT_HSL_TOOLTIP', 'COLOR_PICKER_CURRENT_COLOR_TOOLTIP', 'COLOR_PICKER_NEW_COLOR_TOOLTIP', 'COLOR_PICKER_CANCEL', 'COLOR_PICKER_SUBMIT', 'COLOR_PICKER_TITLE', 'COLORPICKER_PERCENTAGE', 'COLORPICKER_COLOR_MODE_CHANGED']
const locales = await Promise.all(openUi5MessageLocales.map(async (locale) => {
  const upstream = await openUi5Bundle('sap/ui/unified', locale)
  return [locale.toLowerCase(), Object.fromEntries(keys.flatMap(key =>
    upstream[key] ? [[key, upstream[key]]] : [],
  ))]
}))
const messages = Object.fromEntries(locales.filter(([, bundle]) => Object.keys(bundle).length))
await writeFile(new URL('../packages/ui5-vue/src/ui5ColorPickerMessages.ts', import.meta.url), `// Modified from OpenUI5 1.153.0 sap.ui.unified (Apache-2.0). Refresh with scripts/generate-color-picker-messages.mjs.
export type Ui5ColorPickerMessageKey = 'COLORPICKER_RED' | 'COLORPICKER_GREEN' | 'COLORPICKER_BLUE' | 'COLORPICKER_HUE' | 'COLORPICKER_SAT' | 'COLORPICKER_VALUE' | 'COLORPICKER_HEX' | 'COLORPICKER_ALPHA' | 'COLORPICKER_LIGHTNESS' | 'COLORPICKER_ALPHA_SLIDER' | 'COLORPICKER_HUE_SLIDER' | 'COLORPICKER_SLIDERS_GROUP_LABEL' | 'COLORPICKER_TOGGLE_BTN_TOOLTIP' | 'COLORPICKER_SELECT_RGB_TOOLTIP' | 'COLORPICKER_SELECT_HSL_TOOLTIP' | 'COLOR_PICKER_CURRENT_COLOR_TOOLTIP' | 'COLOR_PICKER_NEW_COLOR_TOOLTIP' | 'COLOR_PICKER_CANCEL' | 'COLOR_PICKER_SUBMIT' | 'COLOR_PICKER_TITLE' | 'COLORPICKER_PERCENTAGE' | 'COLORPICKER_COLOR_MODE_CHANGED'

const messages: Record<string, Partial<Record<Ui5ColorPickerMessageKey, string>>> = ${JSON.stringify(messages, null, 2)}

export function getUi5ColorPickerMessage(key: Ui5ColorPickerMessageKey, args: readonly (string | number)[] = []) {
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
