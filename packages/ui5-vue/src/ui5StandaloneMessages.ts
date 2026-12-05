import type { Ui5AdditionalMessageLanguage, Ui5MessageBundles } from '@ui5-vue/core/ui5Messages'
import type { Ui5FioriFMessageKey } from './ui5FioriFMessages'
import { normalizeUi5MessageLanguage, resolveUi5Messages } from '@ui5-vue/core/ui5Messages'
import { getUi5FioriFMessage } from './ui5FioriFMessages'

export type Ui5StandaloneMessageKey
  = | 'pageBack'
    | 'pageHeaderActions'
    | 'pageFooterActions'
    | 'menuClose'
    | 'menuRole'
    | 'avatarImagePlaceholder'
    | 'messageDetailsLoading'
    | 'searchFieldRole'
    | 'searchRefreshHint'
    | 'tokenizerClearAll'
    | 'multiComboSelectedValues'
    | 'cardRole'
    | 'cardContentRole'
    | 'notificationExpandGroup'
    | 'notificationCollapseGroup'
    | 'notificationRead'
    | 'notificationUnread'
    | 'notificationCloseAll'
    | 'notificationPriority'
    | 'notificationCounter'
    | 'notificationMoreSingular'
    | 'notificationMorePlural'
    | 'calendarCurrentMonth'
    | 'calendarNonWorkingDay'
    | 'calendarNow'
    | 'notificationItemShowMore'
    | 'notificationItemShowLess'
    | 'notificationItemRead'
    | 'notificationItemUnread'
    | 'notificationItemCreatedBy'
    | 'notificationItemClose'
    | 'notificationDueIn'
    | 'pdfViewerLabel'
    | 'pdfViewerContentLabel'
    | 'pdfDownload'
    | 'pdfLoadError'
    | 'pdfCannotDisplay'
    | 'pdfDownloadToView'
    | 'notificationMaximumHint'
    | 'textShowMore'
    | 'textShowLess'
    | 'checkboxType'
    | 'checkboxChecked'
    | 'checkboxNotChecked'
    | 'noData'
    | 'sortAscending'
    | 'sortDescending'
    | 'removeSortCriterion'
    | 'removeGroupCriterion'
    | 'objectMarkerFlagged'
    | 'objectMarkerFavorite'
    | 'objectMarkerDraft'
    | 'objectMarkerLocked'
    | 'objectMarkerLockedBy'
    | 'objectMarkerLockedByOther'
    | 'objectMarkerUnsaved'
    | 'objectMarkerUnsavedBy'
    | 'objectMarkerUnsavedByOther'
    | 'messageStripInfo'
    | 'messageStripSuccess'
    | 'messageStripWarning'
    | 'messageStripError'
    | 'messageStripCloseInfo'
    | 'messageStripCloseSuccess'
    | 'messageStripCloseWarning'
    | 'messageStripCloseError'
    | 'messageStripCloseTooltip'
    | 'messageStripRole'
    | 'messageStripClosable'

