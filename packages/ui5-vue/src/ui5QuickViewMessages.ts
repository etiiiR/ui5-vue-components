/** Generated from pinned OpenUI5 1.153 sap.m message bundles. Run scripts/generate-quick-view-messages.mjs to refresh. */
export type Ui5QuickViewMessageKey = 'ARIA_ROLEDESCRIPTION_CARD'

const messages: Record<string, Partial<Record<Ui5QuickViewMessageKey, string>>> = {
  ar: {
    ARIA_ROLEDESCRIPTION_CARD: 'البطاقة',
  },
  bg: {
    ARIA_ROLEDESCRIPTION_CARD: 'Карта',
  },
  ca: {
    ARIA_ROLEDESCRIPTION_CARD: 'Targeta',
  },
  cnr: {
    ARIA_ROLEDESCRIPTION_CARD: 'Kartica',
  },
  cs: {
    ARIA_ROLEDESCRIPTION_CARD: 'Karta',
  },
  cy: {
    ARIA_ROLEDESCRIPTION_CARD: 'Cerdyn',
  },
  da: {
    ARIA_ROLEDESCRIPTION_CARD: 'Kort',
  },
  de: {
    ARIA_ROLEDESCRIPTION_CARD: 'Karte',
  },
  el: {
    ARIA_ROLEDESCRIPTION_CARD: 'Κάρτα',
  },
  en: {
    ARIA_ROLEDESCRIPTION_CARD: 'Card',
  },
  es: {
    ARIA_ROLEDESCRIPTION_CARD: 'Tarjeta',
  },
  et: {
    ARIA_ROLEDESCRIPTION_CARD: 'Kaart',
  },
  fi: {
    ARIA_ROLEDESCRIPTION_CARD: 'Kortti',
  },
  fr: {
    ARIA_ROLEDESCRIPTION_CARD: 'Carte',
  },
  hi: {
    ARIA_ROLEDESCRIPTION_CARD: 'कार्ड',
  },
  hr: {
    ARIA_ROLEDESCRIPTION_CARD: 'Kartica',
  },
  hu: {
    ARIA_ROLEDESCRIPTION_CARD: 'Kártya',
  },
  id: {
    ARIA_ROLEDESCRIPTION_CARD: 'Kartu',
  },
  it: {
    ARIA_ROLEDESCRIPTION_CARD: 'Scheda',
  },
  iw: {
    ARIA_ROLEDESCRIPTION_CARD: 'כרטיס',
  },
  ja: {
    ARIA_ROLEDESCRIPTION_CARD: 'カード',
  },
  kk: {
    ARIA_ROLEDESCRIPTION_CARD: 'Карта',
  },
  ko: {
    ARIA_ROLEDESCRIPTION_CARD: '카드',
  },
  lt: {
    ARIA_ROLEDESCRIPTION_CARD: 'Kortelė',
  },
  lv: {
    ARIA_ROLEDESCRIPTION_CARD: 'Kartīte',
  },
  mk: {
    ARIA_ROLEDESCRIPTION_CARD: 'Картичка',
  },
  ms: {
    ARIA_ROLEDESCRIPTION_CARD: 'Kad',
  },
  nl: {
    ARIA_ROLEDESCRIPTION_CARD: 'Kaart',
  },
  no: {
    ARIA_ROLEDESCRIPTION_CARD: 'Kort',
  },
  pl: {
    ARIA_ROLEDESCRIPTION_CARD: 'Karta',
  },
  pt: {
    ARIA_ROLEDESCRIPTION_CARD: 'Cartão',
  },
  ro: {
    ARIA_ROLEDESCRIPTION_CARD: 'Card',
  },
  ru: {
    ARIA_ROLEDESCRIPTION_CARD: 'Карта',
  },
  sh: {
    ARIA_ROLEDESCRIPTION_CARD: 'Kartica',
  },
  sk: {
    ARIA_ROLEDESCRIPTION_CARD: 'Karta',
  },
  sl: {
    ARIA_ROLEDESCRIPTION_CARD: 'Kartica',
  },
  sr: {
    ARIA_ROLEDESCRIPTION_CARD: 'Картица',
  },
  sv: {
    ARIA_ROLEDESCRIPTION_CARD: 'Kort',
  },
  th: {
    ARIA_ROLEDESCRIPTION_CARD: 'บัตร',
  },
  tr: {
    ARIA_ROLEDESCRIPTION_CARD: 'Kart',
  },
  uk: {
    ARIA_ROLEDESCRIPTION_CARD: 'Картка',
  },
  vi: {
    ARIA_ROLEDESCRIPTION_CARD: 'Thẻ',
  },
  zh_cn: {
    ARIA_ROLEDESCRIPTION_CARD: '卡',
  },
  zh_tw: {
    ARIA_ROLEDESCRIPTION_CARD: '卡片',
  },
}

export function getUi5QuickViewMessage(key: Ui5QuickViewMessageKey) {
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
