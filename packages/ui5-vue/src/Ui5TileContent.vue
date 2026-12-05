<script setup lang="ts">
import type { PropType, Ref, VNode } from 'vue'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5TileContentFooterColor, Ui5TileContentFrameType, Ui5TileContentPriority, Ui5TileContentProperty, Ui5TileContentProps, Ui5TileContentPublicApi, Ui5TileContentState } from './ui5TileContent'
import { cloneVNode, computed, defineComponent, Fragment, getCurrentInstance, h, inject, ref, shallowRef, toRaw, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { tileContentAltText, tileContentFooterText, ui5TileContentParentContextKey } from './ui5TileContent'
import { ui5TileContentMetadata } from './ui5TileContentMetadata'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5TileContentProps>(), {
  id: undefined,
  visible: true,
  footer: null,
  footerColor: 'Neutral',
  size: 'Auto',
  unit: null,
  disabled: false,
  frameType: 'Auto',
  priority: 'None',
  priorityText: null,
  additionalPriority: 'None',
  additionalPriorityText: null,
  state: 'Loaded',
  tooltip: null,
  content: null,
})
const emit = defineEmits<{
  'update:footer': [value: string | null]
  'update:footerColor': [value: Ui5TileContentFooterColor]
  'update:size': [value: string]
  'update:unit': [value: string | null]
  'update:disabled': [value: boolean]
  'update:frameType': [value: Ui5TileContentFrameType]
  'update:priority': [value: Ui5TileContentPriority]
  'update:priorityText': [value: string | null]
  'update:additionalPriority': [value: Ui5TileContentPriority]
  'update:additionalPriorityText': [value: string | null]
  'update:state': [value: Ui5TileContentState]
  'update:tooltip': [value: string | null]
  'update:visible': [value: boolean]
  'update:layoutData': [value: unknown]
  'update:content': [value: VNode | null]
}>()

