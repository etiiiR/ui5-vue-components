<script setup lang="ts" generic="T extends object = Record<string, unknown>">
import type { JsonModel, JsonModelContext, JsonTreeBinding } from '@ui5-vue/core/models/jsonModel'
import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { Component, VNode } from 'vue'
import type { Ui5BindingHandle, Ui5BindingInfo } from './ui5InputBase'
import type { Ui5ListBaseEvent, Ui5ListBaseItemControl, Ui5ListBasePublicApi, Ui5ListMode } from './ui5ListBase'
import type { Ui5StandardTreeItemPublicApi } from './ui5StandardTreeItem'
import type { Ui5TreeBindingInfo, Ui5TreeEvent, Ui5TreeProps, Ui5TreePublicApi, Ui5TreeSelectionChangeEvent } from './ui5Tree'
import { cloneVNode, computed, getCurrentInstance, h, isVNode, nextTick, onBeforeUnmount, ref, shallowRef, useId, useSlots, watch } from 'vue'
import Ui5CustomTreeItem from './Ui5CustomTreeItem.vue'
import Ui5ListBase from './Ui5ListBase.vue'
import Ui5StandardTreeItem from './Ui5StandardTreeItem.vue'
import { ui5TreeMetadata } from './ui5TreeMetadata'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5TreeProps<T>>(), {
  path: '/',
  arrayNames: () => ['children'],
  titlePath: 'title',
  iconPath: 'icon',
  numberOfExpandedLevels: 0,
  mode: 'None',
  includeItemInSelection: false,
  selectedPaths: () => [],
  visible: true,
  noDataText: null,
})
const emit = defineEmits<{
  'toggleOpenState': [event: Ui5TreeEvent<T>]
  'selectionChange': [event: Ui5TreeSelectionChangeEvent<T> | Ui5ListBaseEvent]
  'update:mode': [mode: Ui5ListMode]
  'update:includeItemInSelection': [value: boolean]
  'update:selectedPaths': [paths: string[]]
}>()
const id = props.id || `ui5-tree-${useId()}`
const slots = useSlots()
const treeComponent = getCurrentInstance()!.type as Component
let nextCloneId = 0
const defaultModelOverride = shallowRef<Ui5TreeProps<T>['model'] | null>()

const manualItems = shallowRef<VNode[] | null>(null)
const manualIds = new WeakMap<VNode, string>()
let nextManualId = 0
function getManualId(node: VNode) {
  if (typeof node.props?.id === 'string')
    return node.props.id
  if (node.key != null)
    return `${id}-item-${encodeURIComponent(String(node.key))}`
  let generated = manualIds.get(node)
  if (!generated) {
    generated = `${id}-item-${++nextManualId}`
    manualIds.set(node, generated)
  }
  return generated
}
const listProps = computed(() => {
  const { id: _id, arrayNames: _arrayNames, iconPath: _iconPath, model: _model, numberOfExpandedLevels: _levels, path: _path, selectedPaths: _selectedPaths, titlePath: _titlePath, ...rest } = props
  return rest
})
const list = shallowRef<(Ui5ListBasePublicApi & { fireTreeToggleOpenState: (parameters: Record<string, unknown>) => Ui5ListBaseEvent }) | null>(null)
function getEventSource() {
  return api as unknown as Ui5ListBasePublicApi
}
const revision = ref(0)
const expandedPaths = ref(new Set<string>())
const mode = ref<Ui5ListMode>(props.mode)
const includeItemInSelection = ref(props.includeItemInSelection)
const selectedPaths = ref(new Set(props.selectedPaths))
const itemInstances = new Map<string, Ui5StandardTreeItemPublicApi>()
const configuredBinding = shallowRef<Ui5TreeBindingInfo<T> | null>()
const bindingInfo = computed<Ui5TreeBindingInfo<T> | null>(() => configuredBinding.value === undefined
  ? { path: props.path, parameters: { arrayNames: props.arrayNames } }
  : configuredBinding.value)
