import type { InjectionKey, Ref } from 'vue'

/**
 * What a sap.ui.comp.valuehelpdialog.ValueHelpDialog hands its filterBar (ValueHelpDialog#setFilterBar,
 * #_setToolbarSpacerWidth, #_handleBasicSearchAria, FilterBar#_setCollectiveSearch): the FilterBar gets the compVHSearch
 * class, the collective search box in place of the variant management, the basic search text and the "Search for
 * {title}" label on its basic search field, and the toolbar spacer width for the dialog width.
 */
export interface Ui5ValueHelpDialogContext {
  /** The dialog id: the collective search box is `${id}-selBox`. */
  id: Readonly<Ref<string>>
  /** ValueHelpDialog#basicSearchText, filled into the basic search field. */
  basicSearchText: Readonly<Ref<string>>
  /** The id of the `${id}-VHDTitleSearchField-invisibleText` label (null without a title). */
  searchLabelId: Readonly<Ref<string | null>>
  /** The basic search toolbar spacer width: 6rem from a 1000px dialog, 4rem above 700px, else 0.5rem. */
  spacerWidth: Readonly<Ref<string>>
  /** The filter bar has a basic search field (the dialog then labels it and adds the invisible header text). */
  setHasBasicSearch: (value: boolean) => void
  /** FilterBar#search: on a phone the dialog shows the list view. */
  onSearch: () => void
  /**
   * On a phone (ValueHelpDialog#_updateView PHONE_*): whether the filter bar shows (else its invisible placeholder),
   * is expanded (the search view), and shows its Go button (not with a basic search); null on desktop and tablet.
   */
  phoneFilterBar: Readonly<Ref<{ visible: boolean, expanded: boolean, showGo: boolean } | null>>
  /** The filter bar hands its search / clear and its state to the dialog (the phone footer Go and Clear buttons). */
  registerFilterBar: (api: Ui5ValueHelpDialogFilterBarApi | null) => void
}

export interface Ui5ValueHelpDialogFilterBarApi {
  search: () => void
  clear: () => void
  /** The filter bar has filter group items (the phone "Filters" link). */
  hasFilterItems: () => boolean
  getShowClearOnFB: () => boolean
}

export const ui5ValueHelpDialogContextKey: InjectionKey<Ui5ValueHelpDialogContext> = Symbol('ui5ValueHelpDialogContext')
