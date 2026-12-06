import type { Ui5MessageBundles } from '@ui5-vue/core/ui5Messages'

export type Ui5DataTableMessageKey
  = | 'pagination'
    | 'rowsPerPage'
    | 'range'
    | 'emptyRange'
    | 'pageOfPages'
    | 'page'
    | 'firstPage'
    | 'previousPage'
    | 'nextPage'
    | 'lastPage'
    | 'morePages'
    | 'filterRow'
    | 'filterColumn'
    | 'clearFilter'
    | 'clearAllFilters'
    | 'showing'
    | 'matchingRows'
    | 'checkingSections'
    | 'sectionCountError'
    | 'sectionRowsError'
    | 'collectionLoadError'
    | 'loadingParents'
    | 'parentLoadError'
    | 'activeFilters'
    | 'navigationMode'
    | 'navigationScroll'
    | 'navigationPaginated'
    | 'all'
    | 'yes'
    | 'no'

/**
 * Texts of Ui5DataTable's filter row, toolbar and paginator. The yes/no/all values follow the sap.m filter texts, the
 * page buttons the sap.m.PagingButton / sap.f.cards paginator tooltips.
 */
export const ui5DataTableMessages: Ui5MessageBundles<Ui5DataTableMessageKey> = {
  en: {
    pagination: 'Pagination',
    rowsPerPage: 'Rows per page:',
    range: '{0}–{1} of {2}',
    emptyRange: '0 of 0',
    pageOfPages: 'Page {0} of {1}',
    page: 'Page {0}',
    firstPage: 'First Page',
    previousPage: 'Previous Page',
    nextPage: 'Next Page',
    lastPage: 'Last Page',
    morePages: 'More pages',
    filterRow: 'Column filters',
    filterColumn: 'Filter {0}',
    clearFilter: 'Clear filter of {0}',
    clearAllFilters: 'Clear All Filters',
    showing: 'Showing {0} of {1}',
    matchingRows: 'Matching rows: {0}',
    checkingSections: 'Checking sections…',
    sectionCountError: 'Some sections could not be checked.',
    sectionRowsError: 'Could not load the rows in this section.',
    collectionLoadError: 'Could not load the table rows.',
    loadingParents: 'Loading sections…',
    parentLoadError: 'Could not load the parent sections.',
    activeFilters: 'Filtered by: {0}',
    navigationMode: 'Row navigation',
    navigationScroll: 'Scroll',
    navigationPaginated: 'Pages',
    all: 'All',
    yes: 'Yes',
    no: 'No',
  },
  de: {
    pagination: 'Seitennavigation',
    rowsPerPage: 'Zeilen pro Seite:',
    range: '{0}–{1} von {2}',
    emptyRange: '0 von 0',
    pageOfPages: 'Seite {0} von {1}',
    page: 'Seite {0}',
    firstPage: 'Erste Seite',
    previousPage: 'Vorherige Seite',
    nextPage: 'Nächste Seite',
    lastPage: 'Letzte Seite',
    morePages: 'Weitere Seiten',
    filterRow: 'Spaltenfilter',
    filterColumn: '{0} filtern',
    clearFilter: 'Filter von {0} löschen',
    clearAllFilters: 'Alle Filter löschen',
    showing: '{0} von {1} angezeigt',
    matchingRows: 'Passende Zeilen: {0}',
    checkingSections: 'Abschnitte werden geprüft…',
    sectionCountError: 'Einige Abschnitte konnten nicht geprüft werden.',
    sectionRowsError: 'Die Zeilen dieses Abschnitts konnten nicht geladen werden.',
    collectionLoadError: 'Die Tabellenzeilen konnten nicht geladen werden.',
    loadingParents: 'Abschnitte werden geladen…',
    parentLoadError: 'Die übergeordneten Abschnitte konnten nicht geladen werden.',
    activeFilters: 'Gefiltert nach: {0}',
    navigationMode: 'Zeilennavigation',
    navigationScroll: 'Blättern',
    navigationPaginated: 'Seiten',
    all: 'Alle',
    yes: 'Ja',
    no: 'Nein',
  },
  fr: {
    pagination: 'Pagination',
    rowsPerPage: 'Lignes par page :',
    range: '{0}–{1} sur {2}',
    emptyRange: '0 sur 0',
    pageOfPages: 'Page {0} sur {1}',
    page: 'Page {0}',
    firstPage: 'Première page',
    previousPage: 'Page précédente',
    nextPage: 'Page suivante',
    lastPage: 'Dernière page',
    morePages: 'Autres pages',
    filterRow: 'Filtres de colonne',
    filterColumn: 'Filtrer {0}',
    clearFilter: 'Effacer le filtre de {0}',
    clearAllFilters: 'Effacer tous les filtres',
    showing: '{0} sur {1} affichés',
    matchingRows: 'Lignes correspondantes : {0}',
    checkingSections: 'Vérification des sections…',
    sectionCountError: 'Certaines sections n’ont pas pu être vérifiées.',
    sectionRowsError: 'Impossible de charger les lignes de cette section.',
    collectionLoadError: 'Impossible de charger les lignes de la table.',
    loadingParents: 'Chargement des sections…',
    parentLoadError: 'Impossible de charger les sections parentes.',
    activeFilters: 'Filtré par : {0}',
    navigationMode: 'Navigation dans les lignes',
    navigationScroll: 'Défilement',
    navigationPaginated: 'Pages',
    all: 'Tous',
    yes: 'Oui',
    no: 'Non',
  },
  it: {
    pagination: 'Paginazione',
    rowsPerPage: 'Righe per pagina:',
    range: '{0}–{1} di {2}',
    emptyRange: '0 di 0',
    pageOfPages: 'Pagina {0} di {1}',
    page: 'Pagina {0}',
    firstPage: 'Prima pagina',
    previousPage: 'Pagina precedente',
    nextPage: 'Pagina successiva',
    lastPage: 'Ultima pagina',
    morePages: 'Altre pagine',
    filterRow: 'Filtri colonna',
    filterColumn: 'Filtra {0}',
    clearFilter: 'Cancella filtro di {0}',
    clearAllFilters: 'Cancella tutti i filtri',
    showing: '{0} di {1} visualizzati',
    matchingRows: 'Righe corrispondenti: {0}',
    checkingSections: 'Verifica delle sezioni…',
    sectionCountError: 'Impossibile verificare alcune sezioni.',
    sectionRowsError: 'Impossibile caricare le righe di questa sezione.',
    collectionLoadError: 'Impossibile caricare le righe della tabella.',
    loadingParents: 'Caricamento delle sezioni…',
    parentLoadError: 'Impossibile caricare le sezioni padre.',
    activeFilters: 'Filtrato per: {0}',
    navigationMode: 'Navigazione righe',
    navigationScroll: 'Scorrimento',
    navigationPaginated: 'Pagine',
    all: 'Tutto',
    yes: 'Sì',
    no: 'No',
  },
}
