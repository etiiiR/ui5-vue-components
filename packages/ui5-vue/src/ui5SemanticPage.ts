import type { Ui5MessagePageMessageKey } from './ui5MessagePageMessages'
import type { Ui5PageBackgroundDesign, Ui5PageTitleLevel } from './ui5Page'

/**
 * sap.m.semantic (SAPUI5 1.153): SemanticPage, MasterPage, DetailPage, FullscreenPage and ShareMenuPage. The semantic
 * actions are placed by SemanticConfiguration: a position in the page, a sequence order and fixed settings (icon, text,
 * button type). This module holds that configuration and the placement algorithm.
 */
export type Ui5SemanticRuleSet = 'Classic' | 'Optimized'
export type Ui5SemanticPageKind = 'Page' | 'ShareMenu' | 'Master' | 'Detail' | 'Fullscreen'

export type Ui5SemanticPosition = 'headerLeft' | 'headerRight' | 'headerMiddle' | 'footerLeft' | 'footerRight_IconOnly' | 'footerRight_TextOnly' | 'shareMenu'

export type Ui5SemanticActionName
  = | 'addAction' | 'mainAction' | 'positiveAction' | 'negativeAction' | 'multiSelectAction' | 'forwardAction' | 'editAction'
    | 'saveAction' | 'deleteAction' | 'cancelAction' | 'sort' | 'filter' | 'group' | 'messagesIndicator' | 'flagAction'
    | 'favoriteAction' | 'openInAction' | 'discussInJamAction' | 'shareInJamAction' | 'sendEmailAction' | 'sendMessageAction'
    | 'printAction' | 'saveAsTileAction' | 'pagingAction' | 'draftIndicator'

export type Ui5SemanticActionKind = 'button' | 'toggle' | 'select' | 'custom'

export interface Ui5SemanticActionConfig {
  position: Ui5SemanticPosition
  /** SemanticConfiguration sequence order within a sorted section; undefined sections are not sorted. */
  order?: number
  kind: Ui5SemanticActionKind
  /** Icon-only buttons are OverflowToolbarButtons (text is the overflow label and tooltip). */
  iconOnly?: boolean
  icon?: string
  buttonType?: 'Emphasized' | 'Accept' | 'Reject'
  textKey?: Ui5MessagePageMessageKey
  /** NeverOverflow priority in the footer toolbar. */
  neverOverflow?: boolean
  /** The page mode the action triggers (edit / display). */
  triggers?: 'edit' | 'display'
}