export const ui5StandaloneMessages: Ui5MessageBundles<Ui5StandaloneMessageKey> = {
  en: {
    pageBack: 'Back',
    pageHeaderActions: 'Header actions',
    pageFooterActions: 'Footer actions',
    menuClose: 'Close',
    menuRole: 'Menu',
    avatarImagePlaceholder: 'Image placeholder',
    messageDetailsLoading: 'Loading message details',
    searchFieldRole: 'Search field',
    searchRefreshHint: 'Press F5 to refresh',
    tokenizerClearAll: 'Clear All',
    multiComboSelectedValues: 'Selected values',
    cardRole: 'Card',
    cardContentRole: 'Card Content',
    notificationExpandGroup: 'Expand Group',
    notificationCollapseGroup: 'Collapse Group',
    notificationRead: 'Notification group read.',
    notificationUnread: 'Notification group unread.',
    notificationCloseAll: 'Close All',
    notificationPriority: '{0} Priority.',
    notificationCounter: 'Counter {0}',
    notificationMoreSingular: 'There is {0} more notification',
    notificationMorePlural: 'There are {0} more notifications',
    calendarCurrentMonth: 'Current Month',
    calendarNonWorkingDay: 'Non-Working Day',
    calendarNow: 'Now',
    notificationItemShowMore: 'Show More',
    notificationItemShowLess: 'Show Less',
    notificationItemRead: 'Notification read.',
    notificationItemUnread: 'Notification unread.',
    notificationItemCreatedBy: 'Created By',
    notificationItemClose: 'Close',
    notificationDueIn: 'Due in {0}.',
    pdfViewerLabel: 'PDF Viewer',
    pdfViewerContentLabel: 'PDF Viewer Content',
    pdfDownload: 'Download',
    pdfLoadError: 'The PDF file could not be loaded.',
    pdfCannotDisplay: 'The PDF cannot be displayed',
    pdfDownloadToView: 'Download the file to view it.',
    notificationMaximumHint: 'You need to close or take action on the listed notifications to display more.',
    textShowMore: 'Show More',
    textShowLess: 'Show Less',
    checkboxType: 'Checkbox',
    checkboxChecked: 'Checked',
    checkboxNotChecked: 'Not checked',
    noData: 'No data',
    sortAscending: 'Sort Ascending',
    sortDescending: 'Sort Descending',
    removeSortCriterion: 'Remove Sort Criterion',
    removeGroupCriterion: 'Remove Group Criterion',
    objectMarkerFlagged: 'Flagged',
    objectMarkerFavorite: 'Favorite',
    objectMarkerDraft: 'Draft',
    objectMarkerLocked: 'Locked',
    objectMarkerLockedBy: 'Locked by {0}',
    objectMarkerLockedByOther: 'Locked by another user',
    objectMarkerUnsaved: 'Unsaved Changes',
    objectMarkerUnsavedBy: 'Unsaved changes by {0}',
    objectMarkerUnsavedByOther: 'Unsaved changes by another user',
    messageStripInfo: 'Message Strip Information',
    messageStripSuccess: 'Message Strip Success',
    messageStripWarning: 'Message Strip Warning',
    messageStripError: 'Message Strip Error',
    messageStripCloseInfo: 'Information Message Strip Close',
    messageStripCloseSuccess: 'Success Message Strip Close',
    messageStripCloseWarning: 'Warning Message Strip Close',
    messageStripCloseError: 'Error Message Strip Close',
    messageStripCloseTooltip: 'Close',
    messageStripRole: 'Information Bar',
    messageStripClosable: 'Closable',
  },
  de: {
    pageBack: 'Zurück',
    pageHeaderActions: 'Kopfzeilenaktionen',
    pageFooterActions: 'Fußzeilenaktionen',
    menuClose: 'Schließen',
    menuRole: 'Menü',
    avatarImagePlaceholder: 'Bildplatzhalter',
    messageDetailsLoading: 'Nachrichtendetails werden geladen',
    searchFieldRole: 'Suchfeld',
    searchRefreshHint: 'Zum Aktualisieren F5 drücken',
    tokenizerClearAll: 'Alle löschen',
    multiComboSelectedValues: 'Ausgewählte Werte',
    cardRole: 'Karte',
    cardContentRole: 'Karteninhalt',
    notificationExpandGroup: 'Gruppe erweitern',
    notificationCollapseGroup: 'Gruppe reduzieren',
    notificationRead: 'Benachrichtigungsgruppe gelesen.',
    notificationUnread: 'Benachrichtigungsgruppe ungelesen.',
    notificationCloseAll: 'Alle schließen',
    notificationPriority: 'Priorität {0}.',
    notificationCounter: 'Zähler {0}',
    notificationMoreSingular: 'Es gibt {0} weitere Benachrichtigung',
    notificationMorePlural: 'Es gibt {0} weitere Benachrichtigungen',
    calendarCurrentMonth: 'Aktueller Monat',
    calendarNonWorkingDay: 'Arbeitsfreier Tag',
    calendarNow: 'Jetzt',
    notificationItemShowMore: 'Mehr anzeigen',
    notificationItemShowLess: 'Weniger anzeigen',
    notificationItemRead: 'Benachrichtigung gelesen.',
    notificationItemUnread: 'Benachrichtigung ungelesen.',
    notificationItemCreatedBy: 'Erstellt von',
    notificationItemClose: 'Schließen',
    notificationDueIn: 'Fällig in {0}.',
    pdfViewerLabel: 'PDF-Viewer',
    pdfViewerContentLabel: 'PDF-Viewer-Inhalt',
    pdfDownload: 'Herunterladen',
    pdfLoadError: 'Die PDF-Datei konnte nicht geladen werden.',
    pdfCannotDisplay: 'Die PDF-Datei kann nicht angezeigt werden',
    pdfDownloadToView: 'Laden Sie die Datei herunter, um sie anzuzeigen.',
    notificationMaximumHint: 'Schließen Sie Benachrichtigungen oder führen Sie eine Aktion aus, um weitere anzuzeigen.',
    textShowMore: 'Mehr anzeigen',
    textShowLess: 'Weniger anzeigen',
    checkboxType: 'Kontrollkästchen',
    checkboxChecked: 'Markiert',
    checkboxNotChecked: 'Nicht markiert',
    noData: 'Keine Daten',
    sortAscending: 'Aufsteigend sortieren',
    sortDescending: 'Absteigend sortieren',
    removeSortCriterion: 'Sortierkriterium entfernen',
    removeGroupCriterion: 'Gruppierungskriterium entfernen',
    objectMarkerFlagged: 'Markiert',
    objectMarkerFavorite: 'Favorit',
    objectMarkerDraft: 'Entwurf',
    objectMarkerLocked: 'Gesperrt',
    objectMarkerLockedBy: 'Gesperrt von {0}',
    objectMarkerLockedByOther: 'Von einem anderen Benutzer gesperrt',
    objectMarkerUnsaved: 'Nicht gesicherte Änderungen',
    objectMarkerUnsavedBy: 'Nicht gesicherte Änderungen von {0}',
    objectMarkerUnsavedByOther: 'Nicht gesicherte Änderungen eines anderen Benutzers',
    messageStripInfo: 'Meldungsleiste für Information',
    messageStripSuccess: 'Meldungsleiste für Erfolg',
    messageStripWarning: 'Meldungsleiste für Warnung',
    messageStripError: 'Meldungsleiste für Fehler',
    messageStripCloseInfo: 'Informationsmeldungsleiste schließen',
    messageStripCloseSuccess: 'Erfolgsmeldungsleiste schließen',
    messageStripCloseWarning: 'Warnmeldungsleiste schließen',
    messageStripCloseError: 'Fehlermeldungsleiste schließen',
    messageStripCloseTooltip: 'Schließen',
    messageStripRole: 'Informationsleiste',
    messageStripClosable: 'Schließbar',
  },
  fr: {
    pageBack: 'Retour',
    pageHeaderActions: 'Actions de l’en-tête',
    pageFooterActions: 'Actions du pied de page',
    menuClose: 'Fermer',
    menuRole: 'Menu',
    avatarImagePlaceholder: 'Espace réservé pour l’image',
    messageDetailsLoading: 'Chargement des détails du message',
    searchFieldRole: 'Champ de recherche',
    searchRefreshHint: 'Appuyez sur F5 pour actualiser',
    tokenizerClearAll: 'Tout effacer',
    multiComboSelectedValues: 'Valeurs sélectionnées',
    cardRole: 'Carte',
    cardContentRole: 'Contenu de la carte',
    notificationExpandGroup: 'Développer le groupe',
    notificationCollapseGroup: 'Réduire le groupe',
    notificationRead: 'Groupe de notifications lu.',
    notificationUnread: 'Groupe de notifications non lu.',
    notificationCloseAll: 'Tout fermer',
    notificationPriority: 'Priorité {0}',
    notificationCounter: 'Nombre {0}',
    notificationMoreSingular: 'Il reste {0} notification',
    notificationMorePlural: 'Il reste {0} notifications',
    calendarCurrentMonth: 'Mois en cours',
    calendarNonWorkingDay: 'Jour non ouvré',
    calendarNow: 'Maintenant',
    notificationItemShowMore: 'Afficher plus',
    notificationItemShowLess: 'Afficher moins',
    notificationItemRead: 'Notification lue.',
    notificationItemUnread: 'Notification non lue.',
    notificationItemCreatedBy: 'Créé par',
    notificationItemClose: 'Fermer',
    notificationDueIn: 'À échéance dans {0}.',
    pdfViewerLabel: 'Visionneuse PDF',
    pdfViewerContentLabel: 'Contenu de la visionneuse PDF',
    pdfDownload: 'Télécharger',
    pdfLoadError: 'Impossible de charger le fichier PDF.',
    pdfCannotDisplay: 'Impossible d’afficher le fichier PDF',
    pdfDownloadToView: 'Téléchargez le fichier pour le consulter.',
    notificationMaximumHint: 'Fermez des notifications ou effectuez une action pour en afficher davantage.',
    textShowMore: 'Afficher plus',
    textShowLess: 'Afficher moins',
    checkboxType: 'Case à cocher',
    checkboxChecked: 'Cochée',
    checkboxNotChecked: 'Non cochée',
    noData: 'Aucune donnée',
    sortAscending: 'Trier par ordre croissant',
    sortDescending: 'Trier par ordre décroissant',
    removeSortCriterion: 'Supprimer le critère de tri',
    removeGroupCriterion: 'Supprimer le critère de regroupement',
    objectMarkerFlagged: 'Signalé',
    objectMarkerFavorite: 'Favori',
    objectMarkerDraft: 'Brouillon',
    objectMarkerLocked: 'Verrouillé',
    objectMarkerLockedBy: 'Verrouillé par {0}',
    objectMarkerLockedByOther: 'Verrouillé par un autre utilisateur',
    objectMarkerUnsaved: 'Modifications non enregistrées',
    objectMarkerUnsavedBy: 'Modifications non enregistrées par {0}',
    objectMarkerUnsavedByOther: 'Modifications non enregistrées par un autre utilisateur',
    messageStripInfo: 'Bandeau de message informatif',
    messageStripSuccess: 'Bandeau de message de réussite',
    messageStripWarning: 'Bandeau de message d’avertissement',
    messageStripError: 'Bandeau de message d’erreur',
    messageStripCloseInfo: 'Fermer le bandeau de message informatif',
    messageStripCloseSuccess: 'Fermer le bandeau de message de réussite',
    messageStripCloseWarning: 'Fermer le bandeau de message d’avertissement',
    messageStripCloseError: 'Fermer le bandeau de message d’erreur',
    messageStripCloseTooltip: 'Fermer',
    messageStripRole: 'Barre d’information',
    messageStripClosable: 'Fermable',
  },
  it: {
    pageBack: 'Indietro',
    pageHeaderActions: 'Azioni dell’intestazione',
    pageFooterActions: 'Azioni del piè di pagina',
    menuClose: 'Chiudi',
    menuRole: 'Menu',
    avatarImagePlaceholder: 'Segnaposto immagine',
    messageDetailsLoading: 'Caricamento dei dettagli del messaggio',
    searchFieldRole: 'Campo di ricerca',
    searchRefreshHint: 'Premi F5 per aggiornare',
    tokenizerClearAll: 'Cancella tutto',
    multiComboSelectedValues: 'Valori selezionati',
    cardRole: 'Scheda',
    cardContentRole: 'Contenuto della scheda',
    notificationExpandGroup: 'Espandi gruppo',
    notificationCollapseGroup: 'Comprimi gruppo',
    notificationRead: 'Gruppo di notifiche letto.',
    notificationUnread: 'Gruppo di notifiche non letto.',
    notificationCloseAll: 'Chiudi tutto',
    notificationPriority: 'Priorità {0}.',
    notificationCounter: 'Numeratore {0}',
    notificationMoreSingular: 'C’è ancora {0} notifica',
    notificationMorePlural: 'Ci sono ancora {0} notifiche',
    calendarCurrentMonth: 'Mese corrente',
    calendarNonWorkingDay: 'Giorno non lavorativo',
    calendarNow: 'Ora',
    notificationItemShowMore: 'Mostra altro',
    notificationItemShowLess: 'Mostra meno',
    notificationItemRead: 'Notifica letta.',
    notificationItemUnread: 'Notifica non letta.',
    notificationItemCreatedBy: 'Creato da',
    notificationItemClose: 'Chiudi',
    notificationDueIn: 'In scadenza tra {0}.',
    pdfViewerLabel: 'Visualizzatore PDF',
    pdfViewerContentLabel: 'Contenuto del visualizzatore PDF',
    pdfDownload: 'Scarica',
    pdfLoadError: 'Impossibile caricare il file PDF.',
    pdfCannotDisplay: 'Impossibile visualizzare il file PDF',
    pdfDownloadToView: 'Scarica il file per visualizzarlo.',
    notificationMaximumHint: 'Chiudi alcune notifiche o esegui un’azione per visualizzarne altre.',
    textShowMore: 'Mostra altro',
    textShowLess: 'Mostra meno',
    checkboxType: 'Casella di controllo',
    checkboxChecked: 'Selezionata',
    checkboxNotChecked: 'Non selezionata',
    noData: 'Nessun dato',
    sortAscending: 'Ordina in modo crescente',
    sortDescending: 'Ordina in modo decrescente',
    removeSortCriterion: 'Rimuovi criterio di ordinamento',
    removeGroupCriterion: 'Rimuovi criterio di raggruppamento',
    objectMarkerFlagged: 'Contrassegnato',
    objectMarkerFavorite: 'Preferito',
    objectMarkerDraft: 'Bozza',
    objectMarkerLocked: 'Bloccato',
    objectMarkerLockedBy: 'Bloccato da {0}',
    objectMarkerLockedByOther: 'Bloccato da un altro utente',
    objectMarkerUnsaved: 'Modifiche non salvate',
    objectMarkerUnsavedBy: 'Modifiche non salvate da {0}',
    objectMarkerUnsavedByOther: 'Modifiche non salvate da un altro utente',
    messageStripInfo: 'Barra messaggi informativa',
    messageStripSuccess: 'Barra messaggi di successo',
    messageStripWarning: 'Barra messaggi di avviso',
    messageStripError: 'Barra messaggi di errore',
    messageStripCloseInfo: 'Chiudi barra messaggi informativa',
    messageStripCloseSuccess: 'Chiudi barra messaggi di successo',
    messageStripCloseWarning: 'Chiudi barra messaggi di avviso',
    messageStripCloseError: 'Chiudi barra messaggi di errore',
    messageStripCloseTooltip: 'Chiudi',
    messageStripRole: 'Barra informativa',
    messageStripClosable: 'Chiudibile',
  },
}

