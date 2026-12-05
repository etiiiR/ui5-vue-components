import type { Ui5MessageBundles } from '@ui5-vue/core/ui5Messages'

/** Texts of Ui5Token (sap.m TOKEN_* message bundle 1.153). */
export type Ui5TokenMessageKey = 'delete' | 'token' | 'deletable'

export const ui5TokenMessages: Ui5MessageBundles<Ui5TokenMessageKey> = {
  en: {
    delete: 'Delete',
    token: 'Token',
    deletable: 'Deletable',
  },
  de: {
    delete: 'Löschen',
    token: 'Token',
    deletable: 'Löschbar',
  },
  fr: {
    delete: 'Supprimer',
    token: 'Jeton',
    deletable: 'Supprimable',
  },
  it: {
    delete: 'Elimina',
    token: 'Token',
    deletable: 'Eliminabile',
  },
}
