import type { Ui5MessageBundles } from '@ui5-vue/core/ui5Messages'

export type Ui5PdfViewerMessageKey = 'close' | 'label' | 'contentLabel' | 'download' | 'error' | 'nonTrustedTitle' | 'nonTrustedSubtitle'

/** sap.m PDF_VIEWER_* texts (SAPUI5 1.153.0): popup close, accessibility labels, download and the placeholder messages. */
export const ui5PdfViewerMessages: Ui5MessageBundles<Ui5PdfViewerMessageKey> = {
  en: {
    close: 'Close',
    label: 'PDF Viewer',
    contentLabel: 'PDF Viewer Content',
    download: 'Download',
    error: 'The PDF file could not be loaded.',
    nonTrustedTitle: 'The PDF cannot be displayed',
    nonTrustedSubtitle: 'Download the file to view it.',
  },
  de: {
    close: 'Schließen',
    label: 'PDF-Viewer',
    contentLabel: 'PDF-Viewer: Inhalt',
    download: 'Herunterladen',
    error: 'Die PDF-Datei kann nicht geladen werden.',
    nonTrustedTitle: 'Das PDF kann nicht angezeigt werden',
    nonTrustedSubtitle: 'Laden Sie die Datei zum Anzeigen herunter.',
  },
  fr: {
    close: 'Fermer',
    label: 'Visualiseur PDF',
    contentLabel: 'Contenu visualiseur PDF',
    download: 'Télécharger',
    error: 'Impossible de charger le fichier PDF',
    nonTrustedTitle: 'Impossible d\'afficher le PDF',
    nonTrustedSubtitle: 'Téléchargez le fichier pour le consulter.',
  },
  it: {
    close: 'Chiudi',
    label: 'Visualizzatore PDF',
    contentLabel: 'Contenuto visualizzatore PDF',
    download: 'Scarica',
    error: 'Impossibile caricare il file PDF.',
    nonTrustedTitle: 'Impossibile visualizzare il PDF',
    nonTrustedSubtitle: 'Scaricare il file per visualizzarlo.',
  },
}