const instance = getCurrentInstance()
const parentTileContext = inject(ui5TileContentParentContextKey, null)
const generatedId = useId()
const root = ref<HTMLDivElement | null>(null)
const contentVNode = shallowRef<VNode | null>(props.content)
const contentControl = shallowRef<unknown | null>(null)
let publicApi!: Ui5TileContentPublicApi
const contentSetByApi = ref(false)
const layoutData = shallowRef<unknown>(toRaw(props.layoutData ?? null))
const current = {
  visible: ref(props.visible),
  footer: ref(props.footer),
  footerColor: ref(props.footerColor),
  size: ref(props.size),
  unit: ref(props.unit),
  disabled: ref(props.disabled),
  frameType: ref(props.frameType),
  priority: ref(props.priority),
  priorityText: ref(props.priorityText),
  additionalPriority: ref(props.additionalPriority),
  additionalPriorityText: ref(props.additionalPriorityText),
  state: ref(props.state),
  tooltip: ref(props.tooltip),
} as { [K in Ui5TileContentProperty]: Ref<Exclude<Ui5TileContentProps[K], undefined>> }
watch(() => props.visible, value => current.visible.value = value ?? true)
watch(() => props.footer, value => current.footer.value = value)
watch(() => props.footerColor, value => current.footerColor.value = value)
watch(() => props.size, value => current.size.value = value)
watch(() => props.unit, value => current.unit.value = value)
watch(() => props.disabled, value => current.disabled.value = value)
watch(() => props.frameType, value => current.frameType.value = value)
watch(() => props.priority, value => current.priority.value = value)
watch(() => props.priorityText, value => current.priorityText.value = value)
watch(() => props.additionalPriority, value => current.additionalPriority.value = value)
watch(() => props.additionalPriorityText, value => current.additionalPriorityText.value = value)
watch(() => props.state, value => current.state.value = value)
watch(() => props.tooltip, value => current.tooltip.value = value)
watch(() => props.layoutData, value => layoutData.value = toRaw(value ?? null))
watch(() => props.content, (value) => {
  contentVNode.value = value
  contentControl.value = null
  contentSetByApi.value = false
})
const controlId = computed(() => props.id || `ui5-tile-content-${generatedId}`)
const footerText = computed(() => tileContentFooterText(current.footer.value, current.unit.value))
const contentAltText = computed(() => {
  const content = contentControl.value as { getAltText?: () => string, getTooltip_AsString?: () => string, getText?: () => string, getVisible?: () => boolean } | null
  if (!content || content.getVisible?.() === false)
    return ''
  if (content.getAltText)
    return content.getAltText()
  const tooltip = content.getTooltip_AsString?.()
  if (tooltip)
    return tooltip
  return parentTileContext?.mode === 'ActionMode' ? content.getText?.() ?? '' : ''
})
const altText = computed(() => tileContentAltText({ footer: current.footer.value, unit: current.unit.value, priority: current.priority.value, priorityText: current.priorityText.value, additionalPriority: current.additionalPriority.value, additionalPriorityText: current.additionalPriorityText.value }, contentAltText.value))
const tooltipText = computed(() => current.tooltip.value ?? altText.value)
function getContentType() {
  const nodes = contentVNode.value ? [contentVNode.value] : instance?.slots.default?.() ?? []
  if (nodes.some((node) => {
    if (typeof node.type !== 'object' || node.type === null) {
      return false
    }
    const component = node.type as { __name?: string, name?: string }
    return (component.__name ?? component.name ?? '').includes('ImageContent')
  })) {
    return 'Image'
  }
  return nodes.some((node) => {
    if (typeof node.type !== 'object' || node.type === null) {
      return false
    }
    const component = node.type as { __name?: string, name?: string }
    return (component.__name ?? component.name ?? '').includes('NewsContent')
  })
    ? 'News'
    : undefined
}
function isTextContent(node: VNode) {
  if (typeof node.type !== 'object' || node.type === null)
    return false
  const component = node.type as { __name?: string, name?: string }
  return (component.__name ?? component.name ?? '').endsWith('Text')
}
const isActionModeTwoByOne = computed(() => parentTileContext?.mode === 'ActionMode' && parentTileContext.frameType === 'TwoByOne')
const hasPriority = computed(() => current.priority.value !== 'None' && Boolean(current.priorityText.value))
const renderPriority = computed(() => isActionModeTwoByOne.value && hasPriority.value)
const constrainText = computed(() => isActionModeTwoByOne.value && ['TwoByOne', 'Auto'].includes(current.frameType.value))
const textMaxLines = computed(() => hasPriority.value ? 1 : 3)
const TileContentAggregation = defineComponent({
  props: {
    content: { type: Object as PropType<VNode | null>, default: null },
    managed: { type: Boolean, default: false },
    maxLines: { type: Number, default: null },
  },
  setup(aggregationProps, { slots }) {
    function captureContent(value: unknown) {
      if (contentControl.value === value)
        return
      const previous = contentControl.value as { setParent?: (parent: unknown | null) => unknown } | null
      previous?.setParent?.(null)
      contentControl.value = value || null
      const content = contentControl.value as { setParent?: (parent: unknown | null, aggregationName?: string) => unknown } | null
      content?.setParent?.(publicApi, 'content')
    }
    function mark(nodes: VNode[]): VNode[] {
      return nodes.flatMap((node, index) => {
        if (node.type === Fragment && Array.isArray(node.children))
          return mark(node.children as VNode[])
        return [cloneVNode(node, {
          class: 'sapMTcInnerMarker',
          key: node.key ?? index,
          ref: index === 0 ? captureContent : undefined,
          ...(aggregationProps.maxLines && isTextContent(node) ? { maxLines: aggregationProps.maxLines } : {}),
        }, true)]
      })
    }
    return () => h(Fragment, null, mark(aggregationProps.managed ? (aggregationProps.content ? [aggregationProps.content] : []) : (aggregationProps.content ? [aggregationProps.content] : slots.default?.() ?? [])))
  },
})
const renderContentOverride = ref<boolean | null>(null)
const showContent = computed(() => renderContentOverride.value ?? parentTileContext?.mode !== 'HeaderMode')
const renderFooterOverride = ref<boolean | null>(null)
const renderingState = computed(() => parentTileContext?.state === 'Loading' ? 'Loading' : current.state.value)
const renderingDisabled = computed(() => current.disabled.value || renderingState.value === 'Disabled')
const showFooter = computed(() => {
  if (renderFooterOverride.value !== null)
    return renderFooterOverride.value
  if (!parentTileContext)
    return true
  const frameType = parentTileContext.frameType
  const state = parentTileContext.state ?? 'Loaded'
  const isActionScope = parentTileContext.scope !== undefined && parentTileContext.scope !== 'Display'
  const isActionView = isActionScope
  if (parentTileContext.mode === 'IconMode' || state === 'Failed' || (isActionView && state !== 'Disabled'))
    return false
  const contentNodes = contentVNode.value ? [contentVNode.value] : instance?.slots.default?.() ?? []
  const hasContent = contentNodes.length > 0
  if (frameType === 'TwoByHalf' && (hasContent || parentTileContext.subheader))
    return false
  if (frameType === 'OneByHalf' && ((hasContent && getContentType() !== 'Image') || parentTileContext.subheader))
    return false
  return true
})

