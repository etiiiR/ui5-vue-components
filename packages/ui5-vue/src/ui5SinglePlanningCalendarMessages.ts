import type { Ui5MessageBundles } from '@ui5-vue/core/ui5Messages'

export type Ui5SinglePlanningCalendarMessageKey = 'day' | 'workWeek' | 'week' | 'month'

/** Titles of the built-in views. `day` is sap.m DATEPICKER_HZ_DAY_LABEL and `month` MOBISCROLL_MONTH; `workWeek` and `week` are our own translations. */
export const ui5SinglePlanningCalendarMessages: Ui5MessageBundles<Ui5SinglePlanningCalendarMessageKey> = {
  en: { day: 'Day', workWeek: 'Work Week', week: 'Week', month: 'Month' },
  de: { day: 'Tag', workWeek: 'Arbeitswoche', week: 'Woche', month: 'Monat' },
  fr: { day: 'Jour', workWeek: 'Semaine de travail', week: 'Semaine', month: 'Mois' },
  it: { day: 'Giorno', workWeek: 'Settimana lavorativa', week: 'Settimana', month: 'Mese' },
}
