import { useUi5Messages } from '@ui5-vue/core/ui5Messages'

/** Appointment descriptions from the SAPUI5 1.153 sap.ui.unified resource bundle. */
const messages = {
  en: { listItem: 'List Item', appointment: 'Appointment', selected: 'Selected', tentative: 'Tentative' },
  de: { listItem: 'Listeneintrag', appointment: 'Termin', selected: 'Ausgewählt', tentative: 'Mit Vorbehalt' },
  fr: { listItem: 'Élément de liste', appointment: 'Rendez-vous', selected: 'Sélectionné', tentative: 'Avec réserve' },
  it: { listItem: 'Elemento della lista', appointment: 'Scadenza', selected: 'Selezionato', tentative: 'Con riserva' },
}

export function useUi5CalendarRowMessages() {
  return useUi5Messages(messages)
}
