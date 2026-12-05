import type { Ui5MessageBundles } from '@ui5-vue/core/ui5Messages'

/** Default texts of Ui5FeedInput (sap.m FEEDINPUT_* message bundle 1.153). */
export type Ui5FeedInputMessageKey = 'placeholder' | 'submit' | 'ariaLabel'

export const ui5FeedInputMessages: Ui5MessageBundles<Ui5FeedInputMessageKey> = {
  en: {
    placeholder: 'Post something here',
    submit: 'Submit',
    ariaLabel: 'Your Input',
  },
  de: {
    placeholder: 'Hier etwas posten',
    submit: 'Abschicken',
    ariaLabel: 'Ihre Eingabe',
  },
  fr: {
    placeholder: 'Publiez quelque chose ici...',
    submit: 'Envoyer',
    ariaLabel: 'Votre entrée',
  },
  it: {
    placeholder: 'Pubblica un contenuto qui',
    submit: 'Invia',
    ariaLabel: 'Il tuo input',
  },
}
