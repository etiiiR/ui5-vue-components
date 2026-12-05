import type { Ui5MessageBundles } from '@ui5-vue/core/ui5Messages'

export type Ui5ObjectHeaderIconMessageKey = 'iconAlt'

/** Fallback alternative text of the ObjectHeader icon or image when `iconAlt` is not set. Our own translations (no SAP text exists). */
export const ui5ObjectHeaderIconMessages: Ui5MessageBundles<Ui5ObjectHeaderIconMessageKey> = {
  en: { iconAlt: 'Icon' },
  de: { iconAlt: 'Symbol' },
  fr: { iconAlt: 'Icône' },
  it: { iconAlt: 'Icona' },
}
