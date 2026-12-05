import type { Ui5SemanticObjectMappings, Ui5SemanticObjectUnavailableActions } from '@ui5-vue/odata/navigationAnnotations'
import type { ODataV2Model } from '@ui5-vue/odata/v2'
import type { ODataV4Model } from '@ui5-vue/odata/v4'
import type { InjectionKey, VNodeChild } from 'vue'
import type { Ui5FilterBarMessageKey } from './ui5FilterBarMessages'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import { getUi5FilterBarMessage } from './ui5FilterBarMessages'

/** sap.ui.comp.navpopover.LinkData settings (SAPUI5 1.153): a display text together with a navigation target. */
export interface Ui5LinkDataSettings {
  key?: string
  text?: string | null
  description?: string
  href?: string | null
  internalHref?: string | null
  /** _self, _top, _blank, _parent, _search or a frame name; only used together with href. */
  target?: string | null
  initiallyVisible?: boolean
  visibleChangedByUser?: boolean
  visible?: boolean
  isSuperiorAction?: boolean
  press?: Ui5NavigationLinkPress | null
}

export interface Ui5LinkDataJson {
  key: string | undefined
  href: string | null
  internalHref: string | null
  text: string | null
  target: string | null
  description: string | undefined
  visible: boolean
  press: Ui5NavigationLinkPress | null
  isSuperiorAction: boolean | undefined
}

/** The press handler of a link: SAPUI5 passes the Link press event (getSource() is the link). */
export type Ui5NavigationLinkPress = (event: Ui5NavigationLinkPressEvent) => void
export interface Ui5NavigationLinkPressEvent {
  getSource: () => { getText: () => string, getHref: () => string, data: (key: string) => unknown }
  getParameters: () => Readonly<Record<string, unknown>>
}

/**
 * sap.ui.comp.navpopover.LinkData (extends sap.ui.mdc.link.LinkItem). Defaults follow LinkItem / LinkData:
 * key and description are undefined, text / href / internalHref / target are null and visible is true.
 */
export class Ui5LinkData {
  private values: Required<Pick<Ui5LinkDataSettings, 'visible'>> & Omit<Ui5LinkDataSettings, 'visible'>
  private initiallyVisible = false

  constructor(settings: Ui5LinkDataSettings = {}) {
    this.values = { key: undefined, text: null, description: undefined, href: null, internalHref: null, target: null, visible: true, isSuperiorAction: undefined, press: null }
    if (settings.key !== undefined)
      this.setKey(settings.key)
    if (settings.text !== undefined)
      this.setText(settings.text)
    if (settings.description !== undefined)
      this.setDescription(settings.description)
    if (settings.href !== undefined)
      this.setHref(settings.href)
    if (settings.internalHref !== undefined)
      this.setInternalHref(settings.internalHref)
    if (settings.target !== undefined)
      this.setTarget(settings.target)
    if (settings.visible !== undefined)
      this.setVisible(settings.visible)
    if (settings.isSuperiorAction !== undefined)
      this.setIsSuperiorAction(settings.isSuperiorAction)
    if (settings.initiallyVisible !== undefined)
      this.setInitiallyVisible(settings.initiallyVisible)
    if (settings.visibleChangedByUser !== undefined)
      this.setVisibleChangedByUser(settings.visibleChangedByUser)
    if (settings.press !== undefined)
      this.setPress(settings.press)
  }

  getKey() {
    return this.values.key
  }

  setKey(value: string | undefined) {
    this.values.key = value
    return this
  }

  getText() {
    return this.values.text ?? null
  }

  setText(value: string | null) {
    this.values.text = value
    return this
  }

  getDescription() {
    return this.values.description
  }

  setDescription(value: string | undefined) {
    this.values.description = value
    return this
  }

  getHref() {
    return this.values.href ?? null
  }

  setHref(value: string | null) {
    this.values.href = value
    return this
  }

  getInternalHref() {
    return this.values.internalHref ?? null
  }

  setInternalHref(value: string | null) {
    this.values.internalHref = value
    return this
  }

  getTarget() {
    return this.values.target ?? null
  }

  setTarget(value: string | null) {
    this.values.target = value
    return this
  }

  getVisible() {
    return this.values.visible
  }

  setVisible(value: boolean) {
    this.values.visible = value
    return this
  }

  getIsSuperiorAction() {
    return this.values.isSuperiorAction
  }

