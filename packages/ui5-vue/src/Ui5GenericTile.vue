<script setup lang="ts">
import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { VNode, VNodeChild } from 'vue'
import type { Ui5GenericTileBadge, Ui5GenericTileDropLayout, Ui5GenericTilePressAction, Ui5GenericTilePressEvent, Ui5GenericTilePressHandler, Ui5GenericTilePressParameters, Ui5GenericTileProperty, Ui5GenericTileProps, Ui5GenericTilePublicApi } from './ui5GenericTile'
import type { Ui5BindingHandle, Ui5BindingInfo, Ui5BindingInput } from './ui5InputBase'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import { useUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import { cloneVNode, computed, defineComponent, Fragment, getCurrentInstance, h, isVNode, onBeforeUnmount, onBeforeUpdate, onMounted, onUpdated, provide, reactive, shallowRef, toRaw, useId, useSlots, watch } from 'vue'
import { applyUi5PropChanges } from './internal/useUi5PropState'
import { ui5ActionTileMetadata } from './ui5ActionTileMetadata'
import Ui5Avatar from './Ui5Avatar.vue'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import { isUi5CssSize } from './ui5CssSize'
import { Ui5GenericTileBoundContext } from './ui5GenericTileBoundContext'
import { getUi5GenericTileMessage } from './ui5GenericTileMessages'
import { ui5GenericTileMetadata } from './ui5GenericTileMetadata'
import { sapIconRegistry } from './ui5IconRegistry'
import Ui5Image from './Ui5Image.vue'
import Ui5LocalBusyIndicator from './Ui5LocalBusyIndicator.vue'
import { withUi5ManagedObjectFallbacks } from './ui5ManagedObjectFallbacks'
import Ui5Text from './Ui5Text.vue'
import { ui5TileContentParentContextKey } from './ui5TileContent'
import { useUi5ControlBlockLayer } from './useUi5ControlBlockLayer'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5GenericTileProps>(), {
  _actionTile: false,
  _actionTileHeaderImage: false,
  enableDynamicHeight: false,
  enableIconFrame: false,
  priority: 'None',
  priorityText: null,
  badgeIcon: '',
  badgeValueState: 'None',
  visible: true,
  blocked: false,
  busy: false,
  busyIndicatorDelay: 1000,
  busyIndicatorSize: 'Medium',
  fieldGroupIds: () => [],
  customData: () => [],
  dependents: () => [],
  dragDropConfig: () => [],
  tooltip: null,
  mode: 'ContentMode',
  header: null,
  subheader: null,
  failedText: null,
  size: 'Auto',
  frameType: 'OneByOne',
  systemInfo: null,
  appShortcut: null,
  backgroundImage: null,
  headerImage: null,
  state: 'Loaded',
  imageDescription: null,
  scope: 'Display',
  sizeBehavior: 'Responsive',
  ariaLabel: null,
  ariaRole: null,
  ariaRoleDescription: null,
  url: null,
  enableNavigationButton: false,
  pressEnabled: true,
  navigationButtonText: null,
  wrappingType: 'Normal',
  width: null,
  additionalTooltip: null,
  tileIcon: null,
  backgroundColor: null,
  valueColor: 'None',
  iconLoaded: true,
  renderOnThemeChange: false,
  tileBadge: '',
  dropAreaOffset: 0,
  badge: null,
  icon: null,
  tileContent: () => [],
  actionButtons: () => [],
  linkTileContents: () => [],
})
const emit = defineEmits([
  'press',
  'update:enableDynamicHeight',
  'update:enableIconFrame',
  'update:priority',
  'update:priorityText',
  'update:badgeIcon',
  'update:badgeValueState',
  'update:visible',
  'update:blocked',
  'update:busy',
  'update:busyIndicatorDelay',
  'update:busyIndicatorSize',
  'update:fieldGroupIds',
  'update:customData',
  'update:dependents',
  'update:dragDropConfig',
  'update:layoutData',
  'update:fieldHelpDisplay',
  'update:tooltip',
  'update:tileContent',
  'update:actionButtons',
  'update:linkTileContents',
  'update:mode',
  'update:header',
  'update:subheader',
  'update:failedText',
  'update:size',
  'update:frameType',
  'update:systemInfo',
  'update:appShortcut',
  'update:backgroundImage',
  'update:headerImage',
  'update:state',
  'update:imageDescription',
  'update:scope',
  'update:sizeBehavior',
  'update:ariaLabel',
  'update:ariaRole',
  'update:ariaRoleDescription',
  'update:url',
  'update:enableNavigationButton',
  'update:pressEnabled',
  'update:navigationButtonText',
  'update:wrappingType',
  'update:width',
  'update:additionalTooltip',
  'update:tileIcon',
  'update:backgroundColor',
  'update:valueColor',
  'update:iconLoaded',
  'update:renderOnThemeChange',
  'update:tileBadge',
  'update:dropAreaOffset',
  'update:badge',
  'update:icon',
])
const metadata = props._actionTile ? ui5ActionTileMetadata : ui5GenericTileMetadata
const emitEvent = emit as unknown as (eventName: string, value: unknown) => void
const generatedId = useId()
const instance = getCurrentInstance()
const slots = useSlots()
const modelContext = useUi5ModelContext()
for (const [name, model] of Object.entries(props.models ?? {}))
  modelContext.setModel(model, name === 'undefined' ? undefined : name)
for (const [name, context] of Object.entries(props.bindingContexts ?? {}))
  modelContext.setBindingContext(context as never, name === 'undefined' ? undefined : name)
let api!: Ui5GenericTilePublicApi
const genericPropertyNames = ['visible', 'mode', 'header', 'subheader', 'failedText', 'size', 'frameType', 'systemInfo', 'appShortcut', 'backgroundImage', 'headerImage', 'state', 'imageDescription', 'scope', 'sizeBehavior', 'ariaLabel', 'ariaRole', 'ariaRoleDescription', 'url', 'enableNavigationButton', 'pressEnabled', 'navigationButtonText', 'wrappingType', 'width', 'additionalTooltip', 'tileIcon', 'backgroundColor', 'valueColor', 'iconLoaded', 'renderOnThemeChange', 'tileBadge', 'dropAreaOffset'] as const
const actionPropertyNames = ['enableDynamicHeight', 'enableIconFrame', 'priority', 'priorityText', 'badgeIcon', 'badgeValueState'] as const
type TileRenderProperty = Ui5GenericTileProperty | typeof actionPropertyNames[number]
const propertyNames: readonly TileRenderProperty[] = props._actionTile ? [...genericPropertyNames, ...actionPropertyNames] : genericPropertyNames
function normalizeWidth(value: unknown): string | null {
  const normalized = value ?? null
  if (normalized !== null && !isUi5CssSize(normalized as string)) {
    const controlId = props.id || `ui5-generic-tile-${generatedId}`
    throw new Error(`"${String(normalized)}" is of type ${typeof normalized}, expected sap.ui.core.CSSSize for property "width" of Element sap.m.GenericTile#${controlId}`)
  }
  return normalized as string | null
}
const enumValues: Record<string, readonly string[]> = {
  'sap.m.Priority': ['None', 'Low', 'Medium', 'High', 'VeryHigh'],
  'sap.ui.core.ValueState': ['None', 'Success', 'Warning', 'Error', 'Information'],
  'sap.m.GenericTileMode': ['ContentMode', 'HeaderMode', 'ActionMode', 'ArticleMode', 'LineMode', 'IconMode'],
  'sap.m.Size': ['XS', 'S', 'M', 'L', 'Auto', 'Responsive'],
  'sap.m.FrameType': ['OneByOne', 'TwoByOne', 'TwoThirds', 'Auto', 'TwoByHalf', 'OneByHalf', 'Stretch'],
  'sap.m.LoadState': ['Loading', 'Loaded', 'Failed', 'Disabled'],
  'sap.m.GenericTileScope': ['Display', 'Actions', 'ActionMore', 'ActionRemove'],
  'sap.m.TileSizeBehavior': ['Responsive', 'Small'],
  'sap.m.WrappingType': ['Normal', 'Hyphenated'],
  'sap.m.ValueColor': ['Neutral', 'Good', 'Critical', 'Error', 'None'],
  'sap.ui.core.BusyIndicatorSize': ['Auto', 'Small', 'Medium', 'Large', 'Section'],
}
function normalizeEnumProperty(name: string, value: unknown) {
  const property = metadata.getAllProperties()[name]
  if (property?.type === 'boolean' && typeof value !== 'boolean')
    throw new TypeError(`Property ${name} expects a boolean.`)
  const allowed = property ? enumValues[property.type] : undefined
  if (allowed && !allowed.includes(String(value))) {
    const controlId = props.id || `ui5-generic-tile-${generatedId}`
    throw new Error(`"${String(value)}" is of type ${typeof value}, expected ${property!.type} for property "${name}" of Element ${metadata.getName()}#${controlId}`)
  }
  return value
}
// Every property except these has a withDefaults/metadata default, so normalized values are never undefined.
type Ui5GenericTileOptionalKeys = 'id' | 'models' | 'bindingContexts' | 'ui5CloneBindings' | 'ui5CloneEvents' | 'ui5ClonePressListeners' | 'objectBindings' | 'layoutData' | 'fieldHelpDisplay'
type Ui5GenericTileValues = Omit<Required<Ui5GenericTileProps>, Ui5GenericTileOptionalKeys> & Pick<Ui5GenericTileProps, Ui5GenericTileOptionalKeys>
function normalizeProperties(source: Ui5GenericTileProps) {
  const defaults = metadata.getPropertyDefaults()
  const normalized = { ...defaults, ...source } as Record<string, unknown>
  for (const name of propertyNames) {
    normalized[name] ??= defaults[name]
    normalizeEnumProperty(name, normalized[name])
  }
  normalizeEnumProperty('busyIndicatorSize', source.busyIndicatorSize ?? metadata.getPropertyDefaults().busyIndicatorSize)
  normalized.width = normalizeWidth(normalized.width)
  return normalized as Ui5GenericTileValues
}
const values = reactive(normalizeProperties(props))
provide(ui5TileContentParentContextKey, {
  get mode() { return values.mode },
  get frameType() { return values.frameType },
  get subheader() { return values.subheader },
  get state() { return values.state },
  get scope() { return values.scope },
})
watch(() => ({ ...props }), (next, previous) => applyUi5PropChanges(next, previous, values, normalizeProperties(next)))
const id = computed(() => props.id || `ui5-generic-tile-${generatedId}`)
const root = shallowRef<HTMLElement | null>(null)
const actionAvatar = shallowRef<InstanceType<typeof Ui5Avatar> | null>(null)
const actionHasHeaderImage = shallowRef(props._actionTileHeaderImage || !!values.headerImage)
const actionAvatarSize = shallowRef('3.25rem')
watch(() => [values.headerImage, values.enableIconFrame, values.badgeIcon] as const, ([image, frame, badge]) => {
  if (image)
    actionHasHeaderImage.value = true
  if (image && frame && badge)
    actionAvatarSize.value = '3rem'
}, { immediate: true, flush: 'sync' })
// Native ActionTile allocates its dependent once, even before it has a header image.
// Managed aggregations use VNodes throughout the Vue framework.
const actionAvatarDescriptor = shallowRef<VNode | null>(null)
let actionAvatarDependent = false
watch(() => values.enableIconFrame, (enabled) => {
  if (props._actionTile && enabled && !actionAvatarDescriptor.value) {
    actionAvatarDescriptor.value = h(Ui5Avatar, { id: `${id.value}-icon-frame`, displaySize: 'Custom', customDisplaySize: '3.25rem', displayShape: 'Square', backgroundColor: 'Placeholder', decorative: true })
    actionAvatarDependent = true
  }
}, { immediate: true, flush: 'sync' })
const parent = shallowRef<{ parent: unknown, aggregationName?: string } | null>(null)
const inheritedProperties = reactive<Record<string, unknown>>({
  blocked: props.blocked,
  busy: props.busy,
  busyIndicatorDelay: props.busyIndicatorDelay,
  busyIndicatorSize: props.busyIndicatorSize,
  fieldGroupIds: [...props.fieldGroupIds],
})
const destroyed = shallowRef(false)
const busyIndicatorVisible = shallowRef(false)
const { setBeforeBlock, setAfterBlock, redirectBlockFocus, blockedEvents, busyTitle, busyValueText } = useUi5ControlBlockLayer(root, busyIndicatorVisible, getBlocked, () => props._actionTile)
let busyTimer: ReturnType<typeof setTimeout> | undefined
const styleClasses = shallowRef<string[]>([])
const textSelectionAllowed = shallowRef(false)
const inheritedAggregations = reactive<Record<string, unknown>>({
  customData: [...props.customData],
  dependents: [...props.dependents],
  dragDropConfig: [...props.dragDropConfig],
  layoutData: props.layoutData ?? null,
})
const inheritedAssociations = reactive<Record<string, unknown>>({ fieldHelpDisplay: props.fieldHelpDisplay ?? null })
watch(() => [props.blocked, props.busy, props.busyIndicatorDelay, props.busyIndicatorSize, props.fieldGroupIds, props.customData, props.dependents, props.dragDropConfig, props.layoutData, props.fieldHelpDisplay, props.models, props.bindingContexts] as const, ([blocked, busy, busyIndicatorDelay, busyIndicatorSize, fieldGroupIds, customData, dependents, dragDropConfig, layoutData, fieldHelpDisplay, models, bindingContexts]) => {
  Object.assign(inheritedProperties, { blocked, busy, busyIndicatorDelay, busyIndicatorSize, fieldGroupIds: [...fieldGroupIds] })
  Object.assign(inheritedAggregations, { customData: [...customData], dependents: [...dependents], dragDropConfig: [...dragDropConfig], layoutData })
  inheritedAssociations.fieldHelpDisplay = fieldHelpDisplay
  for (const [name, model] of Object.entries(models ?? {})) modelContext.setModel(model, name === 'undefined' ? undefined : name)
  for (const [name, context] of Object.entries(bindingContexts ?? {})) modelContext.setBindingContext(context as never, name === 'undefined' ? undefined : name)
})
const managedEvents = new Map<string, Array<{ handler: (...args: unknown[]) => unknown, listener: unknown, data: unknown, once: boolean }>>()
const eventDelegates: Array<{ delegate: Record<string, unknown>, listener: unknown, handlers: EventListener[] }> = []
const browserEvents: Array<{ type: string, handler: EventListener, sourceHandler?: unknown, listener: unknown, target: HTMLElement | null }> = []
interface ActiveTilePropertyBinding {
  info: Ui5BindingInfo
  modelName: string
  nativeBinding?: Ui5BindingHandle
  resolvedPath?: string
  applying: boolean
  attachedModel?: Ui5ModelInstance & { detachPropertyChange?: (handler: () => void) => unknown }
  onChange: () => void
  stopModelWatch?: () => void
  stopContextWatch?: () => void
  stopModelValueWatch?: () => void
  stopPropertyWatch?: () => void
}
interface Ui5GenericTileListBinding extends Ui5BindingHandle {
  getLength?: () => number
  getContexts?: (start?: number, length?: number) => Ui5ModelBindingContext[]
  attachChange?: (handler: () => void) => unknown
  detachChange?: (handler: () => void) => unknown
  destroy?: () => unknown
}
interface ActiveTileAggregationBinding {
  info: Ui5BindingInfo
  modelName: string
  items: unknown[]
  nativeBinding?: Ui5GenericTileListBinding
  onChange: () => void
  stopModelWatch?: () => void
  stopContextWatch?: () => void
}
interface ActiveTileObjectBinding {
  info: Ui5BindingInfo
  modelName: string
  nativeBinding?: Ui5BindingHandle
  onChange: () => void
  stopModelWatch?: () => void
  stopParentContextWatch?: () => void
}
const propertyBindings = new Map<string, ActiveTilePropertyBinding>()
const aggregationBindings = new Map<string, ActiveTileAggregationBinding>()
const objectBindings = new Map<string, ActiveTileObjectBinding>()
const tooltipOverride = shallowRef<string | null | undefined>(undefined)
const mouseEntered = shallowRef(false)
const gridItemRole = shallowRef<string | undefined>(undefined)
const tileContentOverride = shallowRef<NonNullable<Ui5GenericTileProps['tileContent']> | null>(null)
const actionButtonsOverride = shallowRef<NonNullable<Ui5GenericTileProps['actionButtons']> | null>(null)
const linkTileContentsOverride = shallowRef<NonNullable<Ui5GenericTileProps['linkTileContents']> | null>(null)
const badgeOverride = shallowRef<Ui5GenericTileBadge | null | undefined>(undefined)
const iconOverride = shallowRef<unknown>(undefined)
const pressListeners = shallowRef<Array<{ handler: Ui5GenericTilePressHandler, listener?: unknown }>>([])
const pressedActivationKeys = new Set<string>()
const keyboardPressActive = shallowRef(false)
const pointerPressActive = shallowRef(false)
const hasPressHandler = computed(() => Boolean(instance?.vnode.props?.onPress) || pressListeners.value.length > 0)
const isInActionScope = computed(() => values.scope !== 'Display')
const isLineMode = computed(() => values.mode === 'LineMode')
const lineModeLarge = shallowRef(typeof window !== 'undefined' && window.innerWidth >= 450)
let lineModeMediaQuery: MediaQueryList | undefined
const smallPhoneViewport = shallowRef(typeof window !== 'undefined' && window.matchMedia?.('(max-width: 374px)').matches === true)
let smallPhoneMediaQuery: MediaQueryList | undefined
const smallStretchViewport = shallowRef(typeof window !== 'undefined' && window.innerWidth <= 600)
let smallStretchMediaQuery: MediaQueryList | undefined
function updateLineModeMedia(event: MediaQueryListEvent) {
  setLineModeMedia(event.matches)
}
function updateLineModeViewport() {
  setLineModeMedia(window.innerWidth >= 450)
}
function updateSmallPhoneMedia(event: MediaQueryListEvent) {
  smallPhoneViewport.value = event.matches
}
function updateSmallPhoneViewport() {
  smallPhoneViewport.value = window.innerWidth <= 374
}
function updateSmallStretchMedia(event: MediaQueryListEvent) {
  smallStretchViewport.value = event.matches
}
function updateSmallStretchViewport() {
  smallStretchViewport.value = window.innerWidth <= 600
}
function setLineModeMedia(isLarge: boolean) {
  lineModeLarge.value = isLarge
  document.documentElement.classList.toggle('sapUiMedia-GenericTileDeviceSet-large', isLarge)
  document.documentElement.classList.toggle('sapUiMedia-GenericTileDeviceSet-small', !isLarge)
}
const isNavigateActionEnabled = computed(() => values.mode === 'ArticleMode' && Boolean(values.url) && values.enableNavigationButton)
const isLink = computed(() => Boolean(values.url)
  && (!isInActionScope.value || values.mode === 'IconMode')
  && values.state !== 'Disabled'
  && !isNavigateActionEnabled.value)
