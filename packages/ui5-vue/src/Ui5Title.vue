<script setup lang="ts">
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5TitleAssociation, Ui5TitleContent, Ui5TitleProperty, Ui5TitleProps, Ui5TitlePublicApi } from './ui5Title'
import { useUi5LocaleDirection } from '@ui5-vue/core/ui5Locale'
import { computed, getCurrentInstance, reactive, ref, shallowRef, useId, useSlots, watch } from 'vue'
import { applyUi5PropChanges } from './internal/useUi5PropState'
import { withUi5ControlBase } from './ui5ControlBase'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import { ui5TitleMetadata } from './ui5TitleMetadata'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5TitleProps>(), {
  id: undefined,
  visible: true,
  text: null,
  level: 'Auto',
  titleStyle: 'Auto',
  width: null,
  textAlign: 'Initial',
  textDirection: 'Inherit',
  wrapping: false,
  wrappingType: 'Normal',
  tooltip: null,
  title: null,
  content: null,
})
const emit = defineEmits<{
  'update:visible': [value: boolean]
  'update:text': [value: string | null]
  'update:level': [value: Ui5TitleProps['level']]
  'update:titleStyle': [value: Ui5TitleProps['titleStyle']]
  'update:width': [value: string | null]
  'update:textAlign': [value: Ui5TitleProps['textAlign']]
  'update:textDirection': [value: Ui5TitleProps['textDirection']]
  'update:wrapping': [value: boolean]
  'update:wrappingType': [value: Ui5TitleProps['wrappingType']]
  'update:tooltip': [value: Ui5ElementTooltip]
  'update:title': [value: string | null]
  'update:content': [value: Ui5TitleContent | null]
  'update:layoutData': [value: unknown]
}>()

const generatedId = useId()
function normalizeProps(value: Ui5TitleProps) {
  return {
    ...value,
    visible: value.visible ?? true,
    text: value.text ?? null,
    level: value.level ?? 'Auto',
    titleStyle: value.titleStyle ?? 'Auto',
    width: value.width ?? null,
    textAlign: value.textAlign ?? 'Initial',
    textDirection: value.textDirection ?? 'Inherit',
    wrapping: value.wrapping ?? false,
    wrappingType: value.wrappingType ?? 'Normal',
    tooltip: value.tooltip ?? null,
    title: value.title ?? null,
  }
}
const values = reactive(normalizeProps(props))
const titleAssociation = shallowRef<Ui5TitleAssociation>(values.title)
const tooltipValue = shallowRef<Ui5ElementTooltip>(props.tooltip ?? null)
const contentValue = shallowRef<Ui5TitleContent | null>(props.content ?? null)
const layoutDataValue = shallowRef<unknown>(props.layoutData ?? null)
const slots = useSlots()
const root = ref<HTMLElement | null>(null)
const inner = ref<HTMLElement | null>(null)
const localeIsRtl = useUi5LocaleDirection()
watch(() => ({ ...props }), (value, previous) => applyUi5PropChanges(value, previous, values, normalizeProps(value)))
watch(() => props.title, value => titleAssociation.value = value ?? null)
watch(() => props.tooltip, value => tooltipValue.value = value ?? null)
watch(() => props.content, value => contentValue.value = value ?? null)
watch(() => props.layoutData, value => layoutDataValue.value = value ?? null)

const id = computed(() => values.id || `ui5-title-${generatedId}`)
const associatedTitle = computed(() => titleAssociation.value && typeof titleAssociation.value === 'object' ? titleAssociation.value : null)
const hasContent = computed(() => Boolean(contentValue.value) || Boolean(slots.default))
const renderedText = computed(() => !hasContent.value && associatedTitle.value ? associatedTitle.value.getText() : values.text)
const renderedLevel = computed(() => !hasContent.value && associatedTitle.value ? associatedTitle.value.getLevel() : values.level)
const renderedTooltip = computed(() => !hasContent.value && associatedTitle.value ? associatedTitle.value.getTooltip_AsString() : getTooltipAsString(tooltipValue.value) ?? '')
const levelTag = computed(() => renderedLevel.value === 'Auto' ? 'div' : renderedLevel.value.toLowerCase())
const ariaLevel = computed(() => values.titleStyle === 'Auto' ? '2' : String(Number.parseInt(values.titleStyle.slice(1), 10)))
const textAlign = computed(() => {
  const direction = values.textDirection
  const rtl = localeIsRtl.value
  switch (values.textAlign) {
    case 'End':
      return direction === 'LTR' ? 'right' : direction === 'RTL' ? 'left' : rtl ? 'left' : 'right'
    case 'Begin':
      return direction === 'LTR' ? 'left' : direction === 'RTL' ? 'right' : rtl ? 'right' : 'left'
    case 'Right':
      return !rtl || direction === 'LTR' ? 'right' : undefined
    case 'Center':
      return 'center'
    case 'Left':
      return rtl || direction === 'RTL' ? 'left' : undefined
    default:
      return undefined
  }
})
const rootStyle = computed(() => ({
  ...(values.width ? { width: values.width } : {}),
  ...(textAlign.value ? { textAlign: textAlign.value } : {}),
}))