  /** LinkData#setIsSuperiorAction also marks the link as initially visible (sap.ui.mdc.link.LinkItem#initiallyVisible). */
  setIsSuperiorAction(value: boolean | undefined) {
    this.values.isSuperiorAction = value
    this.initiallyVisible = Boolean(value)
    return this
  }

  getInitiallyVisible() {
    return this.initiallyVisible
  }

  setInitiallyVisible(value: boolean) {
    this.initiallyVisible = value
    return this
  }

  /** @deprecated Use the link personalization state. */
  getVisibleChangedByUser() {
    return this.values.visibleChangedByUser ?? false
  }

  /** @deprecated Use the link personalization state. */
  setVisibleChangedByUser(value: boolean) {
    this.values.visibleChangedByUser = value
    return this
  }

  getPress() {
    return this.values.press ?? null
  }

  setPress(value: Ui5NavigationLinkPress | null) {
    this.values.press = value
    return this
  }

  getJson(): Ui5LinkDataJson {
    return {
      key: this.getKey(),
      href: this.getHref(),
      internalHref: this.getInternalHref(),
      text: this.getText(),
      target: this.getTarget(),
      description: this.getDescription(),
      visible: this.getVisible(),
      press: this.getPress(),
      isSuperiorAction: this.getIsSuperiorAction(),
    }
  }

  static convert2Json(linkDatas: readonly Ui5LinkData[]): Ui5LinkDataJson[] {
    return linkDatas.map(linkData => linkData.getJson())
  }
}

/** sap.base.strings.whitespaceReplacer: consecutive spaces alternate a space with a non-breaking space, tabs are two spaces. */
export function ui5WhitespaceReplacer<T>(input: T): T | string {
  if (typeof input !== 'string')
    return input
  return input.replaceAll('\t', '  ').replaceAll('  ', '  ')
}

export type Ui5NavigationPopoverMessageKey = Extract<Ui5FilterBarMessageKey, `POPOVER_${string}`>
export function ui5NavigationPopoverMessage(key: Ui5NavigationPopoverMessageKey) {
  return getUi5FilterBarMessage(key)
}

// ---------------------------------------------------------------------------------------------------------------------
// NavigationPopover (sap.ui.comp.navpopover.NavigationPopover)
// ---------------------------------------------------------------------------------------------------------------------

export interface Ui5NavigationPopoverProps {
  id?: string
  open?: boolean
  /** The source control (DOM element or its id) the popover is opened by (the `source` association). */
  source?: string | HTMLElement | null
  /** Description of the main navigation link; an empty string hides both the description and the subtitle. */
  mainNavigationId?: string | null
  /** The text of the personalization link; the link is only shown when this text is set. */
  availableActionsPersonalizationText?: string | null
  mainNavigation?: Ui5LinkData | null
  availableActions?: Ui5LinkData[]
  /** Shows the personalization link (NavigationContainer#enableAvailableActionsPersonalization). */
  enableAvailableActionsPersonalization?: boolean
  /** Internal: renders the NavigationContainer content of the NavigationPopoverHandler (useExternalContent). */
  _container?: boolean
}

export interface Ui5NavigationPopoverHandlerProps {
  appComponent?: { createId: (id: string) => string }
  metadataModel?: ODataV2Model | ODataV4Model
  metadataFieldPath?: string
  id?: string
  semanticObject?: string
  additionalSemanticObjects?: string[]
  /** A SemanticObjectController; without it the one of the parent hierarchy (SemanticObjectController component) is used. */
  semanticObjectController?: Ui5SemanticObjectControllerPublicApi | null
  fieldName?: string
  /** If false, the field name is not replaced by the semantic object when the semantic attributes are calculated. */
  mapFieldToSemanticObject?: boolean
  /** The property that points to the entity type with the Communication.v1.Contact annotation (kept for the contact form lookup). */
  contactAnnotationPath?: string
  enableAvailableActionsPersonalization?: boolean
  beforeNavigationCallback?: Ui5BeforeNavigationCallback | null
  navigationTargetsObtainedCallback?: Ui5NavigationTargetsObtainedCallback | null
  /** The parent control: the DOM element (or its id) the popover is attached to (the `control` association). */
  control?: string | HTMLElement | null
  /** The data of the binding context; the semantic attributes are calculated from it. */
  context?: Record<string, unknown> | null
  /** The Common.v1.SemanticObjectMapping annotation of the field. */
  semanticObjectMappings?: Ui5SemanticObjectMappings | null
  /** The Common.v1.SemanticObjectUnavailableActions annotation of the field. */
  semanticObjectUnavailableActions?: Ui5SemanticObjectUnavailableActions | null
  /** The contact details forms shown as extra content (the Communication.v1.Contact annotation, resolved by the application). */
  popoverForms?: VNodeChild[]
  /** The launchpad navigation service; without it no targets are determined (SAPUI5: service could not be obtained). */
  navigationService?: Ui5NavigationService | null
}

