import type { Ui5FioriFloorplanMessageKey } from './ui5FioriFloorplanMessages'

const keys: readonly Ui5FioriFloorplanMessageKey[] = [
  'newObject',
  'newTyped',
  'unnamedObject',
  'generalInformation',
  'chartAndTable',
  'chart',
  'table',
  'resultsView',
  'enterRequiredFilters',
  'pressGo',
  'listColumn',
  'detailsColumn',
  'relatedDetailsColumn',
  'pageColumns',
]

const translations: Readonly<Record<string, readonly string[]>> = {
  'ar': ['إدخال جديد', 'جديد: {0}', 'كائن بلا اسم', 'معلومات عامة', 'مخطط + جدول', 'المخطط فقط', 'الجدول فقط', 'عرض النتائج', 'أدخل عوامل التصفية المطلوبة لتحميل النتائج', 'اضغط على تنفيذ لتحميل النتائج', 'قائمة', 'تفاصيل', 'تفاصيل ذات صلة', 'أعمدة الصفحة'],
  'es': ['Nueva entrada', 'Nuevo: {0}', 'Objeto sin nombre', 'Información general', 'Gráfico + tabla', 'Solo el gráfico', 'Solo la tabla', 'Vista de resultados', 'Introduzca los filtros obligatorios para cargar los resultados', 'Pulse Iniciar para cargar los resultados', 'Lista', 'Detalles', 'Detalles relacionados', 'Columnas de página'],
  'id': ['Entri baru', 'Baru: {0}', 'Objek tanpa nama', 'Informasi umum', 'Bagan + tabel', 'Bagan saja', 'Tabel saja', 'Tampilan hasil', 'Masukkan filter wajib untuk memuat hasil', 'Tekan Mulai untuk memuat hasil', 'Daftar', 'Detail', 'Detail terkait', 'Kolom halaman'],
  'ja': ['新しい項目', '新規: {0}', '名前のないオブジェクト', '一般情報', 'グラフ＋表', 'グラフのみ', '表のみ', '結果ビュー', '結果を読み込むには必須フィルターを入力してください', '実行を押して結果を読み込みます', 'リスト', '詳細', '関連詳細', 'ページ列'],
  'ka': ['ახალი ჩანაწერი', 'ახალი: {0}', 'უსახელო ობიექტი', 'ზოგადი ინფორმაცია', 'დიაგრამა + ცხრილი', 'მხოლოდ დიაგრამა', 'მხოლოდ ცხრილი', 'შედეგების ხედი', 'შედეგების ჩასატვირთად შეიყვანეთ სავალდებულო ფილტრები', 'შედეგების ჩასატვირთად დააჭირეთ დაწყებას', 'სია', 'დეტალები', 'დაკავშირებული დეტალები', 'გვერდის სვეტები'],
  'ko': ['새 항목', '새 항목: {0}', '이름 없는 객체', '일반 정보', '차트 + 표', '차트만', '표만', '결과 뷰', '결과를 로드하려면 필수 필터를 입력하십시오', '이동을 눌러 결과를 로드하십시오', '목록', '세부 정보', '관련 세부 정보', '페이지 열'],
  'pl': ['Nowy wpis', 'Nowy: {0}', 'Obiekt bez nazwy', 'Informacje ogólne', 'Wykres + tabela', 'Tylko wykres', 'Tylko tabela', 'Widok wyników', 'Wprowadź wymagane filtry, aby załadować wyniki', 'Naciśnij Start, aby załadować wyniki', 'Lista', 'Szczegóły', 'Powiązane szczegóły', 'Kolumny strony'],
  'pt-br': ['Nova entrada', 'Novo: {0}', 'Objeto sem nome', 'Informações gerais', 'Gráfico + tabela', 'Somente gráfico', 'Somente tabela', 'Visualização dos resultados', 'Insira os filtros obrigatórios para carregar os resultados', 'Pressione Ir para carregar os resultados', 'Lista', 'Detalhes', 'Detalhes relacionados', 'Colunas da página'],
  'ru': ['Новая запись', 'Новый: {0}', 'Объект без имени', 'Общая информация', 'Диаграмма + таблица', 'Только диаграмма', 'Только таблица', 'Представление результатов', 'Введите обязательные фильтры для загрузки результатов', 'Нажмите «Перейти», чтобы загрузить результаты', 'Список', 'Подробности', 'Связанные подробности', 'Столбцы страницы'],
  'tr': ['Yeni kayıt', 'Yeni: {0}', 'Adsız nesne', 'Genel bilgiler', 'Grafik + tablo', 'Yalnızca grafik', 'Yalnızca tablo', 'Sonuç görünümü', 'Sonuçları yüklemek için zorunlu filtreleri girin', 'Sonuçları yüklemek için Git’e basın', 'Liste', 'Ayrıntılar', 'İlgili ayrıntılar', 'Sayfa sütunları'],
  'uk': ['Новий запис', 'Новий: {0}', 'Об’єкт без назви', 'Загальна інформація', 'Діаграма + таблиця', 'Лише діаграма', 'Лише таблиця', 'Подання результатів', 'Введіть обов’язкові фільтри, щоб завантажити результати', 'Натисніть «Перейти», щоб завантажити результати', 'Список', 'Докладно', 'Пов’язані відомості', 'Стовпці сторінки'],
  'uz': ['Yangi yozuv', 'Yangi: {0}', 'Nomsiz obyekt', 'Umumiy maʼlumot', 'Diagramma + jadval', 'Faqat diagramma', 'Faqat jadval', 'Natijalar ko‘rinishi', 'Natijalarni yuklash uchun majburiy filtrlarni kiriting', 'Natijalarni yuklash uchun Bosish tugmasini bosing', 'Ro‘yxat', 'Tafsilotlar', 'Tegishli tafsilotlar', 'Sahifa ustunlari'],
  'vi': ['Mục mới', 'Mới: {0}', 'Đối tượng chưa đặt tên', 'Thông tin chung', 'Biểu đồ + bảng', 'Chỉ biểu đồ', 'Chỉ bảng', 'Chế độ xem kết quả', 'Nhập các bộ lọc bắt buộc để tải kết quả', 'Nhấn Đi để tải kết quả', 'Danh sách', 'Chi tiết', 'Chi tiết liên quan', 'Cột trang'],
  'zh-cn': ['新条目', '新建：{0}', '未命名对象', '常规信息', '图表＋表格', '仅图表', '仅表格', '结果视图', '请输入必填筛选器以加载结果', '按“执行”以加载结果', '列表', '详细信息', '相关详细信息', '页面列'],
}

export const ui5FioriFloorplanLocaleMessages: Readonly<Record<string, Partial<Record<Ui5FioriFloorplanMessageKey, string>>>> = Object.fromEntries(
  Object.entries(translations).map(([locale, values]) => [locale, Object.fromEntries(keys.map((key, index) => [key, values[index]]))]),
) as Readonly<Record<string, Partial<Record<Ui5FioriFloorplanMessageKey, string>>>>
