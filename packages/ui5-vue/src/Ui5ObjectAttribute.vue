<script setup lang="ts">
import type { PropType, VNode } from 'vue'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5ObjectAttributeAriaHasPopup, Ui5ObjectAttributePressEvent, Ui5ObjectAttributeProperty, Ui5ObjectAttributeProps, Ui5ObjectAttributePublicApi } from './ui5ObjectAttribute'
import { Comment, computed, defineComponent, Fragment, getCurrentInstance, ref, shallowRef, toRaw, useId, useSlots, watch } from 'vue'
import { useUi5PropState } from './internal/useUi5PropState'
import { withUi5ControlBase } from './ui5ControlBase'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import { ui5ObjectAttributeMetadata } from './ui5ObjectAttributeMetadata'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5ObjectAttributeProps>(), {
  visible: true,
  title: null,
  text: null,
  active: null,
  textDirection: 'Inherit',
  reactiveAreaMode: 'Inline',
  ariaHasPopup: 'None',
  tooltip: null,
})
const emit = defineEmits<{
  'update:visible': [value: boolean]
  'update:title': [value: string | null]
  'update:text': [value: string | null]
  'update:active': [value: boolean | null]
  'update:textDirection': [value: Ui5ObjectAttributeProps['textDirection']]
  'update:reactiveAreaMode': [value: Ui5ObjectAttributeProps['reactiveAreaMode']]
  'update:ariaHasPopup': [value: Ui5ObjectAttributeProps['ariaHasPopup']]
  'update:layoutData': [value: unknown]
  'update:tooltip': [value: Ui5ElementTooltip]
  'press': [event: Ui5ObjectAttributePressEvent]
}>()

const generatedId = useId()
const values = useUi5PropState(props)
const root = ref<HTMLElement | null>(null)
const tooltipValue = shallowRef<Ui5ElementTooltip>(toRawTooltip(props.tooltip ?? null))
const layoutDataValue = shallowRef<unknown>(toRaw(props.layoutData ?? null))
const customContentOverride = shallowRef<VNode | null>(null)
const customContentOverrideSet = ref(false)
const focusTarget = ref<HTMLElement | null>(null)
const slots = useSlots()
const Ui5VNodeRenderer = defineComponent({
  name: 'Ui5VNodeRenderer',
  props: { vnode: { type: Object as PropType<VNode>, required: true } },
  setup: ({ vnode }) => () => vnode,
})
watch(() => props.tooltip, value => tooltipValue.value = toRawTooltip(value ?? null))
watch(() => props.layoutData, value => layoutDataValue.value = toRaw(value ?? null))
function toRawTooltip(value: Ui5ElementTooltip): Ui5ElementTooltip {
  return value && typeof value === 'object' ? toRaw(value) : value
}
const tooltipText = computed(() => getTooltipText(tooltipValue.value) || '')

const id = computed(() => values.id || `ui5-object-attribute-${generatedId}`)
const hasCustomContent = computed(() => customContentOverrideSet.value ? customContentOverride.value !== null : Boolean(slots.default))
function customContentType() {
  const child = customContentOverrideSet.value
    ? customContentOverride.value
    : slots.default?.().find(vnode => vnode.type !== Comment && vnode.type !== Fragment)
  if (!child)
    return undefined
  const type = child.type as { name?: string, __name?: string }
  const name = `${type.name ?? ''} ${type.__name ?? ''}`.toLowerCase()
  const className = String(child.props?.class ?? '')
  if (name.includes('link') || (typeof child.type === 'string' && child.type === 'a') || className.split(/\s+/).includes('sapMLnk'))
    return 'link'
  if (name.includes('text') || className.split(/\s+/).includes('sapMText'))
    return 'text'
  return 'other'
}
const customContentKind = computed(customContentType)
const empty = computed(() => hasCustomContent.value
  ? customContentKind.value === 'other'
  : !(values.title?.trim() || values.text?.trim()))