export interface Ui5NavigationPopoverNavigateEvent {
  text: string | null
  href: string | null
  internalHref: string | null
}

/** The view model of the main navigation link area (the JSONModel of NavigationPopover#init). */
export interface Ui5NavigationPopoverMainLink {
  title: string | null | undefined
  subtitle: string | undefined
  href: string | null | undefined
  internalHref: string | null | undefined
  target: string | null | undefined
}

/**
 * NavigationPopover#setMainNavigation / setMainNavigationId: the title is the main navigation id; without it the link text.
 * An empty string hides both the title and the subtitle.
 */
export function ui5NavigationPopoverMainLink(mainNavigationId: string | null | undefined, mainNavigation: Ui5LinkData | null | undefined): Ui5NavigationPopoverMainLink {
  const link: Ui5NavigationPopoverMainLink = { title: undefined, subtitle: undefined, href: undefined, internalHref: undefined, target: undefined }
  if (typeof mainNavigationId === 'string')
    link.title = mainNavigationId
  if (!mainNavigation)
    return link
  if (mainNavigation.getHref()) {
    link.href = mainNavigation.getHref()
    link.internalHref = mainNavigation.getInternalHref()
    link.target = mainNavigation.getTarget()
  }
  if (!link.title && link.title !== '')
    link.title = mainNavigation.getText()
  link.subtitle = mainNavigation.getDescription()
  return link
}

export type Ui5NavigationPopoverDirectLink = { kind: 'main' } | { kind: 'action', index: number } | null

/**
 * NavigationPopover#getDirectLink: the link for a direct navigation when the popover has only the main navigation or
 * one available action (visible or not) and no extra content.
 */
export function ui5NavigationPopoverDirectLink(link: Ui5NavigationPopoverMainLink, actionCount: number, hasExtraContent: boolean): Ui5NavigationPopoverDirectLink {
  if (hasExtraContent)
    return null
  if (link.href && !actionCount)
    return { kind: 'main' }
  if (actionCount === 1 && !link.href)
    return { kind: 'action', index: 0 }
  return null
}

/** NavigationPopover#hasContent */
export function ui5NavigationPopoverHasContent(link: Ui5NavigationPopoverMainLink, actionCount: number, hasExtraContent: boolean) {
  return Boolean(link.href) || actionCount > 0 || hasExtraContent
}

export interface Ui5NavigationPopoverPublicApi {
  getId: () => string
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  isOpen: () => boolean
  /** Displays the popover; call it once all navigation targets are adapted by the application. */
  show: (opener?: string | HTMLElement) => Ui5NavigationPopoverPublicApi
  close: () => Ui5NavigationPopoverPublicApi
  openBy: (opener: string | HTMLElement) => Ui5NavigationPopoverPublicApi
  getDirectLink: () => Ui5NavigationPopoverDirectLinkInfo | null
  hasContent: () => boolean
  getMainNavigationId: () => string | null | undefined
  setMainNavigationId: (value: string | null) => Ui5NavigationPopoverPublicApi
  getAvailableActionsPersonalizationText: () => string | null | undefined
  setAvailableActionsPersonalizationText: (value: string | null) => Ui5NavigationPopoverPublicApi
  getMainNavigation: () => Ui5LinkData | null
  setMainNavigation: (value: Ui5LinkData | null) => Ui5NavigationPopoverPublicApi
  getAvailableActions: () => Ui5LinkData[]
  addAvailableAction: (value: Ui5LinkData) => Ui5NavigationPopoverPublicApi
  insertAvailableAction: (value: Ui5LinkData, index: number) => Ui5NavigationPopoverPublicApi
  removeAvailableAction: (value: Ui5LinkData | number) => Ui5LinkData | null
  removeAllAvailableActions: () => Ui5LinkData[]
  indexOfAvailableAction: (value: Ui5LinkData) => number
  getSource: () => string | HTMLElement | null
  setSource: (value: string | HTMLElement | null) => Ui5NavigationPopoverPublicApi
}