let publicApi!: Ui5TitlePublicApi
function getProperty(name: Ui5TitleProperty) {
  return values[name] as string | boolean | null
}
function setProperty(name: Ui5TitleProperty, value: string | boolean | null) {
  Object.assign(values, { [name]: value })
  emit(`update:${name}` as never, value as never)
  return publicApi
}
function setTooltip(value: Ui5ElementTooltip) {
  tooltipValue.value = value
  emit('update:tooltip', value)
  return publicApi
}

function setLayoutData(value: unknown) {
  layoutDataValue.value = value
  emit('update:layoutData', value)
  return publicApi
}

function getAggregation(name: string) {
  if (name === 'content')
    return contentValue.value
  if (name === 'tooltip')
    return tooltipValue.value
  if (name === 'layoutData')
    return layoutDataValue.value
  return null
}

function setAggregation(name: string, value: unknown) {
  if (name === 'content')
    return setContent(value as Ui5TitleContent | null)
  if (name === 'tooltip')
    return setTooltip(value as Ui5ElementTooltip)
  if (name === 'layoutData')
    return setLayoutData(value)
  throw new Error(`Aggregation "${name}" does not exist in sap.m.Title`)
}

function destroyAggregation(name: string) {
  if (name === 'content')
    return setContent(null)
  if (name === 'tooltip')
    return setTooltip(null)
  if (name === 'layoutData')
    return setLayoutData(null)
  throw new Error(`Aggregation "${name}" does not exist in sap.m.Title`)
}

function onMouseEnter() {
  if (!root.value || hasContent.value || root.value.scrollWidth <= root.value.clientWidth)
    return
  const text = renderedText.value ?? ''
  root.value.title = renderedTooltip.value ? `${text} - ${renderedTooltip.value}` : text
}

function onMouseLeave() {
  if (!root.value)
    return
  if (renderedTooltip.value)
    root.value.title = renderedTooltip.value
  else
    root.value.removeAttribute('title')
}
function setContent(value: Ui5TitleContent | null) {
  contentValue.value = value
  emit('update:content', value)
  return publicApi
}

publicApi = {
  getId: () => id.value,
  getDomRef: domId => domId === 'inner' ? inner.value : root.value,
  getTextDomRef: () => inner.value,
  getMetadata: () => ui5TitleMetadata,
  isA: name => ui5TitleMetadata.isA(name),
  toString: () => `Element sap.m.Title#${id.value}`,
  getProperty,
  setProperty,
  getVisible: () => values.visible,
  setVisible: value => setProperty('visible', value),
  getText: () => values.text,
  setText: value => setProperty('text', value),
  getLevel: () => values.level,
  setLevel: value => setProperty('level', value),
  getTitleStyle: () => values.titleStyle,
  setTitleStyle: value => setProperty('titleStyle', value),
  getWidth: () => values.width,
  setWidth: value => setProperty('width', value),
  getTextAlign: () => values.textAlign,
  setTextAlign: value => setProperty('textAlign', value),
  getTextDirection: () => values.textDirection,
  setTextDirection: value => setProperty('textDirection', value),
  getWrapping: () => values.wrapping,
  setWrapping: value => setProperty('wrapping', value),
  getWrappingType: () => values.wrappingType,
  setWrappingType: value => setProperty('wrappingType', value),
  getTooltip: () => tooltipValue.value,
  setTooltip,
  getTooltip_AsString: () => getTooltipAsString(tooltipValue.value) ?? '',
  getTooltip_Text: () => getTooltipText(tooltipValue.value),
  destroyTooltip: () => setTooltip(null),
  getLayoutData: () => layoutDataValue.value,
  setLayoutData,
  destroyLayoutData: () => setLayoutData(null),
  getAggregation,
  setAggregation,
  destroyAggregation,
  getTitle: () => typeof titleAssociation.value === 'string' ? titleAssociation.value : titleAssociation.value?.getId() ?? null,
  setTitle: (value: Ui5TitleAssociation) => {
    titleAssociation.value = value
    emit('update:title', typeof value === 'string' ? value : value?.getId() ?? null)
    return publicApi
  },
  getContent: () => contentValue.value,
  setContent,
  destroyContent: () => setContent(null),
  getAccessibilityInfo: () => ({ role: 'heading', description: associatedTitle.value?.getText() ?? values.text ?? '', focusable: false }),
  getTextsToBeHyphenated: () => ({ main: (associatedTitle.value?.getText() ?? values.text ?? '').replace(/\r\n|\n\r|\r/g, '\n') }),
  getDomRefsForHyphenatedTexts: () => values.visible && !associatedTitle.value ? { main: inner.value } : undefined,
  _getToolbarInteractive: () => false,
} as Ui5TitlePublicApi