const modelRevision = ref(0)
function getModel(name?: string): Ui5ModelInstance | undefined {
  if (name)
    return list.value?.getModel(name)
  return (defaultModelOverride.value === undefined ? props.model : defaultModelOverride.value) ?? list.value?.getModel()
}
const bindingModel = computed<JsonModel<T> | undefined>(() => {
  void modelRevision.value
  const name = bindingInfo.value?.model
  const model = getModel(name)
  return model && 'bindTree' in model && typeof model.bindTree === 'function' ? model as JsonModel<T> : undefined
})
const binding = computed<JsonTreeBinding<T> | null>(() => {
  const info = bindingInfo.value
  const model = bindingModel.value
  if (!model || !info)
    return null
  return model.bindTree(
    info.path,
    info.path.startsWith('/') ? undefined : list.value?.getBindingContext(info.model) ?? undefined,
    info.filters,
    info.parameters ?? { arrayNames: props.arrayNames },
    info.sorters,
  )
})
function bindItems(pathOrInfo: string | Ui5TreeBindingInfo<T>, parametersOrTemplate?: Ui5TreeBindingInfo<T>['parameters'] | VNode) {
  const info = typeof pathOrInfo === 'string' ? { path: pathOrInfo } : { ...pathOrInfo }
  const separator = info.path.indexOf('>')
  if (separator >= 0) {
    info.model ??= info.path.slice(0, separator)
    info.path = info.path.slice(separator + 1)
  }
  if (isVNode(parametersOrTemplate))
    info.template = parametersOrTemplate
  else if (parametersOrTemplate)
    info.parameters = parametersOrTemplate
  configuredBinding.value = info
  clearSelection()
  return api
}
function unbindItems() {
  configuredBinding.value = null
  clearSelection()
  return api
}
function asManagedBindingInfo(): Ui5BindingInfo | undefined {
  if (!bindingInfo.value || (!bindingModel.value && configuredBinding.value === undefined))
    return undefined
  const { factory, ...info } = bindingInfo.value
  return { ...info, factory: factory ? (id, context) => factory(id, context as JsonModelContext<T>) : undefined }
}
const flatItems = computed(() => {
  void revision.value
  const rows: Array<{ context: JsonModelContext<T>, parent: JsonModelContext<T> | null, level: number, index: number, position: number, setSize: number }> = []
  const visit = (contexts: JsonModelContext<T>[], level: number, parent: JsonModelContext<T> | null) => {
    contexts.forEach((context, siblingIndex) => {
      const index = rows.length
      rows.push({ context, parent, level, index, position: siblingIndex + 1, setSize: contexts.length })
      if (expandedPaths.value.has(context.getPath()))
        visit(binding.value?.getNodeContexts(context) ?? [], level + 1, context)
    })
  }
  visit(binding.value?.getRootContexts() ?? [], 0, null)
  return rows
})
function renderBoundItem(item: (typeof flatItems.value)[number]) {
  const path = item.context.getPath()
  const info = bindingInfo.value
  const itemId = `${id}-node-${encodeURIComponent(path)}`
  const node = info?.factory?.(itemId, item.context) ?? info?.template ?? h(Ui5StandardTreeItem, {
    title: String(item.context.getProperty(props.titlePath) ?? ''),
    icon: item.context.getProperty(props.iconPath) == null ? null : String(item.context.getProperty(props.iconPath)),
  })
  validateTreeItem(node)
  return cloneVNode(node, {
    'id': itemId,
    'key': path,
    'ref': (instance: unknown) => setItemRef(path, instance),
    'selected': selectedPaths.value.has(path),
    'treeContext': {
      level: item.level,
      deepestLevel: deepestLevel.value,
      leaf: !binding.value?.hasChildren(item.context),
      expanded: expandedPaths.value.has(path),
      tree: api,
      context: item.context,
      modelName: info?.model,
      parentContext: item.parent,
      mode: mode.value,
      includeItemInSelection: includeItemInSelection.value,
      informSelectedChange: (selected: boolean) => setItemSelected(item.context, selected),
      resolveParentItem: () => item.parent ? itemInstances.get(item.parent.getPath()) : undefined,
    },
    'aria-posinset': item.position,
    'aria-setsize': item.setSize,
    'onExpanderPress': (expanded: boolean) => setExpanded(item.context, expanded),
  }, true)
}
function validateTreeItem(node: unknown): asserts node is VNode {
  if (!isVNode(node) || (node.type !== Ui5StandardTreeItem && node.type !== Ui5CustomTreeItem))
    throw new TypeError('Tree items must use Ui5StandardTreeItem or Ui5CustomTreeItem.')
}
const deepestLevel = computed(() => flatItems.value.reduce((deepest, item) => Math.max(deepest, item.level), 0))
let api!: Ui5TreePublicApi<T>
function setItemRef(path: string, instance: unknown) {
  if (instance)
    itemInstances.set(path, instance as Ui5StandardTreeItemPublicApi)
  else
    itemInstances.delete(path)
}
function makeEvent(itemIndex: number, itemContext: JsonModelContext<T>, expanded: boolean): Ui5TreeEvent<T> {
  const parameters = Object.freeze({ itemIndex, itemContext, expanded })
  return { type: 'toggleOpenState', target: api, parameters, getId: () => 'toggleOpenState', getSource: () => api, getParameters: () => parameters }
}
function normalizeSelectedPaths(paths: string[]) {
  const uniquePaths = [...new Set(paths)]
  return ['SingleSelect', 'SingleSelectLeft', 'SingleSelectMaster'].includes(mode.value) ? uniquePaths.slice(0, 1) : uniquePaths
}
function applySelectedPaths(paths: string[], itemContext?: JsonModelContext<T>, selected?: boolean, changedContexts: JsonModelContext<T>[] = [], selectAll = false) {
  const normalizedPaths = normalizeSelectedPaths(paths)
  if (normalizedPaths.length === selectedPaths.value.size && normalizedPaths.every(path => selectedPaths.value.has(path)))
    return
  selectedPaths.value = new Set(normalizedPaths)
  emit('update:selectedPaths', [...normalizedPaths])
  if (itemContext && selected !== undefined) {
    const listItem = itemInstances.get(itemContext.getPath()) ?? null
    const contexts = changedContexts.length ? changedContexts : [itemContext]
    const listItems = contexts.flatMap(context => itemInstances.get(context.getPath()) ?? [])
    list.value?.fireSelectionChange({ itemContext, selected, selectedPaths: [...normalizedPaths], listItem, listItems, selectAll })
  }
}
function setItemSelected(itemContext: JsonModelContext<T>, selected: boolean, fireEvent = true) {
  if (mode.value === 'None' || mode.value === 'Delete')
    return
  const path = itemContext.getPath()
  const next = new Set(selectedPaths.value)
  if (['SingleSelect', 'SingleSelectLeft', 'SingleSelectMaster'].includes(mode.value) && selected)
    next.clear()
  if (selected)
    next.add(path)
  else
    next.delete(path)
  applySelectedPaths([...next], fireEvent ? itemContext : undefined, selected)
}
function applyMode(value: Ui5ListMode) {
  if (mode.value === value)
    return
  mode.value = value
  emit('update:mode', value)
  if (value === 'None' || value === 'Delete')
    applySelectedPaths([])
  else
    applySelectedPaths([...selectedPaths.value])
}
function setMode(value: Ui5ListMode | null) {
  applyMode(value ?? 'None')
  list.value?.setMode(value)
  return api
}
function applyIncludeItemInSelection(value: boolean) {
  if (includeItemInSelection.value === value)
    return
  includeItemInSelection.value = value
  emit('update:includeItemInSelection', value)
}
function setIncludeItemInSelection(value: boolean) {
  applyIncludeItemInSelection(value)
  list.value?.setIncludeItemInSelection(value)
  return api
}
function setSelectedContextPaths(paths: string[] = []) {
  applySelectedPaths(mode.value === 'None' || mode.value === 'Delete' ? [] : paths)
  return api
}
function clearSelection() {
  applySelectedPaths([])
  return api
}
function getItemControls() {
  if (binding.value) {
    return flatItems.value.flatMap(({ context }) => {
      const item = itemInstances.get(context.getPath())
      return item ? [item] : []
    })
  }
  return (list.value?.getItems() ?? []).filter((item): item is Ui5ListBaseItemControl & Ui5StandardTreeItemPublicApi => 'getTree' in item)
}