/** The direct link of the popover: the text, href and internal href of the link a direct navigation takes. */
export interface Ui5NavigationPopoverDirectLinkInfo {
  getText: () => string
  getHref: () => string
  data: (key: string) => unknown
}

// ---------------------------------------------------------------------------------------------------------------------
// Navigation service (sap.ushell.services.Navigation, isolated behind a typed interface)
// ---------------------------------------------------------------------------------------------------------------------

export interface Ui5NavigationLink {
  intent: string
  text: string
  tags?: string[]
  subTitle?: string
  shortTitle?: string
}
export interface Ui5NavigationLinkFilter {
  semanticObject: string
  params?: Record<string, unknown>
  appStateKey?: string
  /** since 1.50 */
  sortResultsBy?: 'text'
}
export interface Ui5NavigationShellHash {
  semanticObject?: string
  action?: string
  contextRaw?: string
  params?: Record<string, string[]>
}
/** The parts of the SAP Fiori launchpad services the NavigationPopover family uses (Navigation and URLParsing). */
export interface Ui5NavigationService {
  getLinks: (filters: Ui5NavigationLinkFilter[]) => Promise<Ui5NavigationLink[][]>
  getPrimaryIntent: (semanticObject: string, filter?: Ui5NavigationLinkFilter) => Promise<Ui5NavigationLink | undefined | null>
  /** Without arguments the hash of the current application; with a shell hash the external href. */
  getHref: (target?: { target: { shellHash: string } }) => Promise<string>
  getSemanticObjects: () => Promise<string[]>
  navigate: (target: { target: { shellHash: string } }) => Promise<void> | void
  parseShellHash: (intent: string) => Ui5NavigationShellHash
}
export const ui5NavigationServiceKey: InjectionKey<Ui5NavigationService | null> = Symbol('ui5NavigationService')

// The semantic object annotations are read by @ui5-vue/odata, which owns their types.
export type { Ui5SemanticObjectMappings, Ui5SemanticObjectUnavailableActions } from '@ui5-vue/odata/navigationAnnotations'
/** The semantic attributes per semantic object name; the empty name holds all attributes unmapped. */
export type Ui5SemanticAttributesOfSemanticObjects = Record<string, Record<string, unknown>>

export interface Ui5NavigationTargets {
  mainNavigation?: Ui5LinkData
  ownNavigation?: Ui5LinkData
  availableActions: Ui5LinkData[]
}

export interface Ui5RetrieveNavigationTargetsOptions {
  service: Ui5NavigationService | null | undefined
  semanticObject: string
  additionalSemanticObjects?: readonly string[]
  appStateKey?: string
  semanticAttributes?: Ui5SemanticAttributesOfSemanticObjects | null
  /** The text of the main navigation link when no link of the primary intent exists. */
  mainNavigationId?: string
  unavailableActions?: Ui5SemanticObjectUnavailableActions | null
}

function shellHashKey(shellHash: Ui5NavigationShellHash) {
  return shellHash.semanticObject && shellHash.action ? `${shellHash.semanticObject}-${shellHash.action}` : undefined
}

/**
 * sap.ui.comp.navpopover.Util.retrieveNavigationTargets: reads the links of the semantic objects, skips the current
 * application (ownNavigation) and unavailable actions, puts the primary intent into mainNavigation and the rest into
 * availableActions.
 */
