import type { Ui5MessageBundles } from '@ui5-vue/core/ui5Messages'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { ui5FioriFloorplanLocaleMessages } from './ui5FioriFloorplanLocaleMessages'

/** Copy for object pages, analytical views, and flexible columns. */
export type Ui5FioriFloorplanMessageKey
  = | 'newObject' | 'newTyped' | 'unnamedObject' | 'generalInformation'
    | 'chartAndTable' | 'chart' | 'table' | 'resultsView' | 'enterRequiredFilters' | 'pressGo'
    | 'listColumn' | 'detailsColumn' | 'relatedDetailsColumn' | 'pageColumns'

export const ui5FioriFloorplanMessages: Ui5MessageBundles<Ui5FioriFloorplanMessageKey> = {
  en: {
    newObject: 'New entry',
    newTyped: 'New: {0}',
    unnamedObject: 'Unnamed Object',
    generalInformation: 'General information',
    chartAndTable: 'Chart + table',
    chart: 'Chart only',
    table: 'Table only',
    resultsView: 'Results view',
    enterRequiredFilters: 'Enter the required filters to load results',
    pressGo: 'Press Go to load results',
    listColumn: 'List',
    detailsColumn: 'Details',
    relatedDetailsColumn: 'Related details',
    pageColumns: 'Page columns',
  },
  de: {
    newObject: 'Neuer Eintrag',
    newTyped: 'Neu: {0}',
    unnamedObject: 'Unbenanntes Objekt',
    generalInformation: 'Allgemeine Informationen',
    chartAndTable: 'Diagramm + Tabelle',
    chart: 'Nur Diagramm',
    table: 'Nur Tabelle',
    resultsView: 'Ergebnisansicht',
    enterRequiredFilters: 'Geben Sie die erforderlichen Filter ein, um Ergebnisse zu laden',
    pressGo: 'Wählen Sie Start, um Ergebnisse zu laden',
    listColumn: 'Liste',
    detailsColumn: 'Details',
    relatedDetailsColumn: 'Zugehörige Details',
    pageColumns: 'Seitenspalten',
  },
  fr: {
    newObject: 'Nouvelle entrée',
    newTyped: 'Nouveau : {0}',
    unnamedObject: 'Objet sans nom',
    generalInformation: 'Informations générales',
    chartAndTable: 'Graphique + tableau',
    chart: 'Graphique seul',
    table: 'Tableau seul',
    resultsView: 'Affichage des résultats',
    enterRequiredFilters: 'Saisissez les filtres obligatoires pour charger les résultats',
    pressGo: 'Cliquez sur Lancer pour charger les résultats',
    listColumn: 'Liste',
    detailsColumn: 'Détails',
    relatedDetailsColumn: 'Détails associés',
    pageColumns: 'Colonnes de page',
  },
  it: {
    newObject: 'Nuova voce',
    newTyped: 'Nuovo: {0}',
    unnamedObject: 'Oggetto senza nome',
    generalInformation: 'Informazioni generali',
    chartAndTable: 'Grafico + tabella',
    chart: 'Solo grafico',
    table: 'Solo tabella',
    resultsView: 'Vista dei risultati',
    enterRequiredFilters: 'Inserire i filtri obbligatori per caricare i risultati',
    pressGo: 'Selezionare Avvio per caricare i risultati',
    listColumn: 'Elenco',
    detailsColumn: 'Dettagli',
    relatedDetailsColumn: 'Dettagli correlati',
    pageColumns: 'Colonne della pagina',
  },
}

export function useUi5FioriFloorplanMessages() {
  return useUi5Messages(ui5FioriFloorplanMessages, ui5FioriFloorplanLocaleMessages)
}
