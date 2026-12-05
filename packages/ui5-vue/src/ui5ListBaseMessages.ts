import type { Ui5MessageBundles } from '@ui5-vue/core/ui5Messages'

type Ui5ListBaseMessageKey = 'selectAll' | 'loading' | 'deselectAll'

/**
 * Table select-all checkbox label (sap.m PERSODIALOG_SELECT_ALL), the busy indicator text (sap.m INFOTILE_LOADING) and
 * the ClearAll header tooltip (sap.m TABLE_CLEARBUTTON_TOOLTIP).
 */
export const ui5ListBaseMessages: Ui5MessageBundles<Ui5ListBaseMessageKey> = {
  en: { selectAll: 'Select All', loading: 'Loading', deselectAll: 'Deselect All' },
  de: { selectAll: 'Alle markieren', loading: 'Wird geladen', deselectAll: 'Alle Markierungen löschen' },
  fr: { selectAll: 'Tout sélectionner', loading: 'Chargement', deselectAll: 'Désélectionner tout' },
  it: { selectAll: 'Seleziona tutto', loading: 'In caricamento', deselectAll: 'Deseleziona tutto' },
}
