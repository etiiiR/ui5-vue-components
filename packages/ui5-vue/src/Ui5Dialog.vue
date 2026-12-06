<script setup lang="ts">
import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { CSSProperties, VNode, VNodeChild } from 'vue'
import type { Ui5DialogAggregationName, Ui5DialogAssociationValue, Ui5DialogButtonAssociationTarget, Ui5DialogEvent, Ui5DialogEventHandler, Ui5DialogFocusInfo, Ui5DialogLifecycleEventName, Ui5DialogPropertyName, Ui5DialogProps, Ui5DialogPublicApi, Ui5DialogRole, Ui5DialogValidateFieldGroupEvent, Ui5DialogValidateFieldGroupEventHandler, Ui5DialogValueState } from './ui5Dialog'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5BindingHandle, Ui5BindingInput } from './ui5InputBase'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { useUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import { cloneVNode, computed, getCurrentInstance, isVNode, nextTick, onBeforeUnmount, onMounted, onUpdated, ref, shallowRef, toRaw, useId, useSlots, watch } from 'vue'
import { hasLocalUi5CompactDensity } from './internal/ui5OverlayDensity'
import Ui5OverlayTeleport from './internal/Ui5OverlayTeleport.vue'
import Ui5Button from './Ui5Button.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import DialogButtonNode from './ui5DialogButtonNode'
import Ui5DialogButtons from './ui5DialogButtons'
import DialogButtonSlot from './ui5DialogButtonSlot'
import DialogContentNode from './ui5DialogContentNode'
import { ui5DialogMessages } from './ui5DialogMessages'
import { ui5DialogMetadata } from './ui5DialogMetadata'
import { getUi5DeviceSystem } from './ui5DocumentEnvironment'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import { sapIconRegistry } from './ui5IconRegistry'
import Ui5LocalBusyIndicator from './Ui5LocalBusyIndicator.vue'
import Ui5Toolbar from './Ui5Toolbar.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5DialogProps>(), {
  visible: true,
  blocked: false,
  busy: false,
  busyIndicatorDelay: 1000,
  busyIndicatorSize: 'Medium',
  fieldGroupIds: () => [],
  open: false,
  icon: null,
  title: null,
  showHeader: true,
  type: 'Standard',
  state: 'None',
  role: 'Dialog',
  stretch: false,
  stretchOnPhone: false,
  showFullScreenButton: false,
  contentWidth: null,
  contentHeight: null,
  horizontalScrolling: true,
  verticalScrolling: true,
  resizable: false,
  draggable: false,
  closeOnNavigation: true,
  escapeHandler: null,
  titleAlignment: 'Auto',
  ariaLabelledBy: () => [],
  ariaDescribedBy: () => [],
  initialFocus: null,
  tooltip: null,
  content: undefined,
  buttons: () => [],
  beginButton: null,
  endButton: null,
  footer: null,
  subHeader: null,
  customHeader: null,
})
const emit = defineEmits<{
  'update:open': [value: boolean]
  'update:visible': [value: boolean]
  'update:blocked': [value: boolean]
  'update:busy': [value: boolean]
  'update:busyIndicatorDelay': [value: number]
  'update:busyIndicatorSize': [value: Ui5DialogProps['busyIndicatorSize']]
  'update:fieldGroupIds': [value: string[]]
  'update:tooltip': [value: Ui5ElementTooltip]
  'update:layoutData': [value: unknown]
  'update:title': [value: string | null]
  'update:escapeHandler': [value: Ui5DialogProps['escapeHandler']]
  'update:closeOnNavigation': [value: boolean]
  'update:initialFocus': [value: Ui5DialogProps['initialFocus']]
  'update:leftButton': [value: string | null]
  'update:rightButton': [value: string | null]
  'update:stretch': [value: boolean]
  'update:icon': [value: Ui5DialogProps['icon']]
  'update:showHeader': [value: boolean]
  'update:type': [value: Ui5DialogProps['type']]
  'update:state': [value: Ui5DialogProps['state']]
  'update:role': [value: Ui5DialogRole]
  'update:stretchOnPhone': [value: boolean]
  'update:contentWidth': [value: string | null]
  'update:contentHeight': [value: string | null]
  'update:horizontalScrolling': [value: boolean]
  'update:verticalScrolling': [value: boolean]
  'update:resizable': [value: boolean]
  'update:draggable': [value: boolean]
  'update:titleAlignment': [value: Ui5DialogProps['titleAlignment']]
  'update:showFullScreenButton': [value: boolean]
  'update:ariaLabelledBy': [value: Ui5DialogAssociationValue[]]
  'update:ariaDescribedBy': [value: Ui5DialogAssociationValue[]]
  'update:content': [value: VNodeChild[]]
  'update:buttons': [value: VNode[]]
  'update:beginButton': [value: VNode | null]
  'update:endButton': [value: VNode | null]
  'update:footer': [value: VNodeChild | null]
  'update:subHeader': [value: VNodeChild | null]
  'update:customHeader': [value: VNodeChild | null]
  'beforeOpen': [event: Ui5DialogEvent]
  'afterOpen': [event: Ui5DialogEvent]
  'beforeClose': [event: Ui5DialogEvent]
  'afterClose': [event: Ui5DialogEvent]
  'validateFieldGroup': [event: Ui5DialogValidateFieldGroupEvent]
}>()
const modelContext = useUi5ModelContext()
const messages = useUi5Messages(ui5DialogMessages)
interface DialogObjectBinding {
  binding?: Ui5BindingHandle
  context: Ui5ModelBindingContext
  onChange?: () => void
}
const objectBindings = new Map<string, DialogObjectBinding>()
const openState = ref(false)
const titleState = ref(props.title)
const buttonState = ref<VNode[]>([...(props.buttons ?? [])])
const beginButtonState = shallowRef<VNode | null>(props.beginButton ?? null)
const endButtonState = shallowRef<VNode | null>(props.endButton ?? null)
const footerState = shallowRef<VNodeChild | null>(props.footer)
const subHeaderState = shallowRef<VNodeChild | null>(props.subHeader)
const customHeaderState = shallowRef<VNodeChild | null>(props.customHeader)
const contentOverride = shallowRef<VNodeChild[] | null>(props.content ? [...props.content] : null)
const hasCustomIcon = ref(props.icon != null)
let pendingIconPropEcho: string | null | undefined
const beginButtonInstance = shallowRef<unknown>(null)
const endButtonInstance = shallowRef<unknown>(null)
const closeTrigger = shallowRef<unknown>(null)
const stretchState = ref(props.stretch)
const escapeHandlerState = ref<Ui5DialogProps['escapeHandler']>(props.escapeHandler)
const closeOnNavigationState = ref(props.closeOnNavigation)
const initialFocusState = ref<Ui5DialogProps['initialFocus']>(props.initialFocus)
const isDesktop = ref(typeof window === 'undefined' || window.matchMedia?.('(pointer: fine)').matches !== false)
const leftButtonAssociation = ref<string | null>(null)
const rightButtonAssociation = ref<string | null>(null)
const layoutDataState = shallowRef<unknown>(toRaw(props.layoutData ?? null))
const fieldGroupIdsState = ref([...(props.fieldGroupIds ?? [])])
const ariaLabelledByState = ref([...props.ariaLabelledBy])
const ariaDescribedByState = ref([...props.ariaDescribedBy])
const propertyOverrides = ref<Partial<Pick<Ui5DialogProps, Ui5DialogPropertyName | 'tooltip'>>>({})
const propertyNames: Ui5DialogPropertyName[] = ['visible', 'blocked', 'busy', 'busyIndicatorDelay', 'busyIndicatorSize', 'fieldGroupIds', 'icon', 'title', 'showHeader', 'type', 'state', 'role', 'stretchOnPhone', 'stretch', 'contentWidth', 'contentHeight', 'horizontalScrolling', 'verticalScrolling', 'resizable', 'draggable', 'escapeHandler', 'closeOnNavigation', 'titleAlignment', 'showFullScreenButton']
// Dialog#onBeforeRendering / _hasSingleScrollableContent: a single NavContainer, Page, ScrollContainer, SplitContainer,
// MultiInput or SimpleFixFlex content disables the dialog's own scrolling.
const singleScrollableContent = ref(false)
function detectSingleScrollableContent() {
  const container = typeof document === 'undefined' ? null : document.getElementById(`${controlId.value}-scrollCont`)
  // InvisibleText labels live in the static UI area in SAPUI5, so they are not dialog content here either.
  const children = [...(container?.children ?? [])].filter(child => !child.classList.contains('sapUiInvisibleText'))
  const scrollable = children.length === 1 && ['sapMNav', 'sapMPage', 'sapMScrollCont', 'sapMSplitContainer', 'sapMMultiInput', 'sapUiSimpleFixFlex'].some(name => children[0]!.classList.contains(name))
  if (singleScrollableContent.value !== scrollable)
    singleScrollableContent.value = scrollable
}
onUpdated(detectSingleScrollableContent)
const effectiveProps = computed(() => ({ ...props, ...propertyOverrides.value, title: titleState.value, stretch: stretchState.value, escapeHandler: escapeHandlerState.value, closeOnNavigation: closeOnNavigationState.value }))
for (const propertyName of propertyNames) {
  watch(() => props[propertyName], () => {
    delete propertyOverrides.value[propertyName]
  }, { flush: 'sync' })
}
watch(() => props.tooltip, () => {
  delete propertyOverrides.value.tooltip
}, { flush: 'sync' })
watch(() => props.layoutData, value => layoutDataState.value = toRaw(value ?? null), { flush: 'sync' })
watch(() => props.fieldGroupIds, value => fieldGroupIdsState.value = [...(value ?? [])], { flush: 'sync' })
const isPhone = ref(false)
const isRtl = computed(() => typeof document !== 'undefined' && getComputedStyle(document.documentElement).direction === 'rtl')
const viewportWidth = ref(typeof window === 'undefined' ? 0 : window.innerWidth)
const viewportHeight = ref(typeof window === 'undefined' ? 0 : window.innerHeight)
const dialogTitleHeight = ref(0)
const dialogHeaderSpace = ref(0)
const dialogFooterHeight = ref(0)
const hasVerticalScrollbar = ref(false)
const isStretched = computed(() => stretchState.value || (effectiveProps.value.stretchOnPhone && isPhone.value))
const dialog = ref<HTMLElement | null>(null)
const placeholder = ref<HTMLElement | null>(null)
const compactOverlay = ref(false)
const dialogEventHandlers = new Map<Ui5DialogLifecycleEventName, Array<{ handler: Ui5DialogEventHandler, data: unknown, listener: unknown }>>()
const validateFieldGroupHandlers: Array<{ handler: Ui5DialogValidateFieldGroupEventHandler, data: unknown, listener: unknown }> = []
const busyIndicatorVisible = ref(false)
let busyIndicatorTimer: ReturnType<typeof setTimeout> | undefined
let resizeObserver: ResizeObserver | null = null
let phoneMediaQuery: MediaQueryList | null = null
let desktopMediaQuery: MediaQueryList | null = null
let removeNavigationHook: (() => void) | undefined
const opener = ref<HTMLElement | null>(null)
const manualGeometry = ref<{ left: number, top: number, width: number, height: number } | null>(null)
const centeredPosition = ref<{ left?: number, right?: number, top: number } | null>(null)
let pointerInteraction: { mode: 'move' | 'resize', pointerId: number, startX: number, startY: number, geometry: { left: number, top: number, width: number, height: number } } | null = null
const styleClasses = ref<string[]>([])
const generatedId = useId()
const controlId = computed(() => props.id || generatedId)
const vueRouter = getCurrentInstance()?.appContext.config.globalProperties.$router as { afterEach?: (guard: (to: unknown, from: unknown, failure?: unknown) => void) => () => void } | undefined
const slots = useSlots()
watch(() => props.buttons, value => buttonState.value = [...(value ?? [])])
watch(() => props.beginButton, value => beginButtonState.value = value ?? null)
watch(() => props.endButton, value => endButtonState.value = value ?? null)
watch(() => props.footer, value => footerState.value = value ?? null)
watch(() => props.subHeader, value => subHeaderState.value = value ?? null)
watch(() => props.customHeader, value => customHeaderState.value = value ?? null)
watch(() => props.content, value => contentOverride.value = value ? [...value] : null)
watch(() => props.icon, (value) => {
  if (pendingIconPropEcho === value) {
    pendingIconPropEcho = undefined
    return
  }
  hasCustomIcon.value = value != null
}, { flush: 'sync' })
const hasFooter = computed(() => Boolean(footerState.value || slots.footer || buttonState.value.length || beginButtonState.value || endButtonState.value || slots.buttons || slots.beginButton || slots.endButton))
const stateIcon = computed(() => ({ Success: 'sys-enter-2', Warning: 'alert', Error: 'error', Information: 'information', None: '' })[effectiveProps.value.state])
const headerIcon = computed(() => hasCustomIcon.value ? effectiveProps.value.icon : effectiveProps.value.icon ?? (stateIcon.value ? `sap-icon://${stateIcon.value}` : null))
const headerIconInfo = computed(() => headerIcon.value?.startsWith('sap-icon://') ? sapIconRegistry[headerIcon.value.slice('sap-icon://'.length)] : undefined)
const headerIconImage = computed(() => headerIcon.value && !headerIconInfo.value ? headerIcon.value : null)
const hasCustomHeader = computed(() => Boolean(customHeaderState.value || slots.customHeader || slots.header))
const hasSubHeader = computed(() => Boolean(subHeaderState.value || slots.subHeader))
const hasHeader = computed(() => hasCustomHeader.value || hasSubHeader.value || (effectiveProps.value.showHeader && (titleState.value || headerIcon.value)) || (effectiveProps.value.showFullScreenButton && !isPhone.value))
const renderedCustomHeader = computed(() => {
  const header = customHeaderState.value
  if (!isVNode(header))
    return header
  const childProps = (header.type as { props?: Record<string, unknown> }).props
  if (!childProps || !Object.hasOwn(childProps, 'titleAlignment'))
    return header
  return cloneVNode(header, { titleAlignment: effectiveProps.value.titleAlignment }, true)
})
const stateClass = computed(() => ({
  Success: 'sapMDialogSuccess',
  Warning: 'sapMDialogWarning',
  Error: 'sapMDialogError',
  Information: 'sapMDialogInformation',
  None: '',
}[effectiveProps.value.state]))
const dialogPositionStyle = { left: '50%', top: '50%', transform: 'translate(-50%, -50%) scale(1) translateZ(0)' }
const contentSizedHeight = computed(() => {
  const height = effectiveProps.value.contentHeight
  if (!height || height === 'auto')
    return undefined
  return `calc(${height} + ${dialogFooterHeight.value}px + ${dialogHeaderSpace.value}px)`
})
function manualCssSize(dimension: 'width' | 'height', outerSize: number) {
  if (!dialog.value)
    return `${outerSize}px`
  const style = getComputedStyle(dialog.value)
  if (style.boxSizing === 'border-box')
    return `${outerSize}px`
  const sides = dimension === 'width'
    ? ['paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth']
    : ['paddingTop', 'paddingBottom', 'borderTopWidth', 'borderBottomWidth']
  const extra = sides.reduce((sum, side) => sum + (Number.parseFloat(style[side as keyof CSSStyleDeclaration] as string) || 0), 0)
  return `${Math.max(0, outerSize - extra)}px`
}
const dialogStyle = computed<CSSProperties>(() => manualGeometry.value
  ? { left: manualGeometry.value.left, top: manualGeometry.value.top, width: manualCssSize('width', manualGeometry.value.width), height: manualCssSize('height', manualGeometry.value.height), transform: 'none', boxSizing: 'border-box' }
  : isStretched.value
    ? {
        left: `${isPhone.value ? 0 : Math.round(viewportWidth.value * 0.05)}px`,
        top: `${isPhone.value ? 0 : Math.round(viewportHeight.value * 0.03)}px`,
        transform: 'none',
        width: 'auto',
        height: 'auto',
        maxWidth: `${Math.floor(viewportWidth.value * (isPhone.value ? 1 : 0.9))}px`,
        maxHeight: `${Math.max(0, Math.round(viewportHeight.value * (isPhone.value ? 1 : 0.94)) - dialogHeaderSpace.value)}px`,
      }
    : centeredPosition.value
      ? { left: centeredPosition.value.left === undefined ? 'auto' : `${centeredPosition.value.left}px`, right: centeredPosition.value.right === undefined ? 'auto' : `${centeredPosition.value.right}px`, top: `${centeredPosition.value.top}px`, transform: 'scale(1) translateZ(0)', boxSizing: 'border-box', width: effectiveProps.value.contentWidth || undefined, minWidth: viewportWidth.value && viewportWidth.value < 320 ? '100%' : '20rem', maxWidth: viewportWidth.value ? `${Math.round(viewportWidth.value * 0.9)}px` : '90vw', maxHeight: `${Math.floor(viewportHeight.value * 0.94)}px`, height: contentSizedHeight.value }
      : { ...dialogPositionStyle, boxSizing: 'border-box', width: effectiveProps.value.contentWidth || undefined, minWidth: viewportWidth.value && viewportWidth.value < 320 ? '100%' : '20rem', maxWidth: viewportWidth.value ? `${Math.round(viewportWidth.value * 0.9)}px` : '90vw', maxHeight: `${Math.floor(viewportHeight.value * 0.94)}px`, height: contentSizedHeight.value })
