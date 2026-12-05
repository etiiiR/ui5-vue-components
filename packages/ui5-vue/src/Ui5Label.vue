<script setup lang="ts">
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5LabelAccessibilityInfo, Ui5LabelOverflowToolbarConfig, Ui5LabelOverflowToolbarControlContext, Ui5LabelProperty, Ui5LabelProps, Ui5LabelPublicApi } from './ui5Label'
import { getUi5LabelColon, useUi5LocaleDirection, useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, getCurrentInstance, onBeforeUnmount, reactive, ref, shallowRef, toRaw, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import { ui5LabelMetadata } from './ui5LabelMetadata'
import { removeUi5LabelRequiredAssociation, setUi5LabelRequiredAssociation } from './ui5LabelRequiredRegistry'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5LabelProps>(), {
  id: undefined,
  visible: true,
  text: null,
  design: 'Standard',
  textAlign: 'Begin',
  textDirection: 'Inherit',
  width: '',
  required: false,
  displayOnly: false,
  wrapping: false,
  wrappingType: 'Normal',
  vAlign: 'Inherit',
  showColon: false,
  highlightAccKeysRef: false,
  labelFor: null,
  tooltip: null,
})
const emit = defineEmits<{
  'update:text': [value: string | null]
  'update:visible': [value: boolean]
  'update:design': [value: Ui5LabelProps['design']]
  'update:textAlign': [value: Ui5LabelProps['textAlign']]
  'update:textDirection': [value: Ui5LabelProps['textDirection']]
  'update:width': [value: string | null]
  'update:required': [value: boolean]
  'update:displayOnly': [value: boolean]
  'update:wrapping': [value: boolean]
  'update:wrappingType': [value: Ui5LabelProps['wrappingType']]
  'update:vAlign': [value: Ui5LabelProps['vAlign']]
  'update:showColon': [value: boolean]
  'update:highlightAccKeysRef': [value: boolean]
  'update:tooltip': [value: Ui5ElementTooltip]
  'update:labelFor': [value: Ui5LabelProps['labelFor']]
  'update:layoutData': [value: unknown]
}>()

const generatedId = useId()
const localeIsRtl = useUi5LocaleDirection()
const localeLanguage = useUi5LocaleLanguage()
const labelColon = computed(() => getUi5LabelColon(localeLanguage.value))
const values = reactive({ ...props })
const root = ref<HTMLElement | null>(null)
const styleClasses = ref<string[]>([])
const bdi = ref<HTMLElement | null>(null)
const renderedText = ref(props.text ?? '')
const columnHeaderContext = ref(false)
const layoutData = shallowRef<unknown>(toRaw(props.layoutData ?? null))
const tooltipValue = shallowRef<Ui5ElementTooltip>(props.tooltip ?? null)
const labelId = computed(() => values.id || `ui5-label-${generatedId}`)
function associationId() {
  if (typeof values.labelFor === 'string')
    return values.labelFor
  return values.labelFor?.getId()
}
const labelForRendering = computed(() => {
  const id = associationId()
  const target = values.labelFor
  if (target && typeof target !== 'string' && target.hasLabelableHTMLElement?.() === false)
    return undefined
  return id
})
const nativeForId = computed(() => {
  const target = values.labelFor
  if (target && typeof target !== 'string')
    return target.getIdForLabel?.() || target.getId()
  return labelForRendering.value
})
const rootTag = computed(() => labelForRendering.value ? 'label' : 'span')
const actualTextAlign = computed(() => {
  const rtl = values.textDirection === 'RTL' || (values.textDirection === 'Inherit' && localeIsRtl.value)
  switch (values.textAlign) {
    case 'Begin': return rtl ? 'right' : 'left'
    case 'Center': return 'center'
    case 'End': return rtl ? 'left' : 'right'
    case 'Left': return rtl ? 'left' : undefined
    case 'Right': return !rtl || values.textDirection === 'LTR' ? 'right' : undefined
    default: return undefined
  }
})
const rootStyle = computed(() => ({
  ...(values.width ? { width: values.width } : {}),
  ...(values.design === 'Bold' ? { fontWeight: 'bold' } : {}),
  ...(actualTextAlign.value ? { textAlign: actualTextAlign.value } : {}),
  ...(values.vAlign !== 'Inherit' ? { verticalAlign: values.vAlign.toLowerCase() } : {}),
}))
const justifyContent = computed(() => ({
  Begin: 'flex-start',
  Center: 'center',
  End: 'flex-end',
  Left: 'left',
  Right: 'right',
}[values.textAlign]))

