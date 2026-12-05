import type { Ui5MessageBundles } from '@ui5-vue/core/ui5Messages'
import type { Ui5ViewSettingsDialogMessageKey } from './ui5ViewSettingsDialogMessages'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { resolveUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed } from 'vue'
import { getUi5ViewSettingsDialogMessage } from './ui5ViewSettingsDialogMessages'

export type Ui5MetadataTableSettingsMessageKey
  = | 'apply'
    | 'applyFilter'
    | 'cancel'
    | 'clearFilter'
    | 'clearSort'
    | 'columns'
    | 'defineFilterConditions'
    | 'editFilterConditions'
    | 'filter'
    | 'filterBy'
    | 'group'
    | 'moveColumnDown'
    | 'moveColumnUp'
    | 'noMatchingColumns'
    | 'none'
    | 'ok'
    | 'order'
    | 'reset'
    | 'searchColumns'
    | 'showHideColumns'
    | 'sort'
    | 'sortAscending'
    | 'sortBy'
    | 'sortDescending'
    | 'sortOrder'
    | 'viewSettings'

export const ui5MetadataTableSettingsMessages = {
  en: {
    apply: 'Apply',
    applyFilter: 'Apply filter',
    cancel: 'Cancel',
    clearFilter: 'Clear filter',
    clearSort: 'Clear sort',
    columns: 'Columns',
    defineFilterConditions: 'Define filter conditions',
    editFilterConditions: 'Edit {0} filter conditions',
    filter: 'Filter',
    filterBy: 'Filter by {0}',
    group: 'Group',
    moveColumnDown: 'Move column down',
    moveColumnUp: 'Move column up',
    noMatchingColumns: 'No matching columns',
    none: '(None)',
    ok: 'OK',
    order: 'Order',
    reset: 'Reset',
    searchColumns: 'Search columns',
    showHideColumns: 'Show or hide all displayed columns',
    sort: 'Sort',
    sortAscending: 'Sort ascending',
    sortBy: 'Sort by',
    sortDescending: 'Sort descending',
    sortOrder: 'Sort order',
    viewSettings: 'View Settings',
  },
  de: {
    apply: 'Anwenden',
    applyFilter: 'Filter anwenden',
    cancel: 'Abbrechen',
    clearFilter: 'Filter zurücksetzen',
    clearSort: 'Sortierung zurücksetzen',
    columns: 'Spalten',
    defineFilterConditions: 'Filterbedingungen definieren',
    editFilterConditions: '{0} Filterbedingungen bearbeiten',
    filter: 'Filter',
    filterBy: 'Nach {0} filtern',
    group: 'Gruppieren',
    moveColumnDown: 'Spalte nach unten verschieben',
    moveColumnUp: 'Spalte nach oben verschieben',
    noMatchingColumns: 'Keine passenden Spalten',
    none: '(keine)',
    ok: 'OK',
    order: 'Reihenfolge',
    reset: 'Zurücksetzen',
    searchColumns: 'Spalten durchsuchen',
    showHideColumns: 'Alle angezeigten Spalten ein- oder ausblenden',
    sort: 'Sortieren',
    sortAscending: 'Aufsteigend sortieren',
    sortBy: 'Sortieren nach',
    sortDescending: 'Absteigend sortieren',
    sortOrder: 'Sortierreihenfolge',
    viewSettings: 'Ansichtseinstellungen',
  },
  fr: {
    apply: 'Appliquer',
    applyFilter: 'Appliquer le filtre',
    cancel: 'Annuler',
    clearFilter: 'Réinitialiser le filtre',
    clearSort: 'Réinitialiser le tri',
    columns: 'Colonnes',
    defineFilterConditions: 'Définir des conditions de filtre',
    editFilterConditions: 'Modifier {0} conditions de filtre',
    filter: 'Filtrer',
    filterBy: 'Filtrer par {0}',
    group: 'Regrouper',
    moveColumnDown: 'Déplacer colonne vers le bas',
    moveColumnUp: 'Déplacer colonne vers le haut',
    noMatchingColumns: 'Aucune colonne correspondante',
    none: '(aucun)',
    ok: 'OK',
    order: 'Ordre',
    reset: 'Réinitialiser',
    searchColumns: 'Rechercher des colonnes',
    showHideColumns: 'Afficher ou masquer toutes les colonnes affichées',
    sort: 'Trier',
    sortAscending: 'Trier par ordre croissant',
    sortBy: 'Trier par',
    sortDescending: 'Trier par ordre décroissant',
    sortOrder: 'Ordre de tri',
    viewSettings: 'Options d\'affichage',
  },
  it: {
    apply: 'Applica',
    applyFilter: 'Applica filtro',
    cancel: 'Annulla',
    clearFilter: 'Resetta filtro',
    clearSort: 'Resetta classificazione',
    columns: 'Colonne',
    defineFilterConditions: 'Definisci condizioni di filtro',
    editFilterConditions: 'Modifica {0} condizioni di filtro',
    filter: 'Filtra',
    filterBy: 'Filtra per {0}',
    group: 'Raggruppa',
    moveColumnDown: 'Sposta colonna verso il basso',
    moveColumnUp: 'Sposta colonna verso l\'alto',
    noMatchingColumns: 'Nessuna colonna corrispondente',
    none: '(nessuno/a)',
    ok: 'OK',
    order: 'Ordine',
    reset: 'Resetta',
    searchColumns: 'Cerca colonne',
    showHideColumns: 'Mostra o nascondi tutte le colonne visualizzate',
    sort: 'Classifica',
    sortAscending: 'Classifica in ordine crescente',
    sortBy: 'Classifica per',
    sortDescending: 'Classifica in ordine decrescente',
    sortOrder: 'Ordine di classificazione',
    viewSettings: 'Impostazioni view',
  },
} satisfies Ui5MessageBundles<Ui5MetadataTableSettingsMessageKey>