defineExpose(withUi5ControlBase(publicApi, ui5TitleMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <span
    v-if="!values.visible"
    :id="`sap-ui-invisible-${id}`"
    :data-sap-ui="`sap-ui-invisible-${id}`"
    aria-hidden="true"
    class="sapUiHiddenPlaceholder"
  />
  <component
    :is="levelTag"
    v-else
    v-bind="$attrs"
    :id="id"
    ref="root"
    class="sapMTitle"
    :class="[`sapMTitleStyle${values.titleStyle}`, values.wrapping ? 'sapMTitleWrap' : 'sapMTitleNoWrap', !values.width && 'sapMTitleMaxWidth', values.wrapping && values.wrappingType === 'Hyphenated' && 'sapUiHyphenation']"
    :style="rootStyle"
    :title="renderedTooltip || undefined"
    :role="renderedLevel === 'Auto' ? 'heading' : undefined"
    :aria-level="renderedLevel === 'Auto' ? props._ariaLevel ?? ariaLevel : undefined"
    @mouseenter="onMouseEnter"
    @mouseleave="onMouseLeave"
  >
    <span :id="`${id}-inner`" ref="inner" class="sapUiSelectable" :dir="values.textDirection === 'Inherit' ? 'auto' : values.textDirection.toLowerCase()">
      <component :is="contentValue" v-if="contentValue" />
      <slot v-else>{{ renderedText }}</slot>
    </span>
  </component>
</template>

<style>
.sapMTitle {
  position: relative;
  display: inline-block;
  box-sizing: border-box;
  margin: 0;
  overflow: hidden;
  color: var(--sapGroup_TitleTextColor, #1d2d3e);
  font-family: var(--sapFontHeaderFamily, '72', Arial, sans-serif);
  font-weight: normal;
  text-overflow: ellipsis;
  text-shadow: var(--sapContent_TextShadow);
  cursor: text;
}

.sapMTitle.sapMTitleNoWrap {
  white-space: nowrap;
}
.sapMTitle.sapMTitleWrap {
  white-space: pre-line;
  overflow-wrap: break-word;
}
.sapMTitleMaxWidth {
  max-width: 100%;
}
.sapMTitleStyleAuto {
  font-size: var(--sapFontHeader5Size, 1.25rem);
}
.sapMTitleStyleH1 {
  font-size: var(--sapFontHeader1Size, 2.25rem);
}
.sapMTitleStyleH2 {
  font-size: var(--sapFontHeader2Size, 1.625rem);
}
.sapMTitleStyleH3 {
  font-size: var(--sapFontHeader3Size, 1.375rem);
}
.sapMTitleStyleH4 {
  font-size: var(--sapFontHeader4Size, 1.25rem);
}
.sapMTitleStyleH5 {
  font-size: var(--sapFontHeader5Size, 1.125rem);
}
.sapMTitleStyleH6 {
  font-size: var(--sapFontHeader6Size, 1rem);
}
.sapMTitle[tabindex='0'] {
  cursor: default;
}
.sapMTitle[tabindex='0']:focus {
  outline: var(--sapContent_FocusWidth) var(--sapContent_FocusStyle) var(--sapContent_FocusColor);
}
</style>