watch(() => ({ ...props }), value => Object.assign(values, value))
let registeredLabelId: string | undefined
watch(
  () => [labelId.value, associationId() ?? null, values.required] as const,
  ([id, targetId, required]) => {
    if (registeredLabelId && registeredLabelId !== id)
      removeUi5LabelRequiredAssociation(registeredLabelId)
    registeredLabelId = id
    if (typeof window !== 'undefined')
      setUi5LabelRequiredAssociation(id, targetId, required)
  },
  { immediate: true },
)
onBeforeUnmount(() => {
  if (registeredLabelId)
    removeUi5LabelRequiredAssociation(registeredLabelId)
})
watch(() => props.layoutData, value => layoutData.value = toRaw(value ?? null))
watch(() => props.tooltip, value => tooltipValue.value = value ?? null)
async function hyphenateLabelText(text: string) {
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
      ? await hyphenateLabelText(normalizedText)
      : normalizedText
    if (!stale)
      renderedText.value = nextText
  },
  { immediate: true },
)
watch(
  () => {
    const target = values.labelFor
    if (!target || typeof target === 'string' || !target.isA?.('sap.m.Input'))
      return [target, values.text, false, false] as const
    return [target, values.text, true, Boolean(target.getProperty?.('highlightAccKeysRef'))] as const
  },
  ([target, text, isInput, highlightAccKeysRef]) => {
    if (target && typeof target !== 'string' && isInput && highlightAccKeysRef && text)
      target.setProperty?.('accesskey', text[0]!.toLowerCase())
  },
  { immediate: true },
)