const extraMetadataTableSettingsMessages: Readonly<Record<string, Partial<Record<Ui5MetadataTableSettingsMessageKey, string>>>> = {
  'ar': { applyFilter: 'تطبيق عامل التصفية', columns: 'الأعمدة', defineFilterConditions: 'تحديد شروط التصفية', editFilterConditions: 'تحرير شروط التصفية ({0})', filterBy: 'تصفية حسب {0}', moveColumnDown: 'نقل العمود لأسفل', moveColumnUp: 'نقل العمود لأعلى', order: 'الترتيب', searchColumns: 'البحث في الأعمدة', showHideColumns: 'إظهار أو إخفاء كل الأعمدة المعروضة', sortOrder: 'ترتيب الفرز' },
  'es': { applyFilter: 'Aplicar filtro', columns: 'Columnas', defineFilterConditions: 'Definir condiciones de filtro', editFilterConditions: 'Editar {0} condiciones de filtro', filterBy: 'Filtrar por {0}', moveColumnDown: 'Mover columna hacia abajo', moveColumnUp: 'Mover columna hacia arriba', order: 'Orden', searchColumns: 'Buscar columnas', showHideColumns: 'Mostrar u ocultar todas las columnas visibles', sortOrder: 'Orden de clasificación' },
  'id': { applyFilter: 'Terapkan filter', columns: 'Kolom', defineFilterConditions: 'Tentukan kondisi filter', editFilterConditions: 'Edit {0} kondisi filter', filterBy: 'Filter menurut {0}', moveColumnDown: 'Pindahkan kolom ke bawah', moveColumnUp: 'Pindahkan kolom ke atas', order: 'Urutan', searchColumns: 'Cari kolom', showHideColumns: 'Tampilkan atau sembunyikan semua kolom yang ditampilkan', sortOrder: 'Urutan pengurutan' },
  'ja': { applyFilter: 'フィルターを適用', columns: '列', defineFilterConditions: 'フィルター条件を定義', editFilterConditions: 'フィルター条件 ({0}) を編集', filterBy: '{0} でフィルター', moveColumnDown: '列を下へ移動', moveColumnUp: '列を上へ移動', order: '順序', searchColumns: '列を検索', showHideColumns: '表示中の列をすべて表示または非表示', sortOrder: '並べ替え順序' },
  'ka': { applyFilter: 'ფილტრის გამოყენება', columns: 'სვეტები', defineFilterConditions: 'ფილტრის პირობების განსაზღვრა', editFilterConditions: 'ფილტრის {0} პირობის რედაქტირება', filterBy: 'ფილტრი: {0}', moveColumnDown: 'სვეტის ქვემოთ გადატანა', moveColumnUp: 'სვეტის ზემოთ გადატანა', order: 'თანმიმდევრობა', searchColumns: 'სვეტების ძიება', showHideColumns: 'ყველა ნაჩვენები სვეტის ჩვენება ან დამალვა', sortOrder: 'დალაგების თანმიმდევრობა' },
  'ko': { applyFilter: '필터 적용', columns: '열', defineFilterConditions: '필터 조건 정의', editFilterConditions: '필터 조건 {0}개 편집', filterBy: '{0}(으)로 필터링', moveColumnDown: '열 아래로 이동', moveColumnUp: '열 위로 이동', order: '순서', searchColumns: '열 검색', showHideColumns: '표시된 모든 열 표시 또는 숨기기', sortOrder: '정렬 순서' },
  'pl': { applyFilter: 'Zastosuj filtr', columns: 'Kolumny', defineFilterConditions: 'Zdefiniuj warunki filtrowania', editFilterConditions: 'Edytuj warunki filtrowania ({0})', filterBy: 'Filtruj według: {0}', moveColumnDown: 'Przenieś kolumnę w dół', moveColumnUp: 'Przenieś kolumnę w górę', order: 'Kolejność', searchColumns: 'Szukaj kolumn', showHideColumns: 'Pokaż lub ukryj wszystkie wyświetlane kolumny', sortOrder: 'Kolejność sortowania' },
  'pt-br': { applyFilter: 'Aplicar filtro', columns: 'Colunas', defineFilterConditions: 'Definir condições de filtro', editFilterConditions: 'Editar {0} condições de filtro', filterBy: 'Filtrar por {0}', moveColumnDown: 'Mover coluna para baixo', moveColumnUp: 'Mover coluna para cima', order: 'Ordem', searchColumns: 'Pesquisar colunas', showHideColumns: 'Mostrar ou ocultar todas as colunas exibidas', sortOrder: 'Ordem de classificação' },
  'ru': { applyFilter: 'Применить фильтр', columns: 'Столбцы', defineFilterConditions: 'Задать условия фильтра', editFilterConditions: 'Изменить условия фильтра ({0})', filterBy: 'Фильтр по {0}', moveColumnDown: 'Переместить столбец вниз', moveColumnUp: 'Переместить столбец вверх', order: 'Порядок', searchColumns: 'Поиск столбцов', showHideColumns: 'Показать или скрыть все отображаемые столбцы', sortOrder: 'Порядок сортировки' },
  'tr': { applyFilter: 'Filtreyi uygula', columns: 'Sütunlar', defineFilterConditions: 'Filtre koşullarını tanımla', editFilterConditions: '{0} filtre koşulunu düzenle', filterBy: '{0} ölçütüne göre filtrele', moveColumnDown: 'Sütunu aşağı taşı', moveColumnUp: 'Sütunu yukarı taşı', order: 'Sıra', searchColumns: 'Sütunlarda ara', showHideColumns: 'Görüntülenen tüm sütunları göster veya gizle', sortOrder: 'Sıralama düzeni' },
  'uk': { applyFilter: 'Застосувати фільтр', columns: 'Стовпці', defineFilterConditions: 'Визначити умови фільтра', editFilterConditions: 'Змінити умови фільтра ({0})', filterBy: 'Фільтрувати за {0}', moveColumnDown: 'Перемістити стовпець униз', moveColumnUp: 'Перемістити стовпець угору', order: 'Порядок', searchColumns: 'Пошук стовпців', showHideColumns: 'Показати або приховати всі відображені стовпці', sortOrder: 'Порядок сортування' },
  'uz': { applyFilter: 'Filtrni qo‘llash', columns: 'Ustunlar', defineFilterConditions: 'Filtr shartlarini belgilash', editFilterConditions: '{0} ta filtr shartini tahrirlash', filterBy: '{0} bo‘yicha filtrlash', moveColumnDown: 'Ustunni pastga ko‘chirish', moveColumnUp: 'Ustunni yuqoriga ko‘chirish', order: 'Tartib', searchColumns: 'Ustunlarni qidirish', showHideColumns: 'Ko‘rsatilgan barcha ustunlarni ko‘rsatish yoki yashirish', sortOrder: 'Saralash tartibi' },
  'vi': { applyFilter: 'Áp dụng bộ lọc', columns: 'Cột', defineFilterConditions: 'Xác định điều kiện lọc', editFilterConditions: 'Chỉnh sửa {0} điều kiện lọc', filterBy: 'Lọc theo {0}', moveColumnDown: 'Di chuyển cột xuống', moveColumnUp: 'Di chuyển cột lên', order: 'Thứ tự', searchColumns: 'Tìm cột', showHideColumns: 'Hiển thị hoặc ẩn tất cả các cột đang hiển thị', sortOrder: 'Thứ tự sắp xếp' },
  'zh-cn': { applyFilter: '应用筛选器', columns: '列', defineFilterConditions: '定义筛选条件', editFilterConditions: '编辑 {0} 个筛选条件', filterBy: '按 {0} 筛选', moveColumnDown: '下移列', moveColumnUp: '上移列', order: '顺序', searchColumns: '搜索列', showHideColumns: '显示或隐藏所有已显示的列', sortOrder: '排序顺序' },
}

