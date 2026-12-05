import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'

/** Generated from pinned OpenUI5 1.153 sap.m message bundles. Run scripts/generate-object-header-messages.mjs to refresh. */
export type Ui5ObjectHeaderMessageKey = 'OH_SELECT_ARROW_TOOLTIP'

const messages: Record<string, Partial<Record<Ui5ObjectHeaderMessageKey, string>>> = {
  ar: {
    OH_SELECT_ARROW_TOOLTIP: 'الخيارات ذات الصلة',
  },
  bg: {
    OH_SELECT_ARROW_TOOLTIP: 'Свързани опции',
  },
  ca: {
    OH_SELECT_ARROW_TOOLTIP: 'Opcions relacionades',
  },
  cnr: {
    OH_SELECT_ARROW_TOOLTIP: 'Povezane opcije',
  },
  cs: {
    OH_SELECT_ARROW_TOOLTIP: 'Příbuzné volby',
  },
  cy: {
    OH_SELECT_ARROW_TOOLTIP: 'Opsiynau Perthnasol',
  },
  da: {
    OH_SELECT_ARROW_TOOLTIP: 'Beslægtede valgmuligheder',
  },
  de: {
    OH_SELECT_ARROW_TOOLTIP: 'Verwandte Optionen',
  },
  el: {
    OH_SELECT_ARROW_TOOLTIP: 'Σχετικές Επιλογές',
  },
  en: {
    OH_SELECT_ARROW_TOOLTIP: 'Related Options',
  },
  en_gb: {
    OH_SELECT_ARROW_TOOLTIP: 'Related Options',
  },
  es: {
    OH_SELECT_ARROW_TOOLTIP: 'Opciones relacionadas',
  },
  es_mx: {
    OH_SELECT_ARROW_TOOLTIP: 'Opciones relacionadas',
  },
  et: {
    OH_SELECT_ARROW_TOOLTIP: 'Seotud suvandid',
  },
  fi: {
    OH_SELECT_ARROW_TOOLTIP: 'Läheiset vaihtoehdot',
  },
  fr: {
    OH_SELECT_ARROW_TOOLTIP: 'Options liées',
  },
  fr_ca: {
    OH_SELECT_ARROW_TOOLTIP: 'Options liées',
  },
  hi: {
    OH_SELECT_ARROW_TOOLTIP: 'संबंधित विकल्पों',
  },
  hr: {
    OH_SELECT_ARROW_TOOLTIP: 'Povezane opcije',
  },
  hu: {
    OH_SELECT_ARROW_TOOLTIP: 'Kapcsolódó beállítások',
  },
  id: {
    OH_SELECT_ARROW_TOOLTIP: 'Opsi Terkait',
  },
  it: {
    OH_SELECT_ARROW_TOOLTIP: 'Opzioni correlate',
  },
  iw: {
    OH_SELECT_ARROW_TOOLTIP: 'אפשרויות קשורות',
  },
  ja: {
    OH_SELECT_ARROW_TOOLTIP: '関連オプション',
  },
  kk: {
    OH_SELECT_ARROW_TOOLTIP: 'Қатысты опциялар',
  },
  ko: {
    OH_SELECT_ARROW_TOOLTIP: '관련 옵션',
  },
  lt: {
    OH_SELECT_ARROW_TOOLTIP: 'Susijusios parinktys',
  },
  lv: {
    OH_SELECT_ARROW_TOOLTIP: 'Saistītās iespējas',
  },
  mk: {
    OH_SELECT_ARROW_TOOLTIP: 'Поврзани опции',
  },
  ms: {
    OH_SELECT_ARROW_TOOLTIP: 'Pilihan Berkaitan',
  },
  nl: {
    OH_SELECT_ARROW_TOOLTIP: 'Gerelateerde opties',
  },
  no: {
    OH_SELECT_ARROW_TOOLTIP: 'Beslektede alternativer',
  },
  pl: {
    OH_SELECT_ARROW_TOOLTIP: 'Powiązane opcje',
  },
  pt: {
    OH_SELECT_ARROW_TOOLTIP: 'Opções relacionadas',
  },
  pt_pt: {
    OH_SELECT_ARROW_TOOLTIP: 'Opções relacionadas',
  },
  ro: {
    OH_SELECT_ARROW_TOOLTIP: 'Opţiuni aferente',
  },
  ru: {
    OH_SELECT_ARROW_TOOLTIP: 'Родственные опции',
  },
  sh: {
    OH_SELECT_ARROW_TOOLTIP: 'Povezane opcije',
  },
  sk: {
    OH_SELECT_ARROW_TOOLTIP: 'Súvisiace možnosti',
  },
  sl: {
    OH_SELECT_ARROW_TOOLTIP: 'Sorodne opcije',
  },
  sr: {
    OH_SELECT_ARROW_TOOLTIP: 'Повезане опције',
  },
  sv: {
    OH_SELECT_ARROW_TOOLTIP: 'Använda alternativ',
  },
  th: {
    OH_SELECT_ARROW_TOOLTIP: 'ตัวเลือกที่เกี่ยวข้อง',
  },
  tr: {
    OH_SELECT_ARROW_TOOLTIP: 'İlgili seçenekler',
  },
  uk: {
    OH_SELECT_ARROW_TOOLTIP: 'Пов\'язані опції',
  },
  vi: {
    OH_SELECT_ARROW_TOOLTIP: 'Tùy chọn có liên quan',
  },
  zh_cn: {
    OH_SELECT_ARROW_TOOLTIP: '相关选项',
  },
  zh_tw: {
    OH_SELECT_ARROW_TOOLTIP: '相關選項',
  },
}

export function getUi5ObjectHeaderMessage(key: Ui5ObjectHeaderMessageKey) {
  // Reads the reactive locale so templates and computed values re-render when <html lang> changes.
  const language = useUi5LocaleLanguage().value
  const normalized = language.trim().replaceAll('_', '-').toLowerCase()
  const candidates = [normalized.replaceAll('-', '_'), normalized.split('-')[0] || 'en', 'en']
  for (const candidate of candidates) {
    const message = messages[candidate]?.[key]
    if (message)
      return message
  }
  return messages.en?.[key] ?? key
}
