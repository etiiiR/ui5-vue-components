/** Runtime metadata subset used by SAPUI5 ManagedObject reflection. */
export interface Ui5MetadataEntry {
  name: string
  type: string
  defaultValue?: unknown
  group?: string
  since?: string
  deprecatedSince?: string
  deprecated?: boolean
  allowPreventDefault?: boolean
  multiple?: boolean
  singularName?: string
  visibility?: 'public' | 'hidden'
  altTypes?: string[]
  bindable?: boolean
  parameters?: Record<string, Ui5EventParameterMetadataEntry>
}

/** Event parameter metadata; UI5 keys parameters by name, so `name` is optional. */
export interface Ui5EventParameterMetadataEntry extends Omit<Ui5MetadataEntry, 'name' | 'type'> {
  name?: string
  type: string
}

/** Event metadata; UI5 event entries carry no data type, so `type` is optional. */
export interface Ui5EventMetadataEntry extends Omit<Ui5MetadataEntry, 'type'> {
  type?: string
}

export interface Ui5ManagedObjectMetadata {
  getStereotype: () => string | undefined
  getName: () => string
  getInterfaces: () => string[]
  isInstanceOf: (name: string) => boolean
  isA: (name: string | string[]) => boolean
  isAbstract: () => boolean
  isFinal: () => boolean
  isDeprecated: () => boolean
  getParent: () => Ui5ManagedObjectMetadata | undefined
  getLibraryName: () => string
  getProperties: () => Readonly<Record<string, Ui5MetadataEntry>>
  getProperty: (name: string) => Ui5MetadataEntry | undefined
  getAllProperties: () => Readonly<Record<string, Ui5MetadataEntry>>
  getAllPrivateProperties: () => Readonly<Record<string, Ui5MetadataEntry>>
  getManagedProperty: (name?: string) => Ui5MetadataEntry | undefined
  getPropertyDefaults: () => Readonly<Record<string, unknown>>
  getDefaultPropertyName: () => string | undefined
  getDefaultProperty: () => Ui5MetadataEntry | undefined
  hasProperty: (name: string) => boolean
  getAggregations: () => Readonly<Record<string, Ui5MetadataEntry>>
  getAggregation: (name: string) => Ui5MetadataEntry | undefined
  getAllAggregations: () => Readonly<Record<string, Ui5MetadataEntry>>
  getAllPrivateAggregations: () => Readonly<Record<string, Ui5MetadataEntry>>
  getManagedAggregation: (name?: string) => Ui5MetadataEntry | undefined
  getDefaultAggregationName: () => string | undefined
  getDefaultAggregation: () => Ui5MetadataEntry | undefined
  getPropertyLikeSetting: (name: string) => Ui5MetadataEntry | undefined
  hasAggregation: (name: string) => boolean
  getAssociations: () => Readonly<Record<string, Ui5MetadataEntry>>
  getAssociation: (name: string) => Ui5MetadataEntry | undefined
  getAllAssociations: () => Readonly<Record<string, Ui5MetadataEntry>>
  getAllPrivateAssociations: () => Readonly<Record<string, Ui5MetadataEntry>>
  getManagedAssociation: (name: string) => Ui5MetadataEntry | undefined
  hasAssociation: (name: string) => boolean
  getEvents: () => Readonly<Record<string, Ui5EventMetadataEntry>>
  getEvent: (name: string) => Ui5EventMetadataEntry | undefined
  getAllEvents: () => Readonly<Record<string, Ui5EventMetadataEntry>>
  hasEvent: (name: string) => boolean
  hasSpecialSetting: (name: string) => boolean
  getJSONKeys: () => Readonly<Record<string, Ui5MetadataEntry | Ui5EventMetadataEntry>>
  getAllSettings: () => Readonly<Record<string, Ui5MetadataEntry | Ui5EventMetadataEntry>>
  getAllSpecialSettings: () => Readonly<Record<string, Ui5MetadataEntry>>
  removeUnknownSettings: <T extends Record<string, unknown> | null | undefined>(settings: T) => T extends Record<string, unknown> ? Partial<T> : T
  getPublicMethods: () => string[]
  getAllPublicMethods: () => string[]
}

// UI5 ManagedObjectMetadata guessSingularName: children -> child, ies -> y, ves -> f, (o|s|ch|sh|x)es -> -es, s -> -s.
const pluralRules: ReadonlyArray<[RegExp, (name: string) => string]> = [
  [/children$/i, name => name.slice(0, -3)],
  [/ies$/i, name => `${name.slice(0, -3)}y`],
  [/ves$/i, name => `${name.slice(0, -3)}f`],
  [/(?:oes|ses|ches|shes|xes)$/i, name => name.slice(0, -2)],
  [/s$/i, name => name.slice(0, -1)],
]