const sapViewSettingsMessageKeys: ReadonlyArray<readonly [Ui5MetadataTableSettingsMessageKey, Ui5ViewSettingsDialogMessageKey]> = [
  ['apply', 'VIEWSETTINGS_ACCEPT'],
  ['cancel', 'VIEWSETTINGS_CANCEL'],
  ['clearFilter', 'VIEWSETTINGS_CLEAR_FILTER_TOOLTIP'],
  ['filter', 'VIEWSETTINGS_TITLE_FILTER'],
  ['noMatchingColumns', 'VIEWSETTINGS_NO_RESULTS'],
  ['none', 'VIEWSETTINGS_NONE_ITEM_FILTER'],
  ['ok', 'VIEWSETTINGS_ACCEPT'],
  ['reset', 'VIEWSETTINGS_RESET'],
  ['sort', 'VIEWSETTINGS_TITLE_SORT'],
  ['sortAscending', 'VIEWSETTINGS_ASCENDING_ITEM'],
  ['sortDescending', 'VIEWSETTINGS_DESCENDING_ITEM'],
  ['sortBy', 'VIEWSETTINGS_SORT_BY'],
  ['viewSettings', 'VIEWSETTINGS_TITLE'],
]

const clearSortMessages: Readonly<Record<string, string>> = {
  'ar': 'مسح الفرز',
  'es': 'Borrar orden',
  'id': 'Hapus pengurutan',
  'ja': '並べ替えをクリア',
  'ka': 'დალაგების გასუფთავება',
  'ko': '정렬 지우기',
  'pl': 'Wyczyść sortowanie',
  'pt-br': 'Limpar classificação',
  'ru': 'Сбросить сортировку',
  'tr': 'Sıralamayı temizle',
  'uk': 'Очистити сортування',
  'uz': 'Saralashni tozalash',
  'vi': 'Xóa sắp xếp',
  'zh-cn': '清除排序',
}

/** Combines SAP's generated column/filter/sort text with translations for metadata-only actions. */
export function useUi5MetadataTableSettingsMessages() {
  const language = useUi5LocaleLanguage()
  return computed(() => {
    const locale = language.value.trim().replaceAll('_', '-').toLowerCase()
    const [base = 'en'] = locale.split('-')
    const messages = { ...resolveUi5Messages(ui5MetadataTableSettingsMessages, language.value) }
    if (Object.hasOwn(ui5MetadataTableSettingsMessages, base))
      return messages
    for (const [key, sapKey] of sapViewSettingsMessageKeys)
      messages[key] = getUi5ViewSettingsDialogMessage(sapKey)
    const extra = extraMetadataTableSettingsMessages[locale] ?? extraMetadataTableSettingsMessages[base]
    return {
      ...messages,
      ...extra,
      clearSort: clearSortMessages[locale] ?? clearSortMessages[base] ?? messages.clearSort,
      viewSettings: base === 'ka' ? 'ხედის პარამეტრები' : base === 'uz' ? 'Ko‘rinish sozlamalari' : messages.viewSettings,
    }
  })
}