const hasDragAndResizeHandle = computed(() => (effectiveProps.value.draggable || effectiveProps.value.resizable) && !isStretched.value)
/** Dialog renderer: draggable / resizable dialogs describe how to reach and use the drag and resize handle. */
const dragAndResizeTexts = computed(() => {
  const { draggable, resizable } = effectiveProps.value
  return draggable && resizable
    ? { label: messages.value.moveAndResize, tabTo: messages.value.tabToMoveAndResize, keys: messages.value.keysMoveAndResize }
    : draggable
      ? { label: messages.value.move, tabTo: messages.value.tabToMove, keys: messages.value.keysMove }
      : { label: messages.value.resize, tabTo: messages.value.tabToResize, keys: messages.value.keysResize }
})
const describedBy = computed(() => [
  ...(hasDragAndResizeHandle.value ? [`${controlId.value}-ariaDescribedbyText`] : []),
  ...ariaDescribedByState.value.map(associationId).filter(Boolean),
].join(' ') || undefined)
const labelledBy = computed(() => {
  const ids = ariaLabelledByState.value.map(associationId).filter(Boolean)
  const titleId = `${controlId.value}-title`
  if (hasHeader.value && !hasCustomHeader.value && titleState.value && !ids.includes(titleId))
    ids.unshift(titleId)
  return ids.join(' ') || undefined
})
const dialogRole = computed<Ui5DialogRole>(() => effectiveProps.value.state === 'Warning' || effectiveProps.value.state === 'Error' ? 'AlertDialog' : effectiveProps.value.role)
const dialogClasses = computed(() => [
  'sapMDialog',
  'sapMDialog-CTX',
  'sapMPopup-CTX',
  'sapMDialogOpen',
  busyIndicatorVisible.value && 'sapUiLocalBusy',
  hasSubHeader.value && 'sapMDialogWithSubHeader',
  stateClass.value,
  !hasHeader.value && 'sapMDialog-NoHeader',
  !hasFooter.value && 'sapMDialog-NoFooter',
  isStretched.value && 'sapMDialogStretched',
  hasVerticalScrollbar.value && 'sapMDialogVerticalScrollIncluded',
  effectiveProps.value.resizable && !isStretched.value && 'sapMDialogResizable',
  effectiveProps.value.draggable && !isStretched.value && 'sapMDialogDraggable',
  effectiveProps.value.type === 'Message' && 'sapMMessageDialog',
  (!effectiveProps.value.verticalScrolling || singleScrollableContent.value) && 'sapMDialogVerScrollDisabled',
  (!effectiveProps.value.horizontalScrolling || singleScrollableContent.value) && 'sapMDialogHorScrollDisabled',
  ...styleClasses.value,
].filter(Boolean))
let publicApi!: Ui5DialogPublicApi
watch(() => props.open, (value) => {
  if (value)
    show()
  else
    hide()
})
watch(() => props.escapeHandler, value => escapeHandlerState.value = value)
watch(() => props.closeOnNavigation, value => closeOnNavigationState.value = value)
watch(() => props.initialFocus, value => initialFocusState.value = value)
watch(() => props.title, value => titleState.value = value)
watch(() => props.stretch, value => stretchState.value = value)
watch(isStretched, () => nextTick(syncHeaderPadding), { flush: 'post' })
watch([hasHeader, hasSubHeader, hasFooter], () => {
  if (openState.value)
    observeHeaderSize()
}, { flush: 'post' })
watch(() => props.ariaLabelledBy, value => ariaLabelledByState.value = [...value])
watch(() => props.ariaDescribedBy, value => ariaDescribedByState.value = [...value])
watch([() => effectiveProps.value.busy, () => effectiveProps.value.busyIndicatorDelay, openState], scheduleBusyIndicator, { immediate: true })
onMounted(() => {
  syncPhoneState()
  removeNavigationHook = vueRouter?.afterEach?.((_to, _from, failure) => {
    if (!failure && closeOnNavigationState.value)
      hide()
  })
  window.addEventListener('resize', syncHeaderPadding)
  if (props.open)
    show()
})
onBeforeUnmount(() => {
  if (busyIndicatorTimer)
    clearTimeout(busyIndicatorTimer)
  window.removeEventListener('resize', syncHeaderPadding)
  removeNavigationHook?.()
  stopPointerInteraction()
  phoneMediaQuery?.removeEventListener('change', onPhoneMediaChange)
  desktopMediaQuery?.removeEventListener('change', onDesktopMediaChange)
  resizeObserver?.disconnect()
  for (const objectBinding of objectBindings.values()) {
    objectBinding.binding?.detachChange?.(objectBinding.onChange ?? (() => undefined))
    objectBinding.binding?.destroy?.()
  }
  objectBindings.clear()
})