/** Singular name of an aggregation/association, exactly like UI5 derives it when none is declared. */
export function getUi5SingularName(entry: { name: string, singularName?: string }) {
  if (entry.singularName)
    return entry.singularName
  const rule = pluralRules.find(([pattern]) => pattern.test(entry.name))
  return rule ? rule[1](entry.name) : entry.name
}

function frozenEntries<T extends object = Ui5MetadataEntry>(entries: Record<string, T>) {
  return Object.freeze(Object.fromEntries(Object.entries(entries).map(([key, entry]) => [key, Object.freeze(entry)]))) as Readonly<Record<string, T>>
}

function getManagedPropertyDefault(property: Ui5MetadataEntry) {
  if (property.defaultValue !== null)
    return property.defaultValue

  // OpenUI5 resolves an explicit null metadata default through the property's
  // DataType default (for example, string and CSSSize both default to "").
  switch (property.type) {
    case 'string':
    case 'sap.ui.core.CSSSize':
    case 'sap.ui.core.ID':
    case 'sap.ui.core.URI':
    case 'sap.ui.core.CSSColor':
    case 'sap.ui.core.CSSSizeShortHand':
    case 'sap.ui.core.AbsoluteCSSSize':
    case 'sap.ui.core.Percentage':
    case 'sap.ui.core.Collision':
    case 'sap.ui.core.Dock':
    case 'sap.ui.core.CSSGridTrack':
    case 'sap.ui.core.CSSGridLine':
    case 'sap.ui.core.CSSGridGapShortHand':
      return ''
    case 'boolean':
      return false
    case 'int':
    case 'float':
      return 0
    case 'string[]':
      return []
    default:
      return null
  }
}

function entriesByVisibility(entries: Record<string, Ui5MetadataEntry>, visibility: 'public' | 'hidden') {
  return Object.fromEntries(Object.entries(entries).filter(([, entry]) => visibility === 'hidden' ? entry.visibility === 'hidden' : entry.visibility !== 'hidden'))
}

function generatedSettingMethods(
  properties: Record<string, Ui5MetadataEntry>,
  aggregations: Record<string, Ui5MetadataEntry>,
  associations: Record<string, Ui5MetadataEntry>,
  events: Record<string, Ui5EventMetadataEntry>,
) {
  const names: string[] = []
  const suffix = (name: string) => name[0]!.toUpperCase() + name.slice(1)
  for (const [name, property] of Object.entries(properties)) {
    if (property.visibility === 'hidden')
      continue
    names.push(`get${suffix(name)}`, `set${suffix(name)}`)
    if (property.bindable)
      names.push(`bind${suffix(name)}`, `unbind${suffix(name)}`)
  }
  for (const [name, aggregation] of Object.entries(aggregations)) {
    if (aggregation.visibility === 'hidden')
      continue
    names.push(`get${suffix(name)}`, `destroy${suffix(name)}`)
    if (aggregation.multiple) {
      const singular = suffix(getUi5SingularName({ ...aggregation, name }))
      names.push(`add${singular}`, `insert${singular}`, `remove${singular}`, `removeAll${suffix(name)}`, `indexOf${singular}`)
    }
    else {
      names.push(`set${suffix(name)}`)
    }
    if (aggregation.bindable)
      names.push(`bind${suffix(name)}`, `unbind${suffix(name)}`)
  }
  for (const [name, association] of Object.entries(associations)) {
    if (association.visibility === 'hidden')
      continue
    names.push(`get${suffix(name)}`)
    if (association.multiple) {
      const singular = suffix(getUi5SingularName({ ...association, name }))
      names.push(`add${singular}`, `remove${singular}`, `removeAll${suffix(name)}`)
    }
    else {
      names.push(`set${suffix(name)}`)
    }
  }
  for (const name of Object.keys(events))
    names.push(`attach${suffix(name)}`, `detach${suffix(name)}`, `fire${suffix(name)}`)
  return names
}

