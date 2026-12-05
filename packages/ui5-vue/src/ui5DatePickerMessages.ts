const messageBundles = {
  fr: {
    confirm: 'OK',
    cancel: 'Annuler',
  },
  ro: {
    confirm: 'OK',
    cancel: 'Anulare',
  },
  es: {
    confirm: 'OK',
    cancel: 'Cancelar',
  },
  cs: {
    confirm: 'OK',
    cancel: 'Zru\\u0161it',
  },
  iw: {
    confirm: 'OK',
    cancel: '\\u05D1\\u05D8\\u05DC',
  },
  ar: {
    confirm: '\\u0645\\u0648\\u0627\\u0641\\u0642',
    cancel: '\\u0625\\u0644\\u063A\\u0627\\u0621',
  },
  ko: {
    confirm: '\\uD655\\uC778',
    cancel: '\\uCDE8\\uC18C',
  },
  tr: {
    confirm: 'Tamam',
    cancel: '\\u0130ptal',
  },
  mk: {
    confirm: '\\u0412\\u043E \\u0440\\u0435\\u0434',
    cancel: '\\u041E\\u0442\\u043A\\u0430\\u0436\\u0438',
  },
  pt: {
    confirm: 'OK',
    cancel: 'Cancelar',
  },
  uk: {
    confirm: 'OK',
    cancel: '\\u0421\\u043A\\u0430\\u0441\\u0443\\u0432\\u0430\\u0442\\u0438',
  },
  en: {
    confirm: 'OK',
    cancel: 'Cancel',
  },
  fi: {
    confirm: 'OK',
    cancel: 'Peruuta',
  },
  ja: {
    confirm: 'OK',
    cancel: '\\u30AD\\u30E3\\u30F3\\u30BB\\u30EB',
  },
  es_MX: {
    confirm: 'OK',
    cancel: 'Cancelar',
  },
  ru: {
    confirm: '\\u041E\\u041A',
    cancel: '\\u041E\\u0442\\u043C\\u0435\\u043D\\u0438\\u0442\\u044C',
  },
  kk: {
    confirm: 'OK',
    cancel: '\\u0411\\u043E\\u043B\\u0434\\u044B\\u0440\\u043C\\u0430\\u0443',
  },
  pt_PT: {
    confirm: 'OK',
    cancel: 'Cancelar',
  },
  id: {
    confirm: 'OKE',
    cancel: 'Batalkan',
  },
  en_GB: {
    confirm: 'OK',
    cancel: 'Cancel',
  },
  ca: {
    confirm: 'OK',
    cancel: 'Cancel\\u00B7lar',
  },
  sh: {
    confirm: 'OK',
    cancel: 'Odustani',
  },
  cy: {
    confirm: 'Iawn',
    cancel: 'Canslo',
  },
  pl: {
    confirm: 'OK',
    cancel: 'Anuluj',
  },
  it: {
    confirm: 'OK',
    cancel: 'Annulla',
  },
  ms: {
    confirm: 'OK',
    cancel: 'Batalkan',
  },
  vi: {
    confirm: 'OK',
    cancel: 'H\\u1EE7y',
  },
  fr_CA: {
    confirm: 'OK',
    cancel: 'Annuler',
  },
  de: {
    confirm: 'OK',
    cancel: 'Abbrechen',
  },
  bg: {
    confirm: 'OK',
    cancel: '\\u041E\\u0442\\u043A\\u0430\\u0437',
  },
  no: {
    confirm: 'OK',
    cancel: 'Avbryt',
  },
  hu: {
    confirm: 'OK',
    cancel: 'M\\u00E9gse',
  },
  sv: {
    confirm: 'OK',
    cancel: 'Avbryt',
  },
  da: {
    confirm: 'OK',
    cancel: 'Annuller',
  },
  sl: {
    confirm: 'V redu',
    cancel: 'Prekli\\u010Di',
  },
  el: {
    confirm: '\\u039F\\u039A',
    cancel: '\\u0391\\u03BA\\u03CD\\u03C1\\u03C9\\u03C3\\u03B7',
  },
  lv: {
    confirm: 'Labi',
    cancel: 'Atcelt',
  },
  hr: {
    confirm: 'OK',
    cancel: 'Otka\\u017Ei',
  },
  hi: {
    confirm: '\\u0920\\u0940\\u0915',
    cancel: '\\u0930\\u0926\\u094D\\u0926 \\u0915\\u0930\\u0947\\u0902',
  },
  cnr: {
    confirm: 'OK',
    cancel: 'Odustani',
  },
  th: {
    confirm: '\\u0E15\\u0E01\\u0E25\\u0E07',
    cancel: '\\u0E22\\u0E01\\u0E40\\u0E25\\u0E34\\u0E01',
  },
  sr: {
    confirm: '\\u041E\\u041A',
    cancel: '\\u041E\\u0434\\u0443\\u0441\\u0442\\u0430\\u043D\\u0438',
  },
  lt: {
    confirm: 'Gerai',
    cancel: 'At\\u0161aukti',
  },
  nl: {
    confirm: 'OK',
    cancel: 'Afbreken',
  },
  et: {
    confirm: 'OK',
    cancel: 'T\\u00FChista',
  },
  zh_CN: {
    confirm: '\\u786E\\u5B9A',
    cancel: '\\u53D6\\u6D88',
  },
  sk: {
    confirm: 'OK',
    cancel: 'Zru\\u0161enie',
  },
  zh_TW: {
    confirm: '\\u6210\\u529F',
    cancel: '\\u53D6\\u6D88',
  },
} as const

function decodePropertyEscapes(value: string) {
  return value.replace(/\\u([\da-f]{4})/gi, (_match, code: string) => String.fromCharCode(Number.parseInt(code, 16)))
}

export function getUi5DatePickerFooterLabels(locale: string) {
  const normalizedLocale = locale.replaceAll('-', '_').toLowerCase()
  const language = normalizedLocale.split('_')[0]!
  const exactLabels = Object.entries(messageBundles).find(([name]) => name.toLowerCase() === normalizedLocale)?.[1]
  const labels = exactLabels ?? messageBundles[language as keyof typeof messageBundles] ?? messageBundles.en
  return { confirm: decodePropertyEscapes(labels.confirm), cancel: decodePropertyEscapes(labels.cancel) }
}