function scheduleBusyIndicator() {
  if (busyIndicatorTimer)
    clearTimeout(busyIndicatorTimer)
  busyIndicatorTimer = undefined
  busyIndicatorVisible.value = false
  if (!openState.value || !effectiveProps.value.busy)
    return
  const delay = Math.max(0, effectiveProps.value.busyIndicatorDelay ?? 1000)
  busyIndicatorTimer = setTimeout(() => {
    busyIndicatorVisible.value = true
    busyIndicatorTimer = undefined
  }, delay)
}

function onPhoneMediaChange(event: MediaQueryListEvent) {
  isPhone.value = event.matches
}
function onDesktopMediaChange(event: MediaQueryListEvent) {
  isDesktop.value = event.matches
}
function syncPhoneState() {
  if (typeof window.matchMedia !== 'function')
    return
  phoneMediaQuery = window.matchMedia('(max-width: 600px)')
  isPhone.value = phoneMediaQuery.matches
  phoneMediaQuery.addEventListener('change', onPhoneMediaChange)
  desktopMediaQuery = window.matchMedia('(pointer: fine)')
  isDesktop.value = desktopMediaQuery.matches
  desktopMediaQuery.addEventListener('change', onDesktopMediaChange)
}

function associationId(value: Ui5DialogAssociationValue) {
  return typeof value === 'string' ? value : value.getId()
}
function getAssociation(name: 'ariaLabelledBy' | 'ariaDescribedBy') {
  return (name === 'ariaLabelledBy' ? ariaLabelledByState.value : ariaDescribedByState.value).map(associationId)
}
function addAssociation(name: 'ariaLabelledBy' | 'ariaDescribedBy', value: Ui5DialogAssociationValue) {
  const values = name === 'ariaLabelledBy' ? ariaLabelledByState.value : ariaDescribedByState.value
  const id = associationId(value)
  if (!values.some(current => associationId(current) === id)) {
    const next = [...values, value]
    if (name === 'ariaLabelledBy')
      ariaLabelledByState.value = next
    else
      ariaDescribedByState.value = next
    ;(emit as (event: string, value: unknown) => void)(`update:${name}`, next)
  }
  return publicApi
}
function removeAssociation(name: 'ariaLabelledBy' | 'ariaDescribedBy', value: Ui5DialogAssociationValue | number) {
  const values = name === 'ariaLabelledBy' ? ariaLabelledByState.value : ariaDescribedByState.value
  const index = typeof value === 'number' ? value : values.findIndex(current => associationId(current) === associationId(value))
  if (index < 0 || index >= values.length)
    return null
  const next = [...values]
  const [removed] = next.splice(index, 1)
  if (name === 'ariaLabelledBy')
    ariaLabelledByState.value = next
  else
    ariaDescribedByState.value = next
  ;(emit as (event: string, value: unknown) => void)(`update:${name}`, next)
  return removed ? associationId(removed) : null
}
function removeAllAssociations(name: 'ariaLabelledBy' | 'ariaDescribedBy') {
  const removed = getAssociation(name)
  if (name === 'ariaLabelledBy')
    ariaLabelledByState.value = []
  else
    ariaDescribedByState.value = []
  ;(emit as (event: string, value: unknown) => void)(`update:${name}`, [])
  return removed
}
function attachDialogEvent(type: Ui5DialogLifecycleEventName, args: unknown[]) {
  const [dataOrHandler, handlerOrListener, explicitListener] = args
  const hasData = typeof dataOrHandler !== 'function'
  const handler = (hasData ? handlerOrListener : dataOrHandler) as Ui5DialogEventHandler
  if (typeof handler !== 'function')
    return publicApi
  const registrations = dialogEventHandlers.get(type) ?? []
  registrations.push({ handler, data: hasData ? dataOrHandler : undefined, listener: (hasData ? explicitListener : handlerOrListener) ?? publicApi })
  dialogEventHandlers.set(type, registrations)
  return publicApi
}
function detachDialogEvent(type: Ui5DialogLifecycleEventName, handler: Ui5DialogEventHandler, listener: unknown = publicApi) {
  const registrations = dialogEventHandlers.get(type)
  const index = registrations?.findIndex(registration => registration.handler === handler && registration.listener === listener) ?? -1
  if (index >= 0) {
    registrations!.splice(index, 1)
    if (!registrations!.length)
      dialogEventHandlers.delete(type)
  }
  return publicApi
}
function makeEvent(type: Ui5DialogEvent['type'], origin: unknown = null) {
  let prevented = false
  const parameters = Object.freeze({ origin })
  const event: Ui5DialogEvent = {
    type,
    target: publicApi,
    parameters,
    getId: () => type,
    getSource: () => publicApi,
    getParameter: name => parameters[name],
    getParameters: () => parameters,
    preventDefault: () => { prevented = true },
    isDefaultPrevented: () => prevented,
  }
  if (type === 'beforeOpen')
    emit('beforeOpen', event)
  else if (type === 'afterOpen')
    emit('afterOpen', event)
  else if (type === 'beforeClose')
    emit('beforeClose', event)
  else
    emit('afterClose', event)
  for (const registration of [...(dialogEventHandlers.get(type) ?? [])]) {
    try {
      registration.handler.call(registration.listener ?? publicApi, event, registration.data)
    }
    catch (error) {
      console.error(`EventProvider.fireEvent: Event Listener for event '${type}' failed during execution.`, error)
    }
  }
  return event
}
function show() {
  if (openState.value)
    return publicApi
  const before = makeEvent('beforeOpen')
  if (before.isDefaultPrevented()) {
    emit('update:open', false)
    return publicApi
  }
  closeTrigger.value = null
  opener.value = dialog.value?.ownerDocument.activeElement instanceof HTMLElement ? dialog.value.ownerDocument.activeElement as HTMLElement : document.activeElement instanceof HTMLElement ? document.activeElement : null
  compactOverlay.value = hasLocalUi5CompactDensity(placeholder.value) || hasLocalUi5CompactDensity(opener.value)
  openState.value = true
  nextTick(() => {
    observeHeaderSize()
    const initialId = typeof initialFocusState.value === 'string' ? initialFocusState.value : initialFocusState.value?.getId()
    const initialTarget = initialId ? dialog.value?.querySelector<HTMLElement>(`#${CSS.escape(initialId)}`) : null
    const footerTarget = dialog.value?.querySelector<HTMLElement>('.sapMDialogFooter button:not([disabled])')
    const focusTarget = initialTarget ?? footerTarget ?? dialog.value?.querySelector<HTMLElement>('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])')
    // UI5 keeps the mobile keyboard closed until the user explicitly focuses an input.
    const desktopDevice = typeof navigator === 'undefined' || getUi5DeviceSystem(navigator.userAgent) === 'desktop'
    const realTarget = !desktopDevice && focusTarget && /^(?:input|textarea|select)$/i.test(focusTarget.tagName) ? dialog.value : focusTarget
    realTarget?.focus()
    if (!dialog.value?.contains(dialog.value.ownerDocument.activeElement))
      dialog.value?.focus()
    makeEvent('afterOpen')
  })
  emit('update:open', true)
  return publicApi
}
async function syncHeaderPadding() {
  viewportWidth.value = window.innerWidth
  viewportHeight.value = window.innerHeight
  const element = dialog.value
  if (!element)
    return
  const titleGroup = element.querySelector<HTMLElement>('.sapMDialogTitleGroup')
  const header = titleGroup?.querySelector<HTMLElement>('.sapMIBar')
  const subHeader = element.querySelector<HTMLElement>('.sapMDialogSubHeader')
  const footer = element.querySelector<HTMLElement>('.sapMDialogFooter')
  const section = element.querySelector<HTMLElement>('.sapMDialogSection')
  const headerHeight = header?.getBoundingClientRect().height ?? titleGroup?.getBoundingClientRect().height ?? 0
  const subHeaderHeight = subHeader?.getBoundingClientRect().height ?? 0
  dialogTitleHeight.value = headerHeight
  dialogFooterHeight.value = footer?.getBoundingClientRect().height ?? 0
  dialogHeaderSpace.value = headerHeight + subHeaderHeight
  element.style.paddingTop = `${dialogHeaderSpace.value}px`
  // A fixed content height includes the measured chrome. Center the resulting size after Vue applies it.
  if (contentSizedHeight.value)
    await nextTick()
  if (dialog.value !== element)
    return
  hasVerticalScrollbar.value = Boolean(section && section.scrollHeight > section.clientHeight)
  if (manualGeometry.value || isStretched.value) {
    centeredPosition.value = null
  }
  else {
    const dialogRect = element.getBoundingClientRect()
    const outerWidth = Math.round(dialogRect.width)
    const outerHeight = Math.round(dialogRect.height)
    centeredPosition.value = {
      ...(isRtl.value ? { right: Math.round((window.innerWidth - outerWidth) / 2) } : { left: Math.round((window.innerWidth - outerWidth) / 2) }),
      top: Math.round((window.innerHeight - outerHeight) / 2),
    }
  }
}
function observeHeaderSize() {
  const dialogElement = dialog.value
  if (!dialogElement)
    return
  syncHeaderPadding()
  resizeObserver?.disconnect()
  if (typeof ResizeObserver === 'undefined') {
    resizeObserver = null
    return
  }
  const titleGroup = dialog.value?.querySelector<HTMLElement>('.sapMDialogTitleGroup')
  const subHeader = dialog.value?.querySelector<HTMLElement>('.sapMDialogSubHeader')
  const footer = dialog.value?.querySelector<HTMLElement>('.sapMDialogFooter')
  const content = dialog.value?.querySelector<HTMLElement>('.sapMDialogScrollCont')
  resizeObserver = new ResizeObserver(syncHeaderPadding)
  resizeObserver.observe(dialogElement)
  if (titleGroup)
    resizeObserver.observe(titleGroup)
  if (subHeader)
    resizeObserver.observe(subHeader)
  if (footer)
    resizeObserver.observe(footer)
  if (content)
    resizeObserver.observe(content)
}
function hide() {
  if (!openState.value)
    return publicApi
  const origin = closeTrigger.value ?? null
  const before = makeEvent('beforeClose', origin)
  if (before.isDefaultPrevented()) {
    emit('update:open', true)
    return publicApi
  }
  openState.value = false
  resizeObserver?.disconnect()
  resizeObserver = null
  emit('update:open', false)
  nextTick(() => {
    opener.value?.focus()
    makeEvent('afterClose', origin)
  })
  return publicApi
}
function focusables() {
  return [...(dialog.value?.querySelectorAll<HTMLElement>('button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])') ?? [])].filter(element => !element.hidden && element.getAttribute('aria-hidden') !== 'true')
}
function onKeydown(event: KeyboardEvent) {
  if (event.target === dialog.value && event.key === 'Enter' && fieldGroupIdsState.value.length)
    triggerValidateFieldGroup(fieldGroupIdsState.value)
  if (event.target === dialog.value?.querySelector('.sapMDialogDragAndResizeHandler') && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
    if ((event.shiftKey && !effectiveProps.value.resizable) || (!event.shiftKey && !effectiveProps.value.draggable))
      return
    const resizing = event.shiftKey
    event.preventDefault()
    event.stopPropagation()
    const rect = dialog.value.getBoundingClientRect()
    const current = manualGeometry.value ?? { left: rect.left, top: rect.top, width: rect.width, height: rect.height }
    const step = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
    const delta = event.key === 'ArrowLeft' ? { x: -step, y: 0 } : event.key === 'ArrowRight' ? { x: step, y: 0 } : event.key === 'ArrowUp' ? { x: 0, y: -step } : { x: 0, y: step }
    if (resizing) {
      applyManualGeometry({
        ...current,
        width: Math.max(240, Math.min(window.innerWidth - current.left, current.width + delta.x)),
        height: Math.max(120, Math.min(window.innerHeight - current.top, current.height + delta.y)),
      }, true)
    }
    else {
      applyManualGeometry({
        ...current,
        left: Math.max(0, Math.min(window.innerWidth - current.width, current.left + delta.x)),
        top: Math.max(0, Math.min(window.innerHeight - current.height, current.top + delta.y)),
      })
    }
    return
  }
  if (effectiveProps.value.showFullScreenButton && !hasCustomHeader.value && !isPhone.value && event.key.toLowerCase() === 'f' && event.shiftKey && event.ctrlKey) {
    event.preventDefault()
    event.stopPropagation()
    toggleFullscreen()
    return
  }
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    closeTrigger.value = null
    if (escapeHandlerState.value) {
      new Promise<void>((resolve, reject) => escapeHandlerState.value!({ resolve, reject }))
        .then(() => hide())
        .catch(() => {})
    }
    else {
      hide()
    }
    return
  }
  if (event.key !== 'Tab')
    return
  const targets = focusables()
  if (!targets.length) {
    event.preventDefault()
    dialog.value?.focus()
    return
  }
  const first = targets[0]!
  const last = targets[targets.length - 1]!
  if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.value)) {
    event.preventDefault()
    last.focus()
  }
  else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}
