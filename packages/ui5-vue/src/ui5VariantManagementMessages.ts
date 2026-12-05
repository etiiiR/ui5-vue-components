import type { Ui5MessageBundles } from '@ui5-vue/core/ui5Messages'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { ui5VariantManagementLocaleMessages } from './ui5VariantManagementLocaleMessages'

export type Ui5VariantManagementMessageKey
  = | 'action'
    | 'allUsers'
    | 'applyAutomatically'
    | 'applyAutomaticallyHeader'
    | 'applyAutomaticallyLabel'
    | 'busy'
    | 'cancel'
    | 'changeVisibilityHint'
    | 'createdBy'
    | 'createdByHeader'
    | 'default'
    | 'deleteView'
    | 'duplicate'
    | 'editVisibilityFor'
    | 'empty'
    | 'errorDescription'
    | 'errorTitle'
    | 'favorite'
    | 'favoriteChecked'
    | 'favoriteNotChecked'
    | 'footerActions'
    | 'manage'
    | 'manageViews'
    | 'maxLength'
    | 'modified'
    | 'noDefaultOnRestricted'
    | 'noViewsAvailable'
    | 'noViewsFound'
    | 'notAllowedCharacter'
    | 'pleaseWait'
    | 'private'
    | 'public'
    | 'removeItem'
    | 'restricted'
    | 'rolesDialogTitle'
    | 'save'
    | 'saveAs'
    | 'saveView'
    | 'search'
    | 'searchViews'
    | 'selectView'
    | 'selectedAsFavorite'
    | 'setAsDefault'
    | 'setItemAsDefault'
    | 'sharing'
    | 'sharingHeader'
    | 'unselectedAsFavorite'
    | 'view'
    | 'viewName'
    | 'views'
    | 'visibility'
    | 'visibilityHeader'