export async function retrieveUi5NavigationTargets(options: Ui5RetrieveNavigationTargetsOptions): Promise<Ui5NavigationTargets> {
  const targets: Ui5NavigationTargets = { mainNavigation: undefined, ownNavigation: undefined, availableActions: [] }
  const { service } = options
  if (!service)
    return targets
  const semanticObjects = [options.semanticObject, ...(options.additionalSemanticObjects ?? []).filter(name => name !== options.semanticObject)]
  const filters: Ui5NavigationLinkFilter[] = semanticObjects.map(semanticObject => ({
    semanticObject,
    params: options.semanticAttributes?.[semanticObject],
    appStateKey: options.appStateKey,
    sortResultsBy: 'text',
  }))
  const links = await service.getLinks(filters)
  if (!links?.length)
    return targets
  const primaryIntent = await service.getPrimaryIntent(options.semanticObject, filters[0])
  const primaryShellHash = primaryIntent ? service.parseShellHash(primaryIntent.intent) : null
  let currentHash = await service.getHref()
  if (currentHash?.includes('?'))
    currentHash = currentHash.split('?')[0]!
  if (currentHash) {
    // BCP 1770315035: the end-point '?' of the action avoids matching "#SalesOrder-manage" in "#SalesOrder-manageFulfillment".
    currentHash += '?'
  }
  const isUnavailable = (semanticObject: string | undefined, action: string | undefined) => Boolean(semanticObject && action && options.unavailableActions?.[semanticObject]?.includes(action))
  const isSuperior = (link: Ui5NavigationLink) => Boolean(link.tags?.includes('superiorAction'))
  for (const link of links[0] ?? []) {
    const shellHash = service.parseShellHash(link.intent)
    const isCurrentApp = Boolean(currentHash) && link.intent.startsWith(currentHash)
    if (!isCurrentApp && isUnavailable(shellHash.semanticObject, shellHash.action))
      continue
    const linkData = new Ui5LinkData({ key: shellHashKey(shellHash), href: link.intent, visible: true, isSuperiorAction: isSuperior(link) })
    linkData.setText(link.text)
    if (isCurrentApp) {
      // The current application is not listed; the navigation to it is the own navigation.
      targets.ownNavigation = linkData
      continue
    }
    if (primaryShellHash?.action && shellHash.action && shellHash.action === primaryShellHash.action) {
      // The primary intent (the fact sheet) belongs to the main link section, not to the related apps.
      if (!linkData.getText())
        linkData.setText(ui5NavigationPopoverMessage('POPOVER_FACTSHEET'))
      targets.mainNavigation = linkData
    }
    else {
      targets.availableActions.push(linkData)
    }
  }
  // The main navigation could not be resolved: only the link text is the main navigation.
  if (!targets.mainNavigation && typeof options.mainNavigationId === 'string')
    targets.mainNavigation = new Ui5LinkData({ visible: true, text: options.mainNavigationId })
  // The links of the additional semantic objects are available actions.
  for (const link of links.slice(1).flat()) {
    const shellHash = service.parseShellHash(link.intent)
    if (isUnavailable(shellHash.semanticObject, shellHash.action))
      continue
    targets.availableActions.push(new Ui5LinkData({ key: shellHashKey(shellHash), href: link.intent, visible: true, isSuperiorAction: isSuperior(link), text: link.text }))
  }
  return targets
}

/** sap.ui.comp.navpopover.Util.navigate: inside the launchpad with the navigation service, otherwise a normal navigation. */
export async function navigateUi5Href(href: string, service: Ui5NavigationService | null | undefined) {
  if (href.startsWith('#') && service) {
    await service.navigate({ target: { shellHash: href.slice(1) } })
    return
  }
  window.location.href = href
}

// ---------------------------------------------------------------------------------------------------------------------
// Semantic attributes (NavigationPopoverHandler#_calculateSemanticAttributes / #_getMappingRules)
// ---------------------------------------------------------------------------------------------------------------------

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object')
    return false
  const prototype = Object.getPrototypeOf(value) as unknown
  return prototype === null || prototype === Object.prototype
}

export interface Ui5SemanticAttributeOptions {
  semanticObject: string
  additionalSemanticObjects?: readonly string[]
  fieldName?: string
  mapFieldToSemanticObject: boolean
  /** The context object (the binding context's data) the attributes are taken from. */
  context: Record<string, unknown> | null | undefined
  /** The Common.v1.SemanticObjectMapping annotation of the field; takes priority over mapFieldToSemanticObject. */
  semanticObjectMappings?: Ui5SemanticObjectMappings | null
  /** SemanticObjectController#getFieldSemanticObjectMap: the semantic object of every field. */
  fieldSemanticObjectMap?: Record<string, string> | null
}

/** NavigationPopoverHandler#_getMappingRules: local property name → semantic attribute name. */
export function getUi5SemanticMappingRules(semanticObject: string, options: Ui5SemanticAttributeOptions): Record<string, string> {
  const rules: Record<string, string> = {}
  // Priority: 1. the SemanticObjectMapping annotation 2. mapFieldToSemanticObject.
  if (options.semanticObjectMappings) {
    for (const [attribute, mapped] of Object.entries(options.semanticObjectMappings[semanticObject] ?? {})) {
      if (typeof mapped === 'string')
        rules[attribute] = mapped
    }
  }
  else if (options.mapFieldToSemanticObject) {
    for (const [attribute, mapped] of Object.entries(options.fieldSemanticObjectMap ?? {}))
      rules[attribute] = mapped
    // The own field maps to the semantic object; the semantic object property wins over a different SemanticObject annotation.
    if (options.fieldName && options.semanticObject)
      rules[options.fieldName] = options.semanticObject
  }
  for (const attribute of Object.keys(options.context ?? {})) {
    if (!(attribute in rules))
      rules[attribute] = attribute
  }
  return rules
}

