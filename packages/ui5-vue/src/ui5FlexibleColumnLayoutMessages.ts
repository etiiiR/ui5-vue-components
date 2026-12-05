import type { Ui5MessageBundles } from '@ui5-vue/core/ui5Messages'

export type Ui5FlexibleColumnLayoutMessageKey = 'beginColumn' | 'midColumn' | 'endColumn' | 'expandFollowing' | 'expandPreceding' | 'resizeColumns'

/**
 * Landmark and separator texts of Ui5FlexibleColumnLayout. The column names in de/fr/it are sap.f
 * FCL_BEGIN/MID/END_COLUMN_REGION_TEXT; the English texts stay as rendered before. The separator labels are our own translations.
 */
export const ui5FlexibleColumnLayoutMessages: Ui5MessageBundles<Ui5FlexibleColumnLayoutMessageKey> = {
  en: { beginColumn: 'Begin column', midColumn: 'Middle column', endColumn: 'End column', expandFollowing: 'Expand following column', expandPreceding: 'Expand preceding column', resizeColumns: 'Resize columns' },
  de: { beginColumn: 'Erste Spalte', midColumn: 'Mittlere Spalte', endColumn: 'Letzte Spalte', expandFollowing: 'Folgende Spalte erweitern', expandPreceding: 'Vorherige Spalte erweitern', resizeColumns: 'Spalten in der Größe ändern' },
  fr: { beginColumn: 'Première colonne', midColumn: 'Colonne médiane', endColumn: 'Dernière colonne', expandFollowing: 'Développer la colonne suivante', expandPreceding: 'Développer la colonne précédente', resizeColumns: 'Redimensionner les colonnes' },
  it: { beginColumn: 'Prima colonna', midColumn: 'Colonna di mezzo', endColumn: 'Ultima colonna', expandFollowing: 'Espandi la colonna successiva', expandPreceding: 'Espandi la colonna precedente', resizeColumns: 'Ridimensiona colonne' },
}
