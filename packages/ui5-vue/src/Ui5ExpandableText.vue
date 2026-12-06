<script setup lang="ts">
import type { CSSProperties, PropType } from 'vue'
import type { Ui5ExpandableTextOverflowMode, Ui5ExpandableTextProperty, Ui5ExpandableTextProps, Ui5ExpandableTextPublicApi } from './ui5ExpandableText'
import { getUi5EmptyIndicatorText, getUi5ExpandableTextMessages, useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, getCurrentInstance, reactive, ref, useId } from 'vue'
import { syncUi5PropChanges } from './internal/useUi5PropState'
import { withUi5ControlBase } from './ui5ControlBase'
import { ui5ExpandableTextMetadata } from './ui5ExpandableTextMetadata'
import Ui5Link from './Ui5Link.vue'
import Ui5ResponsivePopover from './Ui5ResponsivePopover.vue'
import Ui5Text from './Ui5Text.vue'

defineOptions({ inheritAttrs: false })

const props = defineProps({
  id: { type: String, default: undefined },
  visible: { type: Boolean, default: true },
  text: { type: String, default: '' },
  textDirection: { type: String as PropType<Ui5ExpandableTextProps['textDirection']>, default: 'Inherit' },
  wrappingType: { type: String as PropType<Ui5ExpandableTextProps['wrappingType']>, default: 'Normal' },
  textAlign: { type: String as PropType<Ui5ExpandableTextProps['textAlign']>, default: 'Begin' },
  renderWhitespace: { type: Boolean, default: false },
  overflowMode: { type: String as PropType<Ui5ExpandableTextOverflowMode>, default: 'InPlace' },
  maxCharacters: { type: Number, default: 100 },
  expanded: { type: Boolean, default: false },
  emptyIndicatorMode: { type: String as PropType<Ui5ExpandableTextProps['emptyIndicatorMode']>, default: 'Off' },
  tooltip: { type: String, default: null },
})

const emit = defineEmits<{
  'update:visible': [value: boolean]
  'update:text': [value: string]
  'update:textDirection': [value: Ui5ExpandableTextProps['textDirection']]
  'update:wrappingType': [value: Ui5ExpandableTextProps['wrappingType']]
  'update:textAlign': [value: Ui5ExpandableTextProps['textAlign']]
  'update:renderWhitespace': [value: boolean]
  'update:overflowMode': [value: Ui5ExpandableTextOverflowMode]
  'update:maxCharacters': [value: number]
  'update:expanded': [value: boolean]
  'update:emptyIndicatorMode': [value: Ui5ExpandableTextProps['emptyIndicatorMode']]
  'update:tooltip': [value: string | null]
}>()

const values = reactive<Required<Omit<Ui5ExpandableTextProps, 'id' | 'tooltip'>> & { id?: string, tooltip: string | null }>({
  id: props.id,
  visible: props.visible,
  text: props.text,
  textDirection: props.textDirection,
  wrappingType: props.wrappingType,
  textAlign: props.textAlign,
  renderWhitespace: props.renderWhitespace,
  overflowMode: props.overflowMode,
  maxCharacters: props.maxCharacters,
  expanded: props.expanded,
  emptyIndicatorMode: props.emptyIndicatorMode,
  tooltip: props.tooltip,
})
const generatedId = useId()
const language = useUi5LocaleLanguage()
const root = ref<HTMLDivElement | null>(null)
const textElement = ref<HTMLSpanElement | null>(null)
const popoverOpen = ref(false)
const popoverCreated = ref(false)
const controlId = computed(() => values.id || `ui5-expandable-text-${generatedId}`)
syncUi5PropChanges(props, values)

const reducedText = computed(() => values.renderWhitespace ? values.text : values.text.replace(/ {2,}/g, ' ').replace(/\t{2,}/g, ' '))
const textForDisplay = computed(() => values.text.replace(/\r\n|\n\r|\r/g, '\n'))
const messages = computed(() => getUi5ExpandableTextMessages(language.value))
const expandable = computed(() => reducedText.value.length > Math.max(0, values.maxCharacters) + messages.value.showMore.length)
const displayedText = computed(() => {
  if (values.expanded || !expandable.value)
    return textForDisplay.value
  return reducedText.value.substring(0, Math.max(0, values.maxCharacters))
})
const breakWord = computed(() => values.wrappingType !== 'Hyphenated' && Boolean(displayedText.value) && !/\s/.test(displayedText.value))
const direction = computed(() => values.textDirection === 'Inherit' ? 'auto' : values.textDirection.toLowerCase())
const align = computed<CSSProperties['textAlign']>(() => {
  if (values.textAlign === 'Begin')
    return values.textDirection === 'RTL' ? 'right' : 'left'
  if (values.textAlign === 'End')
    return values.textDirection === 'RTL' ? 'left' : 'right'
  return values.textAlign.toLowerCase() as CSSProperties['textAlign']
})
const linkText = computed(() => popoverOpen.value || values.expanded ? messages.value.showLess : messages.value.showMore)
// ExpandableText#_updateAriaLabelledByText
const ariaLabelledByText = computed(() => {
  if (values.overflowMode !== 'Popover')
    return ''
  return popoverOpen.value || values.expanded ? messages.value.showLessPopover : messages.value.showMorePopover
})

