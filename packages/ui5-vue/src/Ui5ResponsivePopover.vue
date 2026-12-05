<script setup lang="ts">
import type { VNodeChild } from 'vue'
import type { Ui5ControlEvent } from './ui5ControlBase'
import type { Ui5DialogTitleAlignment } from './ui5Dialog'
import type { Ui5ResponsivePopoverLifecycle, Ui5ResponsivePopoverOpener, Ui5ResponsivePopoverProps, Ui5ResponsivePopoverPublicApi, Ui5ResponsivePopoverSingleAggregation } from './ui5ResponsivePopover'
import { computed, getCurrentInstance, h, isVNode, onBeforeUpdate, provide, reactive, ref, shallowReactive, shallowRef, useId, useSlots, watch } from 'vue'
import Ui5Bar from './Ui5Bar.vue'
import Ui5Button from './Ui5Button.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import Ui5Dialog from './Ui5Dialog.vue'
import { ui5DialogMetadata } from './ui5DialogMetadata'
import { getUi5DeviceSystem } from './ui5DocumentEnvironment'
import Ui5NavContainer from './Ui5NavContainer.vue'
import Ui5Popover from './Ui5Popover.vue'
import { ui5PopoverMetadata } from './ui5PopoverMetadata'
import { appendPopupHeaderAction, flattenPopupNodes, ui5PopupHeaderActionKey } from './ui5PopupHeaderActions'
import { ui5ResponsivePopoverMetadata } from './ui5ResponsivePopoverMetadata'
import Ui5Title from './Ui5Title.vue'
import Ui5Toolbar from './Ui5Toolbar.vue'
import Ui5ToolbarSpacer from './Ui5ToolbarSpacer.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5ResponsivePopoverProps>(), {
  visible: true,
  open: false,
  openBy: null,
  placement: 'Right',
  showHeader: true,
  title: null,
  icon: null,
  modal: null,
  offsetX: null,
  offsetY: null,
  showArrow: true,
  contentWidth: null,
  contentHeight: null,
  horizontalScrolling: true,
  verticalScrolling: true,
  showCloseButton: true,
  resizable: false,
  _autoClose: true,
  _alignEnd: false,
  _ariaModal: true,
  titleAlignment: 'Auto',
  initialFocus: null,
  ariaLabelledBy: () => [],
  ariaDescribedBy: () => [],
})
const emit = defineEmits<{
  'update:open': [value: boolean]
  'update:title': [value: string | null]
  'beforeOpen': [event: Ui5ControlEvent]
  'afterOpen': [event: Ui5ControlEvent]
  'beforeClose': [event: Ui5ControlEvent]
  'afterClose': [event: Ui5ControlEvent]
}>()
const instance = getCurrentInstance()
const slots = useSlots()
const generatedId = useId()
const id = computed(() => props.id || `ui5-responsive-popover-${generatedId}`)
// Device classification is stable for this control's lifetime, as in SAPUI5 init().
const phone = typeof navigator !== 'undefined' && getUi5DeviceSystem(navigator.userAgent) === 'phone'
const popup = ref<InstanceType<typeof Ui5Dialog> | InstanceType<typeof Ui5Popover> | null>(null)
const visible = ref(props.open)
const opener = shallowRef<Ui5ResponsivePopoverOpener | null>(props.openBy)
const closeOrigin = shallowRef<unknown>(null)
const styleClasses = shallowRef<string[]>([])
const properties = ui5ResponsivePopoverMetadata.getAllProperties()
const defaults = ui5ResponsivePopoverMetadata.getPropertyDefaults() as Record<string, unknown>
const values = reactive<Record<string, unknown>>({ ...defaults })
for (const name of Object.keys(properties)) {
  const value = Reflect.get(props, name) ?? instance?.attrs[name] ?? instance?.attrs[name.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)]
  if (value !== undefined)
    values[name] = value ?? defaults[name]
}
const contentOverride = shallowRef<VNodeChild[] | null>(null)
const aggregations = shallowReactive<Partial<Record<Ui5ResponsivePopoverSingleAggregation, VNodeChild>>>({})
const initialFocus = shallowRef(props.initialFocus)
const labelledBy = ref([...props.ariaLabelledBy])
const describedBy = ref([...props.ariaDescribedBy])
let api!: Ui5ResponsivePopoverPublicApi
const capitalize = (name: string) => name[0]!.toUpperCase() + name.slice(1)
function emitProperty(name: string, value: unknown) {
  if (name === 'title') {
    emit('update:title', value as string | null)
    return
  }
  const handler = instance?.vnode.props?.[`onUpdate:${name}`]
  for (const listener of Array.isArray(handler) ? handler : [handler]) {
    if (typeof listener === 'function')
      listener(value)
  }
}
function setProperty(name: string, value: unknown) {
  if (!Object.hasOwn(properties, name))
    throw new Error(`Unknown ResponsivePopover property: ${name}`)
  const next = value ?? defaults[name]
  if (!Object.is(values[name], next)) {
    values[name] = next
    emitProperty(name, next)
  }
  return api
}
watch(() => ({ ...props }), (next, previous) => {
  for (const name of Object.keys(properties)) {
    if (Reflect.get(next, name) !== Reflect.get(previous, name))
      values[name] = Reflect.get(next, name) ?? defaults[name]
  }
})
watch(() => props.open, value => visible.value = value)
watch(() => props.openBy, value => opener.value = value)
watch(() => props.initialFocus, value => initialFocus.value = value)
watch(() => props.ariaLabelledBy, value => labelledBy.value = [...value])
watch(() => props.ariaDescribedBy, value => describedBy.value = [...value])
function resolveOpener() {
  const target = opener.value
  return target && typeof target === 'object' && 'getDomRef' in target ? target.getDomRef() : target
}
function setOpen(value: boolean) {
  if (visible.value !== value) {
    visible.value = value
    emit('update:open', value)
  }
}
function open(target?: Ui5ResponsivePopoverOpener) {
  if (target !== undefined)
    opener.value = target
  closeOrigin.value = null
  setOpen(true)
  return api
}
function close() {
  setOpen(false)
  return api
}
function renderCloseButton() {
  return h(Ui5Button, { 'id': `${id.value}-closeButton`, 'icon': 'sap-icon://decline', 'tooltip': 'Close', 'aria-label': 'Close', 'onPress': (event: { getSource?: () => unknown }) => {
    closeOrigin.value = event.getSource?.() ?? null
    close()
  } })
}
// Slots are not reactive, so a slot added or removed by the parent (e.g. `<template v-if #beginButton>`) would leave the
// computed aggregations stale; every parent re-render bumps this version to re-read them.
const slotVersion = ref(0)
onBeforeUpdate(() => {
  slotVersion.value++
})
function getContent() {
  void slotVersion.value
  return [...(contentOverride.value ?? slots.default?.() ?? [])]
}
function getAggregation(name: Ui5ResponsivePopoverSingleAggregation): VNodeChild {
  void slotVersion.value
  const managed = aggregations[name]
  if (managed !== undefined)
    return managed
  return (name === 'customHeader' ? slots.customHeader?.() ?? slots.header?.() : slots[name]?.()) ?? null
}
const content = computed(getContent)
const customHeader = computed(() => getAggregation('customHeader'))
const subHeader = computed(() => getAggregation('subHeader'))
const footer = computed(() => getAggregation('footer'))
const beginButton = computed(() => getAggregation('beginButton'))
const endButton = computed(() => getAggregation('endButton'))
const hasCustomHeader = computed(() => Array.isArray(customHeader.value) ? customHeader.value.some(Boolean) : Boolean(customHeader.value))
const pageHeaderClose = computed(() => {
  if (!phone || !values.showCloseButton || values.showHeader || hasCustomHeader.value)
    return false
  const nodes = flattenPopupNodes(content.value.filter(isVNode))
  return nodes.length === 1 && nodes[0]?.type === Ui5NavContainer
})
provide(ui5PopupHeaderActionKey, { enabled: pageHeaderClose, render: renderCloseButton })
const ContentNode = (nodeProps: { node: VNodeChild }) => nodeProps.node
function PhoneHeader() {
  if (hasCustomHeader.value) {
    const nodes = Array.isArray(customHeader.value) ? customHeader.value.filter(isVNode) : isVNode(customHeader.value) ? [customHeader.value] : []
    return values.showCloseButton ? appendPopupHeaderAction(nodes, renderCloseButton) : nodes
  }
  return h(Ui5Bar, { id: `${id.value}-intHeader`, titleAlignment: values.titleAlignment as Ui5DialogTitleAlignment }, {
    middle: () => values.title ? h(Ui5Title, { id: `${id.value}-title`, text: String(values.title), level: 'H1' }) : null,
    right: () => values.showCloseButton ? renderCloseButton() : null,
  })
}
function aggregationNode(node: VNodeChild) {
  if (node == null || node === false)
    return null
  return singleControl(node) ?? h(ContentNode, { node })
}
function lifecycle(name: Ui5ResponsivePopoverLifecycle, event: { getParameter?: (name: string) => unknown }) {
  const parameters: Record<string, unknown> = { openBy: phone ? undefined : opener.value }
  if (name === 'beforeClose' || name === 'afterClose')
    parameters.origin = closeOrigin.value ?? event.getParameter?.('origin')
  api[`fire${capitalize(name)}` as 'fireBeforeOpen'](parameters)
}
const childProps = computed(() => {
  const childProperties = (phone ? ui5DialogMetadata : ui5PopoverMetadata).getAllProperties()
  const result = Object.fromEntries(Object.entries(values).filter(([name]) => Object.hasOwn(childProperties, name)))
  return {
    ...result,
    id: `${id.value}-${phone ? 'dialog' : 'popover'}`,
    open: visible.value,
    openBy: resolveOpener(),
    stretch: phone ? true : undefined,
    _autoClose: props._autoClose,
    _alignEnd: props._alignEnd,
    _ariaModal: props._ariaModal,
    initialFocus: initialFocus.value,
    ariaLabelledBy: labelledBy.value,
    ariaDescribedBy: describedBy.value,
    customHeader: phone ? hasCustomHeader.value || values.showHeader ? h(PhoneHeader) : null : aggregationNode(customHeader.value),
    subHeader: aggregationNode(subHeader.value),
    footer: phone
      ? footer.value == null ? null : h(ContentNode, { node: footer.value })
      : beginButton.value || endButton.value
        ? h(Ui5Toolbar, { id: `${id.value}-footer` }, { default: () => [h(Ui5ToolbarSpacer), beginButton.value, endButton.value] })
        : aggregationNode(footer.value),
    beginButton: phone ? singleControl(beginButton.value) : null,
    endButton: phone ? singleControl(endButton.value) : null,
  }
})
function singleControl(node: VNodeChild) {
  if (isVNode(node))
    return node
  return Array.isArray(node) ? flattenPopupNodes(node.filter(isVNode))[0] ?? null : null
}
function nodeId(node: VNodeChild) {
  return isVNode(node) && typeof node.props?.id === 'string' ? node.props.id : null
}
const record: Record<string, unknown> = {
  getId: () => id.value,
  getDomRef: () => popup.value?.getDomRef() ?? null,
  getMetadata: () => ui5ResponsivePopoverMetadata,
  isA: (name: string | string[]) => ui5ResponsivePopoverMetadata.isA(name),
  getProperty: (name: string) => values[name],
  setProperty,
  isPhone: () => phone,
  isOpen: () => visible.value,
  open,
  openBy: open,
  close,
  getContent,
  addContent: (node: VNodeChild) => {
    contentOverride.value = [...getContent().filter(item => item !== node), node]
    return api
  },
  insertContent: (node: VNodeChild, index: number) => {
    const nodes = getContent().filter(item => item !== node)
    nodes.splice(Math.max(0, Math.min(nodes.length, index)), 0, node)
    contentOverride.value = nodes
    return api
  },
  indexOfContent: (node: VNodeChild) => getContent().indexOf(node),
  removeContent: (node: VNodeChild | number | string) => {
    const nodes = getContent()
    const index = typeof node === 'number' ? node : nodes.findIndex(item => typeof node === 'string' ? nodeId(item) === node : item === node)
    if (index < 0 || index >= nodes.length)
      return null
    const [removed] = nodes.splice(index, 1)
    contentOverride.value = nodes
    return removed
  },
  removeAllContent: () => {
    const removed = getContent()
    contentOverride.value = []
    return removed
  },
  destroyContent: () => {
    contentOverride.value = []
    return api
  },
  getInitialFocus: () => typeof initialFocus.value === 'string' ? initialFocus.value : initialFocus.value?.id ?? null,
  setInitialFocus: (value: string | HTMLElement | { getId: () => string } | null) => {
    initialFocus.value = value && typeof value === 'object' && 'getId' in value ? value.getId() : value
    return api
  },
  addStyleClass: (name: string) => {
    styleClasses.value = [...new Set([...styleClasses.value, ...name.split(/\s+/).filter(Boolean)])]
    return api
  },
  removeStyleClass: (name: string) => {
    styleClasses.value = styleClasses.value.filter(value => !name.split(/\s+/).includes(value))
    return api
  },
  hasStyleClass: (name: string) => styleClasses.value.includes(name),
  toggleStyleClass: (name: string, force?: boolean) => force ?? !styleClasses.value.includes(name) ? api.addStyleClass(name) : api.removeStyleClass(name),
}
for (const name of Object.keys(properties)) {
  record[`get${capitalize(name)}`] = () => values[name]
  record[`set${capitalize(name)}`] = (value: unknown) => setProperty(name, value)
}
for (const name of ['customHeader', 'subHeader', 'beginButton', 'endButton', 'footer'] as const) {
  record[`get${capitalize(name)}`] = () => getAggregation(name)
  record[`set${capitalize(name)}`] = (node: VNodeChild) => {
    aggregations[name] = node
    return api
  }
  record[`destroy${capitalize(name)}`] = () => {
    aggregations[name] = null
    return api
  }
}
for (const [name, state] of [['ariaLabelledBy', labelledBy], ['ariaDescribedBy', describedBy]] as const) {
  record[`get${capitalize(name)}`] = () => [...state.value]
  record[`add${capitalize(name)}`] = (value: string | { getId: () => string }) => {
    const valueId = typeof value === 'string' ? value : value.getId()
    if (!state.value.includes(valueId))
      state.value = [...state.value, valueId]
    return api
  }
  record[`indexOf${capitalize(name)}`] = (value: string | { getId: () => string }) => state.value.indexOf(typeof value === 'string' ? value : value.getId())
  record[`remove${capitalize(name)}`] = (value: string | number | { getId: () => string }) => {
    const index = typeof value === 'number' ? value : state.value.indexOf(typeof value === 'string' ? value : value.getId())
    if (index < 0 || index >= state.value.length)
      return null
    return state.value.splice(index, 1)[0]
  }
  record[`removeAll${capitalize(name)}`] = () => {
    const removed = [...state.value]
    state.value = []
    return removed
  }
}
api = withUi5ControlBase(record, ui5ResponsivePopoverMetadata, {
  instance,
  emitEvent: (event) => {
    switch (event.getId()) {
      case 'beforeOpen': emit('beforeOpen', event)
        return true
      case 'afterOpen': emit('afterOpen', event)
        return true
      case 'beforeClose': emit('beforeClose', event)
        return true
      case 'afterClose': emit('afterClose', event)
        return true
      default: return false
    }
  },
}) as unknown as Ui5ResponsivePopoverPublicApi
for (const name of ['addEventDelegate', 'removeEventDelegate'] as const) {
  record[name] = (...args: unknown[]) => {
    const child = popup.value as unknown as Record<string, unknown> | null
    const method = child?.[name]
    if (typeof method === 'function')
      method.apply(child, args)
    return api
  }
}
defineExpose(api)
</script>

<template>
  <component
    :is="phone ? Ui5Dialog : Ui5Popover" ref="popup" v-bind="{ ...$attrs, ...childProps }"
    class="sapMResponsivePopover" :class="styleClasses"
    @update:open="setOpen" @update:title="setProperty('title', $event)"
    @before-open="lifecycle('beforeOpen', $event)" @after-open="lifecycle('afterOpen', $event)"
    @before-close="lifecycle('beforeClose', $event)" @after-close="lifecycle('afterClose', $event)"
  >
    <ContentNode v-for="(contentNode, index) in content" :key="index" :node="contentNode" />
  </component>
</template>
