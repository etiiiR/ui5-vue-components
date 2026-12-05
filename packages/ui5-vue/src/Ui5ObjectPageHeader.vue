<script setup lang="ts">
import type { VNode } from 'vue'
import type { Ui5ObjectPageHeaderProps } from './ui5ObjectPage'
import { cloneVNode, computed, Fragment, h, inject, nextTick, onBeforeUnmount, onMounted, ref, useId, useSlots } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import Ui5ActionSheet from './Ui5ActionSheet.vue'
import Ui5Avatar from './Ui5Avatar.vue'
import Ui5Button from './Ui5Button.vue'
import { sapIconRegistry } from './ui5IconRegistry'
import Ui5Image from './Ui5Image.vue'
import { ui5ObjectPageHeaderTitleParts, ui5ObjectPageKey } from './ui5ObjectPage'
import { getUi5ObjectPageMessage } from './ui5ObjectPageMessages'

/**
 * sap.uxap.ObjectPageHeader (SAPUI5 1.153 ObjectPageHeaderRenderer), the classic title of an ObjectPageLayout: the
 * navigation bar, the identifier line with the object image, title (markers, lock / changes mark, title selector) and
 * subtitle, and the actions with the expand button (when the page has header content) and the overflow button.
 */
const props = withDefaults(defineProps<Ui5ObjectPageHeaderProps>(), {
  objectTitle: '',
  objectSubtitle: '',
  objectImageURI: '',
  objectImageAlt: '',
  objectImageShape: 'Square',
  objectImageBackgroundColor: 'Accent6',
  showPlaceholder: false,
  isObjectIconAlwaysVisible: false,
  isObjectTitleAlwaysVisible: true,
  isObjectSubtitleAlwaysVisible: true,
  isActionAreaAlwaysVisible: true,
  headerDesign: 'Light',
  showTitleSelector: false,
  markFavorite: false,
  markFlagged: false,
  showMarkers: false,
  markLocked: false,
  markChanges: false,
})
const emit = defineEmits<{
  titleSelectorPress: [event: { domRef: HTMLElement | null }]
  markLockedPress: [event: { domRef: HTMLElement | null }]
  markChangesPress: [event: { domRef: HTMLElement | null }]
}>()
defineSlots<{
  actions?: () => unknown
  navigationBar?: () => unknown
  breadcrumbs?: () => unknown
  sideContentButton?: () => unknown
}>()
const slotsRef = useSlots()
const page = inject(ui5ObjectPageKey, undefined)
const generatedId = useId()
const id = computed(() => props.id ?? `ui5-object-page-header-${generatedId}`)
const titleVisible = computed(() => props.isObjectIconAlwaysVisible || props.isObjectTitleAlwaysVisible || props.isObjectSubtitleAlwaysVisible || props.isActionAreaAlwaysVisible)
const markers = computed(() => props.showMarkers && (props.markFavorite || props.markFlagged))
const splitTitle = computed(() => markers.value || props.showTitleSelector || props.markLocked || props.markChanges)
const titleParts = computed(() => ui5ObjectPageHeaderTitleParts(props.objectTitle))
const markersAria = computed(() => `${props.markFlagged ? `${getUi5ObjectPageMessage('ARIA_FLAG_MARK_VALUE')} ` : ''}${props.markFavorite ? `${getUi5ObjectPageMessage('ARIA_FAVORITE_MARK_VALUE')} ` : ''}`)
/** ObjectImageHelper: an icon URI is an Avatar (in the icon container), any other URI a background Image. */
const imageIsIcon = computed(() => props.objectImageURI.startsWith('sap-icon://'))
function glyph(name: string) {
  return sapIconRegistry[name]
}
const expandText = computed(() => getUi5ObjectPageMessage('TOOLTIP_OP_EXPAND_HEADER_BTN'))
const overflowText = computed(() => getUi5ObjectPageMessage('TOOLTIP_OP_OVERFLOW_BTN'))

/** ObjectPageHeader#_resizeIdentifierLineContainer: the title takes 95% of the line minus the actions and the image. */
const identifierLine = ref<HTMLElement | null>(null)
const containerWidth = ref<string | undefined>(undefined)
let observer: ResizeObserver | undefined
function adaptLayout() {
  const line = identifierLine.value
  if (!line || !line.clientWidth)
    return
  // jQuery#width: the CSS content width of the line; inline spans fall back to offsetWidth minus padding and border.
  const lineWidth = Number.parseFloat(getComputedStyle(line).width) || line.clientWidth
  const jqueryWidth = (element: HTMLElement | null) => {
    if (!element)
      return 0
    const style = getComputedStyle(element)
    const box = ['paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth'].reduce((sum, key) => sum + (Number.parseFloat(style[key as 'paddingLeft']) || 0), 0)
    return Math.max(0, element.offsetWidth - box)
  }
  const used = jqueryWidth(line.querySelector<HTMLElement>(`#${CSS.escape(id.value)}-actions`)) + jqueryWidth(line.querySelector<HTMLElement>('.sapUxAPObjectPageHeaderObjectImageContainer'))
  containerWidth.value = `${(0.95 - used / lineWidth) * 100}%`
}