const tooltip = computed(() => tooltipOverride.value !== undefined ? tooltipOverride.value : values.tooltip)
const tooltipText = computed(() => {
  if (values.state === 'Loading')
    return ''
  if (tooltip.value && !tooltip.value.trim())
    return ''
  return tooltip.value || (mouseEntered.value ? getAriaAndTooltipText() : '')
})
const badge = computed(() => badgeOverride.value !== undefined ? badgeOverride.value : values.badge)
const badgeText = computed(() => badge.value?.text || '')
const badgeSrc = computed(() => badge.value?.src || '')
const badgeIconInfo = computed(() => badgeSrc.value.startsWith('sap-icon://')
  ? sapIconRegistry[badgeSrc.value.slice('sap-icon://'.length)]
  : undefined)
const badgeBackgroundColor = computed(() => badge.value?.backgroundColor || 'WarningBackground')
const badgeTextColor = computed(() => badge.value?.textColor || 'CriticalTextColor')
const badgeBorderColor = computed(() => badge.value?.borderColor || 'WarningBorderColor')
const showBadge = computed(() => Boolean(badge.value && (badgeSrc.value || badgeText.value)
  && !isLineMode.value
  && (!isInActionScope.value || (values.mode === 'IconMode' && values.frameType === 'TwoByHalf'))))
const hasAppInfo = computed(() => Boolean(values.systemInfo || values.appShortcut))
const rendersAppInfo = computed(() => hasAppInfo.value
  && !['ArticleMode', 'ActionMode', 'LineMode'].includes(values.mode)
  && !(values.mode === 'IconMode' && values.frameType === 'OneByOne'))
const showAppInfoContainer = computed(() => rendersAppInfo.value && !['Actions', 'ActionMore'].includes(values.scope))
// GenericTileRenderer: TwoByHalf tiles with an info container wrap header and content in -wrapper / -wrapper-content and render the
// info container after them instead of inside -content.
const wrapsInfoContainer = computed(() => values.frameType === 'TwoByHalf' && showAppInfoContainer.value && !['ArticleMode', 'ActionMode', 'IconMode'].includes(values.mode))
const tileContentFooterPresent = computed(() => getTileContent().some((node) => {
  if (!isVNode(node) || !componentName(node).includes('TileContent'))
    return false
  const nodeProps = node.props as Record<string, unknown> | null
  return Boolean(nodeProps?.footer || nodeProps?.unit)
}))
const appInfoContentClass = computed(() => {
  if (!rendersAppInfo.value)
    return undefined
  if (getTileContent().length === 0)
    return 'appInfoWithoutTileCnt'
  return tileContentFooterPresent.value && values.frameType !== 'OneByHalf'
    ? 'appInfoWithFooter'
    : 'appInfoWithoutFooter'
})
const ariaText = computed(() => getAriaText())
const tileBadgeText = computed(() => values.mode === 'IconMode' && values.frameType === 'TwoByHalf'
  ? values.tileBadge.trim().slice(0, 3)
  : '')
const tileIconInfo = computed(() => values.tileIcon?.startsWith('sap-icon://')
  ? sapIconRegistry[values.tileIcon.slice('sap-icon://'.length)]
  : undefined)
const tileIconUrl = computed(() => values.tileIcon && !values.tileIcon.startsWith('sap-icon://') ? values.tileIcon : undefined)
const folderIcon = sapIconRegistry['folder-full']!
const classes = computed(() => [
  !props._actionTile && 'sapMGT',
  props._actionTile && 'sapMAT',
  props._actionTile && values.enableDynamicHeight && 'sapMATDynamicHeight',
  props._actionTile && actionHasHeaderImage.value && 'sapMATHeaderImage',
  props._actionTile && !values.enableNavigationButton && 'sapMATHideActionButton',
  `sapMGTState${values.state}`,
  !props._actionTile && (values.sizeBehavior === 'Small' || smallPhoneViewport.value) && 'sapMTileSmallPhone',
  values.frameType === 'Stretch' && smallStretchViewport.value && 'sapMGTStretch',
  isLineMode.value && values.state !== 'Disabled' && values.scope === 'Actions' && 'sapMGTScopeActions',
  isLineMode.value && values.state !== 'Disabled' && ['ActionMore', 'ActionRemove'].includes(values.scope) && 'sapMGTScopeSingleAction',
  isLineMode.value && values.scope === 'Display' && 'sapMGTScopeDisplay',
  !isLineMode.value && (isInActionScope.value ? 'sapMGTScopeActions' : 'sapMGTScopeDisplay'),
  // GenericTileRenderer: actions view for SlideTile actions scope.
  !isInActionScope.value && props._showActionsView && 'sapMGTScopeActions',
  isLineMode.value && 'sapMGTLineMode',
  isLineMode.value && (values.systemInfo || values.appShortcut) && 'sapMGTInfoRendered',
  isLineMode.value && (values.systemInfo || values.appShortcut) && !lineModeLarge.value && 'sapMGTLineModeSmall',
  isLineMode.value && values.state !== 'Disabled' && values.scope === 'ActionRemove' && 'sapMGTAcionRemove',
  !isLineMode.value && !(props._actionTile && values.frameType === 'TwoByOne') && (values.mode === 'IconMode' && values.frameType === 'OneByOne' ? 'sapMGTOneByOne' : values.frameType),
  rendersAppInfo.value && 'tileWithAppInfo',
  !props._actionTile && values.mode === 'ActionMode' && 'sapMGTActionMode',
  values.mode === 'ArticleMode' && 'sapMGTArticleMode',
  values.mode === 'HeaderMode' && 'sapMGTHeaderMode',
  values.mode === 'IconMode' && ['sapMGTIconMode', values.frameType === 'TwoByHalf' && 'sapMGTTwoByHalf'],
  values.backgroundImage && 'sapMGTBackgroundImage',
  linkTileContentsOverride.value?.length || props.linkTileContents.length ? 'sapMGTLinkTileContent' : false,
  values.state !== 'Disabled' && values.pressEnabled && values.scope !== 'ActionRemove' && 'sapMPointer',
  values.state !== 'Disabled' && !values.pressEnabled && 'sapMAutoPointer',
  (keyboardPressActive.value || pointerPressActive.value) && 'sapMGTPressActive',
  styleClasses.value,
  textSelectionAllowed.value && 'sapUiSelectable',
  busyIndicatorVisible.value && 'sapUiLocalBusy',
])
function normalizeAutoFrameType() {
  if (values.frameType === 'Auto')
    setProperty('frameType', 'OneByOne')
}
const rootStyle = computed(() => ({
  width: values.width ?? undefined,
  paddingRight: isLineMode.value && values.scope === 'ActionMore' ? '3.3rem' : undefined,
  backgroundImage: values.backgroundImage ? `url("${values.backgroundImage.replaceAll('"', '%22')}")` : undefined,
  backgroundColor: values.mode === 'IconMode' && values.frameType === 'OneByOne' ? values.backgroundColor ?? 'var(--sapLegendColor9)' : undefined,
}))
const tileContents = computed<VNodeChild[]>(() => tileContentOverride.value ?? (((values as unknown as Record<string, unknown>).tileContent as VNodeChild[] | undefined) ?? []))
const actionButtons = computed<VNodeChild[]>(() => actionButtonsOverride.value ?? props.actionButtons)
const linkTileContents = computed<VNodeChild[]>(() => linkTileContentsOverride.value ?? props.linkTileContents)
const showSubheader = computed(() => {
  if (!values.subheader)
    return false
  const content = getTileContentControls()
  if (values.frameType === 'TwoByHalf')
    return content.length === 0
  if (values.frameType === 'OneByHalf')
    return !content.some(node => !componentName(node).includes('ImageContent'))
  return true
})
const headerMaxLines = computed(() => {
  const hasSubheader = showSubheader.value
  const isHalfFrame = values.frameType === 'OneByHalf' || values.frameType === 'TwoByHalf'
  if (values.mode === 'IconMode') {
    if (values.frameType === 'OneByOne')
      return 4
    return values.frameType === 'TwoByHalf' ? (hasSubheader ? 1 : 2) : undefined
  }
  if (values.mode === 'HeaderMode') {
    if (isHalfFrame)
      return 2
    return hasSubheader ? 4 : 5
  }
  if (isHalfFrame)
    return hasSubheader ? 1 : 2
  if (values.frameType === 'TwoByOne' && (values.mode === 'ActionMode' || tileContents.value.length > 0 || linkTileContents.value.length > 0))
    return hasSubheader && !(props._actionTile && values.priorityText) ? 1 : 2
  return hasSubheader ? 2 : 3
})
const VNodeRenderer = defineComponent({
  name: 'Ui5GenericTileVNodeRenderer',
  props: { node: { type: null, required: true } },
  setup: vnodeProps => () => h(Fragment, null, [vnodeProps.node as never]),
})
function setRoot(node: unknown) {
  root.value = node instanceof HTMLElement ? node : null
}

function getInheritedProperty(name: string) {
  return Object.hasOwn(inheritedProperties, name)
    ? inheritedProperties[name]
    : metadata.getPropertyDefaults()[name]
}

function getBlocked() {
  return Boolean(getInheritedProperty('blocked'))
}

function getBusyIndicatorSize(): NonNullable<Ui5GenericTileProps['busyIndicatorSize']> {
  return getInheritedProperty('busyIndicatorSize') as NonNullable<Ui5GenericTileProps['busyIndicatorSize']>
}

function setInheritedProperty(name: string, value: unknown) {
  const defaults = metadata.getPropertyDefaults()
  if (!Object.hasOwn(defaults, name))
    throw new Error(`Unknown property "${name}" for ${metadata.getName()}`)
  const defaulted = value ?? defaults[name]
  const normalized = name === 'fieldGroupIds' ? (Array.isArray(defaulted) ? defaulted : [defaulted]).map(String) : defaulted
  normalizeEnumProperty(name, normalized)
  inheritedProperties[name] = normalized
  emitEvent(`update:${name}`, inheritedProperties[name])
  if (name === 'visible')
    setProperty('visible', inheritedProperties[name] as boolean)
  return api
}

