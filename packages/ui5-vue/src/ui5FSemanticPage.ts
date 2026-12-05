import type { Ui5DynamicPageLandmarkInfo } from './ui5DynamicPage'
import type { Ui5DynamicPageTitleArea } from './ui5DynamicPageParts'
import type { Ui5FioriFMessageKey } from './ui5FioriFMessages'

/**
 * sap.f.semantic (SAPUI5 1.153): the SemanticPage on a DynamicPage and its semantic actions. SemanticConfiguration gives each
 * action a placement (title text / title icon / navigation / footer left / footer right / share menu), an order and fixed
 * settings; SemanticTitle, SemanticFooter and SemanticShareMenu decide the order within each container.
 */
export type Ui5FSemanticPosition = 'titleText' | 'titleIcon' | 'navigation' | 'footerLeft' | 'footerRight' | 'shareMenu'

export type Ui5FSemanticActionName
  = | 'titleMainAction' | 'editAction' | 'deleteAction' | 'copyAction' | 'addAction' | 'flagAction' | 'favoriteAction'
    | 'fullScreenAction' | 'exitFullScreenAction' | 'closeAction' | 'footerMainAction' | 'messagesIndicator' | 'draftIndicator'
    | 'positiveAction' | 'negativeAction' | 'discussInJamAction' | 'saveAsTileAction' | 'shareInJamAction' | 'sendMessageAction'
    | 'sendEmailAction' | 'printAction'

export interface Ui5FSemanticActionConfig {
  placement: Ui5FSemanticPosition
  order: number
  kind: 'button' | 'toggle' | 'custom'
  iconOnly?: boolean
  mainAction?: boolean
  icon?: string
  buttonType: 'Emphasized' | 'Accept' | 'Reject' | 'Transparent'
  textKey?: Ui5FioriFMessageKey
  /** Fixed tooltip (the title text actions Edit and Add show their text as tooltip, the navigation actions a tooltip only). */
  tooltipKey?: Ui5FioriFMessageKey
  neverOverflow?: boolean
}

/** SemanticConfiguration._oTypeConfigs by action (aggregation) name. */
export const ui5FSemanticActionConfigs: Record<Ui5FSemanticActionName, Ui5FSemanticActionConfig> = {
  titleMainAction: { placement: 'titleText', order: 0, kind: 'button', mainAction: true, buttonType: 'Emphasized', neverOverflow: true },
  editAction: { placement: 'titleText', order: 1, kind: 'button', buttonType: 'Transparent', textKey: 'SEMANTIC_CONTROL_EDIT', tooltipKey: 'SEMANTIC_CONTROL_EDIT' },
  deleteAction: { placement: 'titleText', order: 2, kind: 'button', buttonType: 'Transparent', textKey: 'SEMANTIC_CONTROL_DELETE' },
  copyAction: { placement: 'titleText', order: 3, kind: 'button', buttonType: 'Transparent', textKey: 'SEMANTIC_CONTROL_COPY' },
  addAction: { placement: 'titleText', order: 4, kind: 'button', buttonType: 'Transparent', textKey: 'SEMANTIC_CONTROL_ADD', tooltipKey: 'SEMANTIC_CONTROL_ADD' },
  favoriteAction: { placement: 'titleIcon', order: 0, kind: 'toggle', iconOnly: true, icon: 'sap-icon://favorite', buttonType: 'Transparent', textKey: 'SEMANTIC_CONTROL_FAVORITE' },
  flagAction: { placement: 'titleIcon', order: 1, kind: 'toggle', iconOnly: true, icon: 'sap-icon://flag', buttonType: 'Transparent', textKey: 'SEMANTIC_CONTROL_FLAG' },
  fullScreenAction: { placement: 'navigation', order: 0, kind: 'button', iconOnly: true, icon: 'sap-icon://full-screen', buttonType: 'Transparent', tooltipKey: 'SEMANTIC_CONTROL_FULL_SCREEN', neverOverflow: true },
  exitFullScreenAction: { placement: 'navigation', order: 1, kind: 'button', iconOnly: true, icon: 'sap-icon://exit-full-screen', buttonType: 'Transparent', tooltipKey: 'SEMANTIC_CONTROL_EXIT_FULL_SCREEN', neverOverflow: true },
  closeAction: { placement: 'navigation', order: 2, kind: 'button', iconOnly: true, icon: 'sap-icon://decline', buttonType: 'Transparent', tooltipKey: 'SEMANTIC_CONTROL_CLOSE', neverOverflow: true },
  messagesIndicator: { placement: 'footerLeft', order: 0, kind: 'button', icon: 'sap-icon://message-popup', buttonType: 'Emphasized', tooltipKey: 'SEMANTIC_CONTROL_MESSAGES_INDICATOR', neverOverflow: true },
  draftIndicator: { placement: 'footerRight', order: 0, kind: 'custom', buttonType: 'Transparent' },
  footerMainAction: { placement: 'footerRight', order: 1, kind: 'button', mainAction: true, buttonType: 'Emphasized', textKey: 'SEMANTIC_CONTROL_SAVE', neverOverflow: true },
  positiveAction: { placement: 'footerRight', order: 2, kind: 'button', buttonType: 'Accept', textKey: 'SEMANTIC_CONTROL_ACCEPT', neverOverflow: true },
  negativeAction: { placement: 'footerRight', order: 3, kind: 'button', buttonType: 'Reject', textKey: 'SEMANTIC_CONTROL_REJECT', neverOverflow: true },
  sendEmailAction: { placement: 'shareMenu', order: 0, kind: 'button', iconOnly: true, icon: 'sap-icon://email', buttonType: 'Transparent', textKey: 'SEMANTIC_CONTROL_SEND_EMAIL' },
  discussInJamAction: { placement: 'shareMenu', order: 1, kind: 'button', iconOnly: true, icon: 'sap-icon://discussion-2', buttonType: 'Transparent', textKey: 'SEMANTIC_CONTROL_DISCUSS_IN_WORK_ZONE' },
  shareInJamAction: { placement: 'shareMenu', order: 2, kind: 'button', iconOnly: true, icon: 'sap-icon://share-2', buttonType: 'Transparent', textKey: 'SEMANTIC_CONTROL_SHARE_ON_WORK_ZONE' },
  sendMessageAction: { placement: 'shareMenu', order: 3, kind: 'button', iconOnly: true, icon: 'sap-icon://discussion', buttonType: 'Transparent', textKey: 'SEMANTIC_CONTROL_SEND_MESSAGE' },
  saveAsTileAction: { placement: 'shareMenu', order: 4, kind: 'custom', iconOnly: true, buttonType: 'Transparent' },
  printAction: { placement: 'shareMenu', order: 5, kind: 'button', iconOnly: true, icon: 'sap-icon://print', buttonType: 'Transparent', textKey: 'SEMANTIC_CONTROL_PRINT' },
}

