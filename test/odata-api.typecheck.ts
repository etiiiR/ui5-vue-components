import type {
  JsonBindingMode,
  JsonModel,
  JsonPropertyBinding,
  JsonPropertyBindingParameters,
  JsonPropertyType,
  JsonTimeFormatOptions,
  ODataBatchEventRequest,
  ODataBindingMode,
  ODataContext,
  ODataContextBinding,
  ODataContextBindingEvent,
  ODataContextBindingEventHandler,
  ODataContextParameters,
  ODataCreateActivateEvent,
  ODataCreateActivateHandler,
  ODataDraftSession,
  ODataDraftSessionState,
  ODataEntity,
  ODataListBinding,
  ODataListParameters,
  ODataMessage,
  ODataMessageScope,
  ODataMessageSeverity,
  ODataModel,
  ODataModelEvent,
  ODataModelEventHandler,
  ODataModelEventResponse,
  ODataOperationOptions,
  ODataPropertyBinding,
  ODataPropertyBindingParameters,
  ODataPropertyType,
  ODataRequestError,
  ODataSideEffectPathExpression,
  ODataV2AnnotationEvent,
  ODataV2AnnotationLoadResult,
  ODataV2BindingContextParameters,
  ODataV2ChangeBatchGroupDefinition,
  ODataV2ChangeGroupDefinition,
  ODataV2CodeListEntry,
  ODataV2CountMode,
  ODataV2CreateEntryOptions,
  ODataV2CreateEntryResponse,
  ODataV2EdmTypeName,
  ODataV2GetObjectOptions,
  ODataV2InvalidateEntryCheck,
  ODataV2MetaContext,
  ODataV2MetadataEvent,
  ODataV2MetadataEventHandler,
  ODataV2MetadataNode,
  ODataV2MetaModel,
  ODataV2Model,
  ODataV2ModelOptions,
  ODataV2PropertyType,
  ODataV2RequestSideEffectsOptions,
  ODataV2RetryAfterError,
  ODataV2RetryAfterHandler,
  ODataV2ServiceAnnotations,
  ODataV2ServiceMetadata,
  ODataV2TypeConstraints,
  ODataV2TypeFormatOptions,
  ODataV4MetaContext,
  ODataV4MetaModel,
  ODataV4Model,
  ODataV4ModelOptions,
  ODataV4PropertyType,
  ODataV4RetryAfterError,
  ODataV4RetryAfterHandler,
  ODataV4TypeConstraints,
  ODataV4TypeFormatOptions,
  Ui5BindingHandle,
  Ui5BindingInfo,
} from '../packages/ui5-vue/src/index'
import { createJsonTimeType, createODataV2PropertyType, createODataV4PropertyType, ODataMessageScope as ODataMessageScopeValue, ODataV2CountModes, useJsonPropertyBinding, useODataMessages } from '../packages/ui5-vue/src/index'

export function odataV2EdmTypePackageApi(edmType: ODataV2EdmTypeName, formatOptions: ODataV2TypeFormatOptions, constraints: ODataV2TypeConstraints) {
  const type: ODataV2PropertyType = createODataV2PropertyType(edmType, formatOptions, constraints)
  const name: string = type.getName()
  const parsed: unknown = type.parseValue('1,25', 'string')
  return { type, name, parsed }
}

export function odataV4EdmTypePackageApi(formatOptions: ODataV4TypeFormatOptions, constraints: ODataV4TypeConstraints) {
  const type: ODataV4PropertyType = createODataV4PropertyType('Edm.Decimal', formatOptions, constraints)
  const name: string = type.getName()
  const parsed: unknown = type.parseValue('1,25', 'string')
  return { type, name, parsed }
}

export function odataV4MetadataTypeApi(metadata: ODataV4MetaModel, binding: ODataPropertyBinding) {
  const requested: Promise<ODataV4PropertyType> = metadata.requestUI5Type('/Products(42)/Price')
  const loaded: ODataV4PropertyType = metadata.getUI5Type('/Products(42)/Price')
  const ready: Promise<void> = binding.typeReady
  const loading: boolean = binding.typeLoading.value
  const error: Error | undefined = binding.typeError.value
  return { requested, loaded, ready, loading, error }
}