function addEventListener(type: string, handler: EventListener, listener: unknown, sourceHandler?: unknown) {
  const target = root.value
  target?.addEventListener(type, handler)
  browserEvents.push({ type, handler, sourceHandler, listener, target })
}

function syncBrowserEvents() {
  for (const registration of browserEvents) {
    if (registration.target === root.value)
      continue
    registration.target?.removeEventListener(registration.type, registration.handler)
    registration.target = root.value
    registration.target?.addEventListener(registration.type, registration.handler)
  }
}

function syncDelegate(registration: (typeof eventDelegates)[number]) {
  for (const [name, value] of Object.entries(registration.delegate)) {
    if (!/^on[a-z]/.test(name) || typeof value !== 'function')
      continue
    const type = name.slice(2).toLowerCase()
    const handler = value as (event: Event) => unknown
    const nativeHandler: EventListener = event => handler.call(registration.listener, event)
    registration.handlers.push(nativeHandler)
    addEventListener(type, nativeHandler, registration.listener, handler)
  }
}

function notifyEventDelegates(methodName: 'onBeforeRendering' | 'onAfterRendering') {
  for (const registration of [...eventDelegates]) {
    const method = registration.delegate[methodName]
    if (typeof method === 'function')
      (method as () => unknown).call(registration.listener)
  }
}

function fireManagedEvent(eventId: string, parametersOrAllowPreventDefault: Record<string, unknown> | boolean = {}, allowPreventDefault = false, enableEventBubbling = false): Ui5GenericTilePublicApi | boolean {
  const parameters = typeof parametersOrAllowPreventDefault === 'boolean' ? {} : parametersOrAllowPreventDefault
  const allowDefault = typeof parametersOrAllowPreventDefault === 'boolean' ? parametersOrAllowPreventDefault : allowPreventDefault
  let defaultPrevented = false
  let bubbleCancelled = false
  const event = Object.freeze({
    type: eventId,
    target: api,
    parameters: Object.freeze({ ...parameters }),
    getId: () => eventId,
    getSource: () => api,
    getParameter: (name: string) => parameters[name],
    getParameters: () => parameters,
    cancelBubble: () => { bubbleCancelled = true },
    preventDefault: () => { defaultPrevented = true },
    isDefaultPrevented: () => defaultPrevented,
    isBubblingCancelled: () => bubbleCancelled,
  })
  const listeners = managedEvents.get(eventId) ?? []
  for (const registration of [...listeners]) {
    if (registration.once)
      detachEvent(eventId, registration.handler, registration.listener)
    registration.handler.call(registration.listener ?? api, event, registration.data)
  }
  if (eventId === 'press')
    emitEvent('press', event)
  if (enableEventBubbling && !bubbleCancelled) {
    const eventParent = parent.value?.parent as { fireEvent?: (name: string, params: Record<string, unknown>, allowDefault: boolean, bubble: boolean) => unknown } | undefined
    eventParent?.fireEvent?.(eventId, parameters, allowDefault, true)
  }
  return allowDefault ? !defaultPrevented : api
}

function attachEvent(eventId: string, ...args: unknown[]) {
  const handler = (typeof args[0] === 'function' ? args[0] : args[1]) as ((...args: unknown[]) => unknown) | undefined
  if (!handler)
    throw new TypeError('attachEvent requires a handler function.')
  const hasData = typeof args[0] !== 'function'
  const data = hasData ? args[0] : undefined
  const listener = args[hasData ? 2 : 1] ?? api
  const list = managedEvents.get(eventId) ?? []
  list.push({ handler, listener, data, once: false })
  managedEvents.set(eventId, list)
  return api
}

function detachEvent(eventId: string, handler: (...args: unknown[]) => unknown, listener?: unknown) {
  const list = managedEvents.get(eventId)
  if (list)
    managedEvents.set(eventId, list.filter(item => item.handler !== handler || (listener !== undefined && item.listener !== listener)))
  return api
}

function getAggregationItems(name: string): unknown[] {
  if (name === 'tooltip')
    return tooltip.value == null ? [] : [tooltip.value]
  const value = inheritedAggregations[name]
  const items = (Array.isArray(value) ? value : value == null ? [] : [value]).map(toRaw)
  if (name === 'dependents' && actionAvatarDependent && actionAvatarDescriptor.value && !items.includes(actionAvatarDescriptor.value))
    items.push(actionAvatarDescriptor.value)
  return items
}

function setAggregation(name: string, values: unknown[]) {
  if (name === 'tooltip') {
    setTooltip(values[0] ?? null)
    return api
  }
  if (name === 'dependents' && actionAvatarDescriptor.value)
    actionAvatarDependent = values.includes(actionAvatarDescriptor.value)
  const aggregationMetadata = metadata.getAllAggregations()[name]
  inheritedAggregations[name] = aggregationMetadata?.multiple ? [...values] : values[0] ?? null
  emitEvent(`update:${name}`, inheritedAggregations[name])
  return api
}

function generatedInheritedAggregationApi() {
  const result: Record<string, unknown> = {}
  const suffix = (name: string) => name[0]!.toUpperCase() + name.slice(1)
  for (const [name, aggregation] of Object.entries(metadata.getAllAggregations())) {
    const title = suffix(name)
    result[`get${title}`] = () => aggregation.multiple ? getAggregationItems(name) : getAggregationItems(name)[0] ?? null
    result[`destroy${title}`] = () => {
      for (const child of getAggregationItems(name))
        (child as { destroy?: () => unknown } | null)?.destroy?.()
      return setAggregation(name, [])
    }
    if (aggregation.multiple) {
      const singular = suffix(aggregation.singularName ?? name)
      result[`add${singular}`] = (item: unknown) => setAggregation(name, [...getAggregationItems(name), item])
      result[`insert${singular}`] = (item: unknown, index: number) => {
        const items = getAggregationItems(name)
        items.splice(Math.max(0, Math.min(index, items.length)), 0, item)
        return setAggregation(name, items)
      }
      result[`indexOf${singular}`] = (item: unknown) => getAggregationItems(name).indexOf(item)
      result[`remove${singular}`] = (itemOrIndex: unknown) => {
        const items = getAggregationItems(name)
        const index = typeof itemOrIndex === 'number' ? itemOrIndex : items.indexOf(itemOrIndex)
        if (!Number.isInteger(index) || index < 0 || index >= items.length)
          return null
        const [removed] = items.splice(index, 1)
        setAggregation(name, items)
        return removed ?? null
      }
      result[`removeAll${title}`] = () => {
        const items = getAggregationItems(name)
        setAggregation(name, [])
        return items
      }
    }
    else {
      result[`set${title}`] = (item: unknown) => setAggregation(name, [item])
    }
    if (aggregation.bindable) {
      result[`bind${title}`] = (info: unknown, template?: unknown) => bindAggregation(name, info as Ui5BindingInput, template)
      result[`unbind${title}`] = () => unbindAggregation(name)
    }
  }
  return result
}

function generatedEventApi() {
  const result: Record<string, unknown> = {}
  const suffix = (name: string) => name[0]!.toUpperCase() + name.slice(1)
  for (const name of Object.keys(metadata.getAllEvents())) {
    const title = suffix(name)
    result[`attach${title}`] = (...args: unknown[]) => attachEvent(name, ...args)
    result[`detach${title}`] = (handler: (...args: unknown[]) => unknown, listener?: unknown) => detachEvent(name, handler, listener)
    result[`fire${title}`] = (parameters?: Record<string, unknown>) => fireManagedEvent(name, parameters)
  }
  return result
}

function prop(name: string): unknown
function prop(name: string, value: unknown): unknown
function prop(name: string, value?: unknown) {
  if (arguments.length === 1) {
    const getter = (api as unknown as Record<string, unknown>)[`get${name[0]!.toUpperCase()}${name.slice(1)}`]
    return typeof getter === 'function' ? (getter as () => unknown)() : undefined
  }
  const setter = (api as unknown as Record<string, unknown>)[`set${name[0]!.toUpperCase()}${name.slice(1)}`]
  return typeof setter === 'function' ? (setter as (value: unknown) => unknown)(value) : undefined
}

function getTileContent(): VNodeChild[] {
  if (tileContentOverride.value)
    return [...tileContentOverride.value]
  const aggregation = ((values as unknown as Record<string, unknown>).tileContent ?? []) as VNodeChild[]
  const slottedContent = (slots.default?.() ?? []) as VNodeChild[]
  return [...aggregation, ...slottedContent]
}
function componentName(node: VNode) {
  if (typeof node.type !== 'object' || node.type === null)
    return ''
  const component = node.type as { __name?: string, name?: string }
  return component.__name ?? component.name ?? ''
}
function getTileContentControls(): VNode[] {
  const controls: VNode[] = []
  const collect = (node: unknown, insideTileContent = false) => {
    if (Array.isArray(node)) {
      node.forEach(child => collect(child, insideTileContent))
      return
    }
    if (!node || typeof node !== 'object' || !('type' in node))
      return
    const vnode = node as VNode
    if (vnode.type === Fragment) {
      collect(vnode.children, insideTileContent)
      return
    }
    if (insideTileContent) {
      controls.push(vnode)
      return
    }
    if (!componentName(vnode).includes('TileContent'))
      return
    const props = vnode.props as Record<string, unknown> | null
    if (props?.content != null) {
      collect(props.content, true)
      return
    }
    const children = vnode.children as { default?: () => unknown } | unknown[] | null
    if (children && !Array.isArray(children) && typeof children.default === 'function') {
      collect(children.default(), true)
      return
    }
    collect(children, true)
  }
  getTileContent().forEach(node => collect(node))
  return controls
}
function getTileContentTooltip(content: VNodeChild): string {
  if (Array.isArray(content))
    return content.map(getTileContentTooltip).filter(Boolean).join('\n')
  if (!content || typeof content !== 'object')
    return ''

  const vnode = content as { props?: Record<string, unknown>, component?: { exposed?: Record<string, unknown>, proxy?: Record<string, unknown> } | null }
  if (vnode.props?.visible === false)
    return ''
  const childApi = vnode.component?.exposed ?? vnode.component?.proxy
  const getVisible = childApi?.getVisible
  if (typeof getVisible === 'function' && !getVisible.call(childApi))
    return ''
  const ariaAndTooltipText = childApi?._getAriaAndTooltipText
  if (typeof ariaAndTooltipText === 'function')
    return String(ariaAndTooltipText.call(childApi) ?? '')
  const getTooltip = childApi?.getTooltip_AsString
  if (typeof getTooltip === 'function')
    return String(getTooltip.call(childApi) ?? '')
  const tooltip = vnode.props?.tooltip
  return typeof tooltip === 'string' ? tooltip : ''
}
function getTileContentAriaText(): string {
  if (isInActionScope.value || !['ContentMode', 'ArticleMode', 'ActionMode'].includes(values.mode))
    return ''
  return getTileContent().map(getTileContentTooltip).filter(Boolean).join('\n')
}
function getAriaAndTooltipText(): string {
  if (values.state === 'Disabled')
    return ''
  const header = [values.header, props._actionTile && values.priorityText ? values.priorityText : values.subheader, values.imageDescription].filter(Boolean).join('\n')
  const content = [getTileContentAriaText(), values.additionalTooltip].filter(Boolean).join('\n')
  const info = [values.systemInfo, values.appShortcut].filter(Boolean).join('\n')
  const badgeDescription = badgeText.value ? `${badgeText.value} ${getUi5GenericTileMessage('GENERICTILE_BADGE_APP')}` : ''
  const text = [badgeDescription, header, content, info].filter(Boolean).join('\n')
  if (values.state === 'Loading')
    return `${text}\n${getUi5GenericTileMessage('INFOTILE_LOADING')}`
  if (values.state === 'Failed')
    return `${text}\n${values.failedText || getUi5GenericTileMessage('INFOTILE_CANNOT_LOAD_TILE')}`
  return text.trim() ? text : ''
}
function getSizeDescription(): string {
  if (props._actionTile)
    return getUi5GenericTileMessage('ACTION_TILE_SIZE')
  const navigational = hasPressHandler.value || Boolean(values.url)
  const key = values.frameType === 'TwoByHalf'
    ? navigational ? 'GENERIC_TILE_NAVIGATIONAL_FLAT_WIDE_SIZE' : 'GENERIC_TILE_ACTION_FLAT_WIDE_SIZE'
    : values.frameType === 'OneByHalf'
      ? navigational ? 'GENERIC_TILE_NAVIGATIONAL_FLAT_SIZE' : 'GENERIC_TILE_ACTION_FLAT_SIZE'
      : values.frameType === 'TwoByOne'
        ? navigational ? 'GENERIC_TILE_NAVIGATIONAL_WIDE_SIZE' : 'GENERIC_TILE_ACTION_WIDE_SIZE'
        : navigational ? 'GENERIC_TILE_NAVIGATIONAL_ROLE_DESCRIPTION' : 'GENERIC_TILE_ACTION_ROLE_DESCRIPTION'
  return getUi5GenericTileMessage(key)
}
function getAriaText(hideSizeAnnouncement = false): string {
  let text = getAriaAndTooltipText()
  if (isInActionScope.value && values.scope !== 'ActionMore')
    text = `${getUi5GenericTileMessage('GENERICTILE_ACTIONS_ARIA_TEXT')} ${text}`
  if (values.ariaLabel)
    text = `${values.ariaLabel} ${text}`
  if (!hideSizeAnnouncement) {
    if (linkTileContents.value.length > 0)
      text = `${text.trim()}\n${getUi5GenericTileMessage('GENERICTILE_LINK_TILE_CONTENT_DESCRIPTION')}`
    else if (String(values.frameType) !== 'Stretch')
      text = `${text.trim()}\n${getSizeDescription()}`
  }
  return text.trim()
}
function setProperty(name: TileRenderProperty, value: string | number | boolean | null) {
  if (!propertyNames.includes(name))
    return setInheritedProperty(name, value)
  const defaulted = value ?? metadata.getPropertyDefaults()[name]
  const enumNormalized = normalizeEnumProperty(name, defaulted)
  const normalized = name === 'width' ? normalizeWidth(enumNormalized) : enumNormalized
  if (Object.is(values[name], normalized))
    return api
  Object.assign(values, { [name]: normalized })
  emitEvent(`update:${name}`, normalized)
  return api
}
function setTooltip(value: unknown) {
  tooltipOverride.value = typeof value === 'string' ? value : null
  emitEvent('update:tooltip', tooltipOverride.value)
  return api
}
function getBackgroundColor() {
  if (values.backgroundColor !== null && values.backgroundColor !== undefined)
    return values.backgroundColor
  return (root.value ? getComputedStyle(root.value).getPropertyValue('--sapLegendColor9').trim() : '') || '#5b738b'
}
function setTileContent(content: NonNullable<Ui5GenericTileProps['tileContent']>) {
  tileContentOverride.value = [...content]
  emit('update:tileContent', [...tileContentOverride.value])
  return api
}
function getActionButtons() {
  return [...actionButtons.value]
}
function setActionButtons(buttons: NonNullable<Ui5GenericTileProps['actionButtons']>) {
  actionButtonsOverride.value = [...buttons]
  emitEvent('update:actionButtons', [...actionButtonsOverride.value])
  return api
}
function getLinkTileContents() {
  return [...linkTileContents.value]
}
function setLinkTileContents(contents: NonNullable<Ui5GenericTileProps['linkTileContents']>) {
  linkTileContentsOverride.value = [...contents]
  emitEvent('update:linkTileContents', [...linkTileContentsOverride.value])
  return api
}
function getBadge() {
  return badge.value ?? null
}
function setBadge(value: Ui5GenericTileBadge | null) {
  badgeOverride.value = value
  emitEvent('update:badge', value)
  return api
}
function getIcon(): VNodeChild | null {
  if (iconOverride.value !== undefined)
    return iconOverride.value as VNodeChild | null
  return (values as Record<string, unknown>).icon as VNodeChild | null
}
function setIcon(value: VNodeChild | null) {
  iconOverride.value = value
  emitEvent('update:icon', value)
  return api
}
function firePress(action: Ui5GenericTilePressAction = 'Press', domRef = root.value): Ui5GenericTilePublicApi {
  const parameters: Readonly<Ui5GenericTilePressParameters> = Object.freeze({ scope: values.scope, action, domRef })
  const event = Object.freeze({
    type: 'press' as const,
    target: api,
    parameters,
    getSource: () => api,
    getParameter: <Name extends keyof Ui5GenericTilePressParameters>(name: Name) => parameters[name],
    getParameters: () => parameters,
  }) as Ui5GenericTilePressEvent
  emitEvent('press', event)
  for (const item of pressListeners.value)
    item.handler.call(item.listener ?? api, event)
  return api
}