function getText(normalize = false) {
  return normalize ? values.text.replace(/\r\n|\n\r|\r/g, '\n') : values.text
}
function getProperty(name: Ui5ExpandableTextProperty) {
  return values[name] as string | number | boolean | null
}
let publicApi!: Ui5ExpandableTextPublicApi
function setProperty(name: Ui5ExpandableTextProperty, value: string | number | boolean | null) {
  Object.assign(values, { [name]: value })
  emit(`update:${name}` as never, value as never)
  if (name === 'overflowMode')
    popoverOpen.value = false
  return publicApi
}
function onToggle() {
  if (values.overflowMode === 'Popover') {
    popoverCreated.value = true
    popoverOpen.value = !popoverOpen.value
    return
  }
  setProperty('expanded', !values.expanded)
}

function onPopoverOpenChange(open: boolean) {
  popoverOpen.value = open
}
function onPopoverBeforeClose() {
  popoverOpen.value = false
}

publicApi = {
  getId: () => controlId.value,
  getDomRef: () => root.value,
  getTextDomRef: () => values.visible ? textElement.value : null,
  getVisible: () => values.visible,
  setVisible: value => setProperty('visible', value),
  getMetadata: () => ui5ExpandableTextMetadata,
  isA: name => ui5ExpandableTextMetadata.isA(name),
  toString: () => `Element sap.m.ExpandableText#${controlId.value}`,
  getProperty,
  setProperty,
  getText,
  setText: value => setProperty('text', value),
  getTextDirection: () => values.textDirection,
  setTextDirection: value => setProperty('textDirection', value),
  getWrappingType: () => values.wrappingType,
  setWrappingType: value => setProperty('wrappingType', value),
  getTextAlign: () => values.textAlign,
  setTextAlign: value => setProperty('textAlign', value),
  getRenderWhitespace: () => values.renderWhitespace,
  setRenderWhitespace: value => setProperty('renderWhitespace', value),
  getOverflowMode: () => values.overflowMode,
  setOverflowMode: value => setProperty('overflowMode', value),
  getMaxCharacters: () => values.maxCharacters,
  setMaxCharacters: value => setProperty('maxCharacters', value),
  getExpanded: () => values.expanded,
  setExpanded: value => setProperty('expanded', value),
  getEmptyIndicatorMode: () => values.emptyIndicatorMode,
  setEmptyIndicatorMode: value => setProperty('emptyIndicatorMode', value),
  getTooltip: () => values.tooltip,
  setTooltip: value => setProperty('tooltip', value),
  isExpandable: () => expandable.value,
  getDisplayedText: () => displayedText.value,
  getAccessibilityInfo: () => ({ description: values.text }),
  hasLabelableHTMLElement: () => false,
}
defineExpose(withUi5ControlBase(publicApi, ui5ExpandableTextMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <span
    v-if="!values.visible"
    :id="`sap-ui-invisible-${controlId}`"
    :data-sap-ui="`sap-ui-invisible-${controlId}`"
    aria-hidden="true"
    class="sapUiHiddenPlaceholder"
  />
  <div
    v-else
    v-bind="$attrs"
    :id="controlId"
    ref="root"
    class="sapMExText"
    :class="{ sapMExTextBreakWord: breakWord, sapMExTextRenderWhitespaceWrap: values.renderWhitespace, sapUiHyphenation: values.wrappingType === 'Hyphenated' }"
    :dir="direction"
    :title="values.tooltip || undefined"
    :style="{ textAlign: align }"
  >
    <span :id="`${controlId}-string`" ref="textElement" class="sapMExTextString sapUiSelectable">
      <template v-if="values.emptyIndicatorMode !== 'Off' && !values.text">
        <span class="sapMEmptyIndicator" :class="{ sapMEmptyIndicatorAuto: values.emptyIndicatorMode === 'Auto' }"><span aria-hidden="true">–</span><span class="sapUiPseudoInvisibleText">{{ getUi5EmptyIndicatorText(language) }}</span></span>
      </template>
      <template v-else>{{ displayedText }}</template>
    </span>
    <template v-if="expandable">
      <span class="sapMExTextEllipsis">{{ values.expanded ? ' ' : '... ' }}</span>
      <Ui5Link
        :id="`${controlId}-showMoreLink`"
        :text="linkText"
        accessible-role="Button"
        :aria-has-popup="values.overflowMode === 'Popover' ? 'Dialog' : 'None'"
        :aria-labelled-by="[`${controlId}-ariaLabelledBy`]"
        :aria-expanded="values.overflowMode === 'InPlace' ? String(values.expanded) : undefined"
        :aria-controls="values.overflowMode === 'InPlace' ? `${controlId}-string` : undefined"
        @press="onToggle"
      />
    </template>
    <span :id="`${controlId}-ariaLabelledBy`" class="sapUiInvisibleText" aria-hidden="true">{{ ariaLabelledByText }}</span>
    <Ui5ResponsivePopover
      v-if="popoverCreated"
      :id="`${controlId}-popover`"
      :open="popoverOpen"
      :open-by="`${controlId}-showMoreLink`"
      :show-header="false"
      placement="HorizontalPreferredRight"
      :aria-labelled-by="[`${controlId}-popoverText`]"
      @update:open="onPopoverOpenChange"
      @before-close="onPopoverBeforeClose"
    >
      <Ui5Text
        :id="`${controlId}-popoverText`"
        class="sapUiSmallMargin sapMExTextPopover"
        :text="values.text"
        :text-direction="values.textDirection"
        :wrapping-type="values.wrappingType"
        :text-align="values.textAlign"
        :render-whitespace="values.renderWhitespace"
      />
    </Ui5ResponsivePopover>
  </div>
</template>
