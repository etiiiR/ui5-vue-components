import type { Ui5MessageBundles } from '@ui5-vue/core/ui5Messages'

export type Ui5AvatarPlaceholderMessageKey = 'imagePlaceholder'

/** Accessible name of the placeholder icon that Ui5Avatar shows when there is no image. */
export const ui5AvatarPlaceholderMessages: Ui5MessageBundles<Ui5AvatarPlaceholderMessageKey> = {
  en: { imagePlaceholder: 'Image placeholder' },
  de: { imagePlaceholder: 'Bildplatzhalter' },
  fr: { imagePlaceholder: 'Espace réservé pour l’image' },
  it: { imagePlaceholder: 'Segnaposto immagine' },
}