function getAggregatedObjects(recursive = false, condition?: (element: unknown) => boolean) {
  const children = [
    ...getTileContent(),
    ...getActionButtons(),
    ...getLinkTileContents(),
    ...getAggregationItems('customData'),
    ...getAggregationItems('dependents'),
    ...getAggregationItems('dragDropConfig'),
    getAggregationItems('layoutData')[0],
    getAggregationItems('tooltip')[0],
    getBadge(),
    getIcon(),
  ].filter(value => value != null)
  const found: unknown[] = []
  const visited = new Set<unknown>()
  const visit = (child: unknown) => {
    if (!child || visited.has(child))
      return
    visited.add(child)
    if (!condition || condition(child))
      found.push(child)
    if (recursive) {
      const nested = (child as { findAggregatedObjects?: (recursive?: boolean, condition?: (value: unknown) => boolean) => unknown[] }).findAggregatedObjects
      if (typeof nested === 'function')
        found.push(...nested.call(child, true, condition))
    }
  }
  children.forEach(visit)
  return found
}

function isFocusable() {
  return !destroyed.value && values.visible && values.state !== 'Disabled' && !getBlocked() && !busyIndicatorVisible.value && root.value?.tabIndex !== -1
}

function placeAt(reference: string | Element | { getDomRef: () => Element | null }, position: 'first' | 'last' | 'only' | number = 'last') {
  const target = typeof reference === 'string'
    ? document.getElementById(reference)
    : reference instanceof Element ? reference : reference?.getDomRef()
  if (!target || !root.value)
    throw new Error(`placeAt() requires a mounted GenericTile and existing DOM target for ${api.toString()}`)
  if (target === root.value || root.value.contains(target))
    throw new Error('placeAt() target must not be the GenericTile or its descendant.')
  if (typeof position === 'number' && !Number.isInteger(position))
    throw new TypeError('placeAt() position must be an integer.')
  if (position === 'only') {
    for (const child of [...target.children]) {
      if (child !== root.value)
        child.remove()
    }
    target.appendChild(root.value)
  }
  else if (position === 'first') {
    target.insertBefore(root.value, [...target.children].find(child => child !== root.value) ?? null)
  }
  else if (typeof position === 'number') {
    const siblings = [...target.children].filter(child => child !== root.value)
    target.insertBefore(root.value, siblings[Math.max(0, Math.min(position, siblings.length))] ?? null)
  }
  else {
    target.appendChild(root.value)
  }
  return api
}

function data(keyOrValues?: string | Record<string, unknown> | null, value?: unknown, writeToDom = false): unknown {
  const customData = getAggregationItems('customData') as Array<{ getKey?: () => string, getValue?: () => unknown, setValue?: (value: unknown) => unknown, setWriteToDom?: (value: boolean) => unknown, key?: string, value?: unknown, writeToDom?: boolean }>
  const setValue = (key: string, next: unknown, write = false) => {
    const existing = customData.find(item => item.getKey?.() === key || item.key === key)
    if (next === null) {
      const index = customData.indexOf(existing!)
      if (index >= 0)
        (api as unknown as Record<string, (value: unknown) => unknown>).removeCustomData(existing)
    }
    else if (existing) {
      existing.setValue?.(next)
      existing.setWriteToDom?.(write)
      if (!existing.setValue)
        Object.assign(existing, { value: next, writeToDom: write })
    }
    else {
      (api as unknown as Record<string, (value: unknown) => unknown>).addCustomData({ key, value: next, writeToDom: write })
    }
  }
  if (arguments.length === 0)
    return Object.fromEntries(customData.map(item => [item.getKey?.() ?? item.key ?? '', item.getValue?.() ?? item.value]))
  if (arguments.length === 1) {
    if (keyOrValues === null) {
      (api as unknown as Record<string, () => unknown>).destroyCustomData()
      return api
    }
    if (typeof keyOrValues === 'string')
      return customData.find(item => item.getKey?.() === keyOrValues || item.key === keyOrValues)?.getValue?.() ?? customData.find(item => item.key === keyOrValues)?.value ?? null
    if (keyOrValues && typeof keyOrValues === 'object') {
      for (const [key, next] of Object.entries(keyOrValues)) setValue(key, next)
      return api
    }
    throw new TypeError('data() expects a string, object, or null.')
  }
  if (typeof keyOrValues !== 'string')
    throw new TypeError('data() expects a string key.')
  setValue(keyOrValues, value, writeToDom)
  return api
}
function isNestedInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element))
    return false
  const interactive = target.closest('button, a, input, textarea, select, [contenteditable="true"], [role="button"], [role="link"]')
  return interactive !== null && interactive !== root.value
}
function onClick(event: MouseEvent) {
  if (props._actionTile && isLink.value)
    event.preventDefault()
  if (isNestedInteractiveTarget(event.target)) {
    if (isLink.value)
      event.preventDefault()
    return
  }
  if (values.state === 'Disabled' || !values.pressEnabled || values.scope === 'ActionRemove' || getBlocked() || busyIndicatorVisible.value)
    return
  if (!isLink.value || props._actionTile)
    firePress()
}
function onKeyDown(event: KeyboardEvent) {
  if (props._actionTile && isLink.value && ['Enter', ' '].includes(event.key))
    event.preventDefault()
  if ((isLink.value && !props._actionTile) || values.state === 'Disabled' || values.scope === 'ActionRemove' || getBlocked() || busyIndicatorVisible.value || isNestedInteractiveTarget(event.target))
    return
  if (event.key !== 'Enter' && event.key !== ' ')
    return
  event.preventDefault()
  if (event.repeat || pressedActivationKeys.has(event.key))
    return
  pressedActivationKeys.add(event.key)
  keyboardPressActive.value = true
}
function onKeyUp(event: KeyboardEvent) {
  if ((isLink.value && !props._actionTile) || isNestedInteractiveTarget(event.target))
    return
  if (!pressedActivationKeys.delete(event.key))
    return
  keyboardPressActive.value = pressedActivationKeys.size > 0
  if (values.state !== 'Disabled' && values.pressEnabled && values.scope !== 'ActionRemove' && !getBlocked() && !busyIndicatorVisible.value)
    firePress()
}
function clearKeyboardPress() {
  pressedActivationKeys.clear()
  keyboardPressActive.value = false
}
function onPointerDown(event: PointerEvent) {
  if (isNestedInteractiveTarget(event.target) || values.state === 'Disabled' || values.scope === 'ActionRemove' || getBlocked() || busyIndicatorVisible.value)
    return
  pointerPressActive.value = true
}
function clearPointerPress() {
  pointerPressActive.value = false
}
const propertyApi = Object.fromEntries(propertyNames.map((name) => {
  const suffix = name[0]!.toUpperCase() + name.slice(1)
  return [[`get${suffix}`, () => values[name]], [`set${suffix}`, (value: unknown) => setProperty(name, value as never)]]
}).flat())
const inheritedPropertyApi = Object.fromEntries(Object.keys(metadata.getAllProperties())
  .filter(name => !propertyNames.includes(name as Ui5GenericTileProperty))
  .map((name) => {
    const suffix = name[0]!.toUpperCase() + name.slice(1)
    return [[`get${suffix}`, () => getInheritedProperty(name)], [`set${suffix}`, (value: unknown) => setInheritedProperty(name, value)]]
  }).flat())
const styleClassApi = createUi5ControlStyleClassApi(
  () => styleClasses.value,
  (value) => { styleClasses.value = value },
  () => root.value,
  () => api,
)

watch(() => inheritedProperties.busy, (busy) => {
  if (busyTimer)
    clearTimeout(busyTimer)
  if (!busy) {
    busyIndicatorVisible.value = false
    return
  }
  const delay = Math.max(0, Number(inheritedProperties.busyIndicatorDelay) || 0)
  if (delay === 0) {
    busyIndicatorVisible.value = true
  }
  else {
    busyTimer = setTimeout(() => {
      busyIndicatorVisible.value = true
    }, delay)
  }
}, { immediate: true })

function applySettings(settings?: Record<string, unknown> | null) {
  if (settings == null)
    return api
  if (typeof settings !== 'object' || Array.isArray(settings))
    throw new TypeError('ManagedObject.applySettings expects a settings object.')
  for (const [name, value] of Object.entries(settings)) {
    if (name === 'id')
      continue
    if (metadata.getAllProperties()[name]) {
      const setter = (api as unknown as Record<string, unknown>)[`set${name[0]!.toUpperCase()}${name.slice(1)}`]
      if (typeof setter === 'function')
        (setter as (value: unknown) => unknown)(value)
      continue
    }
    if (metadata.getAllAggregations()[name]) {
      const aggregation = metadata.getAllAggregations()[name]!
      const singular = aggregation.singularName ?? name
      const method = `${aggregation.multiple ? 'add' : 'set'}${singular[0]!.toUpperCase()}${singular.slice(1)}`
      const mutator = (api as unknown as Record<string, unknown>)[method]
      if (typeof mutator === 'function') {
        for (const child of Array.isArray(value) ? value : [value]) (mutator as (value: unknown) => unknown)(child)
      }
      continue
    }
    if (metadata.getAllEvents()[name]) {
      for (const entry of Array.isArray(value) ? value : [value]) {
        const handlers = Array.isArray(entry) ? entry : [entry]
        attachEvent(name, ...handlers)
      }
      continue
    }
    if (name === 'models' && value && typeof value === 'object') {
      const model = value as Record<string, unknown>
      if (typeof (model as { getProperty?: unknown }).getProperty === 'function') {
        modelContext.setModel(model)
      }
      else {
        for (const [modelName, item] of Object.entries(model)) modelContext.setModel(item as object, modelName === 'undefined' ? undefined : modelName)
      }
      continue
    }
    if (name === 'bindingContexts' && value && typeof value === 'object') {
      for (const [modelName, context] of Object.entries(value as Record<string, Ui5ModelBindingContext | null>))
        modelContext.setBindingContext(context, modelName === 'undefined' ? undefined : modelName)
      continue
    }
    if (name === 'objectBindings') {
      if (typeof value === 'string' || (value && typeof value === 'object' && 'path' in value)) {
        bindObject(value as Ui5BindingInput)
      }
      else if (value && typeof value === 'object') {
        for (const [modelName, binding] of Object.entries(value as Record<string, Ui5BindingInput>))
          bindObject(typeof binding === 'string' ? { path: binding, model: modelName === 'undefined' ? undefined : modelName } : { ...binding, model: modelName === 'undefined' ? undefined : modelName })
      }
      else {
        throw new TypeError('objectBindings must be a path or binding info.')
      }
      continue
    }
    if (!metadata.hasSpecialSetting(name))
      throw new Error(`ManagedObject.apply: encountered unknown setting '${name}' for class '${metadata.getName()}'`)
  }
  return api
}

function normalizeBindingInfo(input: Ui5BindingInput): Ui5BindingInfo {
  const info: Ui5BindingInfo = typeof input === 'string' ? { path: input } : { ...input }
  if (info.path) {
    const separator = info.path.indexOf('>')
    if (separator >= 0) {
      if (info.model === undefined)
        info.model = info.path.slice(0, separator)
      info.path = info.path.slice(separator + 1)
    }
  }
  if (!info.path && !Object.hasOwn(info, 'value'))
    throw new TypeError('A property binding requires a path or static value.')
  return info
}

function getResolvedBindingPath(binding: ActiveTilePropertyBinding) {
  const path = binding.info.path
  if (!path)
    return undefined
  if (path.startsWith('/'))
    return path
  const contextPath = modelContext.getBindingContext(binding.modelName)?.getPath()
  return contextPath ? `${contextPath.replace(/\/$/, '')}/${path}` : path
}

function readBindingPath(model: Ui5ModelInstance | undefined, path: string, context?: Ui5ModelBindingContext | null) {
  if (!model)
    return undefined
  const source = model as Ui5ModelInstance & { getProperty?: (path: string, context?: unknown) => unknown, getObject?: (path?: string, context?: unknown) => unknown }
  if (source.getProperty)
    return source.getProperty(path, context)
  if (source.getObject)
    return source.getObject(path, context)
  return path.split('/').filter(Boolean).reduce<unknown>((value, segment) => value && typeof value === 'object' ? (value as Record<string, unknown>)[segment] : undefined, model)
}