/**
 * ObjectPageHeader#_adaptLayout / #_adaptActions: when the actions take more than 30% of the identifier line, they are
 * kept by importance (High, Medium, Low, then order) while they fit next to the overflow button; the others are hidden
 * and listed in the overflow ActionSheet, whose buttons press the original actions.
 */
const AVAILABLE_FOR_ACTIONS = 0.3
const importanceOrder: Record<string, number> = { High: 1, Medium: 2, Low: 3 }
const hiddenActions = ref<ReadonlySet<string>>(new Set())
const overflowOpen = ref(false)
const overflowButton = ref<HTMLElement | null>(null)
function actionNodes(): VNode[] {
  return ui5SlotChildren(slotsRef.actions?.()).filter(node => node.props?.visible !== false)
}
function actionId(node: VNode, index: number) {
  return String(node.props?.id ?? `${id.value}-action${index}`)
}
let adapting = false
async function adaptActions() {
  const line = identifierLine.value
  if (adapting || !line || !line.clientWidth)
    return
  adapting = true
  hiddenActions.value = new Set()
  await nextTick()
  adapting = false
  const lineWidth = Number.parseFloat(getComputedStyle(line).width) || line.clientWidth
  const outer = (element: HTMLElement | null) => {
    if (!element)
      return 0
    const style = getComputedStyle(element)
    return element.offsetWidth + (Number.parseFloat(style.marginLeft) || 0) + (Number.parseFloat(style.marginRight) || 0)
  }
  const nodes = actionNodes()
  const entries = nodes.map((node, index) => ({ node, index, id: actionId(node, index), element: line.ownerDocument.getElementById(actionId(node, index)) }))
  const total = entries.reduce((sum, entry) => sum + outer(entry.element), 0)
  if (!lineWidth || total / lineWidth <= AVAILABLE_FOR_ACTIONS) {
    adaptLayout()
    return
  }
  const available = AVAILABLE_FOR_ACTIONS * lineWidth
  let used = overflowButton.value ? overflowButton.value.offsetWidth || 0 : 0
  const hidden = new Set<string>()
  const sorted = [...entries].sort((left, right) => (importanceOrder[String(left.node.props?.importance ?? 'High')] ?? 1) - (importanceOrder[String(right.node.props?.importance ?? 'High')] ?? 1) || left.index - right.index)
  for (const entry of sorted) {
    used += entry.element?.getBoundingClientRect().width ?? 0
    if (!(available > used))
      hidden.add(entry.id)
  }
  hiddenActions.value = hidden
  await nextTick()
  adaptLayout()
}
// Rendered inline (a prop-less functional component would not update when only the slot content changes).
function actions() {
  return h(Fragment, null, actionNodes().map((node, index) => hiddenActions.value.has(actionId(node, index)) ? cloneVNode(node, { style: { display: 'none' } }) : node))
}
/** ObjectPageHeader#_createActionSheetButton: text, icon, type, tooltip and enabled of the original action. */
// ObjectPageHeader#_adaptActions: the sheet holds a button per action, visible only while the action is in the overflow.
function overflowEntries() {
  return actionNodes().map((node, index) => ({ node, id: actionId(node, index), visible: hiddenActions.value.has(actionId(node, index)) }))
}
function sheetButtonProps(node: VNode) {
  const props = (node.props ?? {}) as Record<string, unknown>
  return {
    text: String(props.text ?? ''),
    icon: typeof props.icon === 'string' ? props.icon : undefined,
    type: (typeof props.type === 'string' ? props.type : 'Default') as InstanceType<typeof Ui5Button>['$props']['type'],
    tooltip: typeof props.tooltip === 'string' ? props.tooltip : undefined,
    enabled: props.enabled !== false,
  }
}
function pressOriginal(node: VNode) {
  const handler = node.props?.onPress
  for (const fn of Array.isArray(handler) ? handler : [handler]) {
    if (typeof fn === 'function')
      fn({ type: 'press' })
  }
}
onMounted(() => {
  void adaptActions()
  if (typeof ResizeObserver !== 'undefined' && identifierLine.value) {
    observer = new ResizeObserver(() => void adaptActions())
    observer.observe(identifierLine.value)
    const actions = identifierLine.value.querySelector(`#${CSS.escape(id.value)}-actions`)
    if (actions)
      observer.observe(actions)
  }
})
onBeforeUnmount(() => observer?.disconnect())
function overflowButtonRef(instance: unknown) {
  const api = instance as { getDomRef?: () => HTMLElement | null } | null
  overflowButton.value = api?.getDomRef?.() ?? null
}
function domRef(event: Event) {
  return (event.currentTarget as HTMLElement | null) ?? null
}
defineExpose({ getId: () => id.value, getTitleText: () => props.objectTitle })
</script>

