import type { Ui5MessageBundles } from '@ui5-vue/core/ui5Messages'

/** Texts of the TimePicker clock and input views (sap.m TIMEPICKER_* message bundle 1.153). */
export type Ui5TimePickerViewsMessageKey = 'hours' | 'minutes' | 'seconds' | 'minutesShort' | 'secondsShort' | 'enterHours' | 'enterMinutes' | 'enterSeconds' | 'hourRange' | 'clockDial' | 'timeSelector'

export const ui5TimePickerViewsMessages: Ui5MessageBundles<Ui5TimePickerViewsMessageKey> = {
  en: {
    hours: 'Hours',
    minutes: 'Minutes',
    seconds: 'Seconds',
    minutesShort: 'Min',
    secondsShort: 'Sec',
    enterHours: 'Please enter hours',
    enterMinutes: 'Please enter minutes',
    enterSeconds: 'Please enter seconds',
    hourRange: 'Hour Range',
    clockDial: 'Clock Dial',
    timeSelector: 'Time Selector',
  },
  de: {
    hours: 'Stunden',
    minutes: 'Minuten',
    seconds: 'Sekunden',
    minutesShort: 'Min.',
    secondsShort: 'Sek.',
    enterHours: 'Stunde eingeben',
    enterMinutes: 'Minute eingeben',
    enterSeconds: 'Sekunde eingeben',
    hourRange: 'Stundenbereich vormittags/nachmittags',
    clockDial: 'Zifferblatt',
    timeSelector: 'Zeitauswahl',
  },
  fr: {
    hours: 'Heures',
    minutes: 'Minutes',
    seconds: 'Secondes',
    minutesShort: 'Min.',
    secondsShort: 'Sec.',
    enterHours: 'Entrez les heures.',
    enterMinutes: 'Entrez les minutes.',
    enterSeconds: 'Entrez les secondes.',
    hourRange: 'Plage horaire',
    clockDial: 'Cadran horloge',
    timeSelector: 'Sélecteur horaire',
  },
  it: {
    hours: 'Ore',
    minutes: 'Minuti',
    seconds: 'Secondi',
    minutesShort: 'Min',
    secondsShort: 'Sec',
    enterHours: 'Inserisci ore',
    enterMinutes: 'Inserisci minuti',
    enterSeconds: 'Inserisci secondi',
    hourRange: 'Intervallo di ore',
    clockDial: 'Quadrante dell’orologio',
    timeSelector: 'Selettore orario',
  },
}