function writeBindingPath(model: Ui5ModelInstance | undefined, path: string, value: unknown, context?: Ui5ModelBindingContext | null) {
  if (!model)
    return
  const source = model as Ui5ModelInstance & { setProperty?: (path: string, value: unknown, context?: unknown) => unknown }
  if (source.setProperty) {
    source.setProperty(path, value, context)
    return
  }
  const segments = path.split('/').filter(Boolean)
  const last = segments.pop()
  if (!last)
    return
  let owner = model as Record<string, unknown>
  for (const segment of segments) {
    const next = owner[segment]
    if (!next || typeof next !== 'object')
      return
    owner = next as Record<string, unknown>
  }
  owner[last] = value
}

function getBindingValue(binding: ActiveTilePropertyBinding) {
  const external = binding.nativeBinding?.getExternalValue?.()
  if (external !== undefined)
    return external
  const internal = binding.nativeBinding?.getValue?.()
  if (internal !== undefined)
    return internal
  return binding.resolvedPath
    ? readBindingPath(modelContext.getModel(binding.modelName), binding.resolvedPath, modelContext.getBindingContext(binding.modelName))
    : binding.info.value
}

function getBindingMode(binding: ActiveTilePropertyBinding): 'OneWay' | 'TwoWay' | 'OneTime' {
  if (binding.info.mode)
    return binding.info.mode
  if (binding.nativeBinding?.getBindingMode)
    return binding.nativeBinding.getBindingMode() as 'OneWay' | 'TwoWay' | 'OneTime'
  if (binding.info.formatter)
    return 'OneWay'
  const model = modelContext.getModel(binding.modelName) as (Ui5ModelInstance & { getDefaultBindingMode?: () => 'OneWay' | 'TwoWay' | 'OneTime' }) | undefined
  return model?.getDefaultBindingMode?.() ?? 'TwoWay'
}

function applyBindingValue(name: string, binding: ActiveTilePropertyBinding) {
  let value = getBindingValue(binding)
  if (binding.info.formatter) {
    try {
      value = binding.info.formatter.call(api, value)
    }
    catch {
      return
    }
  }
  if (value && typeof value === 'object' && 'then' in value) {
    void Promise.resolve(value).then(next => setBoundProperty(name, binding, next), () => undefined)
    return
  }
  setBoundProperty(name, binding, value)
}

function setBoundProperty(name: string, binding: ActiveTilePropertyBinding, value: unknown) {
  binding.applying = true
  try {
    const setter = (api as unknown as Record<string, unknown>)[`set${name[0]!.toUpperCase()}${name.slice(1)}`]
    if (typeof setter === 'function')
      (setter as (value: unknown) => unknown)(value)
  }
  finally {
    binding.applying = false
  }
}

function bindProperty(name: string, input: Ui5BindingInput) {
  if (!metadata.getAllProperties()[name])
    throw new Error(`Cannot bind unknown property "${name}".`)
  unbindProperty(name, true)
  const info = normalizeBindingInfo(input)
  const binding: ActiveTilePropertyBinding = { info, modelName: info.model ?? '', applying: false, onChange: () => applyBindingValue(name, binding) }
  const bindModel = (model: Ui5ModelInstance | undefined) => {
    binding.stopModelValueWatch?.()
    binding.stopModelValueWatch = undefined
    binding.nativeBinding?.detachChange?.(binding.onChange)
    binding.attachedModel?.detachPropertyChange?.(binding.onChange)
    binding.attachedModel = undefined
    binding.nativeBinding?.destroy?.()
    binding.nativeBinding = undefined
    binding.resolvedPath = getResolvedBindingPath(binding)
    if (model && info.path) {
      const bindable = model as Ui5ModelInstance & { bindProperty?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle }
      binding.nativeBinding = info.binding ?? bindable.bindProperty?.(info.path, modelContext.getBindingContext(binding.modelName), info.parameters)
      binding.nativeBinding?.attachChange?.(binding.onChange)
    }
    if (info.mode === 'OneTime') {
      binding.onChange()
      return
    }
    binding.stopModelValueWatch = watch(() => getBindingValue(binding), binding.onChange, { immediate: true, flush: 'sync' })
    const observable = model as (Ui5ModelInstance & { attachPropertyChange?: (handler: () => void) => unknown }) | undefined
    if (!binding.nativeBinding && observable?.attachPropertyChange) {
      observable.attachPropertyChange(binding.onChange)
      binding.attachedModel = observable
    }
  }
  propertyBindings.set(name, binding)
  if (info.path) {
    binding.stopModelWatch = watch(() => modelContext.getModel(binding.modelName), bindModel, { immediate: true, flush: 'sync' })
    binding.stopContextWatch = watch(() => modelContext.getBindingContext(binding.modelName), () => bindModel(modelContext.getModel(binding.modelName)), { flush: 'sync' })
  }
  else {
    binding.onChange()
  }
  binding.stopPropertyWatch = watch(() => getPropertyValue(name), (value) => {
    if (binding.applying || getBindingMode(binding) !== 'TwoWay')
      return
    if (binding.nativeBinding?.setExternalValue)
      binding.nativeBinding.setExternalValue(value)
    else if (binding.nativeBinding?.setValue)
      binding.nativeBinding.setValue(value)
    else if (binding.resolvedPath)
      writeBindingPath(modelContext.getModel(binding.modelName), binding.resolvedPath, value, modelContext.getBindingContext(binding.modelName))
  }, { flush: 'sync' })
  return api
}

function getPropertyValue(name: string) {
  if (Object.hasOwn(inheritedProperties, name))
    return getInheritedProperty(name)
  if (name in values)
    return values[name as Ui5GenericTileProperty]
  return getInheritedProperty(name)
}

function unbindProperty(name: string, suppressReset = false) {
  const binding = propertyBindings.get(name)
  if (!binding)
    return api
  binding.stopModelWatch?.()
  binding.stopContextWatch?.()
  binding.stopModelValueWatch?.()
  binding.stopPropertyWatch?.()
  binding.nativeBinding?.detachChange?.(binding.onChange)
  binding.attachedModel?.detachPropertyChange?.(binding.onChange)
  binding.nativeBinding?.destroy?.()
  propertyBindings.delete(name)
  if (!suppressReset) {
    const reset = (api as unknown as Record<string, unknown>)[`set${name[0]!.toUpperCase()}${name.slice(1)}`]
    if (typeof reset === 'function')
      (reset as (value: unknown) => unknown)(metadata.getPropertyDefaults()[name])
  }
  return api
}
function setBoundAggregation(name: string, items: unknown[]) {
  if (name === 'tileContent')
    setTileContent(items as VNodeChild[])
  else if (name === 'actionButtons')
    setActionButtons(items as VNodeChild[])
}

function bindAggregation(name: string, input: Ui5BindingInput, template?: unknown) {
  if (!metadata.getAllAggregations()[name]?.bindable)
    throw new Error(`Aggregation "${name}" is not bindable.`)
  if (name !== 'tileContent' && name !== 'actionButtons')
    throw new Error(`Aggregation "${name}" cannot be bound on ${metadata.getName()}.`)
  const info = normalizeBindingInfo(input)
  if (!info.path)
    throw new TypeError(`Aggregation binding "${name}" requires a path.`)
  if (template !== undefined)
    info.template = template
  if (typeof info.factory !== 'function' && (!info.template || !isVNode(info.template)))
    throw new Error(`Aggregation binding "${name}" requires a template VNode or factory.`)
  unbindAggregation(name)
  const active: ActiveTileAggregationBinding = { info, modelName: info.model ?? '', items: [], onChange: () => {} }
  const materialize = (context: Ui5ModelBindingContext, index: number) => {
    if (info.factory)
      return info.factory(`${id.value}-${name}-${index}`, context)
    const templateVNode = info.template as VNode
    return h(Ui5GenericTileBoundContext, { key: `${name}-${index}`, context, modelName: active.modelName }, {
      default: () => [cloneVNode(templateVNode)],
    })
  }
  const bindToModel = (model: Ui5ModelInstance | undefined) => {
    active.nativeBinding?.detachChange?.(active.onChange)
    active.nativeBinding?.destroy?.()
    active.nativeBinding = undefined
    active.items = []
    setBoundAggregation(name, [])
    if (!model)
      return
    const listModel = model as Ui5ModelInstance & {
      bindList?: (path: string, context?: unknown, sorters?: unknown, filters?: unknown, parameters?: Record<string, unknown>) => Ui5GenericTileListBinding
    }
    if (!listModel.bindList)
      throw new TypeError(`Model for aggregation "${name}" does not support list binding.`)
    active.nativeBinding = listModel.bindList(info.path!, modelContext.getBindingContext(active.modelName), info.sorters, info.filters, info.parameters)
    active.nativeBinding.attachChange?.(active.onChange)
    active.onChange()
  }
  active.onChange = () => {
    const binding = active.nativeBinding
    if (!binding)
      return
    const length = binding.getLength?.() ?? 0
    const contexts = binding.getContexts?.(0, length) ?? []
    active.items = contexts.map(materialize)
    setBoundAggregation(name, active.items)
  }
  aggregationBindings.set(name, active)
  active.stopModelWatch = watch(() => modelContext.getModel(active.modelName), bindToModel, { immediate: true, flush: 'sync' })
  active.stopContextWatch = watch(() => modelContext.getBindingContext(active.modelName), () => bindToModel(modelContext.getModel(active.modelName)), { flush: 'sync' })
  return api
}

function unbindAggregation(name: string, suppressReset = false) {
  const active = aggregationBindings.get(name)
  if (!active)
    return api
  active.stopModelWatch?.()
  active.stopContextWatch?.()
  active.nativeBinding?.detachChange?.(active.onChange)
  active.nativeBinding?.destroy?.()
  aggregationBindings.delete(name)
  if (!suppressReset)
    setBoundAggregation(name, [])
  return api
}
function bindObject(input: Ui5BindingInput, modelName?: string) {
  const info = normalizeBindingInfo(typeof input === 'string' ? { path: input, model: modelName } : { ...input, model: input.model ?? modelName })
  if (!info.path)
    throw new TypeError('An object binding requires a path.')
  const name = info.model ?? ''
  unbindObject(name)
  const active: ActiveTileObjectBinding = { info, modelName: name, onChange: () => {} }
  const bindToModel = (model: Ui5ModelInstance | undefined) => {
    active.nativeBinding?.detachChange?.(active.onChange)
    active.nativeBinding?.destroy?.()
    active.nativeBinding = undefined
    if (!model) {
      modelContext.setBindingContext(undefined, name)
      return
    }
    const bindable = model as Ui5ModelInstance & {
      bindContext?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle
      bindObject?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle
    }
    active.nativeBinding = info.binding ?? bindable.bindContext?.(info.path!, modelContext.getParentBindingContext?.(name), info.parameters) ?? bindable.bindObject?.(info.path!, modelContext.getParentBindingContext?.(name), info.parameters)
    const apply = () => {
      const context = active.nativeBinding?.getBoundContext?.() as Ui5ModelBindingContext | undefined
      if (context)
        modelContext.setBindingContext(context, name)
      fireManagedEvent('modelContextChange', { modelName: name || undefined })
    }
    active.onChange = apply
    active.nativeBinding?.attachChange?.(apply)
    apply()
  }
  objectBindings.set(name, active)
  active.stopModelWatch = watch(() => modelContext.getModel(name), bindToModel, { immediate: true, flush: 'sync' })
  active.stopParentContextWatch = watch(() => modelContext.getParentBindingContext?.(name), () => bindToModel(modelContext.getModel(name)), { flush: 'sync' })
  return api
}
function unbindObject(modelName?: string) {
  const name = modelName ?? ''
  const active = objectBindings.get(name)
  if (active) {
    active.stopModelWatch?.()
    active.stopParentContextWatch?.()
    active.nativeBinding?.detachChange?.(active.onChange)
    active.nativeBinding?.destroy?.()
    objectBindings.delete(name)
  }
  modelContext.setBindingContext(undefined, name)
  fireManagedEvent('modelContextChange', { modelName: name || undefined })
  return api
}
function findAggregatedObjects(recursive = false, condition?: (element: unknown) => boolean) {
  return getAggregatedObjects(recursive, condition)
}
function findElements(recursive = false, condition?: (element: unknown) => boolean) {
  return getAggregatedObjects(recursive, (value) => {
    const child = value as { isA?: (name: string) => boolean, getMetadata?: () => { isA?: (name: string) => boolean } }
    return Boolean(child?.isA?.('sap.ui.core.Element') || child?.getMetadata?.().isA?.('sap.ui.core.Element')) && (!condition || condition(value))
  })
}
function destroy() {
  if (destroyed.value)
    return api
  destroyed.value = true
  parent.value = null
  for (const name of [...propertyBindings.keys()])
    unbindProperty(name, true)
  for (const name of [...aggregationBindings.keys()])
    unbindAggregation(name, true)
  for (const name of [...objectBindings.keys()])
    unbindObject(name)
  for (const registration of browserEvents)
    registration.target?.removeEventListener(registration.type, registration.handler)
  browserEvents.length = 0
  managedEvents.clear()
  for (const child of getAggregatedObjects())
    (child as { destroy?: () => unknown } | null)?.destroy?.()
  return api
}
let cloneSequence = 0
function clone(idSuffix?: string, localIds?: string[], options?: Record<string, unknown> | null) {
  if (!instance?.type)
    throw new Error('The Vue component type is unavailable for cloning.')
  const suffix = idSuffix || `clone-${++cloneSequence}`
  const cloneChildren = options == null || options.cloneChildren === true
  const cloneBindings = options == null || options.cloneBindings === true
  const cloneProps: Record<string, unknown> = { id: `${id.value}-${suffix}`, _actionTile: props._actionTile, _actionTileHeaderImage: actionHasHeaderImage.value }
  for (const name of Object.keys(metadata.getAllProperties())) {
    if (cloneBindings && api.isBound(name))
      continue
    const getter = (api as unknown as Record<string, unknown>)[`get${name[0]!.toUpperCase()}${name.slice(1)}`]
    if (typeof getter === 'function')
      cloneProps[name] = (getter as () => unknown)()
  }
  if (cloneChildren) {
    const copy = (value: unknown): unknown => {
      if (isVNode(value))
        return cloneVNode(value)
      const managed = value as { clone?: (idSuffix?: string) => unknown } | null
      return typeof managed?.clone === 'function' ? managed.clone(suffix) : value
    }
    cloneProps.tileContent = getTileContent().map(value => copy(value))
    cloneProps.actionButtons = getActionButtons().map(value => copy(value))
    cloneProps.linkTileContents = getLinkTileContents().map(value => copy(value))
    cloneProps.customData = getAggregationItems('customData').map(value => copy(value))
    cloneProps.dependents = getAggregationItems('dependents').filter(value => value !== actionAvatarDescriptor.value).map(value => copy(value))
    cloneProps.dragDropConfig = getAggregationItems('dragDropConfig').map(value => copy(value))
    cloneProps.layoutData = copy(getAggregationItems('layoutData')[0] ?? null)
    cloneProps.tooltip = copy(tooltip.value)
    const badgeValue = getBadge()
    cloneProps.badge = badgeValue ? { ...badgeValue } : null
    cloneProps.icon = getIcon()
    const fieldHelpDisplay = inheritedAssociations.fieldHelpDisplay
    cloneProps.fieldHelpDisplay = typeof fieldHelpDisplay === 'string' && localIds?.includes(fieldHelpDisplay) ? `${fieldHelpDisplay}-${suffix}` : fieldHelpDisplay
  }
  else {
    cloneProps.tileContent = []
    cloneProps.actionButtons = []
    cloneProps.linkTileContents = []
    cloneProps.customData = []
    cloneProps.dependents = []
    cloneProps.dragDropConfig = []
    cloneProps.layoutData = null
    cloneProps.tooltip = null
    cloneProps.badge = null
    cloneProps.icon = null
    cloneProps.fieldHelpDisplay = null
  }
  cloneProps.models = Object.fromEntries(modelContext.getOwnModels())
  cloneProps.bindingContexts = Object.fromEntries(modelContext.getOwnBindingContexts?.() ?? [])
  cloneProps.ui5CloneEvents = Object.fromEntries([...managedEvents].map(([eventId, registrations]) => [
    eventId,
    registrations.map(({ handler, listener, data, once }) => ({ handler, listener: listener === api ? undefined : listener, data, once })),
  ]))
  cloneProps.ui5ClonePressListeners = pressListeners.value.map(({ handler, listener }) => ({
    handler,
    listener: listener === api ? undefined : listener,
  }))
  if (cloneBindings) {
    const bindings: Record<string, Ui5BindingInfo> = {}
    for (const [name, active] of propertyBindings) {
      const { binding: _binding, ...info } = active.info
      bindings[name] = { ...info, parameters: info.parameters ? { ...info.parameters } : undefined }
    }
    for (const [name, active] of aggregationBindings) {
      const info = active.info
      const { binding: _binding, ...copy } = info
      bindings[name] = { ...copy, parameters: copy.parameters ? { ...copy.parameters } : undefined }
    }
    if (Object.keys(bindings).length)
      cloneProps.ui5CloneBindings = bindings
    if (objectBindings.size) {
      cloneProps.objectBindings = Object.fromEntries([...objectBindings].map(([name, active]) => [name || 'undefined', { ...active.info, model: name || undefined }]))
    }
  }
  for (const name of Object.keys(metadata.getAllEvents())) {
    const listener = `on${name[0]!.toUpperCase()}${name.slice(1)}`
    if (instance.vnode.props?.[listener])
      cloneProps[listener] = instance.vnode.props[listener]
  }
  const forwarded = Object.fromEntries(Object.entries(options ?? {}).filter(([key]) => !['cloneChildren', 'cloneBindings'].includes(key)))
  return h(instance.type, { ...cloneProps, ...forwarded })
}