export function createMetadata(
  name: string,
  libraryName: string,
  parent: Ui5ManagedObjectMetadata | undefined,
  properties: Record<string, Ui5MetadataEntry> = {},
  aggregations: Record<string, Ui5MetadataEntry> = {},
  associations: Record<string, Ui5MetadataEntry> = {},
  events: Record<string, Ui5EventMetadataEntry> = {},
  specialSettings: Record<string, Ui5MetadataEntry> = {},
  declaredMethods: string[] = [],
  classOptions: { stereotype?: string, interfaces?: string[], abstract?: boolean, final?: boolean, deprecated?: boolean, since?: string, deprecatedSince?: string, defaultPropertyName?: string, defaultAggregationName?: string } = {},
): Ui5ManagedObjectMetadata {
  const ownProperties = frozenEntries(entriesByVisibility(properties, 'public'))
  const ownPrivateProperties = frozenEntries(entriesByVisibility(properties, 'hidden'))
  const ownAggregations = frozenEntries(entriesByVisibility(aggregations, 'public'))
  const ownPrivateAggregations = frozenEntries(entriesByVisibility(aggregations, 'hidden'))
  const ownAssociations = frozenEntries(entriesByVisibility(associations, 'public'))
  const ownPrivateAssociations = frozenEntries(entriesByVisibility(associations, 'hidden'))
  const ownEvents = frozenEntries<Ui5EventMetadataEntry>(events)
  const allProperties = Object.freeze({ ...parent?.getAllProperties(), ...ownProperties })
  const allPrivateProperties = Object.freeze({ ...parent?.getAllPrivateProperties(), ...ownPrivateProperties })
  const propertyDefaults = Object.freeze({
    ...parent?.getPropertyDefaults(),
    ...Object.fromEntries(Object.entries(ownProperties).map(([key, entry]) => [key, getManagedPropertyDefault(entry)])),
    ...Object.fromEntries(Object.entries(ownPrivateProperties).map(([key, entry]) => [key, getManagedPropertyDefault(entry)])),
  })
  const allAggregations = Object.freeze({ ...parent?.getAllAggregations(), ...ownAggregations })
  const allPrivateAggregations = Object.freeze({ ...parent?.getAllPrivateAggregations(), ...ownPrivateAggregations })
  const allAssociations = Object.freeze({ ...parent?.getAllAssociations(), ...ownAssociations })
  const allPrivateAssociations = Object.freeze({ ...parent?.getAllPrivateAssociations(), ...ownPrivateAssociations })
  const allEvents = Object.freeze({ ...parent?.getAllEvents(), ...ownEvents })
  const allSettings = Object.freeze({ ...parent?.getAllSettings(), ...allProperties, ...allAggregations, ...allAssociations, ...allEvents, ...specialSettings })
  const allSpecialSettings = Object.freeze({ ...parent?.getAllSpecialSettings(), ...specialSettings })
  const interfaces = Object.freeze([...(classOptions.interfaces ?? [])])
  const defaultPropertyName = classOptions.defaultPropertyName ?? parent?.getDefaultPropertyName()
  const defaultAggregationName = classOptions.defaultAggregationName ?? parent?.getDefaultAggregationName()
  const isA = (typeName: string): boolean => name === typeName
    || interfaces.includes(typeName)
    || Boolean(parent?.isA(typeName))
  const localMethods = [...declaredMethods, ...generatedSettingMethods(ownProperties, ownAggregations, ownAssociations, ownEvents)]
  const inheritedMethods = parent?.getAllPublicMethods() ?? []
  return {
    getStereotype: () => classOptions.stereotype ?? parent?.getStereotype() ?? 'object',
    getName: () => name,
    getInterfaces: () => [...interfaces].sort(),
    isInstanceOf: interfaceName => interfaces.includes(interfaceName) || Boolean(parent?.isInstanceOf(interfaceName)),
    isA: typeName => Array.isArray(typeName) ? typeName.some(isA) : isA(typeName),
    isAbstract: () => classOptions.abstract ?? false,
    isFinal: () => classOptions.final ?? false,
    isDeprecated: () => classOptions.deprecated ?? false,
    getParent: () => parent,
    getLibraryName: () => libraryName,
    getProperties: () => ownProperties,
    getProperty: propertyName => allProperties[propertyName],
    getAllProperties: () => allProperties,
    getAllPrivateProperties: () => allPrivateProperties,
    getManagedProperty: (propertyName) => {
      const property = propertyName || defaultPropertyName || ''
      return allProperties[property] ?? allPrivateProperties[property]
    },
    getPropertyDefaults: () => propertyDefaults,
    getDefaultPropertyName: () => defaultPropertyName,
    getDefaultProperty: () => defaultPropertyName ? allProperties[defaultPropertyName] : undefined,
    hasProperty: propertyName => Object.hasOwn(allProperties, propertyName),
    getAggregations: () => ownAggregations,
    getAggregation: aggregationName => allAggregations[aggregationName],
    getAllAggregations: () => allAggregations,
    getAllPrivateAggregations: () => allPrivateAggregations,
    getManagedAggregation: (aggregationName) => {
      const aggregation = aggregationName || defaultAggregationName || ''
      return allAggregations[aggregation] ?? allPrivateAggregations[aggregation]
    },
    getDefaultAggregationName: () => defaultAggregationName,
    getDefaultAggregation: () => defaultAggregationName ? allAggregations[defaultAggregationName] : undefined,
    getPropertyLikeSetting: settingName => allProperties[settingName] ?? (allAggregations[settingName]?.altTypes?.length ? allAggregations[settingName] : undefined),
    hasAggregation: aggregationName => Object.hasOwn(allAggregations, aggregationName),
    getAssociations: () => ownAssociations,
    getAssociation: associationName => allAssociations[associationName],
    getAllAssociations: () => allAssociations,
    getAllPrivateAssociations: () => allPrivateAssociations,
    getManagedAssociation: associationName => allAssociations[associationName] ?? allPrivateAssociations[associationName],
    hasAssociation: associationName => Object.hasOwn(allAssociations, associationName),
    getEvents: () => ownEvents,
    getEvent: eventName => allEvents[eventName],
    getAllEvents: () => allEvents,
    hasEvent: eventName => Object.hasOwn(allEvents, eventName),
    hasSpecialSetting: settingName => Object.hasOwn(allSpecialSettings, settingName),
    getJSONKeys: () => allSettings,
    getAllSettings: () => allSettings,
    getAllSpecialSettings: () => allSpecialSettings,
    removeUnknownSettings: ((settings: Record<string, unknown> | null | undefined) => {
      if (settings == null)
        return settings
      return Object.fromEntries(Object.entries(settings).filter(([key]) => Object.hasOwn(allSettings, key)))
    }) as Ui5ManagedObjectMetadata['removeUnknownSettings'],
    getPublicMethods: () => [...new Set(localMethods)].sort(),
    getAllPublicMethods: () => [...new Set([...inheritedMethods, ...localMethods])].sort(),
  }
}