/**
 * NavigationPopoverHandler#_calculateSemanticAttributes: the context object's attributes per semantic object without
 * undefined / null values and plain objects, renamed by the mapping rules. A clash takes the value of the current field.
 */
export function calculateUi5SemanticAttributes(options: Ui5SemanticAttributeOptions): Ui5SemanticAttributesOfSemanticObjects {
  const context = options.context ?? {}
  const results: Ui5SemanticAttributesOfSemanticObjects = {}
  for (const semanticObject of ['', options.semanticObject, ...(options.additionalSemanticObjects ?? [])]) {
    const attributes: Record<string, unknown> = {}
    results[semanticObject] = attributes
    const rules = getUi5SemanticMappingRules(semanticObject, options)
    for (const [name, value] of Object.entries(context)) {
      if (value === undefined || value === null || isPlainObject(value))
        continue
      const mapped = rules[name] ?? name
      let attributeValue: unknown = value
      // More than one attribute maps to the same name: take the value of the current field.
      if (attributes[mapped] && options.fieldName && context[options.fieldName] && mapped === rules[options.fieldName])
        attributeValue = context[options.fieldName]
      attributes[mapped] = attributeValue
    }
  }
  return results
}

// ---------------------------------------------------------------------------------------------------------------------
// Available actions (NavigationPopoverHandler#_updateVisibilityOfAvailableActions / #_getEnableAvailableActionsPersonalization)
// ---------------------------------------------------------------------------------------------------------------------

/** Util.getStorableAvailableActions: the actions with a key (only they can be personalized). */
export function getUi5StorableAvailableActions<T extends { key?: string | undefined }>(actions: readonly T[] | null | undefined): T[] {
  return (actions ?? []).filter(action => Boolean(action) && action.key !== undefined)
}

export function ui5PersonalizationEnabled(actions: readonly Ui5LinkDataJson[], handlerEnabled: boolean, controllerEnabled: Record<string, boolean> | null | undefined, fieldName: string | undefined) {
  // No text is shown without valid (keyed) actions.
  if (!getUi5StorableAvailableActions(actions).length)
    return false
  const override = fieldName ? controllerEnabled?.[fieldName] : undefined
  return override !== undefined ? override : handlerEnabled
}

/**
 * The initial visibility of the actions: more than ten links, or a superior action, show only the superior links
 * ("Related Apps"); links without a key are always shown; when nothing is visible the first three are shown.
 */
export function updateUi5ActionVisibility(actions: Ui5LinkDataJson[], personalizationEnabled: boolean): Ui5LinkDataJson[] {
  if (!personalizationEnabled)
    return actions
  const valid = getUi5StorableAvailableActions(actions)
  const hasSuperiorAction = valid.some(action => Boolean(action.isSuperiorAction))
  for (const action of valid) {
    if (actions.length > 10)
      action.visible = false
    if (hasSuperiorAction)
      action.visible = false
    if (action.isSuperiorAction)
      action.visible = true
  }
  if (actions.every(action => !action.visible)) {
    for (const action of actions.slice(0, 3))
      action.visible = true
  }
  return actions
}

/** The stable id of the popover of a handler: the semantic objects sorted alphabetically and joined by "--". */
export function ui5NavigationPopoverStableId(semanticObject: string, additionalSemanticObjects: readonly string[]) {
  const names = [semanticObject, ...additionalSemanticObjects]
  names.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  return `sapuicompnavpopoverNavigationPopover---${names.join('--')}`
}

// ---------------------------------------------------------------------------------------------------------------------
// Handler events (sap.ui.comp.navpopover.NavigationPopoverHandler / SemanticObjectController)
// ---------------------------------------------------------------------------------------------------------------------

export interface Ui5NavigationPopoverBeforePopoverOpensEvent {
  originalId: string | undefined
  semanticObject: string
  /** @deprecated Since 1.42.0, use semanticAttributesOfSemanticObjects. */
  semanticAttributes: Record<string, unknown> | null
  semanticAttributesOfSemanticObjects: Ui5SemanticAttributesOfSemanticObjects | null
  setSemanticAttributes: (semanticAttributes: Record<string, unknown>, semanticObject?: string) => void
  setAppStateKey: (appStateKey: string) => void
  /** Triggers the retrieval of the navigation targets and opens the popover; has to be called when the event is handled. */
  open: () => void
}

