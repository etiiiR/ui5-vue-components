import type { Ui5AdditionalMessageLanguage, Ui5MessageBundles, Ui5MessageOverrides } from '@ui5-vue/core/ui5Messages'
import type { ComputedRef } from 'vue'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { resolveUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed } from 'vue'
import { getUi5ODataDraftMessages } from './ui5ODataDraftMessages'

export type Ui5ObjectActionParametersMessageKey = 'cancel' | 'select' | 'yes' | 'no' | 'enterValue' | 'enterParameter' | 'hiddenParameterDefaultMissing' | 'refreshFailed'

/** Labels and validation for Fiori actions and their parameter dialog. */
export const ui5ObjectActionParametersMessages: Ui5MessageBundles<Ui5ObjectActionParametersMessageKey> = {
  en: {
    cancel: 'Cancel',
    select: 'Select',
    yes: 'Yes',
    no: 'No',
    enterValue: 'Enter a value.',
    enterParameter: 'Enter {0}.',
    hiddenParameterDefaultMissing: 'No default value is available for the hidden parameter {0}.',
    refreshFailed: 'The action completed. Refresh failed. {0}',
  },
  de: {
    cancel: 'Abbrechen',
    select: 'Auswählen',
    yes: 'Ja',
    no: 'Nein',
    enterValue: 'Geben Sie einen Wert ein.',
    enterParameter: 'Geben Sie einen Wert für {0} ein.',
    hiddenParameterDefaultMissing: 'Für den ausgeblendeten Parameter {0} ist kein Standardwert verfügbar.',
    refreshFailed: 'Die Aktion wurde ausgeführt. Die Aktualisierung ist fehlgeschlagen. {0}',
  },
  fr: {
    cancel: 'Annuler',
    select: 'Sélectionner',
    yes: 'Oui',
    no: 'Non',
    enterValue: 'Saisissez une valeur.',
    enterParameter: 'Saisissez une valeur pour {0}.',
    hiddenParameterDefaultMissing: 'Aucune valeur par défaut n’est disponible pour le paramètre masqué {0}.',
    refreshFailed: 'L’action a été exécutée. L’actualisation a échoué. {0}',
  },
  it: {
    cancel: 'Annulla',
    select: 'Seleziona',
    yes: 'Sì',
    no: 'No',
    enterValue: 'Immetti un valore.',
    enterParameter: 'Immetti un valore per {0}.',
    hiddenParameterDefaultMissing: 'Non è disponibile un valore predefinito per il parametro nascosto {0}.',
    refreshFailed: 'L’azione è stata eseguita. L’aggiornamento non è riuscito. {0}',
  },
}