function update<K extends Ui5TileContentProperty>(name: K, value: Exclude<Ui5TileContentProps[K], undefined>) {
  current[name].value = value
  ;(emit as unknown as (event: `update:${Ui5TileContentProperty}`, value: unknown) => void)(`update:${name}`, value)
  return publicApi
}
const setters = {
  visible: (value: boolean) => update('visible', value),
  footer: (value: string | null) => update('footer', value),
  footerColor: (value: Ui5TileContentFooterColor) => update('footerColor', value),
  size: (value: string) => update('size', value),
  unit: (value: string | null) => update('unit', value),
  disabled: (value: boolean) => update('disabled', value),
  frameType: (value: Ui5TileContentFrameType) => update('frameType', value),
  priority: (value: Ui5TileContentPriority) => update('priority', value),
  priorityText: (value: string | null) => update('priorityText', value),
  additionalPriority: (value: Ui5TileContentPriority) => update('additionalPriority', value),
  additionalPriorityText: (value: string | null) => update('additionalPriorityText', value),
  state: (value: Ui5TileContentState) => update('state', value),
  tooltip: (value: string | null) => update('tooltip', value),
}
function getProperty(name: Ui5TileContentProperty) {
  return current[name].value
}
function setProperty(name: Ui5TileContentProperty, value: unknown) {
  switch (name) {
    case 'visible': return setters.visible(value == null ? true : Boolean(value))
    case 'footer': return setters.footer(value as string | null)
    case 'footerColor': return setters.footerColor(value as Ui5TileContentFooterColor)
    case 'size': return setters.size(value as string)
    case 'unit': return setters.unit(value as string | null)
    case 'disabled': return setters.disabled(value as boolean)
    case 'frameType': return setters.frameType(value as Ui5TileContentFrameType)
    case 'priority': return setters.priority(value as Ui5TileContentPriority)
    case 'priorityText': return setters.priorityText(value as string | null)
    case 'additionalPriority': return setters.additionalPriority(value as Ui5TileContentPriority)
    case 'additionalPriorityText': return setters.additionalPriorityText(value as string | null)
    case 'state': return setters.state(value as Ui5TileContentState)
    case 'tooltip': return setters.tooltip(value as string | null)
  }
}
function setLayoutData(value: unknown) {
  layoutData.value = toRaw(value ?? null)
  emit('update:layoutData', layoutData.value)
  return publicApi
}
function getAggregation(name: 'content'): unknown | null
function getAggregation(name: 'layoutData'): unknown
function getAggregation(name: string): unknown
function getAggregation(name: string): unknown {
  if (name === 'content')
    return contentControl.value ?? contentVNode.value
  if (name === 'layoutData')
    return layoutData.value
  return null
}
function setAggregation(name: string, value: unknown) {
  if (name === 'content')
    return publicApi.setContent(value as VNode | null)
  if (name === 'layoutData')
    return setLayoutData(value)
  throw new Error(`Aggregation "${name}" does not exist in sap.m.TileContent`)
}
function removeAggregation(name: string, value?: unknown) {
  if (name === 'content') {
    const currentContent = contentControl.value ?? contentVNode.value
    if (currentContent == null || (value !== undefined && value !== currentContent))
      return null
    publicApi.setContent(null)
    return currentContent
  }
  if (name === 'layoutData') {
    const currentLayoutData = layoutData.value
    if (currentLayoutData == null || (value !== undefined && value !== currentLayoutData))
      return null
    setLayoutData(null)
    return currentLayoutData
  }
  return null
}
function destroyAggregation(name: string) {
  if (name === 'content')
    return publicApi.setContent(null)
  if (name === 'layoutData') {
    const removed = removeAggregation(name) as { destroy?: () => unknown } | null
    removed?.destroy?.()
  }
  return publicApi
}
publicApi = {
  getId: () => controlId.value,
  getDomRef: () => root.value,
  getVisible: () => current.visible.value,
  setVisible: setters.visible,
  getLayoutData: () => layoutData.value,
  setLayoutData,
  destroyLayoutData: () => destroyAggregation('layoutData'),
  getMetadata: () => ui5TileContentMetadata as Ui5ManagedObjectMetadata,
  isA: name => ui5TileContentMetadata.isA(name),
  toString: () => `Element sap.m.TileContent#${controlId.value}`,
  getFooter: () => current.footer.value ?? '',
  setFooter: setters.footer,
  getFooterColor: () => current.footerColor.value,
  setFooterColor: setters.footerColor,
  getSize: () => current.size.value,
  setSize: setters.size,
  getUnit: () => current.unit.value ?? '',
  setUnit: setters.unit,
  getDisabled: () => current.disabled.value,
  setDisabled: setters.disabled,
  getFrameType: () => current.frameType.value,
  setFrameType: setters.frameType,
  getPriority: () => current.priority.value,
  setPriority: setters.priority,
  getPriorityText: () => current.priorityText.value ?? '',
  setPriorityText: setters.priorityText,
  getAdditionalPriority: () => current.additionalPriority.value,
  setAdditionalPriority: setters.additionalPriority,
  getAdditionalPriorityText: () => current.additionalPriorityText.value ?? '',
  setAdditionalPriorityText: setters.additionalPriorityText,
  getState: () => current.state.value,
  setState: setters.state,
  getTooltip: () => current.tooltip.value,
  setTooltip: setters.tooltip,
  getAltText: () => altText.value,
  getTooltip_AsString: () => tooltipText.value,
  getProperty,
  setProperty,
  setRenderFooter(value) {
    renderFooterOverride.value = value
    return publicApi
  },
  setRenderContent(value) {
    renderContentOverride.value = value
    return publicApi
  },
  getContent: () => contentControl.value ?? contentVNode.value,
  setContent(value) {
    contentVNode.value = value
    contentControl.value = null
    contentSetByApi.value = true
    emit('update:content', value)
    return publicApi
  },
  getAggregation,
  setAggregation,
  removeAggregation,
  destroyAggregation,
}
defineExpose(withUi5ControlBase(publicApi, ui5TileContentMetadata, { instance }))
</script>

