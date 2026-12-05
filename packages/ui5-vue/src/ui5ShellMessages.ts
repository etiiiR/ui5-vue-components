import type { Ui5MessageBundles } from '@ui5-vue/core/ui5Messages'

/**
 * Texts of Shell, ShellBarSearch and Wizard. Log out (sap.m SHELL_LOGOUT), Cancel and the wizard progress label follow the
 * sap.m bundles of SAPUI5 1.153; the rest is translated for this library.
 */
export type Ui5ShellMessageKey = 'logout' | 'logo' | 'cancel' | 'wizard' | 'wizardProgress' | 'actions'

export const ui5ShellMessages: Ui5MessageBundles<Ui5ShellMessageKey> = {
  en: { logout: 'Log out', logo: 'Logo', cancel: 'Cancel', wizard: 'Wizard', wizardProgress: 'Wizard progress', actions: 'Actions' },
  de: { logout: 'Abmelden', logo: 'Logo', cancel: 'Abbrechen', wizard: 'Assistent', wizardProgress: 'Fortschrittsbalken im Assistenten', actions: 'Aktionen' },
  fr: { logout: 'Fermeture de session', logo: 'Logo', cancel: 'Annuler', wizard: 'Assistant', wizardProgress: 'Barre d\'avancement de l\'assistant', actions: 'Actions' },
  it: { logout: 'Esegui logout', logo: 'Logo', cancel: 'Annulla', wizard: 'Procedura guidata', wizardProgress: 'Barra di avanzamento del wizard', actions: 'Azioni' },
}