export function odataV2RefreshAfterChangeApi(model: ODataV2Model, options: ODataOperationOptions) {
  model.setRefreshAfterChange(false)
  const enabled: boolean = model.getRefreshAfterChange()
  const operation: ODataOperationOptions = { ...options, refreshAfterChange: true }
  return { enabled, operation }
}

export function odataTypedPropertyBindingApi(model: ODataModel, context: ODataContext, type: ODataPropertyType) {
  const options: ODataPropertyBindingParameters = { mode: 'TwoWay', type, internalType: 'string' }
  const binding = model.bindProperty<number>('Count', context, options)
  const externalValue: unknown | PromiseLike<unknown> = binding.getExternalValue()
  const internalValue: unknown = binding.getInternalValue()
  const currentMode: ODataBindingMode = binding.getBindingMode()
  binding.setType(type, 'string').setFormatter(value => String(value)).setBindingMode('OneWay')
  const write: Promise<boolean> = binding.setExternalValue('5')
  const inputBinding: Ui5BindingInfo = { path: 'Count', mode: 'TwoWay', type, internalType: 'string' }
  const handle: Ui5BindingHandle = binding
  return { externalValue, internalValue, currentMode, write, inputBinding, handle }
}

export function odataContextBindingLifecycleApi(binding: ODataContextBinding) {
  const suspended: boolean = binding.isSuspended()
  binding.suspend().resume()
  return suspended
}

export function odataContextBindingBaseApi(binding: ODataContextBinding, handler: ODataContextBindingEventHandler, event: ODataContextBindingEvent) {
  const path: string = binding.getPath()
  const context = binding.getContext()
  const model: ODataModel = binding.getModel()
  const resolvedPath: string | undefined = binding.getResolvedPath()
  const relative: boolean = binding.isRelative()
  const resolved: boolean = binding.isResolved()
  const initial: boolean = binding.isInitial()
  binding.attachChange(handler).detachChange(handler)
  binding.attachDataRequested(handler).detachDataRequested(handler)
  binding.attachDataReceived(handler).detachDataReceived(handler)
  const source = event.getSource()
  const reason = event.getParameter<string>('reason')
  return { path, context, model, resolvedPath, relative, resolved, initial, source, reason }
}

export function odataModelSizeLimitApi(v2: ODataV2Model, v4: ODataV4Model) {
  v2.setSizeLimit(250)
  v4.setSizeLimit(500)
  v2.updateBindings()
  v4.updateBindings(true)
}

export function odataRequestLifecycleApi(model: ODataModel, listener: ODataModelEventHandler, context: object, event: ODataModelEvent) {
  const data = { source: 'application' }
  model.attachRequestSent(data, listener, context)
  model.attachRequestCompleted(listener)
  model.attachRequestFailed(listener, context)
  model.detachRequestSent(listener, context)
  model.detachRequestCompleted(listener)
  model.detachRequestFailed(listener, context)
  const response: ODataModelEventResponse | undefined = event.getParameter<ODataModelEventResponse>('response')
  const parameters = event.getParameters()
  return { response, parameters, data }
}

export function odataContextMessagesApi<T extends ODataEntity>(model: ODataModel, context: ODataContext<T>) {
  const messages = model.getMessages(context)
  const reactiveMessages = useODataMessages(model, context)
  return { messages, reactiveMessages }
}

export function odataV2BatchRequestLifecycleApi(model: ODataV2Model, listener: ODataModelEventHandler, event: ODataModelEvent) {
  model.attachBatchRequestSent({ source: 'application' }, listener, model)
  model.attachBatchRequestCompleted(listener)
  model.attachBatchRequestFailed(listener)
  model.detachBatchRequestSent(listener, model)
  model.detachBatchRequestCompleted(listener)
  model.detachBatchRequestFailed(listener)
  const requests = event.getParameter<Array<ODataBatchEventRequest | ODataBatchEventRequest[]>>('requests')
  const firstRequest = requests?.[0]
  return { firstRequest }
}

export function odataV2BatchModeApi(model: ODataV2Model, options: ODataV2ModelOptions) {
  model.setUseBatch(false)
  model.setUseBatch(true)
  return { ...options, useBatch: false }
}

