import type { Ui5MessageBundles } from '@ui5-vue/core/ui5Messages'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { ui5MacroTableLocaleMessages } from './ui5MacroLocaleMessages'

export type Ui5MacroTableMessageKey = 'deferredSearch' | 'filter' | 'sort' | 'columns' | 'exportCsv' | 'exportUnavailable' | 'exportFileName' | 'toggleDetails' | 'showDetails' | 'hideDetails' | 'retry'

/**
 * Table actions and search hints. The filter, sort, columns, and details labels use the
 * OpenUI5 terminology. CSV is the format emitted by this component's own export action.
 */
export const ui5MacroTableMessages: Ui5MessageBundles<Ui5MacroTableMessageKey> = {
  en: {
    deferredSearch: 'Press Go to load results',
    filter: 'Filter',
    sort: 'Sort',
    columns: 'Columns',
    exportCsv: 'Download CSV',
    exportUnavailable: 'Table results are unavailable for export.',
    exportFileName: 'Table results',
    toggleDetails: 'Toggle Details',
    showDetails: 'Show More per Row',
    hideDetails: 'Show Less per Row',
    retry: 'Retry',
  },
  de: {
    deferredSearch: 'Start wählen, um die Ergebnisse zu laden',
    filter: 'Filter',
    sort: 'Sortieren',
    columns: 'Spalten',
    exportCsv: 'CSV herunterladen',
    exportUnavailable: 'Die Tabellenergebnisse sind für den Export nicht verfügbar.',
    exportFileName: 'Tabellenergebnisse',
    toggleDetails: 'Details ein-/ausblenden',
    showDetails: 'Mehr je Zeile anzeigen',
    hideDetails: 'Weniger je Zeile anzeigen',
    retry: 'Erneut versuchen',
  },
  fr: {
    deferredSearch: 'Appuyez sur Lancer pour charger les résultats',
    filter: 'Filtrer',
    sort: 'Trier',
    columns: 'Colonnes',
    exportCsv: 'Télécharger le CSV',
    exportUnavailable: 'Les résultats de la table ne sont pas disponibles pour l\'exportation.',
    exportFileName: 'Résultats de la table',
    toggleDetails: 'Activer/désactiver les détails',
    showDetails: 'Afficher plus par ligne',
    hideDetails: 'Afficher moins par ligne',
    retry: 'Réessayer',
  },
  it: {
    deferredSearch: 'Premere Avvio per caricare i risultati',
    filter: 'Filtra',
    sort: 'Classifica',
    columns: 'Colonne',
    exportCsv: 'Scarica CSV',
    exportUnavailable: 'I risultati della tabella non sono disponibili per l\'esportazione.',
    exportFileName: 'Risultati della tabella',
    toggleDetails: 'Attiva/Disattiva dettagli',
    showDetails: 'Mostra di più per riga',
    hideDetails: 'Mostra di meno per riga',
    retry: 'Riprova',
  },
}

export function useUi5MacroTableMessages() {
  return useUi5Messages(ui5MacroTableMessages, ui5MacroTableLocaleMessages)
}
