import type { VNode } from 'vue'
import type {
  Ui5GridTable as PackagedUi5GridTable,
  Ui5TableColumn as PackagedUi5TableColumn,
  Ui5BindingHandle,
  Ui5BindingInfo,
  Ui5BindingInput,
  Ui5ColumnMenuOpenEvent,
  Ui5ElementTooltip,
  Ui5GridTablePublicApi,
  Ui5TableBindingLike,
  Ui5TableColumnApi,
  Ui5TableColumnDefinition,
  Ui5TableColumnManagedPropertyName,
  Ui5TableColumnManagedPropertyValues,
  Ui5TableColumnProps,
  Ui5TableDragDropConfig,
  Ui5TableFocusInfo,
  Ui5TableLabel,
  Ui5TableMultiLabel,
  Ui5TablePluginAdapter,
  Ui5TablePluginHost,
  Ui5TableRowMode,
  Ui5TableRowModeType,
} from '../packages/ui5-vue/src/index'

type PackagedColumnProps = InstanceType<typeof PackagedUi5TableColumn>['$props']
type ColumnMenuOpenListener = NonNullable<PackagedColumnProps['onColumnMenuOpen']>
type PackagedGridProps = InstanceType<typeof PackagedUi5GridTable>['$props']
type DragDropUpdateListener = NonNullable<PackagedGridProps['onUpdate:dragDropConfig']>

export function selectionMethodsStayChainable(api: Ui5GridTablePublicApi) {
  return api.addSelectionInterval(0, 1)
    .setSelectionInterval(1, 2)
    .removeSelectionInterval(0, 0)
    .selectAll()
    .clearSelection()
    .setSelectedIndex(-1)
    .setFirstVisibleRow(0)
}

export function tableDimensionGettersUseResolvedMetadataDefaults(api: Ui5GridTablePublicApi) {
  const rowHeight: number = api.getRowHeight()
  const columnHeaderHeight: number = api.getColumnHeaderHeight()
  return [rowHeight, columnHeaderHeight]
}

export function selectionPluginsCanOwnTheMode(host: Ui5TablePluginHost) {
  const currentMode: 'None' | 'Single' | 'MultiToggle' = host.getSelectionMode()
  host.setSelectionModeFromPlugin('MultiToggle')
  return currentMode
}

export function selectionPluginHeaderVisibility(plugin: Ui5TablePluginAdapter) {
  plugin.showHeaderSelector = false
  return plugin.showHeaderSelector
}

export function autoResizeReturnsMatchUi5(tableApi: Ui5GridTablePublicApi, columnApi: Ui5TableColumnApi) {
  const tableResult: void = tableApi.autoResizeColumn(0)
  const columnResult: void = columnApi.autoResize()
  return [tableResult, columnResult]
}

export function columnToggleSortReturnMatchesUi5(api: Ui5TableColumnApi) {
  const result: void = api.toggleSort()
  return result
}

export function columnFilterReturnMatchesUi5(api: Ui5TableColumnApi) {
  const result: void = api.filter('value')
  return result
}

export function mdcAutoRowModeCanHideEmptyRows(): Ui5TableRowMode {
  return { type: 'Auto', minRowCount: 5, hideEmptyRows: true }
}

export function interactiveRowModeRejectsAutoOnlySettings(): Ui5TableRowMode {
  // @ts-expect-error OpenUI5 Interactive has no hideEmptyRows property.
  return { type: 'Interactive', rowCount: 8, hideEmptyRows: true }
}

export function gridTableAcceptsRowModeEnum(api: Ui5GridTablePublicApi) {
  const mode: Ui5TableRowModeType = 'Fixed'
  const aggregationValue: Ui5TableRowMode | Ui5TableRowModeType | null = api.setRowMode(mode).getRowMode()
  return aggregationValue
}

export function vueColumnLabelsMatchPublicApi(api: Ui5TableColumnApi, label: VNode) {
  const result: Ui5TableLabel | null = api.setLabel(label).getLabel()
  return result
}

export function columnTemplateCanBeDestroyed(api: Ui5TableColumnApi) {
  const template: Exclude<Ui5TableColumnDefinition['template'], undefined> | null = api.setTemplate(null).getTemplate()
  const creationTemplate: Exclude<Ui5TableColumnDefinition['creationCell'], undefined> | null = api.getCreationTemplate()
  return [api.destroyTemplate().getTemplate() ?? template, creationTemplate]
}

export function columnCloneUsesThePublicDefinitionType(api: Ui5TableColumnApi) {
  const clone: Ui5TableColumnDefinition = api.clone('copy', [], { cloneChildren: true, cloneBindings: false })
  return clone.id
}

export function multiLabelsUseAggregationApi(api: Ui5TableColumnApi, label: unknown) {
  const labels: unknown[] = api.getMultiLabels()
  api.addMultiLabel(label)
  // @ts-expect-error Multi-valued aggregations have no setMultiLabels API in OpenUI5.
  api.setMultiLabels(labels)
  return api
}

