export type Ui5DateTimePickerMessageKey = 'DATETIMEPICKER_DATE' | 'DATETIMEPICKER_TIME' | 'DATETIMEPICKER_TYPE' | 'DATETIMEPICKER_POPOVER_ACCESSIBLE_NAME'

const translations: Record<string, Partial<Record<Ui5DateTimePickerMessageKey, string>>> = {
  de: {
    DATETIMEPICKER_DATE: 'Datum',
    DATETIMEPICKER_TIME: 'Uhrzeit',
    DATETIMEPICKER_TYPE: 'Datum und Uhrzeit',
    DATETIMEPICKER_POPOVER_ACCESSIBLE_NAME: 'Datum und Uhrzeit auswählen für {0}',
  },
  en: {
    DATETIMEPICKER_DATE: 'Date',
    DATETIMEPICKER_TIME: 'Time',
    DATETIMEPICKER_TYPE: 'Date and time input',
    DATETIMEPICKER_POPOVER_ACCESSIBLE_NAME: 'Choose date and time for {0}',
  },
  es: {
    DATETIMEPICKER_DATE: 'Fecha',
    DATETIMEPICKER_TIME: 'Hora',
    DATETIMEPICKER_TYPE: 'Entrada de fecha y hora',
    DATETIMEPICKER_POPOVER_ACCESSIBLE_NAME: 'Elegir fecha y hora para {0}',
  },
  fr: {
    DATETIMEPICKER_DATE: 'Date',
    DATETIMEPICKER_TIME: 'Heure',
    DATETIMEPICKER_TYPE: 'Saisie de la date et de l’heure',
    DATETIMEPICKER_POPOVER_ACCESSIBLE_NAME: 'Choisir la date et l’heure pour {0}',
  },
  it: {
    DATETIMEPICKER_DATE: 'Data',
    DATETIMEPICKER_TIME: 'Ora',
    DATETIMEPICKER_TYPE: 'Input data e ora',
    DATETIMEPICKER_POPOVER_ACCESSIBLE_NAME: 'Scegli data e ora per {0}',
  },
  ja: {
    DATETIMEPICKER_DATE: '日付',
    DATETIMEPICKER_TIME: '時刻',
    DATETIMEPICKER_TYPE: '日付と時刻の入力',
    DATETIMEPICKER_POPOVER_ACCESSIBLE_NAME: '{0} の日付と時刻を選択',
  },
  zh: {
    DATETIMEPICKER_DATE: '日期',
    DATETIMEPICKER_TIME: '时间',
    DATETIMEPICKER_TYPE: '日期和时间输入',
    DATETIMEPICKER_POPOVER_ACCESSIBLE_NAME: '选择 {0} 的日期和时间',
  },
}

export function getUi5DateTimePickerMessage(locale: string | undefined, key: Ui5DateTimePickerMessageKey, value?: string) {
  const language = (locale || 'en').toLowerCase().split(/[-_]/)[0] ?? 'en'
  const template = translations[language]?.[key] ?? translations.en![key]!
  const translated = value === undefined ? template : template.replace('{0}', value)
  if (key === 'DATETIMEPICKER_DATE' || key === 'DATETIMEPICKER_TIME')
    return translated
  if (key === 'DATETIMEPICKER_TYPE')
    return translated
  return translated
}