function onFieldGroupFocusout(event: FocusEvent) {
  if (!fieldGroupIdsState.value.length)
    return
  const target = event.relatedTarget instanceof Element
    ? event.relatedTarget.closest<HTMLElement>('[data-ui5-field-group-ids]')
    : null
  const targetGroups = target?.dataset.ui5FieldGroupIds?.split(',') ?? []
  const leavingGroups = fieldGroupIdsState.value.filter(group => !targetGroups.includes(group))
  if (leavingGroups.length)
    triggerValidateFieldGroup(leavingGroups)
}
function setBeginButtonInstance(instance: unknown) {
  beginButtonInstance.value = instance
}
function setEndButtonInstance(instance: unknown) {
  endButtonInstance.value = instance
}
function captureCloseTrigger(event: Event) {
  if (!(event.target instanceof Element))
    return
  const button = event.target.closest<HTMLElement>('.sapMDialogBeginButton, .sapMDialogEndButton')
  if (!button)
    return
  closeTrigger.value = button.classList.contains('sapMDialogBeginButton')
    ? beginButtonInstance.value ?? beginButtonState.value ?? button
    : endButtonInstance.value ?? endButtonState.value ?? button
}
function startPointerInteraction(event: PointerEvent, mode: 'move' | 'resize') {
  if (isStretched.value || event.button !== 0 || !dialog.value)
    return
  if (mode === 'move' && (!effectiveProps.value.draggable || (event.target instanceof Element && event.target.closest('button,input,a,[role="button"],.sapMDialogSubHeader'))))
    return
  if (mode === 'resize' && !effectiveProps.value.resizable)
    return
  const rect = dialog.value.getBoundingClientRect()
  pointerInteraction = { mode, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, geometry: manualGeometry.value ?? { left: rect.left, top: rect.top, width: rect.width, height: rect.height } }
  dialog.value.classList.add('sapMDialogDisableSelection')
  window.addEventListener('pointermove', onPointerMove, { passive: false })
  window.addEventListener('pointerup', onPointerUp)
  window.addEventListener('pointercancel', onPointerUp)
  event.preventDefault()
  event.stopPropagation()
}
function onPointerMove(event: PointerEvent) {
  if (!pointerInteraction || event.pointerId !== pointerInteraction.pointerId)
    return
  event.preventDefault()
  const { mode, startX, startY, geometry } = pointerInteraction
  const deltaX = event.clientX - startX
  const deltaY = event.clientY - startY
  if (mode === 'move') {
    applyManualGeometry({
      ...geometry,
      left: Math.max(0, Math.min(window.innerWidth - geometry.width, geometry.left + deltaX)),
      top: Math.max(0, Math.min(window.innerHeight - geometry.height, geometry.top + deltaY)),
    })
    return
  }
  const resizeDialog = dialog.value
  if (!resizeDialog)
    return
  const isRtl = document.documentElement.classList.contains('sapUiRtl') || getComputedStyle(resizeDialog).direction === 'rtl'
  if (isRtl) {
    const rightEdge = geometry.left + geometry.width
    const width = Math.max(240, Math.min(rightEdge, geometry.width + startX - event.clientX))
    applyManualGeometry({
      ...geometry,
      left: rightEdge - width,
      width,
      height: Math.max(120, Math.min(window.innerHeight - geometry.top, geometry.height + deltaY)),
    }, true)
    return
  }
  applyManualGeometry({
    ...geometry,
    width: Math.max(240, Math.min(window.innerWidth - geometry.left, geometry.width + deltaX)),
    height: Math.max(120, Math.min(window.innerHeight - geometry.top, geometry.height + deltaY)),
  }, true)
}
function applyManualGeometry(geometry: { left: number, top: number, width: number, height: number }, resizing = false) {
  manualGeometry.value = geometry
  if (!dialog.value)
    return
  const section = dialog.value.querySelector<HTMLElement>('.sapMDialogSection')
  if (section && resizing)
    section.style.height = `${Math.max(0, geometry.height - dialogHeaderSpace.value - dialogFooterHeight.value)}px`
  else if (section)
    section.style.removeProperty('height')
  dialog.value.style.removeProperty('translate')
  dialog.value.style.inset = 'auto'
  dialog.value.style.left = `${geometry.left}px`
  dialog.value.style.top = `${geometry.top}px`
  dialog.value.style.width = manualCssSize('width', geometry.width)
  dialog.value.style.height = manualCssSize('height', geometry.height)
  dialog.value.style.transform = 'none'
}
function onPointerUp(event: PointerEvent) {
  if (pointerInteraction && event.pointerId !== pointerInteraction.pointerId)
    return
  stopPointerInteraction()
}
function stopPointerInteraction() {
  dialog.value?.classList.remove('sapMDialogDisableSelection')
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerup', onPointerUp)
  window.removeEventListener('pointercancel', onPointerUp)
  pointerInteraction = null
}
function setTitle(value: string | null) {
  titleState.value = value
  emit('update:title', value)
  return publicApi
}
function setIcon(value: string | null) {
  hasCustomIcon.value = true
  return setProperty('icon', value)
}
function setState(value: Ui5DialogValueState) {
  if (!isValidPropertyValue('state', value))
    return publicApi
  setProperty('state', value)
  if (!hasCustomIcon.value) {
    const icon = value === 'None' ? '' : `sap-icon://${({ Success: 'sys-enter-2', Warning: 'alert', Error: 'error', Information: 'information' } as const)[value]}`
    setProperty('icon', icon)
  }
  return publicApi
}
function getProperty<Name extends Ui5DialogPropertyName>(name: Name): Ui5DialogProps[Name] {
  if (name === 'fieldGroupIds')
    return [...fieldGroupIdsState.value] as Ui5DialogProps[Name]
  if (name === 'role')
    return (propertyOverrides.value.role ?? effectiveProps.value.role) as Ui5DialogProps[Name]
  if (name === 'title')
    return titleState.value as Ui5DialogProps[Name]
  if (name === 'stretch')
    return stretchState.value as Ui5DialogProps[Name]
  if (name === 'escapeHandler')
    return escapeHandlerState.value as Ui5DialogProps[Name]
  if (name === 'closeOnNavigation')
    return closeOnNavigationState.value as Ui5DialogProps[Name]
  return (propertyOverrides.value[name] ?? effectiveProps.value[name]) as Ui5DialogProps[Name]
}
function setProperty<Name extends Ui5DialogPropertyName>(name: Name, value: Ui5DialogProps[Name]) {
  const metadata = ui5DialogMetadata.getProperty(name) ?? ui5DialogMetadata.getManagedProperty(name)
  if (!metadata || !isValidPropertyValue(name, value))
    return publicApi
  if (name === 'title')
    return setTitle(value as string | null)
  if (name === 'fieldGroupIds')
    return setFieldGroupIds(value as string[])
  if (name === 'stretch')
    return setStretch(value as boolean)
  if (name === 'escapeHandler')
    return setEscapeHandler(value as Ui5DialogProps['escapeHandler'])
  if (name === 'closeOnNavigation')
    return setCloseOnNavigation(value as boolean)
  if (name === 'icon') {
    pendingIconPropEcho = value as string | null
    void nextTick(() => {
      if (pendingIconPropEcho === value)
        pendingIconPropEcho = undefined
    })
  }
  propertyOverrides.value[name] = value as never
  ;(emit as (event: string, value: unknown) => void)(`update:${name}`, value)
  return publicApi
}
function setTooltip(value: Ui5ElementTooltip) {
  const normalized = value ?? null
  propertyOverrides.value = { ...propertyOverrides.value, tooltip: normalized }
  emit('update:tooltip', normalized)
  return publicApi
}
function setLayoutData(value: unknown) {
  layoutDataState.value = toRaw(value ?? null)
  emit('update:layoutData', layoutDataState.value)
  return publicApi
}
function getAggregation(name: Ui5DialogAggregationName, defaultForCreation?: unknown) {
  let value: unknown
  switch (name) {
    case 'content':
      value = getContent()
      break
    case 'buttons':
      value = getButtons()
      break
    case 'beginButton':
      value = beginButtonState.value
      break
    case 'endButton':
      value = endButtonState.value
      break
    case 'footer':
      value = footerState.value
      break
    case 'subHeader':
      value = subHeaderState.value
      break
    case 'customHeader':
      value = customHeaderState.value
      break
    case 'tooltip':
      value = effectiveProps.value.tooltip ?? null
      break
    case 'layoutData':
      value = layoutDataState.value
      break
  }
  if (value == null && defaultForCreation != null)
    return defaultForCreation
  return value
}
function setAggregation(name: Ui5DialogAggregationName, value: unknown) {
  switch (name) {
    case 'content': return setContent(Array.isArray(value) ? value as VNodeChild[] : value == null ? [] : [value as VNodeChild])
    case 'buttons': return setButtons(Array.isArray(value) ? value as VNode[] : value == null ? [] : [value as VNode])
    case 'beginButton': return publicApi.setBeginButton(value as VNode | null)
    case 'endButton': return publicApi.setEndButton(value as VNode | null)
    case 'footer': return publicApi.setFooter(value as VNodeChild | null)
    case 'subHeader': return publicApi.setSubHeader(value as VNodeChild | null)
    case 'customHeader': return publicApi.setCustomHeader(value as VNodeChild | null)
    case 'tooltip': return setTooltip(value as Ui5ElementTooltip)
    case 'layoutData': return setLayoutData(value)
  }
}
function destroyAggregation(name: Ui5DialogAggregationName) {
  switch (name) {
    case 'content': return destroyContent()
    case 'buttons': return destroyButtons()
    case 'beginButton': return publicApi.setBeginButton(null)
    case 'endButton': return publicApi.setEndButton(null)
    case 'footer': return publicApi.destroyFooter()
    case 'subHeader': return publicApi.destroySubHeader()
    case 'customHeader': return publicApi.destroyCustomHeader()
    case 'tooltip': return publicApi.destroyTooltip()
    case 'layoutData': return publicApi.destroyLayoutData()
  }
}
function isValidPropertyValue(name: Ui5DialogPropertyName, value: unknown) {
  const metadata = ui5DialogMetadata.getProperty(name)
  if (name === 'fieldGroupIds')
    return Array.isArray(value) && value.every(id => typeof id === 'string')
  if (metadata?.type === 'boolean')
    return typeof value === 'boolean'
  if (name === 'busyIndicatorDelay')
    return Number.isInteger(value) && Number(value) >= 0
  if (name === 'busyIndicatorSize')
    return ['Auto', 'Large', 'Medium', 'Small', 'Section'].includes(String(value))
  if (name === 'escapeHandler')
    return value == null || typeof value === 'function'
  if (value == null)
    return name === 'icon' || name === 'contentWidth' || name === 'contentHeight'
  if (name === 'type')
    return value === 'Standard' || value === 'Message'
  if (name === 'state')
    return ['None', 'Success', 'Warning', 'Error', 'Information'].includes(String(value))
  if (name === 'role')
    return value === 'Dialog' || value === 'AlertDialog'
  if (name === 'titleAlignment')
    return ['None', 'Auto', 'Start', 'Center'].includes(String(value))
  return typeof value === 'string'
}
function setEscapeHandler(value: Ui5DialogProps['escapeHandler']) {
  escapeHandlerState.value = value
  emit('update:escapeHandler', value)
  return publicApi
}
function setCloseOnNavigation(value: boolean) {
  closeOnNavigationState.value = value
  emit('update:closeOnNavigation', value)
  return publicApi
}
function getInitialFocus() {
  const value = initialFocusState.value
  return typeof value === 'string' ? value : value?.getId() ?? null
}
function setInitialFocus(value: Ui5DialogProps['initialFocus']) {
  initialFocusState.value = value
  emit('update:initialFocus', value)
  return publicApi
}
function getButtonAssociationId(target: Ui5DialogButtonAssociationTarget) {
  if (typeof target === 'string')
    return target
  if (typeof HTMLElement !== 'undefined' && target instanceof HTMLElement)
    return target.id || null
  if (isVNode(target))
    return typeof target.props?.id === 'string' ? target.props.id : null
  return target && 'getId' in target && typeof target.getId === 'function' ? target.getId() : null
}
function setButtonAssociation(name: 'leftButton' | 'rightButton', target: Ui5DialogButtonAssociationTarget) {
  const id = getButtonAssociationId(target)
  const isLeft = name === 'leftButton'
  if (isLeft)
    publicApi.setBeginButton(isVNode(target) ? target : null)
  else
    publicApi.setEndButton(isVNode(target) ? target : null)
  if (isLeft) {
    leftButtonAssociation.value = id
    emit('update:leftButton', id)
  }
  else {
    rightButtonAssociation.value = id
    emit('update:rightButton', id)
  }
  return publicApi
}
function setFieldGroupIds(ids: string[]) {
  fieldGroupIdsState.value = [...ids]
  emit('update:fieldGroupIds', [...fieldGroupIdsState.value])
  return publicApi
}
function checkFieldGroupIds(value?: string | string[]) {
  const expected = typeof value === 'string' ? (value ? value.split(',') : []) : value
  if (Array.isArray(expected))
    return expected.every(id => fieldGroupIdsState.value.includes(id))
  return fieldGroupIdsState.value.length > 0
}
function triggerValidateFieldGroup(ids: string[]) {
  fireValidateFieldGroup({ fieldGroupIds: ids })
}
function attachValidateFieldGroup(dataOrHandler: unknown, handlerOrListener?: unknown, explicitListener?: unknown) {
  const hasData = typeof dataOrHandler !== 'function'
  const handler = (hasData ? handlerOrListener : dataOrHandler) as Ui5DialogValidateFieldGroupEventHandler
  if (typeof handler !== 'function')
    return publicApi
  validateFieldGroupHandlers.push({ handler, data: hasData ? dataOrHandler : undefined, listener: (hasData ? explicitListener : handlerOrListener) ?? publicApi })
  return publicApi
}
function detachValidateFieldGroup(handler: Ui5DialogValidateFieldGroupEventHandler, listener: unknown = publicApi) {
  const index = validateFieldGroupHandlers.findIndex(registration => registration.handler === handler && registration.listener === listener)
  if (index >= 0)
    validateFieldGroupHandlers.splice(index, 1)
  return publicApi
}
function fireValidateFieldGroup(input: { fieldGroupIds: string[] }) {
  const fieldGroupIds = Object.freeze([...input.fieldGroupIds])
  const parameters = Object.freeze({ fieldGroupIds })
  let defaultPrevented = false
  const event: Ui5DialogValidateFieldGroupEvent = {
    type: 'validateFieldGroup',
    target: publicApi,
    parameters,
    getId: () => 'validateFieldGroup',
    getSource: () => publicApi,
    getParameter: () => fieldGroupIds,
    getParameters: () => parameters,
    preventDefault: () => { defaultPrevented = true },
    isDefaultPrevented: () => defaultPrevented,
  }
  emit('validateFieldGroup', event)
  for (const registration of [...validateFieldGroupHandlers]) {
    try {
      registration.handler.call(registration.listener ?? publicApi, event, registration.data)
    }
    catch (error) {
      console.error('EventProvider.fireEvent: Event Listener for event \'validateFieldGroup\' failed during execution.', error)
    }
  }
  return publicApi
}
function getContent(): VNodeChild[] {
  return contentOverride.value ? [...contentOverride.value] : [...(slots.default?.() ?? []), ...(slots.content?.() ?? [])]
}
function setContent(value: VNodeChild[]) {
  contentOverride.value = [...value]
  emit('update:content', getContent())
  return publicApi
}
function updateContent(update: (items: VNodeChild[]) => VNodeChild[]) {
  return setContent(update(getContent()))
}
function addContent(content: VNodeChild) {
  return updateContent(items => [...items, content])
}
function insertContent(content: VNodeChild, index: number) {
  return updateContent((items) => {
    const targetIndex = Number.isFinite(index) ? Math.max(0, Math.min(items.length, Math.trunc(index))) : items.length
    const nextItems = [...items]
    nextItems.splice(targetIndex, 0, content)
    return nextItems
  })
}
function indexOfContent(content: VNodeChild) {
  return getContent().indexOf(content)
}
function removeContent(content: VNodeChild | number) {
  const items = getContent()
  const index = typeof content === 'number' ? Math.trunc(content) : items.indexOf(content)
  if (index < 0 || index >= items.length)
    return null
  let removed: VNodeChild | null = null
  updateContent((nextItems) => {
    const next = [...nextItems]
    removed = next.splice(index, 1)[0] ?? null
    return next
  })
  return removed
}
function removeAllContent() {
  const removed = getContent()
  setContent([])
  return removed
}
function destroyContent() {
  removeAllContent()
  return publicApi
}
function getButtons() {
  if (buttonState.value.length)
    return [...buttonState.value]
  return [beginButtonState.value, endButtonState.value].filter((button): button is VNode => button != null)
}
function setButtons(value: VNode[]) {
  buttonState.value = [...value]
  emit('update:buttons', getButtons())
  return publicApi
}
function addButton(button: VNode) {
  buttonState.value = [...buttonState.value, button]
  emit('update:buttons', getButtons())
  return publicApi
}
function insertButton(button: VNode, index: number) {
  const targetIndex = Number.isFinite(index) ? Math.max(0, Math.min(buttonState.value.length, Math.trunc(index))) : buttonState.value.length
  const nextButtons = [...buttonState.value]
  nextButtons.splice(targetIndex, 0, button)
  buttonState.value = nextButtons
  emit('update:buttons', getButtons())
  return publicApi
}
function indexOfButton(button: VNode) {
  return buttonState.value.indexOf(button)
}
function removeButton(button: VNode | number) {
  const index = typeof button === 'number' ? Math.trunc(button) : indexOfButton(button)
  if (index < 0 || index >= buttonState.value.length)
    return null
  const nextButtons = [...buttonState.value]
  const [removed] = nextButtons.splice(index, 1)
  buttonState.value = nextButtons
  emit('update:buttons', getButtons())
  return removed ?? null
}
function removeAllButtons() {
  const removed = [...buttonState.value]
  buttonState.value = []
  emit('update:buttons', [])
  return removed
}
function destroyButtons() {
  removeAllButtons()
  return publicApi
}
function setStretch(value: boolean) {
  if (value)
    resetManualGeometry()
  stretchState.value = value
  emit('update:stretch', value)
  return publicApi
}
function toggleFullscreen() {
  if (isPhone.value || hasCustomHeader.value)
    return
  if (effectiveProps.value.showFullScreenButton)
    setStretch(!stretchState.value)
  else
    resetManualGeometry()
}
function resetManualGeometry() {
  manualGeometry.value = null
  centeredPosition.value = null
  if (!dialog.value)
    return
  for (const property of ['inset', 'left', 'top', 'width', 'height', 'transform', 'translate'])
    dialog.value.style.removeProperty(property)
  dialog.value.querySelector<HTMLElement>('.sapMDialogSection')?.style.removeProperty('height')
}
function addStyleClass(name: string) {
  if (!styleClasses.value.includes(name))
    styleClasses.value = [...styleClasses.value, name]
  return publicApi
}
function removeStyleClass(name: string) {
  styleClasses.value = styleClasses.value.filter(value => value !== name)
  return publicApi
}
function hasStyleClass(name: string) {
  return styleClasses.value.includes(name)
}
function toggleStyleClass(name: string, force?: boolean) {
  return (force ?? !hasStyleClass(name)) ? addStyleClass(name) : removeStyleClass(name)
}
function getBindingContextPath(modelName?: string) {
  return modelContext.getBindingContext(modelName)?.getPath()
}
function getObjectBinding(modelName?: string) {
  return objectBindings.get(modelName ?? '')?.binding
}
function bindObject(bindingInfo: Ui5BindingInput) {
  const info = typeof bindingInfo === 'string' ? { path: bindingInfo } : { ...bindingInfo }
  let modelName = info.model ?? ''
  if (info.path) {
    const separator = info.path.indexOf('>')
    if (separator >= 0) {
      if (info.model === undefined)
        modelName = info.path.slice(0, separator)
      info.path = info.path.slice(separator + 1)
    }
  }
  if (!info.path)
    throw new TypeError('An object binding requires a path.')

  const model = modelContext.getModel(modelName) as (Ui5ModelInstance & {
    bindContext?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle
    bindObject?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle
    getObject?: (path?: string) => unknown
    getProperty?: (path: string) => unknown
  }) | undefined
  const parentBinding = objectBindings.get(modelName)?.binding
  const parentContext = parentBinding?.getBoundContext?.() as Ui5ModelBindingContext | undefined
    ?? modelContext.getBindingContext(modelName)
  const binding = model?.bindContext?.(info.path, parentContext, info.parameters)
    ?? model?.bindObject?.(info.path, parentContext, info.parameters)
  const previous = objectBindings.get(modelName)
  previous?.binding?.detachChange?.(previous.onChange ?? (() => undefined))
  previous?.binding?.destroy?.()

  const path = info.path.startsWith('/')
    ? info.path
    : `${parentContext?.getPath().replace(/\/$/, '') ?? ''}/${info.path}`
  const getNativeContext = () => binding?.getBoundContext?.() as (Ui5ModelBindingContext & Ui5BindingHandle) | undefined
  const context: Ui5ModelBindingContext = {
    getPath: () => getNativeContext()?.getPath?.() ?? path,
    getObject: (relativePath = '') => {
      const nativeContext = getNativeContext()
      if (nativeContext?.getObject)
        return nativeContext.getObject(relativePath)
      const fullPath = relativePath ? `${path.replace(/\/$/, '')}/${relativePath.replace(/^\//, '')}` : path
      return model?.getProperty?.(fullPath) ?? model?.getObject?.(fullPath)
    },
    getProperty: (relativePath: string) => {
      const nativeContext = getNativeContext()
      if (nativeContext?.getProperty)
        return nativeContext.getProperty(relativePath)
      return context.getObject?.(relativePath)
    },
  }
  const adapter: Ui5BindingHandle = binding ?? {
    getPath: () => path,
    getBoundContext: () => context,
    getObject: relativePath => context.getObject?.(relativePath),
    getValue: () => context.getObject?.(),
    destroy: () => undefined,
  }
  const onChange = () => {
    modelContext.setBindingContext(context, modelName)
  }
  adapter.attachChange?.(onChange)
  objectBindings.set(modelName, { binding: adapter, context, onChange })
  modelContext.setBindingContext(context, modelName)
  return publicApi
}
function unbindObject(modelName?: string) {
  const key = modelName ?? ''
  const objectBinding = objectBindings.get(key)
  objectBinding?.binding?.detachChange?.(objectBinding.onChange ?? (() => undefined))
  objectBinding?.binding?.destroy?.()
  objectBindings.delete(key)
  modelContext.setBindingContext(undefined, key)
  return publicApi
}
function setBindingContext(context: Ui5ModelBindingContext | null | undefined, modelName?: string) {
  const key = modelName ?? ''
  const currentBinding = objectBindings.get(key)
  if (currentBinding && currentBinding.context !== context)
    unbindObject(key)
  modelContext.setBindingContext(context, key)
  return publicApi
}
function getFocusInfo(): Ui5DialogFocusInfo {
  const activeElement = typeof document === 'undefined' ? null : document.activeElement
  return {
    id: controlId.value,
    dialogActiveElement: activeElement && dialog.value?.contains(activeElement) ? activeElement : null,
  }
}
function focus(options?: FocusOptions) {
  publicApi.getFocusDomRef()?.focus(options)
  return publicApi
}
function applyFocusInfo(focusInfo?: Ui5DialogFocusInfo) {
  const activeElement = focusInfo?.dialogActiveElement
  if (activeElement && dialog.value?.contains(activeElement))
    activeElement instanceof HTMLElement && activeElement.focus({ preventScroll: focusInfo.preventScroll })
  else
    focus({ preventScroll: focusInfo?.preventScroll })
  return publicApi
}
publicApi = {
  getId: () => controlId.value,
  getDomRef: () => dialog.value,
  getFocusDomRef: () => busyIndicatorVisible.value ? dialog.value?.querySelector<HTMLElement>('.sapUiLocalBusyIndicator') ?? null : dialog.value,
  getFocusInfo,
  applyFocusInfo,
  focus,
  getMetadata: () => ui5DialogMetadata,
  isA: (name: string | string[]) => ui5DialogMetadata.isA(name),
  getModel: modelContext.getModel,
  setModel: (model: object | null | undefined, modelName?: string) => {
    modelContext.setModel(model, modelName)
    return publicApi
  },
  hasModel: modelContext.hasModel,
  getOwnModels: modelContext.getOwnModels,
  getBindingContext: modelContext.getBindingContext,
  setBindingContext,
  getBindingContextPath,
  bindObject,
  unbindObject,
  bindContext: bindObject,
  unbindContext: unbindObject,
  bindElement: bindObject,
  unbindElement: unbindObject,
  getObjectBinding,
  getElementBinding: getObjectBinding,
  isBound: (name?: string) => name === undefined ? objectBindings.size > 0 : objectBindings.has(name),
  isBusy: () => Boolean(effectiveProps.value.busy),
  getProperty,
  setProperty,
  getTooltip: () => effectiveProps.value.tooltip ?? null,
  getTooltip_AsString: () => getTooltipAsString(effectiveProps.value.tooltip ?? null),
  getTooltip_Text: () => getTooltipText(effectiveProps.value.tooltip ?? null),
  setTooltip,
  destroyTooltip: () => setTooltip(null),
  getLayoutData: () => layoutDataState.value,
  setLayoutData,
  destroyLayoutData: () => setLayoutData(null),
  getAggregation,
  setAggregation,
  destroyAggregation,
  getTitle: () => titleState.value,
  setTitle,
  getEscapeHandler: () => escapeHandlerState.value ?? null,
  setEscapeHandler,
  getCloseOnNavigation: () => closeOnNavigationState.value,
  setCloseOnNavigation,
  getInitialFocus,
  setInitialFocus,
  getContent,
  addContent,
  insertContent,
  removeContent,
  removeAllContent,
  destroyContent,
  indexOfContent,
  getButtons,
  addButton,
  insertButton,
  removeButton,
  removeAllButtons,
  destroyButtons,
  indexOfButton,
  getBeginButton: () => beginButtonState.value,
  setBeginButton: (value: VNode | null) => {
    beginButtonState.value = value
    leftButtonAssociation.value = null
    emit('update:beginButton', value)
    return publicApi
  },
  destroyBeginButton: () => publicApi.setBeginButton(null),
  getEndButton: () => endButtonState.value,
  setEndButton: (value: VNode | null) => {
    endButtonState.value = value
    rightButtonAssociation.value = null
    emit('update:endButton', value)
    return publicApi
  },
  destroyEndButton: () => publicApi.setEndButton(null),
  getLeftButton: () => leftButtonAssociation.value ?? getButtonAssociationId(beginButtonState.value),
  setLeftButton: (value: Ui5DialogButtonAssociationTarget) => setButtonAssociation('leftButton', value),
  getRightButton: () => rightButtonAssociation.value ?? getButtonAssociationId(endButtonState.value),
  setRightButton: (value: Ui5DialogButtonAssociationTarget) => setButtonAssociation('rightButton', value),
  getFooter: () => footerState.value,
  setFooter: (value: VNodeChild | null) => {
    footerState.value = value
    emit('update:footer', value)
    return publicApi
  },
  destroyFooter: () => {
    footerState.value = null
    emit('update:footer', null)
    return publicApi
  },
  getSubHeader: () => subHeaderState.value,
  setSubHeader: (value: VNodeChild | null) => {
    subHeaderState.value = value
    emit('update:subHeader', value)
    return publicApi
  },
  destroySubHeader: () => {
    subHeaderState.value = null
    emit('update:subHeader', null)
    return publicApi
  },
  getCustomHeader: () => customHeaderState.value,
  setCustomHeader: (value: VNodeChild | null) => {
    customHeaderState.value = value
    emit('update:customHeader', value)
    return publicApi
  },
  destroyCustomHeader: () => {
    customHeaderState.value = null
    emit('update:customHeader', null)
    return publicApi
  },
  getStretch: () => stretchState.value,
  setStretch,
  getOpen: () => openState.value,
  isOpen: () => openState.value,
  open: show,
  close: hide,
  addStyleClass,
  removeStyleClass,
  hasStyleClass,
  toggleStyleClass,
  attachBeforeOpen: (...args: unknown[]) => attachDialogEvent('beforeOpen', args),
  detachBeforeOpen: (handler: Ui5DialogEventHandler, listener?: unknown) => detachDialogEvent('beforeOpen', handler, listener),
  fireBeforeOpen: (parameters: { origin?: unknown } = {}) => {
    makeEvent('beforeOpen', parameters.origin)
    return publicApi
  },
  attachAfterOpen: (...args: unknown[]) => attachDialogEvent('afterOpen', args),
  detachAfterOpen: (handler: Ui5DialogEventHandler, listener?: unknown) => detachDialogEvent('afterOpen', handler, listener),
  fireAfterOpen: (parameters: { origin?: unknown } = {}) => {
    makeEvent('afterOpen', parameters.origin)
    return publicApi
  },
  attachBeforeClose: (...args: unknown[]) => attachDialogEvent('beforeClose', args),
  detachBeforeClose: (handler: Ui5DialogEventHandler, listener?: unknown) => detachDialogEvent('beforeClose', handler, listener),
  fireBeforeClose: (parameters: { origin?: unknown } = {}) => {
    makeEvent('beforeClose', parameters.origin)
    return publicApi
  },
  attachAfterClose: (...args: unknown[]) => attachDialogEvent('afterClose', args),
  detachAfterClose: (handler: Ui5DialogEventHandler, listener?: unknown) => detachDialogEvent('afterClose', handler, listener),
  fireAfterClose: (parameters: { origin?: unknown } = {}) => {
    makeEvent('afterClose', parameters.origin)
    return publicApi
  },
  checkFieldGroupIds,
  triggerValidateFieldGroup,
  fireValidateFieldGroup,
  attachValidateFieldGroup,
  detachValidateFieldGroup,
  getAriaLabelledBy: () => getAssociation('ariaLabelledBy'),
  addAriaLabelledBy: (value: Ui5DialogAssociationValue) => addAssociation('ariaLabelledBy', value),
  removeAriaLabelledBy: (value: Ui5DialogAssociationValue | number) => removeAssociation('ariaLabelledBy', value),
  removeAllAriaLabelledBy: () => removeAllAssociations('ariaLabelledBy'),
  getAriaDescribedBy: () => getAssociation('ariaDescribedBy'),
  addAriaDescribedBy: (value: Ui5DialogAssociationValue) => addAssociation('ariaDescribedBy', value),
  removeAriaDescribedBy: (value: Ui5DialogAssociationValue | number) => removeAssociation('ariaDescribedBy', value),
  removeAllAriaDescribedBy: () => removeAllAssociations('ariaDescribedBy'),
} as unknown as Ui5DialogPublicApi
const methods = publicApi as unknown as Record<string, (...args: unknown[]) => unknown>
for (const propertyName of propertyNames) {
  const suffix = `${propertyName[0]!.toUpperCase()}${propertyName.slice(1)}`
  methods[`get${suffix}`] = () => getProperty(propertyName)
  methods[`set${suffix}`] = (value: unknown) => setProperty(propertyName, value as never)
}
methods.getIcon = () => hasCustomIcon.value ? effectiveProps.value.icon ?? null : effectiveProps.value.icon ?? (stateIcon.value ? `sap-icon://${stateIcon.value}` : null)
methods.setIcon = (value: unknown) => setIcon(value as string | null)
methods.setState = (value: unknown) => setState(value as Ui5DialogValueState)
defineExpose(withUi5ControlBase(publicApi, ui5DialogMetadata, { instance: getCurrentInstance(), modelContext }))
</script>