const simulatedLink = computed(() => Boolean(values.active && values.text && !hasCustomContent.value))
const clickable = computed(() => simulatedLink.value || customContentKind.value === 'link')
const renderedText = computed(() => {
  const text = values.text ?? ''
  const title = values.title ?? ''
  if (!title)
    return text
  const separator = typeof document !== 'undefined' && document.documentElement.lang.toLowerCase().startsWith('fr') ? ' : ' : ': '
  return `${title}${separator}${text}`
})
const ariaLabel = computed(() => [values.title, values.text].filter(Boolean).join(' ').trim())
const popupRoleMap: Record<Ui5ObjectAttributeAriaHasPopup, 'dialog' | 'grid' | 'listbox' | 'menu' | 'tree' | undefined> = {
  None: undefined,
  Dialog: 'dialog',
  Grid: 'grid',
  ListBox: 'listbox',
  Menu: 'menu',
  Tree: 'tree',
}
const popupRole = computed(() => popupRoleMap[values.ariaHasPopup])

function getProperty(name: Ui5ObjectAttributeProperty) {
  return values[name] as string | boolean | null
}

let publicApi!: Ui5ObjectAttributePublicApi
function getCustomContent(): VNode | null {
  if (customContentOverrideSet.value)
    return customContentOverride.value
  return slots.default?.().find(vnode => vnode.type !== Comment && vnode.type !== Fragment) ?? null
}
function setCustomContent(value: VNode | null) {
  customContentOverrideSet.value = true
  customContentOverride.value = value
  return publicApi
}
function setProperty(name: Ui5ObjectAttributeProperty, value: string | boolean | null) {
  Object.assign(values, { [name]: value })
  emit(`update:${name}` as never, value as never)
  return publicApi
}
function setTooltip(value: Ui5ElementTooltip) {
  tooltipValue.value = toRawTooltip(value)
  values.tooltip = getTooltipAsString(tooltipValue.value) ?? null
  emit('update:tooltip', tooltipValue.value)
  return publicApi
}

function setLayoutData(value: unknown) {
  layoutDataValue.value = toRaw(value ?? null)
  emit('update:layoutData', layoutDataValue.value)
  return publicApi
}

function getAggregation(name: 'tooltip'): Ui5ElementTooltip
function getAggregation(name: 'customContent'): VNode | null
function getAggregation(name: 'layoutData'): unknown
function getAggregation(name: string): unknown
function getAggregation(name: string): unknown {
  if (name === 'tooltip')
    return tooltipValue.value
  if (name === 'customContent')
    return getCustomContent()
  if (name === 'layoutData')
    return layoutDataValue.value
  return null
}

function setAggregation(name: string, value: unknown) {
  if (name === 'tooltip')
    return setTooltip(value as Ui5ElementTooltip)
  if (name === 'customContent')
    return setCustomContent(value as VNode | null)
  if (name === 'layoutData')
    return setLayoutData(value)
  throw new Error(`Aggregation "${name}" does not exist in sap.m.ObjectAttribute`)
}

function removeAggregation(name: string, value?: unknown) {
  if (name !== 'tooltip' && name !== 'customContent' && name !== 'layoutData')
    return null
  const current = name === 'tooltip' ? tooltipValue.value : name === 'customContent' ? getCustomContent() : layoutDataValue.value
  if (current == null || (value !== undefined && value !== current))
    return null
  if (name === 'tooltip')
    setTooltip(null)
  else if (name === 'customContent')
    setCustomContent(null)
  else
    setLayoutData(null)
  return current
}

function destroyAggregation(name: string) {
  if (name === 'tooltip') {
    setTooltip(null)
  }
  else if (name === 'customContent') {
    setCustomContent(null)
  }
  else if (name === 'layoutData') {
    const value = removeAggregation(name) as { destroy?: () => unknown } | null
    value?.destroy?.()
  }
  return publicApi
}

