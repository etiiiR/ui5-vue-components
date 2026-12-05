import type { Ui5MessageBundles } from '@ui5-vue/core/ui5Messages'

export type Ui5BreadcrumbsMessageKey = 'label'

/** Default aria-label of the breadcrumbs navigation. de/fr/it are sap.m BREADCRUMB_LABEL; the English text stays "Breadcrumbs" as rendered before. */
export const ui5BreadcrumbsMessages: Ui5MessageBundles<Ui5BreadcrumbsMessageKey> = {
  en: { label: 'Breadcrumbs' },
  de: { label: 'Navigationspfad' },
  fr: { label: 'Chemin de navigation' },
  it: { label: 'Percorso di navigazione' },
}