export function odataV2DeferredGroupsApi(model: ODataV2Model) {
  const groups: string[] = model.getDeferredGroups()
  model.setDeferredGroups(['changes', 'drafts'])
  const legacyGroups: string[] = model.getDeferredBatchGroups()
  model.setDeferredBatchGroups(['changes'])
  const hasPendingRequests: boolean = model.hasPendingRequests()
  return { groups, legacyGroups, hasPendingRequests }
}

export function odataV2ChangeBatchGroupsApi(model: ODataV2Model, legacy: Record<string, ODataV2ChangeBatchGroupDefinition>) {
  model.setChangeBatchGroups(legacy)
  const current: Record<string, ODataV2ChangeGroupDefinition> = model.getChangeBatchGroups()
  return current
}

export function odataV2KeyApi(model: ODataV2Model, context: ODataContext) {
  const createdKey: string = model.createKey('Products', { ProductID: 42 })
  const contextKey: string | undefined = model.getKey(context)
  const uriKey: string | undefined = model.getKey('https://example.test/odata/Products(42)')
  const canonicalPath: string | undefined = model.resolve('/Products/0/Name', context, true)
  return { createdKey, contextKey, uriKey, canonicalPath }
}

export function odataV2EntityTagApi(model: ODataV2Model, context: ODataContext) {
  const entityTag: string | null = model.getETag({ __metadata: { etag: 'W/"42"' } })
  const contextTag: string | null = model.getETag('Category', context)
  const pathTag: string | null = model.getETag('/Products(42)')
  model.forceEntityUpdate('Products(42)')
  return { entityTag, contextTag, pathTag }
}

export function odataV2ModelHeadersApi(model: ODataV2Model) {
  const headers: Record<string, string> = model.getHeaders()
  model.setHeaders({ 'X-Tenant': 'sales', 'X-Region': 'eu' })
  model.setHeaders(null)
  return { headers }
}

export function odataV2MetadataLifecycleApi(model: ODataV2Model) {
  const failed: boolean = model.isMetadataLoadingFailed()
  const ready: Promise<void> = model.metadataLoaded(true)
  const refreshed: Promise<void> | undefined = model.refreshMetadata()
  return { failed, ready, refreshed }
}

export function odataV2MessageScopeApi(model: ODataV2Model, scope: ODataMessageScope) {
  const current: ODataMessageScope = model.getMessageScope()
  model.setMessageScope(ODataMessageScopeValue.BusinessObject)
  const supported: Promise<boolean> = model.messageScopeSupported()
  model.setMessageScope(scope)
  return { current, supported }
}

export function odataV2ServiceMetadataApi(model: ODataV2Model) {
  const metadata: ODataV2ServiceMetadata | undefined = model.getServiceMetadata()
  const schemas = metadata?.dataServices?.schema
  const entitySets = schemas?.[0]?.entityContainer?.[0]?.entitySet
  return { metadata, schemas, entitySets }
}

export function odataV2MetaModelApi(model: ODataV2Model) {
  const metadata: ODataV2MetaModel = model.getMetaModel()
  const entitySet = metadata.getODataEntitySet('Products')
  const entitySetPath: string | undefined = metadata.getODataEntitySet('Products', true)
  const explicitObject: ODataV2MetadataNode | null = metadata.getODataEntitySet('Products', false)
  const entityType = metadata.getODataEntityType('Example.Product')
  const propertyPath: string | undefined = metadata.getODataProperty(entityType, ['Address', 'Street'], true)
  const context: ODataV2MetaContext | null = metadata.getMetaContext('/Products(42)/Name')
  const parameterContext: ODataV2MetaContext = metadata.getFunctionImportParameterContext('SearchProducts', 'Search')
  const valueLists: Promise<Record<string, unknown>> = metadata.getODataValueLists(parameterContext)
  const currencyCodes: Promise<Record<string, ODataV2CodeListEntry> | null> = metadata.requestCurrencyCodes()
  const unitsOfMeasure: Promise<Record<string, ODataV2CodeListEntry> | null> = metadata.requestUnitsOfMeasure()
  const name = context?.getObject<Record<string, unknown>>()
  const readiness: Promise<void> = metadata.loaded()
  return { entitySet, entitySetPath, explicitObject, propertyPath, context, parameterContext, valueLists, currencyCodes, unitsOfMeasure, name, readiness }
}