export function columnManagedPropertiesUsePropertyApi(api: Ui5TableColumnApi) {
  const id: string = api.getId()
  const visible: boolean = api.getProperty('visible')
  const width: string = api.getProperty('width')
  const widthGetter: string = api.getWidth()
  api.setProperty('visible', false)
  api.setProperty('width', null)
  api.setWidth(null)
  // @ts-expect-error Element#getId has no matching setId API.
  api.setId('new-id')
  // @ts-expect-error Aggregations are not ManagedObject properties.
  api.getProperty('label')
  // @ts-expect-error The template is an aggregation, not a ManagedObject property.
  api.getProperty('template')
  // @ts-expect-error Associations are not ManagedObject properties.
  api.setProperty('headerMenu', 'menu-id')
  // @ts-expect-error Synthetic column configuration fields are not ManagedObject properties.
  api.getProperty('property')
  return [id, visible, width, widthGetter]
}

export function columnPropUsesElementSettingsApi(api: Ui5TableColumnApi) {
  const publicApi: Ui5TableColumnApi = api.getInterface()
  const currentWidth: unknown = api.prop('width')
  const updated: Ui5TableColumnApi = api.prop('width', '240px')
  return [publicApi, currentWidth, updated]
}

export function columnInheritedPropertyBindingApi(api: Ui5TableColumnApi, bindingInfo: Ui5BindingInput) {
  const binding: Ui5BindingHandle | undefined = api.bindProperty('visible', bindingInfo).getBinding('visible')
  const path: string | undefined = api.getBindingPath('visible')
  const info: Ui5BindingInfo | undefined = api.getBindingInfo('visible')
  return [binding, path, info, api.isBound('visible')]
}

export function columnInheritedObjectBindingApi(api: Ui5TableColumnApi, bindingInfo: Ui5BindingInput) {
  const binding: Ui5BindingHandle | undefined = api.bindObject(bindingInfo).getObjectBinding()
  const alias: Ui5BindingHandle | undefined = api.bindElement(bindingInfo).getElementBinding()
  return [binding, alias, api.unbindContext().unbindObject()]
}

export function columnAggregationBindingApi(api: Ui5TableColumnApi, bindingInfo: Ui5BindingInfo) {
  const binding: Ui5BindingHandle | undefined = api.bindAggregation('multiLabels', bindingInfo).getBinding('multiLabels')
  const info: Ui5BindingInfo | undefined = api.getBindingInfo('multiLabels')
  return [binding, info, api.unbindAggregation('multiLabels', true).isBound('multiLabels')]
}

export function columnPackageTypesArePublic(
  props: Ui5TableColumnProps,
  api: Ui5TableColumnApi,
  event: Ui5ColumnMenuOpenEvent,
  label: Ui5TableMultiLabel,
) {
  const multiLabel: Ui5TableMultiLabel | undefined = props.multiLabels?.[0]
  const managedProperty: Ui5TableColumnManagedPropertyName = 'visible'
  const managedValue: Ui5TableColumnManagedPropertyValues['visible'] = api.getProperty(managedProperty)
  const defaultPrevented: boolean = event.defaultPrevented
  event.preventDefault()
  api.addMultiLabel(label).insertMultiLabel(label, 0)
  return [multiLabel, managedValue, defaultPrevented]
}

export function privateColumnActionIsNotAProp(props: Ui5TableColumnProps) {
  // @ts-expect-error The private Column action is an aggregation, not a public Vue prop.
  return props._action
}

export function packagedColumnEventIsCancelable(listener: ColumnMenuOpenListener, event: Ui5ColumnMenuOpenEvent) {
  const defaultPrevented: boolean = event.defaultPrevented
  event.preventDefault()
  listener(event)
  return defaultPrevented
}

export function packagedGridTableApiUsesPublicTypes(
  api: Ui5GridTablePublicApi,
  listener: DragDropUpdateListener,
  config: Ui5TableDragDropConfig,
  focusInfo: Ui5TableFocusInfo,
) {
  listener([config])
  // @ts-expect-error Drag/drop aggregation events must not accept arbitrary entries.
  listener([42])
  api.addDragDropConfig(config).insertDragDropConfig(config, 0)
  api.focus(focusInfo)
  api.applyFocusInfo({ ...focusInfo, customId: 'message-target' })
  const rowsBound: boolean = api.isBound('rows')
  return [api.getFocusInfo(), rowsBound]
}

export function gridTooltipUsesInheritedElementApi(api: Ui5GridTablePublicApi, tooltip: Ui5ElementTooltip) {
  const publicApi: Ui5GridTablePublicApi = api.getInterface()
  const aggregationValue: Ui5ElementTooltip = api.setTooltip(tooltip).getTooltip()
  const stringValue: string | undefined = api.getTooltip_AsString()
  const textValue: string | null | undefined = api.getTooltip_Text()
  const destroyedApi: Ui5GridTablePublicApi = api.destroyTooltip()
  return [publicApi, aggregationValue, stringValue, textValue, destroyedApi]
}

