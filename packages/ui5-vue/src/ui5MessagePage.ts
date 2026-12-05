import type { Ui5TitleLevel } from './ui5Title'

export type Ui5MessagePageTextDirection = 'Inherit' | 'LTR' | 'RTL'

export interface Ui5MessagePageProps {
  id?: string
  /** Defaults to the localized MESSAGE_PAGE_TEXT. */
  text?: string | null
  /** Defaults to the localized MESSAGE_PAGE_DESCRIPTION. */
  description?: string | null
  title?: string | null
  titleLevel?: Ui5TitleLevel
  showHeader?: boolean
  showNavButton?: boolean
  icon?: string
  iconAlt?: string | null
  textDirection?: Ui5MessagePageTextDirection
  enableFormattedText?: boolean
  ariaLabelledBy?: string[]
  ariaDescribedBy?: string[]
}

export interface Ui5MessagePagePublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
}
