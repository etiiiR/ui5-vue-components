import type { Ui5MessageBundles } from '@ui5-vue/core/ui5Messages'
import { resolveUi5Messages } from '@ui5-vue/core/ui5Messages'

type Ui5ResponsiveTableMessageKey = 'roleDescription'

/** SAPUI5 1.153 sap.m TABLE_ROLE_DESCRIPTION. */
export const ui5ResponsiveTableMessages: Ui5MessageBundles<Ui5ResponsiveTableMessageKey> = {
  en: { roleDescription: 'Responsive Table' },
  de: { roleDescription: 'Responsive Tabelle' },
  fr: { roleDescription: 'Table réactive' },
  it: { roleDescription: 'Tabella reattiva' },
}

export function getUi5ResponsiveTableRoleDescription(language: string) {
  return resolveUi5Messages(ui5ResponsiveTableMessages, language).roleDescription
}
