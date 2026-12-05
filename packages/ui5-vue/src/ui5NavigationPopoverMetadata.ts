import { createMetadata, ui5ElementMetadata } from './ui5InputBaseMetadata'
import { ui5ResponsivePopoverMetadata } from './ui5ResponsivePopoverMetadata'

const event = 'sap.ui.base.Event'

/** sap.ui.comp.navpopover.LinkData (extends sap.ui.mdc.link.LinkItem). */
export const ui5LinkDataMetadata = createMetadata(
  'sap.ui.comp.navpopover.LinkData',
  'sap.ui.comp',
  ui5ElementMetadata,
  {
    key: { name: 'key', type: 'string', defaultValue: undefined },
    text: { name: 'text', type: 'string', defaultValue: null },
    description: { name: 'description', type: 'string', defaultValue: undefined },
    href: { name: 'href', type: 'string', defaultValue: null },
    internalHref: { name: 'internalHref', type: 'string', defaultValue: null },
    initiallyVisible: { name: 'initiallyVisible', type: 'boolean', defaultValue: false },
    press: { name: 'press', type: 'object', defaultValue: null },
    target: { name: 'target', type: 'string', defaultValue: null },
    visible: { name: 'visible', type: 'boolean', defaultValue: true, since: '1.44' },
    isSuperiorAction: { name: 'isSuperiorAction', type: 'boolean', since: '1.48' },
    visibleChangedByUser: { name: 'visibleChangedByUser', type: 'boolean', since: '1.58', deprecated: true },
  },
  {},
  {},
  {},
  {},
  ['getJson'],
  { stereotype: 'element', since: '1.28' },
)

/** sap.ui.comp.navpopover.NavigationPopover (extends sap.m.ResponsivePopover, deprecated since 1.121). */
export const ui5NavigationPopoverMetadata = createMetadata(
  'sap.ui.comp.navpopover.NavigationPopover',
  'sap.ui.comp',
  ui5ResponsivePopoverMetadata,
  {
    semanticObjectName: { name: 'semanticObjectName', type: 'string', defaultValue: null, group: 'Misc', since: '1.28', deprecated: true },
    semanticAttributes: { name: 'semanticAttributes', type: 'object', defaultValue: null, group: 'Misc', since: '1.28', deprecated: true },
    appStateKey: { name: 'appStateKey', type: 'string', defaultValue: null, group: 'Misc', since: '1.28', deprecated: true },
    mainNavigationId: { name: 'mainNavigationId', type: 'string', defaultValue: null, group: 'Misc', since: '1.28' },
    availableActionsPersonalizationText: { name: 'availableActionsPersonalizationText', type: 'string', defaultValue: undefined, group: 'Misc', since: '1.44' },
  },
  {
    availableActions: { name: 'availableActions', type: 'sap.ui.comp.navpopover.LinkData', multiple: true, singularName: 'availableAction', since: '1.28' },
    mainNavigation: { name: 'mainNavigation', type: 'sap.ui.comp.navpopover.LinkData', multiple: false, since: '1.28' },
    ownNavigation: { name: 'ownNavigation', type: 'sap.ui.comp.navpopover.LinkData', multiple: false, since: '1.28', deprecated: true },
  },
  {
    source: { name: 'source', type: 'sap.ui.core.Control', multiple: false, since: '1.28' },
    extraContent: { name: 'extraContent', type: 'sap.ui.core.Control', multiple: false, since: '1.28' },
    component: { name: 'component', type: 'sap.ui.core.Element', multiple: false },
  },
  {
    targetsObtained: { name: 'targetsObtained', type: event, parameters: {} },
    navigate: { name: 'navigate', type: event, parameters: { text: { name: 'text', type: 'string' }, href: { name: 'href', type: 'string' } } },
    availableActionsPersonalizationPress: { name: 'availableActionsPersonalizationPress', type: event, parameters: {} },
  },
  {},
  ['show', 'getDirectLink', 'retrieveNavTargets'],
  { stereotype: 'control', deprecated: true, deprecatedSince: '1.121' },
)

const handlerEvents = {
  beforePopoverOpens: { name: 'beforePopoverOpens', type: event, parameters: { semanticObject: { name: 'semanticObject', type: 'string' }, semanticAttributes: { name: 'semanticAttributes', type: 'object' }, semanticAttributesOfSemanticObjects: { name: 'semanticAttributesOfSemanticObjects', type: 'object' }, setSemanticAttributes: { name: 'setSemanticAttributes', type: 'function' }, setAppStateKey: { name: 'setAppStateKey', type: 'function' }, originalId: { name: 'originalId', type: 'string' }, open: { name: 'open', type: 'function' } } },
  navigationTargetsObtained: { name: 'navigationTargetsObtained', type: event, parameters: { mainNavigation: { name: 'mainNavigation', type: 'sap.ui.comp.navpopover.LinkData' }, actions: { name: 'actions', type: 'sap.ui.comp.navpopover.LinkData[]' }, ownNavigation: { name: 'ownNavigation', type: 'sap.ui.comp.navpopover.LinkData' }, popoverForms: { name: 'popoverForms', type: 'sap.ui.layout.form.SimpleForm[]' }, semanticObject: { name: 'semanticObject', type: 'string' }, semanticAttributes: { name: 'semanticAttributes', type: 'object' }, originalId: { name: 'originalId', type: 'string' }, show: { name: 'show', type: 'function' } } },
}
const navigationInfo = { text: { name: 'text', type: 'string' }, href: { name: 'href', type: 'string' }, semanticObject: { name: 'semanticObject', type: 'string' }, semanticAttributes: { name: 'semanticAttributes', type: 'object' }, originalId: { name: 'originalId', type: 'string' } }

