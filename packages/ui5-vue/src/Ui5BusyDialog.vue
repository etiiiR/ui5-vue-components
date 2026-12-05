<script setup lang="ts">
import type { Ui5BusyDialogAssociationValue, Ui5BusyDialogCloseEvent, Ui5BusyDialogProps, Ui5BusyDialogPublicApi, Ui5BusyDialogTitleAlignment } from './ui5BusyDialog'
import { computed, getCurrentInstance, h, ref, useId, watch } from 'vue'
import { getUi5BusyDialogMessage } from './ui5BusyDialogMessages'
import { ui5BusyDialogMetadata } from './ui5BusyDialogMetadata'
import Ui5BusyIndicator from './Ui5BusyIndicator.vue'
import Ui5Button from './Ui5Button.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import Ui5Dialog from './Ui5Dialog.vue'
import Ui5Label from './Ui5Label.vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5BusyDialogProps>(), {
  id: undefined,
  visible: true,
  text: '',
  title: '',
  customIcon: '',
  customIconRotationSpeed: 1000,
  customIconDensityAware: true,
  customIconWidth: '44px',
  customIconHeight: '44px',
  cancelButtonText: '',
  showCancelButton: false,
  titleAlignment: 'Auto',
  ariaLabelledBy: () => [],
  tooltip: null,
})

const emit = defineEmits<{
  'close': [event: Ui5BusyDialogCloseEvent]
  'update:visible': [value: boolean]
  'update:text': [value: string]
  'update:title': [value: string]
  'update:customIcon': [value: string]
  'update:customIconRotationSpeed': [value: number]
  'update:customIconDensityAware': [value: boolean]
  'update:customIconWidth': [value: string]
  'update:customIconHeight': [value: string]
  'update:cancelButtonText': [value: string]
  'update:showCancelButton': [value: boolean]
  'update:titleAlignment': [value: Ui5BusyDialogTitleAlignment]
  'update:ariaLabelledBy': [value: Ui5BusyDialogAssociationValue[]]
  'update:tooltip': [value: string | null]
}>()

const generatedId = useId()
const controlId = computed(() => props.id || `ui5-busy-dialog-${generatedId}`)
const dialogApi = ref<{ getDomRef: () => HTMLElement | null } | null>(null)
let closedFromUserInteraction = false
let publicApi: Ui5BusyDialogPublicApi
const openState = ref(false)
const styleClasses = ref<string[]>([])
const values = ref({
  visible: props.visible,
  text: props.text,
  title: props.title,
  customIcon: props.customIcon,
  customIconRotationSpeed: props.customIconRotationSpeed,
  customIconDensityAware: props.customIconDensityAware,
  customIconWidth: props.customIconWidth,
  customIconHeight: props.customIconHeight,
  cancelButtonText: props.cancelButtonText,
  showCancelButton: props.showCancelButton,
  titleAlignment: props.titleAlignment,
  ariaLabelledBy: [...props.ariaLabelledBy],
  tooltip: props.tooltip,
})
const effectiveShowCancelButton = computed(() => values.value.showCancelButton || Boolean(values.value.cancelButtonText))
const isLight = computed(() => !values.value.text && !values.value.title && !effectiveShowCancelButton.value)
const labelIds = computed(() => values.value.ariaLabelledBy.map(value => typeof value === 'string' ? value : value.getId()).filter(Boolean))
const dialogClasses = computed(() => ['sapMBusyDialog', isLight.value && 'sapMBusyDialog-Light', ...styleClasses.value].filter(Boolean))
// BusyDialog#setText creates the label once (then only toggles visibility); the static "Busy" text labels a header-less dialog.
const labelCreated = ref(Boolean(props.text))
watch(() => values.value.text, (text) => {
  if (text)
    labelCreated.value = true
})
const cancelButton = computed(() => effectiveShowCancelButton.value
  ? h(Ui5Button, { id: `${controlId.value}busyCancelBtn`, text: values.value.cancelButtonText || getUi5BusyDialogMessage('BUSYDIALOG_CANCELBUTTON_TEXT'), onPress: () => close(true) })
  : null)
const titleTextId = computed(() => `${controlId.value}-busyTitleText`)
const dialogLabelIds = computed(() => {
  if (labelIds.value.length)
    return labelIds.value
  if (!values.value.title)
    return [titleTextId.value]
  return labelCreated.value ? [`${controlId.value}-TextLabel`] : []
})

