import type { InjectionKey, Ref } from 'vue'

/** The context a sap.f.Card gives its header (the header registers its id for aria-labelledby, the card id for the hidden texts). */
export interface Ui5FCardContext {
  cardId: Ref<string>
  headerId: Ref<string>
}
export const ui5FCardContextKey: InjectionKey<Ui5FCardContext> = Symbol('ui5FCardContext')

export type Ui5FCardHeaderState = 'Good' | 'Error' | 'Critical' | 'Neutral' | 'None'
export type Ui5FCardTrend = 'Down' | 'None' | 'Up'
export type Ui5FCardIconShape = 'Circle' | 'Square'

/** The data of a sap.f.cards.NumericSideIndicator (an element of the NumericHeader). */
export interface Ui5FCardSideIndicator {
  title?: string
  number?: string
  unit?: string
  state?: Ui5FCardHeaderState
}

/**
 * Header parts whose value comes from a data binding. While the card loads (`loading`), a bound part is
 * rendered even without a value and shows the loading shimmer (`sapFCardHeaderItemBinded`), like BaseHeaderRenderer.
 */
export type Ui5FCardHeaderBoundParts = Partial<Record<'title' | 'subtitle' | 'statusText' | 'icon' | 'number' | 'details', boolean>>
