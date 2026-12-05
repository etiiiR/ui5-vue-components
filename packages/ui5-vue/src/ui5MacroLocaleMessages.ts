import type { Ui5MacroFilterBarMessageKey } from './ui5MacroFilterBarMessages'
import type { Ui5MacroTableMessageKey } from './ui5MacroTableMessages'

const tableKeys: readonly Ui5MacroTableMessageKey[] = ['deferredSearch', 'filter', 'sort', 'columns', 'exportCsv', 'exportUnavailable', 'exportFileName']

const requiredFilterTexts: Readonly<Record<string, string>> = {
  'ar': 'أدخل قيمة لهذا العامل المطلوب.',
  'es': 'Introduzca un valor para este filtro obligatorio.',
  'id': 'Masukkan nilai untuk filter wajib ini.',
  'ja': 'この必須フィルターの値を入力してください。',
  'ka': 'შეიყვანეთ ამ სავალდებულო ფილტრის მნიშვნელობა.',
  'ko': '이 필수 필터의 값을 입력하십시오.',
  'pl': 'Wprowadź wartość dla tego wymaganego filtra.',
  'pt-br': 'Insira um valor para este filtro obrigatório.',
  'ru': 'Введите значение для этого обязательного фильтра.',
  'tr': 'Bu zorunlu filtre için bir değer girin.',
  'uk': 'Введіть значення для цього обов’язкового фільтра.',
  'uz': 'Bu majburiy filtr uchun qiymat kiriting.',
  'vi': 'Nhập giá trị cho bộ lọc bắt buộc này.',
  'zh-cn': '请输入此必填筛选器的值。',
}

const tableTexts: Readonly<Record<string, readonly string[]>> = {
  'ar': ['اضغط على تنفيذ لتحميل النتائج', 'تصفية', 'فرز', 'الأعمدة', 'تنزيل CSV', 'نتائج الجدول غير متاحة للتصدير.', 'نتائج الجدول'],
  'es': ['Pulse Iniciar para cargar los resultados', 'Filtrar', 'Ordenar', 'Columnas', 'Descargar CSV', 'Los resultados de la tabla no están disponibles para exportar.', 'Resultados de la tabla'],
  'id': ['Tekan Mulai untuk memuat hasil', 'Filter', 'Urutkan', 'Kolom', 'Unduh CSV', 'Hasil tabel tidak tersedia untuk diekspor.', 'Hasil tabel'],
  'ja': ['実行を押して結果を読み込みます', 'フィルター', '並べ替え', '列', 'CSVをダウンロード', 'テーブルの結果はエクスポートできません。', 'テーブルの結果'],
  'ka': ['შედეგების ჩასატვირთად დააჭირეთ დაწყებას', 'ფილტრი', 'დალაგება', 'სვეტები', 'CSV-ის ჩამოტვირთვა', 'ცხრილის შედეგების ექსპორტი შეუძლებელია.', 'ცხრილის შედეგები'],
  'ko': ['이동을 눌러 결과를 로드하십시오', '필터', '정렬', '열', 'CSV 다운로드', '테이블 결과를 내보낼 수 없습니다.', '테이블 결과'],
  'pl': ['Naciśnij Start, aby załadować wyniki', 'Filtruj', 'Sortuj', 'Kolumny', 'Pobierz CSV', 'Nie można wyeksportować wyników tabeli.', 'Wyniki tabeli'],
  'pt-br': ['Pressione Ir para carregar os resultados', 'Filtrar', 'Classificar', 'Colunas', 'Baixar CSV', 'Os resultados da tabela não estão disponíveis para exportação.', 'Resultados da tabela'],
  'ru': ['Нажмите «Перейти», чтобы загрузить результаты', 'Фильтр', 'Сортировка', 'Столбцы', 'Скачать CSV', 'Результаты таблицы недоступны для экспорта.', 'Результаты таблицы'],
  'tr': ['Sonuçları yüklemek için Git’e basın', 'Filtre', 'Sırala', 'Sütunlar', 'CSV indir', 'Tablo sonuçları dışa aktarılamıyor.', 'Tablo sonuçları'],
  'uk': ['Натисніть «Перейти», щоб завантажити результати', 'Фільтр', 'Сортувати', 'Стовпці', 'Завантажити CSV', 'Результати таблиці недоступні для експорту.', 'Результати таблиці'],
  'uz': ['Natijalarni yuklash uchun Bosish tugmasini bosing', 'Filtr', 'Saralash', 'Ustunlar', 'CSV faylini yuklab olish', 'Jadval natijalarini eksport qilib bo‘lmaydi.', 'Jadval natijalari'],
  'vi': ['Nhấn Đi để tải kết quả', 'Lọc', 'Sắp xếp', 'Cột', 'Tải tệp CSV', 'Không thể xuất kết quả bảng.', 'Kết quả bảng'],
  'zh-cn': ['按“执行”以加载结果', '筛选', '排序', '列', '下载 CSV', '表格结果不可导出。', '表格结果'],
}

function toMessages<Key extends string>(keys: readonly Key[], values: readonly string[] | undefined): Partial<Record<Key, string>> {
  if (!values)
    return {}
  return Object.fromEntries(keys.flatMap((key, index) => values[index] === undefined ? [] : [[key, values[index]]])) as Partial<Record<Key, string>>
}

export const ui5MacroFilterBarLocaleMessages: Readonly<Record<string, Partial<Record<Ui5MacroFilterBarMessageKey, string>>>> = Object.fromEntries(
  Object.entries(requiredFilterTexts).map(([locale, requiredFilter]) => [locale, { requiredFilter }]),
)

export const ui5MacroTableLocaleMessages: Readonly<Record<string, Partial<Record<Ui5MacroTableMessageKey, string>>>> = Object.fromEntries(
  Object.entries(tableTexts).map(([locale, values]) => [locale, toMessages(tableKeys, values)]),
)
