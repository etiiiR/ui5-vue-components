/** Generated from pinned OpenUI5 1.153 sap.m message bundles. Run scripts/generate-overflow-toolbar-messages.mjs to refresh. */
const messages: Record<string, string> = {
  ar: 'خيارات إضافية',
  bg: 'Допълнителни опции',
  ca: 'Opcions addicionals',
  cnr: 'Dodatne opcije',
  cs: 'Další možnosti',
  cy: 'Opsiynau Ychwanegol',
  da: 'Yderligere valgmuligheder',
  de: 'Zusätzliche Optionen',
  el: 'Πρόσθετες Επιλογές',
  en: 'Additional Options',
  en_gb: 'Additional Options',
  es: 'Opciones adicionales',
  es_mx: 'Opciones adicionales',
  et: 'Lisasuvandid',
  fi: 'Lisävaihtoehdot',
  fr: 'Options supplémentaires',
  fr_ca: 'Options supplémentaires',
  hi: 'अतिरिक्त विकल्प',
  hr: 'Dodatne opcije',
  hu: 'További beállítások',
  id: 'Opsi Tambahan',
  it: 'Opzioni supplementari',
  iw: 'אפשרויות נוספות',
  ja: '追加オプション',
  kk: 'Қосымша опциялар',
  ko: '추가 옵션',
  lt: 'Papildomos parinktys',
  lv: 'Papildu iespējas',
  mk: 'Додатни опции',
  ms: 'Pilihan Tambahan',
  nl: 'Extra opties',
  no: 'Flere alternativer',
  pl: 'Dodatkowe opcje',
  pt: 'Opções adicionais',
  pt_pt: 'Opções adicionais',
  ro: 'Opțiuni suplimentare',
  ru: 'Дополнительные опции',
  sh: 'Dodatne opcije',
  sk: 'Ďalšie možnosti',
  sl: 'Dodatne opcije',
  sr: 'Додатне опције',
  sv: 'Ytterligare alternativ',
  th: 'ตัวเลือกเพิ่มเติม',
  tr: 'Ek seçenekler',
  uk: 'Додаткові опції',
  vi: 'Tùy chọn bổ sung',
  zh_cn: '附加选项',
  zh_tw: '附加選項',
}

export function getUi5OverflowToolbarToggleButtonTooltip(language?: string) {
  const resolvedLanguage = language || (typeof document !== 'undefined' ? document.documentElement.lang : '')
    || (typeof navigator !== 'undefined' ? navigator.language : '')
  const normalized = resolvedLanguage.trim().replaceAll('_', '-').toLowerCase()
  const candidates = [normalized.replaceAll('-', '_'), normalized.split('-')[0] || 'en', 'en']
  for (const candidate of candidates) {
    const message = messages[candidate]
    if (message)
      return message
  }
  return messages.en ?? 'Additional options'
}