export interface Ui5NavigationPopoverNavigationTargetsObtainedEvent {
  originalId: string | undefined
  semanticObject: string
  semanticAttributes: Record<string, unknown> | undefined
  mainNavigation: Ui5LinkData | undefined
  actions: Ui5LinkData[]
  ownNavigation: Ui5LinkData | undefined
  popoverForms: VNodeChild[]
  /**
   * Shows the popover. `show(mainNavigation, actions, extraContent)` or
   * `show(mainNavigationId, mainNavigation, actions, extraContent)`: null removes, undefined keeps the old value.
   */
  show: (...args: Ui5NavigationPopoverShowArguments) => void
}
export type Ui5NavigationPopoverShowArguments = []
  | [mainNavigation?: Ui5LinkData | null, actions?: Ui5LinkData[], extraContent?: VNodeChild | null]
  | [mainNavigationId: string | undefined, mainNavigation?: Ui5LinkData | null, actions?: Ui5LinkData[], extraContent?: VNodeChild | null]

/** The result of the navigation target determination that the popover shows. */
export interface Ui5NavigationPopoverResult {
  mainNavigationId: string | undefined
  mainNavigation: Ui5LinkData | undefined
  availableActions: Ui5LinkData[]
  extraContent: VNodeChild | undefined
}

export interface Ui5NavigationPopoverNavigationTargetsObtainedCallbackParameter {
  mainNavigation: Ui5LinkData | undefined
  actions: Ui5LinkData[]
  ownNavigation: Ui5LinkData | undefined
  popoverForms: VNodeChild[]
  semanticObject: string
  semanticAttributes: Record<string, unknown> | undefined
  originalId: string | undefined
  mainNavigationId: string | undefined
  extraContent: VNodeChild | undefined
}
export type Ui5NavigationTargetsObtainedCallback = (navigationTargets: Ui5NavigationPopoverNavigationTargetsObtainedCallbackParameter) => Promise<Partial<Ui5NavigationPopoverNavigationTargetsObtainedCallbackParameter> | undefined>

export interface Ui5NavigationInfo {
  text: string | null
  href: string | null
  originalId: string | undefined
  semanticObject: string
  semanticAttributes: Record<string, unknown> | undefined
}
export type Ui5BeforeNavigationCallback = (navigationInfo: Ui5NavigationInfo) => Promise<boolean>

export interface Ui5NavigationPopoverInnerNavigateEvent extends Ui5NavigationInfo {
  internalHref: string | null
}

/** NavigationPopoverHandler#_fireNavigationTargetsObtained applying the results of the callback or the show function. */
export function applyUi5NavigationTargetsResult(result: Ui5NavigationPopoverResult, toApply: Partial<{ mainNavigationId: string | null, mainNavigation: Ui5LinkData | null, actions: Ui5LinkData[], availableActions: Ui5LinkData[], extraContent: VNodeChild | null }>): Ui5NavigationPopoverResult {
  // An empty string is allowed as main navigation id.
  if (toApply.mainNavigationId !== undefined && toApply.mainNavigationId !== null)
    result.mainNavigationId = toApply.mainNavigationId
  if (toApply.mainNavigation !== undefined)
    result.mainNavigation = toApply.mainNavigation ?? undefined
  const actions = toApply.actions ?? toApply.availableActions
  if (actions) {
    for (const action of actions) {
      // A link without key is always shown: it cannot be stored as a personalization change.
      if (action.getKey() === undefined)
        action.setVisible(true)
    }
    result.availableActions = actions
  }
  if (toApply.extraContent)
    result.extraContent = toApply.extraContent
  return result
}

