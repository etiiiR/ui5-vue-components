<script setup lang="ts">
import type { CSSProperties, PropType, VNodeChild } from 'vue'
import type { Ui5MessageStripCloseEvent, Ui5MessageStripCloseHandler, Ui5MessageStripProps, Ui5MessageStripPublicApi, Ui5MessageStripType } from './ui5MessageStrip'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, defineComponent, reactive, ref, shallowRef, useId, watch } from 'vue'
import { sanitizeMessageStripFormattedText } from './ui5FormattedText'
import { sapIconRegistry } from './ui5IconRegistry'
import { ui5MessageStripMetadata } from './ui5MessageStrip'
import { ui5StandaloneMessages } from './ui5StandaloneMessages'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5MessageStripProps>(), {
  id: undefined,
  text: '',
  type: 'Information',
  colorSet: 'Default',
  colorScheme: 1,
  customIcon: '',
  showIcon: false,
  showCloseButton: false,
  enableFormattedText: false,
  visible: true,
  link: null,
})
const emit = defineEmits<{
  'close': [event: Ui5MessageStripCloseEvent]
  'update:text': [value: string]
  'update:type': [value: Ui5MessageStripType]
  'update:colorSet': [value: Ui5MessageStripProps['colorSet']]
  'update:colorScheme': [value: number]
  'update:customIcon': [value: string]
  'update:showIcon': [value: boolean]
  'update:showCloseButton': [value: boolean]
  'update:enableFormattedText': [value: boolean]
  'update:visible': [value: boolean]
  'update:link': [value: VNodeChild | null]
}>()

const generatedId = useId()
const values = reactive({ ...props })
const root = ref<HTMLElement | null>(null)
const linkValue = shallowRef<VNodeChild | null>(props.link ?? null)
const closeListeners: { handler: Ui5MessageStripCloseHandler, listener?: unknown, data?: unknown }[] = []
const SlotContent = defineComponent({
  props: { render: { type: Function as PropType<() => VNodeChild>, required: true } },
  setup: props => () => props.render(),
})
watch(() => ({ ...props }), value => Object.assign(values, value))
watch(() => props.link, value => linkValue.value = value ?? null)
const controlId = computed(() => values.id || `ui5-message-strip-${generatedId}`)
const normalizedType = computed<Ui5MessageStripType>(() => values.type === 'Success' || values.type === 'Warning' || values.type === 'Error' ? values.type : 'Information')
const messages = useUi5Messages(ui5StandaloneMessages)
const iconName = computed(() => ({ Information: 'information', Success: 'sys-enter-2', Warning: 'alert', Error: 'error' })[normalizedType.value])
const icon = computed(() => values.customIcon.startsWith('sap-icon://') ? sapIconRegistry[values.customIcon.slice('sap-icon://'.length)] : undefined)
const formattedText = computed(() => sanitizeMessageStripFormattedText(values.text))
const selectedColorScheme = computed(() => values.colorScheme >= 1 && values.colorScheme <= 10 ? Math.trunc(values.colorScheme) : 1)
const paletteStyle = computed<CSSProperties | undefined>(() => {
  if (values.colorSet !== 'ColorSet1' && values.colorSet !== 'ColorSet2')
    return undefined
  const suffix = values.colorSet === 'ColorSet2' ? 'b' : ''
  return {
    backgroundColor: `var(--sapIndicationColor_${selectedColorScheme.value}${suffix}_Background)`,
    borderColor: `var(--sapIndicationColor_${selectedColorScheme.value}${suffix}_BorderColor)`,
    color: values.colorSet === 'ColorSet1' ? 'var(--sapContent_ContrastTextColor)' : 'var(--sapTextColor)',
  }
})
const localizedTypeText = computed(() => ({
  Information: messages.value.messageStripInfo,
  Success: messages.value.messageStripSuccess,
  Warning: messages.value.messageStripWarning,
  Error: messages.value.messageStripError,
}[normalizedType.value]))
const localizedCloseButtonText = computed(() => ({
  Information: messages.value.messageStripCloseInfo,
  Success: messages.value.messageStripCloseSuccess,
  Warning: messages.value.messageStripCloseWarning,
  Error: messages.value.messageStripCloseError,
}[normalizedType.value]))
const localizedCloseButtonTooltip = computed(() => messages.value.messageStripCloseTooltip)
const localizedRoleDescription = computed(() => messages.value.messageStripRole)
const classes = computed(() => [
  'sapMMsgStrip',
  values.colorSet === 'ColorSet1' || values.colorSet === 'ColorSet2' ? `sapMMsgStrip${values.colorSet}` : `sapMMsgStrip${normalizedType.value}`,
  (values.colorSet === 'ColorSet1' || values.colorSet === 'ColorSet2') && `sapMMsgStripColorScheme${selectedColorScheme.value}`,
])
let publicApi!: Ui5MessageStripPublicApi