const baseObjectMetadata = createMetadata(
  'sap.ui.base.Object',
  'sap.ui.core',
  undefined,
  {},
  {},
  {},
  {},
  {},
  ['destroy', 'getInterface', 'isA'],
)

const eventProviderMetadata = createMetadata(
  'sap.ui.base.EventProvider',
  'sap.ui.core',
  baseObjectMetadata,
  {},
  {},
  {},
  {},
  {},
  ['attachEvent', 'attachEventOnce', 'detachEvent', 'fireEvent', 'toString', 'destroy'],
)

const validationEventParameters = {
  element: { name: 'element', type: 'sap.ui.base.ManagedObject' },
  property: { name: 'property', type: 'string' },
  type: { name: 'type', type: 'sap.ui.model.Type' },
  newValue: { name: 'newValue', type: 'any' },
  oldValue: { name: 'oldValue', type: 'any' },
}
const validationFailureParameters = { ...validationEventParameters, message: { name: 'message', type: 'string' } }

const managedObjectMetadata = createMetadata(
  'sap.ui.base.ManagedObject',
  'sap.ui.core',
  eventProviderMetadata,
  {},
  {},
  {},
  {
    validationSuccess: { name: 'validationSuccess', type: 'sap.ui.base.ManagedObject.ValidationSuccessEvent', parameters: validationEventParameters },
    validationError: { name: 'validationError', type: 'sap.ui.base.ManagedObject.ValidationErrorEvent', parameters: validationFailureParameters },
    parseError: { name: 'parseError', type: 'sap.ui.base.ManagedObject.ParseErrorEvent', parameters: validationFailureParameters },
    formatError: { name: 'formatError', type: 'sap.ui.base.ManagedObject.FormatErrorEvent', parameters: validationEventParameters },
    modelContextChange: { name: 'modelContextChange', type: 'sap.ui.base.ManagedObject.ModelContextChangeEvent' },
  },
  {},
  [
    'applySettings',
    'toString',
    'getId',
    'getMetadata',
    'getOriginInfo',
    'getParent',
    'destroy',
    'bindObject',
    'unbindObject',
    'bindContext',
    'unbindContext',
    'bindProperty',
    'unbindProperty',
    'bindAggregation',
    'unbindAggregation',
    'isBound',
    'updateBindings',
    'refreshDataState',
    'getObjectBinding',
    'getBinding',
    'getBindingInfo',
    'getBindingPath',
    'setBindingContext',
    'getBindingContext',
    'setModel',
    'getModel',
    'getOwnModels',
    'hasModel',
    'clone',
    'applySettings',
    'getOriginInfo',
    'bindContext',
    'unbindContext',
    'getInterface',
    'findAggregatedObjects',
    'isDestroyed',
    'resetProperty',
    'isPropertyInitial',
    'setAssociation',
    'getAssociation',
    'addAssociation',
    'removeAssociation',
    'removeAllAssociation',
    'setAggregation',
    'getAggregation',
    'indexOfAggregation',
    'insertAggregation',
    'addAggregation',
    'removeAggregation',
    'removeAllAggregation',
    'destroyAggregation',
    'setParent',
    'getEventingParent',
    'hasListeners',
  ],
  { abstract: true },
)

