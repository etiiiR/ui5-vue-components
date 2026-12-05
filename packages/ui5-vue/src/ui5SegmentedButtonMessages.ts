/** Generated from pinned OpenUI5 1.153 sap.m message bundles. Run scripts/generate-segmented-button-messages.mjs to refresh. */
const messages: Readonly<Record<string, string>> = {
  ar: 'اضغط على SPACE أو ENTER لتحديد أحد البنود',
  bg: 'Натиснете клавиша за интервал или ENTER, за да изберете позиция',
  ca: 'Premeu ESPAI o RETORN per seleccionar una posició',
  cnr: 'Pritisnite SPACE ili ENTER da biste odabrali stavku',
  cs: 'Stiskněte SPACE nebo ENTER pro výběr položky',
  cy: 'Pwyswch BWLCH neu ENTER i ddewis eitem',
  da: 'Tryk på MELLEMRUM eller ENTER for at vælge et element',
  de: 'Leertaste oder Eingabetaste drücken, um ein Element auszuwählen',
  el: 'Πατήστε SPACE ή ENTER για να επιλέξετε είδος',
  en: 'Press SPACE or ENTER to select an item',
  en_gb: 'Press SPACE or ENTER to select an item',
  es: 'Presione la BARRA ESPACIADORA o ENTRAR para seleccionar un elemento',
  es_mx: 'Presione ESPACIO o ENTRAR para seleccionar un elemento',
  et: 'Rea valimiseks vajutage tühiku- või sisestusklahvi.',
  fi: 'Valitse elementti painamalla VÄLILYÖNTI tai ENTER',
  fr: 'Appuyer sur ESPACE ou ENTRÉE pour sélectionner un élément',
  fr_ca: 'Appuyez sur ESPACE ou ENTRÉE pour sélectionner un élément.',
  hi: 'किसी आइटम का चयन करने के लिए SPACE या ENTER दबाएं',
  hr: 'Pritisnite SPACE ili ENTER za odabir stavke',
  hu: 'Elem kijelöléséhez nyomja le a Szóköz vagy Enter billentyűt',
  id: 'Tekan SPACE atau ENTER untuk memilih suatu item',
  it: 'Premi SPAZIO o INVIO per selezionare un elemento',
  iw: 'לחץ על SPACE או ENTER כדי לבחור פריט',
  ja: 'アイテムを選択するには、スペースキーまたは Enter を押します',
  kk: 'Тармақты таңдау үшін БОС ОРЫН немесе ENTER пернесін басыңыз',
  ko: '항목을 선택하려면 SPACE 또는 ENTER를 누르십시오.',
  lt: 'Norėdami pasirinkti poziciją, paspauskite tarpo klavišą arba „Enter“ klavišą',
  lv: 'Nospiediet SPACE vai ENTER, lai atlasītu elementu',
  mk: 'Притисни SPACE или ENTER за избирање ставка',
  ms: 'Tekan SPACE atau ENTER untuk memilih item',
  nl: 'Druk op SPATIE of ENTER om een element te selecteren',
  no: 'Trykk på mellomroms- eller Enter-tasten for å velge et element',
  pl: 'Aby wybrać pozycję, naciśnij spację lub Enter',
  pt: 'Pressionar a barra de espaços ou ENTER para selecionar um item',
  pt_pt: 'Premir SPACE ou ENTER para selecionar um item',
  ro: 'Apăsați tasta spațiu sau ENTER pentru a selecta o poziție',
  ru: 'Для выбора позиции нажмите пробел или Enter',
  sh: 'Pritisnite SPACE ili ENTER da biste odabrali stavku',
  sk: 'Stlačte MEDZERU alebo ENTER pre výber položky',
  sl: 'Pritisnite PRESLEDNICO ali ENTER, da izberete postavko',
  sr: 'Притисните SPACE или ENTER да бисте одабрали ставку',
  sv: 'Tryck på Blanksteg eller Enter för att välja ett element',
  th: 'กด SPACE หรือ ENTER เพื่อเลือกรายการ',
  tr: 'Öğe seçmek için ENTER\'a veya boşluk tuşuna basın.',
  uk: 'Натисніть ПРОБІЛ або ENTER для вибору позиції',
  vi: 'Nhấn SPACE hoặc ENTER để chọn mục',
  zh_cn: '按空格键或 ENTER 选择项目',
  zh_tw: '按下 SPACE 或 ENTER 以選擇項目',
}

export function getUi5SegmentedButtonSelectionMessage(locale: string): string {
  const normalized = locale.trim().replaceAll('_', '-').toLowerCase()
  const language = normalized.split('-')[0] || 'en'
  const alias = language === 'he' ? 'iw' : language === 'nb' ? 'no' : language
  const localeFallback = language === 'zh' ? (normalized.includes('hant') || /-(?:tw|hk|mo)$/.test(normalized) ? 'zh_tw' : 'zh_cn') : undefined
  return messages[normalized.replaceAll('-', '_')] ?? messages[localeFallback ?? alias] ?? messages.en!
}