/** The `show` function arguments of the navigationTargetsObtained event (3 or 4 parameters). */
export function parseUi5NavigationPopoverShowArguments(args: Ui5NavigationPopoverShowArguments) {
  let [first, second, third, fourth] = args as unknown[]
  // Backward compatibility: the 3 parameter signature is [mainNavigation, actions, extraContent].
  if (args.length > 0 && !(typeof first === 'string' || second instanceof Ui5LinkData || Array.isArray(third)) && fourth === undefined) {
    fourth = third
    third = second
    second = first
    first = undefined
  }
  return {
    mainNavigationId: first as string | undefined,
    mainNavigation: second as Ui5LinkData | null | undefined,
    actions: third as Ui5LinkData[] | undefined,
    extraContent: fourth as VNodeChild | null | undefined,
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// SemanticObjectController
// ---------------------------------------------------------------------------------------------------------------------

export interface Ui5SemanticObjectControllerProps {
  id?: string
  /** Comma-separated list of fields that must not be displayed as links. */
  ignoredFields?: string | null
  /** Maps the fields to the related semantic objects. */
  fieldSemanticObjectMap?: Record<string, string> | null
  entitySet?: string | null
  /** The navigation property pointing to the entity type with the Communication.v1.Contact annotation per field. */
  contactAnnotationPaths?: Record<string, string> | null
  /** Determines per field whether the personalization link is shown. */
  enableAvailableActionsPersonalization?: Record<string, boolean> | null
  mapFieldToSemanticObject?: boolean
  /** Fields whose link is rendered even without navigation targets. */
  forceLinkRendering?: Record<string, boolean | string> | null
  beforeNavigationCallback?: Ui5BeforeNavigationCallback | null
  replaceSmartLinkNavigationTargetsObtained?: boolean
  navigationTargetsObtainedCallback?: Ui5NavigationTargetsObtainedCallback | null
  /** The launchpad navigation service; without it the semantic objects and links cannot be read. */
  navigationService?: Ui5NavigationService | null
}

/** The handler side of the controller registration (the events a controller attaches to). */
export interface Ui5SemanticObjectControllerClient {
  getControl: () => string | HTMLElement | null | undefined
  attachBeforePopoverOpens: (listener: (event: Ui5NavigationPopoverBeforePopoverOpensEvent) => void) => void
  detachBeforePopoverOpens: (listener: (event: Ui5NavigationPopoverBeforePopoverOpensEvent) => void) => void
  attachNavigationTargetsObtained: (listener: (event: Ui5NavigationPopoverNavigationTargetsObtainedEvent) => void) => void
  detachNavigationTargetsObtained: (listener: (event: Ui5NavigationPopoverNavigationTargetsObtainedEvent) => void) => void
  attachInnerNavigate: (listener: (event: Ui5NavigationPopoverInnerNavigateEvent) => void) => void
  detachInnerNavigate: (listener: (event: Ui5NavigationPopoverInnerNavigateEvent) => void) => void
  getBeforeNavigationCallback: () => Ui5BeforeNavigationCallback | null | undefined
}

export interface Ui5SemanticObjectControllerPublicApi {
  getId: () => string
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getIgnoredFields: () => string | null | undefined
  getFieldSemanticObjectMap: () => Record<string, string> | null
  getEntitySet: () => string | null | undefined
  getContactAnnotationPaths: () => Record<string, string> | null | undefined
  getEnableAvailableActionsPersonalization: () => Record<string, boolean> | null | undefined
  getMapFieldToSemanticObject: () => boolean | undefined
  getForceLinkRendering: () => Record<string, boolean | string> | null | undefined
  getBeforeNavigationCallback: () => Ui5BeforeNavigationCallback | null | undefined
  getReplaceSmartLinkNavigationTargetsObtained: () => boolean
  getNavigationTargetsObtainedCallback: () => Ui5NavigationTargetsObtainedCallback | null | undefined
  /** Returns whether the given handler has been registered by the controller. */
  isControlRegistered: (control: Ui5SemanticObjectControllerClient | null | undefined) => boolean
  /** Adds the given handler to the controller and registers all relevant events. */
  registerControl: (control: Ui5SemanticObjectControllerClient | null | undefined) => void
  unregisterControl: (control: Ui5SemanticObjectControllerClient | null | undefined) => void
  /** Whether the given semantic object has any navigation link; valid once the semantic objects have been read. */
  hasSemanticObjectLinks: (semanticObject: string) => boolean
  /** The distinct semantic objects of the navigation service (read once). */
  getDistinctSemanticObjects: () => Promise<Record<string, object>>
  /** The actions of the navigation targets per semantic object. */
  getNavigationTargetActions: (semanticObjects: Record<string, object>) => Promise<Record<string, string[]>>
  /** Whether a field is ignored (not displayed as a link). */
  isFieldIgnored: (fieldName: string) => boolean
}
export const ui5SemanticObjectControllerKey: InjectionKey<Ui5SemanticObjectControllerPublicApi | null> = Symbol('ui5SemanticObjectController')

/** The fields of an ignoredFields value ("a, b" → ["a", "b"]). */
export function ui5IgnoredFields(ignoredFields: string | null | undefined) {
  return (ignoredFields ?? '').split(',').map(field => field.trim()).filter(Boolean)
}