export function odataV2AnnotationsApi(model: ODataV2Model, options: ODataV2ModelOptions) {
  const sources: Promise<ODataV2AnnotationLoadResult[]> = model.annotationsLoaded()
  const urlSources: Promise<ODataV2AnnotationLoadResult[]> = model.addAnnotationUrl(['/annotations/common.xml', '/annotations/ui.xml'])
  const xmlSources: Promise<ODataV2AnnotationLoadResult[]> = model.addAnnotationXML('<edmx:Edmx />', true)
  const annotations: ODataV2ServiceAnnotations | null = model.getServiceAnnotations()
  const refreshed: Promise<void> | undefined = model.refreshMetadata()
  model.attachAnnotationsLoaded('listener-data', (event: ODataV2AnnotationEvent, data?: unknown) => {
    const source: ODataV2Model = event.getSource()
    const eventData: unknown = data
    const loadedAnnotations = event.getParameter<ODataV2ServiceAnnotations | null>('annotations')
    void source
    void eventData
    void loadedAnnotations
  })
  model.attachAnnotationsFailed((event) => {
    const message: string | undefined = event.getParameter<string>('message')
    void message
  })
  const metadataHandler: ODataV2MetadataEventHandler = (event: ODataV2MetadataEvent, data?: unknown) => {
    const metadata = event.getParameter('metadata')
    void metadata
    void data
  }
  model.attachMetadataLoaded(metadataHandler)
  model.attachMetadataFailed('metadata-error-data', metadataHandler)
  const configured: ODataV2ModelOptions = {
    ...options,
    annotationURI: ['/annotations/common.xml', '/annotations/ui.xml'],
    loadAnnotationsJoined: false,
    skipMetadataAnnotationParsing: true,
  }
  return { sources, urlSources, xmlSources, annotations, refreshed, configured }
}

export function odataV2PendingChangesApi(model: ODataV2Model) {
  const pending: Record<string, ODataEntity> = model.getPendingChanges()
  return pending
}

export function odataV2CachedEntityApi(model: ODataV2Model, context: ODataContext) {
  const property: string | undefined = model.getProperty<string | undefined>('Name', context)
  const entity: ODataEntity | undefined = model.getData<ODataEntity | undefined>(context.getPath())
  const copied: ODataEntity | undefined = model.getProperty<ODataEntity | undefined>(context.getPath(), undefined, true)
  const checkEntry: ODataV2InvalidateEntryCheck = (key, entry) => key.includes('(') && Boolean(entry.__metadata)
  model.invalidate(checkEntry)
  model.invalidateEntry(context.getPath())
  model.invalidateEntry(context)
  model.invalidateEntityType('Demo.Product')
  return { property, entity, copied }
}

export function odataV2OriginalPropertyApi(model: ODataV2Model, context: ODataContext) {
  const absolute: string | null | undefined = model.getOriginalProperty<string | null | undefined>('/Products(1)/Name')
  const relative: string | null | undefined = model.getOriginalProperty<string | null | undefined>('Name', context)
  return { absolute, relative }
}

export function odataV2GetObjectApi(model: ODataV2Model, context: ODataContext) {
  const parameters: ODataV2GetObjectOptions = { select: 'Name,Items/ID', expand: 'Items' }
  const entity: ODataEntity | undefined = model.getObject(context.getPath(), context, parameters)
  const selected: ODataEntity | undefined = model.getObject(context.getPath(), parameters)
  return { entity, selected }
}

export function odataV2CreateBindingContextApi(model: ODataV2Model, context: ODataContext) {
  const parameters: ODataV2BindingContextParameters = {
    select: 'Name',
    expand: 'ToItems',
    custom: { 'sap-client': '100' },
    groupId: '$direct',
    createPreliminaryContext: true,
  }
  const cached: ODataContext | undefined | null = model.createBindingContext('/Products(1)')
  const loaded: ODataContext | undefined | null = model.createBindingContext('/Products(1)', parameters, (created) => {
    if (created)
      created.getProperty('Name')
  })
  const relative: ODataContext | undefined | null = model.createBindingContext('ToItems', context, parameters, created => created?.getPath(), true)
  const callbackOnly: ODataContext | undefined | null = model.createBindingContext('/Products(2)', created => created?.getObject(), true)
  return { cached, loaded, relative, callbackOnly }
}

