import type { Ui5MessageBundles } from '@ui5-vue/core/ui5Messages'

/** Announced texts of Ui5Carousel (sap.m CAROUSEL_ARIA_ROLE_DESCRIPTION; the other two are own translations). */
export type Ui5CarouselMessageKey = 'roleDescription' | 'pages' | 'noData'

export const ui5CarouselMessages: Ui5MessageBundles<Ui5CarouselMessageKey> = {
  en: {
    roleDescription: 'Carousel',
    pages: 'Pages',
    noData: 'Illustration No data',
  },
  de: {
    roleDescription: 'Karussell',
    pages: 'Seiten',
    noData: 'Illustration Keine Daten',
  },
  fr: {
    roleDescription: 'Carrousel',
    pages: 'Pages',
    noData: 'Illustration Aucune donnée',
  },
  it: {
    roleDescription: 'Carosello',
    pages: 'Pagine',
    noData: 'Illustrazione Nessun dato',
  },
}
