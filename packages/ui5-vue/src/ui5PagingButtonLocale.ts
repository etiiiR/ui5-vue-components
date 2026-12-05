type PagingDirection = 'next' | 'previous'

// PAGINGBUTTON_NEXT/PREVIOUS values from the pinned OpenUI5 sap.m resource bundles.
const pagingButtonTooltips: Record<string, readonly [next: string, previous: string]> = {
  ar: ['الصفحة التالية', 'الصفحة السابقة'],
  bg: ['Следваща страница', 'Предходна страница'],
  ca: ['Pàgina següent', 'Pàgina anterior'],
  cnr: ['Sljedeća stranica', 'Prethodna stranica'],
  cs: ['Následující strana', 'Předchozí strana'],
  cy: ['Tudalen Nesaf', 'Tudalen Flaenorol'],
  da: ['Side +', 'Side -'],
  de: ['Nächste Seite', 'Vorherige Seite'],
  el: ['Επόμενη Σελίδα', 'Προηγούμενη σελίδα'],
  en: ['Next Page', 'Previous Page'],
  es: ['Página siguiente', 'Página anterior'],
  et: ['Järgmine leht', 'Eelmine leht'],
  fi: ['Seuraava sivu', 'Edellinen sivu'],
  fr: ['Page suivante', 'Page précédente'],
  hi: ['अगला पृष्ठ', 'पिछला पृष्ठ'],
  hr: ['Sljedeća stranica', 'Prethodna stranica'],
  hu: ['Következő oldal', 'Előző oldal'],
  id: ['Halaman Selanjutnya', 'Halaman Sebelumnya'],
  it: ['Pagina successiva', 'Pagina precedente'],
  iw: ['הדף הבא', 'הדף הקודם'],
  ja: ['次ページ', '前ページ'],
  kk: ['Келесі бет', 'Алдыңғы бет'],
  ko: ['다음 페이지', '이전 페이지'],
  lt: ['Paskesnis puslapis', 'Ankstesnis puslapis'],
  lv: ['Nākamā lapa', 'Iepriekšējā lapa'],
  mk: ['Следна страница', 'Претходна страница'],
  ms: ['Halaman Seterusnya', 'Halaman Sebelumnya'],
  nl: ['Pagina +', 'Pagina -'],
  no: ['Neste side', 'Forrige side'],
  pl: ['Następna strona', 'Poprzednia strona'],
  pt: ['Página seguinte', 'Página anterior'],
  ro: ['Pagină următoare', 'Pagină anterioară'],
  ru: ['Следующая страница', 'Предыдущая страница'],
  sh: ['Sledeća stranica', 'Prethodna stranica'],
  sk: ['Nasledujúca strana', 'Predchádzajúca strana'],
  sl: ['Naslednja stran', 'Prejšnja stran'],
  sr: ['Следећа страница', 'Претходна страница'],
  sv: ['Nästa sida', 'Föregående sida'],
  th: ['หน้าถัดไป', 'หน้าก่อน'],
  tr: ['Sonraki sayfa', 'Önceki sayfa'],
  uk: ['Наступна сторінка', 'Попередня сторінка'],
  vi: ['Trang kế tiếp', 'Trang trước'],
  zh_cn: ['下一页', '上一页'],
  zh_tw: ['下一頁', '上一頁'],
}

/** Resolve sap.m PagingButton tooltip text for the active OpenUI5 resource language. */
export function getUi5PagingButtonTooltip(language: string, direction: PagingDirection): string {
  const normalizedLanguage = language.replace(/-/g, '_').toLowerCase()
  const texts = pagingButtonTooltips[normalizedLanguage]
    ?? pagingButtonTooltips[normalizedLanguage.split('_')[0]]
    ?? pagingButtonTooltips.en!
  return texts[direction === 'next' ? 0 : 1]
}