function makeCloseEvent(): Ui5MessageStripCloseEvent {
  const parameters = Object.freeze({}) as Readonly<Record<string, never>>
  return { type: 'close', target: publicApi, parameters, getId: () => 'close', getSource: () => publicApi, getParameter: () => undefined, getParameters: () => parameters }
}
function setProperty(name: keyof Omit<Ui5MessageStripProps, 'id'>, value: unknown) {
  Object.assign(values, { [name]: value })
  emit(`update:${name}` as never, value as never)
  return publicApi
}
function finishClose() {
  setProperty('visible', false)
  const event = makeCloseEvent()
  for (const item of [...closeListeners])
    item.handler.call(item.listener || publicApi, event, item.data)
  emit('close', event)
}
function close() {
  const element = root.value
  const documentElement = typeof document !== 'undefined' ? document.documentElement : null
  const animationMode = documentElement?.getAttribute('data-sap-ui-animation-mode')
  const animationDisabled = animationMode === 'none' || animationMode === 'minimal' || documentElement?.getAttribute('data-sap-ui-animation') === 'off'
  const hasTransition = element && getComputedStyle(element).transitionDuration.split(',').some(duration => Number.parseFloat(duration) > 0)

  if (!element || animationDisabled || !hasTransition) {
    finishClose()
    return
  }

  const onTransitionEnd = () => {
    element.removeEventListener('transitionend', onTransitionEnd)
    element.removeEventListener('webkitTransitionEnd', onTransitionEnd)
    finishClose()
  }
  element.addEventListener('transitionend', onTransitionEnd)
  element.addEventListener('webkitTransitionEnd', onTransitionEnd)
  element.classList.add('sapMMsgStripClosing')
}
function attachClose(...args: [Ui5MessageStripCloseHandler, unknown?] | [unknown, Ui5MessageStripCloseHandler, unknown?]) {
  const [dataOrHandler, handlerOrListener, listener] = args
  closeListeners.push({
    handler: typeof dataOrHandler === 'function' ? dataOrHandler as Ui5MessageStripCloseHandler : handlerOrListener as Ui5MessageStripCloseHandler,
    listener: typeof dataOrHandler === 'function' ? handlerOrListener : listener,
    data: typeof dataOrHandler === 'function' ? undefined : dataOrHandler,
  })
  return publicApi
}
function detachClose(handler: Ui5MessageStripCloseHandler, listener?: unknown) {
  const index = closeListeners.findIndex(item => item.handler === handler && item.listener === listener)
  if (index >= 0)
    closeListeners.splice(index, 1)
  return publicApi
}
function getProperty(name: keyof Ui5MessageStripProps) {
  switch (name) {
    case 'id': return controlId.value
    case 'text': return values.text
    case 'type': return values.type
    case 'colorSet': return values.colorSet
    case 'colorScheme': return values.colorScheme
    case 'customIcon': return values.customIcon
    case 'showIcon': return values.showIcon
    case 'showCloseButton': return values.showCloseButton
    case 'enableFormattedText': return values.enableFormattedText
    case 'visible': return values.visible
    case 'link': return linkValue.value
  }
}
function setLink(value: VNodeChild | null) {
  linkValue.value = value
  emit('update:link', value)
  return publicApi
}

