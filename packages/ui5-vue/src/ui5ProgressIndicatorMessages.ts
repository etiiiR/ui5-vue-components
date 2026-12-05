import type { Ui5MessageBundles } from '@ui5-vue/core/ui5Messages'

/** Texts of Ui5ProgressIndicator (sap.m MSGBOX_CLOSE; the accessibility info texts are own translations). */
export type Ui5ProgressIndicatorMessageKey = 'type' | 'description' | 'close'

export const ui5ProgressIndicatorMessages: Ui5MessageBundles<Ui5ProgressIndicatorMessageKey> = {
  en: {
    type: 'Progress Indicator',
    description: 'Progress {0}%',
    close: 'Close',
  },
  de: {
    type: 'Fortschrittsanzeige',
    description: 'Fortschritt {0} %',
    close: 'Schliessen',
  },
  fr: {
    type: 'Indicateur de progression',
    description: 'Progression {0}\u00A0%',
    close: 'Fermer',
  },
  it: {
    type: 'Indicatore di avanzamento',
    description: 'Avanzamento {0}%',
    close: 'Chiudi',
  },
}