watch(() => props.visible, value => values.value.visible = value)
watch(() => props.text, value => values.value.text = value)
watch(() => props.title, value => values.value.title = value)
watch(() => props.customIcon, value => values.value.customIcon = value)
watch(() => props.customIconRotationSpeed, value => values.value.customIconRotationSpeed = value)
watch(() => props.customIconDensityAware, value => values.value.customIconDensityAware = value)
watch(() => props.customIconWidth, value => values.value.customIconWidth = value)
watch(() => props.customIconHeight, value => values.value.customIconHeight = value)
watch(() => props.cancelButtonText, value => values.value.cancelButtonText = value)
watch(() => props.showCancelButton, value => values.value.showCancelButton = value)
watch(() => props.titleAlignment, value => values.value.titleAlignment = value)
watch(() => props.ariaLabelledBy, value => values.value.ariaLabelledBy = [...value])
watch(() => props.tooltip, value => values.value.tooltip = value)

function makeCloseEvent(cancelPressed: boolean): Ui5BusyDialogCloseEvent {
  const parameters = Object.freeze({ cancelPressed })
  return { type: 'close', target: publicApi, parameters, getId: () => 'close', getSource: () => publicApi, getParameter: name => parameters[name], getParameters: () => parameters }
}

function setVisible(value: boolean) {
  values.value.visible = Boolean(value)
  emit('update:visible', values.value.visible)
  return publicApi
}

function setText(value: string) {
  values.value.text = value
  emit('update:text', value)
  return publicApi
}

function setTitle(value: string) {
  values.value.title = value
  emit('update:title', value)
  return publicApi
}

function setCustomIcon(value: string) {
  values.value.customIcon = value
  emit('update:customIcon', value)
  return publicApi
}

function setCustomIconRotationSpeed(value: number) {
  values.value.customIconRotationSpeed = Math.max(0, value)
  emit('update:customIconRotationSpeed', values.value.customIconRotationSpeed)
  return publicApi
}

function setCustomIconDensityAware(value: boolean) {
  values.value.customIconDensityAware = Boolean(value)
  emit('update:customIconDensityAware', values.value.customIconDensityAware)
  return publicApi
}

function setCustomIconWidth(value: string) {
  values.value.customIconWidth = value
  emit('update:customIconWidth', value)
  return publicApi
}

function setCustomIconHeight(value: string) {
  values.value.customIconHeight = value
  emit('update:customIconHeight', value)
  return publicApi
}

function setCancelButtonText(value: string) {
  values.value.cancelButtonText = value
  emit('update:cancelButtonText', value)
  return publicApi
}

function setShowCancelButton(value: boolean) {
  values.value.showCancelButton = Boolean(value)
  emit('update:showCancelButton', values.value.showCancelButton)
  return publicApi
}

function setTitleAlignment(value: Ui5BusyDialogTitleAlignment) {
  values.value.titleAlignment = value
  emit('update:titleAlignment', value)
  return publicApi
}

function setTooltip(value: string | null) {
  values.value.tooltip = value
  emit('update:tooltip', value)
  return publicApi
}

function associationId(value: Ui5BusyDialogAssociationValue) {
  return typeof value === 'string' ? value : value.getId()
}

function getAriaLabelledBy() {
  return values.value.ariaLabelledBy.map(associationId)
}
function addAriaLabelledBy(value: Ui5BusyDialogAssociationValue) {
  if (!getAriaLabelledBy().includes(associationId(value))) {
    values.value.ariaLabelledBy = [...values.value.ariaLabelledBy, value]
    emit('update:ariaLabelledBy', [...values.value.ariaLabelledBy])
  }
  return publicApi
}
function removeAriaLabelledBy(value: number | string | Ui5BusyDialogAssociationValue) {
  const index = typeof value === 'number' ? value : getAriaLabelledBy().indexOf(typeof value === 'string' ? value : associationId(value))
  if (index < 0 || index >= values.value.ariaLabelledBy.length)
    return null
  const [removed] = values.value.ariaLabelledBy.splice(index, 1)
  emit('update:ariaLabelledBy', [...values.value.ariaLabelledBy])
  return removed ? associationId(removed) : null
}
function removeAllAriaLabelledBy() {
  const removed = getAriaLabelledBy()
  values.value.ariaLabelledBy = []
  emit('update:ariaLabelledBy', [])
  return removed
}

function getProperty(name: keyof Ui5BusyDialogProps) {
  if (name === 'id')
    return controlId.value
  return name === 'ariaLabelledBy' ? getAriaLabelledBy() : values.value[name]
}
function setProperty(name: keyof Ui5BusyDialogProps, value: unknown) {
  if (name === 'visible')
    return setVisible(Boolean(value))
  if (name === 'text')
    return setText(String(value ?? ''))
  if (name === 'title')
    return setTitle(String(value ?? ''))
  if (name === 'customIcon')
    return setCustomIcon(String(value ?? ''))
  if (name === 'customIconRotationSpeed')
    return setCustomIconRotationSpeed(Number(value))
  if (name === 'customIconDensityAware')
    return setCustomIconDensityAware(Boolean(value))
  if (name === 'customIconWidth')
    return setCustomIconWidth(String(value ?? ''))
  if (name === 'customIconHeight')
    return setCustomIconHeight(String(value ?? ''))
  if (name === 'cancelButtonText')
    return setCancelButtonText(String(value ?? ''))
  if (name === 'showCancelButton')
    return setShowCancelButton(Boolean(value))
  if (name === 'titleAlignment')
    return setTitleAlignment(value as Ui5BusyDialogTitleAlignment)
  if (name === 'tooltip')
    return setTooltip(value as string | null)
  if (name === 'ariaLabelledBy') {
    values.value.ariaLabelledBy = [...value as Ui5BusyDialogAssociationValue[]]
    emit('update:ariaLabelledBy', [...values.value.ariaLabelledBy])
  }
  return publicApi
}

