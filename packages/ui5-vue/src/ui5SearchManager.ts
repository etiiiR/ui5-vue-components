import type { Ui5OverflowToolbarPriority } from './ui5OverflowToolbar'
import type { Ui5SearchFieldSuggestionItem } from './ui5SearchField'
import type { Ui5ShellBarMediaRange } from './ui5ShellBar'

/** sap.f.SearchManager (SAPUI5 1.153): the configuration of the ShellBar search (the searchManager aggregation). */
export interface Ui5SearchManagerProps {
  id?: string
  value?: string | null
  /** Defaults to the localized sap.m FACETFILTER_SEARCH text. */
  placeholder?: string | null
  maxLength?: number
  enabled?: boolean
  enableSuggestions?: boolean
  suggestionItems?: Ui5SearchFieldSuggestionItem[]
}

export interface Ui5SearchManagerSearchEvent { id: string, query: string, clearButtonPressed?: boolean }
export interface Ui5SearchManagerLiveChangeEvent { id: string, newValue: string }
export interface Ui5SearchManagerSuggestEvent { id: string, suggestValue: string }

export interface Ui5SearchManagerPublicApi {
  getId: () => string
  /** SearchManager#suggest: shows or hides the suggestions of the ShellBar search field. */
  suggest: (show?: boolean) => void
}

/** The bridge the ShellBar registers on the manager (the managed sap.f.shellBar.Search). */
export interface Ui5SearchManagerBridge {
  suggest: (show?: boolean) => void
}

/** ResponsiveHandler MIN_SEARCHBAR_WIDTH_REM */
export const UI5_SHELL_BAR_MIN_SEARCH_WIDTH_REM = 12

/** Search#_switchOpenStateOnSearch: the OverflowToolbarLayoutData priority of the search in the ShellBar toolbar. */
export function ui5ShellBarSearchPriority(state: { isOpen: boolean, inOverflow: boolean, phoneMode: boolean }): Ui5OverflowToolbarPriority | undefined {
  if (state.isOpen)
    return 'NeverOverflow'
  if (state.phoneMode)
    return 'AlwaysOverflow'
  return state.inOverflow ? undefined : 'Low'
}

export interface Ui5ShellBarSearchState {
  isOpen: boolean
  /** Search#_bUserOpened: the user opened the search with its button (kept open when the range changes). */
  userOpened: boolean
  /** ShellBar#_bSearchPlaceHolder: the search is narrower than 12rem, so it takes the full width. */
  placeholder: boolean
}

/**
 * ResponsiveHandler#_handleResize for the search: ExtraLargeDesktop opens it; in a smaller range it closes unless the
 * user opened it; a closed search never keeps the placeholder state. `adapt` asks for the delayed width adaptation.
 */
export function ui5ShellBarSearchOnRange(state: Ui5ShellBarSearchState, range: Ui5ShellBarMediaRange): { state: Ui5ShellBarSearchState, adapt: boolean } {
  const next = { ...state }
  if (!next.isOpen)
    next.placeholder = false
  let adapt = false
  if (range === 'ExtraLargeDesktop') {
    next.isOpen = true
    adapt = true
  }
  else if (next.isOpen) {
    if (!next.userOpened)
      next.isOpen = false
    else adapt = true
  }
  return { state: next, adapt }
}

/** Search#_onPressSearchButtonHandler: fires search for a typed query; ExtraLargeDesktop keeps it open, else it toggles. */
export function ui5ShellBarSearchPressButton(state: Ui5ShellBarSearchState, value: string, range: Ui5ShellBarMediaRange | null): { state: Ui5ShellBarSearchState, fireSearch: boolean } {
  const fireSearch = !!value && state.isOpen
  if (range === 'ExtraLargeDesktop')
    return { state, fireSearch }
  return { state: { ...state, isOpen: !state.isOpen, userOpened: !state.userOpened }, fireSearch }
}

/** Search#_onPressCancelButtonHandler */
export function ui5ShellBarSearchCancel(state: Ui5ShellBarSearchState): Ui5ShellBarSearchState {
  return { ...state, userOpened: false, isOpen: !state.isOpen }
}

/**
 * Search#onkeyup (Escape): ignored while the suggestions are open, and the first Escape after clearing the text only
 * resets the flag (shouldCloseOnNextEscape); otherwise the search toggles.
 */
export function ui5ShellBarSearchEscape(state: Ui5ShellBarSearchState, flags: { suggestionsOpen: boolean, shouldCloseOnNextEscape: boolean }): { state: Ui5ShellBarSearchState, shouldCloseOnNextEscape: boolean } {
  if (flags.suggestionsOpen)
    return { state, shouldCloseOnNextEscape: flags.shouldCloseOnNextEscape }
  if (flags.shouldCloseOnNextEscape)
    return { state, shouldCloseOnNextEscape: false }
  return { state: { ...state, isOpen: !state.isOpen }, shouldCloseOnNextEscape: flags.shouldCloseOnNextEscape }
}

/** ResponsiveHandler#_adaptSearch: the placeholder (full search) state from the search width. */
export function ui5ShellBarAdaptSearch(options: { placeholder: boolean, width: number, minWidth: number, hasOpenTick: boolean }): { placeholder: boolean, removeOpenTick: boolean, adaptAgain: boolean } {
  if (options.placeholder)
    return { placeholder: !(options.width >= options.minWidth), removeOpenTick: false, adaptAgain: false }
  if (options.width < options.minWidth)
    return { placeholder: true, removeOpenTick: false, adaptAgain: false }
  if (options.hasOpenTick)
    return { placeholder: false, removeOpenTick: true, adaptAgain: true }
  return { placeholder: false, removeOpenTick: false, adaptAgain: false }
}