publicApi = {
  getId: () => controlId.value,
  getDomRef: () => root.value,
  getMetadata: () => ui5MessageStripMetadata,
  isA: name => ui5MessageStripMetadata.isA(name),
  toString: () => `Element sap.m.MessageStrip#${controlId.value}`,
  getText: () => values.text,
  setText: value => setProperty('text', value),
  getType: () => normalizedType.value,
  setType: value => setProperty('type', value),
  getColorSet: () => values.colorSet,
  setColorSet: value => setProperty('colorSet', value),
  getColorScheme: () => values.colorScheme,
  setColorScheme: value => setProperty('colorScheme', value),
  getCustomIcon: () => values.customIcon,
  setCustomIcon: value => setProperty('customIcon', value),
  getShowIcon: () => values.showIcon,
  setShowIcon: value => setProperty('showIcon', value),
  getShowCloseButton: () => values.showCloseButton,
  setShowCloseButton: value => setProperty('showCloseButton', value),
  getEnableFormattedText: () => values.enableFormattedText,
  setEnableFormattedText: value => setProperty('enableFormattedText', value),
  getVisible: () => values.visible,
  setVisible: value => setProperty('visible', value),
  getLink: () => linkValue.value,
  setLink,
  destroyLink: () => setLink(null),
  getProperty,
  setProperty,
  getAccessibilityInfo: () => ({ description: `${localizedTypeText.value} ${values.text}${values.showCloseButton ? ` ${messages.value.messageStripClosable}` : ''}`.trim() }),
  close,
  attachClose,
  detachClose,
} as Ui5MessageStripPublicApi
defineExpose(publicApi)
</script>

<template>
  <div
    v-if="values.visible"
    v-bind="$attrs"
    :id="controlId"
    ref="root"
    :class="classes"
    :style="paletteStyle"
    :data-sap-ui-ms-closable="values.showCloseButton"
    role="note"
    :aria-roledescription="localizedRoleDescription"
    :aria-labelledby="`${controlId}-info ${controlId}-text`"
  >
    <span :id="`${controlId}-info`" class="sapUiPseudoInvisibleText">{{ localizedTypeText }}{{ values.showCloseButton ? ` ${messages.messageStripClosable}` : '' }}</span>
    <div v-if="values.showIcon" class="sapMMsgStripIcon">
      <img v-if="values.customIcon && !values.customIcon.startsWith('sap-icon://')" :src="values.customIcon" alt="" aria-hidden="true">
      <span v-else class="sapUiIcon sapMIcon" aria-hidden="true" style="font-family: 'SAP-icons'" :data-sap-ui-icon-content="(icon ?? sapIconRegistry[iconName])?.content" />
    </div>
    <div :id="`${controlId}-text`" class="sapMMsgStripMessage">
      <span v-if="values.enableFormattedText" class="sapMFT" v-html="formattedText" />
      <span v-else class="sapMText">{{ values.text }}</span>
      <slot name="link">
        <SlotContent v-if="linkValue != null" :render="() => linkValue" />
      </slot>
    </div>
    <button v-if="values.showCloseButton" type="button" class="sapMBtnBase sapMBtn sapMMsgStripCloseButton sapUiSizeCompact" :aria-label="localizedCloseButtonText" :title="localizedCloseButtonTooltip" @click="close">
      <span class="sapMBtnInner sapMBtnHoverable sapMFocusable sapMBtnIconFirst sapMBtnTransparent"><span class="sapMBtnIcon sapUiIcon sapMIcon" aria-hidden="true" style="font-family: 'SAP-icons'" :data-sap-ui-icon-content="sapIconRegistry.decline.content" /><span class="sapUiInvisibleText">{{ localizedCloseButtonText }}</span></span>
    </button>
  </div>
</template>