<template>
  <Ui5OverlayTeleport :compact="compactOverlay">
    <template v-if="openState && effectiveProps.visible">
      <div class="sapMDialogBlockLayer sapUiBLy" aria-hidden="true" />
      <div
        :id="controlId"
        ref="dialog"
        v-bind="$attrs"
        :class="dialogClasses"
        :style="dialogStyle"
        :role="dialogRole === 'AlertDialog' ? 'alertdialog' : 'dialog'"
        :aria-modal="$attrs['aria-modal'] === false || $attrs['aria-modal'] === 'false' ? 'false' : 'true'"
        tabindex="-1"
        :aria-busy="busyIndicatorVisible ? 'true' : undefined"
        :data-ui5-field-group-ids="fieldGroupIdsState.length ? fieldGroupIdsState.join(',') : undefined"
        :aria-labelledby="labelledBy"
        :aria-describedby="describedBy"
        :title="getTooltipAsString(effectiveProps.tooltip) || undefined"
        @keydown="onKeydown"
        @focusout="onFieldGroupFocusout"
        @click.capture="captureCloseTrigger"
        @keydown.capture="captureCloseTrigger"
        @keyup.capture="captureCloseTrigger"
      >
        <span v-if="hasDragAndResizeHandle" :id="`${controlId}-ariaDescribedbyText`" aria-hidden="true" class="sapUiInvisibleText">{{ dragAndResizeTexts.tabTo }}</span>
        <div v-if="effectiveProps.resizable && !isStretched && isDesktop" class="sapMDialogResizeHandle" :inert="busyIndicatorVisible || effectiveProps.blocked" @pointerdown="startPointerInteraction($event, 'resize')">
          <span :id="`${controlId}-resizeHandleIcon`" role="presentation" :title="messages.resizeHandleTitle" aria-hidden="true" class="sapMDialogResizeHandleIcon sapUiIcon sapUiIconMirrorInRTL" :data-sap-ui-icon-content="sapIconRegistry['resize-corner'].content" style="font-family: 'SAP-icons'" />
        </div>
        <span v-if="hasDragAndResizeHandle" :id="`${controlId}-dragAndResizeHandler`" class="sapMDialogDragAndResizeHandler" tabindex="0" role="img" :aria-label="dragAndResizeTexts.label" :aria-roledescription="messages.handle" :aria-describedby="`${controlId}-describedbyDragAndResizeHandleText`" :inert="busyIndicatorVisible || effectiveProps.blocked" @keydown="onKeydown" />
        <span v-if="hasDragAndResizeHandle" :id="`${controlId}-describedbyDragAndResizeHandleText`" aria-hidden="true" class="sapUiInvisibleText">{{ dragAndResizeTexts.keys }}</span>
        <div v-if="hasHeader" class="sapMDialogHeader" role="region" :aria-label="messages.header" :inert="busyIndicatorVisible || effectiveProps.blocked" @pointerdown="startPointerInteraction($event, 'move')" @dblclick="toggleFullscreen">
          <div v-if="hasCustomHeader" :id="`${controlId}-titleGroup`" class="sapMDialogTitleGroup">
            <DialogContentNode v-if="customHeaderState" :node="renderedCustomHeader" :model-context="modelContext" />
            <DialogContentNode v-else :node="slots.customHeader?.() ?? slots.header?.() ?? []" :model-context="modelContext" />
          </div>
          <div v-else-if="(effectiveProps.showHeader && (titleState || headerIcon)) || effectiveProps.showFullScreenButton" :id="`${controlId}-titleGroup`" class="sapMDialogTitleGroup">
            <span v-if="effectiveProps.showHeader && headerIconInfo" :id="`${controlId}-icon`" class="sapUiIcon sapMDialogIcon" :data-sap-ui-icon-content="headerIconInfo.content" aria-hidden="true" style="position:absolute;inset-inline-start:1rem;top:50%;transform:translateY(-50%);z-index:1;font-family:'SAP-icons'" />
            <img v-else-if="effectiveProps.showHeader && headerIconImage" :id="`${controlId}-icon`" class="sapMImg sapMDialogIcon" :src="headerIconImage" alt="">
            <div v-if="(effectiveProps.showHeader && titleState) || (effectiveProps.showFullScreenButton && !isPhone)" class="sapMIBar sapMIBar-CTX sapMBar sapMBar-CTX sapMHeader-CTX" :class="`sapMBarTitleAlign${effectiveProps.titleAlignment === 'Auto' ? 'Auto' : effectiveProps.titleAlignment === 'Start' ? 'Start' : effectiveProps.titleAlignment === 'Center' ? 'Center' : 'None'}`">
              <div class="sapMBarLeft sapMBarContainer sapMBarEmpty" />
              <div class="sapMBarMiddle">
                <div class="sapMBarPH sapMBarContainer" style="width: 100%">
                  <h1 v-if="effectiveProps.showHeader && titleState" :id="`${controlId}-title`" dir="auto" class="sapMTitle sapMTitleStyleAuto sapMTitleNoWrap sapMTitleMaxWidth sapMDialogTitle sapMBarChild" :class="{ sapMDialogTitleAlignCenter: effectiveProps.titleAlignment === 'Center', sapMDialogTitleAlignBegin: effectiveProps.titleAlignment === 'Start' }" :style="headerIcon ? { transform: `translateX(${isRtl ? -24 : 24}px)` } : undefined">
                    {{ titleState }}
                  </h1>
                </div>
              </div>
              <div class="sapMBarRight sapMBarContainer" :class="{ sapMBarEmpty: !effectiveProps.showFullScreenButton || isPhone }">
                <Ui5Button
                  v-if="effectiveProps.showFullScreenButton && !isPhone"
                  :id="`${controlId}-fullscreen`"
                  class="sapMBarChild"
                  type="Transparent"
                  :icon="stretchState ? 'sap-icon://exit-full-screen' : 'sap-icon://full-screen'"
                  :tooltip="stretchState ? messages.restore : messages.maximize"
                  :aria-label="stretchState ? messages.restore : messages.maximize"
                  aria-keyshortcuts="Shift+Ctrl+F"
                  @press="toggleFullscreen"
                />
              </div>
            </div>
          </div>
          <div v-if="hasSubHeader" class="sapMDialogSubHeader" :style="{ top: `${dialogTitleHeight}px` }">
            <DialogContentNode v-if="subHeaderState" :node="subHeaderState" :model-context="modelContext" />
            <DialogContentNode v-else :node="slots.subHeader?.() ?? []" :model-context="modelContext" />
          </div>
        </div>
        <div :id="`${controlId}-cont`" class="sapMDialogSection sapUiScrollDelegate" role="region" :aria-label="messages.content" :inert="busyIndicatorVisible || effectiveProps.blocked" :style="{ overflowX: effectiveProps.horizontalScrolling ? 'auto' : 'hidden', overflowY: effectiveProps.verticalScrolling ? 'auto' : 'hidden' }">
          <div :id="`${controlId}-scroll`" class="sapMDialogScroll">
            <div :id="`${controlId}-scrollCont`" class="sapMDialogScrollCont" :class="{ sapMDialogStretchContent: effectiveProps.stretch || effectiveProps.contentHeight }">
              <template v-if="contentOverride">
                <DialogContentNode v-for="(contentNode, index) in contentOverride" :key="index" :node="contentNode" :model-context="modelContext" />
              </template>
              <template v-else>
                <DialogContentNode :node="[...(slots.default?.() ?? []), ...(slots.content?.() ?? [])]" :model-context="modelContext" />
              </template>
            </div>
          </div>
        </div>
        <div v-if="hasFooter" class="sapMDialogFooter" role="region" :aria-label="messages.actions" style="flex-shrink: 0" :inert="busyIndicatorVisible || effectiveProps.blocked">
          <DialogContentNode v-if="footerState" :node="footerState" :model-context="modelContext" />
          <DialogContentNode v-else-if="slots.footer" :node="slots.footer()" :model-context="modelContext" />
          <template v-else>
            <Ui5Toolbar height="100%" class="sapMOTB sapMIBar sapMIBar-CTX sapMFooter-CTX sapMTBNoBorders">
              <template v-if="buttonState.length">
                <span class="sapMTBSpacer sapMTBSpacerFlex sapMBarChild" />
                <Ui5DialogButtons :items="buttonState" />
              </template>
              <template v-else-if="slots.buttons">
                <span class="sapMTBSpacer sapMTBSpacerFlex sapMBarChild" />
                <slot name="buttons" />
              </template>
              <template v-else>
                <span class="sapMTBSpacer sapMTBSpacerFlex sapMBarChild" />
                <DialogButtonNode v-if="beginButtonState" :node="beginButtonState" class-name="sapMBarChild sapMDialogBeginButton" :on-instance="setBeginButtonInstance" />
                <DialogButtonSlot v-else :content="slots.beginButton" class-name="sapMBarChild sapMDialogBeginButton" :on-instance="setBeginButtonInstance" />
                <DialogButtonNode v-if="endButtonState" :node="endButtonState" class-name="sapMBarChild sapMDialogEndButton" :on-instance="setEndButtonInstance" />
                <DialogButtonSlot v-else :content="slots.endButton" class-name="sapMBarChild sapMDialogEndButton" :on-instance="setEndButtonInstance" />
              </template>
            </Ui5Toolbar>
          </template>
        </div>
        <Ui5LocalBusyIndicator
          v-if="busyIndicatorVisible"
          :id="`${controlId}-busyIndicator`"
          class="sapUiBlockLayer"
          :size="effectiveProps.busyIndicatorSize"
          :label="messages.busy"
          :value-text="messages.pleaseWait"
        />
        <div v-else-if="effectiveProps.blocked" :id="`${controlId}-blockedLayer`" class="sapUiBlockLayer sapUiBlockLayerOnly" tabindex="0" />
      </div>
    </template>
  </Ui5OverlayTeleport>
  <span :id="`${controlId}-placeholder`" ref="placeholder" class="sapUiHiddenPlaceholder" aria-hidden="true" />
