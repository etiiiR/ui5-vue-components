<script lang="ts">
import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { PropType, VNodeChild } from 'vue'
import type { Ui5FlexBoxItem, Ui5FlexBoxProperty, Ui5FlexBoxPublicApi, Ui5FlexBoxValidateFieldGroupEvent, Ui5FlexBoxValidateFieldGroupHandler } from './ui5FlexBox'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import { useUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import { cloneVNode, computed, defineComponent, getCurrentInstance, h, isVNode, reactive, ref, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import { ui5FlexBoxMetadata } from './ui5FlexBoxMetadata'

const enumValues = <T extends string>(values: readonly T[], defaultValue: T) => ({ type: String as unknown as PropType<T>, default: defaultValue, validator: (value: string) => values.includes(value as T) })
const enumValuesByType: Readonly<Record<string, readonly string[]>> = {
  'sap.m.FlexDirection': ['Row', 'Column', 'RowReverse', 'ColumnReverse', 'Inherit'],
  'sap.m.FlexRendertype': ['Div', 'List', 'Bare'],
  'sap.m.FlexJustifyContent': ['Start', 'End', 'Center', 'SpaceBetween', 'SpaceAround', 'Inherit'],
  'sap.m.FlexAlignItems': ['Start', 'End', 'Center', 'Baseline', 'Stretch', 'Inherit'],
  'sap.m.FlexWrap': ['NoWrap', 'Wrap', 'WrapReverse'],
  'sap.m.FlexAlignContent': ['Start', 'End', 'Center', 'SpaceBetween', 'SpaceAround', 'Stretch', 'Inherit'],
  'sap.m.BackgroundDesign': ['Solid', 'Transparent', 'Translucent'],
}

export default defineComponent({
  name: 'Ui5FlexBox',
  inheritAttrs: false,
  props: {
    id: { type: String, default: undefined },
    visible: { type: Boolean, default: true },
    height: { type: String, default: '' },
    width: { type: String, default: '' },
    displayInline: { type: Boolean, default: false },
    direction: enumValues(['Row', 'Column', 'RowReverse', 'ColumnReverse', 'Inherit'] as const, 'Row'),
    fitContainer: { type: Boolean, default: false },
    renderType: enumValues(['Div', 'List', 'Bare'] as const, 'Div'),
    justifyContent: enumValues(['Start', 'End', 'Center', 'SpaceBetween', 'SpaceAround', 'Inherit'] as const, 'Start'),
    alignItems: enumValues(['Start', 'End', 'Center', 'Baseline', 'Stretch', 'Inherit'] as const, 'Stretch'),
    wrap: enumValues(['NoWrap', 'Wrap', 'WrapReverse'] as const, 'NoWrap'),
    alignContent: enumValues(['Start', 'End', 'Center', 'SpaceBetween', 'SpaceAround', 'Stretch', 'Inherit'] as const, 'Stretch'),
    backgroundDesign: enumValues(['Solid', 'Transparent', 'Translucent'] as const, 'Transparent'),
    gap: { type: String, default: '' },
    rowGap: { type: String, default: '' },
    columnGap: { type: String, default: '' },
    tooltip: { type: String, default: null },
    fieldGroupIds: { type: Array as PropType<string[]>, default: () => [] },
  },
  emits: [
    'update:visible',
    'update:height',
    'update:width',
    'update:displayInline',
    'update:direction',
    'update:fitContainer',
    'update:renderType',
    'update:justifyContent',
    'update:alignItems',
    'update:wrap',
    'update:alignContent',
    'update:backgroundDesign',
    'update:gap',
    'update:rowGap',
    'update:columnGap',
    'update:tooltip',
    'update:fieldGroupIds',
    'validateFieldGroup',
  ],
  setup(props, { attrs, slots, emit, expose }) {
    const instance = getCurrentInstance()
    const modelContext = useUi5ModelContext()
    const values = reactive({ ...props })
    const controlId = computed(() => values.id || `ui5-flex-box-${instance?.uid ?? ''}`)
    const root = computed(() => values.visible === false ? null : (instance?.proxy?.$el as HTMLElement | undefined ?? null))
    const styleClasses = ref<string[]>([])
    const rootClasses = computed(() => ({
      sapMFlexBox: true,
      sapMFlexBoxInline: values.displayInline,
      sapMFlexBoxFit: values.fitContainer,
      sapMVBox: values.direction === 'Column' || values.direction === 'ColumnReverse',
      sapMHBox: values.direction !== 'Column' && values.direction !== 'ColumnReverse',
      sapMFlexBoxReverse: values.direction === 'RowReverse' || values.direction === 'ColumnReverse',
      [`sapMFlexBoxJustify${values.justifyContent}`]: true,
      [`sapMFlexBoxAlignItems${values.alignItems}`]: true,
      [`sapMFlexBoxWrap${values.wrap}`]: true,
      [`sapMFlexBoxAlignContent${values.alignContent}`]: true,
      [`sapMFlexBoxBG${values.backgroundDesign}`]: true,
    }))
    const managedItems = ref<Ui5FlexBoxItem[] | null>(null)
    const validateFieldGroupListeners: Array<{ handler: Ui5FlexBoxValidateFieldGroupHandler, data?: unknown, listener?: unknown }> = []
    let lastRenderedSlotItems: Ui5FlexBoxItem[] = []
    const rootStyle = computed(() => ({
      height: values.height || undefined,
      width: values.width || undefined,
      gap: values.gap || undefined,
      rowGap: values.rowGap || undefined,
      columnGap: values.columnGap || undefined,
    }))
    let api!: Ui5FlexBoxPublicApi
    // Inherited Control properties (busy, blocked, …) live in the shared Control base layer.
    const inheritedAccessor = (prefix: 'get' | 'set', name: string) => Object.hasOwn(props, name)
      ? undefined
      : (api as unknown as Record<string, unknown>)[`${prefix}${name[0]!.toUpperCase()}${name.slice(1)}`] as ((...args: unknown[]) => unknown) | undefined
    function getProperty(name: Ui5FlexBoxProperty): string | boolean | string[] | null {
      const inherited = inheritedAccessor('get', name)
      if (inherited)
        return inherited() as string | boolean | string[] | null
      if (name === 'visible')
        return values.visible ?? true
      if (name === 'fieldGroupIds')
        return [...values.fieldGroupIds]
      return (values[name] as string | boolean | null | undefined) ?? (name === 'tooltip' ? null : '')
    }
    function setProperty(name: Ui5FlexBoxProperty, value: string | boolean | string[] | null) {
      const inherited = inheritedAccessor('set', name)
      if (inherited)
        return inherited(value) as Ui5FlexBoxPublicApi
      const property = ui5FlexBoxMetadata.getManagedProperty(name)
      if (!property && name !== 'tooltip')
        throw new Error(`Property "${name}" does not exist in Element sap.m.FlexBox#${controlId.value}`)
      if (name === 'fieldGroupIds' && !Array.isArray(value))
        throw new TypeError('Property "fieldGroupIds" of sap.m.FlexBox must be a string array')
      let normalized = value ?? property?.defaultValue ?? null
      const allowedValues = property ? enumValuesByType[property.type] : undefined
      if (allowedValues && (typeof normalized !== 'string' || !allowedValues.includes(normalized)))
        throw new Error(`"${String(normalized)}" is of type ${typeof normalized}, expected ${property?.type} for property "${name}" of Element sap.m.FlexBox#${controlId.value}`)
      if (name === 'fieldGroupIds')
        normalized = [...normalized as string[]]
      Object.assign(values, { [name]: normalized })
      emit(`update:${name}` as never, normalized as never)
      return api
    }
    function getFieldGroupIds() {
      return [...values.fieldGroupIds]
    }
    function setFieldGroupIds(ids: string[] = []) {
      return setProperty('fieldGroupIds', [...ids])
    }
    function checkFieldGroupIds(ids?: string | string[]) {
      const expected = typeof ids === 'string' ? (ids ? ids.split(',') : []) : ids
      if (Array.isArray(expected))
        return expected.every(id => values.fieldGroupIds.includes(id))
      return values.fieldGroupIds.length > 0
    }
    function fireValidateFieldGroup(parameters: { fieldGroupIds: string[] }) {
      const fieldGroupIds = Object.freeze([...parameters.fieldGroupIds])
      const eventParameters = Object.freeze({ fieldGroupIds })
      let defaultPrevented = false
      const event: Ui5FlexBoxValidateFieldGroupEvent = {
        type: 'validateFieldGroup',
        target: api,
        parameters: eventParameters,
        getId: () => 'validateFieldGroup',
        getSource: () => api,
        getParameter: () => fieldGroupIds,
        getParameters: () => eventParameters,
        preventDefault: () => { defaultPrevented = true },
        isDefaultPrevented: () => defaultPrevented,
      }
      for (const registration of [...validateFieldGroupListeners])
        registration.handler.call(registration.listener, event, registration.data)
      emit('validateFieldGroup', event)
      return api
    }
    function triggerValidateFieldGroup(ids: string[]) {
      fireValidateFieldGroup({ fieldGroupIds: ids })
    }
    function attachValidateFieldGroup(...args: [Ui5FlexBoxValidateFieldGroupHandler, unknown?] | [unknown, Ui5FlexBoxValidateFieldGroupHandler, unknown?]) {
      const [dataOrHandler, handlerOrListener, listener] = args
      const handler = typeof dataOrHandler === 'function' ? dataOrHandler as Ui5FlexBoxValidateFieldGroupHandler : handlerOrListener as Ui5FlexBoxValidateFieldGroupHandler
      const data = typeof dataOrHandler === 'function' ? undefined : dataOrHandler
      const actualListener = typeof dataOrHandler === 'function' ? handlerOrListener : listener
      if (!validateFieldGroupListeners.some(entry => entry.handler === handler && entry.listener === actualListener))
        validateFieldGroupListeners.push({ handler, listener: actualListener, data })
      return api
    }
    function detachValidateFieldGroup(handler: Ui5FlexBoxValidateFieldGroupHandler, listener?: unknown) {
      const index = validateFieldGroupListeners.findIndex(entry => entry.handler === handler && entry.listener === listener)
      if (index >= 0)
        validateFieldGroupListeners.splice(index, 1)
      return api
    }
    function onKeydown(event: KeyboardEvent) {
      if (event.key === 'Enter' && values.fieldGroupIds.length)
        triggerValidateFieldGroup(values.fieldGroupIds)
    }
    function onFocusout(event: FocusEvent) {
      if (!values.fieldGroupIds.length)
        return
      const nextControl = event.relatedTarget instanceof Element
        ? event.relatedTarget.closest<HTMLElement>('[data-ui5-field-group-ids]')
        : null
      const nextGroups = nextControl?.dataset.ui5FieldGroupIds?.split(',') ?? []
      const leavingGroups = values.fieldGroupIds.filter(group => !nextGroups.includes(group))
      if (leavingGroups.length)
        triggerValidateFieldGroup(leavingGroups)
    }
    function getItems(): readonly Ui5FlexBoxItem[] {
      return managedItems.value ?? lastRenderedSlotItems
    }
    function syncRendererStyles(element: unknown) {
      if (!(element instanceof HTMLElement))
        return
      if (values.height)
        element.style.height = values.height
      if (values.width)
        element.style.width = values.width
      if (values.gap)
        element.style.gap = values.gap
      if (values.rowGap)
        element.style.rowGap = values.rowGap
      if (values.columnGap)
        element.style.columnGap = values.columnGap
    }
    const styleClassApi = createUi5ControlStyleClassApi(
      () => styleClasses.value,
      value => styleClasses.value = value,
      () => root.value,
      () => api,
    )
    function getAccessibilityInfo() {
      return { children: getItems() }
    }
    function ensureManagedItems() {
      if (!managedItems.value)
        managedItems.value = [...lastRenderedSlotItems]
      return managedItems.value
    }
    function indexOfItem(item: Ui5FlexBoxItem) {
      return getItems().indexOf(item)
    }
    function addItem(item: Ui5FlexBoxItem | null | undefined) {
      if (item != null)
        ensureManagedItems().push(item)
      return api
    }
    function insertItem(item: Ui5FlexBoxItem | null | undefined, index: number) {
      if (item != null) {
        const items = ensureManagedItems()
        const safeIndex = Number.isFinite(index) ? Math.max(0, Math.min(items.length, Math.trunc(index))) : items.length
        items.splice(safeIndex, 0, item)
      }
      return api
    }
    function removeItem(item: Ui5FlexBoxItem | number) {
      const items = ensureManagedItems()
      const index = typeof item === 'number' ? item : items.indexOf(item)
      if (!Number.isInteger(index) || index < 0 || index >= items.length)
        return null
      return items.splice(index, 1)[0] ?? null
    }
    function removeAllItems() {
      const items = ensureManagedItems()
      const removed = [...items]
      items.splice(0, items.length)
      return removed
    }
    function destroyItems() {
      removeAllItems()
      return api
    }
    function isRecord(value: unknown): value is Record<string, unknown> {
      return typeof value === 'object' && value !== null
    }
    function render() {
      if (!values.visible) {
        return h('span', {
          'id': `sap-ui-invisible-${controlId.value}`,
          'data-sap-ui': `sap-ui-invisible-${controlId.value}`,
          'aria-hidden': 'true',
          'class': 'sapUiHiddenPlaceholder',
        })
      }
      const children = managedItems.value ?? (lastRenderedSlotItems = [...(slots.default?.() ?? [])])
      const output: VNodeChild[] = children.flatMap((child): VNodeChild[] => {
        if (!isVNode(child))
          return [child]
        const nestedFlexBox = child.type === instance?.type
        if (values.renderType === 'Bare' || nestedFlexBox) {
          return [cloneVNode(child, { class: ['sapMFlexItem', child.props?.class] })]
        }
        // FlexBoxRenderer#renderItem: the item wrapper with the FlexItemData defaults (layoutData of the child overrides them).
        const data = (isRecord(child.props?.layoutData) ? child.props.layoutData : {}) as Record<string, unknown>
        const size = (value: unknown, fallback: string) => typeof value === 'number' ? `${value}px` : typeof value === 'string' && value ? value : fallback
        return [h(values.renderType === 'List' ? 'li' : 'div', {
          class: [`sapMFlexItemAlign${typeof data.alignSelf === 'string' ? data.alignSelf : 'Auto'}`, `sapMFlexBoxBG${typeof data.backgroundDesign === 'string' ? data.backgroundDesign : 'Transparent'}`, 'sapMFlexItem'],
          style: {
            'order': String(typeof data.order === 'number' ? data.order : 0),
            'flex': `${typeof data.growFactor === 'number' ? data.growFactor : 0} ${typeof data.shrinkFactor === 'number' ? data.shrinkFactor : 1} ${typeof data.baseSize === 'string' ? data.baseSize : 'auto'}`,
            'min-height': size(data.minHeight, 'auto'),
            'min-width': size(data.minWidth, 'auto'),
            ...(data.maxHeight ? { 'max-height': size(data.maxHeight, '') } : {}),
            ...(data.maxWidth ? { 'max-width': size(data.maxWidth, '') } : {}),
          },
        }, [child])]
      })
      const element = values.renderType === 'List' ? 'ul' : 'div'
      return h(element, {
        ...attrs,
        'ref': (rootElement: unknown) => syncRendererStyles(rootElement),
        'id': controlId.value,
        'class': [attrs.class, styleClasses.value, rootClasses.value],
        'style': [attrs.style, rootStyle.value],
        'title': values.tooltip || undefined,
        'data-ui5-field-group-ids': values.fieldGroupIds.length ? values.fieldGroupIds.join(',') : undefined,
        onKeydown,
        onFocusout,
      }, output)
    }
    watch(() => ({ ...props }), value => Object.assign(values, value))
    api = {
      getId: () => controlId.value,
      getDomRef: () => root.value,
      getVisible: () => values.visible ?? true,
      setVisible: value => setProperty('visible', value),
      getMetadata: () => ui5FlexBoxMetadata as Ui5ManagedObjectMetadata,
      isA: name => ui5FlexBoxMetadata.isA(name),
      getModel: (modelName?: string) => modelContext.getModel(modelName),
      setModel(model: Ui5ModelInstance | null | undefined, modelName?: string) {
        modelContext.setModel(model, modelName)
        return api
      },
      hasModel: (modelName?: string) => modelContext.hasModel(modelName),
      getOwnModels: () => modelContext.getOwnModels(),
      getBindingContext: (modelName?: string) => modelContext.getBindingContext(modelName),
      setBindingContext(context: Ui5ModelBindingContext | null | undefined, modelName?: string) {
        modelContext.setBindingContext(context, modelName)
        return api
      },
      getBindingContextPath: (modelName?: string) => modelContext.getBindingContext(modelName)?.getPath(),
      ...styleClassApi,
      getAccessibilityInfo,
      toString: () => `Element sap.m.FlexBox#${controlId.value}`,
      getProperty,
      setProperty,
      getHeight: () => values.height,
      setHeight: value => setProperty('height', value),
      getWidth: () => values.width,
      setWidth: value => setProperty('width', value),
      getDisplayInline: () => values.displayInline,
      setDisplayInline: value => setProperty('displayInline', value),
      getDirection: () => values.direction,
      setDirection: value => setProperty('direction', value),
      getFitContainer: () => values.fitContainer,
      setFitContainer: value => setProperty('fitContainer', value),
      getRenderType: () => values.renderType,
      setRenderType: value => setProperty('renderType', value),
      getJustifyContent: () => values.justifyContent,
      setJustifyContent: value => setProperty('justifyContent', value),
      getAlignItems: () => values.alignItems,
      setAlignItems: value => setProperty('alignItems', value),
      getWrap: () => values.wrap,
      setWrap: value => setProperty('wrap', value),
      getAlignContent: () => values.alignContent,
      setAlignContent: value => setProperty('alignContent', value),
      getBackgroundDesign: () => values.backgroundDesign,
      setBackgroundDesign: value => setProperty('backgroundDesign', value),
      getGap: () => values.gap,
      setGap: value => setProperty('gap', value),
      getRowGap: () => values.rowGap,
      setRowGap: value => setProperty('rowGap', value),
      getColumnGap: () => values.columnGap,
      setColumnGap: value => setProperty('columnGap', value),
      getTooltip: () => values.tooltip,
      setTooltip: value => setProperty('tooltip', value),
      getFieldGroupIds,
      setFieldGroupIds,
      checkFieldGroupIds,
      triggerValidateFieldGroup,
      attachValidateFieldGroup,
      detachValidateFieldGroup,
      fireValidateFieldGroup,
      getItems,
      indexOfItem,
      addItem,
      insertItem,
      removeItem,
      removeAllItems,
      destroyItems,
    }
    withUi5ControlBase(api, ui5FlexBoxMetadata, { instance, modelContext })
    expose(api)
    return render
  },
})
</script>

<style>
.sapMFlexBox {
  display: flex;
  box-sizing: border-box;
}
.sapMFlexBoxInline:not(.sapMFlexBoxFit) {
  display: inline-flex;
}
.sapMFlexBoxFit,
.sapMFlexBoxScroll {
  height: 100%;
}
.sapMFlexBox > .sapMFlexBoxFit {
  height: auto;
}
.sapMFlexBoxBGSolid,
.sapMFlexBoxBGTranslucent {
  background-color: var(--sapGroup_ContentBackground);
}
.sapMFlexBoxBGTransparent {
  background-color: transparent;
}
.sapMFlexItem {
  position: relative;
}
.sapMHBox {
  flex-direction: row;
}
.sapMVBox {
  flex-direction: column;
}
.sapMHBox.sapMFlexBoxReverse {
  flex-direction: row-reverse;
}
.sapMVBox.sapMFlexBoxReverse {
  flex-direction: column-reverse;
}
.sapMFlexBoxJustifyStart {
  justify-content: flex-start;
}
.sapMFlexBoxJustifyEnd {
  justify-content: flex-end;
}
.sapMFlexBoxJustifyCenter {
  justify-content: center;
}
.sapMFlexBoxJustifySpaceBetween {
  justify-content: space-between;
}
.sapMFlexBoxJustifySpaceAround {
  justify-content: space-around;
}
.sapMFlexBoxJustifyInherit {
  justify-content: inherit;
}
.sapMFlexBoxAlignItemsStart {
  align-items: flex-start;
}
.sapMFlexBoxAlignItemsEnd {
  align-items: flex-end;
}
.sapMFlexBoxAlignItemsCenter {
  align-items: center;
}
.sapMFlexBoxAlignItemsBaseline {
  align-items: baseline;
}
.sapMFlexBoxAlignItemsStretch {
  align-items: stretch;
}
.sapMFlexBoxAlignItemsInherit {
  align-items: inherit;
}
.sapMFlexBoxWrapNoWrap {
  flex-wrap: nowrap;
}
.sapMFlexBoxWrapWrap {
  flex-wrap: wrap;
}
.sapMFlexBoxWrapWrapReverse {
  flex-wrap: wrap-reverse;
}
.sapMFlexBoxAlignContentStart {
  align-content: flex-start;
}
.sapMFlexBoxAlignContentEnd {
  align-content: flex-end;
}
.sapMFlexBoxAlignContentCenter {
  align-content: center;
}
.sapMFlexBoxAlignContentSpaceBetween {
  align-content: space-between;
}
.sapMFlexBoxAlignContentSpaceAround {
  align-content: space-around;
}
.sapMFlexBoxAlignContentStretch {
  align-content: stretch;
}
</style>