/** sap.ui.comp.navpopover.NavigationPopoverHandler (extends sap.ui.base.ManagedObject, deprecated since 1.121). */
export const ui5NavigationPopoverHandlerMetadata = createMetadata(
  'sap.ui.comp.navpopover.NavigationPopoverHandler',
  'sap.ui.comp',
  ui5ElementMetadata,
  {
    semanticObject: { name: 'semanticObject', type: 'string', defaultValue: null, since: '1.36' },
    additionalSemanticObjects: { name: 'additionalSemanticObjects', type: 'string[]', defaultValue: [], since: '1.42' },
    semanticObjectController: { name: 'semanticObjectController', type: 'any', defaultValue: null, since: '1.36' },
    fieldName: { name: 'fieldName', type: 'string', defaultValue: null, since: '1.36' },
    semanticObjectLabel: { name: 'semanticObjectLabel', type: 'string', defaultValue: null, since: '1.36', deprecated: true },
    mapFieldToSemanticObject: { name: 'mapFieldToSemanticObject', type: 'boolean', defaultValue: true, since: '1.36' },
    contactAnnotationPath: { name: 'contactAnnotationPath', type: 'string', defaultValue: undefined, since: '1.40' },
    enableAvailableActionsPersonalization: { name: 'enableAvailableActionsPersonalization', type: 'boolean', defaultValue: true, since: '1.44' },
    beforeNavigationCallback: { name: 'beforeNavigationCallback', type: 'function', since: '1.75' },
    navigationTargetsObtainedCallback: { name: 'navigationTargetsObtainedCallback', type: 'function', since: '1.126' },
  },
  {},
  { control: { name: 'control', type: 'sap.ui.core.Control', multiple: false, since: '1.36' } },
  {
    ...handlerEvents,
    innerNavigate: { name: 'innerNavigate', type: event, parameters: navigationInfo },
  },
  {},
  ['openPopover', 'getSemanticObjectValue'],
  { stereotype: 'element', deprecated: true, deprecatedSince: '1.121' },
)

/** sap.ui.comp.navpopover.SemanticObjectController (extends sap.ui.core.Element). */
export const ui5SemanticObjectControllerMetadata = createMetadata(
  'sap.ui.comp.navpopover.SemanticObjectController',
  'sap.ui.comp',
  ui5ElementMetadata,
  {
    ignoredFields: { name: 'ignoredFields', type: 'string', defaultValue: null, group: 'Misc', since: '1.28' },
    prefetchNavigationTargets: { name: 'prefetchNavigationTargets', type: 'boolean', defaultValue: false, group: 'Misc', since: '1.28', deprecated: true },
    fieldSemanticObjectMap: { name: 'fieldSemanticObjectMap', type: 'object', defaultValue: null, group: 'Misc', since: '1.28' },
    entitySet: { name: 'entitySet', type: 'string', defaultValue: null, group: 'Misc', since: '1.28' },
    contactAnnotationPaths: { name: 'contactAnnotationPaths', type: 'object', defaultValue: null, since: '1.40' },
    enableAvailableActionsPersonalization: { name: 'enableAvailableActionsPersonalization', type: 'object', defaultValue: null, since: '1.44' },
    mapFieldToSemanticObject: { name: 'mapFieldToSemanticObject', type: 'boolean', since: '1.48' },
    forceLinkRendering: { name: 'forceLinkRendering', type: 'object', defaultValue: null, since: '1.58' },
    beforeNavigationCallback: { name: 'beforeNavigationCallback', type: 'function', since: '1.75' },
    replaceSmartLinkNavigationTargetsObtained: { name: 'replaceSmartLinkNavigationTargetsObtained', type: 'boolean', defaultValue: false, since: '1.97' },
    navigationTargetsObtainedCallback: { name: 'navigationTargetsObtainedCallback', type: 'function', since: '1.126' },
  },
  {},
  {},
  {
    ...handlerEvents,
    navigate: { name: 'navigate', type: event, parameters: navigationInfo },
    prefetchDone: { name: 'prefetchDone', type: event, parameters: { semanticObjects: { name: 'semanticObjects', type: 'object' } } },
  },
  {},
  ['isControlRegistered', 'registerControl', 'unregisterControl', 'hasSemanticObjectLinks', 'getFieldSemanticObjectMap', 'getEntitySet'],
  { stereotype: 'element' },
)