</template>

<style>
.sapMDialog.sapMDialogWithSubHeader > .sapMDialogHeader > .sapMDialogSubHeader {
  height: auto;
}

.sapMDialog > .sapMDialogHeader:not(:has(> .sapMDialogTitleGroup)) > .sapMDialogSubHeader {
  border-radius: var(--sapElement_BorderCornerRadius) var(--sapElement_BorderCornerRadius) 0 0;
  overflow: clip;
}

.sapMDialog > .sapMDialogHeader > .sapMDialogSubHeader > .sapMIBar {
  height: var(--ui5-dialog-subheader-bar-height, 3rem);
}

.sapUiSizeCompact .sapMDialog > .sapMDialogHeader > .sapMDialogSubHeader > .sapMIBar,
.sapMDialog.sapUiSizeCompact > .sapMDialogHeader > .sapMDialogSubHeader > .sapMIBar {
  height: var(--ui5-dialog-subheader-bar-height, 2.25rem);
}

.sapMDialog.sapMDialogSubHeaderInfoBar {
  --ui5-dialog-subheader-bar-height: 2rem;
}

.sapMDialogSection {
  scrollbar-color: var(--sapScrollBar_FaceColor) var(--sapScrollBar_TrackColor);
}

.sapUiRtl .sapMDialogResizeHandleIcon {
  transform: scaleX(-1);
}
</style>