export function odataV2RetryAfterApi(model: ODataV2Model) {
  const handler: ODataV2RetryAfterHandler = async (error: ODataV2RetryAfterError) => {
    const retryAt: Date = error.retryAfter
    return retryAt
  }
  model.setRetryAfterHandler(handler)
  model.setRetryAfterHandler(undefined)
}

export function odataV4RetryAfterApi(model: ODataV4Model) {
  const handler: ODataV4RetryAfterHandler = async (error: ODataV4RetryAfterError) => {
    const retryAt: Date = error.retryAfter
    const status: number = error.status
    const resourcePath: string = error.resourcePath
    return Promise.resolve({ retryAt, status, resourcePath }).then(() => undefined)
  }
  model.setRetryAfterHandler(handler)
  model.setRetryAfterHandler(undefined)
  model.setContinueOnError('$auto')
}

export function odataV2SecurityTokenApi(model: ODataV2Model) {
  const token: string | undefined = model.getSecurityToken()
  const available: Promise<string> = model.securityTokenAvailable()
  const refreshed: Promise<string> = model.refreshSecurityToken()
  return { token, available, refreshed }
}

export function odataV2RequestSideEffectsApi(model: ODataV2Model, context: ODataContext) {
  const options: ODataV2RequestSideEffectsOptions = { groupId: '$direct', urlParameters: { $select: 'Price,Status' } }
  const request: Promise<ODataListBinding[]> = model.requestSideEffects(context, options)
  return request
}

export function odataBindingModeApi(model: ODataV2Model, context: ODataContext, v4Options: ODataV4ModelOptions) {
  const mode: ODataBindingMode = model.getDefaultBindingMode()
  const supportsTwoWay: boolean = model.isBindingModeSupported('TwoWay')
  model.setDefaultBindingMode('TwoWay')
  const sharedRequests: boolean | undefined = v4Options.sharedRequests
  const propertyBinding: ODataPropertyBinding<string> = model.bindProperty('Name', context)
  propertyBinding.value.value = 'Updated'
  return { mode, supportsTwoWay, sharedRequests, propertyBinding }
}

export function odataV2CountModeApi(model: ODataV2Model) {
  const mode: ODataV2CountMode = model.getDefaultCountMode()
  model.setDefaultCountMode(ODataV2CountModes.Inline)
  const binding = model.bindList('/Products', { countMode: ODataV2CountModes.InlineRepeat })
  return { mode, binding }
}

export function odataV2CanonicalRequestApi(model: ODataV2Model, options: ODataV2ModelOptions) {
  const enabled: boolean = model.canonicalRequestsEnabled()
  const canonicalModel: ODataV2ModelOptions = { ...options, canonicalRequests: true }
  const operation: ODataOperationOptions = { canonicalRequest: false }
  const list: ODataListParameters = { bCanonicalRequest: true }
  const context: ODataContextParameters = { canonicalRequest: true }
  return { enabled, canonicalModel, operation, list, context }
}

export function publicODataV4MetaPathApi(
  getMetaPath: typeof import('../packages/ui5-vue/src/index').getODataV4MetaPath,
  dataPath: string,
): string {
  return getMetaPath(dataPath)
}

export function odataV4MetaModelApi(model: ODataV4Model) {
  const metaModel: ODataV4MetaModel = model.getMetaModel()
  const context: ODataV4MetaContext = metaModel.getMetaContext('/Products(42)/Name')
  const path: string = context.getPath()
  const property: { $Type?: string } | undefined = metaModel.getObject('/Products/Name')
  const requested: Promise<{ $Type?: string } | undefined> = context.requestObject()
  return { metaModel, path, property, requested }
}

export function odataV4HttpHeadersApi(model: ODataV4Model) {
  const headers: Record<string, string> = model.getHttpHeaders()
  const headersWithContext: Record<string, string> = model.getHttpHeaders(true)
  model.changeHttpHeaders({ 'X-Trace-Id': 'vue', 'X-Obsolete': undefined })
  model.changeHttpHeaders(null)
  return { headers, headersWithContext }
}