function makePressEvent(originalEvent?: MouseEvent | KeyboardEvent): Ui5ObjectAttributePressEvent {
  const parameters = Object.freeze({ domRef: root.value })
  return {
    type: 'press',
    target: publicApi,
    parameters,
    originalEvent,
    getId: () => 'press',
    getSource: () => publicApi,
    getParameter: () => parameters.domRef,
    getParameters: () => parameters,
  }
}

function firePress(event?: MouseEvent | KeyboardEvent) {
  emit('press', makePressEvent(event))
  return publicApi
}

function onClick(event: MouseEvent) {
  if (simulatedLink.value)
    firePress(event)
}

function onKeydown(event: KeyboardEvent) {
  if (simulatedLink.value && event.key === 'Enter') {
    firePress(event)
  }
  else if (simulatedLink.value && event.key === ' ') {
    event.preventDefault()
  }
}

function onKeyup(event: KeyboardEvent) {
  if (simulatedLink.value && event.key === ' ')
    firePress(event)
}

publicApi = {
  getId: () => id.value,
  getDomRef: () => root.value,
  getFocusDomRef: () => simulatedLink.value ? focusTarget.value : customContentKind.value === 'link' ? root.value?.querySelector<HTMLElement>('.sapMLnk, a') ?? null : root.value,
  getPopupAnchorDomRef: () => root.value?.querySelector<HTMLElement>('.sapMObjectAttributeText') ?? null,
  getMetadata: () => ui5ObjectAttributeMetadata,
  isA: name => ui5ObjectAttributeMetadata.isA(name),
  toString: () => `Element sap.m.ObjectAttribute#${id.value}`,
  getProperty,
  setProperty,
  getTitle: () => values.title,
  setTitle: value => setProperty('title', value),
  getText: () => values.text,
  setText: value => setProperty('text', value),
  getActive: () => values.active,
  setActive: value => setProperty('active', value),
  getVisible: () => values.visible,
  setVisible: value => setProperty('visible', value),
  getTextDirection: () => values.textDirection,
  setTextDirection: value => setProperty('textDirection', value),
  getReactiveAreaMode: () => values.reactiveAreaMode,
  setReactiveAreaMode: value => setProperty('reactiveAreaMode', value),
  getAriaHasPopup: () => values.ariaHasPopup,
  setAriaHasPopup: value => setProperty('ariaHasPopup', value),
  getTooltip: () => tooltipValue.value,
  getTooltip_AsString: () => getTooltipAsString(tooltipValue.value) ?? (tooltipValue.value == null ? '' : undefined),
  getTooltip_Text: () => getTooltipText(tooltipValue.value),
  setTooltip,
  destroyTooltip: () => setTooltip(null),
  getLayoutData: () => layoutDataValue.value,
  setLayoutData,
  destroyLayoutData: () => destroyAggregation('layoutData'),
  getCustomContent,
  setCustomContent,
  destroyCustomContent: () => setCustomContent(null),
  getAggregation,
  setAggregation,
  removeAggregation,
  destroyAggregation,
  getAccessibilityInfo: () => ({ description: ariaLabel.value || renderedText.value, focusable: clickable.value, ...(simulatedLink.value ? { role: 'link' as const } : {}) }),
  firePress,
}
defineExpose(withUi5ControlBase(publicApi, ui5ObjectAttributeMetadata, { instance: getCurrentInstance() }))
/** sap.m.Text textAlign Begin in the page direction. */
const beginTextAlign = computed(() => typeof document !== 'undefined' && document.documentElement.dir === 'rtl' ? 'right' : 'left')
</script>