<template>
  <span
    v-if="!current.visible.value"
    :id="`sap-ui-invisible-${controlId}`"
    :data-sap-ui="`sap-ui-invisible-${controlId}`"
    aria-hidden="true"
    class="sapUiHiddenPlaceholder"
  />
  <div
    v-else
    :id="controlId"
    ref="root"
    v-bind="$attrs"
    class="sapMTileCnt"
    :class="[
      `sapMFrameType${current.frameType.value}`,
      { News: getContentType() === 'News', sapMTileCntDisabled: renderingDisabled, sapMGTNoPriority: current.priority.value === 'None', sapMGTPriority: current.priority.value !== 'None', sapMTileFooterPresent: current.footer.value },
    ]"
    :title="tooltipText || undefined"
  >
    <template v-if="renderingState === 'Loading'">
      <div class="sapMTileCntContentShimmerPlaceholderItem sapMTileCntContentShimmerPlaceholderWithDescription">
        <div class="sapMTileCntContentShimmerPlaceholderRows">
          <div v-if="!['TwoByHalf', 'OneByHalf'].includes(current.frameType.value)" class="sapMTileCntContentShimmerPlaceholderItemBox sapMTileCntLoadingShimmer" />
          <div class="sapMTileCntContentShimmerPlaceholderItemTextFooter sapMTileCntLoadingShimmer" />
        </div>
      </div>
    </template>
    <template v-else-if="renderingState !== 'Failed'">
      <template v-if="showContent">
        <template v-if="renderPriority">
          <div :id="`${controlId}-content-container`" class="sapMTileContainer">
            <div :id="`${controlId}-priority`" class="sapMTilePriority" :class="current.priority.value">
              <div :id="`${controlId}-priority-content`" class="sapMTilePriorityCnt">
                <span :id="`${controlId}-priority-value`" class="sapMTilePriorityValue">{{ current.priorityText.value }}</span>
              </div>
            </div>
          </div>
          <div :id="`${controlId}-content`" class="sapMTileCntContent">
            <TileContentAggregation :content="contentVNode" :managed="contentSetByApi" :max-lines="constrainText ? textMaxLines : undefined">
              <slot />
            </TileContentAggregation>
          </div>
        </template>
        <div v-else :id="`${controlId}-content`" class="sapMTileCntContent">
          <TileContentAggregation :content="contentVNode" :managed="contentSetByApi">
            <slot />
          </TileContentAggregation>
        </div>
      </template>
      <div v-if="showFooter" :id="`${controlId}-footer-text`" class="sapMTileCntFtrTxt" :class="`sapMTileCntFooterTextColor${current.footerColor.value}`">
        {{ footerText }}
      </div>
    </template>
  </div>
</template>
