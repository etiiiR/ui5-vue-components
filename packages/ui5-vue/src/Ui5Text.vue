<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5TextProperty, Ui5TextProps, Ui5TextPublicApi } from './ui5Text'
import { getUi5EmptyIndicatorText, useUi5LocaleDirection, useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, getCurrentInstance, reactive, ref, shallowRef, toRaw, useId, watch } from 'vue'
import { applyUi5PropChanges } from './internal/useUi5PropState'
import { withUi5ControlBase } from './ui5ControlBase'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import { ui5TextMetadata } from './ui5TextMetadata'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5TextProps>(), {
  visible: true,
  text: '',
  textDirection: 'Inherit',
  wrapping: true,
  wrappingType: 'Normal',
  textAlign: 'Begin',
  width: null,
  maxLines: null,
  renderWhitespace: false,
  emptyIndicatorMode: 'Off',
  tooltip: null,
})
const emit = defineEmits<{
  'update:visible': [value: boolean]
  'update:text': [value: string]
  'update:textDirection': [value: Ui5TextProps['textDirection']]
  'update:wrapping': [value: boolean]
  'update:wrappingType': [value: Ui5TextProps['wrappingType']]
  'update:textAlign': [value: Ui5TextProps['textAlign']]
  'update:width': [value: string | null]
  'update:maxLines': [value: number | null]
  'update:renderWhitespace': [value: boolean]
  'update:emptyIndicatorMode': [value: Ui5TextProps['emptyIndicatorMode']]
  'update:tooltip': [value: Ui5ElementTooltip]
  'update:layoutData': [value: unknown]
}>()

const generatedId = useId()
const localeIsRtl = useUi5LocaleDirection()
const localeLanguage = useUi5LocaleLanguage()
const emptyIndicatorText = computed(() => getUi5EmptyIndicatorText(localeLanguage.value))
const managedProperties: Ui5TextProperty[] = [
  'visible',
  'text',
  'textDirection',
  'wrapping',
  'wrappingType',
  'textAlign',
  'width',
  'maxLines',
  'renderWhitespace',
  'emptyIndicatorMode',
]
function normalizeManagedPropertyDefaults<T extends Ui5TextProps>(next: T): T {
  const normalized = { ...next }
  const defaults = ui5TextMetadata.getPropertyDefaults()
  for (const name of managedProperties) {
    const value = next[name]
    if (value == null)
      Object.assign(normalized, { [name]: defaults[name] })
  }
  return normalized
}
const values = reactive(normalizeManagedPropertyDefaults(props))
const root = ref<HTMLElement | null>(null)
const styleClasses = ref<string[]>([])
const inner = ref<HTMLElement | null>(null)
const layoutData = shallowRef<unknown>(toRaw(props.layoutData ?? null))
const tooltipValue = shallowRef<Ui5ElementTooltip>(props.tooltip ?? null)
const renderedText = ref(getText(true))
watch(() => ({ ...props }), (value, previous) => applyUi5PropChanges(value, previous, values, normalizeManagedPropertyDefaults(value)))
watch(() => props.layoutData, value => layoutData.value = toRaw(value ?? null))
watch(() => props.tooltip, value => tooltipValue.value = value ?? null)

async function hyphenateText(text: string) {
  const { hyphenateUi5Text } = await import('./utils/ui5Hyphenation')
  return hyphenateUi5Text(text)
}

watch(
  () => [values.text, values.wrapping, values.wrappingType] as const,
  async ([text, wrapping, wrappingType], _previous, onCleanup) => {
    let stale = false
    onCleanup(() => stale = true)

    const normalizedText = (text ?? '').replace(/\r\n|\n\r|\r/g, '\n')
    const nextText = wrapping && wrappingType === 'Hyphenated'
      ? await hyphenateText(normalizedText)
      : normalizedText

    if (!stale)
      renderedText.value = nextText
  },
  { immediate: true },
)