export function odataModelIdentityAndPathApi(model: ODataV2Model | ODataV4Model, context: ODataContext) {
  const serviceUrl: string = model.getServiceUrl()
  const relativePath: string | undefined = model.resolve('Name', context)
  const absolutePath: string | undefined = model.resolve('/Products(1)', context)
  const contextPath: string | undefined = model.resolve('', context)
  return { serviceUrl, relativePath, absolutePath, contextPath }
}

export function odataV4ProtocolVersionApi(model: ODataV4Model) {
  const version: string = model.getODataVersion()
  return version
}

export function odataV4GroupIdsArePublic(model: ODataV4Model, options: ODataV4ModelOptions) {
  const groupId: '$auto' | '$direct' = model.getGroupId()
  const updateGroupId: string = model.getUpdateGroupId()
  const directReads: ODataV4ModelOptions = { ...options, groupId: '$direct' }
  return { groupId, updateGroupId, directReads }
}

export function draftLifecycleSurfaceIsPublic(session: ODataDraftSession) {
  const state: ODataDraftSessionState = session.state.value
  const lockedBy: string | undefined = session.lockedBy.value
  const details: readonly [boolean, boolean | undefined, boolean] = [
    session.hasDraft.value,
    session.isOwnDraft.value,
    session.isActive.value,
  ]
  return { state, lockedBy, details, edit: session.edit(), prepare: session.prepare(), takeover: session.takeover(), activate: session.activate(), discard: session.discard() }
}

export function draftPropertyBindingSurfaceIsPublic(session: ODataDraftSession) {
  const property = session.bindProperty<string>('Name', {
    groupId: 'draftEdits',
    mode: 'TwoWay',
    type: createODataV4PropertyType('Edm.String'),
  })
  const value: string | undefined = property.getValue()
  return { value, flushed: property.flush() }
}

export function propertyMessagesMapToSapValueState(binding: ODataPropertyBinding<string>, inputBinding: Ui5BindingHandle) {
  const messages: ODataMessage[] = binding.messages.value
  const valueState: ODataMessageSeverity = binding.valueState.value
  const valueStateText: string = binding.valueStateText.value
  const attachedBinding: Ui5BindingHandle = binding
  const stateFromInputBinding = inputBinding.getValueState?.()
  const textFromInputBinding = inputBinding.getValueStateText?.()
  return { messages, valueState, valueStateText, attachedBinding, stateFromInputBinding, textFromInputBinding }
}

export function odataResponseErrorsKeepProtocolDetails(error: ODataRequestError) {
  const status: number = error.status
  const statusText: string = error.statusText
  const path: string = error.requestPath
  const payload: unknown = error.payload
  return { status, statusText, path, payload }
}

export function v2ModelExposesTransientEntryApi(model: ODataV2Model, parentContext: ODataContext<{ ID: number }>) {
  const options: Omit<ODataV2CreateEntryOptions<{ ID: number, Name: string }>, 'created'> = {
    properties: ['ID', 'Name'],
    context: parentContext,
    groupId: 'products',
    expand: 'ToItems',
    urlParameters: { $format: 'json' },
    inactive: true,
    success: (data, response: ODataV2CreateEntryResponse) => {
      void data.ID
      void response.status
      void response.expandAfterCreateFailed
    },
    error: (error) => { void error.message },
  }
  const context = model.createEntry<{ ID: number, Name: string }>('/Products', options)
  const inactive: boolean = context.isInactive()
  model.deleteCreatedEntry(context)
  return { context, inactive, transient: context.isTransient(), submit: model.submitChanges({ groupId: 'products' }) }
}

export function v2CreateEntrySupportsSapCreatedCallback(model: ODataV2Model) {
  let createdContext: ODataContext<{ ID: number, Name: string }> | undefined
  const callbackResult: undefined = model.createEntry<{ ID: number, Name: string }>('/Products', {
    properties: { Name: 'New product' },
    created: (context) => {
      createdContext = context
      const name: string | undefined = context.getProperty('Name')
      void name
    },
  })
  const immediateContext: ODataContext<{ ID: number, Name: string }> = model.createEntry<{ ID: number, Name: string }>('/Products', {
    properties: { Name: 'Immediate Vue context' },
  })
  return { callbackResult, createdContext, immediateContext }
}