function getSelectedItems() {
  if (!binding.value)
    return getItemControls().filter(item => item.getSelected())
  return flatItems.value.flatMap(({ context }) => {
    const item = itemInstances.get(context.getPath())
    return item && selectedPaths.value.has(context.getPath()) ? [item] : []
  })
}

function getManualItems() {
  return manualItems.value ?? slots.default?.().filter(node => node.type === Ui5StandardTreeItem || node.type === Ui5CustomTreeItem) ?? []
}
function assertUnboundItems() {
  if (binding.value)
    throw new Error('Update the model or unbind Tree items before editing the items aggregation.')
}
function renderManualItem(node: VNode, index: number) {
  return cloneVNode(node, {
    'id': getManualId(node),
    'treeContext': {
      ...node.props?.treeContext,
      tree: api,
      mode: mode.value,
      includeItemInSelection: includeItemInSelection.value,
    },
    'aria-posinset': index + 1,
    'aria-setsize': getManualItems().length,
  })
}
function insertItem(node: VNode, index: number) {
  assertUnboundItems()
  validateTreeItem(node)
  const nodes = [...getManualItems()]
  nodes.splice(Math.max(0, Math.min(index, nodes.length)), 0, node)
  manualItems.value = nodes
  return api
}
function removeItem(value: VNode | Ui5StandardTreeItemPublicApi | number | string) {
  assertUnboundItems()
  const nodes = [...getManualItems()]
  const controls = getItemControls()
  const index = typeof value === 'number'
    ? value
    : typeof value === 'string'
      ? nodes.findIndex(node => getManualId(node) === value)
      : isVNode(value) ? nodes.indexOf(value) : nodes.findIndex(node => getManualId(node) === value.getId())
  if (index < 0 || index >= nodes.length)
    return null
  const [removed] = nodes.splice(index, 1)
  manualItems.value = nodes
  return (removed && controls.find(control => control.getId() === getManualId(removed))) ?? removed ?? null
}
function removeAllItems() {
  assertUnboundItems()
  const controls = getItemControls()
  const removed = getManualItems().map(node => controls.find(control => control.getId() === getManualId(node)) ?? node)
  manualItems.value = []
  return removed
}
function getAccessbilityPosition(item: Ui5StandardTreeItemPublicApi) {
  const index = getItemControls().findIndex(candidate => candidate.getId() === item.getId())
  if (!binding.value)
    return { posinset: index + 1, setsize: getManualItems().length }
  const row = flatItems.value[index]
  return { posinset: row?.position ?? 0, setsize: row?.setSize ?? 0 }
}

