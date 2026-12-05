import type { Ui5MessageBundles } from '@ui5-vue/core/ui5Messages'

export type Ui5ComboBoxLabelMessageKey = 'options' | 'select'

/** Default list label (`options`: sap.m table.COLUMNMENU_QUICK_GENERIC_ONLY_TITLE) and phone dialog title (`select`: sap.m COMBOBOX_PICKER_TITLE). */
export const ui5ComboBoxLabelsMessages: Ui5MessageBundles<Ui5ComboBoxLabelMessageKey> = {
  en: { options: 'Options', select: 'Select' },
  de: { options: 'Optionen', select: 'Auswählen' },
  fr: { options: 'Options', select: 'Sélect.' },
  it: { options: 'Opzioni', select: 'Seleziona' },
}