function addEventDelegate(delegate: Record<string, unknown>, listener?: unknown) {
  const registration = { delegate, listener: listener ?? api, handlers: [] as EventListener[] }
  eventDelegates.push(registration)
  syncDelegate(registration)
  return api
}
function removeEventDelegate(delegate: Record<string, unknown>, listener?: unknown) {
  for (let index = eventDelegates.length - 1; index >= 0; index--) {
    const registration = eventDelegates[index]!
    if (registration.delegate === delegate && (listener === undefined || registration.listener === listener)) {
      for (const handler of registration.handlers) {
        const browserIndex = browserEvents.findIndex(item => item.handler === handler)
        if (browserIndex >= 0) {
          const [browserRegistration] = browserEvents.splice(browserIndex, 1)
          browserRegistration?.target?.removeEventListener(browserRegistration.type, handler)
        }
      }
      eventDelegates.splice(index, 1)
    }
  }
  return api
}
function attachBrowserEvent(eventType: string, handler: (event: Event) => unknown, listener?: unknown) {
  if (!eventType || typeof handler !== 'function')
    return api
  const actualListener = listener ?? api
  for (const type of eventType.trim().split(/\s+/)) {
    const proxy: EventListener = event => handler.call(actualListener, event)
    addEventListener(type, proxy, actualListener, handler)
  }
  return api
}
function detachBrowserEvent(eventType: string, handler: (event: Event) => unknown, listener?: unknown) {
  const actualListener = listener ?? api
  const types = eventType.trim().split(/\s+/)
  for (let index = browserEvents.length - 1; index >= 0; index--) {
    const registration = browserEvents[index]!
    if (types.includes(registration.type) && registration.listener === actualListener && registration.sourceHandler === handler) {
      registration.target?.removeEventListener(registration.type, registration.handler)
      browserEvents.splice(index, 1)
    }
  }
  return api
}

onBeforeUpdate(() => notifyEventDelegates('onBeforeRendering'))
onMounted(() => {
  if (typeof window.matchMedia === 'function') {
    lineModeMediaQuery = window.matchMedia('(min-width: 450px)')
    setLineModeMedia(lineModeMediaQuery.matches)
    lineModeMediaQuery.addEventListener('change', updateLineModeMedia)
    smallPhoneMediaQuery = window.matchMedia('(max-width: 374px)')
    smallPhoneViewport.value = smallPhoneMediaQuery.matches
    smallPhoneMediaQuery.addEventListener('change', updateSmallPhoneMedia)
    smallStretchMediaQuery = window.matchMedia('(max-width: 600px)')
    smallStretchViewport.value = smallStretchMediaQuery.matches
    smallStretchMediaQuery.addEventListener('change', updateSmallStretchMedia)
  }
  else {
    updateLineModeViewport()
    updateSmallPhoneViewport()
    updateSmallStretchViewport()
    window.addEventListener('resize', updateLineModeViewport)
    window.addEventListener('resize', updateSmallPhoneViewport)
    window.addEventListener('resize', updateSmallStretchViewport)
  }
  syncBrowserEvents()
  normalizeAutoFrameType()
  notifyEventDelegates('onAfterRendering')
})
onMounted(() => {
  for (const [name, binding] of Object.entries(props.objectBindings ?? {}))
    bindObject(typeof binding === 'string' ? { path: binding, model: name === 'undefined' ? undefined : name } : { ...binding, model: name === 'undefined' ? undefined : name })
  for (const [name, info] of Object.entries(props.ui5CloneBindings ?? {})) {
    if (metadata.getAllProperties()[name])
      bindProperty(name, info)
    else if (metadata.getAllAggregations()[name]?.bindable)
      bindAggregation(name, info)
  }
})
onUpdated(() => {
  syncBrowserEvents()
  normalizeAutoFrameType()
  notifyEventDelegates('onAfterRendering')
})
onBeforeUnmount(() => {
  lineModeMediaQuery?.removeEventListener('change', updateLineModeMedia)
  lineModeMediaQuery = undefined
  smallPhoneMediaQuery?.removeEventListener('change', updateSmallPhoneMedia)
  smallPhoneMediaQuery = undefined
  smallStretchMediaQuery?.removeEventListener('change', updateSmallStretchMedia)
  smallStretchMediaQuery = undefined
  window.removeEventListener('resize', updateLineModeViewport)
  window.removeEventListener('resize', updateSmallPhoneViewport)
  window.removeEventListener('resize', updateSmallStretchViewport)
  if (busyTimer)
    clearTimeout(busyTimer)
  for (const registration of browserEvents)
    registration.target?.removeEventListener(registration.type, registration.handler)
  browserEvents.length = 0
  for (const name of [...propertyBindings.keys()])
    unbindProperty(name, true)
  for (const name of [...aggregationBindings.keys()])
    unbindAggregation(name, true)
  for (const name of [...objectBindings.keys()])
    unbindObject(name)
  parent.value = null
})
api = {
  getId: () => id.value,
  getParent: () => parent.value?.parent ?? null,
  setParent: (value, aggregationName) => {
    parent.value = value === null ? null : { parent: value, aggregationName }
    return api
  },
  getTooltip: () => tooltip.value ?? null,
  setTooltip,
  getTooltip_AsString: () => tooltip.value ?? '',
  getTooltip_Text: () => tooltip.value ?? null,
  getDomRef: () => root.value,
  _getIconFrame: () => actionAvatar.value ?? actionAvatarDescriptor.value,
  getInterface: (name?: string) => name === undefined || metadata.isA(name) ? api : undefined,
  getMetadata: () => metadata as Ui5ManagedObjectMetadata,
  isA: name => metadata.isA(name),
  toString: () => `Element ${metadata.getName()}#${id.value}`,
  getOriginInfo: () => undefined,
  isDestroyed: () => destroyed.value,
  destroy,
  applySettings,
  prop,
  getGridItemRole: () => gridItemRole.value,
  setGridItemRole: (role) => { gridItemRole.value = role },
  getDropAreaRect: (layout: Ui5GenericTileDropLayout) => {
    const rect = root.value!.getBoundingClientRect().toJSON()
    const offset = values.dropAreaOffset
    if (layout === 'Horizontal') {
      rect.left -= offset
      rect.right += offset
    }
    else {
      rect.top -= offset
      rect.bottom += offset
    }
    return rect
  },
  getAriaText,
  isInActionRemoveScope: () => values.scope === 'ActionRemove',
  getProperty: (name: string) => name === 'backgroundColor'
    ? getBackgroundColor()
    : Object.hasOwn(inheritedProperties, name) ? getInheritedProperty(name) : name in values ? values[name as Ui5GenericTileProperty] : getInheritedProperty(name),
  setProperty: (name: Ui5GenericTileProperty, value: string | number | boolean | null) => propertyNames.includes(name) ? setProperty(name, value) : setInheritedProperty(name, value),
  bindProperty,
  unbindProperty,
  bindAggregation,
  unbindAggregation,
  bindObject,
  unbindObject,
  bindContext: bindObject,
  unbindContext: unbindObject,
  bindElement: bindObject,
  unbindElement: unbindObject,
  getObjectBinding: (name?: string) => objectBindings.get(name ?? '')?.nativeBinding,
  getElementBinding: (name?: string) => objectBindings.get(name ?? '')?.nativeBinding,
  getBinding: (name: string) => {
    const propertyBinding = propertyBindings.get(name)
    if (propertyBinding) {
      return propertyBinding.nativeBinding ?? {
        getValue: () => getBindingValue(propertyBinding),
        setValue: (value: unknown) => {
          const setter = (api as unknown as Record<string, unknown>)[`set${name[0]!.toUpperCase()}${name.slice(1)}`]
          if (typeof setter === 'function')
            (setter as (value: unknown) => unknown)(value)
        },
        getPath: () => propertyBinding.resolvedPath ?? propertyBinding.info.path ?? '',
        getType: () => propertyBinding.info.type,
        getFormatter: () => propertyBinding.info.formatter,
        getBindingMode: () => getBindingMode(propertyBinding),
      }
    }
    return aggregationBindings.get(name)?.nativeBinding ?? objectBindings.get(name)?.nativeBinding
  },
  getBindingInfo: (name: string) => propertyBindings.get(name)?.info ?? aggregationBindings.get(name)?.info ?? objectBindings.get(name)?.info,
  isBound: (name?: string) => name === undefined
    ? propertyBindings.size + aggregationBindings.size + objectBindings.size > 0
    : propertyBindings.has(name) || aggregationBindings.has(name) || objectBindings.has(name),
  getModel: (modelName?: string) => modelContext.getModel(modelName),
  setModel: (model: object | null, modelName?: string) => {
    modelContext.setModel(model, modelName)
    return api
  },
  getOwnModels: () => modelContext.getOwnModels(),
  hasModel: (modelName?: string) => modelContext.hasModel(modelName),
  getBindingContext: (modelName?: string) => modelContext.getBindingContext(modelName),
  setBindingContext: (context: unknown, modelName?: string) => {
    modelContext.setBindingContext(context as never, modelName)
    return api
  },
  getBindingContextPath: (modelName?: string) => modelContext.getBindingContext(modelName)?.getPath(),
  getObject: (modelName?: string) => modelContext.getBindingContext(modelName)?.getObject?.(),
  getPropertyValue: (path: string, modelName?: string) => modelContext.getBindingContext(modelName)?.getProperty?.(path),
  findAggregatedObjects,
  findElements,
  clone,
  isFocusable,
  focus: () => {
    if (!destroyed.value && isFocusable())
      root.value?.focus()
  },
  getIdForLabel: () => id.value,
  allowTextSelection: (allow: boolean) => {
    textSelectionAllowed.value = Boolean(allow)
    return api
  },
  placeAt,
  ...styleClassApi,
  attachEvent,
  attachEventOnce: (eventId: string, ...args: unknown[]) => {
    attachEvent(eventId, ...args)
    const list = managedEvents.get(eventId)
    if (list?.length)
      list[list.length - 1]!.once = true
    return api
  },
  detachEvent,
  fireEvent: fireManagedEvent,
  hasListeners: (eventId?: string) => eventId === undefined
    ? Boolean(instance?.vnode.props?.onPress) || pressListeners.value.length > 0 || [...managedEvents.values()].some(list => list.length > 0)
    : (eventId === 'press' && (Boolean(instance?.vnode.props?.onPress) || pressListeners.value.length > 0)) || (managedEvents.get(eventId)?.length ?? 0) > 0,
  attachBrowserEvent,
  detachBrowserEvent,
  addEventDelegate,
  removeEventDelegate,
  getBlocked,
  setBlocked: (value: boolean) => setInheritedProperty('blocked', value),
  getBusy: () => Boolean(getInheritedProperty('busy')),
  setBusy: (value: boolean) => setInheritedProperty('busy', value),
  isBusy: () => Boolean(getInheritedProperty('busy')),
  getBusyIndicatorDelay: () => getInheritedProperty('busyIndicatorDelay'),
  setBusyIndicatorDelay: (value: number) => setInheritedProperty('busyIndicatorDelay', value),
  getBusyIndicatorSize,
  setBusyIndicatorSize: (value: string) => setInheritedProperty('busyIndicatorSize', value),
  getFieldGroupIds: () => [...(getInheritedProperty('fieldGroupIds') as string[])],
  setFieldGroupIds: (value: string[]) => setInheritedProperty('fieldGroupIds', value),
  checkFieldGroupIds: (ids?: string[]) => ids === undefined
    || ids.some(value => (getInheritedProperty('fieldGroupIds') as string[]).includes(value)),
  triggerValidateFieldGroup: () => fireManagedEvent('validateFieldGroup', { fieldGroupIds: getInheritedProperty('fieldGroupIds') }),
  getControlsByFieldGroupId: (id: string) => findAggregatedObjects(true).filter((child) => {
    const getIds = (child as { getFieldGroupIds?: () => string[] } | null)?.getFieldGroupIds
    return typeof getIds === 'function' && getIds.call(child).includes(id)
  }),
  getControlsByFieldGroup: (id: string) => findAggregatedObjects(true).filter((child) => {
    const getIds = (child as { getFieldGroupIds?: () => string[] } | null)?.getFieldGroupIds
    return typeof getIds === 'function' && getIds.call(child).includes(id)
  }),
  getFieldHelpDisplay: () => inheritedAssociations.fieldHelpDisplay,
  setFieldHelpDisplay: (value: unknown) => {
    inheritedAssociations.fieldHelpDisplay = value
    emitEvent('update:fieldHelpDisplay', value)
    return api
  },
  data,
  ...generatedInheritedAggregationApi(),
  ...generatedEventApi(),
  ...inheritedPropertyApi,
  getTileContent,
  setTileContent,
  addTileContent: content => setTileContent([...getTileContent(), content]),
  insertTileContent: (content, index) => {
    const contents = getTileContent()
    contents.splice(Math.max(0, Math.min(index, contents.length)), 0, content)
    return setTileContent(contents)
  },
  indexOfTileContent: content => getTileContent().indexOf(content),
  removeTileContent: (contentOrIndex) => {
    const contents = getTileContent()
    const index = typeof contentOrIndex === 'number' ? contentOrIndex : contents.indexOf(contentOrIndex)
    if (index < 0 || index >= contents.length)
      return null
    const [removed] = contents.splice(index, 1)
    setTileContent(contents)
    return removed ?? null
  },
  removeAllTileContent: () => {
    const removed = getTileContent()
    setTileContent([])
    return removed
  },
  destroyTileContent: () => setTileContent([]),
  getActionButtons,
  setActionButtons,
  addActionButton: button => setActionButtons([...getActionButtons(), button]),
  insertActionButton: (button, index) => {
    const buttons = getActionButtons()
    buttons.splice(Math.max(0, Math.min(index, buttons.length)), 0, button)
    return setActionButtons(buttons)
  },
  indexOfActionButton: button => getActionButtons().indexOf(button),
  removeActionButton: (buttonOrIndex) => {
    const buttons = getActionButtons()
    const index = typeof buttonOrIndex === 'number' ? buttonOrIndex : buttons.indexOf(buttonOrIndex)
    if (index < 0 || index >= buttons.length)
      return null
    const [removed] = buttons.splice(index, 1)
    setActionButtons(buttons)
    return removed ?? null
  },
  removeAllActionButtons: () => {
    const removed = getActionButtons()
    setActionButtons([])
    return removed
  },
  destroyActionButtons: () => setActionButtons([]),
  getLinkTileContents,
  setLinkTileContents,
  addLinkTileContent: content => setLinkTileContents([...getLinkTileContents(), content]),
  insertLinkTileContent: (content, index) => {
    const contents = getLinkTileContents()
    contents.splice(Math.max(0, Math.min(index, contents.length)), 0, content)
    return setLinkTileContents(contents)
  },
  indexOfLinkTileContent: content => getLinkTileContents().indexOf(content),
  removeLinkTileContent: (contentOrIndex) => {
    const contents = getLinkTileContents()
    const index = typeof contentOrIndex === 'number' ? contentOrIndex : contents.indexOf(contentOrIndex)
    if (index < 0 || index >= contents.length)
      return null
    const [removed] = contents.splice(index, 1)
    setLinkTileContents(contents)
    return removed ?? null
  },
  removeAllLinkTileContents: () => {
    const removed = getLinkTileContents()
    setLinkTileContents([])
    return removed
  },
  destroyLinkTileContents: () => setLinkTileContents([]),
  getBadge,
  setBadge,
  destroyBadge: () => setBadge(null),
  getIcon,
  setIcon,
  destroyIcon: () => setIcon(null),
  attachPress: (handler, listener) => {
    pressListeners.value = [...pressListeners.value, { handler, listener }]
    return api
  },
  detachPress: (handler, listener) => {
    pressListeners.value = pressListeners.value.filter(item => item.handler !== handler || (listener !== undefined && item.listener !== listener))
    return api
  },
  firePress: () => firePress(),
  ...propertyApi,
  getBackgroundColor,
} as Ui5GenericTilePublicApi
for (const [eventId, registrations] of Object.entries(props.ui5CloneEvents ?? {})) {
  for (const registration of registrations) {
    attachEvent(eventId, toRaw(registration.data), registration.handler, toRaw(registration.listener) ?? api)
    const active = managedEvents.get(eventId)?.at(-1)
    if (active)
      active.once = registration.once
  }
}
pressListeners.value = (props.ui5ClonePressListeners ?? []).map(({ handler, listener }) => ({ handler, listener: toRaw(listener) }))
withUi5ManagedObjectFallbacks(api, metadata, { instance: getCurrentInstance() })
defineExpose(api)
</script>