<template>
  <span
    v-if="!values.visible"
    :id="`sap-ui-invisible-${id}`"
    :data-sap-ui="`sap-ui-invisible-${id}`"
    aria-hidden="true"
    class="sapUiHiddenPlaceholder"
  />
  <div
    v-else
    v-bind="$attrs"
    :id="id"
    ref="root"
    class="sapMObjectAttributeDiv"
    :class="{
      sapUiHidden: empty,
      sapMObjectAttributeActive: clickable,
      sapMLnkLargeReactiveArea: clickable && values.reactiveAreaMode === 'Overlay',
      sapMObjectAttributeTextOnly: clickable && !values.title && values.text,
    }"
    :dir="values.textDirection === 'Inherit' ? undefined : values.textDirection.toLowerCase()"
    :title="tooltipText || undefined"
  >
    <template v-if="clickable">
      <span v-if="values.title" :id="`${id}-title`" class="sapMObjectAttributeTitle"><bdi v-if="values.textDirection === 'Inherit'">{{ values.title }}</bdi><template v-else>{{ values.title }}</template></span>
      <span v-if="values.title" :id="`${id}-colon`" class="sapMObjectAttributeColon">: </span>
      <span
        :id="`${id}-text`"
        ref="focusTarget"
        class="sapMObjectAttributeText"
        :tabindex="simulatedLink ? 0 : undefined"
        :role="simulatedLink ? 'link' : undefined"
        :aria-label="simulatedLink ? ariaLabel : undefined"
        :aria-haspopup="simulatedLink ? popupRole : undefined"
        @click.stop="onClick"
        @keydown="onKeydown"
        @keyup="onKeyup"
      >
        <Ui5VNodeRenderer v-if="customContentOverrideSet && customContentOverride" :vnode="customContentOverride" />
        <slot v-else-if="hasCustomContent" :aria-has-popup="popupRole" :aria-labelledby="values.title ? `${id}-title` : undefined" />
        <template v-else-if="values.textDirection === 'Inherit'"><bdi>{{ values.text }}</bdi></template>
        <template v-else>{{ values.text }}</template>
      </span>
    </template>
    <Ui5VNodeRenderer v-else-if="customContentOverrideSet && customContentOverride" :vnode="customContentOverride" />
    <slot v-else-if="hasCustomContent" :aria-has-popup="popupRole" :aria-labelledby="values.title ? `${id}-title` : undefined" />
    <!-- ObjectAttribute#_getUpdatedTextControl: a sap.m.Text (max width, text-align of the begin side). -->
    <span v-else class="sapMText sapMTextMaxWidth sapUiSelectable" :dir="values.textDirection === 'Inherit' ? 'auto' : values.textDirection.toLowerCase()" :style="{ textAlign: beginTextAlign }">{{ renderedText }}</span>
  </div>
</template>

<style>
.sapMObjectAttributeDiv {
  font-size: 0.875rem;
}
.sapMObjectAttributeDiv .sapMText,
.sapMObjectAttributeDiv .sapMObjectAttributeTitle,
.sapMObjectAttributeDiv .sapMObjectAttributeColon,
.sapMObjectAttributeDiv .sapMObjectAttributeText {
  color: var(--sapContent_LabelColor);
  font-size: 0.875rem;
}
.sapMObjectAttributeDiv .sapMText {
  display: inline;
  vertical-align: top;
}
.sapMObjectAttributeActive {
  display: block;
  overflow: hidden;
  white-space: normal;
  word-break: break-word;
  pointer-events: none;
}
.sapMObjectAttributeActive .sapMObjectAttributeTitle,
.sapMObjectAttributeActive .sapMObjectAttributeText {
  display: inline-block;
  max-width: 100%;
  vertical-align: top;
  white-space: normal;
  pointer-events: auto;
}
.sapMObjectAttributeActive .sapMObjectAttributeText {
  color: var(--sapLinkColor);
  cursor: pointer;
}
.sapMObjectAttributeActive .sapMObjectAttributeText:hover,
.sapMObjectAttributeActive .sapMObjectAttributeText:focus,
.sapMObjectAttributeActive .sapMObjectAttributeText:active {
  text-decoration: underline;
  outline: none;
}
.sapMObjectAttributeActive .sapMObjectAttributeColon {
  vertical-align: top;
}
.sapMObjectAttributeText > .sapMLnk {
  display: inline;
}
.sapMObjectAttributeActive.sapMLnkLargeReactiveArea .sapMObjectAttributeText > .sapMLnk {
  display: inline-block;
}
</style>
