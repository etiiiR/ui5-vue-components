import type { Ui5ModelBindingContext, Ui5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import type { Ui5ComboBoxBindingInfo, Ui5ComboBoxBindingInput, Ui5ComboBoxItem, Ui5ComboBoxItemTemplate } from './ui5ComboBoxBase'
import type { Ui5BindingHandle } from './ui5InputBase'
import { JsonModel } from '@ui5-vue/core/models/jsonModel'
import { onBeforeUnmount, shallowRef, watch } from 'vue'

interface ListBinding extends Ui5BindingHandle {
  setContext?: (context?: unknown) => unknown
  contexts?: { value?: Ui5ModelBindingContext[] }
  applyQuery?: (sorters: unknown[], filters?: unknown) => Promise<Ui5ModelBindingContext[]>
}

function parsePath(value: string) {
  const path = value.trim().replace(/^\{|\}$/g, '')
  const separator = path.indexOf('>')
  return separator < 0 ? { path, model: undefined } : { path: path.slice(separator + 1), model: path.slice(0, separator) || undefined }
}

/** Collection bindings shared by combo controls; server state remains owned by the model. */
export function useUi5ComboBoxItemBinding<TApi>(options: {
  modelContext: Ui5ModelContext
  getApi: () => TApi
  getId: () => string
  publish: (items: Ui5ComboBoxItem[]) => void
  loaded: () => void
}) {
  const info = shallowRef<Ui5ComboBoxBindingInfo>()
  let binding: ListBinding | undefined
  let detach: (() => void) | undefined
  let stopData: (() => void) | undefined

  function disconnect() {
    detach?.()
    stopData?.()
    binding?.destroy?.()
    detach = undefined
    stopData = undefined
    binding = undefined
  }
  function materialize(context: Ui5ModelBindingContext, index: number, settings: Ui5ComboBoxBindingInfo) {
    const factory = settings.factory as ((id: string, context: Ui5ModelBindingContext) => Ui5ComboBoxItem) | undefined
    if (typeof factory === 'function')
      return factory(`${options.getId()}-item-${index}`, context)
    let value = context.getObject?.()
    if (settings.formatter)
      value = settings.formatter(value)
    if (!value || typeof value !== 'object')
      return undefined
    const row = value as Record<string, unknown>
    const template = settings.template as Ui5ComboBoxItemTemplate | undefined
    if (typeof template === 'function')
      return template(row) ?? undefined
    if (!template)
      return row as Ui5ComboBoxItem
    const cloneTemplate = template as { clone?: (suffix: string) => Ui5ComboBoxItem & { setBindingContext?: (context: Ui5ModelBindingContext, model?: string) => unknown } }
    if (typeof cloneTemplate.clone === 'function') {
      const item = cloneTemplate.clone(`${options.getId()}-${index}`)
      item.setBindingContext?.(context, settings.model)
      return item
    }
    const item: Record<string, unknown> = {}
    for (const property of ['id', 'key', 'text', 'additionalText', 'enabled', 'visible'] as const) {
      const field = template[property]
      if (typeof field === 'function')
        item[property] = field(row)
      else if (field !== undefined)
        item[property] = parsePath(field).path.replace(/^\//, '').split('/').filter(Boolean).reduce<unknown>((entry, segment) => entry && typeof entry === 'object' ? (entry as Record<string, unknown>)[segment] : undefined, row)
      else if (property in row)
        item[property] = row[property]
    }
    item.key ??= item.text ?? ''
    item.text ??= item.key
    for (const name of ['key', 'text', 'id', 'additionalText'] as const) {
      if (item[name] != null)
        item[name] = String(item[name])
    }
    return item as Ui5ComboBoxItem
  }
  function connect() {
    disconnect()
    const settings = info.value
    if (!settings)
      return
    const model = options.modelContext.getModel(settings.model)
    const context = options.modelContext.getBindingContext(settings.model)
    const path = settings.path || ''
    if (!model || (!(model instanceof JsonModel) && !path.startsWith('/') && !context))
      return
    const listModel = model as { bindList?: (...args: unknown[]) => ListBinding }
    if (typeof listModel.bindList !== 'function')
      throw new TypeError('ComboBox items require a model with list bindings')
    const resolvedPath = path.startsWith('/') || !context ? path : `${context.getPath().replace(/\/$/, '')}/${path}`
    const current = model instanceof JsonModel
      ? listModel.bindList(path, context, settings.sorters, settings.filters, settings.parameters ?? {})
      : listModel.bindList(resolvedPath, settings.parameters ?? {})
    binding = current
    const getContexts = () => current.getContexts?.(0, current.getLength?.()) ?? current.contexts?.value ?? []
    const publish = (contexts = getContexts()) => {
      if (current !== binding)
        return
      options.publish(contexts.flatMap((entry, index) => {
        const item = materialize(entry, index, settings)
        return item ? [item] : []
      }))
      options.loaded()
    }
    if (current.attachChange) {
      const change = () => publish()
      current.attachChange(change)
      detach = () => current.detachChange?.(change)
    }
    if (model instanceof JsonModel) {
      publish()
    }
    else {
      stopData = watch(() => current.contexts?.value, value => publish(value), { immediate: true })
      const sorters = settings.sorters === undefined ? [] : Array.isArray(settings.sorters) ? settings.sorters : [settings.sorters]
      const request = current.applyQuery && (sorters.length || settings.filters !== undefined)
        ? current.applyQuery(sorters, settings.filters)
        : current.requestContexts?.(0, Number(settings.parameters?.$top ?? settings.parameters?.pageSize ?? 100))
      void request?.then(publish).catch(() => publish())
    }
  }
  watch(() => [info.value, options.modelContext.getModel(info.value?.model), options.modelContext.getBindingContext(info.value?.model)], connect, { flush: 'sync' })
  onBeforeUnmount(disconnect)
  return {
    bindItems(input: Ui5ComboBoxBindingInput, template?: Ui5ComboBoxItemTemplate, sorters?: unknown, filters?: unknown, parameters?: Record<string, unknown>) {
      const settings: Ui5ComboBoxBindingInfo = typeof input === 'string' ? { path: input } : { ...input }
      const parsed = parsePath(settings.path ?? '')
      if (!parsed.path)
        throw new TypeError('Binding items requires a path')
      settings.path = parsed.path
      settings.model ??= parsed.model
      if (template !== undefined)
        settings.template = template
      if (sorters !== undefined)
        settings.sorters = sorters
      if (filters !== undefined)
        settings.filters = filters
      if (parameters !== undefined)
        settings.parameters = parameters
      info.value = settings
      return options.getApi()
    },
    unbindItems(suppressReset = false) {
      info.value = undefined
      disconnect()
      if (!suppressReset)
        options.publish([])
      return options.getApi()
    },
    getInfo: () => info.value,
    getBinding: () => binding,
  }
}