<template>
  <template v-if="destroyed" />
  <span
    v-else-if="!values.visible"
    :id="`sap-ui-invisible-${id}`"
    :data-sap-ui="`sap-ui-invisible-${id}`"
    aria-hidden="true"
    class="sapUiHiddenPlaceholder"
  />
  <div v-else-if="props._actionTile && values.state === 'Loading'" :id="id" :ref="setRoot" v-bind="{ ...$attrs, ...blockedEvents }" class="sapMATStateLoading sapMAT" :class="[{ sapMATDynamicHeight: values.enableDynamicHeight, sapMATHeaderImage: actionHasHeaderImage, sapMATHideActionButton: !values.enableNavigationButton, sapUiLocalBusy: busyIndicatorVisible, sapMGTPressActive: keyboardPressActive || pointerPressActive }, styleClasses]" :aria-busy="busyIndicatorVisible || undefined" :tabindex="getBlocked() || busyIndicatorVisible ? undefined : 0" @click="onClick" @keydown="onKeyDown" @keyup="onKeyUp" @blur="clearKeyboardPress(); clearPointerPress()" @pointerdown="onPointerDown" @pointerup="clearPointerPress" @pointercancel="clearPointerPress">
    <span v-if="getBlocked() || busyIndicatorVisible" :ref="setBeforeBlock" class="sapUiBlockLayerTabbable sapUiSkipFocusFail" tabindex="0" @focusin="redirectBlockFocus" />
    <div class="sapMGTContentShimmerPlaceholderItem sapMGTContentShimmerPlaceholderWithDescription">
      <div v-for="index in 5" :key="index" class="sapMGTContentShimmerPlaceholderRows">
        <div class="sapMGTContentShimmerPlaceholderItemHeader sapMGTLoadingShimmer" />
        <div class="sapMGTContentShimmerPlaceholderItemText sapMGTLoadingShimmer" />
      </div>
    </div>
    <div :id="`${id}-focus`" class="sapMATFocusDiv" />
    <div v-if="getBlocked() && !busyIndicatorVisible" :id="`${id}-blockedLayer`" class="sapUiBlockLayer sapUiBlockLayerOnly sapUiSkipFocusFail" tabindex="0">
      <span :ref="setAfterBlock" class="sapUiBlockLayerTabbable sapUiSkipFocusFail" tabindex="0" @focusin="redirectBlockFocus" />
    </div>
    <Ui5LocalBusyIndicator v-if="busyIndicatorVisible" :id="`${id}-busyIndicator`" class="sapUiBlockLayer sapUiSkipFocusFail" :size="getBusyIndicatorSize()" :title="busyTitle" :aria-label="undefined" :label="busyTitle" :value-text="busyValueText">
      <span :ref="setAfterBlock" class="sapUiBlockLayerTabbable sapUiSkipFocusFail" tabindex="0" @focusin="redirectBlockFocus" />
    </Ui5LocalBusyIndicator>
  </div>
  <component :is="isLineMode ? (isLink ? 'a' : 'span') : (isLink ? 'a' : 'div')" v-else :id="id" :ref="setRoot" v-bind="{ ...$attrs, ...blockedEvents }" :href="isLink ? values.url! : undefined" :rel="isLink ? 'noopener noreferrer' : undefined" :title="tooltipText || undefined" :class="[classes, isLineMode && values.state === 'Disabled' && 'sapMGTDisabled', isLineMode && values.state === 'Failed' && 'sapMGTFailed']" :style="rootStyle" :role="props._inSlideTile ? undefined : gridItemRole || values.ariaRole || (isLink ? 'link' : hasPressHandler ? 'button' : 'presentation')" :aria-roledescription="props._inSlideTile ? undefined : values.ariaRoleDescription || undefined" :aria-label="isLineMode || (values.state === 'Loaded' && (hasPressHandler || isLink || gridItemRole || values.ariaRole)) ? ariaText : undefined" :aria-busy="busyIndicatorVisible || undefined" :aria-disabled="!props._actionTile && getBlocked() || undefined" :inert="props._actionTile ? undefined : (busyIndicatorVisible || getBlocked())" :tabindex="values.state === 'Disabled' || !values.visible || getBlocked() || (props._actionTile && busyIndicatorVisible) ? undefined : 0" @blur="clearKeyboardPress(); clearPointerPress()" @click="onClick" @keydown="onKeyDown" @keyup="onKeyUp" @pointerdown="onPointerDown" @pointerup="clearPointerPress" @pointercancel="clearPointerPress" @mouseenter="mouseEntered = true" @mouseleave="mouseEntered = false">
    <span v-if="props._actionTile && (getBlocked() || busyIndicatorVisible)" :ref="setBeforeBlock" class="sapUiBlockLayerTabbable sapUiSkipFocusFail" tabindex="0" @focusin="redirectBlockFocus" />
    <template v-if="isLineMode">
      <div v-if="values.state !== 'Disabled'" :id="`${id}-focus`" class="sapMGTFocusDiv" />
      <span v-if="values.state === 'Failed'" class="sapUiIcon sapMGTLineModeFailedIcon" :data-sap-ui-icon-content="sapIconRegistry.error?.content" aria-hidden="true" style="font-family: 'SAP-icons'; font-size: 1.375rem" />
      <template v-if="lineModeLarge">
        <div :id="`${id}-startMarker`" class="sapMGTStartMarker" />
        <span :id="`${id}-lineWrapper`" class="sapMGTLineWrapper">
          <span :id="`${id}-headerWrapper`" class="sapMGTHeaderWrapper">
            <span :id="`${id}-hdr-text`" class="sapMGTHdrTxt">{{ values.header }}</span>
            <span v-if="values.subheader" :id="`${id}-subHdr-text`" class="sapMGTSubHdrTxt">{{ values.subheader }}</span>
          </span>
          <span v-if="!['Actions', 'ActionMore'].includes(values.scope) && (values.systemInfo || values.appShortcut)" :id="`${id}-sapMGTTInfoWrapper`" class="sapMGTTInfoWrapper">
            <span :id="`${id}-sapMGTTInfo`" class="sapMGTTInfo" :class="!(values.systemInfo && values.appShortcut) && 'sapMGTInfoNotContainsSeperator'">
              <span v-if="values.appShortcut" :id="`${id}-appShortcut`" class="sapMGTAppShortcutText"><Ui5Text :text="values.appShortcut" /></span>
              <Ui5Text v-if="values.systemInfo" :id="`${id}-systemInfoText`" class="sapMGTSystemInfoText" :class="values.appShortcut && 'sapMGTSeperatorPresent'" :text="values.systemInfo" />
            </span>
          </span>
        </span>
        <div :id="`${id}-endMarker`" class="sapMGTEndMarker">
          <span v-if="isInActionScope && values.state !== 'Disabled'" class="sapMGTActionsContainer" :class="values.scope !== 'Actions' && 'sapMGTScopeSingleActionContainer'">
            <span class="sapMGTMoreIcon sapUiIcon" :data-sap-ui-icon-content="sapIconRegistry.overflow?.content" aria-hidden="true" style="font-family: 'SAP-icons'" />
          </span>
        </div>
        <span :id="`${id}-styleHelper`" class="sapMGTStyleHelper" />
      </template>
      <div v-else :id="`${id}-touchArea`" class="sapMGTTouchArea">
        <span :id="`${id}-lineModeHelpContainer`" class="sapMGTLineModeHelpContainer">
          <span :id="`${id}-headerWrapper`" class="sapMGTHeaderWrapper">
            <span :id="`${id}-hdr-text`" class="sapMGTHdrTxt">{{ values.header }}</span>
            <span v-if="values.subheader" :id="`${id}-subHdr-text`" class="sapMGTSubHdrTxt">{{ values.subheader }}</span>
          </span>
          <span v-if="!['Actions', 'ActionMore'].includes(values.scope) && (values.systemInfo || values.appShortcut)" :id="`${id}-sapMGTTInfoWrapper`" class="sapMGTTInfoWrapper">
            <span :id="`${id}-sapMGTTInfo`" class="sapMGTTInfo" :class="!(values.systemInfo && values.appShortcut) && 'sapMGTInfoNotContainsSeperator'">
              <span v-if="values.appShortcut" :id="`${id}-appShortcut`" class="sapMGTAppShortcutText"><Ui5Text :text="values.appShortcut" /></span>
              <Ui5Text v-if="values.systemInfo" :id="`${id}-systemInfoText`" class="sapMGTSystemInfoText" :class="values.appShortcut && 'sapMGTSeperatorPresent'" :text="values.systemInfo" />
            </span>
          </span>
        </span>
        <span v-if="isInActionScope && values.state !== 'Disabled'" class="sapMGTActionsContainer" :class="values.scope !== 'Actions' && 'sapMGTScopeSingleActionContainer'">
          <span class="sapMGTMoreIcon sapUiIcon" :data-sap-ui-icon-content="sapIconRegistry.overflow?.content" aria-hidden="true" style="font-family: 'SAP-icons'" />
        </span>
      </div>
    </template>
    <div v-else-if="values.mode !== 'IconMode'" class="sapMGTContentWrapper" :style="values.mode === 'ArticleMode' ? { display: 'contents' } : undefined">
      <div v-if="values.state === 'Loading'" class="sapMGTContentShimmerPlaceholderItem sapMGTContentShimmerPlaceholderWithDescription">
        <div class="sapMGTContentShimmerPlaceholderRows">
          <div class="sapMGTContentShimmerPlaceholderItemHeader sapMGTLoadingShimmer" />
          <div class="sapMGTContentShimmerPlaceholderItemText sapMGTLoadingShimmer" />
          <template v-if="!['OneByHalf', 'TwoByHalf'].includes(values.frameType)">
            <slot name="tileContent" />
            <slot />
            <VNodeRenderer v-for="(content, index) in tileContents" :key="index" :node="content" />
          </template>
        </div>
      </div>
      <template v-else>
        <div v-if="wrapsInfoContainer" :id="`${id}-wrapper`" class="sapMGTWrapper">
          <div :id="`${id}-wrapper-content`" class="sapMGTWrapperCnt">
            <div :id="`${id}-hdrContent`" class="sapMGTHdrContent" :class="[values.frameType, props._actionTile && values.mode === 'ActionMode' && values.frameType === 'TwoByOne' && values.headerImage && 'sapMGTHdrImage']">
              <Ui5Image v-if="values.headerImage" :id="`${id}-icon-image`" class="sapMGTHdrIconImage" :src="values.headerImage" :alt="values.imageDescription || ''" decorative />
              <div class="sapMGTHdrTxt">
                <Ui5Text :id="`${id}-title`" class="sapMGTTitle" :text="values.header || ''" :max-lines="headerMaxLines" :wrapping-type="values.wrappingType" />
              </div>
              <div v-if="showSubheader" class="sapMGTSubHdrTxt">
                <Ui5Text :id="`${id}-subTitle`" :text="values.subheader" :max-lines="1" :wrapping-type="values.wrappingType" />
              </div>
            </div>
            <div :id="`${id}-content`" class="sapMGTContent" :class="[values.frameType === 'TwoByOne' && 'TwoByOne', appInfoContentClass]">
              <div v-if="linkTileContents.length" :id="`${id}-linkTileContent`" class="sapMGTLinkTileContentWrapper" :class="!showSubheader && 'saMGTLinkSubheaderNotPresent'">
                <VNodeRenderer v-for="(content, index) in linkTileContents" :key="index" :node="content" />
              </div>
              <slot name="tileContent" />
              <slot />
              <VNodeRenderer v-for="(content, index) in tileContents" :key="index" :node="content" />
              <div v-if="showAppInfoContainer && !wrapsInfoContainer" :id="`${id}-tInfo`" class="sapMGTTInfoContainer">
                <div :id="`${id}-tInfo-content`" class="sapMGTTInfo" :class="values.frameType === 'OneByHalf' && 'sapMGTTInfoInline'">
                  <div v-if="values.appShortcut" :id="`${id}-appShortcutWrapper`" class="sapMGTAppShortcutText">
                    <Ui5Text :text="values.appShortcut" />
                  </div>
                  <div v-if="values.systemInfo" :id="`${id}-sytemInfoWrapper`" class="sapMGTSystemInfoText">
                    <Ui5Text :text="values.systemInfo" />
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div :id="`${id}-tInfo`" class="sapMGTTInfoContainer">
            <div :id="`${id}-tInfo-content`" class="sapMGTTInfo">
              <div v-if="values.appShortcut" :id="`${id}-appShortcutWrapper`" class="sapMGTAppShortcutText">
                <Ui5Text :text="values.appShortcut" />
              </div>
              <div v-if="values.systemInfo" :id="`${id}-sytemInfoWrapper`" class="sapMGTSystemInfoText">
                <Ui5Text :text="values.systemInfo" />
              </div>
            </div>
          </div>
        </div>
        <template v-else>
          <div :id="`${id}-hdrContent`" class="sapMGTHdrContent" :class="[values.frameType, props._actionTile && values.mode === 'ActionMode' && values.frameType === 'TwoByOne' && values.headerImage && 'sapMGTHdrImage']">
            <Ui5Avatar v-if="props._actionTile && values.headerImage && values.enableIconFrame" :id="`${id}-icon-frame`" ref="actionAvatar" :src="values.headerImage" :badge-icon="values.badgeIcon" :badge-value-state="values.badgeValueState" display-size="Custom" :custom-display-size="actionAvatarSize" display-shape="Square" background-color="Placeholder" decorative class="sapMATIconFrame" :class="values.badgeIcon && 'sapMGTIconFrameBadge'" />
            <span v-else-if="values.headerImage?.startsWith('sap-icon://')" :id="`${id}-icon-image`" class="sapUiIcon sapMGTHdrIconImage" :class="values.valueColor" :data-sap-ui-icon-content="sapIconRegistry[values.headerImage.slice(11)]?.content" aria-hidden="true" style="font-family:SAP-icons" />
            <Ui5Image v-else-if="values.headerImage" :id="`${id}-icon-image`" class="sapMGTHdrIconImage" :src="values.headerImage" :alt="values.imageDescription || ''" decorative />
            <div v-if="props._actionTile && values.priorityText" :id="`${id}-header-container`" class="sapMATHeaderContainer">
              <div class="sapMGTHdrTxt">
                <Ui5Text :id="`${id}-title`" class="sapMGTTitle" :text="values.header || ''" :max-lines="headerMaxLines" :wrapping-type="values.wrappingType" />
              </div>
              <div :id="`${id}-priority-text`" class="sapMTilePriorityValue" :class="values.priority">
                {{ values.priorityText }}
              </div>
            </div>
            <template v-else>
              <div class="sapMGTHdrTxt">
                <Ui5Text :id="`${id}-title`" class="sapMGTTitle" :text="values.header || ''" :max-lines="headerMaxLines" :wrapping-type="values.wrappingType" />
              </div>
              <div v-if="showSubheader" class="sapMGTSubHdrTxt">
                <Ui5Text :id="`${id}-subTitle`" :text="values.subheader" :max-lines="1" :wrapping-type="values.wrappingType" />
              </div>
            </template>
          </div>
          <div :id="`${id}-content`" class="sapMGTContent" :class="[values.frameType === 'TwoByOne' && 'TwoByOne', appInfoContentClass]">
            <div v-if="linkTileContents.length" :id="`${id}-linkTileContent`" class="sapMGTLinkTileContentWrapper" :class="!showSubheader && 'saMGTLinkSubheaderNotPresent'">
              <VNodeRenderer v-for="(content, index) in linkTileContents" :key="index" :node="content" />
            </div>
            <slot name="tileContent" />
            <slot />
            <VNodeRenderer v-for="(content, index) in tileContents" :key="index" :node="content" />
            <div v-if="showAppInfoContainer && !wrapsInfoContainer" :id="`${id}-tInfo`" class="sapMGTTInfoContainer">
              <div :id="`${id}-tInfo-content`" class="sapMGTTInfo" :class="values.frameType === 'OneByHalf' && 'sapMGTTInfoInline'">
                <div v-if="values.appShortcut" :id="`${id}-appShortcutWrapper`" class="sapMGTAppShortcutText">
                  <Ui5Text :text="values.appShortcut" />
                </div>
                <div v-if="values.systemInfo" :id="`${id}-sytemInfoWrapper`" class="sapMGTSystemInfoText">
                  <Ui5Text :text="values.systemInfo" />
                </div>
              </div>
            </div>
          </div>
        </template>
      </template>
    </div>
    <div v-else-if="values.frameType === 'OneByOne'" class="sapMGTHideOverflow">
      <div class="sapMGTIconWrapper">
        <div class="sapMGTOneByOneIcon">
          <Ui5Image v-if="tileIconUrl" :src="tileIconUrl" :alt="values.imageDescription || ''" decorative />
          <span v-else-if="tileIconInfo" class="sapUiIcon sapMGTTileIcon" :data-sap-ui-icon-content="tileIconInfo.content" aria-hidden="true" style="font-family: 'SAP-icons'" />
        </div>
        <div class="sapMGTHdrContent sapMGTOneByOne">
          <div class="sapMGTHdrTxt">
            <Ui5Text :id="`${id}-title`" class="sapMGTTitle" :text="values.header || ''" :max-lines="headerMaxLines" :wrapping-type="values.wrappingType" />
          </div>
        </div>
      </div>
      <div v-if="showSubheader" class="sapMGTSubHdrTxt">
        <Ui5Text :id="`${id}-subTitle`" :text="values.subheader" :max-lines="1" :wrapping-type="values.wrappingType" />
      </div>
    </div>
    <template v-else>
      <div class="sapMGTTwoByHalfIcon" :class="{ sapMGTIconBadge: Boolean(tileBadgeText) }" :style="{ backgroundColor: tileBadgeText ? undefined : values.backgroundColor ?? undefined }">
        <Ui5Image v-if="tileIconUrl && !tileBadgeText" :src="tileIconUrl" :alt="values.imageDescription || ''" decorative />
        <span v-else-if="tileIconInfo && !tileBadgeText" class="sapUiIcon sapUiIconMirrorInRTL sapMPointer sapMGTTileIcon" :data-sap-ui-icon-content="tileIconInfo.content" aria-hidden="true" style="font-family: 'SAP-icons'" />
        <span v-else-if="tileBadgeText" class="sapUiIcon sapUiIconMirrorInRTL sapMPointer sapMGTTileIcon" :data-sap-ui-icon-content="folderIcon.content" aria-hidden="true" style="font-family: 'SAP-icons'" :style="{ color: values.backgroundColor ?? undefined }" />
        <div v-if="tileBadgeText" :id="`${id}-tileBadge`" class="sapMGTileBadge">
          {{ tileBadgeText }}
        </div>
      </div>
      <div class="sapMGTHdrContent TwoByHalf">
        <div class="sapMGTHdrTxt">
          <Ui5Text :id="`${id}-title`" class="sapMGTTitle" :text="values.header || ''" :max-lines="headerMaxLines" :wrapping-type="values.wrappingType" />
        </div>
        <!-- GenericTileRenderer: the subheader follows the header unless a half frame shows content. -->
        <div v-if="showSubheader" class="sapMGTSubHdrTxt">
          <Ui5Text :id="`${id}-subTitle`" :text="values.subheader" :max-lines="1" :wrapping-type="values.wrappingType" />
        </div>
      </div>
    </template>
    <div v-if="values.mode === 'IconMode' && values.frameType === 'TwoByHalf' && showAppInfoContainer" :id="`${id}-tInfo`" class="sapMGTTInfoContainer">
      <div :id="`${id}-tInfo-content`" class="sapMGTTInfo">
        <div v-if="values.appShortcut" :id="`${id}-appShortcutWrapper`" class="sapMGTAppShortcutText">
          <Ui5Text :text="values.appShortcut" />
        </div>
        <div v-if="values.systemInfo" :id="`${id}-sytemInfoWrapper`" class="sapMGTSystemInfoText">
          <Ui5Text :text="values.systemInfo" />
        </div>
      </div>
    </div>
    <div v-if="values.mode === 'ActionMode' && actionButtons.length" :id="`${id}-actionButtons`" class="sapMGTActionModeContainer">
      <VNodeRenderer v-for="(button, index) in actionButtons" :key="index" :node="button" />
    </div>
    <div v-if="!isLineMode && (values.state === 'Disabled' || values.state === 'Failed')" :id="`${id}-overlay`" class="sapMGTOverlay" />
    <div v-if="!isLineMode && values.state === 'Failed'" class="sapMGenericTileFtrFld">
      <div class="sapMGenericTileFtrFldIcn">
        <span class="sapUiIcon sapUiIconMirrorInRTL sapMGTFtrFldIcnMrk" :data-sap-ui-icon-content="sapIconRegistry.error?.content" aria-hidden="true" style="font-family: 'SAP-icons'; font-size: 1.375rem" :style="{ color: 'var(--sapNegativeTextColor)' }" />
      </div>
      <div v-if="values.scope === 'Display' && !props._showActionsView" class="sapMGenericTileFtrFldTxt">
        <Ui5Text class="sapMGTFailed" :text="values.failedText || getUi5GenericTileMessage('INFOTILE_CANNOT_LOAD_TILE')" :max-lines="2" />
      </div>
    </div>
    <div v-if="!isLineMode && values.state !== 'Disabled'" :class="values.backgroundImage ? 'sapMGTWithImageHoverOverlay' : 'sapMGTWithoutImageHoverOverlay'" />
    <div v-if="!isLineMode && values.state !== 'Disabled'" class="sapMGTFocusDiv" />
    <div v-if="getBlocked() && !busyIndicatorVisible" :id="`${id}-blockedLayer`" class="sapUiBlockLayer sapUiBlockLayerOnly" tabindex="0">
      <span v-if="props._actionTile" :ref="setAfterBlock" class="sapUiBlockLayerTabbable sapUiSkipFocusFail" tabindex="0" @focusin="redirectBlockFocus" />
    </div>
    <Ui5LocalBusyIndicator v-if="busyIndicatorVisible" :id="`${id}-busyIndicator`" class="sapUiBlockLayer sapUiSkipFocusFail" :size="getBusyIndicatorSize()" :title="busyTitle" :aria-label="undefined" :label="busyTitle" :value-text="busyValueText">
      <span v-if="props._actionTile" :ref="setAfterBlock" class="sapUiBlockLayerTabbable sapUiSkipFocusFail" tabindex="0" @focusin="redirectBlockFocus" />
    </Ui5LocalBusyIndicator>
    <div
      v-if="showBadge"
      class="sapMGTBadge"
      :class="[
        `sapMGTBadgeBackgroundColor${badgeBackgroundColor}`,
        `sapMGTBadgeColor${badgeTextColor}`,
        `sapMGTBadgeBorderColor${badgeBorderColor}`,
        badgeSrc && badgeText && 'sapMGTBadgeTextPresent',
        badgeSrc && !badgeText && 'sapMGTBadgeOnlyIcon',
        !badgeSrc && badgeText && 'sapMGTBadgeOnlyText',
      ]"
    >
      <img v-if="badgeSrc && !badgeIconInfo" :id="`${id}-badgeIcon`" class="sapUiIcon" :src="badgeSrc" alt="" aria-hidden="true">
      <span v-else-if="badgeIconInfo" :id="`${id}-badgeIcon`" class="sapUiIcon" :data-sap-ui-icon-content="badgeIconInfo.content" aria-hidden="true" style="font-family: 'SAP-icons'" />
      <span v-if="badgeText" class="sapMGTBadgeText">{{ badgeText }}</span>
      <div v-if="values.state !== 'Loaded'" class="sapMGTBadgeOverlay" :class="`sapMGTBadgeBackgroundColor${badgeBackgroundColor}`" />
    </div>
  </component>
</template>
