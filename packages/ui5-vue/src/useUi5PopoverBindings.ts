import type { Ui5ModelBindingContext, Ui5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import type { PropType, VNode, WatchStopHandle } from 'vue'
import type { Ui5BindingHandle, Ui5BindingInfo, Ui5BindingInput } from './ui5InputBase'
import type { Ui5PopoverPublicApi } from './ui5Popover'
import { useUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import { cloneVNode, defineComponent, h, isVNode, onBeforeUnmount, watch } from 'vue'

const BoundContent = defineComponent({
  props: {
    context: { type: Object as PropType<Ui5ModelBindingContext>, required: true },
    template: { type: Object as PropType<VNode>, required: true },
    modelName: String,
    id: String,
  },
  setup(props) {
    const models = useUi5ModelContext()
    watch(() => props.context, context => models.setBindingContext(context, props.modelName), { immediate: true, flush: 'sync' })
    return () => cloneVNode(props.template, { id: props.id })
  },
})

interface BindingModel {
  bindContext?: (path: string, context?: Ui5ModelBindingContext, parameters?: Record<string, unknown>) => Ui5BindingHandle
  bindProperty?: (path: string, context?: Ui5ModelBindingContext, parameters?: Record<string, unknown>) => Ui5BindingHandle
  bindList?: (path: string, context?: Ui5ModelBindingContext, sorter?: unknown, filters?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle
  getProperty?: (path: string, context?: Ui5ModelBindingContext) => unknown
  getContext?: (path: string) => Ui5ModelBindingContext
}
interface ActiveBinding {
  info: Ui5BindingInfo
  binding?: Ui5BindingHandle
  stop: WatchStopHandle
  dispose?: () => void
  baseContext?: Ui5ModelBindingContext | null
  hadOwnBaseContext?: boolean
}

/** Own native model bindings and their Vue subscriptions for one Popover. */
export function useUi5PopoverBindings(context: Ui5ModelContext, api: () => Ui5PopoverPublicApi) {
  const bindings = new Map<string, ActiveBinding>()
  const objectBindings = new Map<string, ActiveBinding>()
  function normalize(input: Ui5BindingInput): Ui5BindingInfo {
    const info = typeof input === 'string' ? { path: input.replace(/^\{(.*)\}$/, '$1') } : { ...input }
    if (info.path?.includes('>')) {
      const separator = info.path.indexOf('>')
      info.model ??= info.path.slice(0, separator)
      info.path = info.path.slice(separator + 1)
    }
    if (!info.path && !Object.hasOwn(info, 'value'))
      throw new TypeError('A binding requires a path or static value.')
    return info
  }
  function unbind(name: string) {
    const active = bindings.get(name)
    active?.stop()
    active?.dispose?.()
    bindings.delete(name)
  }
  function bind(name: string, input: Ui5BindingInput, aggregation = false) {
    const info = normalize(input)
    if (aggregation && !info.factory && !isVNode(info.template))
      throw new TypeError('Popover aggregation binding requires a Vue VNode template or factory.')
    unbind(name)
    const active: ActiveBinding = { info, stop: () => {} }
    bindings.set(name, active)
    active.stop = watch(() => [context.getModel(info.model), context.getBindingContext(info.model)] as const, ([model, bindingContext]) => {
      active.dispose?.()
      const source = model as BindingModel | undefined
      const native = aggregation
        ? source?.bindList?.(info.path!, bindingContext ?? undefined, info.sorter ?? info.sorters, info.filters, info.parameters)
        : source?.bindProperty?.(info.path!, bindingContext ?? undefined, info.parameters)
      active.binding = native
      if (info.type)
        native?.setType?.(info.type, info.internalType)
      let sequence = 0
      const update = () => {
        if (aggregation) {
          const contexts = native?.getContexts?.() ?? []
          api().removeAllContent()
          contexts.forEach((item, index) => {
            const id = `${api().getId()}-${index}`
            api().addContent(info.factory ? info.factory(id, item) as VNode : h(BoundContent, { id, key: item.getPath(), context: item, modelName: info.model, template: info.template as VNode }))
          })
          return
        }
        const value = native?.getExternalValue?.() ?? native?.getValue?.() ?? (info.path ? source?.getProperty?.(info.path, bindingContext ?? undefined) : info.value)
        const current = ++sequence
        const apply = (resolved: unknown) => {
          if (current === sequence && bindings.get(name) === active)
            api().setProperty(name, resolved)
        }
        const formatted = info.formatter ? Promise.resolve(value).then(value => info.formatter!.call(api(), value)) : value
        if (formatted && typeof (formatted as PromiseLike<unknown>).then === 'function') {
          void Promise.resolve(formatted).then(apply, (error) => {
            if (current === sequence && bindings.get(name) === active)
              api().fireEvent('formatError', { property: name, newValue: value, message: error instanceof Error ? error.message : String(error) })
          })
        }
        else {
          apply(formatted)
        }
      }
      if (info.mode !== 'OneTime')
        native?.attachChange?.(update)
      const stopValue = !aggregation && info.mode !== 'OneWay' && info.mode !== 'OneTime' && !info.formatter
        ? watch(() => api().getProperty(name), (value) => {
            if (native?.getBindingMode?.() === 'OneWay' || native?.getBindingMode?.() === 'OneTime')
              return
            if (native?.setExternalValue)
              native.setExternalValue(value)
            else
              native?.setValue?.(value)
          })
        : () => {}
      active.dispose = () => {
        sequence++
        stopValue()
        native?.detachChange?.(update)
        native?.destroy?.()
      }
      update()
    }, { immediate: true })
    return api()
  }
  function unbindObject(modelName = '', silent = false) {
    const active = objectBindings.get(modelName)
    if (!active)
      return api()
    active.stop()
    active.dispose?.()
    objectBindings.delete(modelName)
    const previous = context.getBindingContext(modelName)
    context.setBindingContext(active.hadOwnBaseContext ? active.baseContext : undefined, modelName)
    if (!silent && previous !== context.getBindingContext(modelName))
      api().fireModelContextChange()
    return api()
  }
  function bindObject(input: Ui5BindingInput) {
    const info = normalize(input)
    const name = info.model ?? ''
    unbindObject(name, true)
    const ownContexts = context.getOwnBindingContexts?.()
    const active: ActiveBinding = { info, stop: () => {}, baseContext: ownContexts?.get(name), hadOwnBaseContext: ownContexts?.has(name) }
    objectBindings.set(name, active)
    active.stop = watch(() => [context.getModel(name), context.getParentBindingContext?.(name)] as const, ([model, parent]) => {
      active.dispose?.()
      const source = model as BindingModel | undefined
      const base = active.hadOwnBaseContext ? active.baseContext : parent
      const path = info.path!.startsWith('/') ? info.path! : `${base?.getPath() ?? ''}/${info.path}`
      const fallbackContext = source?.bindContext ? undefined : source?.getContext?.(path)
      const native = source?.bindContext?.(info.path!, base ?? undefined, info.parameters) ?? (fallbackContext
        ? {
            getPath: () => info.path!,
            getBoundContext: () => fallbackContext,
          }
        : undefined)
      active.binding = native
      const update = () => {
        const boundContext = native?.getBoundContext?.() as Ui5ModelBindingContext | undefined
        const previous = context.getBindingContext(name)
        context.setBindingContext(boundContext ?? base, name)
        if (previous !== context.getBindingContext(name))
          api().fireModelContextChange()
      }
      native?.attachChange?.(update)
      active.dispose = () => {
        native?.detachChange?.(update)
        native?.destroy?.()
      }
      update()
    }, { immediate: true })
    return api()
  }
  function dispose() {
    for (const name of bindings.keys())
      unbind(name)
    for (const name of objectBindings.keys())
      unbindObject(name, true)
  }
  onBeforeUnmount(dispose)
  return {
    dispose,
    updateObjectBindingContext: (base: Ui5ModelBindingContext | null | undefined, name = '') => {
      const active = objectBindings.get(name)
      if (!active)
        return false
      const info = active.info
      unbindObject(name, true)
      context.setBindingContext(base, name)
      bindObject(info)
      return true
    },
    snapshotBindings: () => {
      const properties = [...bindings].map(([name, active]) => ({ name, info: { ...active.info } }))
      const objects = [...objectBindings.values()].map(active => ({ info: { ...active.info }, base: active.baseContext, own: active.hadOwnBaseContext }))
      return (target: Ui5PopoverPublicApi) => {
        objects.forEach(({ info, base, own }) => {
          target.setBindingContext(own ? base : undefined, info.model)
          target.bindObject(info)
        })
        properties.forEach(({ name, info }) => name === 'content' ? target.bindAggregation(name, info) : target.bindProperty(name, info))
      }
    },
    bindObject,
    bindContext: bindObject,
    bindElement: bindObject,
    unbindObject,
    unbindContext: unbindObject,
    unbindElement: unbindObject,
    getObjectBinding: (name = '') => objectBindings.get(name)?.binding,
    getElementBinding: (name = '') => objectBindings.get(name)?.binding,
    bindProperty: (name: string, info: Ui5BindingInput) => {
      if (!api().getMetadata().getProperty(name))
        throw new Error(`Unknown Popover property: ${name}`)
      return bind(name, info)
    },
    unbindProperty: (name: string, suppressReset = false) => {
      unbind(name)
      if (!suppressReset)
        api().resetProperty(name)
      return api()
    },
    bindAggregation: (name: string, info: Ui5BindingInput) => {
      if (name !== 'content')
        throw new Error(`Popover aggregation is not bindable as a list: ${name}`)
      return bind(name, info, true)
    },
    unbindAggregation: (name: string, suppressReset = false) => {
      unbind(name)
      if (!suppressReset && name === 'content')
        api().removeAllContent()
      return api()
    },
    getBinding: (name: string) => bindings.get(name)?.binding,
    getBindingInfo: (name: string) => bindings.get(name)?.info,
    getBindingPath: (name: string) => bindings.get(name)?.info.path,
    isBound: (name: string) => bindings.has(name),
  }
}