export const ui5ElementMetadata = createMetadata(
  'sap.ui.core.Element',
  'sap.ui.core',
  managedObjectMetadata,
  {},
  {
    tooltip: { name: 'tooltip', type: 'sap.ui.core.TooltipBase', multiple: false, altTypes: ['string'] },
    customData: { name: 'customData', type: 'sap.ui.core.CustomData', multiple: true, singularName: 'customData' },
    layoutData: { name: 'layoutData', type: 'sap.ui.core.LayoutData', multiple: false },
    dependents: { name: 'dependents', type: 'sap.ui.base.ManagedObject', multiple: true, singularName: 'dependent', since: '1.19' },
    dragDropConfig: { name: 'dragDropConfig', type: 'sap.ui.core.dnd.DragDropBase', multiple: true, singularName: 'dragDropConfig', since: '1.56' },
  },
  { fieldHelpDisplay: { name: 'fieldHelpDisplay', type: 'sap.ui.core.Element', multiple: false } },
  {},
  { id: { name: 'id', type: 'sap.ui.core.ID' }, models: { name: 'models', type: 'object' }, bindingContexts: { name: 'bindingContexts', type: 'object' } },
  [
    'getInterface',
    'toString',
    'prop',
    'destroy',
    'addEventDelegate',
    'removeEventDelegate',
    'isFocusable',
    'focus',
    'setTooltip',
    'getTooltip',
    'getTooltip_AsString',
    'getTooltip_Text',
    'destroyTooltip',
    'data',
    'clone',
    'findElements',
    'findAggregatedObjects',
    'getLayoutData',
    'setLayoutData',
    'destroyLayoutData',
    'getDependents',
    'addDependent',
    'insertDependent',
    'removeDependent',
    'removeAllDependents',
    'destroyDependents',
    'getCustomData',
    'addCustomData',
    'insertCustomData',
    'removeCustomData',
    'removeAllCustomData',
    'destroyCustomData',
    'getDragDropConfig',
    'addDragDropConfig',
    'insertDragDropConfig',
    'removeDragDropConfig',
    'removeAllDragDropConfig',
    'destroyDragDropConfig',
    'getFieldHelpDisplay',
    'setFieldHelpDisplay',
    'getFocusDomRef',
    'focus',
    'getUIArea',
    'rerender',
    'bindElement',
    'unbindElement',
    'getElementBinding',
  ],
  { stereotype: 'element', abstract: true },
)

