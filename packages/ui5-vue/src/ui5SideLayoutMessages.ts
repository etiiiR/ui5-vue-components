import type { Ui5MessageBundles } from '@ui5-vue/core/ui5Messages'

export type SideLayoutMessageKey
  = | 'back'
    | 'pageSections'
    | 'sections'
    | 'collapseHeader'
    | 'expandHeader'
    | 'hideNavigation'
    | 'showNavigation'
    | 'toggleDetails'
    | 'panelSections'
    | 'collapsePanel'
    | 'openPanel'
    | 'resizePanel'

/** Texts of `SideLayoutScrolling` and `SideLayoutOverlay` (not SAPUI5 controls, so no SAP bundle exists). */
export const sideLayoutMessages: Ui5MessageBundles<SideLayoutMessageKey> = {
  en: {
    back: 'Back',
    pageSections: 'Page sections',
    sections: 'Sections',
    collapseHeader: 'Collapse header',
    expandHeader: 'Expand header',
    hideNavigation: 'Hide navigation',
    showNavigation: 'Show navigation',
    toggleDetails: 'Toggle details panel',
    panelSections: 'Panel sections',
    collapsePanel: 'Collapse panel',
    openPanel: 'Open panel',
    resizePanel: 'Resize panel',
  },
  de: {
    back: 'Zurück',
    pageSections: 'Seitenbereiche',
    sections: 'Bereiche',
    collapseHeader: 'Kopfbereich einklappen',
    expandHeader: 'Kopfbereich ausklappen',
    hideNavigation: 'Navigation ausblenden',
    showNavigation: 'Navigation einblenden',
    toggleDetails: 'Detailbereich ein-/ausblenden',
    panelSections: 'Panelbereiche',
    collapsePanel: 'Panel einklappen',
    openPanel: 'Panel öffnen',
    resizePanel: 'Panelbreite ändern',
  },
  fr: {
    back: 'Retour',
    pageSections: 'Sections de la page',
    sections: 'Sections',
    collapseHeader: 'Réduire l\'en-tête',
    expandHeader: 'Développer l\'en-tête',
    hideNavigation: 'Masquer la navigation',
    showNavigation: 'Afficher la navigation',
    toggleDetails: 'Afficher/masquer le panneau de détails',
    panelSections: 'Sections du panneau',
    collapsePanel: 'Réduire le panneau',
    openPanel: 'Ouvrir le panneau',
    resizePanel: 'Redimensionner le panneau',
  },
  it: {
    back: 'Indietro',
    pageSections: 'Sezioni della pagina',
    sections: 'Sezioni',
    collapseHeader: 'Comprimi intestazione',
    expandHeader: 'Espandi intestazione',
    hideNavigation: 'Nascondi navigazione',
    showNavigation: 'Mostra navigazione',
    toggleDetails: 'Mostra/nascondi pannello dei dettagli',
    panelSections: 'Sezioni del pannello',
    collapsePanel: 'Comprimi pannello',
    openPanel: 'Apri pannello',
    resizePanel: 'Ridimensiona pannello',
  },
}