export interface Ui5FSemanticActionSettings {
  text?: string
  icon?: string
  tooltip?: string
  enabled?: boolean
  visible?: boolean
  pressed?: boolean
  /** MessagesIndicator: the number of messages (visible above 0). */
  count?: number
}
export type Ui5FSemanticActions = Partial<Record<Ui5FSemanticActionName, Ui5FSemanticActionSettings>>

export interface Ui5FSemanticPageProps {
  id?: string
  headerExpanded?: boolean
  headerPinnable?: boolean
  preserveHeaderStateOnScroll?: boolean
  toggleHeaderOnTitleClick?: boolean
  showFooter?: boolean
  /** Deprecated since 1.85 in SAPUI5. */
  titlePrimaryArea?: Ui5DynamicPageTitleArea
  titleAreaShrinkRatio?: string
  fitContent?: boolean
  landmarkInfo?: Ui5DynamicPageLandmarkInfo | null
  /** The semantic actions of the page, by aggregation name. */
  actions?: Ui5FSemanticActions
}

export interface Ui5FSemanticPressEvent { action: Ui5FSemanticActionName, pressed?: boolean }

export interface Ui5FSemanticPlacedAction {
  name: Ui5FSemanticActionName
  config: Ui5FSemanticActionConfig
  settings: Ui5FSemanticActionSettings
}

export interface Ui5FSemanticPlacement {
  /** DynamicPageTitle#actions, in order: main, semantic text actions, semantic icon actions, then the share menu / single share action. */
  titleText: Ui5FSemanticPlacedAction[]
  titleIcon: Ui5FSemanticPlacedAction[]
  navigation: Ui5FSemanticPlacedAction[]
  footerLeft: Ui5FSemanticPlacedAction[]
  footerRight: Ui5FSemanticPlacedAction[]
  shareMenu: Ui5FSemanticPlacedAction[]
  /** With exactly one visible share action it is shown directly in the title (icon section for a known semantic action) instead of the Share menu. */
  singleShareAction: Ui5FSemanticPlacedAction | null
  showShareMenu: boolean
}

const visible = (action: Ui5FSemanticPlacedAction) => action.name === 'messagesIndicator' ? (action.settings.count ?? 0) > 0 : action.settings.visible !== false

/**
 * SemanticTitle / SemanticFooter / SemanticShareMenu ordering: the title main action first, then the semantic text actions by
 * order, the icon actions by order and the share menu; navigation actions by order; the footer right content by order
 * (draft indicator, main, positive, negative); the share menu by order. The visible share actions decide between the Share menu
 * (more than one) and a single action in the title (SemanticPage#_onShareMenuActionsChanged).
 */
export function ui5FSemanticPlacement(actions: Ui5FSemanticActions): Ui5FSemanticPlacement {
  const placed = (Object.keys(actions) as Ui5FSemanticActionName[])
    .filter(name => actions[name] && ui5FSemanticActionConfigs[name])
    .map(name => ({ name, config: ui5FSemanticActionConfigs[name], settings: actions[name]! }))
  const byOrder = (a: Ui5FSemanticPlacedAction, b: Ui5FSemanticPlacedAction) => a.config.order - b.config.order
  const section = (placement: Ui5FSemanticPosition) => placed.filter(entry => entry.config.placement === placement && visible(entry)).toSorted(byOrder)
  const shareMenu = section('shareMenu')
  const single = shareMenu.length === 1 ? shareMenu[0]! : null
  return {
    titleText: section('titleText'),
    titleIcon: section('titleIcon'),
    navigation: section('navigation'),
    footerLeft: section('footerLeft'),
    footerRight: section('footerRight'),
    shareMenu,
    singleShareAction: single,
    showShareMenu: shareMenu.length > 1,
  }
}