<style scoped>
.sapMMsgStrip {
  position: relative;
  box-sizing: border-box;
  min-height: 2rem;
  padding: 0.4375rem 1rem;
  border: var(--sapMessage_BorderWidth, 1px) solid;
  border-radius: var(--sapPopover_BorderCornerRadius, 0.25rem);
  font-family: var(--sapFontFamily);
  font-size: var(--sapFontSize);
  font-weight: normal;
  transition: opacity 0.2s;
}
.sapMMsgStripClosing {
  opacity: 0;
}
.sapMMsgStrip[data-sap-ui-ms-closable='true'] > .sapMMsgStripMessage {
  margin-right: 1.25rem;
}
.sapMMsgStripIcon {
  position: absolute;
  top: 0.4375rem;
  left: 0;
  width: 2.5rem;
  font-size: 1rem;
  text-align: center;
}
.sapMMsgStripIcon + .sapMMsgStripMessage {
  margin-left: 1.5rem;
}
.sapMMsgStripIcon img {
  max-width: 1rem;
  max-height: 1rem;
}
.sapMMsgStripMessage {
  max-height: 10rem;
  overflow: auto;
}
.sapMMsgStripMessage > .sapMText,
.sapMMsgStripMessage :slotted(.sapMLnk) {
  display: inline;
}
.sapMMsgStripMessage > .sapMText {
  line-height: 1.2;
}
.sapMMsgStripCloseButton {
  position: absolute;
  top: -0.4375rem;
  right: 0.125rem;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--sapButton_TextColor);
  cursor: pointer;
  width: 2rem;
  height: 2.75rem;
}
.sapMMsgStripCloseButton .sapMBtnInner {
  display: flex;
  width: 100%;
  height: 1.625rem;
  align-items: center;
  justify-content: center;
  background: var(--sapWarningBackground);
  border: 1px solid var(--sapWarningBackground);
}
.sapMMsgStripCloseButton .sapMBtnIcon {
  font-size: 1rem;
}
.sapMMsgStripInformation .sapMMsgStripCloseButton .sapMBtnInner {
  background: var(--sapInformationBackground);
  border-color: var(--sapInformationBackground);
}
.sapMMsgStripSuccess .sapMMsgStripCloseButton .sapMBtnInner {
  background: var(--sapSuccessBackground);
  border-color: var(--sapSuccessBackground);
}
.sapMMsgStripError .sapMMsgStripCloseButton .sapMBtnInner {
  background: var(--sapErrorBackground);
  border-color: var(--sapErrorBackground);
}
.sapUiSizeCompact .sapMMsgStripCloseButton {
  top: -0.0625rem;
  height: 2rem;
}
.sapMMsgStripCloseButton:focus-visible {
  outline: 2px solid var(--sapContent_FocusColor);
  outline-offset: 1px;
}
.sapMMsgStripInformation {
  background: var(--sapInformationBackground);
  border-color: var(--sapMessage_InformationBorderColor);
  color: var(--sapTextColor);
}
.sapMMsgStripSuccess {
  background: var(--sapSuccessBackground);
  border-color: var(--sapMessage_SuccessBorderColor);
  color: var(--sapTextColor);
}
.sapMMsgStripWarning {
  background: var(--sapWarningBackground);
  border-color: var(--sapMessage_WarningBorderColor);
  color: var(--sapTextColor);
}
.sapMMsgStripError {
  background: var(--sapErrorBackground);
  border-color: var(--sapMessage_ErrorBorderColor);
  color: var(--sapTextColor);
}
.sapMMsgStripInformation .sapMMsgStripIcon {
  color: var(--sapInformativeElementColor);
}
.sapMMsgStripSuccess .sapMMsgStripIcon {
  color: var(--sapPositiveElementColor);
}
.sapMMsgStripWarning .sapMMsgStripIcon {
  color: var(--sapCriticalElementColor);
}
.sapMMsgStripError .sapMMsgStripIcon {
  color: var(--sapNegativeElementColor);
}
.sapMMsgStripColorSet1 .sapMMsgStripIcon,
.sapMMsgStripColorSet1 .sapMBtnIcon {
  color: var(--sapContent_ContrastIconColor);
}
.sapMMsgStripColorSet2 .sapMMsgStripIcon,
.sapMMsgStripColorSet2 .sapMBtnIcon {
  color: var(--sapContent_IconColor);
}
.sapMMsgStripColorSet1 .sapMBtnInner,
.sapMMsgStripColorSet2 .sapMBtnInner {
  background: transparent;
  border-color: transparent;
}
.sapMMsgStripColorSet1 .sapMText,
.sapMMsgStripColorSet1 .sapMFT {
  color: var(--sapContent_ContrastTextColor);
  text-shadow: var(--sapContent_ContrastTextShadow);
}
.sapMMsgStripColorSet2 .sapMLnk {
  color: var(--sapLink_SubtleColor);
  text-decoration: underline;
}
</style>