function setSelectedItem(item: Ui5StandardTreeItemPublicApi, selected = true, fireEvent = false) {
  if (!binding.value) {
    const control = getItemControls().find(candidate => candidate.getId() === item.getId())
    if (control)
      list.value?.setSelectedItem(control, selected, fireEvent)
    return api
  }
  return setSelectedItemById(item.getId(), selected, fireEvent)
}

function setSelectedItemById(itemId: string, selected = true, fireEvent = false) {
  if (!binding.value) {
    list.value?.setSelectedItemById(itemId, selected)
    return api
  }
  const entry = flatItems.value.find(({ context }) => itemInstances.get(context.getPath())?.getId() === itemId)
  if (entry)
    setItemSelected(entry.context, selected, fireEvent)
  return api
}

function updateBulkSelection(paths: string[], fireEvent: boolean, selectAll = false) {
  const next = new Set(paths)
  const changed = fireEvent
    ? flatItems.value
        .map(item => item.context)
        .filter(context => next.has(context.getPath()) !== selectedPaths.value.has(context.getPath()))
    : []
  const context = changed[0]
  applySelectedPaths(paths, context, context && next.has(context.getPath()), changed, selectAll)
  return api
}

function removeSelections(all = false, fireEvent = false) {
  if (!binding.value) {
    list.value?.removeSelections(all, fireEvent)
    return api
  }
  const visiblePaths = new Set(flatItems.value.map(({ context }) => context.getPath()))
  return updateBulkSelection(all ? [] : [...selectedPaths.value].filter(path => !visiblePaths.has(path)), fireEvent)
}

function selectAll(fireEvent = false) {
  if (!binding.value) {
    list.value?.selectAll(fireEvent)
    return api
  }
  if (mode.value !== 'MultiSelect')
    return api
  const paths = [...selectedPaths.value, ...flatItems.value.map(({ context }) => context.getPath())]
  return updateBulkSelection(paths, fireEvent, true)
}

function scrollToIndex(index: number): Promise<void> {
  const element = getItemControls()[index]?.getDomRef()
  if (!element)
    return Promise.reject(new RangeError(`Tree index ${index} is out of range.`))
  element.scrollIntoView?.({ block: 'nearest' })
  return Promise.resolve()
}