<template>
  <div :id="id" class="sapUxAPObjectPageHeader" :class="`sapUxAPObjectPageHeaderDesign-${headerDesign}`">
    <div v-if="slotsRef.navigationBar" class="sapUxAPObjectPageHeaderNavigation">
      <slot name="navigationBar" />
    </div>
    <div :id="`${id}-identifierLine`" ref="identifierLine" class="sapUxAPObjectPageHeaderIdentifier" :class="{ sapUxAPObjectPageHeaderIdentifierForce: titleVisible }">
      <!-- ObjectImageHelper#_renderImageAndPlaceholder -->
      <span v-if="objectImageURI || showPlaceholder" class="sapUxAPObjectPageHeaderObjectImageContainer" :class="[`sapUxAPObjectPageHeaderObjectImage-${objectImageShape}`, { sapUxAPObjectPageHeaderObjectImageForce: isObjectIconAlwaysVisible }]">
        <span class="sapUxAPObjectPageHeaderObjectImageContainerSub">
          <div v-if="imageIsIcon" class="sapUxAPObjectPageHeaderObjectImage sapUxAPObjectPageHeaderPlaceholder">
            <Ui5Avatar class="sapUxAPObjectPageHeaderObjectImageIcon" display-size="L" :fallback-icon="objectImageURI" :display-shape="objectImageShape" :background-color="objectImageBackgroundColor as never" :tooltip="objectImageAlt || undefined" />
            <div class="sapUxAPObjectPageHeaderPlaceholder sapUxAPObjectPageHeaderObjectImage" :class="{ sapUxAPHidePlaceholder: !(showPlaceholder && !objectImageURI) }">
              <Ui5Avatar v-if="showPlaceholder" display-size="L" fallback-icon="sap-icon://picture" :display-shape="objectImageShape" :background-color="objectImageBackgroundColor as never" />
            </div>
          </div>
          <template v-else>
            <Ui5Image v-if="objectImageURI" class="sapUxAPObjectPageHeaderObjectImage" :src="objectImageURI" :alt="objectImageAlt" mode="Background" background-size="cover" background-position="center" :decorative="false" :tooltip="objectImageAlt || undefined" />
            <div class="sapUxAPObjectPageHeaderPlaceholder sapUxAPObjectPageHeaderObjectImage" :class="{ sapUxAPHidePlaceholder: !(showPlaceholder && !objectImageURI) }">
              <Ui5Avatar v-if="showPlaceholder" display-size="L" fallback-icon="sap-icon://picture" :display-shape="objectImageShape" :background-color="objectImageBackgroundColor as never" />
            </div>
          </template>
        </span>
      </span>
      <span :id="`${id}-identifierLineContainer`" class="sapUxAPObjectPageHeaderIdentifierContainer" :style="containerWidth ? { width: containerWidth } : undefined">
        <slot name="breadcrumbs" />
        <h2 :id="`${id}-title`" class="sapUxAPObjectPageHeaderIdentifierTitle" :class="{ sapUxAPObjectPageHeaderIdentifierTitleForce: isObjectTitleAlwaysVisible, sapUxAPObjectPageHeaderTitleFollowArrow: showTitleSelector }">
          <template v-if="splitTitle">
            <span :id="`${id}-innerTitle`" class="sapUxAPObjectPageHeaderTitleText sapUxAPObjectPageHeaderTitleTextWrappable" :title="tooltip">{{ titleParts.start }}</span>
            <span class="sapUxAPObjectPageHeaderNowrapMarkers" :class="{ sapUxAPObjectPageHeaderMarks: markLocked || markChanges }">
              <span class="sapUxAPObjectPageHeaderTitleText">{{ titleParts.end }}</span>
              <template v-if="showMarkers">
                <div v-if="markersAria" :id="`${id}-markers-aria`" aria-hidden="false" class="sapUiHidden">{{ markersAria }}</div>
                <span :id="`${id}-markers`" class="sapMObjStatusMarker" :aria-describedby="`${id}-markers-aria`">
                  <span v-if="markFavorite" :id="`${id}-favorite`" class="sapUiIcon" :class="{ sapUiIconMirrorInRTL: !glyph('favorite')?.suppressMirroring }" role="presentation" aria-hidden="true" :aria-label="getUi5ObjectPageMessage('TOOLTIP_OP_FAVORITE_MARK_VALUE')" :data-sap-ui-icon-content="glyph('favorite')?.content" style="font-family: SAP-icons"><span class="sapUiIconTitle" :title="getUi5ObjectPageMessage('TOOLTIP_OP_FAVORITE_MARK_VALUE')" aria-hidden="true" /></span>
                  <span v-if="markFlagged" :id="`${id}-flag`" class="sapUiIcon" :class="{ sapUiIconMirrorInRTL: !glyph('flag')?.suppressMirroring }" role="presentation" aria-hidden="true" :aria-label="getUi5ObjectPageMessage('TOOLTIP_OP_FLAG_MARK_VALUE')" :data-sap-ui-icon-content="glyph('flag')?.content" style="font-family: SAP-icons"><span class="sapUiIconTitle" :title="getUi5ObjectPageMessage('TOOLTIP_OP_FLAG_MARK_VALUE')" aria-hidden="true" /></span>
                </span>
              </template>
              <span v-if="markLocked" class="sapUxAPObjectPageHeaderLockBtn sapUiSizeCompact">
                <Ui5Button :id="`${id}-lock`" type="Transparent" icon="sap-icon://private" :tooltip="getUi5ObjectPageMessage('TOOLTIP_OP_LOCK_MARK_VALUE')" @press="(event: Event) => emit('markLockedPress', { domRef: domRef(event) })" />
              </span>
              <span v-else-if="markChanges" class="sapUxAPObjectPageHeaderChangesBtn sapUiSizeCompact">
                <Ui5Button :id="`${id}-changes`" type="Transparent" icon="sap-icon://user-edit" :tooltip="getUi5ObjectPageMessage('TOOLTIP_OP_CHANGES_MARK_VALUE')" @press="(event: Event) => emit('markChangesPress', { domRef: domRef(event) })" />
              </span>
              <span v-if="showTitleSelector" class="sapUxAPObjectPageHeaderTitleArrow">
                <Ui5Button :id="`${id}-titleArrow`" type="Transparent" icon="sap-icon://slim-arrow-down" :tooltip="getUi5ObjectPageMessage('OP_SELECT_ARROW_TOOLTIP')" @press="(event: Event) => emit('titleSelectorPress', { domRef: domRef(event) })" />
              </span>
            </span>
          </template>
          <span v-else :id="`${id}-innerTitle`" class="sapUxAPObjectPageHeaderTitleText sapUxAPObjectPageHeaderTitleTextWrappable" :title="tooltip">{{ objectTitle }}</span>
        </h2>
        <div v-if="objectSubtitle" :id="`${id}-subtitle`" class="sapUxAPObjectPageHeaderIdentifierDescription" :class="{ sapUxAPObjectPageHeaderIdentifierDescriptionForce: isObjectSubtitleAlwaysVisible }">
          {{ objectSubtitle }}
        </div>
      </span>
      <span :id="`${id}-actions`" class="sapUxAPObjectPageHeaderIdentifierActions" :class="{ sapUxAPObjectPageHeaderIdentifierActionsForce: isActionAreaAlwaysVisible }">
        <Ui5Button v-if="page?.headerContentVisible.value" :id="`${id}-expand`" class="sapUxAPObjectPageHeaderExpandButton" type="Transparent" icon="sap-icon://slim-arrow-down" :tooltip="expandText" @press="page?.expandHeader()" />
        <component :is="actions()" />
        <!-- ObjectPageHeader#_adaptLayout hides the overflow button while all actions fit. -->
        <Ui5Button :id="`${id}-overflow`" :ref="overflowButtonRef" type="Transparent" icon="sap-icon://overflow" :tooltip="overflowText" :style="hiddenActions.size ? undefined : 'display: none'" @press="overflowOpen = true" />
        <span v-if="slotsRef.sideContentButton" class="sapUxAPObjectPageHeaderSideContentBtn">
          <span class="sapUxAPObjectPageHeaderSeparator" />
          <slot name="sideContentButton" />
        </span>
      </span>
    </div>
    <!-- ObjectPageHeader#_overflowActionSheet: a sap.m.ActionSheet (placement Bottom) with the hidden actions. -->
    <Ui5ActionSheet v-if="hiddenActions.size" :id="`${id}-overflowActionSheet`" :open="overflowOpen" :open-by="overflowButton" placement="Bottom" @update:open="value => overflowOpen = value">
      <Ui5Button
        v-for="entry in overflowEntries()"
        :id="`${entry.id}-overflowButton`"
        :key="entry.id"
        v-bind="sheetButtonProps(entry.node)"
        :visible="entry.visible"
        @press="pressOriginal(entry.node)"
      />
    </Ui5ActionSheet>
  </div>
</template>
