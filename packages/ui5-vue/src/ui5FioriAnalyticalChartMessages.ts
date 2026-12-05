import type { Ui5AdditionalMessageLanguage, Ui5MessageBundles } from '@ui5-vue/core/ui5Messages'

export type Ui5FioriAnalyticalChartMessageKey = 'noData' | 'unassigned'

/** Texts of Ui5FioriAnalyticalChart: the empty state and the label of a data point without a category. */
export const ui5FioriAnalyticalChartMessages: Ui5MessageBundles<Ui5FioriAnalyticalChartMessageKey> = {
  en: { noData: 'No data', unassigned: 'Unassigned' },
  de: { noData: 'Keine Daten', unassigned: 'Nicht zugeordnet' },
  fr: { noData: 'Aucune donnée', unassigned: 'Non attribué' },
  it: { noData: 'Nessun dato', unassigned: 'Non assegnato' },
}

export const ui5FioriAnalyticalChartLocaleMessages: Record<Ui5AdditionalMessageLanguage, Record<Ui5FioriAnalyticalChartMessageKey, string>> = {
  'ar': { noData: 'لا توجد بيانات', unassigned: 'غير معيّن' },
  'es': { noData: 'No hay datos', unassigned: 'Sin asignar' },
  'id': { noData: 'Tidak ada data', unassigned: 'Belum ditetapkan' },
  'ja': { noData: 'データがありません', unassigned: '未割当' },
  'ka': { noData: 'მონაცემები არ არის', unassigned: 'მიუნიჭებელი' },
  'ko': { noData: '데이터가 없습니다', unassigned: '미지정' },
  'pl': { noData: 'Brak danych', unassigned: 'Nieprzypisane' },
  'pt-br': { noData: 'Sem dados', unassigned: 'Não atribuído' },
  'ru': { noData: 'Нет данных', unassigned: 'Не назначено' },
  'tr': { noData: 'Veri yok', unassigned: 'Atanmamış' },
  'uk': { noData: 'Немає даних', unassigned: 'Не призначено' },
  'uz': { noData: 'Maʼlumot yo‘q', unassigned: 'Tayinlanmagan' },
  'vi': { noData: 'Không có dữ liệu', unassigned: 'Chưa gán' },
  'zh-cn': { noData: '无数据', unassigned: '未分配' },
}