function open() {
  openState.value = true
  return publicApi
}

function close(isClosedFromUserInteraction = false) {
  closedFromUserInteraction = Boolean(isClosedFromUserInteraction)
  openState.value = false
  return publicApi
}

function onAfterClose() {
  emit('close', makeCloseEvent(closedFromUserInteraction))
}

function onEscape({ reject }: { resolve: () => void, reject: () => void }) {
  if (effectiveShowCancelButton.value)
    close(true)
  reject()
}

function addStyleClass(name: string) {
  if (!styleClasses.value.includes(name))
    styleClasses.value = [...styleClasses.value, name]
  return publicApi
}
function removeStyleClass(name: string) {
  styleClasses.value = styleClasses.value.filter(item => item !== name)
  return publicApi
}
function hasStyleClass(name: string) {
  return styleClasses.value.includes(name)
}
function toggleStyleClass(name: string, force?: boolean) {
  const shouldAdd = force ?? !hasStyleClass(name)
  return shouldAdd ? addStyleClass(name) : removeStyleClass(name)
}

publicApi = {
  getId: () => controlId.value,
  getDomRef: () => dialogApi.value?.getDomRef() ?? null,
  getMetadata: () => ui5BusyDialogMetadata,
  isA: name => ui5BusyDialogMetadata.isA(name),
  toString: () => `Control sap.m.BusyDialog#${controlId.value}`,
  getVisible: () => values.value.visible,
  setVisible,
  getText: () => values.value.text,
  setText,
  getTitle: () => values.value.title,
  setTitle,
  getCustomIcon: () => values.value.customIcon,
  setCustomIcon,
  getCustomIconRotationSpeed: () => values.value.customIconRotationSpeed,
  setCustomIconRotationSpeed,
  getCustomIconDensityAware: () => values.value.customIconDensityAware,
  setCustomIconDensityAware,
  getCustomIconWidth: () => values.value.customIconWidth,
  setCustomIconWidth,
  getCustomIconHeight: () => values.value.customIconHeight,
  setCustomIconHeight,
  getCancelButtonText: () => values.value.cancelButtonText,
  setCancelButtonText,
  getShowCancelButton: () => values.value.showCancelButton,
  setShowCancelButton,
  getTitleAlignment: () => values.value.titleAlignment,
  setTitleAlignment,
  getTooltip: () => values.value.tooltip,
  setTooltip,
  getAriaLabelledBy,
  addAriaLabelledBy,
  removeAriaLabelledBy,
  removeAllAriaLabelledBy,
  getProperty,
  setProperty,
  open,
  close,
  addStyleClass,
  removeStyleClass,
  hasStyleClass,
  toggleStyleClass,
}

defineExpose(withUi5ControlBase(publicApi, ui5BusyDialogMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <Ui5Dialog
    :id="`${controlId}-Dialog`"
    ref="dialogApi"
    :open="openState"
    :visible="values.visible"
    :class="dialogClasses"
    :show-header="Boolean(values.title)"
    :title="values.title || null"
    :title-alignment="values.titleAlignment"
    :aria-labelled-by="dialogLabelIds"
    :tooltip="values.tooltip"
    :initial-focus="`${controlId}-busyInd-busyIndicator`"
    :escape-handler="onEscape"
    :end-button="cancelButton"
    @after-close="onAfterClose"
  >
    <Ui5Label v-if="labelCreated" v-show="Boolean(values.text)" :id="`${controlId}-TextLabel`" class="sapMBusyDialogLabel" :text="values.text" />
    <Ui5BusyIndicator
      :id="`${controlId}-busyInd`"
      :custom-icon="values.customIcon"
      :custom-icon-rotation-speed="values.customIconRotationSpeed"
      :custom-icon-density-aware="values.customIconDensityAware"
      :custom-icon-width="values.customIconWidth"
      :custom-icon-height="values.customIconHeight"
    />
    <span v-if="!labelIds.length && !values.title" :id="titleTextId" class="sapUiInvisibleText" aria-hidden="true">{{ getUi5BusyDialogMessage('BUSYDIALOG_TITLE') }}</span>
  </Ui5Dialog>
  <span v-bind="$attrs" :id="controlId" class="sapUiHiddenPlaceholder" aria-hidden="true" />
</template>