/** SemanticConfiguration._oTypeConfigs by action (aggregation) name. */
export const ui5SemanticActionConfigs: Record<Ui5SemanticActionName, Ui5SemanticActionConfig> = {
  multiSelectAction: { position: 'headerRight', kind: 'toggle', icon: 'sap-icon://multi-select' },
  mainAction: { position: 'footerRight_TextOnly', order: 0, kind: 'button', buttonType: 'Emphasized', neverOverflow: true },
  editAction: { position: 'footerRight_TextOnly', order: 1, kind: 'button', buttonType: 'Emphasized', textKey: 'SEMANTIC_CONTROL_EDIT', neverOverflow: true, triggers: 'edit' },
  saveAction: { position: 'footerRight_TextOnly', order: 3, kind: 'button', buttonType: 'Emphasized', textKey: 'SEMANTIC_CONTROL_SAVE', neverOverflow: true, triggers: 'display' },
  deleteAction: { position: 'footerRight_TextOnly', order: 4, kind: 'button', textKey: 'SEMANTIC_CONTROL_DELETE', neverOverflow: true, triggers: 'display' },
  positiveAction: { position: 'footerRight_TextOnly', order: 5, kind: 'button', buttonType: 'Accept', neverOverflow: true },
  negativeAction: { position: 'footerRight_TextOnly', order: 6, kind: 'button', buttonType: 'Reject', neverOverflow: true },
  cancelAction: { position: 'footerRight_TextOnly', order: 7, kind: 'button', textKey: 'SEMANTIC_CONTROL_CANCEL', triggers: 'display' },
  forwardAction: { position: 'footerRight_TextOnly', order: 8, kind: 'button', textKey: 'SEMANTIC_CONTROL_FORWARD' },
  openInAction: { position: 'footerRight_TextOnly', order: 9, kind: 'button', textKey: 'SEMANTIC_CONTROL_OPEN_IN' },
  addAction: { position: 'footerRight_IconOnly', order: 0, kind: 'button', iconOnly: true, icon: 'sap-icon://add', textKey: 'SEMANTIC_CONTROL_ADD', triggers: 'edit' },
  favoriteAction: { position: 'footerRight_IconOnly', order: 1, kind: 'toggle', iconOnly: true, icon: 'sap-icon://favorite', textKey: 'SEMANTIC_CONTROL_FAVORITE' },
  flagAction: { position: 'footerRight_IconOnly', order: 2, kind: 'toggle', iconOnly: true, icon: 'sap-icon://flag', textKey: 'SEMANTIC_CONTROL_FLAG' },
  sort: { position: 'footerRight_IconOnly', order: 3, kind: 'button', iconOnly: true, icon: 'sap-icon://sort', textKey: 'SEMANTIC_CONTROL_SORT' },
  filter: { position: 'footerRight_IconOnly', order: 4, kind: 'button', iconOnly: true, icon: 'sap-icon://filter', textKey: 'SEMANTIC_CONTROL_FILTER' },
  group: { position: 'footerRight_IconOnly', order: 5, kind: 'button', iconOnly: true, icon: 'sap-icon://group-2', textKey: 'SEMANTIC_CONTROL_GROUP' },
  saveAsTileAction: { position: 'shareMenu', order: 0, kind: 'custom', iconOnly: true },
  discussInJamAction: { position: 'shareMenu', order: 1, kind: 'button', iconOnly: true, icon: 'sap-icon://discussion-2', textKey: 'SEMANTIC_CONTROL_DISCUSS_IN_WORK_ZONE' },
  shareInJamAction: { position: 'shareMenu', order: 2, kind: 'button', iconOnly: true, icon: 'sap-icon://share-2', textKey: 'SEMANTIC_CONTROL_SHARE_ON_WORK_ZONE' },
  sendMessageAction: { position: 'shareMenu', order: 3, kind: 'button', iconOnly: true, icon: 'sap-icon://discussion', textKey: 'SEMANTIC_CONTROL_SEND_MESSAGE' },
  sendEmailAction: { position: 'shareMenu', order: 4, kind: 'button', iconOnly: true, icon: 'sap-icon://email', textKey: 'SEMANTIC_CONTROL_SEND_EMAIL' },
  printAction: { position: 'shareMenu', order: 5, kind: 'button', iconOnly: true, icon: 'sap-icon://print', textKey: 'SEMANTIC_CONTROL_PRINT' },
  messagesIndicator: { position: 'footerLeft', kind: 'button', icon: 'sap-icon://message-popup', buttonType: 'Emphasized', neverOverflow: true },
  draftIndicator: { position: 'footerLeft', order: 1, kind: 'custom' },
  pagingAction: { position: 'headerRight', kind: 'custom' },
}

/** The actions each page class accepts (the aggregations of MasterPage, DetailPage and FullscreenPage). */
const masterActions: Ui5SemanticActionName[] = ['addAction', 'mainAction', 'positiveAction', 'negativeAction', 'multiSelectAction', 'forwardAction', 'editAction', 'saveAction', 'deleteAction', 'cancelAction', 'sort', 'filter', 'group', 'messagesIndicator']
const detailActions: Ui5SemanticActionName[] = ['addAction', 'mainAction', 'positiveAction', 'negativeAction', 'forwardAction', 'editAction', 'saveAction', 'deleteAction', 'cancelAction', 'flagAction', 'favoriteAction', 'openInAction', 'discussInJamAction', 'shareInJamAction', 'sendEmailAction', 'sendMessageAction', 'printAction', 'messagesIndicator', 'saveAsTileAction', 'pagingAction', 'draftIndicator']
export const ui5SemanticPageActions: Record<Ui5SemanticPageKind, Ui5SemanticActionName[]> = {
  Page: [],
  ShareMenu: [],
  Master: masterActions,
  Detail: detailActions,
  Fullscreen: detailActions,
}

/** SemanticPage.ARIA / the default aria-label of the inner page by page class (SEMANTIC_DETAIL_PAGE_TITLE, SEMANTIC_MASTER_PAGE_TITLE). */
export function ui5SemanticPageTitleKey(kind: Ui5SemanticPageKind): Ui5MessagePageMessageKey | null {
  return kind === 'Detail' ? 'SEMANTIC_DETAIL_PAGE_TITLE' : kind === 'Master' ? 'SEMANTIC_MASTER_PAGE_TITLE' : null
}

