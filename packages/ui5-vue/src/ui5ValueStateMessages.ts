import type { Ui5MessageBundles } from '@ui5-vue/core/ui5Messages'
import type { Ui5ValueState } from './ui5InputBase'
import { resolveUi5Messages } from '@ui5-vue/core/ui5Messages'

type SapValueState = Exclude<Ui5ValueState, 'None'>

/** SAPUI5 1.153 sap.ui.core VALUE_STATE_ERROR, VALUE_STATE_WARNING, VALUE_STATE_SUCCESS and VALUE_STATE_INFORMATION. */
export const ui5ValueStateMessages: Ui5MessageBundles<SapValueState> = {
  en: {
    Error: 'Invalid entry',
    Warning: 'Warning issued',
    Success: 'Entry successfully validated',
    Information: 'Informative entry',
  },
  de: {
    Error: 'Ungültige Eingabe',
    Warning: 'Warnung liegt vor',
    Success: 'Eintrag erfolgreich validiert',
    Information: 'Informationseintrag',
  },
  fr: {
    Error: 'Entrée non valide',
    Warning: 'Avertissement émis',
    Success: 'Entrée correctement validée',
    Information: 'Entrée pour information',
  },
  it: {
    Error: 'Inserimento non valido',
    Warning: 'Messaggio di avvertimento generato',
    Success: 'Inserimento validato correttamente',
    Information: 'Inserimento informativo',
  },
}

export function getUi5ValueStateMessage(valueState: Ui5ValueState, language = getDocumentLanguage()) {
  if (valueState === 'None')
    return ''
  return resolveUi5Messages(ui5ValueStateMessages, language)[valueState]
}

function getDocumentLanguage() {
  if (typeof document !== 'undefined' && document.documentElement.lang)
    return document.documentElement.lang
  return typeof navigator !== 'undefined' ? navigator.language : 'en'
}