export function v2DeepCreateUsesTransientParent(model: ODataV2Model, parent: ODataContext<{ ID?: number, Items?: Array<{ ID?: number, Name: string }> }>) {
  return model.createEntry<{ ID?: number, Name: string }>('Items', {
    context: parent,
    properties: { Name: 'New item' },
  })
}

export function v2InactiveListCreateActivation(binding: ODataListBinding<{ Name: string }>) {
  const handler: ODataCreateActivateHandler<{ Name: string }> = (event: ODataCreateActivateEvent<{ Name: string }>) => {
    const context = event.getParameter('context')
    const name: string = context.getProperty('Name')
    event.preventDefault()
    return name
  }
  return binding.attachCreateActivate(handler).detachCreateActivate(handler)
}

export function odataListLengthApi(binding: ODataListBinding) {
  const loadedCount: number | undefined = binding.length.value
  const estimatedOrFinalLength: number = binding.getLength()
  const final: boolean = binding.isLengthFinal()
  return { loadedCount, estimatedOrFinalLength, final }
}

export function odataListGroupedRefreshApi(binding: ODataListBinding<{ Name: string }>) {
  const refreshed: Promise<ODataContext<{ Name: string }>[]> = binding.refresh('sideEffects')
  return refreshed
}

export function jsonPropertyBindingModesArePublic(model: JsonModel<{ Name: string }>) {
  const defaultMode: JsonBindingMode = model.getDefaultBindingMode()
  const oneWay: JsonPropertyBinding<{ Name: string }> = model.bindProperty('/Name', undefined, { mode: 'OneWay' })
  const value: unknown = oneWay.value.value
  const bindingMode: JsonBindingMode = oneWay.getBindingMode()
  model.setDefaultBindingMode('TwoWay')
  return { defaultMode, value, bindingMode, resolvedPath: oneWay.getResolvedPath() }
}

export function jsonPropertyTypeFormattingIsPublic(binding: JsonPropertyBinding, type: JsonPropertyType) {
  binding.setType(type, 'string')
  const externalValue: unknown | PromiseLike<unknown> = binding.getExternalValue()
  const internalValue: unknown | PromiseLike<unknown> = binding.getInternalValue()
  const result: boolean | PromiseLike<boolean> = binding.setExternalValue('42')
  return { externalValue, internalValue, result, formattedRef: binding.externalValue }
}

export function jsonTimeTypeIsPublic(options: JsonTimeFormatOptions) {
  const type: JsonPropertyType = createJsonTimeType(options, { minimum: '09:00:00', maximum: '17:00:00' })
  return type.formatValue(new Date(1970, 0, 1, 12), 'string')
}

export function jsonTypedPropertyBindingIsPublic(model: JsonModel<{ Amount: number }>, options: JsonPropertyBindingParameters) {
  const binding: JsonPropertyBinding<{ Amount: number }> = useJsonPropertyBinding(model, '/Amount', undefined, options)
  const external: unknown = binding.externalValue.value
  return { external, bindingMode: binding.getBindingMode() }
}

type Product = ODataEntity & { ID: number, Name: string }

export function odataV4ContextSideEffectsArePublic(context: ODataContext<Product>) {
  const paths: ODataSideEffectPathExpression[] = [
    { $PropertyPath: 'Name' },
    { $NavigationPropertyPath: 'Supplier' },
    null,
  ]
  return context.requestSideEffects(paths, '$auto')
}

export function odataV4ModelSideEffectsArePublic(model: ODataV4Model) {
  const paths: readonly string[] = ['/Products/Price', '/Products/Supplier/Name']
  return model.requestSideEffects(paths, '$auto')
}

export function odataV4KeyPredicateApiIsPublic(model: ODataV4Model, entity: ODataEntity) {
  const cached: string | undefined = model.getKeyPredicate('/Products', entity)
  const requested: Promise<string | undefined> = model.requestKeyPredicate('/Products', entity)
  return { cached, requested }
}
