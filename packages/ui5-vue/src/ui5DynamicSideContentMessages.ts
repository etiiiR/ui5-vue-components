/** sap.ui.layout messagebundle SIDE_CONTENT_LABEL (SAPUI5 1.153.0), the aria-label of the DynamicSideContent side cell. */
const sideContentLabels: Readonly<Record<string, string>> = {
  ar: 'محتوى جانبي',
  bg: 'Допълнително съдържание',
  ca: 'Contingut lateral',
  cnr: 'Bočni sadržaj',
  cs: 'Vedlejší obsah',
  cy: 'Cynnwys Ochr',
  da: 'Sekundært indhold',
  de: 'Nebeninhalt',
  el: 'Πρόσθετα Περιεχόμενα',
  en: 'Side Content',
  en_gb: 'Side Content',
  es: 'Contenido lateral',
  es_mx: 'Contenido lateral',
  et: 'Külgsisu',
  fi: 'Sivusisältö',
  fr: 'Contenu secondaire',
  fr_ca: 'Contenu latéral',
  hi: 'साइड सामग्री',
  hr: 'Sporedni sadržaj',
  hu: 'Melléktartalom',
  id: 'Konten Sisi',
  it: 'Contenuto secondario',
  iw: 'תוכן צדדי',
  ja: 'サイドコンテンツ',
  kk: 'Қосымша мазмұн',
  ko: '사이드 컨텐트',
  lt: 'Papildomas turinys',
  lv: 'Blakussaturs',
  mk: 'Споредна содржина',
  ms: 'Kandungan Tepi',
  nl: 'Neveninhoud',
  no: 'Sekundærinnhold',
  pl: 'Zawartość drugorzędna',
  pt: 'Conteúdo secundário',
  pt_pt: 'Conteúdo secundário',
  ro: 'Conţinut lateral',
  ru: 'Дополнительное содержимое',
  sh: 'Bočni sadržaj',
  sk: 'Bočný obsah',
  sl: 'Vzporedna vsebina',
  sr: 'Бочни садржај',
  sv: 'Sekundärt innehåll',
  th: 'เนื้อหาด้านข้าง',
  tr: 'Yan içerik',
  uk: 'Додатковий вміст',
  vi: 'Nội dung bên',
  zh_cn: '侧面内容',
  zh_tw: '附加內容',
}

export function getUi5SideContentLabel(locale?: string) {
  const language = locale
    || (typeof document !== 'undefined' ? document.documentElement.lang : '')
    || (typeof navigator !== 'undefined' ? navigator.language : '')
  const normalized = language.trim().replaceAll('-', '_').toLowerCase()
  const [base = 'en', region] = normalized.split('_')
  for (const candidate of [region ? `${base}_${region}` : base, base]) {
    if (sideContentLabels[candidate])
      return sideContentLabels[candidate]
  }
  return sideContentLabels.en!
}