function setExpanded(context: JsonModelContext<T>, expanded: boolean) {
  const path = context.getPath()
  if (expandedPaths.value.has(path) === expanded || !binding.value?.hasChildren(context))
    return
  const next = new Set(expandedPaths.value)
  expanded ? next.add(path) : next.delete(path)
  expandedPaths.value = next
  const itemIndex = flatItems.value.findIndex(item => item.context.getPath() === path)
  const event = makeEvent(itemIndex, context, expanded)
  list.value?.fireTreeToggleOpenState(event.parameters)
  emit('toggleOpenState', event)
}
function setByIndex(value: number | number[], expanded: boolean) {
  const indexes = (Array.isArray(value) ? value : [value]).sort((a, b) => expanded ? a - b : b - a)
  for (const index of indexes) {
    const row = flatItems.value[index]
    if (row)
      setExpanded(row.context, expanded)
  }
  return api
}
function expandToLevel(level: number) {
  const next = new Set<string>()
  const visit = (contexts: JsonModelContext<T>[], depth: number) => {
    for (const context of contexts) {
      if (depth < Math.max(0, level) && binding.value?.hasChildren(context)) {
        next.add(context.getPath())
        visit(binding.value?.getNodeContexts(context) ?? [], depth + 1)
      }
    }
  }
  visit(binding.value?.getRootContexts() ?? [], 0)
  expandedPaths.value = next
  return api
}
function collapseAll() {
  expandedPaths.value = new Set()
  return api
}
function cloneTree(idSuffix?: string, localIds?: string[], options?: Record<string, unknown>) {
  const suffix = idSuffix || `clone-${++nextCloneId}`
  const cloneChildren = options === undefined || options.cloneChildren === true
  const cloneBindings = options === undefined || options.cloneBindings === true
  const baseClone = list.value?.clone(suffix, localIds, options)
  const { items: _items, onVnodeMounted: mountBaseClone, ...clonedListProps } = isVNode(baseClone) ? baseClone.props ?? {} : {}
  const configured = bindingInfo.value
  const nodes = cloneChildren && !binding.value
    ? getManualItems().map((node) => {
        const cloned = cloneVNode(node, { id: `${getManualId(node)}-${suffix}` })
        cloned.ref = null
        return cloned
      })
    : []
  return h(treeComponent, {
    ...clonedListProps,
    id: `${id}-${suffix}`,
    arrayNames: props.arrayNames,
    titlePath: props.titlePath,
    iconPath: props.iconPath,
    numberOfExpandedLevels: props.numberOfExpandedLevels,
    selectedPaths: [],
    onVnodeMounted(vnode: VNode) {
      if (typeof mountBaseClone === 'function')
        mountBaseClone(vnode)
      if (!cloneBindings || !cloneChildren || !configured)
        return
      const clonedApi = vnode.component?.exposed as Ui5TreePublicApi<T> | undefined
      const model = getModel(configured.model)
      if (model)
        clonedApi?.setModel(model, configured.model)
      clonedApi?.bindItems(configured)
    },
  }, { default: () => nodes })
}
const treeApi = {
  getId: suffix => suffix ? `${id}-${suffix}` : id,
  getDomRef: suffix => list.value?.getDomRef(suffix) ?? null,
  getMetadata: () => ui5TreeMetadata,
  toString: () => `Element sap.m.Tree#${id}`,
  clone: cloneTree,
  destroy: () => {
    configuredBinding.value = null
    manualItems.value = []
    itemInstances.clear()
    list.value?.destroy()
  },
  isA: name => ui5TreeMetadata.isA(name),
  getItems: getItemControls,
  getItemDomRefs: () => getItemControls().flatMap(item => item.getDomRef() ?? []),
  getItemControls,
  indexOfItem: item => getItemControls().findIndex(control => control.getId() === item.getId()),
  getAccessbilityPosition,
  addItem: node => insertItem(node, getManualItems().length),
  insertItem,
  removeItem,
  removeAllItems,
  destroyItems: () => {
    removeAllItems()
    return api
  },
  indexOfAggregation: (name, value) => {
    if (name !== 'items')
      return list.value?.indexOfAggregation(name, value) ?? -1
    if (isVNode(value))
      return getManualItems().indexOf(value)
    if (value && typeof value === 'object' && 'getId' in value && typeof value.getId === 'function') {
      const itemId: unknown = value.getId()
      return getItemControls().findIndex(item => item.getId() === itemId)
    }
    return -1
  },
  getAggregation: (name, fallback) => name === 'items' ? getItemControls() : list.value?.getAggregation(name, fallback),
  addAggregation: (name, value, suppressInvalidate) => {
    if (name === 'items') {
      validateTreeItem(value)
      return insertItem(value, getManualItems().length)
    }
    list.value?.addAggregation(name, value, suppressInvalidate)
    return api
  },
  insertAggregation: (name, value, index, suppressInvalidate) => {
    if (name === 'items') {
      validateTreeItem(value)
      return insertItem(value, index)
    }
    list.value?.insertAggregation(name, value, index, suppressInvalidate)
    return api
  },
  removeAggregation: (name, value, suppressInvalidate) => {
    if (name !== 'items')
      return list.value?.removeAggregation(name, value, suppressInvalidate)
    if (typeof value === 'number' || typeof value === 'string' || isVNode(value))
      return removeItem(value)
    if (value && typeof value === 'object' && 'getId' in value && typeof value.getId === 'function')
      return removeItem(String(value.getId()))
    return null
  },
  removeAllAggregation: (name, suppressInvalidate) => name === 'items' ? removeAllItems() : list.value?.removeAllAggregation(name, suppressInvalidate) ?? [],
  destroyAggregation: (name, suppressInvalidate) => {
    if (name === 'items')
      removeAllItems()
    else
      list.value?.destroyAggregation(name, suppressInvalidate)
    return api
  },
  setBindingContext: (context: Ui5ModelBindingContext | null | undefined, name?: string) => {
    list.value?.setBindingContext(context, name)
    modelRevision.value++
    return api
  },
  getBinding: ((name: string) => name === 'items' ? binding.value : list.value?.getBinding(name)) as {
    (name: 'items'): typeof binding.value
    (name: string): typeof binding.value | Ui5BindingHandle | undefined
  },
  getBindingInfo: name => name === 'items' ? asManagedBindingInfo() : list.value?.getBindingInfo(name),
  getBindingPath: name => name === 'items' ? asManagedBindingInfo()?.path : list.value?.getBindingPath(name),
  isBound: name => name === 'items' ? Boolean(binding.value) : Boolean(list.value?.isBound(name) || (!name && binding.value)),
  getModel,
  hasModel: name => Boolean(getModel(name) || (!name && list.value?.hasModel())),
  getOwnModels: () => {
    const models = new Map(list.value?.getOwnModels())
    const model = getModel()
    if (model && (props.model || defaultModelOverride.value))
      models.set('', model)
    return models
  },
  applySettings: (settings, scope) => {
    if (!settings)
      return api
    const { items, ...baseSettings } = settings
    list.value?.applySettings(baseSettings, scope)
    modelRevision.value++
    if (typeof items === 'string' || (items && typeof items === 'object' && 'path' in items)) {
      bindItems(items as string | Ui5TreeBindingInfo<T>)
    }
    else if (Array.isArray(items)) {
      for (const item of items) {
        validateTreeItem(item)
        insertItem(item, getManualItems().length)
      }
    }
    return api
  },
  setModel: (model, name) => {
    if (!name) {
      defaultModelOverride.value = model && 'bindTree' in model ? model as JsonModel<T> : null
    }
    list.value?.setModel(model, name)
    modelRevision.value++
    return api
  },
  bindItems,
  unbindItems,
  bindAggregation: (name, info, template) => {
    if (name === 'items') {
      if (template !== undefined)
        validateTreeItem(template)
      bindItems(info as Ui5TreeBindingInfo<T> | string, template)
    }
    else {
      list.value?.bindAggregation(name, info, template)
    }
    return api
  },
  unbindAggregation: (name, suppressReset) => {
    if (name === 'items')
      unbindItems()
    else
      list.value?.unbindAggregation(name, suppressReset)
    return api
  },
  attachToggleOpenState: (...args: unknown[]) => {
    Reflect.apply(list.value!.attachEvent, list.value, ['toggleOpenState', ...args])
    return api
  },
  detachToggleOpenState: (handler, listener) => {
    Reflect.apply(list.value!.detachEvent, list.value, ['toggleOpenState', handler, listener])
    return api
  },
  fireToggleOpenState: (parameters) => {
    list.value?.fireTreeToggleOpenState(parameters)
    emit('toggleOpenState', makeEvent(parameters.itemIndex, parameters.itemContext, parameters.expanded))
    return api
  },
  scrollToIndex,
  getSelectedItems,
  getSelectedItem: () => getSelectedItems()[0] ?? null,
  setSelectedItem,
  setSelectedItemById: (itemId, selected) => setSelectedItemById(itemId, selected),
  removeSelections,
  selectAll,
  getDeepestLevel: () => deepestLevel.value,
  getMode: () => mode.value,
  setMode,
  getIncludeItemInSelection: () => includeItemInSelection.value,
  setIncludeItemInSelection,
  getSelectedContextPaths: () => [...selectedPaths.value],
  getSelectedContexts: (all = false) => {
    const model = bindingModel.value
    if (!model)
      return []
    return all
      ? [...selectedPaths.value].map(path => model.getContext(path))
      : flatItems.value.filter(item => selectedPaths.value.has(item.context.getPath())).map(item => item.context)
  },
  setSelectedContextPaths,
  clearSelection,
  expandToLevel,
  collapseAll,
  expand: index => setByIndex(index, true),
  collapse: index => setByIndex(index, false),
} satisfies Partial<Ui5TreePublicApi<T>>
api = new Proxy(treeApi as unknown as Ui5TreePublicApi<T>, {
  get(target, property, receiver) {
    if (Reflect.has(target, property))
      return Reflect.get(target, property, receiver)
    if (typeof property !== 'string' || property.startsWith('$') || property.startsWith('_'))
      return undefined
    const base = list.value
    const value: unknown = base?.[property as keyof Ui5ListBasePublicApi]
    if (typeof value !== 'function')
      return value
    return (...args: unknown[]) => {
      const result: unknown = Reflect.apply(value, base, args)
      return result === base || result === base?.getInterface() ? api : result
    }
  },
  has(target, property) {
    return Reflect.has(target, property) || (typeof property === 'string' && !property.startsWith('$') && !property.startsWith('_') && Boolean(list.value && property in list.value))
  },
})
function updateTree(reason: string, resetExpansion = false) {
  list.value?.fireUpdateStarted({ reason, actual: getItemControls().length, total: flatItems.value.length })
  if (resetExpansion)
    expandToLevel(props.numberOfExpandedLevels)
  revision.value++
  void nextTick(() => {
    list.value?.fireUpdateFinished({ reason, actual: getItemControls().length, total: flatItems.value.length })
  })
}
watch(binding, (next, previous) => {
  previous?.destroy()
  next?.attachChange(event => updateTree(event.reason ?? 'Change'))
  if (next || previous)
    updateTree('Binding', true)
}, { immediate: true })
watch([list, () => props.model], ([base, model], previous) => {
  if (previous[1] !== model)
    defaultModelOverride.value = undefined
  if (model || previous[1])
    base?.setModel(model)
})
watch(() => props.mode, value => mode.value = value)
watch(() => props.includeItemInSelection, value => includeItemInSelection.value = value)
watch(() => props.selectedPaths, paths => selectedPaths.value = new Set(normalizeSelectedPaths(paths)))
watch(() => props.numberOfExpandedLevels, level => expandToLevel(level), { immediate: true })
onBeforeUnmount(() => binding.value?.destroy())
defineExpose(api)
</script>