/** SemanticConfiguration.getShareMenuConfig: Classic puts the share button in the footer (sheet above), Optimized in the header. */
export function ui5SemanticShareMenuConfig(ruleSet: Ui5SemanticRuleSet) {
  return ruleSet === 'Optimized'
    ? { baseButtonPlacement: 'Top' as const, actionSheetPlacement: 'Bottom' as const }
    : { baseButtonPlacement: 'Bottom' as const, actionSheetPlacement: 'Top' as const }
}

export interface Ui5SemanticActionSettings {
  text?: string
  icon?: string
  tooltip?: string
  enabled?: boolean
  visible?: boolean
  /** Toggle actions (favorite, flag, multi select). */
  pressed?: boolean
  /** Sort, filter and group can be a select instead of a button. */
  select?: { items: Array<string | { key: string, text: string }>, selectedKey?: string }
  /** MessagesIndicator: the number of messages (visible when above 0). */
  count?: number
}

export type Ui5SemanticActions = Partial<Record<Ui5SemanticActionName, Ui5SemanticActionSettings>>

export interface Ui5SemanticPageProps {
  id?: string
  title?: string | null
  titleLevel?: Ui5PageTitleLevel
  showNavButton?: boolean
  showSubHeader?: boolean
  enableScrolling?: boolean
  showFooter?: boolean
  floatingFooter?: boolean
  semanticRuleSet?: Ui5SemanticRuleSet
  backgroundDesign?: Ui5PageBackgroundDesign
  /** The semantic actions of the page, by aggregation name. Only the actions of the page class are used. */
  actions?: Ui5SemanticActions
  /** Which semantic page class is rendered (the MasterPage, DetailPage, FullscreenPage and ShareMenuPage wrappers set it). */
  pageKind?: Ui5SemanticPageKind
}

export interface Ui5SemanticPressEvent {
  action: Ui5SemanticActionName
  pressed?: boolean
  key?: string
}

export interface Ui5SemanticPlacedAction {
  name: Ui5SemanticActionName
  config: Ui5SemanticActionConfig
  settings: Ui5SemanticActionSettings
}

export interface Ui5SemanticPlacement {
  headerRight: Ui5SemanticPlacedAction[]
  footerLeft: Ui5SemanticPlacedAction[]
  footerRightTextOnly: Ui5SemanticPlacedAction[]
  footerRightIconOnly: Ui5SemanticPlacedAction[]
  shareMenu: Ui5SemanticPlacedAction[]
}

/**
 * SemanticPage#_getSemanticPositionsMap + fnSortSemanticContent: the page's actions grouped by section; the text-only and
 * icon-only footer sections and the share menu are sorted by the configuration order, the others keep their order.
 */
export function ui5SemanticPlacement(kind: Ui5SemanticPageKind, actions: Ui5SemanticActions): Ui5SemanticPlacement {
  const allowed = new Set(ui5SemanticPageActions[kind])
  const placed = (Object.keys(actions) as Ui5SemanticActionName[])
    .filter(name => allowed.has(name) && actions[name])
    .map(name => ({ name, config: ui5SemanticActionConfigs[name], settings: actions[name]! }))
  const byOrder = (a: Ui5SemanticPlacedAction, b: Ui5SemanticPlacedAction) => (a.config.order ?? 0) - (b.config.order ?? 0)
  const section = (position: Ui5SemanticPosition, sort: boolean) => {
    const list = placed.filter(entry => entry.config.position === position)
    return sort ? list.toSorted(byOrder) : list
  }
  return {
    headerRight: section('headerRight', false),
    footerLeft: section('footerLeft', false),
    footerRightTextOnly: section('footerRight_TextOnly', true),
    footerRightIconOnly: section('footerRight_IconOnly', true),
    shareMenu: section('shareMenu', true),
  }
}

/** SemanticPage#_updateCurrentMode: the page mode an action triggers when pressed. */
export function ui5SemanticModeAfter(name: Ui5SemanticActionName, mode: 'display' | 'edit' | undefined) {
  return ui5SemanticActionConfigs[name].triggers ?? mode
}

/** MultiSelectAction: the icon and tooltip follow the pressed state. */
export function ui5SemanticMultiSelectState(pressed: boolean) {
  return pressed
    ? { icon: 'sap-icon://sys-cancel', tooltipKey: 'SEMANTIC_CONTROL_MULTI_SELECT_CANCEL' as const }
    : { icon: 'sap-icon://multi-select', tooltipKey: 'SEMANTIC_CONTROL_MULTI_SELECT' as const }
}