// Soft hyphens (U+00AD) in the column headers mark where the browser may break the word, as in SAP.
export const ui5VariantManagementMessages = {
  en: {
    action: 'Action',
    allUsers: 'All Users',
    applyAutomatically: 'Apply Automatically',
    applyAutomaticallyHeader: 'Apply Auto­mat­i­cally',
    applyAutomaticallyLabel: 'Apply automatically',
    busy: 'Busy',
    cancel: 'Cancel',
    changeVisibilityHint: 'To change visibility, press space.',
    createdBy: 'Created By',
    createdByHeader: 'Cre­ated By',
    default: 'Default',
    deleteView: 'Delete View',
    duplicate: 'The view name already exists. Please enter a different name.',
    editVisibilityFor: 'Edit visibility for {0}',
    empty: 'Please enter a name.',
    errorDescription: 'This can happen if you are not connected to the Internet, or if an underlying system or component is not available.',
    errorTitle: 'Unable to load the data.',
    favorite: 'Favorite',
    favoriteChecked: 'Favorite icon checked',
    favoriteNotChecked: 'Favorite icon not checked',
    footerActions: 'Footer actions',
    manage: 'Manage',
    manageViews: 'Manage Views',
    maxLength: 'View names are restricted to {0} characters',
    modified: 'Modified {0}',
    noDefaultOnRestricted: 'The visibility of this view is based on a role. You can\'t select it as the default view.',
    noViewsAvailable: 'No views available',
    noViewsFound: 'No views found. Try adjusting the search criteria.',
    notAllowedCharacter: 'Character {0} not allowed for view names',
    pleaseWait: 'Please wait',
    private: 'Private',
    public: 'Public',
    removeItem: 'Remove {0}',
    restricted: 'Restricted',
    rolesDialogTitle: 'Select Roles',
    save: 'Save',
    saveAs: 'Save As',
    saveView: 'Save View',
    search: 'Search',
    searchViews: 'Search views',
    selectView: 'Select View',
    selectedAsFavorite: 'Selected as Favorite',
    setAsDefault: 'Set as Default',
    setItemAsDefault: 'Set {0} as default',
    sharing: 'Sharing',
    sharingHeader: 'Shar­ing',
    unselectedAsFavorite: 'Unselected as Favorite',
    view: 'View',
    viewName: 'View name',
    views: 'Views',
    visibility: 'Visibility',
    visibilityHeader: 'Vis­i­bil­ity',
  },
  de: {
    action: 'Aktion',
    allUsers: 'Alle Benutzer',
    applyAutomatically: 'Automatisch anwenden',
    applyAutomaticallyHeader: 'Auto­ma­tisch an­wen­den',
    applyAutomaticallyLabel: 'Automatisch anwenden',
    busy: 'Beschäftigt',
    cancel: 'Abbrechen',
    changeVisibilityHint: 'Drücken Sie die Leertaste, um die Sichtbarkeit zu ändern.',
    createdBy: 'Angelegt von',
    createdByHeader: 'Ange­legt von',
    default: 'Standard',
    deleteView: 'Ansicht löschen',
    duplicate: 'Es gibt bereits eine Ansicht mit diesem Namen. Bitte geben Sie einen anderen Namen ein.',
    editVisibilityFor: 'Sichtbarkeit für {0} ändern',
    empty: 'Bitte geben Sie einen Namen ein.',
    errorDescription: 'Es ist möglich, dass Sie nicht mit dem Internet verbunden sind oder ein zugrunde liegendes System oder eine Komponente nicht verfügbar ist.',
    errorTitle: 'Die Daten können nicht geladen werden.',
    favorite: 'Favorit',
    favoriteChecked: 'Favoritensymbol markiert',
    favoriteNotChecked: 'Favoritensymbol nicht markiert',
    footerActions: 'Fusszeilenaktionen',
    manage: 'Verwalten',
    manageViews: 'Ansichten verwalten',
    maxLength: 'Ansichtsnamen dürfen nicht länger als {0} Zeichen sein.',
    modified: 'Geändert: {0}',
    noDefaultOnRestricted: 'Die Sichtbarkeit dieser Ansicht basiert auf einer Rolle. Sie können sie nicht als Standardansicht auswählen.',
    noViewsAvailable: 'Keine Ansichten verfügbar',
    noViewsFound: 'Keine Ansichten gefunden. Versuchen Sie, die Suchkriterien anzupassen.',
    notAllowedCharacter: 'Das Zeichen {0} darf in Ansichtsnamen nicht verwendet werden.',
    pleaseWait: 'Bitte warten',
    private: 'Privat',
    public: 'Öffentlich',
    removeItem: '{0} entfernen',
    restricted: 'Eingeschränkt',
    rolesDialogTitle: 'Rollen auswählen',
    save: 'Sichern',
    saveAs: 'Sichern als',
    saveView: 'Ansicht sichern',
    search: 'Suchen',
    searchViews: 'Ansichten durchsuchen',
    selectView: 'Ansicht auswählen',
    selectedAsFavorite: 'Als Favorit ausgewählt',
    setAsDefault: 'Als Standard festlegen',
    setItemAsDefault: '{0} als Standard festlegen',
    sharing: 'Freigeben',
    sharingHeader: 'Frei­geben',
    unselectedAsFavorite: 'Nicht als Favorit ausgewählt',
    view: 'Ansicht',
    viewName: 'Ansichtsname',
    views: 'Ansichten',
    visibility: 'Sichtbarkeit',
    visibilityHeader: 'Sicht­bar­keit',
  },
  fr: {
    action: 'Action',
    allUsers: 'Tous les utilisateurs',
    applyAutomatically: 'Appliquer automatiquement',
    applyAutomaticallyHeader: 'Appli­quer auto­ma­ti­que­ment',
    applyAutomaticallyLabel: 'Appliquer automatiquement',
    busy: 'Occupé',
    cancel: 'Annuler',
    changeVisibilityHint: 'Pour modifier la visibilité, appuyez sur la barre d\'espacement.',
    createdBy: 'Auteur de la création',
    createdByHeader: 'Auteur de la créa­tion',
    default: 'Par défaut',
    deleteView: 'Supprimer la vue',
    duplicate: 'Une vue portant ce nom existe déjà. Saisissez un autre nom.',
    editVisibilityFor: 'Modifier la visibilité pour {0}',
    empty: 'Saisissez un nom.',
    errorDescription: 'Cela arrive si vous n\'êtes pas connecté à Internet ou si un système ou composant sous-jacent n\'est pas disponible.',
    errorTitle: 'Impossible de charger les données.',
    favorite: 'Favori',
    favoriteChecked: 'Icône Favoris cochée',
    favoriteNotChecked: 'Icône Favoris non cochée',
    footerActions: 'Pied de page - Actions',
    manage: 'Gérer',
    manageViews: 'Gérer les vues',
    maxLength: 'Les noms de vues sont limités à {0} caractères.',
    modified: 'Modifié : {0}',
    noDefaultOnRestricted: 'La visibilité de cette vue est basée sur un rôle. Vous ne pouvez pas la sélectionner comme vue par défaut.',
    noViewsAvailable: 'Aucune vue disponible',
    noViewsFound: 'Aucune vue trouvée. Essayez d\'ajuster les critères de recherche.',
    notAllowedCharacter: 'Caractère {0} non autorisé pour les noms de vue',
    pleaseWait: 'Veuillez patienter',
    private: 'Privé',
    public: 'Public',
    removeItem: 'Supprimer {0}',
    restricted: 'Restreint',
    rolesDialogTitle: 'Sélectionner les rôles',
    save: 'Sauvegarder',
    saveAs: 'Sauvegarder sous',
    saveView: 'Sauvegarder la vue',
    search: 'Rechercher',
    searchViews: 'Rechercher des vues',
    selectView: 'Sélectionner la vue',
    selectedAsFavorite: 'Sélectionné(e) comme favori',
    setAsDefault: 'Définir par défaut',
    setItemAsDefault: 'Définir {0} par défaut',
    sharing: 'Partage',
    sharingHeader: 'Partage',
    unselectedAsFavorite: 'Désélectionné(e) comme favori',
    view: 'Vue',
    viewName: 'Nom de la vue',
    views: 'Vues',
    visibility: 'Visibilité',
    visibilityHeader: 'Visi­bi­lité',
  },
  it: {
    action: 'Azione',
    allUsers: 'Tutti gli utenti',
    applyAutomatically: 'Applica automaticamente',
    applyAutomaticallyHeader: 'Applica auto­ma­ti­ca­mente',
    applyAutomaticallyLabel: 'Applica automaticamente',
    busy: 'Occupato',
    cancel: 'Annulla',
    changeVisibilityHint: 'Per modificare la visibilità, premere la barra spaziatrice.',
    createdBy: 'Autore creazione',
    createdByHeader: 'Autore crea­zione',
    default: 'Predefinito',
    deleteView: 'Elimina view',
    duplicate: 'Nome view già esistente. Inserire un nome diverso.',
    editVisibilityFor: 'Modifica visibilità per {0}',
    empty: 'Inserisci un nome.',
    errorDescription: 'È possibile che tu non sia connesso ad Internet o che non siano disponibili un sistema o componente di base.',
    errorTitle: 'Impossibile caricare i dati.',
    favorite: 'Preferito',
    favoriteChecked: 'Simbolo preferito verificato',
    favoriteNotChecked: 'Simbolo preferito non verificato',
    footerActions: 'Azioni piè di pagina',
    manage: 'Gestisci',
    manageViews: 'Gestisci views',
    maxLength: 'I nomi view hanno un limite di {0} caratteri.',
    modified: 'Modificato: {0}',
    noDefaultOnRestricted: 'La visibilità di questa view si basa su un ruolo; non è possibile selezionarla come view standard.',
    noViewsAvailable: 'Nessuna view disponibile',
    noViewsFound: 'Nessuna view trovata. Provare a modificare i criteri di ricerca.',
    notAllowedCharacter: 'Il carattere {0} non è ammesso per i nomi view',
    pleaseWait: 'Attendere',
    private: 'Privato',
    public: 'Pubblico',
    removeItem: 'Rimuovi {0}',
    restricted: 'Limitato',
    rolesDialogTitle: 'Seleziona ruoli',
    save: 'Salva',
    saveAs: 'Salva con nome',
    saveView: 'Salva view',
    search: 'Cerca',
    searchViews: 'Cerca view',
    selectView: 'Seleziona view',
    selectedAsFavorite: 'Selezionato come preferito',
    setAsDefault: 'Imposta come default',
    setItemAsDefault: 'Imposta {0} come default',
    sharing: 'Condivisione',
    sharingHeader: 'Condi­vi­sione',
    unselectedAsFavorite: 'Non selezionato come preferito',
    view: 'Vista',
    viewName: 'Nome view',
    views: 'View',
    visibility: 'Visibilità',
    visibilityHeader: 'Visi­bi­lità',
  },
} satisfies Ui5MessageBundles<Ui5VariantManagementMessageKey>

/** Reactive variant-management texts for all locales enabled by the app. */
export function useUi5VariantManagementMessages() {
  return useUi5Messages(ui5VariantManagementMessages, ui5VariantManagementLocaleMessages)
}