<template>
  <Ui5ListBase
    :id="id"
    ref="list"
    v-bind="{ ...$attrs, ...listProps }"
    class="sapMTree"
    :mode="mode"
    :include-item-in-selection="includeItemInSelection"
    :growing="false"
    aria-role="tree"
    no-data-aria-role="treeitem"
    tree-mode
    :tree-owns-selection="Boolean(binding)"
    :get-event-source="getEventSource"
    @selection-change="emit('selectionChange', $event)"
    @update:mode="applyMode"
    @update:include-item-in-selection="applyIncludeItemInSelection"
  >
    <template v-if="flatItems.length || getManualItems().length" #itemControls>
      <template v-if="binding">
        <component :is="renderBoundItem(item)" v-for="item in flatItems" :key="item.context.getPath()" />
      </template>
      <template v-else>
        <component :is="renderManualItem(node, index)" v-for="(node, index) in getManualItems()" :key="getManualId(node)" />
      </template>
    </template>
    <template v-if="$slots.header" #header>
      <slot name="header" />
    </template>
    <template v-if="$slots.headerToolbar" #headerToolbar>
      <slot name="headerToolbar" />
    </template>
    <template v-if="$slots.infoToolbar" #infoToolbar>
      <slot name="infoToolbar" />
    </template>
    <template v-if="$slots.noData" #noData>
      <slot name="noData" />
    </template>
  </Ui5ListBase>
</template>