export function gridPropUsesElementSettingsApi(api: Ui5GridTablePublicApi) {
  const currentWidth: unknown = api.prop('width')
  const updated: Ui5GridTablePublicApi = api.prop('width', '480px')
  return [currentWidth, updated]
}

export function gridObjectBindingUsesManagedObjectApi(api: Ui5GridTablePublicApi, bindingInfo: Ui5BindingInput) {
  const contextBinding: Ui5BindingHandle | undefined = api.bindObject(bindingInfo).getObjectBinding()
  const elementBinding: Ui5BindingHandle | undefined = api.getElementBinding()
  const fluentApi: Ui5GridTablePublicApi = api.bindContext(bindingInfo).unbindElement()
  return [contextBinding, elementBinding, fluentApi]
}

export function gridAggregationBindingUsesManagedObjectApi(api: Ui5GridTablePublicApi, bindingInfo: Ui5BindingInput) {
  const binding: Ui5TableBindingLike | undefined = api.bindAggregation('rows', bindingInfo).getBinding('rows')
  const defaultRowsBinding: Ui5TableBindingLike | undefined = api.getBinding()
  const info: Ui5BindingInfo | undefined = api.getBindingInfo('rows')
  return [binding, defaultRowsBinding, info, api.bindRows('/Rows').unbindAggregation('rows', true).isBound('rows')]
}

export function gridManagedObjectMutationApi(api: Ui5GridTablePublicApi) {
  const destroyed: boolean = api.isDestroyed()
  const destroyResult: void = api.destroy(true)
  const placed: Ui5GridTablePublicApi = api.placeAt('grid-container', 'last')
  const cloned: import('vue').VNode = api.clone('copy', undefined, { cloneChildren: false, cloneBindings: false })
  api.setProperty('width', '480px', true)
    .setAggregation('rowMode', 'Fixed', true)
    .addAggregation('extension', 'Filters', true)
    .insertAggregation('extension', 'Toolbar', 0, true)
  const ids: unknown = api.getAssociation('ariaLabelledBy', [])
  const chained: Ui5GridTablePublicApi = api.addAssociation('ariaLabelledBy', 'grid-caption', true)
  const removed: string | null = api.removeAssociation('ariaLabelledBy', 'grid-caption', true)
  const allRemoved: string[] = api.removeAllAssociation('ariaLabelledBy', true)
  return [destroyed, destroyResult, placed, cloned, ids, chained, removed, allRemoved, api.removeAggregation('extension', 'Filters', true), api.destroyAggregation('extension', true)]
}

export function pluginLookupUsesOpenUi5Type(api: Ui5GridTablePublicApi) {
  const plugin = api.getPlugin('sap.ui.table.plugins.SelectionPlugin')
  const dependentPlugins: unknown[] = api.getDependents()
  api.setDependents(dependentPlugins).addDependent(plugin).insertDependent(plugin, 0)
  api.indexOfDependent(plugin)
  api.removeDependent(plugin)
  // @ts-expect-error OpenUI5 requires the fully qualified table plugin type.
  api.getPlugin()
  // @ts-expect-error OpenUI5's deprecated Table#getPlugin accepts a type string only.
  api.getPlugin(class TestPlugin {})
  return [plugin, dependentPlugins]
}

export function gridTableInheritedElementApi(api: Ui5GridTablePublicApi) {
  const customData = api.data('team', 'platform', true).getCustomData()
  const customDataMap: Record<string, unknown> = api.data()
  const found: unknown[] = api.findAggregatedObjects(true, value => value !== null)
  const elements: unknown[] = api.findElements()
  api.applySettings({ width: '480px' })
    .setLayoutData(null)
    .setFieldHelpDisplay(null)
    .allowTextSelection(false)
    .addEventDelegate({ onkeydown: () => undefined })
    .removeEventDelegate({})
    .attachBrowserEvent('click', event => event.preventDefault())
    .detachBrowserEvent('click', event => event.preventDefault())
  const accessibleId: string = api.getIdForLabel()
  const busy: boolean = api.isBusy()
  const focusable: boolean = api.isFocusable()
  return [customData, customDataMap, found, elements, accessibleId, busy, focusable]
}

export function gridTablePropertyBindingApi(api: Ui5GridTablePublicApi, bindingInfo: Ui5BindingInput) {
  const binding: Ui5BindingHandle | undefined = api.bindProperty('width', bindingInfo).getBinding('width')
  const path: string | undefined = api.getBindingPath('width')
  const info: Ui5BindingInfo | undefined = api.getBindingInfo('width')
  return [binding, path, info, api.unbindProperty('width', true)]
}
