/** Generated from pinned OpenUI5 1.153 sap.m message bundles. Run scripts/generate-mask-input-messages.mjs to refresh. */
export type Ui5MaskInputMessageKey = 'MASKINPUT_ROLE_DESCRIPTION'

const messages: Record<string, Partial<Record<Ui5MaskInputMessageKey, string>>> = {
  ar: {
    MASKINPUT_ROLE_DESCRIPTION: 'تحرير مقنّع',
  },
  bg: {
    MASKINPUT_ROLE_DESCRIPTION: 'Маскирана редакция',
  },
  ca: {
    MASKINPUT_ROLE_DESCRIPTION: 'Edició emmascarada',
  },
  cnr: {
    MASKINPUT_ROLE_DESCRIPTION: 'Maskirano uređivanje',
  },
  cs: {
    MASKINPUT_ROLE_DESCRIPTION: 'Maskovaná úprava',
  },
  cy: {
    MASKINPUT_ROLE_DESCRIPTION: 'Golygu wedi\'i fasgio',
  },
  da: {
    MASKINPUT_ROLE_DESCRIPTION: 'Maskeret redigering',
  },
  de: {
    MASKINPUT_ROLE_DESCRIPTION: 'Maskierte Eingabe',
  },
  el: {
    MASKINPUT_ROLE_DESCRIPTION: 'Επεξεργασία Καλυμμένου Πεδίου',
  },
  en: {
    MASKINPUT_ROLE_DESCRIPTION: 'Masked Edit',
  },
  en_gb: {
    MASKINPUT_ROLE_DESCRIPTION: 'Masked Edit',
  },
  es: {
    MASKINPUT_ROLE_DESCRIPTION: 'Edición enmascarada',
  },
  es_mx: {
    MASKINPUT_ROLE_DESCRIPTION: 'Edición enmascarada',
  },
  et: {
    MASKINPUT_ROLE_DESCRIPTION: 'Maskitud redigeerimine',
  },
  fi: {
    MASKINPUT_ROLE_DESCRIPTION: 'Peitetty muokkaus',
  },
  fr: {
    MASKINPUT_ROLE_DESCRIPTION: '"Modifier" masqué',
  },
  fr_ca: {
    MASKINPUT_ROLE_DESCRIPTION: '"Modifier" masqué',
  },
  hi: {
    MASKINPUT_ROLE_DESCRIPTION: 'मास्क संपादित किया गया',
  },
  hr: {
    MASKINPUT_ROLE_DESCRIPTION: 'Maskirano uređivanje',
  },
  hu: {
    MASKINPUT_ROLE_DESCRIPTION: 'Maszkolt szerkesztés',
  },
  id: {
    MASKINPUT_ROLE_DESCRIPTION: 'Edit yang Ditutup',
  },
  it: {
    MASKINPUT_ROLE_DESCRIPTION: 'Elaborazione mascherata',
  },
  iw: {
    MASKINPUT_ROLE_DESCRIPTION: 'עריכה ממוסכת',
  },
  ja: {
    MASKINPUT_ROLE_DESCRIPTION: 'マスク編集',
  },
  kk: {
    MASKINPUT_ROLE_DESCRIPTION: 'Маскаланған өңдеу',
  },
  ko: {
    MASKINPUT_ROLE_DESCRIPTION: '마스크된 편집',
  },
  lt: {
    MASKINPUT_ROLE_DESCRIPTION: 'Užmaskuotas redagavimas',
  },
  lv: {
    MASKINPUT_ROLE_DESCRIPTION: 'Maskēta rediģēšana',
  },
  mk: {
    MASKINPUT_ROLE_DESCRIPTION: 'Маскирано уредување',
  },
  ms: {
    MASKINPUT_ROLE_DESCRIPTION: 'Edit Bertopeng',
  },
  nl: {
    MASKINPUT_ROLE_DESCRIPTION: 'Gemaskeerde bewerking',
  },
  no: {
    MASKINPUT_ROLE_DESCRIPTION: 'Maskert redigering',
  },
  pl: {
    MASKINPUT_ROLE_DESCRIPTION: 'Maskowana edycja',
  },
  pt: {
    MASKINPUT_ROLE_DESCRIPTION: 'Edição mascarada',
  },
  pt_pt: {
    MASKINPUT_ROLE_DESCRIPTION: 'Edição mascarada',
  },
  ro: {
    MASKINPUT_ROLE_DESCRIPTION: 'Editare mascată',
  },
  ru: {
    MASKINPUT_ROLE_DESCRIPTION: 'Маскированное редактирование',
  },
  sh: {
    MASKINPUT_ROLE_DESCRIPTION: 'Maskirano uređivanje',
  },
  sk: {
    MASKINPUT_ROLE_DESCRIPTION: 'Maskovaná úprava',
  },
  sl: {
    MASKINPUT_ROLE_DESCRIPTION: 'Zakrito urejanje',
  },
  sr: {
    MASKINPUT_ROLE_DESCRIPTION: 'Маскирано уређивање',
  },
  sv: {
    MASKINPUT_ROLE_DESCRIPTION: 'Maskerad redigering',
  },
  th: {
    MASKINPUT_ROLE_DESCRIPTION: 'การแก้ไขที่ถูกมาส์ก',
  },
  tr: {
    MASKINPUT_ROLE_DESCRIPTION: 'Maskelenen düzenleme',
  },
  uk: {
    MASKINPUT_ROLE_DESCRIPTION: 'Масковане редагування',
  },
  vi: {
    MASKINPUT_ROLE_DESCRIPTION: 'Hiệu chỉnh được che giấu',
  },
  zh_cn: {
    MASKINPUT_ROLE_DESCRIPTION: '屏蔽式编辑',
  },
  zh_tw: {
    MASKINPUT_ROLE_DESCRIPTION: '遮罩編輯',
  },
}

export function getUi5MaskInputMessage(key: Ui5MaskInputMessageKey) {
  const language = (typeof document !== 'undefined' ? document.documentElement.lang : '')
    || (typeof navigator !== 'undefined' ? navigator.language : '')
  const normalized = language.trim().replaceAll('_', '-').toLowerCase()
  const candidates = [normalized.replaceAll('-', '_'), normalized.split('-')[0] || 'en', 'en']
  for (const candidate of candidates) {
    const message = messages[candidate]?.[key]
    if (message)
      return message
  }
  return messages.en?.[key] ?? key
}