export const ui5ControlMetadata = createMetadata(
  'sap.ui.core.Control',
  'sap.ui.core',
  ui5ElementMetadata,
  {
    blocked: { name: 'blocked', type: 'boolean', defaultValue: false, deprecatedSince: '1.69' },
    busy: { name: 'busy', type: 'boolean', defaultValue: false },
    busyIndicatorDelay: { name: 'busyIndicatorDelay', type: 'int', defaultValue: 1000 },
    busyIndicatorSize: { name: 'busyIndicatorSize', type: 'sap.ui.core.BusyIndicatorSize', defaultValue: 'Medium', since: '1.54' },
    visible: { name: 'visible', type: 'boolean', defaultValue: true, group: 'Appearance' },
    fieldGroupIds: { name: 'fieldGroupIds', type: 'string[]', defaultValue: [], since: '1.31' },
  },
  {},
  {},
  {
    validateFieldGroup: {
      name: 'validateFieldGroup',
      type: 'sap.ui.core.Control.ValidateFieldGroupEvent',
      parameters: { fieldGroupIds: { name: 'fieldGroupIds', type: 'string[]' } },
    },
  },
  {},
  [
    'clone',
    'setModel',
    'getModel',
    'getOwnModels',
    'hasModel',
    'bindProperty',
    'unbindProperty',
    'bindAggregation',
    'unbindAggregation',
    'bindObject',
    'unbindObject',
    'getObjectBinding',
    'getBindingInfo',
    'getBinding',
    'getBindingPath',
    'isBound',
    'setBindingContext',
    'getBindingContext',
    'allowTextSelection',
    'addStyleClass',
    'removeStyleClass',
    'toggleStyleClass',
    'hasStyleClass',
    'attachBrowserEvent',
    'detachBrowserEvent',
    'placeAt',
    'getIdForLabel',
    'getBlocked',
    'getVisible',
    'setVisible',
    'getBusy',
    'setBusy',
    'isBusy',
    'getBusyIndicatorDelay',
    'setBusyIndicatorDelay',
    'getBusyIndicatorSize',
    'setBusyIndicatorSize',
    'getFieldGroupIds',
    'setFieldGroupIds',
    'setBlocked',
    'getControlsByFieldGroupId',
    'checkFieldGroupIds',
    'triggerValidateFieldGroup',
    'getAccessibilityInfo',
    'getControlsByFieldGroup',
  ],
  { stereotype: 'control', abstract: true },
)

export const ui5InputBaseMetadata = createMetadata(
  'sap.m.InputBase',
  'sap.m',
  ui5ControlMetadata,
  {
    value: { name: 'value', type: 'string', defaultValue: null, group: 'Data', bindable: true },
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Dimension' },
    enabled: { name: 'enabled', type: 'boolean', defaultValue: true, group: 'Behavior' },
    valueState: { name: 'valueState', type: 'sap.ui.core.ValueState', defaultValue: 'None', group: 'Appearance' },
    name: { name: 'name', type: 'string', defaultValue: null, group: 'Misc' },
    placeholder: { name: 'placeholder', type: 'string', defaultValue: null, group: 'Misc' },
    editable: { name: 'editable', type: 'boolean', defaultValue: true, group: 'Behavior', since: '1.12.0' },
    valueStateText: { name: 'valueStateText', type: 'string', defaultValue: null, group: 'Misc', since: '1.26.0' },
    showValueStateMessage: { name: 'showValueStateMessage', type: 'boolean', defaultValue: true, group: 'Misc', since: '1.26.0' },
    textAlign: { name: 'textAlign', type: 'sap.ui.core.TextAlign', defaultValue: 'Initial', group: 'Appearance', since: '1.26.0' },
    textDirection: { name: 'textDirection', type: 'sap.ui.core.TextDirection', defaultValue: 'Inherit', group: 'Appearance', since: '1.28.0' },
    required: { name: 'required', type: 'boolean', defaultValue: false, group: 'Misc', since: '1.38.4' },
  },
  {
    formattedValueStateText: { name: 'formattedValueStateText', type: 'sap.m.FormattedText', multiple: false, since: '1.78' },
    _invisibleFormattedValueStateText: { name: '_invisibleFormattedValueStateText', type: 'sap.m.FormattedText', multiple: false, visibility: 'hidden', since: '1.84' },
    _endIcon: { name: '_endIcon', type: 'sap.ui.core.Icon', multiple: true, visibility: 'hidden', since: '1.58' },
    _beginIcon: { name: '_beginIcon', type: 'sap.ui.core.Icon', multiple: true, visibility: 'hidden', since: '1.58' },
  },
  {
    ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaLabelledBy', since: '1.27.0' },
    ariaDescribedBy: { name: 'ariaDescribedBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaDescribedBy', since: '1.90' },
  },
  {
    change: { name: 'change', type: 'sap.m.InputBase.ChangeEvent', parameters: { value: { name: 'value', type: 'string' } } },
  },
  { designtime: { name: 'designtime', type: 'string' } },
  ['setPreferUserInteraction', 'setValue', 'hasLabelableHTMLElement', 'useEnabledPropagator'],
  {
    interfaces: [
      'sap.ui.core.IFormContent',
      'sap.ui.core.ISemanticFormContent',
      'sap.m.IToolbarInteractiveControl',
      'sap.ui.core.ILabelable',
    ],
  },
)

export type Ui5InputBaseMetadata = typeof ui5InputBaseMetadata
