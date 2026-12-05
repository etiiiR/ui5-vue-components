import type { Ui5MessageBundles } from '@ui5-vue/core/ui5Messages'

/** Texts of sap.ui.unified.MenuTextFieldItem (sap.ui.unified messagebundle, SAPUI5 1.153). */
export type Ui5UnifiedMenuMessageKey = 'UNIFIED_MENU_ITEM_COUNT_TEXT' | 'UNIFIED_MENU_ITEM_HINT_TEXT'

export const ui5UnifiedMenuMessages: Ui5MessageBundles<Ui5UnifiedMenuMessageKey> = {
  en: { UNIFIED_MENU_ITEM_COUNT_TEXT: '{0} of {1}', UNIFIED_MENU_ITEM_HINT_TEXT: 'Type in text' },
  de: { UNIFIED_MENU_ITEM_COUNT_TEXT: '{0} von {1}', UNIFIED_MENU_ITEM_HINT_TEXT: 'Text eingeben' },
  fr: { UNIFIED_MENU_ITEM_COUNT_TEXT: '{0}/{1}', UNIFIED_MENU_ITEM_HINT_TEXT: 'Saisir texte' },
  it: { UNIFIED_MENU_ITEM_COUNT_TEXT: '{0} di {1}', UNIFIED_MENU_ITEM_HINT_TEXT: 'Digita nel testo' },
}