function getProperty(name: Ui5LabelProperty): string | boolean | null {
  const value = values[name] as string | boolean | null | undefined
  if (value !== undefined)
    return value
  return name === 'text' ? null : ''
}
let publicApi!: Ui5LabelPublicApi
function setProperty(name: Ui5LabelProperty, value: string | boolean | null) {
  Object.assign(values, { [name]: value })
  emit(`update:${name}` as never, value as never)
  return publicApi
}
function setLabelFor(value: Ui5LabelProps['labelFor']) {
  values.labelFor = value ?? null
  emit('update:labelFor', value ?? null)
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
function isRequired() {
  if (values.required)
    return true
  const target = values.labelFor
  return Boolean(target && typeof target !== 'string' && target.getRequired?.())
}
function getAccessibilityInfo(): Ui5LabelAccessibilityInfo {
  return { description: values.text, required: columnHeaderContext.value ? false : isRequired() }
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
function getOverflowToolbarConfig(): Ui5LabelOverflowToolbarConfig {
  function getOwnGroup(control: Ui5LabelOverflowToolbarControlContext | Ui5LabelProps['labelFor']) {
    if (!control || typeof control === 'string' || !('getLayoutData' in control))
      return undefined
    const data = control.getLayoutData?.()
    if (!data || typeof data !== 'object')
      return undefined
    const layout = data as { isA?: (name: string) => boolean, getGroup?: () => string }
    return typeof layout.isA === 'function' && layout.isA('sap.m.OverflowToolbarLayoutData') && typeof layout.getGroup === 'function'
      ? layout.getGroup()
      : undefined
  }

  return {
    canOverflow: true,
    propsUnrelatedToSize: ['design', 'required', 'displayOnly'],
    onBeforeEnterOverflow: (label) => {
      const toolbar = label.getParent?.()
      const labeledControl = values.labelFor && typeof values.labelFor !== 'string' ? toRaw(values.labelFor) : null
      if (!toolbar?.isA('sap.m.OverflowToolbar') || !labeledControl || toolbar.indexOfContent(labeledControl) < 0)
        return

      const labelGroup = getOwnGroup(label)
      const labeledControlGroup = getOwnGroup(labeledControl)
      label.getDomRef()?.classList.toggle('sapMLabelMediumMarginTop', Boolean(labelGroup && labelGroup === labeledControlGroup))
    },
    onAfterExitOverflow: label => label.getDomRef()?.classList.remove('sapMLabelMediumMarginTop'),
  }
}
publicApi = {
  getId: () => labelId.value,
  getDomRef: () => root.value,
  addStyleClass,
  removeStyleClass,
  hasStyleClass,
  toggleStyleClass,
  getVisible: () => values.visible,
  setVisible: value => setProperty('visible', value),
  getLayoutData: () => layoutData.value,
  setLayoutData,
  destroyLayoutData: () => setLayoutData(null),
  getAggregation: name => name === 'layoutData' ? layoutData.value : name === 'tooltip' ? tooltipValue.value : null,
  setAggregation: (name, value) => {
    if (name === 'layoutData')
      return setLayoutData(value)
    if (name === 'tooltip')
      return setTooltip(value as Ui5ElementTooltip)
    throw new Error(`Aggregation "${name}" does not exist in sap.m.Label`)
  },
  getMetadata: () => ui5LabelMetadata as Ui5ManagedObjectMetadata,
  isA: name => ui5LabelMetadata.isA(name),
  toString: () => `Element sap.m.Label#${labelId.value}`,
  getProperty,
  setProperty,
  getDesign: () => values.design,
  setDesign: value => setProperty('design', value),
  getText: () => values.text,
  setText: value => setProperty('text', value),
  getTextAlign: () => values.textAlign,
  setTextAlign: value => setProperty('textAlign', value),
  getTextDirection: () => values.textDirection,
  setTextDirection: value => setProperty('textDirection', value),
  getWidth: () => values.width ?? '',
  setWidth: value => setProperty('width', value),
  getRequired: () => values.required,
  setRequired: value => setProperty('required', value),
  isRequired,
  getDisplayOnly: () => values.displayOnly,
  setDisplayOnly: value => setProperty('displayOnly', value),
  isDisplayOnly: () => values.displayOnly,
  getWrapping: () => values.wrapping,
  setWrapping: value => setProperty('wrapping', value),
  isWrapping: () => values.wrapping,
  getWrappingType: () => values.wrappingType,
  setWrappingType: value => setProperty('wrappingType', value),
  getVAlign: () => values.vAlign,
  setVAlign: value => setProperty('vAlign', value),
  getShowColon: () => values.showColon,
  setShowColon: value => setProperty('showColon', value),
  getHighlightAccKeysRef: () => values.highlightAccKeysRef,
  setHighlightAccKeysRef: value => setProperty('highlightAccKeysRef', value),
  getTooltip: () => tooltipValue.value,
  setTooltip,
  getTooltip_AsString: () => getTooltipAsString(tooltipValue.value ?? null),
  getTooltip_Text: () => getTooltipText(tooltipValue.value ?? null),
  destroyTooltip: () => setTooltip(null),
  getLabelFor: () => associationId() ?? null,
  setLabelFor,
  getLabelForRendering: () => labelForRendering.value ?? null,
  getAccessibilityInfo,
  getOverflowToolbarConfig,
  getTextsToBeHyphenated: () => ({ main: values.text }),
  getDomRefsForHyphenatedTexts: () => ({ main: bdi.value }),
  setIsInColumnHeaderContext: (value) => {
    columnHeaderContext.value = value
  },
  hasLabelableHTMLElement: () => false,
  _getToolbarInteractive: () => false,
} as Ui5LabelPublicApi

defineExpose(withUi5ControlBase(publicApi, ui5LabelMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <span
    v-if="!values.visible"
    :id="`sap-ui-invisible-${labelId}`"
    :data-sap-ui="`sap-ui-invisible-${labelId}`"
    aria-hidden="true"
    class="sapUiHiddenPlaceholder"
  />
  <component
    :is="rootTag"
    v-else
    :id="labelId"
    ref="root"
    class="sapMLabel"
    :class="[{
      sapMLabelMaxWidth: !values.width,
      sapMLabelWrapped: values.wrapping,
      sapUiHyphenation: values.wrapping && values.wrappingType === 'Hyphenated',
      sapMLabelRequired: isRequired(),
      sapMLabelShowColon: values.showColon,
      sapMLabelDisplayOnly: values.displayOnly,
      sapMLabelNoText: !(values.text ?? $slots.default),
    }, styleClasses]"
    :for="labelForRendering ? nativeForId : undefined"
    :dir="values.textDirection === 'Inherit' ? undefined : values.textDirection.toLowerCase()"
    :title="getTooltipAsString(tooltipValue ?? null) || undefined"
    :style="rootStyle"
    v-bind="$attrs"
  >
    <div class="sapMLabelInner" :style="{ justifyContent }">
      <span :id="`${labelId}-text`" class="sapMLabelTextWrapper" :class="{ sapUiAccKeysHighlighDom: values.highlightAccKeysRef }">
        <bdi :id="`${labelId}-bdi`" ref="bdi" class="sapUiSelectable" :dir="values.textDirection === 'Inherit' ? undefined : values.textDirection.toLowerCase()">
          <slot>{{ renderedText }}</slot>
        </bdi>
      </span>
      <span class="sapMLabelColonAndRequired" :data-colon="labelColon" :aria-hidden="labelForRendering || columnHeaderContext ? 'true' : undefined" />
    </div>
  </component>
</template>

<style>
.sapMLabel {
  display: inline-block;
  box-sizing: border-box;
  overflow: hidden;
  color: var(--sapContent_LabelColor, #1d2d3e);
  font-family: var(--sapFontFamily, '72', Arial, sans-serif);
  font-size: var(--sapFontSize, 0.875rem);
  font-weight: normal;
  white-space: nowrap;
  cursor: text;
}

.sapMLabelMaxWidth {
  max-width: 100%;
}

.sapMLabelInner {
  display: inline-flex;
  width: 100%;
}

.sapMLabel.sapMLabelWrapped {
  white-space: pre-line;
  word-wrap: break-word;
}

.sapMLabel.sapMLabelWrapped .sapMLabelInner {
  display: contents;
}

.sapMLabel .sapMLabelTextWrapper {
  overflow: hidden;
  text-overflow: ellipsis;
}

.sapMLabel.sapMLabelWrapped .sapMLabelTextWrapper {
  white-space: inherit;
}

.sapMLabelRequired .sapMLabelColonAndRequired::after {
  margin-inline-start: 0.125rem;
  color: var(--sapField_RequiredColor, #bb0000);
  font-size: var(--sapFontLargeSize, 1rem);
  font-weight: bold;
  vertical-align: middle;
  line-height: 0;
  content: '*';
}

.sapMLabelShowColon .sapMLabelColonAndRequired::before {
  content: attr(data-colon);
}
</style>