// Reuse SAP's generated Fiori translations for these standard actions and states.
// This extends these labels to the full locale set present in the SAP message bundle.
const ui5StandaloneSapMessageKeys: Partial<Record<Ui5StandaloneMessageKey, Ui5FioriFMessageKey>> = {
  menuClose: 'SEMANTIC_CONTROL_CLOSE',
  notificationItemClose: 'SEMANTIC_CONTROL_CLOSE',
  messageStripCloseTooltip: 'SEMANTIC_CONTROL_CLOSE',
  objectMarkerFlagged: 'SEMANTIC_CONTROL_FLAG',
  objectMarkerFavorite: 'SEMANTIC_CONTROL_FAVORITE',
}

type Ui5CalendarIntervalMessageKey = 'calendarCurrentMonth' | 'calendarNonWorkingDay' | 'calendarNow'

const calendarIntervalLocaleMessages: Record<Ui5AdditionalMessageLanguage, Record<Ui5CalendarIntervalMessageKey, string>> = {
  'ar': { calendarCurrentMonth: 'الشهر الحالي', calendarNonWorkingDay: 'يوم عطلة', calendarNow: 'الآن' },
  'es': { calendarCurrentMonth: 'Mes actual', calendarNonWorkingDay: 'Día no laborable', calendarNow: 'Ahora' },
  'id': { calendarCurrentMonth: 'Bulan ini', calendarNonWorkingDay: 'Hari libur', calendarNow: 'Sekarang' },
  'ja': { calendarCurrentMonth: '今月', calendarNonWorkingDay: '非稼働日', calendarNow: '現在' },
  'ka': { calendarCurrentMonth: 'მიმდინარე თვე', calendarNonWorkingDay: 'არასამუშაო დღე', calendarNow: 'ახლა' },
  'ko': { calendarCurrentMonth: '이번 달', calendarNonWorkingDay: '휴무일', calendarNow: '지금' },
  'pl': { calendarCurrentMonth: 'Bieżący miesiąc', calendarNonWorkingDay: 'Dzień wolny od pracy', calendarNow: 'Teraz' },
  'pt-br': { calendarCurrentMonth: 'Mês atual', calendarNonWorkingDay: 'Dia não útil', calendarNow: 'Agora' },
  'ru': { calendarCurrentMonth: 'Текущий месяц', calendarNonWorkingDay: 'Нерабочий день', calendarNow: 'Сейчас' },
  'tr': { calendarCurrentMonth: 'Geçerli ay', calendarNonWorkingDay: 'Çalışılmayan gün', calendarNow: 'Şimdi' },
  'uk': { calendarCurrentMonth: 'Поточний місяць', calendarNonWorkingDay: 'Неробочий день', calendarNow: 'Зараз' },
  'uz': { calendarCurrentMonth: 'Joriy oy', calendarNonWorkingDay: 'Ish kuni emas', calendarNow: 'Hozir' },
  'vi': { calendarCurrentMonth: 'Tháng hiện tại', calendarNonWorkingDay: 'Ngày không làm việc', calendarNow: 'Bây giờ' },
  'zh-cn': { calendarCurrentMonth: '本月', calendarNonWorkingDay: '非工作日', calendarNow: '现在' },
}

export function getUi5StandaloneMessage(key: Ui5StandaloneMessageKey, language?: string) {
  const activeLanguage = language
    || (typeof document !== 'undefined' ? document.documentElement.lang : '')
    || (typeof navigator !== 'undefined' ? navigator.language : '')
  const selected = normalizeUi5MessageLanguage(activeLanguage)
  const translated = selected === 'en'
    ? ui5StandaloneSapMessageKeys[key]
    : undefined
  if (translated)
    return getUi5FioriFMessage(translated, [], activeLanguage)
  return resolveUi5Messages(ui5StandaloneMessages, activeLanguage, calendarIntervalLocaleMessages)[key]
}
