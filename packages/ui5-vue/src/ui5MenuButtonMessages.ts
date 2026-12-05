import type { Ui5MessageBundles } from '@ui5-vue/core/ui5Messages'

export type Ui5MenuButtonMessageKey = 'arrowLabel' | 'arrowLabelWithoutText'

/** Accessible name of the arrow button of a split MenuButton: "{0}" is the button text. Our own translations (no SAP text exists). */
export const ui5MenuButtonMessages: Ui5MessageBundles<Ui5MenuButtonMessageKey> = {
  en: { arrowLabel: '{0} menu', arrowLabelWithoutText: 'Menu menu' },
  de: { arrowLabel: 'Menü {0}', arrowLabelWithoutText: 'Menü' },
  fr: { arrowLabel: 'Menu {0}', arrowLabelWithoutText: 'Menu' },
  it: { arrowLabel: 'Menu {0}', arrowLabelWithoutText: 'Menu' },
}