function hasMaxLines() {
  return values.wrapping && (values.maxLines ?? 0) > 1
}
function getText(normalize = false) {
  return normalize ? (values.text ?? '').replace(/\r\n|\n\r|\r/g, '\n') : values.text ?? ''
}
function getTextDomRef() {
  if (!values.visible)
    return null
  return hasMaxLines() ? inner.value : root.value
}
function getProperty(name: Ui5TextProperty) {
  return values[name] as string | number | boolean | null
}
let publicApi!: Ui5TextPublicApi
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
function setProperty(name: Ui5TextProperty, value: string | number | boolean | null) {
  const normalized = value ?? ui5TextMetadata.getPropertyDefaults()[name]
  Object.assign(values, { [name]: normalized })
  emit(`update:${name}` as never, normalized as never)
  return publicApi
}
function setLayoutData(value: unknown) {
  layoutData.value = value
  emit('update:layoutData', value)
  return publicApi
}
function setTooltip(value: Ui5ElementTooltip) {
  tooltipValue.value = value
  emit('update:tooltip', value)
  return publicApi
}
publicApi = {
  getId: () => values.id || `ui5-text-${generatedId}`,
  getDomRef: () => root.value,
  addStyleClass,
  removeStyleClass,
  hasStyleClass,
  toggleStyleClass,
  getTextDomRef,
  getVisible: () => values.visible,
  setVisible: value => setProperty('visible', value),
  getMetadata: () => ui5TextMetadata,
  isA: name => ui5TextMetadata.isA(name),
  toString: () => `Element sap.m.Text#${values.id || `ui5-text-${generatedId}`}`,
  getProperty,
  setProperty,
  getText,
  setText: value => setProperty('text', value),
  getTextDirection: () => values.textDirection,
  setTextDirection: value => setProperty('textDirection', value),
  getWrapping: () => values.wrapping,
  setWrapping: value => setProperty('wrapping', value),
  getWrappingType: () => values.wrappingType,
  setWrappingType: value => setProperty('wrappingType', value),
  getTextAlign: () => values.textAlign,
  setTextAlign: value => setProperty('textAlign', value),
  getWidth: () => values.width,
  setWidth: value => setProperty('width', value),
  getMaxLines: () => values.maxLines,
  setMaxLines: value => setProperty('maxLines', value),
  getRenderWhitespace: () => values.renderWhitespace,
  setRenderWhitespace: value => setProperty('renderWhitespace', value),
  getEmptyIndicatorMode: () => values.emptyIndicatorMode,
  setEmptyIndicatorMode: value => setProperty('emptyIndicatorMode', value),
  getTooltip: () => tooltipValue.value,
  setTooltip,
  getTooltip_AsString: () => getTooltipAsString(tooltipValue.value ?? null),
  getTooltip_Text: () => getTooltipText(tooltipValue.value ?? null),
  destroyTooltip: () => setTooltip(null),
  getLayoutData: () => layoutData.value,
  setLayoutData,
  destroyLayoutData: () => setLayoutData(null),
  getAggregation: name => name === 'tooltip' ? tooltipValue.value : name === 'layoutData' ? layoutData.value : null,
  setAggregation: (name, value) => {
    if (name === 'tooltip')
      return setTooltip(value as Ui5ElementTooltip)
    if (name === 'layoutData')
      return setLayoutData(value)
    throw new Error(`Aggregation "${name}" does not exist in sap.m.Text`)
  },
  destroyAggregation: (name) => {
    if (name === 'tooltip')
      return setTooltip(null)
    if (name === 'layoutData')
      return setLayoutData(null)
    throw new Error(`Aggregation "${name}" does not exist in sap.m.Text`)
  },
  hasMaxLines,
  getAccessibilityInfo: () => ({ description: getText() }),
  getTextsToBeHyphenated: () => ({ main: getText(true) }),
  getDomRefsForHyphenatedTexts: () => ({ main: getTextDomRef() }),
  getFormFormattedValue: getText,
  getFormValueProperty: () => 'text',
  getFormObservingProperties: () => ['text'],
  getFormRenderAsControl: () => true,
  hasLabelableHTMLElement: () => false,
  _getToolbarInteractive: () => false,
} as Ui5TextPublicApi

defineExpose(withUi5ControlBase(publicApi, ui5TextMetadata, { instance: getCurrentInstance() }))

const id = computed(() => values.id || `ui5-text-${generatedId}`)
const hasMaxLinesValue = computed(() => hasMaxLines())
const noWrap = computed(() => !values.wrapping || values.maxLines === 1)
const breakWord = computed(() => values.wrapping && !noWrap.value && values.wrappingType !== 'Hyphenated' && Boolean(values.text) && !/\s/.test(values.text!))
const textAlign = computed<CSSProperties['textAlign']>(() => {
  const directionIsRtl = values.textDirection === 'RTL' || (values.textDirection === 'Inherit' && localeIsRtl.value)

  switch (values.textAlign) {
    case 'Begin': return directionIsRtl ? 'right' : 'left'
    case 'End': return directionIsRtl ? 'left' : 'right'
    case 'Left': return directionIsRtl ? 'left' : undefined
    case 'Right': return directionIsRtl ? undefined : 'right'
    case 'Center': return 'center'
    default: return undefined
  }
})
const rootStyle = computed<CSSProperties>(() => ({
  ...(values.width ? { width: values.width } : {}),
  textAlign: textAlign.value,
}))
</script>

<template>
  <span
    v-if="!values.visible"
    :id="`sap-ui-invisible-${id}`"
    :data-sap-ui="`sap-ui-invisible-${id}`"
    aria-hidden="true"
    class="sapUiHiddenPlaceholder"
  />
  <span
    v-else
    v-bind="$attrs"
    :id="id"
    ref="root"
    class="sapMText sapUiSelectable"
    :class="[{
      sapMTextMaxLineWrapper: hasMaxLinesValue,
      sapMTextNoWrap: noWrap,
      sapMTextBreakWord: breakWord,
      sapMTextMaxWidth: !values.width,
      sapMTextRenderWhitespaceWrap: values.renderWhitespace && values.wrapping,
      sapMTextRenderWhitespace: values.renderWhitespace && !values.wrapping,
    }, styleClasses]"
    :dir="values.textDirection === 'Inherit' ? 'auto' : values.textDirection.toLowerCase()"
    :title="getTooltipAsString(tooltipValue ?? null) || undefined"
    :style="rootStyle"
  >
    <span v-if="hasMaxLinesValue" :id="`${id}-inner`" ref="inner" class="sapMTextMaxLine sapMTextLineClamp sapUiSelectable" :style="{ WebkitLineClamp: values.maxLines ?? undefined }">
      <template v-if="values.emptyIndicatorMode !== 'Off' && !values.text">
        <span class="sapMEmptyIndicator" :class="{ sapMEmptyIndicatorAuto: values.emptyIndicatorMode === 'Auto' }"><span aria-hidden="true">–</span><span class="sapUiPseudoInvisibleText">{{ emptyIndicatorText }}</span></span>
      </template>
      <template v-else>{{ renderedText }}</template>
    </span>
    <template v-else-if="values.emptyIndicatorMode !== 'Off' && !values.text">
      <span class="sapMEmptyIndicator" :class="{ sapMEmptyIndicatorAuto: values.emptyIndicatorMode === 'Auto' }"><span aria-hidden="true">–</span><span class="sapUiPseudoInvisibleText">{{ emptyIndicatorText }}</span></span>
    </template>
    <template v-else>{{ renderedText }}</template>
  </span>
</template>