const actionMessages = {
  'ar': { enterValue: 'أدخل قيمة.', enterParameter: 'أدخل قيمة لـ {0}.', hiddenParameterDefaultMissing: 'لا تتوفر قيمة افتراضية للمعامل المخفي {0}.', refreshFailed: 'اكتمل الإجراء. تعذّر تحديث البيانات. {0}' },
  'es': { enterValue: 'Introduce un valor.', enterParameter: 'Introduce un valor para {0}.', hiddenParameterDefaultMissing: 'No hay un valor predeterminado para el parámetro oculto {0}.', refreshFailed: 'La acción se completó. No se pudieron actualizar los datos. {0}' },
  'id': { enterValue: 'Masukkan nilai.', enterParameter: 'Masukkan nilai untuk {0}.', hiddenParameterDefaultMissing: 'Tidak ada nilai default untuk parameter tersembunyi {0}.', refreshFailed: 'Tindakan selesai. Data tidak dapat dimuat ulang. {0}' },
  'ja': { enterValue: '値を入力してください。', enterParameter: '{0} の値を入力してください。', hiddenParameterDefaultMissing: '非表示のパラメータ {0} のデフォルト値がありません。', refreshFailed: 'アクションは完了しました。データの再読み込みに失敗しました。{0}' },
  'ka': { enterValue: 'შეიყვანეთ მნიშვნელობა.', enterParameter: 'შეიყვანეთ მნიშვნელობა ველისთვის {0}.', hiddenParameterDefaultMissing: 'დამალული პარამეტრისთვის {0} ნაგულისხმევი მნიშვნელობა არ არის ხელმისაწვდომი.', refreshFailed: 'მოქმედება დასრულდა. მონაცემები ვერ განახლდა. {0}' },
  'ko': { enterValue: '값을 입력하십시오.', enterParameter: '{0} 값을 입력하십시오.', hiddenParameterDefaultMissing: '숨겨진 매개변수 {0}에 기본값이 없습니다.', refreshFailed: '작업이 완료되었습니다. 데이터를 새로 고치지 못했습니다. {0}' },
  'pl': { enterValue: 'Wprowadź wartość.', enterParameter: 'Wprowadź wartość dla {0}.', hiddenParameterDefaultMissing: 'Brak wartości domyślnej dla ukrytego parametru {0}.', refreshFailed: 'Wykonano działanie. Nie udało się odświeżyć danych. {0}' },
  'pt-br': { enterValue: 'Insira um valor.', enterParameter: 'Insira um valor para {0}.', hiddenParameterDefaultMissing: 'Nenhum valor padrão está disponível para o parâmetro oculto {0}.', refreshFailed: 'A ação foi concluída. Não foi possível atualizar os dados. {0}' },
  'ru': { enterValue: 'Введите значение.', enterParameter: 'Введите значение для {0}.', hiddenParameterDefaultMissing: 'Для скрытого параметра {0} не задано значение по умолчанию.', refreshFailed: 'Действие выполнено. Не удалось обновить данные. {0}' },
  'tr': { enterValue: 'Bir değer girin.', enterParameter: '{0} için bir değer girin.', hiddenParameterDefaultMissing: 'Gizli {0} parametresi için varsayılan değer yok.', refreshFailed: 'İşlem tamamlandı. Veriler yenilenemedi. {0}' },
  'uk': { enterValue: 'Введіть значення.', enterParameter: 'Введіть значення для {0}.', hiddenParameterDefaultMissing: 'Для прихованого параметра {0} немає значення за замовчуванням.', refreshFailed: 'Дію виконано. Не вдалося оновити дані. {0}' },
  'uz': { enterValue: 'Qiymat kiriting.', enterParameter: '{0} uchun qiymat kiriting.', hiddenParameterDefaultMissing: 'Yashirin {0} parametri uchun standart qiymat mavjud emas.', refreshFailed: 'Amal bajarildi. Maʼlumotlarni yangilab boʻlmadi. {0}' },
  'vi': { enterValue: 'Nhập giá trị.', enterParameter: 'Nhập giá trị cho {0}.', hiddenParameterDefaultMissing: 'Không có giá trị mặc định cho tham số ẩn {0}.', refreshFailed: 'Thao tác đã hoàn tất. Không thể làm mới dữ liệu. {0}' },
  'zh-cn': { enterValue: '请输入值。', enterParameter: '请输入 {0} 的值。', hiddenParameterDefaultMissing: '隐藏参数 {0} 没有可用的默认值。', refreshFailed: '操作已完成。数据刷新失败。{0}' },
} satisfies Record<Ui5AdditionalMessageLanguage, Pick<Record<Ui5ObjectActionParametersMessageKey, string>, 'enterValue' | 'enterParameter' | 'hiddenParameterDefaultMissing' | 'refreshFailed'>>

type ActionMessages = Pick<Record<Ui5ObjectActionParametersMessageKey, string>, 'enterValue' | 'enterParameter' | 'hiddenParameterDefaultMissing' | 'refreshFailed'>
const actionMessagesByLocale: Readonly<Record<string, ActionMessages>> = actionMessages

/**
 * The project translations of one language, completed with SAP's draft wording (Cancel, Select, Yes, No). Built for the
 * requested language only: the draft wording comes from the language chunks of the production build, and looking it up
 * for every language up front would download every chunk (and resolve before any of them arrived).
 */
function localeOverrides(language: string | undefined): Ui5MessageOverrides<Ui5ObjectActionParametersMessageKey> {
  const locale = (language ?? '').trim().replaceAll('_', '-').toLowerCase()
  const overrides: Record<string, Partial<Record<Ui5ObjectActionParametersMessageKey, string>>> = {}
  for (const key of new Set([locale.split('-')[0] ?? '', locale])) {
    if (!Object.hasOwn(actionMessagesByLocale, key))
      continue
    const { cancel, select, yes, no } = getUi5ODataDraftMessages(key)
    overrides[key] = { cancel, select, yes, no, ...actionMessagesByLocale[key] }
  }
  return overrides
}

export function resolveUi5ObjectActionParametersMessages(language: string | undefined): Readonly<Record<Ui5ObjectActionParametersMessageKey, string>> {
  return resolveUi5Messages(ui5ObjectActionParametersMessages, language, localeOverrides(language))
}

export function useUi5ObjectActionParametersMessages(): ComputedRef<Readonly<Record<Ui5ObjectActionParametersMessageKey, string>>> {
  const language = useUi5LocaleLanguage()
  return computed(() => resolveUi5ObjectActionParametersMessages(language.value))
}
